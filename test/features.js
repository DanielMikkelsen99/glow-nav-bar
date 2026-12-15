// node test/features.js — badges and long press, on the bar and in the panel (headless Chrome).
const assert = require('assert');
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const SHOTS = process.env.SHOTS; // folder for screenshots, optional

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route('http://ha.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body style="margin:0;background:linear-gradient(135deg,#2b3a67,#7d5ba6 60%,#e09f7d);height:100vh"></body></html>' }));
  await p.goto('http://ha.test/home/start');
  await p.evaluate(() => {
    const st = (id, state, name) => ({ entity_id: id, state, attributes: { friendly_name: name } });
    window.calls = [];
    window.toasts = [];
    const cfg = { dashboards: ['home'], options: { labels: true }, buttons: [
      { id: 'a', icon: 'mdi:home', label: 'Hjem', path: '/home/start', hold: { type: 'lights_off' } },
      { id: 'b', icon: 'mdi:check', label: 'Opgaver', path: '/todo', badge: 'todo.x', hold: { type: 'entity', entity_id: 'scene.nat' } },
      { id: 'c', icon: 'mdi:water', label: 'Kælder', path: '/home/kaelder', badge: 'binary_sensor.leak', hold: { type: 'entity', entity_id: 'switch.pump' } },
      { id: 'd', icon: 'mdi:cog', label: 'Mere', path: '/home/mere', badge: 'sensor.gone' } ] };
    window.hass = { language: 'da', user: { id: 'u', is_admin: false }, themes: { darkMode: true }, panels: { home: { component_name: 'lovelace', url_path: 'home', title: 'Forside', icon: 'mdi:home' }, todo: {} },
      states: { 'todo.x': st('todo.x', '3', 'Opgaver'), 'binary_sensor.leak': st('binary_sensor.leak', 'on', 'Lækage'), 'scene.nat': st('scene.nat', '', 'Godnat'), 'switch.pump': st('switch.pump', 'off', 'Pumpe'), 'sensor.gone': st('sensor.gone', 'unavailable', 'Væk') },
      callService: async (...a) => { calls.push(a); },
      callWS: async (m) => { if (m.type.endsWith('/save')) { window.saved = m.config; return m.config; } if (m.type.endsWith('/config') && m.type.startsWith('glow')) return cfg; if (m.type === 'lovelace/config') return { views: [{ path: 'start', title: 'Start' }, { path: 'kaelder', title: 'Kælder' }] }; throw new Error('x'); },
      connection: { addEventListener() {}, subscribeMessage: async (cb) => { cb(cfg); return () => {}; } } };
    customElements.define('ha-icon', class extends HTMLElement { connectedCallback() { this.style.cssText = 'display:inline-block;width:24px;height:24px;border-radius:7px;background:currentColor;opacity:.85'; } });
    const mk = (tag, parent) => { const e = document.createElement(tag); e.attachShadow({ mode: 'open' }); parent.appendChild(e); return e.shadowRoot; };
    const ha = mk('home-assistant', document.body);
    ha.host.hass = hass;
    ha.host.addEventListener('hass-notification', (e) => toasts.push(e.detail.message));
    const root = mk('hui-root', mk('ha-panel-lovelace', mk('home-assistant-main', ha)));
    root.host.style.cssText = 'display:block;width:100vw;height:10px';
  });
  await p.addScriptTag({ path: path.join(__dirname, '../custom_components/glow_nav_bar/www/glow-nav-bar.js') });
  await p.waitForTimeout(1300);
  const badges = () => p.evaluate(() => [...document.querySelector('glow-nav-bar').shadowRoot.querySelectorAll('.badge')].map((x) => (x.hidden ? '' : x.classList.contains('dot') ? 'dot' : x.textContent)));
  assert.deepStrictEqual(await badges(), ['', '3', 'dot', '']);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/bar.png`, clip: { x: 200, y: 780, width: 500, height: 120 } });

  // A badge follows its entity without the bar being rebuilt.
  await p.evaluate(() => { window.el = document.querySelector('glow-nav-bar').shadowRoot.querySelector('.item'); hass.states['todo.x'] = { ...hass.states['todo.x'], state: '120' }; hass.states['binary_sensor.leak'].state = 'off'; });
  await p.waitForTimeout(1100);
  assert.deepStrictEqual(await badges(), ['', '99+', '', '']);
  assert(await p.evaluate(() => el.isConnected));
  await p.evaluate(() => { hass.states['todo.x'].state = '0'; });
  await p.waitForTimeout(1100);
  assert.deepStrictEqual(await badges(), ['', '', '', '']);

  const at = async (i) => { const r = await p.evaluate((n) => { const q = document.querySelector('glow-nav-bar').shadowRoot.querySelectorAll('.item')[n].getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, i); return r; };
  const press = async (i, ms, dx = 0) => { const [x, y] = await at(i); await p.mouse.move(x, y); await p.mouse.down(); if (dx) await p.mouse.move(x + dx, y, { steps: 5 }); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(60); };
  const take = () => p.evaluate(() => ({ calls: calls.splice(0), toasts: toasts.splice(0), at: location.pathname }));

  await press(1, 700);
  assert.deepStrictEqual(await take(), { calls: [['scene', 'turn_on', { entity_id: 'scene.nat' }]], toasts: ['Godnat er kørt'], at: '/home/start' }); // held: no navigation
  await press(2, 700);
  assert.deepStrictEqual((await take()).calls, [['homeassistant', 'toggle', { entity_id: 'switch.pump' }]]);
  await press(0, 700);
  assert.deepStrictEqual((await take()).calls, [['light', 'turn_off', { entity_id: 'all' }]]);
  await press(0, 700, 60); // sliding is not a long press
  assert.deepStrictEqual((await take()).calls, []);
  await p.evaluate(() => history.replaceState(null, '', '/home/start'));
  await p.waitForTimeout(1100);
  await press(3, 700); // no long press set: an ordinary tap
  assert.strictEqual((await take()).at, '/home/mere');
  await press(2, 80);
  const tap = await take();
  assert(tap.at === '/home/kaelder' && !tap.calls.length);

  // The panel
  await p.evaluate(() => {
    document.body.style.cssText = 'margin:0;--primary-background-color:#f3f4f8;--card-background-color:#fff;--primary-text-color:#1c1c22;--secondary-text-color:#6b6b76;--primary-color:#5b6cff;--divider-color:#e2e2ea;--app-header-background-color:#fff;--error-color:#db4437';
    document.querySelector('glow-nav-bar').style.display = 'none';
    hass.states['todo.x'].state = '3';
    window.panel = document.createElement('glow-nav-bar-panel');
    panel.hass = hass;
    document.body.appendChild(panel);
  });
  await p.waitForTimeout(300);
  const q = (s) => p.locator('glow-nav-bar-panel').locator(s);
  await q('details.more summary').nth(3).click();
  await q('input[data-ent=badge]').nth(3).fill('forkert');
  await p.evaluate(() => panel._save());
  assert(await q('.savebar .err').innerText().then((t) => t.includes('Mere')));
  await q('input[data-ent=badge]').nth(3).fill('todo.x');
  await q('select[data-k=hold]').nth(3).selectOption('entity');
  assert(await p.evaluate(() => panel.shadowRoot.querySelectorAll('details.more')[3].open)); // stays open
  await q('input[data-ent=hold]').last().fill('scene.nat');
  await p.evaluate(() => panel._save());
  const saved = await p.evaluate(() => saved.buttons[3]);
  assert.deepStrictEqual([saved.badge, saved.hold], ['todo.x', { type: 'entity', entity_id: 'scene.nat' }]);
  if (SHOTS) {
    await p.setViewportSize({ width: 900, height: 1500 });
    await p.screenshot({ path: `${SHOTS}/panel.png` });
    await p.setViewportSize({ width: 390, height: 1500 });
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${SHOTS}/panel-mobil.png` });
  }
  assert.deepStrictEqual(errs, []);
  console.log('ok');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
