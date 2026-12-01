"""Glow Nav Bar: a pinned glass bottom navigation bar for chosen dashboards."""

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


BUTTON_SCHEMA = vol.Schema(
    {
        vol.Required("id"): vol.All(str, vol.Length(min=1, max=40)),
        vol.Required("icon"): vol.All(str, vol.Length(max=80)),
        vol.Optional("label", default=""): vol.All(str, vol.Length(max=40)),
        vol.Required("path"): vol.All(str, vol.Length(min=1, max=500)),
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


class NavStore:
    """Holds the shared bar config in .storage/glow_nav_bar."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self.config: dict[str, Any] = _merge(None)

    async def async_load(self) -> None:
        self.config = _merge(await self._store.async_load())

    async def async_save(self, config: dict[str, Any]) -> None:
        self.config = _merge(config)
        await self._store.async_save(self.config)
        async_dispatcher_send(self.hass, SIGNAL_UPDATED, self.config)


def _nav(hass: HomeAssistant) -> NavStore | None:
    return hass.data.get(DOMAIN)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config"})
@callback
def ws_get_config(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Return the bar config (any signed-in user)."""
    nav = _nav(hass)
    connection.send_result(msg["id"], nav.config if nav else None)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Send the config now and every time it changes."""

    @callback
    def forward(config: dict[str, Any]) -> None:
        connection.send_message(websocket_api.event_message(msg["id"], config))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_UPDATED, forward)
    connection.send_result(msg["id"])
    nav = _nav(hass)
    if nav:
        forward(nav.config)


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/config/save", vol.Required("config"): dict}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save_config(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    """Validate and store the bar config (admins only)."""
    nav = _nav(hass)
    if not nav:
        connection.send_error(msg["id"], "not_loaded", "Glow Nav Bar is not set up")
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
    await nav.async_save(config)
    connection.send_result(msg["id"], nav.config)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Glow Nav Bar from a config entry."""
    nav = NavStore(hass)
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
        require_admin=True,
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
