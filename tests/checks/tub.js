// Nothing from outside gets into a cabin: the tub under it is closed, its lid hides what is below the sills, water, dust and plants end at the cabin above them: node tub.js [car 0..2], all of them without a number
const { check, main } = require('../harness'), cars = process.argv[2] ? [+process.argv[2]] : [0, 1, 2];
main(() => check({ width: 320, height: 180 }, async ({ p, expect, log, snap }) => {
  await p.addStyleTag({ content: '#ui{display:none!important}' }); await p.evaluate(() => { buggy.takeOver(); });
  const lake = await p.evaluate(() => { const B = buggy; for (let z = 500; z < 12000; z++) if (B.lakeNear(z)) { const c = B.at(z).c; for (let d = -20; d <= 20; d++) if ([-1.4, 0, 1.4].every(e => [-3, 0, 3].every(g => { const w = B.waterLevel(z + g) - B.groundAt(c + d + e, z + g); return w > .25 && w < 1.6; }))) return { x: c + d, z }; } });
  expect(lake, 'no lake'); if (!lake) return;
  for (const c of cars) {
    const r = await p.evaluate(([c, lake]) => {
      const B = buggy, gl = B.R.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, res = {};
      const shoot = () => { B.R.render(B.scene, B.cam); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      B.pickCar(c); B.time(.4); B.goto(lake.z); B.car.p.x = lake.x; B.car.v.set(0, 0, 0); B.setCam(4); B.tick(1 / 60); B.OPT.lens = false;
      const E = B.cab, com = B.spec.com, lid = E.lid, tub = E.tub, rim = lid.geometry.attributes.position.getY(0), floor = tub.geometry.attributes.position.getY(0), mid = (floor + rim) / 2, U = B.U.uCb.value, back = U.x;
      const pose = y => { B.car.q.set(0, 0, 0, 1); B.car.p.y = B.waterLevel(lake.z) + com - y; B.lean.a = B.lean.b = 0; B.pose(0); }; // the water stands at height y of the body
      const waters = []; B.scene.traverse(o => { if (o.isMesh && o.renderOrder === 1 && o.geometry.attributes.dep) waters.push(o); });
      const dust = B.scene.children.find(o => o.renderOrder === 8); dust.visible = false;
      const paint = new lid.material.constructor({ color: 0xff00ff, side: 2, fog: false, toneMapped: false }), hide = lid.material;
      // how many pixels the things in the list change where the driver looks into the mouth of the tub
      const seen = (list, y) => { let bad = 0, area = 0; for (const [a, b] of [[0, .6], [-.9, .6], [2.8, .8]]) { B.look(a, b); pose(y); const was = lid.visible;
        list.forEach(o => o.visible = false); lid.visible = false; const p0 = shoot(); lid.visible = true; lid.material = paint; const m = shoot(); lid.material = hide; lid.visible = was; const n = shoot(); list.forEach(o => o.visible = true); const q = shoot();
        for (let i = 0; i < m.length; i += 4) if (Math.abs(m[i] - p0[i]) + Math.abs(m[i + 1] - p0[i + 1]) + Math.abs(m[i + 2] - p0[i + 2]) > 30) { area++; if (Math.abs(q[i] - n[i]) + Math.abs(q[i + 1] - n[i + 1]) + Math.abs(q[i + 2] - n[i + 2]) > 12) bad++; } } res.area = area; return bad; };
      const open = f => { lid.visible = false; U.x = 50; const r = f(); lid.visible = true; U.x = back; return r; }; // both cuts off: the thing must be seen, or the check is blind
      res.waters = waters.length; res.low = seen(waters, mid); res.high = seen(waters, rim + .08); res.waterOpen = open(() => seen(waters, mid));
      // something solid in the tub, as a stone or a ridge would be
      const s = new lid.constructor(lid.geometry, paint); s.position.y = -.12; s.scale.set(.9, 1, .9); s.renderOrder = .5; B.vis.o.add(s); res.solid = seen([s], -3); res.solidOpen = open(() => seen([s], -3)); B.vis.o.remove(s);
      B.look(0, 0); // lumps of mud over the passenger's place, above the sills
      const P = B.puffs, ez = B.cam.position.z - B.car.p.z, put = () => { P.q.fill(0); for (let i = 0; i < 6; i++) { const w = B.car.p.clone().sub(B.dustO()); P.p.set([w.x - .3 - .04 * i, w.y - com + rim + .06, w.z + ez + .5 + i * .03], i * 3); P.q.set([.6, 1, .5, 9], i * 4); P.k.set([1, 0, 1], i * 3); P.r.set([0, 28, 0, 1], i * 4); } for (const k of ['at', 'q', 'r', 'kc']) dust.geometry.attributes[k].needsUpdate = true; };
      pose(-3); put(); dust.visible = true; res.mud = seen([dust], -3); res.mudOpen = open(() => seen([dust], -3)); P.q.fill(0); dust.geometry.attributes.q.needsUpdate = true;
      res.gl = gl.getError(); return res;
    }, [c, lake]);
    log('car', c, JSON.stringify(r));
    expect(r.waters && r.waterOpen > 500 && r.solidOpen > 500 && r.mudOpen > 50, `car ${c}: the check sees nothing even without the cuts`);
    for (const k of ['low', 'high', 'solid', 'mud']) expect(r[k] <= r.area * .001, `car ${c}: ${k} shows inside the cabin, ${r[k]} pixels`); expect(r.gl === 0, 'WebGL error');
  }
}));
