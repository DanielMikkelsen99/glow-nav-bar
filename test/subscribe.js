// node test/subscribe.js — exactly one live subscription, also after reconnects and while Home Assistant starts.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const timers = [];
const ready = [];
let live = [];
let fail = 0;
const conn = {
  subscribeMessage(cb, msg, opts) {
    assert.strictEqual(opts.resubscribe, false);
    if (fail > 0) { fail--; return Promise.reject(new Error('unknown_command')); }
    live.push(cb);
    return Promise.resolve(() => {});
  },
  addEventListener: (name, fn) => name === 'ready' && ready.push(fn),
};
const window = { addEventListener() {} };
const ctx = {
  window, console: { info() {}, warn() {} }, HTMLElement: class {}, customElements: { get: () => null, define() {} },
  navigator: { language: 'en' }, location: { pathname: '/', search: '' }, URLSearchParams,
  document: { querySelector: () => ({ hass: { connection: conn } }) },
  setInterval() {}, clearTimeout: (t) => t && (t.off = true), requestAnimationFrame() {},
  setTimeout: (fn, ms) => { const t = { fn, ms }; timers.push(t); return t; },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../custom_components/glow_nav_bar/www/glow-nav-bar.js'), 'utf8'), ctx);
const settle = () => new Promise((r) => setImmediate(r));
const runTimers = async () => { for (const t of timers.splice(0)) if (!t.off) t.fn(); await settle(); };
const reconnect = async () => { live = []; ready.forEach((fn) => fn()); await settle(); }; // the server forgets old subscriptions

(async () => {
  await settle();
  assert.strictEqual(live.length, 1);
  for (let i = 0; i < 5; i++) { await reconnect(); assert.strictEqual(live.length, 1); }

  fail = 3; // Home Assistant restarts: the command is unknown at first
  await reconnect();
  assert.strictEqual(live.length, 0);
  for (let i = 0; i < 3; i++) await runTimers();
  assert.strictEqual(live.length, 1);
  live[0]({ dashboards: ['x'], buttons: [], options: {} });
  assert.strictEqual(window.__glowNavBar.config.dashboards[0], 'x');

  fail = 1; // a retry that is waiting is dropped when the connection is made anew
  await reconnect();
  await reconnect();
  await runTimers();
  assert.strictEqual(live.length, 1);
  console.log('ok');
})().catch((e) => { console.error(e); process.exit(1); });
