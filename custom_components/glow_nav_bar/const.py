"""Constants for Glow Nav Bar."""

DOMAIN = "glow_nav_bar"
VERSION = "1.1.0"

URL_BASE = "/glow_nav_bar"
JS_FILE = "glow-nav-bar.js"
PANEL_URL_PATH = "glow-nav-bar"
PANEL_COMPONENT = "glow-nav-bar-panel"
PANEL_TITLE = "Navigation"
PANEL_ICON = "mdi:dock-bottom"

STORAGE_KEY = DOMAIN
STORAGE_VERSION = 2
SIGNAL_UPDATED = f"{DOMAIN}_updated"

MAX_BUTTONS = 7

DEFAULT_CONFIG: dict = {
    "dashboards": [],
    "buttons": [],
    "options": {
        "labels": True,
        "mobile_only": False,
        "haptics": True,
    },
}
