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
    // far plants left out behind the thicket and the bends must not be missed in the picture
    const veil = v => { b.veil = v; for (const P of b.pools.values()) P.dirty = true; b.lod(); return grab(); }; b.goto(560); b.setCam(0); for (let i = 0; i < 20; i++) b.tick(1 / 60);
    // the baked shadow map follows the drive and changes over gently: its weight never jumps by more than a frame's share
    b.keys.u = 1; let last = b.U.uPk.value, step = 0; const n0 = b.ps.bakes; for (let i = 0; i < 150; i++) { b.tick(1 / 60); step = Math.max(step, Math.abs(b.U.uPk.value - last)); last = b.U.uPk.value; } b.keys.u = 0;
    const shade = { bakes: b.ps.bakes - n0, step: +step.toFixed(3) };
    const x = veil(1e9), y = veil(26); let d = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i + 1] - y[i + 1]) > 24) d++;
    // slow frames: first the detail distances shrink, the resolution stays; fast frames bring the detail back
    const res = b.dpr, run2 = (dt, sec) => { for (let t = 0; t < sec; t += dt) b.pace(dt); return [+b.load.toFixed(2), b.dpr === res]; };
    const pace = { smooth: run2(1 / 60, 5), slow: run2(1 / 40, 14), again: run2(1 / 60, 70) };
    // the ground inside a pillar standing on the sand is marked dark, open ground beside it is not
    const sink = (() => { for (let c = 6; c < 400; c++) for (const o of b.archesOf(c)) if (o.legs) { const e = o.legs === 1 ? 1 : o.legs, x = o.x0 + e * o.w, z = o.z + e * o.k; b.goto(z - 8); b.setCam(0); b.tick(1 / 60); b.shade(); const S = b.U.uShO.value, T = b.U.uShT.value.image, at = (X, Z) => T.data[(Math.floor((Z - S.y) * S.z * T.height) * T.width + Math.floor((X - S.x) * S.z * T.width)) * 2 + 1]; let open = 255; for (let q = 0; q < 12; q++) open = Math.min(open, at(x + 9 * Math.cos(q), z + 9 * Math.sin(q))); return [at(x, z), open]; } })();
    // the car presses the plants under it down and parts them to its sides; behind it they stand up again
    const press = (() => { b.goto(520); b.setCam(0); for (let i = 0; i < 30; i++) b.tick(1 / 60); const T = b.U.uPr.value.image, x = b.car.p.x, z = b.car.p.z, at = (X, Z) => { const o = ((Math.floor(Z / .25) & 127) * 128 + (Math.floor(X / .25) & 127)) * 4; return [T.data[o + 1], T.data[o + 2] - 128]; };
      const under = at(x, z)[0], left = at(x + .8, z)[1], right = at(x - .8, z)[1], beside = at(x + 4, z)[0]; b.car.p.x += 8; b.car.p.y += 30; for (let i = 0; i < 240; i++) { b.car.p.y = b.groundAt(b.car.p.x, b.car.p.z) + 30; b.tick(1 / 60); } return { under, left, right, beside, later: at(x, z)[0] }; })();
    return { out, press, sink, veiled: +(d / (W * H) * 100).toFixed(2), pace, shade, gl: gl.getError() };
  });
  for (const o of r.out) { log(JSON.stringify(o)); expect(o.missing < .3, o.name + ': plants missing from the frame'); expect(o.tri < 1.35e6, o.name + ': too many triangles'); }
  log('veiled', r.veiled, JSON.stringify(r.pace)); expect(r.veiled < .3, 'plants left out are visible');
  expect(r.pace.smooth[0] === 0 && r.pace.slow[0] === 1 && r.pace.again[0] === 0 && r.pace.slow[1] && r.pace.again[1], 'detail does not follow the frame time, or the resolution changed');
  log(JSON.stringify(r.shade)); expect(r.shade.bakes > 1 && r.shade.step > 0 && r.shade.step < .06, 'plant shadows are not renewed smoothly');
  log('sink', JSON.stringify(r.sink)); expect(r.sink[0] > 200 && r.sink[1] === 0, 'the ground inside a pillar is not dark');
  log('press', JSON.stringify(r.press)); expect(r.press.under > 240 && r.press.left > 40 && r.press.right < -40 && r.press.beside === 0 && r.press.later < 20, 'the car does not part the plants, or they do not stand up again');
  expect(!r.gl, 'GL error');
}));
