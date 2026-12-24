// Pictures of the headlight beams at night: node tests/tools/beams.js [car 0..2] → tests/out/
const { open, main, out } = require('../harness'), c = +(process.argv[2] || 0);
main(async () => {
  const { p, snap, errors, close } = await open({ width: 900, height: 500 });
  try {
    await p.addStyleTag({ content: '#ui{display:none!important}' }); await p.evaluate(c => { buggy.takeOver(); buggy.pickCar(c); }, c);
    for (const [n, a, b] of [['chase', [0, 2.6, -7], [0, .6, 6]], ['above', [0, 9, -3], [0, 0, 5]], ['side', [6, 2, 6], [0, 0, 3]], ['front', [2.5, 1.2, 8], [0, 0, 1]]]) {
      await p.evaluate(([a, b]) => { const B = buggy, v = B.cam; B.time(1.5); B.goto(1205); B.setCam(0); B.input.hand = 1; for (let j = 0; j < 60; j++) B.tick(1 / 60); B.stream(B.car.p.z, 1, 3000);
        const place = () => { v.clearViewOffset(); v.position.set(...a).applyQuaternion(B.car.q).add(B.car.p); const t = v.position.clone().set(...b).applyQuaternion(B.car.q).add(B.car.p); v.lookAt(t); v.fov = 55; v.updateProjectionMatrix(); v.updateMatrixWorld(); }; place(); B.pose(1 / 60); place(); B.lod(); }, [a, b]);
      await snap(`beam${c}-${n}`); }
    for (const e of errors) { console.error(e); process.exitCode = 1; } console.log('pictures in', out);
  } finally { await close(); }
});
