// Driving into a stream and a lake is heard: a splash by speed, wheels ploughing while they move, silence on dry ground and at rest
const { check, main } = require('../harness');
main(() => check({ width: 400, height: 225 }, async ({ p, expect, log }) => {
  await p.evaluate(() => buggy.takeOver());
  await p.waitForFunction(() => { const a = buggy.audio(); return a && a.L.wade && a.L.falls && ['splash1', 'splash2', 'splash3', 'plunge1', 'plunge2'].every(n => a.B[n]); }, null, { timeout: 60000 });
  const r = await p.evaluate(() => { const B = buggy, V = B.car.v.constructor, wet = (x, z) => B.waterLevel(z) - B.groundAt(x, z), o = {}; let edge = 0, lake = null;
    for (let z = 500; z < 12000 && !(edge && lake); z++) { const c = B.at(z).c; if (!edge && B.streamsNear(z).length && wet(c, z) > .1) { let a = z; while (wet(c, a) > .02) a--; edge = a; }
      if (!lake && B.lakeNear(z)) for (let d = -20; d <= 20 && !lake; d++) if ([-1.4, 0, 1.4].every(e => [-3, 0, 3, 7].every(g => { const w = wet(c + d + e, z + g); return w > .25 && w < 1.6; }))) lake = { x: c + d, z }; }
    const listen = (n, each) => { let k = B.snd.n, wade = 0, splash = 0, plunge = 0, dry = 0; for (let i = 0; i < n; i++) { each && each(i); B.tick(1 / 60); wade = Math.max(wade, B.snd.wade); if (!B.car.wheels.some(w => w.wet > .02)) dry = Math.max(dry, i); for (const m of B.snd.log) if (m[3] > k) { if (/splash/.test(m[0])) splash = Math.max(splash, m[1]); if (/plunge/.test(m[0])) plunge = Math.max(plunge, m[1]); } k = B.snd.n; } return { wade: +wade.toFixed(2), splash: +splash.toFixed(2), plunge: +plunge.toFixed(2) }; };
    const into = v => { B.goto(edge - 7); for (let i = 0; i < 40; i++) B.tick(1 / 60); const f = new V(0, 0, 1).applyQuaternion(B.car.q); return listen(Math.min(330, 60 * 13 / v | 0), () => { B.car.v.x = f.x * v; B.car.v.z = f.z * v; for (const w of B.car.wheels) w.om = v / w.r; }); };
    o.slow = into(2.5); o.mid = into(8); o.fast = into(18);
    const put = h => { B.goto(lake.z); B.car.p.x = lake.x; B.car.p.y = Math.max(B.waterLevel(lake.z), B.groundAt(lake.x, lake.z)) + 1 + h; }; put(0); for (let i = 0; i < 240; i++) B.tick(1 / 60); o.still = listen(120); B.keys.u = 1; o.spin = listen(90); B.keys.u = 0; put(3); o.drop = listen(120);
    B.goto(200); for (let i = 0; i < 180; i++) B.tick(1 / 60); B.keys.u = 1; o.dry = listen(120); B.keys.u = 0; return o; });
  for (const k in r) log(k, JSON.stringify(r[k]));
  expect(r.slow.splash > .15, 'a slow entry is silent'); expect(r.mid.splash > r.slow.splash && r.fast.splash > r.mid.splash, 'a faster entry is not louder'); expect(r.slow.wade > .1 && r.fast.wade > r.slow.wade, 'the wheels do not plough by speed');
  expect(r.fast.plunge > .2 && !r.slow.plunge, 'the nose plunges only at speed'); expect(r.still.wade < .05 && !r.still.splash, 'a car standing in water splashes'); expect(r.spin.wade > .2, 'spinning wheels are silent in water'); expect(r.drop.plunge > .3, 'a fall into water is silent'); expect(r.dry.wade < .01 && !r.dry.splash, 'water is heard on dry ground');
}));
