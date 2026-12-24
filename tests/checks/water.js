// Driving into water: a wall of water rises ahead of the car and is seen from the cockpit, every wheel in the water throws a fountain under power, nothing passes through the fenders
const { check, main } = require('../harness');
main(() => check({ width: 800, height: 450 }, async ({ p, expect, log, snap }) => {
  await p.evaluate(() => { buggy.takeOver(); });
  // a brook across the road to run into, and a place in a lake deep enough under every wheel
  const pond = await p.evaluate(() => { const B = buggy, wet = (x, z) => B.waterLevel(z) - B.groundAt(x, z), o = {};
    for (let z = 500; z < 12000 && !(o.edge && o.lake); z++) { const c = B.at(z).c; if (!o.edge && B.streamsNear(z).length && wet(c, z) > .1) { let a = z; while (wet(c, a) > .02) a--; o.edge = a; }
      if (!o.lake && B.lakeNear(z)) for (let d = -20; d <= 20 && !o.lake; d++) if ([-1.4, 0, 1.4].every(e => [-3, 0, 3, 7].every(g => { const w = wet(c + d + e, z + g); return w > .25 && w < 1.6; }))) o.lake = { x: c + d, z }; }
    for (let z = 500; z < 40000; z += 2) { const L = B.lakeNear(z); if (!L) continue; const c = B.at(z).c; for (let d = -14; d <= 14; d += 2) { let m = 9; for (const e of [-3, 0, 3]) for (const g of [-6, -3, 0, 3, 6]) m = Math.min(m, wet(c + d + e, z + g)); if (m > (o.deep ? o.deep.m : 0)) o.deep = { x: c + d, z, m }; } }
    return o; });
  log('water', JSON.stringify(pond)); if (!pond.edge || !pond.lake) return expect(false, 'no water to drive into');
  for (const c of [0, 1, 2]) {
    const r = await p.evaluate(([c, w]) => { const B = buggy, d = B.puffs; B.pickCar(c); B.goto(w.edge - 7); B.setCam(4); for (let i = 0; i < 20; i++) B.tick(1 / 60); const f = B.cam.position.clone().set(0, 0, 1).applyQuaternion(B.car.q); B.car.v.copy(f).multiplyScalar(16); for (const q of B.car.wheels) q.om = 16 / q.r; B.bow.n = 0; const clear = B.vis.gm.renderOrder > 8;
      let at = 0, best = 0, V = f.clone(); for (let i = 0; i < 70; i++) { B.tick(1 / 60); let n = 0; B.cam.updateMatrixWorld(); const o = B.puffs; for (let k = 0; k < o.life.length; k++) { if (o.life[k] <= 0 || o.q[k * 4 + 3] < 5.5 || o.q[k * 4 + 3] > 7.5) continue; V.set(...o.p.slice(k * 3, k * 3 + 3)).add(B.dustO()); if (V.distanceTo(B.cam.position) < 1.5) continue; V.project(B.cam); if (V.z < 1 && Math.abs(V.x) < .8 && V.y > -.1 && V.y < 1) n++; } if (n > best) { best = n; at = i; } }
      return { clear, bow: B.bow.n, best, at }; }, [c, pond]);
    const jets = await p.evaluate(([w]) => { const B = buggy; B.goto(w.lake.z); B.car.p.x = w.lake.x; B.car.p.y = B.waterLevel(w.lake.z) + B.spec.com; B.setCam(0); for (let i = 0; i < 30; i++) B.tick(1 / 60); B.pan.hits = 0; B.keys.u = 1; const m = B.car.wheels.map(() => 0); for (let i = 0; i < 25; i++) { B.tick(1 / 60); B.car.wheels.forEach((q, k) => { m[k] = Math.max(m[k], q.jet || 0); }); } B.keys.u = 0; return { jet: m.map(v => +v.toFixed(2)), wet: B.car.wheels.map(q => +q.wet.toFixed(2)), hits: B.pan.hits }; }, [pond]);
    // standing in the water: the car rocks a little, waves keep coming, spinning wheels drive the foam outwards, a lamp under the surface is drawn by the water only
    const still = await p.evaluate(([w]) => { const B = buggy, W = B.wv, U = B.car.v.clone(), o = {}; B.goto(w.lake.z); B.car.p.x = w.lake.x; B.car.p.y = B.waterLevel(w.lake.z) + B.spec.com; for (let i = 0; i < 120; i++) B.tick(1 / 60);
      const wide = () => { let r = 0, n = 0; const N = Math.sqrt(W.f.length); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const f = W.f[j * N + i], h = N / 2, d = (q, c) => ((q - c + h) % N + N) % N - h; if (f > .12) { n++; r = Math.max(r, Math.hypot(d(i, W.x), d(j, W.z)) * .25); } } return [+r.toFixed(1), n]; };
      let a = 9, b = -9, h = 9; for (let i = 0; i < 180; i++) { B.tick(1 / 60); const y = U.set(1, 0, 0).applyQuaternion(B.car.q).y * 57.3; a = Math.min(a, y); b = Math.max(b, y); if (i % 30 === 0) h = Math.min(h, W.h.reduce((m, v) => Math.max(m, Math.abs(v)), 0)); }
      o.roll = +(b - a).toFixed(2); o.wave = +h.toFixed(3); o.foam0 = wide(); for (let i = 0; i < 90; i++) { for (const q of B.car.wheels) q.om = 14 / q.r; B.car.v.x = B.car.v.z = 0; B.tick(1 / 60); } o.foam1 = wide();
      const L = B.spec.heads[0]; B.car.q.set(0, 0, 0, 1); B.car.p.y = B.waterLevel(B.car.p.z) - .6 - L[1] + B.spec.com; B.pose(0); o.sunk = [B.U.uLd.value.w, +B.vis.glows[0].material.opacity.toFixed(2)]; B.car.p.y += 1.6; B.pose(0); o.dry = +B.vis.glows[0].material.opacity.toFixed(2); return o; }, [pond]);
    log('still', c, JSON.stringify(still));
    expect(still.roll > .4 && still.roll < 7, `car ${c}: rolls ${still.roll} degrees on the water`); expect(still.wave > .02, `car ${c}: no waves around a standing car`); expect(still.foam1[1] > still.foam0[1] + 200 && still.foam1[0] > 3.5, `car ${c}: the foam does not spread`);
    expect(still.sunk[0] >= 2 && still.sunk[1] === 0 && still.dry === 1, `car ${c}: a lamp under water still glows in the air`);
    // off the bed: the wheels alone row the car slowly forwards and backwards, and it comes to rest without them
    const swim = await p.evaluate(([w]) => { const B = buggy, o = {}, f = B.car.v.clone(); if (!w.deep) return o;
      for (const [k, key] of [['idle', null], ['fwd', 'u'], ['back', 'd']]) { B.goto(w.deep.z); B.car.p.x = w.deep.x; B.car.p.y = B.waterLevel(w.deep.z) + B.spec.com - 1; for (let i = 0; i < 90; i++) B.tick(1 / 60);
        const a = B.car.p.clone(); f.set(0, 0, 1).applyQuaternion(B.car.q); let bed = 0; if (key) B.keys[key] = 1; for (let i = 0; i < 180; i++) { B.tick(1 / 60); bed += B.car.wheels.some(q => q.con); } if (key) B.keys[key] = 0;
        o[k] = +B.car.p.clone().sub(a).dot(f).toFixed(2); o[k + 'V'] = +B.car.v.dot(f).toFixed(2); o[k + 'Bed'] = bed; for (let i = 0; i < 180; i++) B.tick(1 / 60); o[k + 'End'] = +Math.hypot(B.car.v.x, B.car.v.z).toFixed(2); }
      return o; }, [pond]);
    log('swim', c, JSON.stringify(swim));
    // the heavy third car reaches the bed of every lake
    if (c < 2) expect(swim.fwdBed < 40 && swim.backBed < 40, `car ${c}: not afloat in deep water`); expect(swim.fwd > 1 && swim.fwd < 8, `car ${c}: gas moves a floating car by ${swim.fwd} m`); expect(swim.back < -1 && swim.back > -8, `car ${c}: reverse moves a floating car by ${swim.back} m`);
    if (c < 2) expect(Math.abs(swim.idle) < .5 && swim.fwdEnd < .4 && swim.backEnd < .4, `car ${c}: a floating car drifts without gas`);
    await snap(`water-${c}`); log('car', c, JSON.stringify({ ...r, ...jets }));
    expect(r.clear, `car ${c}: the windscreen hides the spray`); expect(r.bow > 30, `car ${c}: no wave ahead of the car`); expect(r.best > 12, `car ${c}: the wave is not seen from the cockpit`);
    expect(jets.jet.every(v => v > .1), `car ${c}: a wheel in the water throws nothing`); if (c !== 1) expect(jets.hits > 0, `car ${c}: water does not meet the fenders`);
  }
}));
