// Tyres rolling: sand, earth, grass and gravel each have their own sound, louder with speed, silent at rest and in the air
const { check, main } = require('../harness');
main(() => check({ width: 400, height: 225 }, async ({ p, expect, log }) => {
  const N = ['sand', 'dirt', 'grass', 'gravel'];
  await p.evaluate(() => buggy.takeOver());
  await p.waitForFunction(N => { const a = buggy.audio(); return a && N.every(n => a.L['roll-' + n]); }, N, { timeout: 60000 });
  const r = await p.evaluate(() => { const B = buggy, V = B.car.v.constructor, o = {}, run = n => { for (let i = 0; i < n; i++) B.tick(1 / 60); };
    // the stretch of road where a measure is the highest, away from water
    const best = m => { let b = -1e9, at = 0; for (let z = 300; z < 14000; z += 10) { if (B.streamsNear(z).length || B.lakeNear(z)) continue; const q = m(B.at(z)); if (q > b) { b = q; at = z; } } return at; };
    const drive = (z, dx, v) => { B.goto(z); B.car.p.x += dx; B.car.p.y = B.groundAt(B.car.p.x, z) + 1; run(40); for (let i = 0; i < 70; i++) { const f = new V(0, 0, 1).applyQuaternion(B.car.q); B.car.v.x = f.x * v; B.car.v.z = f.z * v; for (const w of B.car.wheels) w.om = v / w.r; B.tick(1 / 60); } return { roll: +B.snd.roll.toFixed(3), mix: B.snd.rollMix.map(x => +x.toFixed(2)) }; };
    const green = z => { let g = 0, at = 0; for (let d = -7; d <= 7; d++) { let q = 0; for (let k = 0; k < 12; k++) q += B.groundInfo(B.at(z + k).c + d, z + k, B.groundAt(B.at(z + k).c + d, z + k))[3]; if (q > g) { g = q; at = d; } } return at; };
    const sand = best(s => s.pl - s.f - s.sm - s.rk - s.tn - s.o), road = best(s => s.sm - s.f - s.pl), rock = best(s => s.rk - s.f - s.sm), wood = best(s => s.f);
    o.sand = drive(sand, 0, 8); o.dirt = drive(road, 0, 8); o.gravel = drive(rock, 0, 8); o.grass = drive(wood, green(wood), 6);
    o.slow = drive(road, 0, 2); o.fast = drive(road, 0, 20); B.goto(road); run(200); o.still = B.snd.roll;
    drive(road, 0, 12); B.car.p.y += 30; run(50); o.air = B.snd.roll; return o; });
  for (const k in r) log(k, JSON.stringify(r[k]));
  N.forEach((n, i) => expect(r[n].roll > .1 && r[n].mix[i] === Math.max(...r[n].mix) && r[n].mix[i] > .5, `the wheels do not sound like ${n}`));
  expect(r.slow.roll > .05 && r.dirt.roll > r.slow.roll && r.fast.roll > r.dirt.roll, 'faster is not louder'); expect(r.still < .02, 'a standing car sounds'); expect(r.air < .02, 'the wheels sound in the air');
}));
