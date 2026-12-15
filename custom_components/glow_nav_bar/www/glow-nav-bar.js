/*
 * Glow Nav Bar for Home Assistant
 * https://github.com/DanielMikkelsen99/glow-nav-bar
 *
 * One file, two jobs:
 *  1. The controller runs on every page (loaded with add_extra_js_url). On the
 *     dashboards chosen in the panel it pins a glass navigation bar to the
 *     bottom of the screen, highlights the current page and lets you tap or
 *     slide between the buttons. Buttons can carry a badge and a long press.
 *  2. <glow-nav-bar-panel> is the "Navigation" sidebar panel where an admin
 *     picks the buttons (icon, name, destination) and the dashboards.
 */
const VERSION = "1.2.0";
const WS = "glow_nav_bar";
const MAX_BUTTONS = 7;
const MOBILE_MAX = 870;
const HOLD_MS = 500;

const STRINGS = {
  da: {
    title: "Navigation",
    forWho: "Navigationsbar for",
    me: "dig",
    hasBar: "har en bar",
    noBar: "ingen bar endnu",
    userSub: "Hver bruger har sin egen bar. Som administrator kan du også sætte den op for andre, fx en tablet-bruger.",
    switchConfirm: "Du har ændringer, der ikke er gemt. Skift bruger alligevel?",
    dashTitle: "Dashboards",
    dashSub: "Baren vises nederst på de dashboards, du vælger her.",
    btnTitle: "Knapper",
    btnSub: "Op til 7 knapper. Rækkefølgen her er rækkefølgen i baren.",
    add: "Tilføj knap",
    icon: "Ikon",
    label: "Navn",
    dest: "Går til",
    custom: "Egen sti eller URL…",
    customPh: "/dashboard-forside/lys eller https://…",
    other: "Andre sider",
    start: "start",
    up: "Flyt op",
    down: "Flyt ned",
    remove: "Fjern",
    optTitle: "Indstillinger",
    optLabels: "Vis navne under ikonerne",
    optMobile: "Kun på mobil og tablet (smalle skærme)",
    optHaptics: "Haptisk feedback i appen",
    preview: "Forhåndsvisning",
    previewSub: "Prøv at trække fingeren hen over baren.",
    save: "Gem",
    revert: "Fortryd",
    saved: "Gemt – baren er opdateret på brugerens enheder.",
    unsaved: "Ikke gemte ændringer",
    errPath: "Knappen \"{n}\" mangler en gyldig sti (skal starte med / eller https://).",
    errSave: "Kunne ikke gemme",
    noButtons: "Ingen knapper endnu. Tilføj den første herunder.",
    noDash: "Vælg mindst ét dashboard, ellers vises baren ingen steder.",
    adminNote: "Knapper til sider, en bruger ikke har adgang til (fx dashboards kun for administratorer), skjules automatisk for den bruger.",
    loading: "Henter dashboards…",
    more: "Mærke og langt tryk",
    badge: "Mærke fra entitet",
    badgeHelp: "Et tal vises som tal (0 skjules). Tændt, åben, lækage og lignende vises som en rød prik.",
    hold: "Langt tryk",
    holdNone: "Ingenting",
    holdNav: "Gå til…",
    holdLights: "Sluk alt lys",
    holdEntity: "Kør eller skift entitet…",
    holdEntityHelp: "Scener, scripts og automationer køres. Lys, kontakter og lignende skiftes.",
    entityPh: "fx todo.opgaver",
    errEntity: "Knappen \"{n}\" mangler en gyldig entitet (fx light.stue).",
    doneLights: "Alt lys er slukket",
    doneRun: "{n} er kørt",
    doneToggle: "{n} er skiftet",
    failed: "Det lykkedes ikke: {e}",
    missing: "{n} findes ikke",
    waiting: "{n} venter",
    attention: "kræver opmærksomhed",
    pages: { "energy": "Energi", "map": "Kort", "logbook": "Logbog", "history": "Historik", "todo": "Opgaver", "calendar": "Kalender", "media-browser": "Medier", "config": "Indstillinger", "profile": "Profil" },
  },
  en: {
    title: "Navigation",
    forWho: "Navigation bar for",
    me: "you",
    hasBar: "has a bar",
    noBar: "no bar yet",
    userSub: "Every user has their own bar. As an admin you can also set it up for others, such as a tablet user.",
    switchConfirm: "You have unsaved changes. Switch user anyway?",
    dashTitle: "Dashboards",
    dashSub: "The bar shows at the bottom of the dashboards you pick here.",
    btnTitle: "Buttons",
    btnSub: "Up to 7 buttons. The order here is the order in the bar.",
    add: "Add button",
    icon: "Icon",
    label: "Name",
    dest: "Goes to",
    custom: "Custom path or URL…",
    customPh: "/my-dashboard/lights or https://…",
    other: "Other pages",
    start: "start",
    up: "Move up",
    down: "Move down",
    remove: "Remove",
    optTitle: "Options",
    optLabels: "Show names under the icons",
    optMobile: "Only on phones and tablets (narrow screens)",
    optHaptics: "Haptic feedback in the app",
    preview: "Preview",
    previewSub: "Try sliding a finger across the bar.",
    save: "Save",
    revert: "Revert",
    saved: "Saved – the bar is updated on the user's devices.",
    unsaved: "Unsaved changes",
    errPath: "The button \"{n}\" needs a valid path (starting with / or https://).",
    errSave: "Could not save",
    noButtons: "No buttons yet. Add the first one below.",
    noDash: "Pick at least one dashboard, otherwise the bar shows nowhere.",
    adminNote: "Buttons for pages a user cannot open (such as admin-only dashboards) are hidden for that user automatically.",
    loading: "Loading dashboards…",
    more: "Badge and long press",
    badge: "Badge from entity",
    badgeHelp: "A number shows as a number (0 is hidden). On, open, a leak and the like show as a red dot.",
    hold: "Long press",
    holdNone: "Nothing",
    holdNav: "Go to…",
    holdLights: "Turn off all lights",
    holdEntity: "Run or toggle entity…",
    holdEntityHelp: "Scenes, scripts and automations are run. Lights, switches and the like are toggled.",
    entityPh: "e.g. todo.tasks",
    errEntity: "The button \"{n}\" needs a valid entity (e.g. light.living_room).",
    doneLights: "All lights are off",
    doneRun: "{n} was run",
    doneToggle: "{n} was toggled",
    failed: "That did not work: {e}",
    missing: "{n} does not exist",
    waiting: "{n} waiting",
    attention: "needs attention",
    pages: { "energy": "Energy", "map": "Map", "logbook": "Logbook", "history": "History", "todo": "To-do lists", "calendar": "Calendar", "media-browser": "Media", "config": "Settings", "profile": "Profile" },
  },
};
const OTHER_PAGES = [
  ["energy", "mdi:lightning-bolt"], ["map", "mdi:map"], ["logbook", "mdi:format-list-bulleted-type"],
  ["history", "mdi:chart-box"], ["todo", "mdi:clipboard-list"], ["calendar", "mdi:calendar"],
  ["media-browser", "mdi:play-box-multiple"], ["config", "mdi:cog"], ["profile", "mdi:account"],
];

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clone = (o) => JSON.parse(JSON.stringify(o));
const isUrl = (p) => /^https?:\/\//i.test(p || "");
const firstSeg = (p) => (p || "").split(/[?#]/)[0].split("/").filter(Boolean)[0] || "";
const strings = (hass) => STRINGS[(hass?.language || navigator.language || "en").toLowerCase().startsWith("da") ? "da" : "en"];
const getHass = () => document.querySelector("home-assistant")?.hass;
const DEFAULT_CONFIG = { dashboards: [], buttons: [], options: { labels: true, mobile_only: false, haptics: true } };
const normalize = (c) => ({
  dashboards: [...(c?.dashboards || [])],
  buttons: clone(c?.buttons || []),
  options: { ...DEFAULT_CONFIG.options, ...(c?.options || {}) },
});

function haptic(type = "selection") {
  window.dispatchEvent(new CustomEvent("haptic", { detail: type }));
}

function navigate(path) {
  if (isUrl(path)) {
    window.open(path, "_blank", "noopener");
    return;
  }
  if (location.pathname + location.search === path || location.pathname === path) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}

const isEntity = (id) => /^[a-z0-9_]+\.[a-z0-9_]+$/.test(id || "");

// States that mean "look here", for entities without a number.
const ALERT_STATES = new Set(["on", "open", "opening", "unlocked", "jammed", "problem", "triggered", "pending", "error", "detected"]);

/** What a button's badge shows: a number as text, "dot" for something that is on, or "" for nothing. */
function badgeOf(hass, entityId) {
  const s = entityId && hass?.states?.[entityId];
  if (!s || s.state === "" || s.state === "unknown" || s.state === "unavailable") return "";
  const n = Number(s.state);
  if (Number.isFinite(n)) {
    const r = Math.round(n);
    return r === 0 ? "" : r > 99 ? "99+" : String(r);
  }
  return ALERT_STATES.has(s.state) ? "dot" : "";
}

function toast(message) {
  document.querySelector("home-assistant")?.dispatchEvent(new CustomEvent("hass-notification", { detail: { message }, bubbles: true, composed: true }));
}

// How to "run" an entity; everything else is toggled.
const RUN_SERVICES = { scene: "turn_on", script: "turn_on", automation: "trigger", button: "press", input_button: "press" };

/** Does what a long press is set to. The call is made as the signed-in user. */
async function runHold(hass, hold) {
  if (!hold) return;
  if (hold.type === "navigate") {
    navigate(hold.path);
    return;
  }
  const t = strings(hass);
  try {
    if (hold.type === "lights_off") {
      await hass.callService("light", "turn_off", { entity_id: "all" });
      toast(t.doneLights);
    } else if (hold.type === "entity") {
      const id = hold.entity_id;
      const s = hass.states?.[id];
      const name = s?.attributes?.friendly_name || id;
      if (!s) {
        toast(t.missing.replace("{n}", name));
        return;
      }
      const domain = id.split(".")[0];
      const run = RUN_SERVICES[domain];
      await hass.callService(run ? domain : "homeassistant", run || "toggle", { entity_id: id });
      toast((run ? t.doneRun : t.doneToggle).replace("{n}", name));
    }
  } catch (e) {
    toast(t.failed.replace("{e}", e?.message || e));
  }
}

/** The button whose path matches the current page best (longest prefix). */
function activeIndex(buttons, pathname) {
  const here = pathname.replace(/\/+$/, "");
  let best = -1;
  let score = -1;
  buttons.forEach((b, i) => {
    if (isUrl(b.path)) return;
    const p = (b.path || "").split(/[?#]/)[0].replace(/\/+$/, "");
    if (!p) return;
    let s = -1;
    if (here === p) s = 10000 + p.length;
    else if (here.startsWith(p + "/")) s = p.length;
    if (s > score) {
      score = s;
      best = i;
    }
  });
  return best;
}

/** Hide buttons for panels the signed-in user cannot open (hass.panels is already filtered per user). */
function visibleButtons(hass, buttons) {
  return buttons.filter((b) => {
    if (isUrl(b.path)) return true;
    const seg = firstSeg(b.path);
    if (!seg || !hass?.panels) return true;
    return Object.prototype.hasOwnProperty.call(hass.panels, seg);
  });
}

function findHuiRoot() {
  try {
    const main = document.querySelector("home-assistant")?.shadowRoot?.querySelector("home-assistant-main");
    const panel = main?.shadowRoot?.querySelector("ha-panel-lovelace");
    return panel?.shadowRoot?.querySelector("hui-root") || null;
  } catch (e) {
    return null;
  }
}

/* ---------------------------- The bar element ---------------------------- */

const BAR_CSS = `
  :host {
    /* Liquid glass: a thin tint over a strong blur, a bright rim and a specular sheen. */
    --gnb-tint: calc(0.06 + var(--gs-tint, 0.5) * 0.22);
    --gnb-surface: rgb(255 255 255 / var(--gnb-tint));
    --gnb-rim-top: rgb(255 255 255 / .85);
    --gnb-rim-bottom: rgb(255 255 255 / .25);
    --gnb-sheen: rgb(255 255 255 / .38);
    --gnb-fg: rgb(20 20 28 / .72);
    --gnb-shadow: 0 18px 40px -14px rgb(15 20 40 / .35), 0 2px 8px rgb(15 20 40 / .08);
    --gnb-accent: var(--gs-accent, var(--primary-color, #03a9f4));
    position: fixed; z-index: 6; display: block;
    left: var(--gnb-center, 50%);
    bottom: calc(14px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%);
    width: min(calc(var(--gnb-avail, 100vw) - 24px), calc(var(--gnb-n, 4) * 88px + 12px));
    max-width: 580px;
    -webkit-tap-highlight-color: transparent;
    font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
    animation: gnb-in .45s cubic-bezier(.2, .9, .3, 1.15) both;
  }
  :host([dark]) {
    --gnb-tint: calc(0.08 + var(--gs-tint, 0.5) * 0.24);
    --gnb-surface: rgb(18 20 30 / var(--gnb-tint));
    --gnb-rim-top: rgb(255 255 255 / .32);
    --gnb-rim-bottom: rgb(255 255 255 / .06);
    --gnb-sheen: rgb(255 255 255 / .12);
    --gnb-fg: rgb(255 255 255 / .74);
    --gnb-shadow: 0 18px 44px -12px rgb(0 0 0 / .6), 0 2px 8px rgb(0 0 0 / .25);
  }
  :host([preview]) { position: relative; left: auto; bottom: auto; transform: none; margin: 0 auto; z-index: auto; animation: none; width: min(100%, calc(var(--gnb-n, 4) * 88px + 12px)); }
  :host([hidden]) { display: none; }
  .bar {
    position: relative; display: flex; padding: 6px; border-radius: 32px; isolation: isolate;
    background: var(--gnb-surface);
    -webkit-backdrop-filter: blur(var(--gnb-blur, 26px)) saturate(var(--gnb-sat, 2));
    backdrop-filter: blur(var(--gnb-blur, 26px)) saturate(var(--gnb-sat, 2));
    box-shadow: var(--gnb-shadow), inset 0 1px 1px var(--gnb-rim-top), inset 0 -1px 1px var(--gnb-rim-bottom);
    touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  }
  /* Specular sheen on the upper half. */
  .bar::before {
    content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: -1;
    background: linear-gradient(180deg, var(--gnb-sheen) 0%, transparent 55%),
                radial-gradient(120% 140% at 15% -20%, var(--gnb-sheen), transparent 60%);
    opacity: .8;
  }
  /* Gradient rim: bright at the top, fading towards the bottom. */
  .bar::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; padding: 1px;
    background: linear-gradient(170deg, var(--gnb-rim-top), var(--gnb-rim-bottom) 45%, var(--gnb-rim-bottom) 70%, var(--gnb-rim-top));
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor; mask-composite: exclude;
  }
  .ind {
    position: absolute; top: 6px; bottom: 6px; left: 0; width: 0; border-radius: 26px; opacity: 0; pointer-events: none;
    background: linear-gradient(180deg, rgb(255 255 255 / .22), rgb(255 255 255 / .04)), color-mix(in srgb, var(--gnb-accent) 20%, transparent);
    box-shadow: inset 0 1px 1px rgb(255 255 255 / .55), inset 0 0 0 .5px color-mix(in srgb, var(--gnb-accent) 35%, transparent), 0 4px 12px -4px color-mix(in srgb, var(--gnb-accent) 45%, transparent);
    transition: transform .42s cubic-bezier(.3, 1.35, .5, 1), width .42s cubic-bezier(.3, 1.35, .5, 1), opacity .2s ease;
  }
  :host([dark]) .ind { background: linear-gradient(180deg, rgb(255 255 255 / .12), rgb(255 255 255 / .02)), color-mix(in srgb, var(--gnb-accent) 26%, transparent); box-shadow: inset 0 1px 1px rgb(255 255 255 / .22), inset 0 0 0 .5px color-mix(in srgb, var(--gnb-accent) 40%, transparent), 0 4px 14px -4px color-mix(in srgb, var(--gnb-accent) 55%, transparent); }
  .bar.drag .ind { transition: transform .06s linear, width .25s ease, opacity .2s ease; transform-origin: center; }
  .item {
    flex: 1 1 0; min-width: 0; position: relative; z-index: 1;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    height: 54px; padding: 0 4px; border: 0; border-radius: 24px; background: none; cursor: pointer;
    color: var(--gnb-fg); font: inherit; transition: color .2s ease;
  }
  :host(:not([labels])) .item { height: 48px; }
  .item ha-icon { --mdc-icon-size: 24px; transition: transform .3s cubic-bezier(.3, 1.5, .5, 1); }
  .item span { font-size: 11px; font-weight: 600; text-shadow: 0 1px 1px rgb(255 255 255 / .25); line-height: 1.15; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; letter-spacing: .01em; }
  :host([dark]) .item span { text-shadow: none; }
  :host([dark]) .item.on, :host([dark]) .item.hot { color: color-mix(in srgb, var(--gnb-accent) 50%, white); }
  .item.on, .item.hot { color: var(--gnb-accent); }
  .item.on ha-icon, .item.hot ha-icon { transform: scale(1.1); }
  .item.press ha-icon { transform: scale(.88); }
  .wrapi { position: relative; display: flex; }
  .badge {
    position: absolute; top: -5px; left: calc(100% - 9px); box-sizing: border-box; min-width: 17px; height: 17px; padding: 0 5px; border-radius: 9px;
    background: var(--error-color, #db4437); color: #fff; font-size: 10.5px; font-weight: 700; line-height: 17px; text-align: center; font-variant-numeric: tabular-nums;
    box-shadow: 0 1px 4px rgb(0 0 0 / .3); pointer-events: none; animation: gnb-pop .3s cubic-bezier(.3, 1.6, .5, 1);
  }
  .badge.dot { min-width: 10px; width: 10px; height: 10px; padding: 0; top: -2px; left: calc(100% - 7px); }
  .badge[hidden] { display: none; }
  .item.held ha-icon { transform: scale(1.3); }
  @keyframes gnb-pop { from { transform: scale(0); } to { transform: scale(1); } }
  .item:focus-visible { outline: 2px solid var(--gnb-accent); outline-offset: -2px; }
  @keyframes gnb-in { from { transform: translate(-50%, calc(100% + 40px)); } to { transform: translate(-50%, 0); } }
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .bar { background: var(--card-background-color, #fff); }
    .bar::before { display: none; }
  }
  @media (prefers-reduced-motion: reduce) { :host { animation: none; } .ind, .item ha-icon { transition: none; } .badge { animation: none; } }
`;

class GlowNavBarElement extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = { buttons: [], active: -1, labels: true, haptics: true };
    this._key = "";
    this._down = null;
  }

  setData(data) {
    this._data = { ...this._data, ...data };
    this.toggleAttribute("labels", !!this._data.labels);
    this.toggleAttribute("dark", !!this._data.dark);
    this.style.setProperty("--gnb-n", String(Math.max(1, this._data.buttons.length)));
    const key = JSON.stringify([this._data.buttons, this._data.labels]);
    if (key !== this._key) {
      this._key = key;
      this._render();
    } else {
      this._mark();
    }
    this._badges();
  }

  /** Badges change often, so they are updated in place. `badges`: text per button, "dot" or "". */
  _badges() {
    const t = STRINGS[this._data.lang] || STRINGS.en;
    this._items?.forEach((el, i) => {
      const v = this._data.badges?.[i] || "";
      const b = el.querySelector(".badge");
      if (b.dataset.v === v) return;
      b.dataset.v = v;
      b.hidden = !v;
      b.classList.toggle("dot", v === "dot");
      b.textContent = v === "dot" ? "" : v;
      const name = this._data.buttons[i].label || this._data.buttons[i].path;
      el.setAttribute("aria-label", !v ? name : `${name}, ${v === "dot" ? t.attention : t.waiting.replace("{n}", v)}`);
    });
  }

  connectedCallback() {
    this._ro = new ResizeObserver(() => this._placeInd(false));
    this._ro.observe(this);
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    clearTimeout(this._holdT);
  }

  _render() {
    clearTimeout(this._holdT);
    this._down = null;
    const { buttons, labels } = this._data;
    this.shadowRoot.innerHTML = `<style>${BAR_CSS}</style>
      <nav class="bar" role="navigation"><div class="ind"></div>
        ${buttons.map((b, i) => `<button class="item" data-i="${i}" aria-label="${esc(b.label || b.path)}" title="${esc(b.label || "")}">
          <div class="wrapi"><ha-icon icon="${esc(b.icon || "mdi:circle-outline")}"></ha-icon><b class="badge" hidden></b></div>${labels && b.label ? `<span>${esc(b.label)}</span>` : ""}
        </button>`).join("")}
      </nav>`;
    this._bar = this.shadowRoot.querySelector(".bar");
    this._ind = this.shadowRoot.querySelector(".ind");
    this._items = [...this.shadowRoot.querySelectorAll(".item")];
    this._bind();
    this._mark(true);
  }

  _mark(instant = false) {
    this._items?.forEach((el, i) => {
      el.classList.toggle("on", i === this._data.active);
      if (i === this._data.active) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    if (!this._down?.moved) requestAnimationFrame(() => this._placeInd(instant));
  }

  _placeInd(instant) {
    const ind = this._ind;
    const el = this._items?.[this._data.active];
    if (!ind) return;
    if (!el || !el.offsetWidth) {
      ind.style.opacity = "0";
      return;
    }
    if (instant) ind.style.transition = "none";
    ind.style.width = `${el.offsetWidth}px`;
    ind.style.transform = `translateX(${el.offsetLeft}px)`;
    ind.style.opacity = "1";
    if (instant) {
      void ind.offsetWidth;
      ind.style.transition = "";
    }
  }

  _nearest(x) {
    let best = 0;
    let dist = Infinity;
    this._items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(x - (r.left + r.width / 2));
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  }

  _bind() {
    const bar = this._bar;
    const vibe = () => this._data.haptics && haptic("selection");
    bar.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !this._items.length) return;
      const item = e.target.closest?.(".item");
      this._down = { x: e.clientX, id: e.pointerId, moved: false, idx: item ? Number(item.dataset.i) : this._nearest(e.clientX) };
      item?.classList.add("press");
      // Mouse needs explicit capture; touch already has implicit capture on the pressed child.
      if (e.pointerType === "mouse") bar.setPointerCapture(e.pointerId);
      clearTimeout(this._holdT);
      const down = this._down;
      const hold = item && this._data.buttons[down.idx]?.hold;
      if (hold) {
        this._holdT = setTimeout(() => {
          if (this._down !== down || down.moved) return;
          down.held = true;
          item.classList.remove("press");
          item.classList.add("held");
          if (this._data.haptics) haptic("medium");
          this.dispatchEvent(new CustomEvent("glow-nav-hold", { detail: { index: down.idx, hold }, bubbles: true, composed: true }));
        }, HOLD_MS);
      }
    });
    bar.addEventListener("pointermove", (e) => {
      const d = this._down;
      if (!d || e.pointerId !== d.id || d.held) return;
      if (!d.moved && Math.abs(e.clientX - d.x) < 8) return;
      if (!d.moved) {
        d.moved = true;
        clearTimeout(this._holdT);
        bar.classList.add("drag");
        this._items.forEach((el) => el.classList.remove("press"));
      }
      const idx = this._nearest(e.clientX);
      if (idx !== d.idx) {
        d.idx = idx;
        vibe();
      }
      this._items.forEach((el, i) => el.classList.toggle("hot", i === idx));
      const br = bar.getBoundingClientRect();
      const w = this._items[idx].offsetWidth;
      const left = Math.min(br.width - 6 - w, Math.max(6, e.clientX - br.left - w / 2));
      this._ind.style.opacity = "1";
      this._ind.style.width = `${w}px`;
      this._ind.style.transform = `translateX(${left}px)`;
    });
    const end = (e, cancel) => {
      const d = this._down;
      if (!d || e.pointerId !== d.id) return;
      this._down = null;
      clearTimeout(this._holdT);
      bar.classList.remove("drag");
      this._items.forEach((el) => el.classList.remove("press", "hot", "held"));
      if (!cancel && !d.held) {
        const idx = d.moved ? this._nearest(e.clientX) : d.idx;
        if (!d.moved) vibe();
        this._select(idx);
      }
      this._placeInd(false);
    };
    bar.addEventListener("pointerup", (e) => end(e, false));
    bar.addEventListener("pointercancel", (e) => end(e, true));
    // A long press must not open the browser's own menu (Android, and right click).
    bar.addEventListener("contextmenu", (e) => e.preventDefault());
    // Keyboard activation (Enter/Space) arrives as a click with detail 0.
    bar.addEventListener("click", (e) => {
      const item = e.target.closest?.(".item");
      if (item && e.detail === 0) this._select(Number(item.dataset.i));
    });
  }

  _select(idx) {
    const b = this._data.buttons[idx];
    if (!b) return;
    if (!isUrl(b.path)) this._data.active = idx;
    this._mark();
    this.dispatchEvent(new CustomEvent("glow-nav-select", { detail: { index: idx, button: b }, bubbles: true, composed: true }));
  }
}

if (!customElements.get("glow-nav-bar")) customElements.define("glow-nav-bar", GlowNavBarElement);

/* ---------------------- Controller: runs on every page --------------------- */

const PAD_ID = "glow-nav-bar-pad";
const SUB_RETRIES = 10;

class GlowNavController {
  constructor() {
    this.config = null;
    this.el = null;
    this._padded = null;
    this._listeners = new Set();
    this._start();
  }

  on(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  async _start() {
    let hass = getHass();
    while (!hass?.connection) {
      await new Promise((r) => setTimeout(r, 400));
      hass = getHass();
    }
    this._subscribe(hass.connection);
    hass.connection.addEventListener?.("ready", () => this._subscribe(hass.connection));

    const kick = () => requestAnimationFrame(() => this.update());
    window.addEventListener("location-changed", kick);
    window.addEventListener("popstate", kick);
    window.addEventListener("resize", kick);
    // Cheap safety net: catches edit mode, theme switches, sidebar toggles and late renders.
    setInterval(() => this.update(), 1000);
  }

  /**
   * One live subscription per connection. The connection's own resubscribe is off:
   * it would add a second one next to ours after every reconnect, and it gives up
   * when Home Assistant is still starting and does not know the command yet.
   */
  _subscribe(conn, attempt = 0) {
    clearTimeout(this._subT);
    const run = (this._subRun = (this._subRun || 0) + 1);
    conn
      .subscribeMessage((cfg) => {
        if (run !== this._subRun) return;
        this.config = cfg ? normalize(cfg) : null;
        this._listeners.forEach((fn) => fn(this.config));
        this.update();
      }, { type: `${WS}/subscribe` }, { resubscribe: false })
      .catch((e) => {
        if (run !== this._subRun) return; // a newer connection has taken over
        if (attempt >= SUB_RETRIES) {
          console.warn("Glow Nav Bar: subscribe failed", e);
          return;
        }
        this._subT = setTimeout(() => this._subscribe(conn, attempt + 1), Math.min(60000, 2000 * 2 ** attempt));
      });
  }

  update() {
    const hass = getHass();
    const cfg = this.config;
    let show = !!(hass && cfg && cfg.buttons.length && cfg.dashboards.includes(firstSeg(location.pathname)));
    if (show && cfg.options.mobile_only && window.innerWidth > MOBILE_MAX) show = false;
    if (show && new URLSearchParams(location.search).has("edit")) show = false;
    const root = show ? findHuiRoot() : null;
    if (show && (!root || root.lovelace?.editMode)) show = false;
    const buttons = show ? visibleButtons(hass, cfg.buttons) : [];
    if (!buttons.length) {
      this._hide();
      return;
    }
    if (!this.el) {
      this.el = document.createElement("glow-nav-bar");
      this.el.addEventListener("glow-nav-select", (e) => navigate(e.detail.button.path));
      this.el.addEventListener("glow-nav-hold", (e) => runHold(getHass(), e.detail.hold));
    }
    if (!this.el.isConnected) document.body.appendChild(this.el);
    this.el.hidden = false;
    this.el.setData({
      buttons,
      active: activeIndex(buttons, location.pathname),
      labels: cfg.options.labels,
      haptics: cfg.options.haptics,
      dark: !!hass.themes?.darkMode,
      lang: strings(hass) === STRINGS.da ? "da" : "en",
      badges: buttons.map((b) => badgeOf(hass, b.badge)),
    });
    const r = root.getBoundingClientRect();
    if (r.width > 0) {
      this.el.style.setProperty("--gnb-center", `${Math.round(r.left + r.width / 2)}px`);
      this.el.style.setProperty("--gnb-avail", `${Math.round(r.width)}px`);
    }
    this._pad(root, cfg.options.labels ? 96 : 90);
  }

  /** Give the view room at the bottom so the last cards can scroll clear of the bar. */
  _pad(root, px) {
    if (this._padded && this._padded !== root) this._unpad();
    const sr = root.shadowRoot;
    if (!sr) return;
    let st = sr.getElementById(PAD_ID);
    if (!st) {
      st = document.createElement("style");
      st.id = PAD_ID;
      sr.appendChild(st);
    }
    const css = `#view, hui-view-container { padding-bottom: calc(${px}px + env(safe-area-inset-bottom, 0px)) !important; }`;
    if (st.textContent !== css) st.textContent = css;
    this._padded = root;
  }

  _unpad() {
    this._padded?.shadowRoot?.getElementById(PAD_ID)?.remove();
    this._padded = null;
  }

  _hide() {
    if (this.el) this.el.hidden = true;
    this._unpad();
  }
}

if (!window.__glowNavBar) {
  window.__glowNavBar = new GlowNavController();
  console.info(`%c GLOW NAV BAR %c ${VERSION} `, "background:#7c5cff;color:#fff;border-radius:3px 0 0 3px;padding:2px 4px", "background:#2b2b33;color:#fff;border-radius:0 3px 3px 0;padding:2px 4px");
}

/* ------------------------- The "Navigation" panel ------------------------- */

async function loadDashboards(hass) {
  let list = await hass.callWS({ type: "lovelace/dashboards/list" }).catch(() => null);
  if (!hass.user?.is_admin || !list) {
    // Non-admins only get to pick dashboards they can open themselves.
    const fromPanels = Object.values(hass.panels || {})
      .filter((p) => p.component_name === "lovelace" && p.url_path !== "lovelace")
      .map((p) => ({ url_path: p.url_path, title: p.title, icon: p.icon }));
    list = list ? list.filter((d) => hass.panels?.[d.url_path]) : fromPanels;
  }
  const defTitle = hass.panels?.lovelace?.title || "Overview";
  const all = [{ url_path: "lovelace", title: defTitle, icon: "mdi:view-dashboard", require_admin: false, def: true }, ...list];
  return Promise.all(all.map(async (d) => {
    let views = [];
    try {
      const cfg = await hass.callWS({ type: "lovelace/config", url_path: d.def ? null : d.url_path, force: false });
      views = (cfg?.views || []).map((v, i) => ({ path: v.path ?? String(i), title: v.title || v.path || `#${i + 1}`, icon: v.icon || null, subview: !!v.subview }));
    } catch (e) {
      // Strategy dashboards and dashboards without a stored config have no views to list.
    }
    return { url_path: d.url_path, title: d.title || d.url_path, icon: d.icon || "mdi:view-dashboard", require_admin: !!d.require_admin, views };
  }));
}

class GlowNavBarPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._cfg = null;
    this._saved = "";
    this._dash = null;
    this._custom = new Set();
    this._open = new Set(); // buttons whose badge / long press fields are unfolded
    this._msg = "";
    this._err = "";
    this._busy = false;
    this._users = null;
    this._uid = null;
  }

  connectedCallback() {
    // Properties set before this element was upgraded would shadow the setters.
    for (const k of ["hass", "narrow", "panel"]) {
      if (Object.prototype.hasOwnProperty.call(this, k)) {
        const v = this[k];
        delete this[k];
        this[k] = v;
      }
    }
  }

  set hass(h) {
    const first = !this._hass;
    this._hass = h;
    if (first) {
      this._render();
      this._load();
    } else this._refreshHeader();
  }
  get hass() {
    return this._hass;
  }
  set narrow(n) {
    this._narrow = n;
    this._refreshHeader();
  }
  set panel(p) {
    this._panel = p;
  }

  get t() {
    return strings(this._hass);
  }

  async _load() {
    try {
      const admin = !!this._hass.user?.is_admin;
      const [dash, users] = await Promise.all([
        loadDashboards(this._hass),
        admin ? this._hass.callWS({ type: `${WS}/users` }).catch(() => null) : null,
      ]);
      this._dash = dash;
      this._users = users;
      this._uid = this._hass.user?.id || null;
      await this._loadUser();
    } catch (e) {
      this._err = `${this.t.errSave}: ${e.message || e}`;
    }
    this._render();
  }

  async _loadUser() {
    const msg = { type: `${WS}/config` };
    if (this._uid && this._uid !== this._hass.user?.id) msg.user_id = this._uid;
    this._cfg = normalize(await this._hass.callWS(msg));
    this._saved = JSON.stringify(this._cfg);
    this._custom.clear();
    const known = new Set(this._destinations().map((o) => o.value));
    this._cfg.buttons.forEach((b) => !known.has(b.path) && this._custom.add(b.id));
    this._msg = "";
    this._err = "";
    this._pvActive = 0;
  }

  async _switchUser(uid) {
    if (uid === this._uid) return;
    if (this._dirty && !window.confirm(this.t.switchConfirm)) {
      this._render();
      return;
    }
    this._uid = uid;
    this._cfg = null;
    this._render();
    try {
      await this._loadUser();
    } catch (e) {
      this._err = `${this.t.errSave}: ${e.message || e}`;
    }
    this._render();
  }

  get _dirty() {
    return !!this._cfg && JSON.stringify(this._cfg) !== this._saved;
  }

  _destinations() {
    const t = this.t;
    const out = [];
    for (const d of this._dash || []) {
      out.push({ group: d.title, value: `/${d.url_path}`, label: `${d.title} (${t.start})`, icon: d.icon, name: d.title });
      for (const v of d.views) {
        out.push({ group: d.title, value: `/${d.url_path}/${v.path}`, label: `${d.title} › ${v.title}`, icon: v.icon || d.icon, name: v.title });
      }
    }
    for (const [p, icon] of OTHER_PAGES) {
      if (this._hass?.panels?.[p]) out.push({ group: t.other, value: `/${p}`, label: t.pages[p] || p, icon, name: t.pages[p] || p });
    }
    return out;
  }

  _refreshHeader() {
    const btn = this.shadowRoot.querySelector("ha-menu-button");
    if (btn) {
      btn.hass = this._hass;
      btn.narrow = this._narrow;
    }
    const pv = this.shadowRoot.querySelector("glow-nav-bar[preview]");
    if (pv && this._hass && this._cfg) pv.setData({ dark: !!this._hass.themes?.darkMode, badges: this._cfg.buttons.map((b) => badgeOf(this._hass, b.badge)) });
  }

  _css() {
    return `
      :host { display:block; min-height:100vh; background: var(--lovelace-background, var(--primary-background-color)); color: var(--primary-text-color); font-family: var(--ha-font-family-body, Roboto, sans-serif); }
      .top { position:sticky; top:0; z-index:3; display:flex; align-items:center; gap:8px; height:var(--header-height,56px); padding:0 12px; background: var(--app-header-background-color); -webkit-backdrop-filter: var(--app-header-backdrop-filter, blur(14px)); backdrop-filter: var(--app-header-backdrop-filter, blur(14px)); color: var(--app-header-text-color, var(--primary-text-color)); }
      .top h1 { font-size:20px; font-weight:500; margin:0; flex:1; }
      .ver { font-size:12px; opacity:.7; }
      .wrap { max-width: 860px; margin: 0 auto; padding: 16px 16px 140px; display:grid; gap:16px; }
      .card { border-radius: var(--ha-card-border-radius, 20px); background: var(--ha-card-background, var(--card-background-color)); -webkit-backdrop-filter: var(--ha-card-backdrop-filter, none); backdrop-filter: var(--ha-card-backdrop-filter, none); border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color)); box-shadow: var(--ha-card-box-shadow, none); padding: 16px; }
      h2 { font-size:15px; font-weight:600; margin:0 0 4px; }
      p.sub { margin:0 0 12px; color: var(--secondary-text-color); font-size:13px; }
      .note { margin:12px 0 0; color: var(--secondary-text-color); font-size:12px; }
      .warn { color: var(--warning-color, #e6a100); font-size:13px; margin: 8px 0 0; }
      .err { color: var(--error-color); font-size:13px; margin: 8px 0 0; }
      .chips { display:flex; flex-wrap:wrap; gap:8px; }
      .chip { display:inline-flex; align-items:center; gap:6px; padding: 7px 12px 7px 8px; border-radius: 999px; cursor:pointer; font-size:14px; background: rgb(127 127 127 / .12); border: 1px solid transparent; user-select:none; }
      .chip input { display:none; }
      .chip ha-icon { --mdc-icon-size: 18px; opacity:.75; }
      .chip.on { background: color-mix(in srgb, var(--primary-color) 16%, transparent); border-color: color-mix(in srgb, var(--primary-color) 45%, transparent); color: var(--primary-color); }
      .chip.on ha-icon { opacity:1; }
      .chip .lock { font-size: 11px; opacity:.6; }
      .rows { display:grid; gap:10px; }
      .brow { display:grid; grid-template-columns: 44px minmax(0,1fr) minmax(0,1.4fr) auto; gap:8px; align-items:center; padding:10px; border-radius:16px; background: rgb(127 127 127 / .08); }
      .brow .ic { width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; background: color-mix(in srgb, var(--primary-color) 14%, transparent); color: var(--primary-color); }
      .brow .fields { display:grid; gap:6px; min-width:0; }
      .brow .dest { display:grid; gap:6px; min-width:0; }
      .acts { display:flex; gap:2px; }
      details.more { grid-column: 1 / -1; min-width:0; }
      details.more summary { cursor:pointer; font-size:13px; color: var(--primary-color); padding: 4px 2px; list-style-position: inside; }
      .moreg { display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap:10px; padding-top:6px; align-items:start; }
      .moreg .col { display:grid; gap:6px; min-width:0; }
      .help { font-size:11px; color: var(--secondary-text-color); }
      @media (max-width: 640px) {
        .moreg { grid-template-columns: minmax(0,1fr); }
        .brow { grid-template-columns: 44px minmax(0,1fr) auto; }
        .brow .dest { grid-column: 1 / -1; }
        .brow .acts { grid-column: 3; grid-row: 1; flex-direction: column; }
      }
      label.f { display:grid; gap:3px; font-size:11px; color: var(--secondary-text-color); min-width:0; }
      input[type=text], select { font: inherit; font-size:14px; color: var(--primary-text-color); background: var(--input-fill-color, rgb(127 127 127 / .1)); border: 1px solid var(--input-idle-line-color, rgb(127 127 127 / .3)); border-radius: 10px; padding: 8px 10px; min-width:0; width:100%; box-sizing:border-box; }
      input[type=text]:focus, select:focus { outline: 2px solid var(--primary-color); outline-offset: -1px; }
      ha-icon-picker { display:block; }
      button { font: inherit; cursor:pointer; border:0; border-radius: 12px; padding: 9px 14px; background: var(--primary-color); color: var(--text-primary-color, #fff); font-weight: 500; }
      button.ghost { background: rgb(127 127 127 / .14); color: var(--primary-text-color); }
      button.icon { width:34px; height:34px; padding:0; display:inline-flex; align-items:center; justify-content:center; background:none; color: var(--secondary-text-color); border-radius:10px; }
      button.icon:hover:not(:disabled) { background: rgb(127 127 127 / .14); color: var(--primary-text-color); }
      button.icon ha-icon { --mdc-icon-size: 20px; }
      button:disabled { opacity:.4; cursor:default; }
      .addrow { margin-top: 12px; display:flex; gap:8px; align-items:center; }
      .opt { display:flex; align-items:center; justify-content:space-between; gap:12px; padding: 8px 0; font-size:14px; }
      .opt + .opt { border-top: 1px solid var(--divider-color); }
      .sw { position:relative; width:44px; height:26px; flex:none; }
      .sw input { opacity:0; width:0; height:0; position:absolute; }
      .sw span { position:absolute; inset:0; border-radius:999px; background: rgb(127 127 127 / .35); transition: background .2s; cursor:pointer; }
      .sw span::after { content:""; position:absolute; top:3px; left:3px; width:20px; height:20px; border-radius:50%; background:#fff; box-shadow: 0 1px 3px rgb(0 0 0 / .3); transition: transform .2s; }
      .sw input:checked + span { background: var(--primary-color); }
      .sw input:checked + span::after { transform: translateX(18px); }
      .pv { padding: 28px 12px; border-radius: 16px; background: linear-gradient(135deg, color-mix(in srgb, var(--primary-color) 35%, transparent), rgb(127 127 127 / .15) 55%, color-mix(in srgb, var(--accent-color, #ff9800) 30%, transparent)); }
      .savebar { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(18px + env(safe-area-inset-bottom, 0px)); z-index: 4; display:flex; align-items:center; gap:10px; padding: 8px 8px 8px 16px; border-radius: 999px; background: var(--ha-card-background, var(--card-background-color)); -webkit-backdrop-filter: blur(20px) saturate(1.6); backdrop-filter: blur(20px) saturate(1.6); border: 1px solid var(--divider-color); box-shadow: 0 10px 30px -8px rgb(0 0 0 / .35); font-size:14px; white-space:nowrap; }
      .savebar[hidden] { display:none; }
      .savebar button { border-radius: 999px; }
      .toast { color: var(--success-color, #43a047); font-size:13px; }
      .empty { color: var(--secondary-text-color); font-size:14px; padding: 6px 0; }
    `;
  }

  _iconField(b) {
    if (customElements.get("ha-icon-picker")) return `<div class="picker" data-id="${esc(b.id)}"></div>`;
    return `<input type="text" data-k="icon" data-id="${esc(b.id)}" value="${esc(b.icon)}" placeholder="mdi:home" spellcheck="false">`;
  }

  _render() {
    const t = this.t;
    const cfg = this._cfg;
    const top = `<div class="top"><ha-menu-button></ha-menu-button><h1>${t.title}</h1><span class="ver">Glow Nav Bar v${VERSION}</span></div>`;
    if (!cfg || !this._dash) {
      this.shadowRoot.innerHTML = `<style>${this._css()}</style>${top}<div class="wrap"><div class="card"><div class="empty">${this._err ? `<span class="err">${esc(this._err)}</span>` : t.loading}</div></div></div>`;
      this._refreshHeader();
      return;
    }
    const dests = this._destinations();
    const groups = [...new Set(dests.map((d) => d.group))];
    const destSelect = (b) => {
      const custom = this._custom.has(b.id);
      return `<select data-k="dest" data-id="${esc(b.id)}">
        ${groups.map((g) => `<optgroup label="${esc(g)}">${dests.filter((d) => d.group === g).map((d) => `<option value="${esc(d.value)}" ${!custom && d.value === b.path ? "selected" : ""}>${esc(d.label)}</option>`).join("")}</optgroup>`).join("")}
        <option value="__custom" ${custom ? "selected" : ""}>${t.custom}</option>
      </select>${custom ? `<input type="text" data-k="path" data-id="${esc(b.id)}" value="${esc(b.path)}" placeholder="${esc(t.customPh)}" spellcheck="false">` : ""}`;
    };
    const entityField = (b, k, value) => `<input type="text" list="gnb-entities" data-ent="${k}" data-id="${esc(b.id)}" value="${esc(value)}" placeholder="${esc(t.entityPh)}" autocapitalize="off" autocorrect="off" spellcheck="false">`;
    const more = (b) => {
      const type = b.hold?.type || "";
      const opts = [["", t.holdNone], ["lights_off", t.holdLights], ["entity", t.holdEntity], ["navigate", t.holdNav]];
      const target = type === "entity" ? `${entityField(b, "hold", b.hold.entity_id)}<span class="help">${t.holdEntityHelp}</span>`
        : type === "navigate" ? `<select data-k="holdpath" data-id="${esc(b.id)}">${dests.some((d) => d.value === b.hold.path) ? "" : `<option value="${esc(b.hold.path)}" selected>${esc(b.hold.path)}</option>`}${groups.map((g) => `<optgroup label="${esc(g)}">${dests.filter((d) => d.group === g).map((d) => `<option value="${esc(d.value)}" ${d.value === b.hold.path ? "selected" : ""}>${esc(d.label)}</option>`).join("")}</optgroup>`).join("")}</select>` : "";
      return `<details class="more" data-id="${esc(b.id)}" ${this._open.has(b.id) ? "open" : ""}><summary>${t.more}${b.badge || type ? " •" : ""}</summary>
          <div class="moreg">
            <div class="col"><label class="f">${t.badge}${entityField(b, "badge", b.badge)}</label><span class="help">${t.badgeHelp}</span></div>
            <div class="col"><label class="f">${t.hold}<select data-k="hold" data-id="${esc(b.id)}">${opts.map(([v, l]) => `<option value="${v}" ${v === type ? "selected" : ""}>${l}</option>`).join("")}</select></label>${target}</div>
          </div></details>`;
    };
    const n = cfg.buttons.length;
    const rows = cfg.buttons.map((b, i) => `<div class="brow">
        <div class="ic"><ha-icon icon="${esc(b.icon || "mdi:circle-outline")}"></ha-icon></div>
        <div class="fields">
          <label class="f">${t.label}<input type="text" data-k="label" data-id="${esc(b.id)}" value="${esc(b.label)}" maxlength="40"></label>
          <label class="f">${t.icon}${this._iconField(b)}</label>
        </div>
        <div class="dest"><label class="f">${t.dest}${destSelect(b)}</label></div>
        <div class="acts">
          <button class="icon" data-act="up" data-i="${i}" title="${t.up}" ${i === 0 ? "disabled" : ""}><ha-icon icon="mdi:arrow-up"></ha-icon></button>
          <button class="icon" data-act="down" data-i="${i}" title="${t.down}" ${i === n - 1 ? "disabled" : ""}><ha-icon icon="mdi:arrow-down"></ha-icon></button>
          <button class="icon" data-act="del" data-i="${i}" title="${t.remove}"><ha-icon icon="mdi:close"></ha-icon></button>
        </div>
        ${more(b)}
      </div>`).join("");
    const chips = this._dash.map((d) => {
      const on = cfg.dashboards.includes(d.url_path);
      return `<label class="chip ${on ? "on" : ""}"><input type="checkbox" data-dash="${esc(d.url_path)}" ${on ? "checked" : ""}><ha-icon icon="${esc(d.icon)}"></ha-icon>${esc(d.title)}${d.require_admin ? `<ha-icon class="lock" icon="mdi:shield-account" title="admin"></ha-icon>` : ""}</label>`;
    }).join("");
    const opt = (k, label) => `<div class="opt"><span>${label}</span><label class="sw"><input type="checkbox" data-opt="${k}" ${cfg.options[k] ? "checked" : ""}><span></span></label></div>`;

    const me = this._hass.user?.id;
    const userCard = this._users && this._users.length > 1 ? `<div class="card">
          <h2>${t.forWho}</h2><p class="sub">${t.userSub}</p>
          <select id="user">${this._users.map((u) => `<option value="${esc(u.id)}" ${u.id === this._uid ? "selected" : ""}>${esc(u.name)}${u.id === me ? ` (${t.me})` : ""} – ${u.has_bar ? t.hasBar : t.noBar}</option>`).join("")}</select>
        </div>` : "";
    this.shadowRoot.innerHTML = `<style>${this._css()}</style>${top}
      <div class="wrap">
        ${userCard}
        <div class="card">
          <h2>${t.dashTitle}</h2><p class="sub">${t.dashSub}</p>
          <div class="chips">${chips}</div>
          ${cfg.dashboards.length ? "" : `<p class="warn">${t.noDash}</p>`}
        </div>
        <div class="card">
          <h2>${t.btnTitle}</h2><p class="sub">${t.btnSub}</p>
          <div class="rows">${rows || `<div class="empty">${t.noButtons}</div>`}</div>
          <div class="addrow"><button class="ghost" data-act="add" ${n >= MAX_BUTTONS ? "disabled" : ""}>+ ${t.add}</button></div>
          <p class="note">${t.adminNote}</p>
        </div>
        <div class="card">
          <h2>${t.preview}</h2><p class="sub">${t.previewSub}</p>
          <div class="pv"><glow-nav-bar preview></glow-nav-bar></div>
        </div>
        <div class="card">
          <h2>${t.optTitle}</h2>
          ${opt("labels", t.optLabels)}${opt("mobile_only", t.optMobile)}${opt("haptics", t.optHaptics)}
        </div>
      </div>
      <datalist id="gnb-entities">${Object.values(this._hass.states || {}).map((s) => `<option value="${esc(s.entity_id)}">${esc(s.attributes?.friendly_name || "")}</option>`).join("")}</datalist>
      <div class="savebar" hidden></div>`;
    this._refreshHeader();
    this._mountPickers();
    this._updatePreview();
    this._bind();
    this._updateSaveBar();
  }

  _updateSaveBar() {
    const bar = this.shadowRoot.querySelector(".savebar");
    if (!bar) return;
    const t = this.t;
    const dirty = this._dirty;
    bar.hidden = !(dirty || this._msg || this._err);
    if (bar.hidden) return;
    bar.innerHTML = `${this._err ? `<span class="err" style="margin:0">${esc(this._err)}</span>` : dirty ? `<span>${t.unsaved}</span>` : `<span class="toast">${t.saved}</span>`}
      ${dirty ? `<button class="ghost" data-act="revert" ${this._busy ? "disabled" : ""}>${t.revert}</button><button data-act="save" ${this._busy ? "disabled" : ""}>${this._busy ? "…" : t.save}</button>` : ""}`;
    bar.querySelector('[data-act="revert"]')?.addEventListener("click", () => this._revert());
    bar.querySelector('[data-act="save"]')?.addEventListener("click", () => this._save());
  }

  _revert() {
    this._cfg = JSON.parse(this._saved);
    this._custom.clear();
    const known = new Set(this._destinations().map((o) => o.value));
    this._cfg.buttons.forEach((b) => !known.has(b.path) && this._custom.add(b.id));
    this._err = "";
    this._msg = "";
    this._render();
  }

  _mountPickers() {
    if (!customElements.get("ha-icon-picker")) return;
    this.shadowRoot.querySelectorAll(".picker").forEach((host) => {
      const b = this._cfg.buttons.find((x) => x.id === host.dataset.id);
      if (!b) return;
      const p = document.createElement("ha-icon-picker");
      p.hass = this._hass;
      p.value = b.icon;
      p.addEventListener("value-changed", (e) => {
        b.icon = e.detail?.value || "";
        this._softUpdate(b.id);
      });
      host.appendChild(p);
    });
  }

  _updatePreview() {
    const pv = this.shadowRoot.querySelector("glow-nav-bar[preview]");
    if (!pv || !this._cfg) return;
    const buttons = this._cfg.buttons;
    if (!this._pvBound) this._pvBound = new WeakSet();
    if (!this._pvBound.has(pv)) {
      this._pvBound.add(pv);
      pv.addEventListener("glow-nav-select", (e) => {
        this._pvActive = e.detail.index;
      });
    }
    pv.hidden = !buttons.length;
    pv.setData({
      buttons,
      active: Math.min(this._pvActive ?? 0, buttons.length - 1),
      labels: this._cfg.options.labels,
      haptics: false,
      dark: !!this._hass?.themes?.darkMode,
      badges: buttons.map((b) => badgeOf(this._hass, b.badge)),
    });
  }

  /** Update preview, row icon and save bar without rebuilding inputs (keeps focus). */
  _softUpdate(id) {
    const b = this._cfg.buttons.find((x) => x.id === id);
    const i = this._cfg.buttons.indexOf(b);
    const ic = this.shadowRoot.querySelectorAll(".brow .ic ha-icon")[i];
    if (ic && b) ic.setAttribute("icon", b.icon || "mdi:circle-outline");
    this._updatePreview();
    this._msg = "";
    this._err = "";
    this._updateSaveBar();
  }

  _bind() {
    const $$ = (s) => [...this.shadowRoot.querySelectorAll(s)];
    const cfg = this._cfg;
    const byId = (id) => cfg.buttons.find((x) => x.id === id);
    this.shadowRoot.getElementById("user")?.addEventListener("change", (e) => this._switchUser(e.target.value));
    $$("[data-dash]").forEach((el) => el.addEventListener("change", () => {
      const u = el.dataset.dash;
      cfg.dashboards = el.checked ? [...new Set([...cfg.dashboards, u])] : cfg.dashboards.filter((x) => x !== u);
      this._touch();
    }));
    $$("[data-opt]").forEach((el) => el.addEventListener("change", () => {
      cfg.options[el.dataset.opt] = el.checked;
      this._touch();
    }));
    $$("input[data-k]").forEach((el) => el.addEventListener("input", () => {
      const b = byId(el.dataset.id);
      if (!b) return;
      b[el.dataset.k] = el.dataset.k === "label" ? el.value : el.value.trim();
      this._softUpdate(b.id);
    }));
    $$("details.more").forEach((el) => el.addEventListener("toggle", () => (el.open ? this._open.add(el.dataset.id) : this._open.delete(el.dataset.id))));
    $$("input[data-ent]").forEach((el) => el.addEventListener("input", () => {
      const b = byId(el.dataset.id);
      if (!b) return;
      const v = el.value.trim();
      if (el.dataset.ent === "hold") b.hold = { type: "entity", entity_id: v };
      else if (v) b.badge = v;
      else delete b.badge;
      this._softUpdate(b.id);
    }));
    $$("select[data-k=hold]").forEach((el) => el.addEventListener("change", () => {
      const b = byId(el.dataset.id);
      if (!b) return;
      if (!el.value) delete b.hold;
      else if (el.value === "entity") b.hold = { type: "entity", entity_id: "" };
      else if (el.value === "navigate") b.hold = { type: "navigate", path: this._destinations()[0]?.value || "/" };
      else b.hold = { type: el.value };
      this._touch();
    }));
    $$("select[data-k=holdpath]").forEach((el) => el.addEventListener("change", () => {
      const b = byId(el.dataset.id);
      if (!b) return;
      b.hold = { type: "navigate", path: el.value };
      this._touch();
    }));
    $$("select[data-k=dest]").forEach((el) => el.addEventListener("change", () => {
      const b = byId(el.dataset.id);
      if (!b) return;
      if (el.value === "__custom") {
        this._custom.add(b.id);
        b.path = "/";
      } else {
        this._custom.delete(b.id);
        const prev = this._destinations().find((d) => d.value === b.path);
        const d = this._destinations().find((x) => x.value === el.value);
        b.path = el.value;
        // Fill name and icon from the destination when they are empty or still the previous defaults.
        if (d && (!b.label || (prev && b.label === prev.name))) b.label = d.name;
        if (d?.icon && (!b.icon || b.icon === "mdi:circle-outline" || (prev && b.icon === prev.icon))) b.icon = d.icon;
      }
      this._touch();
    }));
    $$(".wrap [data-act]").forEach((el) => el.addEventListener("click", () => {
      const act = el.dataset.act;
      const i = Number(el.dataset.i);
      const list = cfg.buttons;
      if (act === "add" && list.length < MAX_BUTTONS) {
        list.push({ id: Math.random().toString(36).slice(2, 10), icon: "mdi:circle-outline", label: "", path: "" });
        const nb = list[list.length - 1];
        const first = this._destinations()[0];
        if (first) {
          nb.path = first.value;
          nb.label = first.name;
          nb.icon = first.icon || nb.icon;
        }
      } else if (act === "up" && i > 0) [list[i - 1], list[i]] = [list[i], list[i - 1]];
      else if (act === "down" && i < list.length - 1) [list[i + 1], list[i]] = [list[i], list[i + 1]];
      else if (act === "del") {
        this._custom.delete(list[i]?.id);
        list.splice(i, 1);
      } else if (act === "save") {
        this._save();
        return;
      }
      this._touch();
    }));
  }

  _touch() {
    this._msg = "";
    this._err = "";
    this._render();
  }

  async _save() {
    const t = this.t;
    const bad = this._cfg.buttons.find((b) => !(isUrl(b.path) || /^\/\S*/.test(b.path || "")) || (b.path || "") === "/");
    if (bad) {
      this._err = t.errPath.replace("{n}", bad.label || bad.icon || "?");
      this._render();
      return;
    }
    const badEnt = this._cfg.buttons.find((b) => (b.badge && !isEntity(b.badge)) || (b.hold?.type === "entity" && !isEntity(b.hold.entity_id)));
    if (badEnt) {
      this._err = t.errEntity.replace("{n}", badEnt.label || badEnt.icon || "?");
      this._open.add(badEnt.id);
      this._render();
      return;
    }
    this._busy = true;
    this._render();
    try {
      const msg = { type: `${WS}/config/save`, config: this._cfg };
      if (this._uid && this._uid !== this._hass.user?.id) msg.user_id = this._uid;
      const res = await this._hass.callWS(msg);
      const u = this._users?.find((x) => x.id === (this._uid || this._hass.user?.id));
      if (u) u.has_bar = !!res?.buttons?.length;
      this._cfg = normalize(res);
      this._saved = JSON.stringify(this._cfg);
      this._msg = t.saved;
      this._err = "";
      setTimeout(() => {
        if (this._msg && !this._dirty) {
          this._msg = "";
          this._render();
        }
      }, 3500);
    } catch (e) {
      this._err = `${t.errSave}: ${e.message || e.code || e}`;
    }
    this._busy = false;
    this._render();
  }
}

if (!customElements.get("glow-nav-bar-panel")) customElements.define("glow-nav-bar-panel", GlowNavBarPanel);
