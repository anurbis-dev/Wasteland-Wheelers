// Changing the car on the title screen: the old one fades, the new one drops in and lands, the camera does not cut, the logo stays
const { check, main } = require('../harness');
main(() => check({ width: 420, height: 760 }, async ({ p, expect, log }) => {
  for (const at of [0, 90, 400, 900]) {
    const r = await p.evaluate(at => { const B = buggy, id = B.spec.id, rel = () => B.cam.position.clone().sub(B.car.p); for (let i = 0; i < 60 + at; i++) { B.tick(1 / 60); if (i % 8 == 0) B.stream(B.car.p.z, 1, 40); } document.getElementById('cNext').click();
      let jump = 0, last = B.cam.position.clone(), air = 0, seen = [], c; for (let i = 0; i < 150; i++) { B.tick(1 / 60); c = B.cam.position; if (!seen.landed) jump = Math.max(jump, c.distanceTo(last) - B.car.v.length() / 60); last = c.clone(); if (B.spec.id != id && !seen.landed) { if (B.car.wheels.some(w => w.con)) seen.landed = 1; else air++; } if (i % 25 == 0) B.render(); }
      return { from: id, to: B.spec.id, landed: !!seen.landed, airSeconds: +(air / 60).toFixed(2), cameraJump: +jump.toFixed(2), upright: B.lean && B.car.flip == 0, done: B.swap.a == 1 && B.swap.to < 0, logo: document.querySelector('.lk').offsetHeight > 0, wipe: !!document.querySelector('.wipe'), gl: B.R.getContext().getError() }; }, at);
    log(JSON.stringify(r)); expect(r.from != r.to && r.done, 'the car did not change'); expect(r.landed && r.airSeconds < .9, 'the new car does not land'); expect(r.cameraJump < .2, 'the camera jumps'); expect(r.logo && !r.wipe, 'the logo is covered'); expect(r.gl === 0, 'WebGL error');
  }
  const f = await p.evaluate(() => { document.getElementById('cNext').click(); document.getElementById('cNext').click(); for (let i = 0; i < 10; i++) buggy.tick(1 / 60); const want = (buggy.swap.to); buggy.takeOver(); return { a: buggy.swap.a, to: buggy.swap.to, want, car: buggy.OPT.car }; });
  log('start in the middle of a change', JSON.stringify(f)); expect(f.a === 1 && f.to === -1 && f.car === f.want, 'starting the game leaves the change unfinished');
}));
