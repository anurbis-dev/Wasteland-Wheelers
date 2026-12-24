// Pictures of a car by day and at night, from the cockpit and outside: node tests/tools/shots.js [car 0..2] → tests/out/
const { open, main, out } = require('../harness'), c = +(process.argv[2] || 0);
main(async () => {
  const { p, snap, errors, close } = await open({ width: 900, height: 500 });
  try {
    await p.addStyleTag({ content: '#ui{display:none!important}' }); await p.evaluate(c => { document.getElementById('go').click(); buggy.pickCar(c); }, c);
    for (const [when, t] of [['day', .38], ['night', 1.5]]) {
      for (const [n, o, q] of [['ahead', 0, 0], ['wheel', 0, .25], ['left', .62, .05], ['right', -.9, .2]]) { await p.evaluate(([t, o, q]) => { const B = buggy; B.time(t); B.goto(1205); B.setCam(4); B.look(o, q); for (let j = 0; j < 40; j++) B.tick(1 / 60); B.stream(B.car.p.z, 1, 3000); }, [t, o, q]); await snap(`car${c}-${when}-${n}`); }
      for (const [n, a] of [['front', [3.6, 1.5, 5]], ['back', [-3, 1.8, -5.5]]]) { await p.evaluate(a => { const B = buggy, v = B.cam; B.look(0, 0); B.setCam(0); for (let j = 0; j < 20; j++) B.tick(1 / 60); v.clearViewOffset(); v.position.set(...a).applyQuaternion(B.car.q).add(B.car.p); v.lookAt(B.car.p); v.fov = 45; v.updateProjectionMatrix(); v.updateMatrixWorld(); B.lod(); }, a); await snap(`car${c}-${when}-${n}`); }
    }
    for (const e of errors) { console.error(e); process.exitCode = 1; } console.log('pictures in', out);
  } finally { await close(); }
});
