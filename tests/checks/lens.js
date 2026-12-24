// Dirt and water on the camera glass: particles near the camera stick, drops run down, everything clears by itself, the setting switches it off
const { check, main } = require('../harness');
main(() => check({ width: 800, height: 450 }, async ({ p, expect, log, snap }) => {
  await p.evaluate(() => document.getElementById('go').click()); await p.waitForFunction(() => !BRAND.busy && !document.getElementById('ui').classList.contains('demo'));
  const drive = () => p.evaluate(() => { const B = buggy, L = B.lens; B.goto(1000); B.setCam(1); B.keys.u = B.keys.b = 1; L.hits.fill(0); let max = 0, film = 0; for (let i = 0; i < 180; i++) { B.tick(1 / 60); max = Math.max(max, L.n); film = Math.max(film, L.film); } return { hits: [...L.hits], max, film: +film.toFixed(2) }; });
  const on = await drive(); await snap('lens');
  const drop = await p.evaluate(() => { const B = buggy, L = B.lens; B.keys.u = B.keys.b = 0; B.goto(1000); B.setCam(0); for (let i = 0; i < 5; i++) B.tick(1 / 60); const i = L.i; L.hit(1, .9, .5, .1, .5, .5, .5, 1); const y0 = L.A[i * 4 + 1]; let low = y0, t = 0; while (L.life[i] > 0 && t < 300) { B.tick(1 / 60); low = Math.min(low, L.A[i * 4 + 1]); t++; } return { run: +(y0 - low).toFixed(2), sec: +(t / 60).toFixed(1) }; });
  const cab = await p.evaluate(() => { const B = buggy; B.lens.hit(0, .5, .5, .1, .2, .1, .1, 1); B.tick(1 / 60); const a = B.lens.n; B.setCam(4); B.tick(1 / 60); return [a, B.lens.n]; });
  await p.evaluate(() => document.getElementById('o-lens').click()); const off = await drive();
  log(JSON.stringify({ on, drop, cab, off }), 'gl', await p.evaluate(() => buggy.R.getContext().getError()));
  expect(on.hits[0] + on.hits[2] > 8, 'too little sticks to the camera beside a spinning wheel'); expect(drop.run > .05, 'a drop does not run down'); expect(drop.sec < 3, 'a drop stays too long');
  expect(cab[0] > 0 && cab[1] === 0, 'the glass is not wiped in the cockpit'); expect(on.film > .1, 'dust does not cloud the glass'); expect(off.max === 0 && off.film === 0, 'the setting does not switch the effect off');
}));
