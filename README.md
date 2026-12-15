<img src="https://raw.githubusercontent.com/DanielMikkelsen99/glow-nav-bar/main/images/logo.png" alt="Glow Nav Bar" height="96">

# Glow Nav Bar for Home Assistant

A glass navigation bar pinned to the bottom of the screen, like the tab bar in a phone app. Every user has their own bar: the buttons (icon, name and where each one goes) and the dashboards that show it are picked per user in a **Navigation** panel in the sidebar. No YAML, no card-mod and no cards to add to your dashboards.

## Features

- **Pinned to the bottom** of the window on phones, tablets and desktop. It respects the iPhone safe area and centres itself over the dashboard, next to the sidebar.
- **Choose the dashboards.** The bar only shows on the dashboards you tick in the panel. Every other page is left alone.
- **Up to 7 buttons.** Each one goes to a dashboard, a view, another Home Assistant page (Energy, Map, Logbook, To-do lists…), a custom path or an external URL. Picking a destination fills in its name and icon, which you can change.
- **Highlights where you are.** The button that matches the current page gets a glass pill, which slides to the next page when you navigate.
- **Slide to switch.** Put a finger on the bar and drag: the pill follows your finger and you land on the button you let go of. Tapping works too, and so does the keyboard.
- **Badges.** Give a button an entity and it shows how many things are waiting: a number for a to-do list or a counter, a red dot for a leak sensor, an open door or anything else that is on. Nothing is shown at 0 or off.
- **Long press.** Hold a button for half a second to turn off all lights, run a scene, script or automation, toggle a light or switch, or go to another page. A short message tells what happened. Actions run as the signed-in user, with that user's permissions.
- **Liquid glass**: a thin tint over a strong blur, a bright rim and a specular sheen, in light and dark mode. With [Glass Studio](https://github.com/DanielMikkelsen99/glass-studio) it uses your blur, colour boost and accent colour.
- **Respects permissions.** A button for a page a user cannot open, such as an admin-only dashboard, is hidden for that user.
- **Stays out of the way.** Hidden while you edit a dashboard, and dashboards get extra space at the bottom so the last cards can scroll clear of the bar.
- **Options**: show or hide the names under the icons, show the bar only on narrow screens, and haptic feedback in the Home Assistant app.
- **Per user.** Each user sets up their own bar, saved in Home Assistant and updated live on all of that user's devices. Admins can also set up the bar for other users, such as a wall tablet's user.

## Installation

### Marketplace (HACS)

[![Open your Home Assistant instance and open this repository in the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=DanielMikkelsen99&repository=glow-nav-bar&category=integration)

Or by hand:

1. **Settings → Marketplace → ⋮ → Custom repositories**, add `https://github.com/DanielMikkelsen99/glow-nav-bar` as an **Integration**.
2. Download **Glow Nav Bar** and restart Home Assistant.
3. **Settings → Devices & services → Add integration → Glow Nav Bar.**
4. Open **Navigation** in the sidebar, pick your dashboards and buttons, and press **Save**. Admins can pick another user at the top.
5. Reload the app or browser once so it picks up the bar.

### Manual

Copy `custom_components/glow_nav_bar` into `<config>/custom_components/`, restart, and continue from step 3.

## Notes

- Every user can open the Navigation panel and set up their own bar. Only admins can edit other users' bars.
- Upgrading from 1.0: the shared bar from 1.0 becomes the owner's bar.
- The bar is drawn on top of the page, not inside a card, so it works with every view type (sections, masonry, panel, sidebar).
- Removing the integration removes the bar, the panel and the saved setup.

## License

MIT
