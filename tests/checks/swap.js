// Changing the car on the title screen: the old one stops and leaves the picture, the new one drops in from above, the camera flies on evenly, the logo stays
const { check, main } = require('../harness');
main(() => check({ width: 420, height: 760 }, async ({ p, expect, log }) => {
  for (const [at, shot] of [[0, 1], [60, 2], [150, 0], [250, 4]]) {
    const r = await p.evaluate(([at, shot]) => { const B = buggy, id = B.spec.id, S = B.swap, tick = i => { B.tick(1 / 60); if (i % 8 == 0) B.stream(B.car.p.z, 1, 40); }; B.shot(shot); for (let i = 0; i < 60 + at; i++) tick(i); document.getElementById('cNext').click();
      const x = B.car.p.x, z = B.car.p.z, v0 = B.car.v.length(); let last = null, jerk = 0, pv = 0, braked = 0, wait = 0, land = 0, vEnd = 0, camV = [1e9, 0], top = 9, up = 1;
      for (let i = 0; i < 200; i++) { const was = B.spec.id; if (S.on == 1) { braked = Math.hypot(B.car.p.x - x, B.car.p.z - z); vEnd = B.car.v.length(); } tick(i); const c = B.cam.position.clone();
        if (was != B.spec.id) { wait = i / 60; top = B.car.p.clone().project(B.cam).y; }
        if (S.on == 2 && !land && B.car.wheels.some(w => w.con)) land = i / 60 - wait;
        if (last && S.on == 1 && i > 2) { const v = c.distanceTo(last) * 60; if (pv) jerk = Math.max(jerk, Math.abs(v - pv)); pv = v; } last = c; up = Math.min(up, B.car.p.clone().set(0, 1, 0).applyQuaternion(B.car.q).y); if (i % 66 == 0) B.render(); }
      return { shot, from: id, to: B.spec.id, v0: +v0.toFixed(1), stoppedIn: +braked.toFixed(1), vEnd: +vEnd.toFixed(1), goneAfter: +wait.toFixed(2), topY: +top.toFixed(2), fall: +land.toFixed(2), jerk: +jerk.toFixed(1), up: +up.toFixed(2), done: !S.on && S.to < 0, moving: B.car.v.length() > 4, logo: document.querySelector('.lk').offsetHeight > 0 && !document.querySelector('.wipe'), gl: B.R.getContext().getError() }; }, [at, shot]);
    log(JSON.stringify(r)); expect(r.from != r.to && r.done, 'the car did not change'); expect(r.goneAfter > .3 && r.goneAfter < 3, 'the old car does not leave the picture'); expect(r.topY > 1, 'the new car appears inside the picture'); expect(r.fall > 0 && r.fall < 1.3 && r.up > .6 && r.moving, 'the new car does not land well'); expect(r.jerk < 6, 'the camera jerks'); expect(r.logo, 'the logo is covered'); expect(r.gl === 0, 'WebGL error');
  }
  const f = await p.evaluate(() => { document.getElementById('cNext').click(); document.getElementById('cNext').click(); for (let i = 0; i < 10; i++) buggy.tick(1 / 60); const want = buggy.swap.to; buggy.takeOver(); buggy.tick(1 / 60); return { on: buggy.swap.on, to: buggy.swap.to, want, car: buggy.OPT.car }; });
  log('start in the middle of a change', JSON.stringify(f)); expect(f.on === 0 && f.to === -1 && f.car === f.want, 'starting the game leaves the change unfinished');
}));
