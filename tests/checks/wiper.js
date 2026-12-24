// The wiper covers nearly the whole windscreen. The stroke there leaves streaks, the stroke back removes them; returning dirt brings no streaks
const { check, main } = require('../harness');
main(() => check({ width: 480, height: 270 }, async ({ p, expect, log }) => {
  await p.evaluate(() => buggy.takeOver());
  for (const c of [0, 1, 2]) {
    const r = await p.evaluate(c => { const B = buggy, D = B.dirt, w = B.wipe, a = B.U.uWa.value; B.pickCar(c); B.goto(1205); B.tick(1 / 60);
      const W = B.vis.wip, [x0, k, h, s] = W.edge, top = (h - s * -x0) / (1 - s * k), X = x0 + k * top; let swept = 0; for (let t = W.park; t < Math.PI / 2; t += .001) swept += W.reach(t) ** 2 * .0005;
      const pane = h * X / 2 + x0 * top / 2; // half of the pane as two triangles from the pivot
      w.on = false; w.t = w.k = 0; D.g = .9; D.c = 0; D.wet = 0; const seq = []; let clean = 0, wait = 0;
      for (let i = 0; i < 240; i++) { B.tick(1 / 60); if (seq.at(-1) !== a.z) seq.push(a.z); if (seq.length > 2 && !w.on) { clean = a.y; break; } }
      D.c = .7; for (let i = 0; i < 5; i++) { B.tick(1 / 60); wait = Math.max(wait, a.z); }
      return { car: B.spec.id, cover: +(swept / pane).toFixed(3), seq: seq.join(), clean: +clean.toFixed(2), wait, gl: B.R.getContext().getError() }; }, c);
    log(JSON.stringify(r)); expect(r.cover > .85 && r.cover <= 1, r.car + ': the wiper misses too much of the glass'); expect(/^(0,)?1,2,0$/.test(r.seq), r.car + ': strokes out of order ' + r.seq);
    expect(r.clean > .98, r.car + ': the glass is not clean after the second stroke'); expect(r.wait === 0, r.car + ': streaks without a stroke'); expect(r.gl === 0, 'WebGL error');
  }
}));
