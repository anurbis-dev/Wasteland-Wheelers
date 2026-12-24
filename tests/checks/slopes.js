// The chase camera on climbs, descents and crests: the road ahead stays in sight and in the frame, and so does the car
const { check, main } = require('../harness');
main(() => check({ width: 400, height: 225 }, async ({ p, expect, log }) => {
  const rows = await p.evaluate(() => {
    const B = buggy, V = B.car.p.constructor, v = new V(), rows = []; document.getElementById('go').click(); const b = document.getElementById('bAuto');
    // the road point d metres ahead of the car, and whether the ground hides it from the camera
    const road = d => { const c = B.car.p, z = c.z + d, k = Math.max(0, 1 - d / 25), x = B.at(z).c + (c.x - B.at(c.z).c) * k; return [x, B.groundAt(x, z) + .15, z]; };
    const seen = q => { const c = B.cam.position; for (let i = 1; i < 40; i++) { const t = i / 40; if (c.y + (q[1] - c.y) * t < B.groundAt(c.x + (q[0] - c.x) * t, c.z + (q[2] - c.z) * t)) return 0; } return 1; };
    for (const z0 of [0, 300, 1500]) {
      B.setCam(0); B.goto(z0); if (b.getAttribute('aria-pressed') != 'true') b.click();
      const R = {}; let py = 0, jerk = 0;
      for (let i = 0; i < 60 * 25; i++) {
        B.tick(1 / 60); B.stream(B.car.p.z, 1, 6); const f = new V(0, 0, 1).applyQuaternion(B.cam.quaternion), pit = Math.asin(-f.y);
        if (i > 60) jerk = Math.max(jerk, Math.abs(pit - py) * 60); py = pit;
        if (i < 90 || i % 6) continue; B.cam.updateMatrixWorld(); const g = (road(16)[1] - road(0)[1]) / 16, k = g > .07 ? 'climb' : g < -.07 ? 'descent' : 'level', r = R[k] || (R[k] = { n: 0, see: 0, lo: 0, hi: 0, car: 0 });
        r.n++; let s = 0; for (let d = 6; d <= 36; d += 3) s += seen(road(d)); r.see += s / 11;
        v.set(...road(20)).project(B.cam); r.lo = Math.min(r.lo, v.y); r.hi = Math.max(r.hi, v.y); r.y = (r.y || 0) + v.y; v.copy(B.car.p).project(B.cam); r.car = Math.min(r.car, v.y);
      }
      for (const k in R) { const r = R[k]; rows.push({ z: z0, on: k, n: r.n, see: +(r.see / r.n).toFixed(2), roadY: +(r.y / r.n).toFixed(2), lo: +r.lo.toFixed(2), hi: +r.hi.toFixed(2), car: +r.car.toFixed(2), turn: +jerk.toFixed(2) }); }
    }
    return rows;
  });
  for (const r of rows) {
    log(JSON.stringify(r)); const at = `${r.on} from ${r.z} m: `; if (r.n < 10) continue;
    expect(r.see > (r.on == 'climb' ? .7 : .9), at + 'the ground hides the road ahead'); expect(r.roadY > -.04 && r.roadY < .2, at + 'the road ahead leaves its place in the frame');
    expect(r.car > -.75, at + 'the car sinks out of the frame'); expect(r.turn < 1.2, at + 'the camera nods');
  }
  for (const k of ['climb', 'descent']) expect(rows.some(r => r.on == k && r.n >= 10), 'no ' + k + ' on the way');
}));
