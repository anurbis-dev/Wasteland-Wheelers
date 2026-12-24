// The cabin is built when a car is chosen: entering the cockpit compiles nothing new. The head turns only a little with the wheel
const { check, main } = require('../harness');
main(() => check({ width: 640, height: 360 }, async ({ p, expect, log }) => {
  await p.evaluate(() => document.getElementById('go').click());
  for (const c of [1, 2, 0]) {
    const r = await p.evaluate(c => { const B = buggy, I = B.R.info; B.setCam(0); B.pickCar(c); B.tick(1 / 60); B.render(); const built = !!B.cab.hi, n = I.programs.length; B.setCam(4); B.tick(1 / 60); B.render(); return { car: B.spec.id, built, newPrograms: I.programs.length - n, glError: B.R.getContext().getError() }; }, c);
    log(JSON.stringify(r)); expect(r.built, r.car + ': cabin not built on choice'); expect(r.newPrograms === 0, r.car + ': shaders compiled on entering the cockpit'); expect(r.glError === 0, 'WebGL error');
  }
  const yaw = () => p.evaluate(() => { const B = buggy; for (let j = 0; j < 45; j++) B.tick(1 / 60); const f = B.car.p.clone().set(0, 0, -1).applyQuaternion(B.cam.quaternion).applyQuaternion(B.car.q.clone().conjugate()); return [B.car.steer, Math.atan2(f.x, f.z) * 57.3]; });
  await p.evaluate(() => { buggy.goto(1205); buggy.look(0, 0); }); await p.keyboard.down('KeyA'); const [st, y] = await yaw(); await p.keyboard.up('KeyA');
  log('steer', st.toFixed(2), 'head', y.toFixed(1) + '°'); expect(st > .3, 'the wheel did not turn'); expect(y > .5 && y < 5, 'head turn out of range');
}));
