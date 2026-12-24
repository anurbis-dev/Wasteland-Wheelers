// A car left alone stands still on flat ground and on slopes, and its tracks and ridges do not move with it
const { check, main } = require('../harness');
main(() => check({ width: 400, height: 225 }, async ({ p, expect, log }) => {
  const rows = await p.evaluate(() => {
    const B = buggy, rows = []; document.getElementById('go').click(); const b = document.getElementById('bAuto');
    const T = B.scene.children.find(m => m.isMesh && m.geometry.attributes.ta).geometry.attributes.ta.data.array;
    for (let c = 0; c < 3; c++) for (const z of [0, 150, 700]) {
      B.setCar(c); B.goto(z); if (b.getAttribute('aria-pressed') != 'true') b.click();
      for (let i = 0; i < 180; i++) B.tick(1 / 60);
      b.click(); B.keys.h = 1; for (let i = 0; i < 600 && B.car.v.length() > .2; i++) B.tick(1 / 60); B.keys.h = 0; for (let i = 0; i < 360; i++) B.tick(1 / 60); // settle on the springs
     
      const at = B.car.p.clone(), t = Float32Array.from(T), h = Float32Array.from(B.heap.b); for (let i = 0; i < 60 * 5; i++) B.tick(1 / 60);
      let tr = 0, hp = 0; for (let i = 0; i < t.length; i++) tr = Math.max(tr, Math.abs(t[i] - T[i])); for (let i = 0; i < h.length; i++) if (i % 12 < 3) hp = Math.max(hp, Math.abs(h[i] - B.heap.b[i]));
      const f = B.car.p, e = .8, sl = Math.hypot(B.groundAt(f.x + e, f.z) - B.groundAt(f.x - e, f.z), B.groundAt(f.x, f.z + e) - B.groundAt(f.x, f.z - e)) / (2 * e);
      rows.push({ car: c, z, slope: +sl.toFixed(3), moved: +at.distanceTo(f).toFixed(4), v: +B.car.v.length().toFixed(3), wet: +B.car.wheels[0].wet.toFixed(2), slide: +B.snd.slide.toFixed(3), tracks: +tr.toFixed(4), ridges: +hp.toFixed(4) });
    }
    return rows;
  });
  // on a slope too steep to hold it the car slides down and the ground under it rustles; loose sand and stones sound different
  const steep = await p.evaluate(() => { const B = buggy, out = []; if (document.getElementById('bAuto').getAttribute('aria-pressed') == 'true') document.getElementById('bAuto').click(); B.setCar(0);
    for (const z of [0, 150, 700]) { B.goto(z); const s = B.at(z); let x = s.c, best = 0; for (let d = 0; d < s.l + s.tw * .7; d += .5) { const g = Math.abs(B.groundAt(s.c + d + 1, z) - B.groundAt(s.c + d - 1, z)) / 2; if (g > best && g < .75) { best = g; x = s.c + d; } }
      B.car.p.x = x; B.car.p.y = B.groundAt(x, z) + 1.3; B.keys.h = 1; let m = 0, v = 0, mix = []; for (let i = 0; i < 150; i++) { B.tick(1 / 60); if (i > 30 && B.snd.slide > m) { m = B.snd.slide; v = B.car.v.length(); mix = B.snd.slideMix.map(q => +q.toFixed(2)); } } B.keys.h = 0; out.push({ z, slope: +best.toFixed(2), slide: +m.toFixed(2), v: +v.toFixed(2), mix }); } return out; });
  for (const r of steep) log('steep', JSON.stringify(r)); expect(steep.some(r => r.slide > .2), 'a car sliding down a slope is silent');
  // off the gas at speed: the car slows down on any grade, forwards and backwards
  const coast = await p.evaluate(() => { const B = buggy, V = B.car.v.constructor, out = []; for (let c = 0; c < 3; c++) { B.setCar(c); for (const z of [60, 400, 700]) for (const dir of [1, -1]) { B.goto(z); for (let i = 0; i < 30; i++) B.tick(1 / 60); B.car.v.copy(new V(0, 0, 8 * dir).applyQuaternion(B.car.q)); for (const w of B.car.wheels) w.om = 8 * dir / w.r;
        let top = 0, end = 0, drop = 0; const y = B.car.p.y; for (let i = 0; i < 330; i++) { B.tick(1 / 60); end = B.car.v.length(); top = Math.max(top, end); drop = Math.max(drop, y - B.car.p.y); } out.push({ c, z, dir, top: +top.toFixed(2), end: +end.toFixed(2), drop: +drop.toFixed(1) }); } } return out; });
  for (const r of coast) { log('coast', JSON.stringify(r)); expect(r.top < 8.8 && r.end < 5, `car ${r.c} at ${r.z} m gains speed without gas`); }
  for (const r of rows) { log(JSON.stringify(r)); expect(r.moved < .01, `car ${r.car} at ${r.z} m creeps while parked`); expect(r.tracks < .01 && r.ridges < .01, `tracks of car ${r.car} at ${r.z} m move`); expect(r.slide < .01, `car ${r.car} at ${r.z} m rustles while it stands`); }
}));
