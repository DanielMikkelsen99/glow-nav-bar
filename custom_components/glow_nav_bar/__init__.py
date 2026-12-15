"""Glow Nav Bar: a pinned glass bottom navigation bar, set up per user."""

from __future__ import annotations

import copy
import hashlib
import logging
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import panel_custom, websocket_api
from homeassistant.components.frontend import (
    add_extra_js_url,
    async_remove_panel,
    remove_extra_js_url,
)
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import (
    async_dispatcher_connect,
    async_dispatcher_send,
)
from homeassistant.helpers.storage import Store

from .const import (
    DEFAULT_CONFIG,
    DOMAIN,
    JS_FILE,
    MAX_BUTTONS,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
    SIGNAL_UPDATED,
    STORAGE_KEY,
    STORAGE_VERSION,
    URL_BASE,
    VERSION,
)

_LOGGER = logging.getLogger(__name__)
HERE = Path(__file__).parent
DATA_STATIC = f"{DOMAIN}_static_registered"
DATA_WS = f"{DOMAIN}_ws_registered"


def _file_hash() -> str:
    return hashlib.sha1((HERE / "www" / JS_FILE).read_bytes()).hexdigest()[:8]


_HASH = _file_hash()


def _js_url() -> str:
    # The content hash busts browser caches even when files change between releases.
    return f"{URL_BASE}/{JS_FILE}?v={VERSION}-{_HASH}"


ENTITY_ID = vol.All(str, vol.Length(max=255), vol.Match(r"^[a-z0-9_]+\.[a-z0-9_]+$"))

# The browser does the action as the signed-in user, so Home Assistant's own
# permissions decide what is allowed; this only checks the shape.
HOLD_SCHEMA = vol.Any(
    vol.Schema({vol.Required("type"): "lights_off"}),
    vol.Schema({vol.Required("type"): "navigate", vol.Required("path"): vol.All(str, vol.Length(min=1, max=500))}),
    vol.Schema({vol.Required("type"): "entity", vol.Required("entity_id"): ENTITY_ID}),
)

BUTTON_SCHEMA = vol.Schema(
    {
        vol.Required("id"): vol.All(str, vol.Length(min=1, max=40)),
        vol.Required("icon"): vol.All(str, vol.Length(max=80)),
        vol.Optional("label", default=""): vol.All(str, vol.Length(max=40)),
        vol.Required("path"): vol.All(str, vol.Length(min=1, max=500)),
        vol.Optional("badge"): ENTITY_ID,
        vol.Optional("hold"): HOLD_SCHEMA,
    }
)

CONFIG_SCHEMA_WS = vol.Schema(
    {
        vol.Required("dashboards"): [vol.All(str, vol.Length(min=1, max=100))],
        vol.Required("buttons"): vol.All([BUTTON_SCHEMA], vol.Length(max=MAX_BUTTONS)),
        vol.Required("options"): vol.Schema(
            {
                vol.Optional("labels", default=True): bool,
                vol.Optional("mobile_only", default=False): bool,
                vol.Optional("haptics", default=True): bool,
            }
        ),
    }
)


def _merge(data: dict[str, Any] | None) -> dict[str, Any]:
    cfg = copy.deepcopy(DEFAULT_CONFIG)
    if data:
        cfg["dashboards"] = list(data.get("dashboards", []))
        cfg["buttons"] = list(data.get("buttons", []))
        cfg["options"].update(data.get("options", {}))
    return cfg


class NavStore(Store):
    """Per-user bar configs in .storage/glow_nav_bar: {"users": {user_id: config}}."""

    async def _async_migrate_func(self, old_major: int, old_minor: int, old_data: dict) -> dict:
        # Version 1 held one shared config; give it to the owner so nothing is lost.
        if old_major == 1:
            owner = await self.hass.auth.async_get_owner()
            return {"users": {owner.id: old_data} if owner and old_data.get("buttons") else {}}
        return old_data


class NavData:
    """Loaded per-user configs."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store = NavStore(hass, STORAGE_VERSION, STORAGE_KEY)
        self.users: dict[str, dict[str, Any]] = {}

    async def async_load(self) -> None:
        data = await self._store.async_load() or {}
        self.users = {uid: _merge(cfg) for uid, cfg in (data.get("users") or {}).items()}

    def get(self, user_id: str) -> dict[str, Any]:
        return self.users.get(user_id) or _merge(None)

    async def async_save(self, user_id: str, config: dict[str, Any]) -> dict[str, Any]:
        self.users[user_id] = _merge(config)
        await self._store.async_save({"users": self.users})
        async_dispatcher_send(self.hass, SIGNAL_UPDATED, user_id, self.users[user_id])
        return self.users[user_id]


def _nav(hass: HomeAssistant) -> NavData | None:
    return hass.data.get(DOMAIN)


async def _target_user(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> str | None:
    """The user a request is about: yourself, or anyone when you are an admin."""
    uid = msg.get("user_id") or connection.user.id
    if uid == connection.user.id:
        return uid
    if not connection.user.is_admin:
        connection.send_error(msg["id"], "unauthorized", "Only admins can edit other users' bars")
        return None
    if await hass.auth.async_get_user(uid) is None:
        connection.send_error(msg["id"], "not_found", "Unknown user")
        return None
    return uid


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/config", vol.Optional("user_id"): str}
)
@websocket_api.async_response
async def ws_get_config(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Return a user's bar config (your own, or anyone's for admins)."""
    nav = _nav(hass)
    uid = await _target_user(hass, connection, msg)
    if uid is None:
        return
    connection.send_result(msg["id"], nav.get(uid) if nav else None)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Send the signed-in user's config now and every time it changes."""
    me = connection.user.id

    @callback
    def forward(user_id: str, config: dict[str, Any]) -> None:
        if user_id == me:
            connection.send_message(websocket_api.event_message(msg["id"], config))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_UPDATED, forward)
    connection.send_result(msg["id"])
    nav = _nav(hass)
    if nav:
        forward(me, nav.get(me))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/config/save", vol.Required("config"): dict, vol.Optional("user_id"): str}
)
@websocket_api.async_response
async def ws_save_config(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Validate and store a user's bar config."""
    nav = _nav(hass)
    if not nav:
        connection.send_error(msg["id"], "not_loaded", "Glow Nav Bar is not set up")
        return
    uid = await _target_user(hass, connection, msg)
    if uid is None:
        return
    try:
        config = CONFIG_SCHEMA_WS(msg["config"])
    except vol.Invalid as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    ids = [b["id"] for b in config["buttons"]]
    if len(ids) != len(set(ids)):
        connection.send_error(msg["id"], "invalid_format", "Button ids must be unique")
        return
    connection.send_result(msg["id"], await nav.async_save(uid, config))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/users"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_users(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """List the people whose bar an admin can set up."""
    nav = _nav(hass)
    users = [
        {
            "id": u.id,
            "name": u.name or u.id,
            "is_admin": u.is_admin,
            "has_bar": bool(nav and nav.users.get(u.id, {}).get("buttons")),
        }
        for u in await hass.auth.async_get_users()
        if not u.system_generated and u.is_active
    ]
    users.sort(key=lambda u: (u["id"] != connection.user.id, u["name"].lower()))
    connection.send_result(msg["id"], users)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Glow Nav Bar from a config entry."""
    nav = NavData(hass)
    await nav.async_load()
    hass.data[DOMAIN] = nav

    if not hass.data.get(DATA_STATIC):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(URL_BASE, str(HERE / "www"), True)]
        )
        hass.data[DATA_STATIC] = True

    if not hass.data.get(DATA_WS):
        websocket_api.async_register_command(hass, ws_get_config)
        websocket_api.async_register_command(hass, ws_subscribe)
        websocket_api.async_register_command(hass, ws_save_config)
        websocket_api.async_register_command(hass, ws_users)
        hass.data[DATA_WS] = True

    # Loaded on every frontend page, so the bar can follow the user between dashboards.
    add_extra_js_url(hass, _js_url())

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT,
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=_js_url(),
        require_admin=False,
        config={"version": VERSION},
    )
    _LOGGER.debug("Glow Nav Bar %s set up", VERSION)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload Glow Nav Bar."""
    remove_extra_js_url(hass, _js_url())
    async_remove_panel(hass, PANEL_URL_PATH)
    hass.data.pop(DOMAIN, None)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Delete the stored config when the integration is removed."""
    await Store(hass, STORAGE_VERSION, STORAGE_KEY).async_remove()
