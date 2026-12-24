// Pictures of the lamps under water, by day and at night: node tests/tools/sunk.js [car 0..2] → tests/out/
const { open, main, out } = require('../harness'), c = +(process.argv[2] || 0);
main(async () => {
  const { p, snap, errors, close } = await open({ width: 900, height: 520 });
  try {
    await p.addStyleTag({ content: '#ui{display:none!important}' }); await p.evaluate(c => { buggy.takeOver(); buggy.pickCar(c); }, c);
    for (const [when, t] of [['day', .38], ['night', 1.5]]) for (const [n, deep, a, brake] of [['front', .3, [2.2, 2.2, 6.5]], ['side', .3, [5, 2.4, 4]], ['edge', .04, [2.2, 2.2, 6.5]], ['dry', -.35, [2.2, 2.2, 6.5]], ['back', .3, [-2, 2.2, -6.5], 1]]) {
      const s = await p.evaluate(([t, deep, a, brake]) => { const B = buggy, v = B.cam, wet = (x, z) => B.waterLevel(z) - B.groundAt(x, z); let L; for (let z = 500; z < 12000 && !L; z++) if (B.lakeNear(z)) for (let d = -20; d <= 20 && !L; d++) if ([-3, 0, 3].every(e => [-4, 0, 4, 9].every(g => wet(B.at(z).c + d + e, z + g) > .8))) L = { x: B.at(z).c + d, z };
        const lamp = brake ? B.spec.tails[0] : B.spec.heads[0]; B.time(t); B.goto(L.z); B.setCam(0); B.input.hand = 0;
        for (let i = 0; i < 40; i++) { B.car.p.x = L.x; B.car.p.z = L.z; B.car.p.y = B.waterLevel(L.z) - deep - lamp[1] + B.spec.com; B.car.v.set(0, 0, 0); B.car.w.set(0, 0, 0); B.car.q.set(0, 0, 0, 1); B.keys.d = brake ? 1 : 0; B.tick(1 / 60); }
        B.car.p.set(L.x, B.waterLevel(L.z) - deep - lamp[1] + B.spec.com, L.z); B.car.q.set(0, 0, 0, 1); B.pose(1 / 60);
        const place = () => { v.clearViewOffset(); v.position.set(...a).add(B.car.p); v.lookAt(B.car.p); v.fov = 40; v.updateProjectionMatrix(); v.updateMatrixWorld(); }; place(); B.pose(1 / 60); place(); B.lod(); return { sunk: B.U.uLd?.value.w }; }, [t, deep, a, brake]);
      await snap(`sunk${c}-${when}-${n}`); console.log(when, n, JSON.stringify(s)); }
    for (const e of errors) { console.error(e); process.exitCode = 1; } console.log('pictures in', out);
  } finally { await close(); }
});
