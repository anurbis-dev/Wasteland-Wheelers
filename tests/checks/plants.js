// Plants are drawn from pools that are refilled a few at a time. Whatever the camera does, the frame must be the same as with every pool
// freshly filled, and a dense forest must stay within its triangle budget.
const { check, main } = require('../harness');
main(() => check({ seed: 5, width: 320, height: 200 }, async ({ p, log, expect }) => {
  const r = await p.evaluate(() => {
    const b = buggy, gl = b.R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, out = [];
    const grab = () => { b.R.render(b.scene, b.cam); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
    b.takeOver(); b.goto(500); document.getElementById('bAuto').click(); b.setCam(0);
    let orbit = 0; const run = (name, n, turn) => { for (let i = 0; i < n; i++) { if (turn) b.look(orbit += turn, 0); b.tick(1 / 60); b.stream(b.car.p.z, 1, 2.5); }
      const x = grab(), tri = b.R.info.render.triangles, calls = b.R.info.render.calls; for (const P of b.pools.values()) P.dirty = true; b.lod(); const y = grab();
      let d = 0; for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 24) d++;
      out.push({ name, z: Math.round(b.car.p.z), missing: +(d / (W * H) * 100).toFixed(2), tri: Math.round(tri), calls }); };
    run('drive', 90); run('drive', 47); run('swipe', 9, .12); run('swipe', 14, -.2); b.setCam(4); run('cabin', 31); b.setCam(2); run('drone', 33);
    return { out, gl: gl.getError() };
  });
  for (const o of r.out) { log(JSON.stringify(o)); expect(o.missing < .3, o.name + ': plants missing from the frame'); expect(o.tri < 1.35e6, o.name + ': too many triangles'); }
  expect(!r.gl, 'GL error');
}));
