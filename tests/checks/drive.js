// Autopilot drives 32 s: node drive.js [car 0..2] [start z] [seed]
const { check, main } = require('../harness'), [car = 0, z = 0, seed = 12345] = process.argv.slice(2).map(Number);
main(() => check({ seed }, async ({ p, expect, log }) => {
  const r = await p.evaluate(([c, z0]) => {
    const B = buggy; document.getElementById('go').click(); const b = document.getElementById('bAuto'); if (b.getAttribute('aria-pressed') != 'true') b.click();
    B.setCam(0); B.setCar(c); B.goto(z0);
    let flips = 0, resets = 0, bad = 0, ms = 0, roll = 0, last = B.car.p.z; const n = 60 * 32;
    for (let i = 0; i < n; i++) {
      const t = performance.now(); B.tick(1 / 60); ms += performance.now() - t; B.stream(B.car.p.z, 1, 6);
      roll = Math.max(roll, Math.abs(B.lean.b)); if (B.car.flip > 1.5) flips++; if (Math.abs(B.car.p.z - last) > 3) resets++; last = B.car.p.z; if (!isFinite(B.car.p.x)) bad++;
    }
    return { distance: B.car.p.z - z0 | 0, flips, resets, bad, tickMs: +(ms / n).toFixed(2), rollDeg: +(roll * 57.3).toFixed(1) };
  }, [car, z]);
  log(JSON.stringify(r));
  expect(r.bad === 0, 'position became NaN'); expect(r.flips === 0, 'the car flipped'); expect(r.resets === 0, 'the car was reset or teleported'); expect(r.distance > 250, 'the car got stuck');
}));
