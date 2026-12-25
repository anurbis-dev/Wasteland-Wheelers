// Water shows what lies in it: a clear and a murky brook in every forest, an oasis in between, silt hides the bed, the car throws its shadow on the water
const { check, main } = require('../harness');
main(() => check({ width: 640, height: 360 }, async ({ p, expect, log }) => {
  const r = await p.evaluate(() => { const B = buggy, o = { tur: [], lake: 0 }; B.takeOver(); B.time(.6); let bad = 0, L;
    for (let i = 0; i < 80; i++) { const z = i * 240 + 120, k = B.lakeNear(z), s = B.streamsNear(z); if (k) { o.lake = k.tur; L ??= k; } if (s.length) { const t = s.map(q => q.tur); if (!o.tur.length) o.tur = t.map(v => +v.toFixed(2)); if (!(Math.min(...t) < .2 && Math.max(...t) > .8)) bad++; } }
    o.bad = bad; let d = 6; while (L.lvl - B.groundAt(B.at(L.zc).c + L.sd * d, L.zc) < .45) d += .5; const x = B.at(L.zc).c + L.sd * d;
    B.goto(L.zc); B.setCam(0); B.car.p.x = x; B.car.p.y = L.lvl + B.spec.com - .3; for (let i = 0; i < 40; i++) { B.car.v.x = B.car.v.z = 0; B.tick(1 / 60); } B.shade();
    const c = B.cam, place = () => { c.position.set(-L.sd * 1, 9, -1).add(B.car.p); c.lookAt(B.car.p); c.fov = 60; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; place(); B.pose(0); place(); B.lod();
    const gl = B.R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, shot = () => { B.render(); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
    let water; B.scene.traverse(m => { if (m.geometry?.attributes.dep && m.material.uniforms === B.U && Math.abs(m.getWorldPosition(c.position.clone()).z - L.zc) < 45) water = m; });
    const on = shot(); o.see = B.U.uSee.value.x; o.size = [B.U.uSeeT.value?.image.width >= W * .45, B.U.uSeeT.value?.image.height >= H * .45]; water.visible = false; const bare = shot(); water.visible = true;
    const diff = (a, b) => { const q = []; for (let k = 0; k < a.length; k += 4) q.push((a[k] + a[k + 1] + a[k + 2] - b[k] - b[k + 1] - b[k + 2]) / 3); return q; }, wet = diff(on, bare).map(v => Math.abs(v) > 6);
    // where the cabin cuts the water away the bed of the main frame is dark; without that it is as bright as dry sand
    const po = B.U.uPo, mean = q => { let m = 0, n = 0; wet.forEach((v, k) => { if (v) { m += q[k * 4] + q[k * 4 + 1] + q[k * 4 + 2]; n += 3; } }); return m / n; }; Object.defineProperty(po, 'value', { configurable: true, get: () => 0, set() {} }); water.visible = false; const dry = shot(); Object.defineProperty(po, 'value', { configurable: true, writable: true, value: 0 }); water.visible = true; o.bed = [mean(bare), mean(dry)].map(v => +v.toFixed(1));
    const s = B.U.uSk.value, keep = s.clone(), light = B.scene.children.find(q => q.isDirectionalLight); light.shadow.intensity = 0; const lit = shot(); light.shadow.intensity = keep.w; o.shade = diff(lit, on).filter((v, k) => wet[k] && v > 8).length;
    // a white sheet under the surface of the same place: how much of it comes through clear water and through silt
    let paint; B.scene.traverse(m => { if (m.material?.type === 'MeshBasicMaterial') paint ??= m.material; }); const sheet = new water.constructor(water.geometry, paint.clone()); Object.assign(sheet.material, { map: null, transparent: false, vertexColors: false, side: 2 }); sheet.material.color.setRGB(1, 1, 1); sheet.position.y = -.2; water.parent.add(sheet); sheet.updateMatrix(); sheet.updateMatrixWorld(true); light.target.attach(sheet); // the picture of the bed takes what hangs on this
    const A = water.geometry.attributes.aux, was = A.array.slice(), through = t => { for (let k = 0; k < A.count; k++) A.setZ(k, t); A.needsUpdate = true; sheet.visible = false; const a = shot(); sheet.visible = true; const q = diff(shot(), a).filter((v, k) => wet[k]); return +(q.reduce((m, v) => m + Math.abs(v), 0) / q.length).toFixed(1); };
    o.clear = through(0); o.silt = through(1); sheet.removeFromParent(); A.array.set(was); A.needsUpdate = true; o.gl = gl.getError();
    // the picture is taken before the main frame: a copy in the middle of it breaks smoothed edges on some GPUs
    let n = 0, late = 0; const copy = gl.copyTexSubImage2D, clear = gl.clear; gl.copyTexSubImage2D = function (...a) { n++; late = 1; return copy.apply(this, a); }; gl.clear = function (...a) { late = 0; return clear.apply(this, a); }; B.render(); delete gl.copyTexSubImage2D; delete gl.clear; o.copies = n; o.late = late;
    // the white outline comes off at uneven moments, stays where it was left when the car drives out, and fades there
    const Q = B.U.uRq.value, live = () => Q.map((q, i) => q.w > 0 ? i : -1).filter(i => i >= 0), born = new Set(); for (let i = 0; i < 240; i++) { B.car.v.x = B.car.v.z = 0; B.tick(1 / 60); for (const k of live()) born.add(+Q[k].x.toFixed(3)); }
    const t = [...born].sort((a, b) => a - b), gap = t.slice(1).map((v, i) => v - t[i]); o.lines = t.length; o.gaps = [Math.min(...gap), Math.max(...gap)].map(v => +v.toFixed(2));
    const mark = live().map(i => [i, Q[i].x, ...B.U.uRp.value[i].toArray()]); B.car.p.x -= L.sd * 14; B.car.p.y = B.groundAt(B.car.p.x, B.car.p.z) + B.spec.com; for (let i = 0; i < 10; i++) B.tick(1 / 60);
    const same = mark.filter(m => Q[m[0]].w > 0 && Q[m[0]].x === m[1]); o.left = same.length; o.moved = same.filter(m => B.U.uRp.value[m[0]].toArray().some((v, k) => v !== m[k + 2])).length; for (let i = 0; i < 360; i++) { B.car.v.x = B.car.v.z = 0; B.tick(1 / 60); } o.after = mark.filter(m => Q[m[0]].w > 0 && Q[m[0]].x === m[1]).length; return o; });
  log(JSON.stringify(r));
  expect(r.bad === 0, 'a forest without both a clear and a murky brook'); expect(r.lake > .3 && r.lake < .6, 'the oasis is not in between');
  expect(r.see === 1 && r.size.every(Boolean), 'the water near the camera has no picture of what lies under it'); expect(r.gl === 0, `GL error ${r.gl}`);
  expect(r.copies > 0 && !r.late, 'the picture of the bed is copied in the middle of the main frame');
  expect(r.lines > 4 && r.gaps[1] > r.gaps[0] * 2, `outlines come off evenly or not at all: ${r.lines}, ${r.gaps}`); expect(r.left > 0 && r.moved === 0 && r.after === 0, `outlines left on the water: ${r.left}, moved with the car: ${r.moved}, never fade: ${r.after}`);
  expect(r.bed[0] > 4 && r.bed[0] < r.bed[1] * .6, `the bed under cut water is not dark: ${r.bed}`);
  expect(r.shade > 300, `the car does not shade the water: ${r.shade} px`); expect(r.clear > 15 && r.silt < r.clear * .6, `the bed shows through clear water by ${r.clear}, through silt by ${r.silt}`);
}));
