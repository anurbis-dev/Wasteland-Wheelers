// The real frame loop with the menu, the graphics tab and a jump to another zone
const { check, main, out } = require('../harness'), path = require('path');
main(() => check({ width: 844, height: 390 }, async ({ p, expect, log }) => {
  await p.evaluate(() => { window.__manual = 0; document.getElementById('go').click(); }); await p.waitForTimeout(6000);
  await p.evaluate(() => { document.getElementById('bMenu').click(); document.getElementById('t-gfx').click(); }); await p.waitForTimeout(1500);
  await p.evaluate(() => [...document.querySelectorAll('#gZones button')].find(b => b.textContent == 'Затерянный лес').click()); await p.waitForTimeout(5000);
  const r = await p.evaluate(() => ({ z: buggy.car.p.z | 0, triangles: buggy.R.info.render.triangles, calls: buggy.R.info.render.calls, overflow: document.documentElement.scrollWidth > innerWidth, glError: buggy.R.getContext().getError() }));
  await p.screenshot({ path: path.join(out, 'live.png') }); await p.evaluate(() => document.getElementById('mClose').click()); await p.waitForTimeout(1500);
  log(JSON.stringify(r)); expect(r.z > 200, 'did not jump to the forest'); expect(r.triangles > 1e5, 'the scene is empty'); expect(!r.overflow, 'the page scrolls sideways'); expect(r.glError === 0, 'WebGL error');
}));
