// Opens index.html in headless Chromium with the frame loop stopped, so a check steps the game itself through window.buggy.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(__dirname, 'out');
const TYPES = { '.html': 'text/html', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };

async function open({ seed = 12345, width = 1000, height = 562 } = {}) {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await browser.newPage({ viewport: { width, height } }), errors = [];
    p.on('pageerror', e => errors.push(e.stack.slice(0, 500)));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 900)); });
    await p.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.pathname.endsWith('three.module.min.js')) return r.fulfill({ path: require.resolve('three').replace(/three\.cjs$/, 'three.module.min.js'), contentType: 'text/javascript' });
      if (u.hostname === 'game.test') {
        const f = path.join(root, u.pathname === '/' ? 'index.html' : path.normalize(u.pathname));
        return fs.existsSync(f) ? r.fulfill({ path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }) : r.abort();
      }
      return /^fonts\./.test(u.hostname) ? r.continue() : r.abort(); // without a network the fallback font is used
    });
    await p.addInitScript(s => { window.claude = { hot: { data: { seed: s } } }; }, seed);
    await p.goto('http://game.test/', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('load') === null || window.buggy && buggy.chunks.size >= 7, null, { timeout: 90000 });
    await p.evaluate(() => { window.__manual = 1; });
    await p.waitForTimeout(300); await p.waitForFunction(() => !BRAND.busy, null, { timeout: 60000 });
    await p.evaluate(() => { const l = document.getElementById('load'); if (l) l.style.display = 'none'; });
    return { p, errors, close: () => browser.close(), snap: async n => { await p.evaluate(() => buggy.render()); await p.screenshot({ path: path.join(out, n + '.png') }); } };
  } catch (e) { await browser.close(); throw e; }
}
// run a check: print what it measured, fail on a broken expectation or any page error
async function check(opt, fn) {
  const g = await open(opt), bad = [];
  try { await fn({ ...g, expect: (ok, msg) => { if (!ok) bad.push(msg); }, log: (...a) => console.log('  ', ...a) }); } finally { await g.close(); }
  for (const e of g.errors) bad.push('page error: ' + e);
  for (const b of bad) console.log('   FAIL', b);
  if (bad.length) process.exitCode = 1;
}
const main = fn => fn().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { open, check, main, root, out };
