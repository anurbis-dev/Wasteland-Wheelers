// The winch: node winch.js 0..2 pulls every kind of stuck load with that car, node winch.js use tries the controls, boulders, trees and the autopilot
const { check, main } = require('../harness'), what = process.argv[2] || 'use';
const helpers = () => { const B = buggy; B.takeOver(); document.getElementById('o-winch').click(); B.setCam(0);
  window.run = (n, f) => { for (let i = 0; i < n; i++) { B.tick(1 / 60); f && f(i); if (i % 10 === 0) B.stream(B.car.p.z, 1, 3); } };
  // put the car d metres from a point, nose to it, on the road side
  window.face = (x, z, d) => { const c = B.at(z).c, side = Math.abs(c - x) < 3 ? 0 : Math.sign(c - x), X = side ? x + side * d : c, Z = side ? z : z - d; B.goto(Z); B.stream(Z, 1, 3000); B.car.p.x = X; B.car.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, Math.atan2(x - X, z - Z)); let y = -1e9; for (const w of B.car.wheels) { const v = B.car.p.clone().set(w.x, 0, w.z).applyQuaternion(B.car.q); y = Math.max(y, B.groundAt(X + v.x, Z + v.z)); } B.car.p.y = y + B.spec.com + .1; run(120); };
  window.find = ok => { for (let i = 0; i < 60; i++) for (const [n, f] of B.findsAt(i).entries()) if (ok(f)) return [i + ':' + n, f]; };
  window.bring = (ok, d) => { const [key, f] = find(ok); B.goto(f.z - 60); run(40); const b = B.loads.get(key); face(b.p.x, b.p.z, d); return b; };
  window.hud = () => [!document.getElementById('winch').hidden, document.getElementById('wHook').classList.contains('hooked'), document.getElementById('wName').textContent]; };

if (what !== 'use') main(() => check({}, async ({ p, expect, log }) => {
  await p.evaluate(helpers);
  for (const [at, d] of [['pit', 11], ['mud', 10], ['lake', 12], ['log', 11], ['pipe', 11]]) {
    const r = await p.evaluate(([c, at, d]) => { const B = buggy; B.setCar(c); const b = bring(f => f.at === at || f.block && f.k === at, d), o = { at, aim: B.aim?.b === b }, h = b.p.clone(), c0 = B.car.p.clone(); if (!o.aim) return o;
      B.winchHook(B.aim); run(30); B.keys.q = 1; let T = 0; run(720, () => { T = Math.max(T, B.winch.T); }); B.keys.q = 0; o.kN = +(T / 1000).toFixed(1); o.held = !!B.winch.b; o.reeled = +b.p.distanceTo(h).toFixed(1); o.car = +B.car.p.distanceTo(c0).toFixed(1);
      B.keys.d = 1; run(300); B.keys.d = 0; o.towed = +(b.p.distanceTo(h) - o.reeled).toFixed(1); o.freed = b.done; o.up = +b.p.clone().set(0, 1, 0).applyQuaternion(b.q).y.toFixed(2); o.above = +(b.p.y - B.groundAt(b.p.x, b.p.z)).toFixed(2); o.ok = isFinite(b.p.x + B.car.p.x); B.winchOff(); return o; }, [+what, at, d]);
    log(JSON.stringify(r)); expect(r.aim, at + ': the load ahead is not offered');
    if (r.aim) { expect(r.ok && r.held, at + ': the rope is lost'); expect(r.kN > 2 && r.kN <= 15.1, at + ': the pull is wrong'); expect(r.reeled > 1.5, at + ': the winch does not move the load'); expect(r.car < 1, at + ': the winch drags the car instead of the load'); expect(r.above > -.3 && r.above < 2.5, at + ': the load sank or flew off'); if (at === 'mud' || at === 'lake' || at === 'pit') expect(r.up > .5, at + ': the buggy turned over'); }
  }
}));
else main(() => check({}, async ({ p, expect, log }) => {
  // off by default: nothing on the road, but the stuck buggy tells what would help
  const off = await p.evaluate(() => { const B = buggy; B.takeOver(); B.goto(0); for (let i = 0; i < 60; i++) B.tick(1 / 60); return [B.OPT.winch, B.winch.b, B.aim, document.getElementById('winch').hidden, [...B.loads.values()].filter(b => b.block && b.on).length].join(); });
  log('off', off); expect(off === 'false,,,true,0', 'the winch must be off at the start');
  await p.evaluate(helpers); expect(await p.evaluate(() => JSON.parse(localStorage.getItem('buggy.settings')).winch) === true, 'the choice is not kept');
  // keys, buttons, gamepad
  const k = { aim: await p.evaluate(() => { window.L = bring(f => f.k === 'log', 11); return hud(); }) };
  await p.keyboard.press('KeyE'); k.on = await p.evaluate(() => { run(40); return [buggy.winch.b === L, ...hud()]; });
  const reel = () => p.evaluate(() => { const l = buggy.winch.L; run(8); const early = buggy.winch.reel; run(60); return [early, buggy.winch.reel, l - buggy.winch.L > .1, !!buggy.winch.b].join(); }), after = () => p.evaluate(() => { run(30); return [buggy.winch.reel, !!buggy.winch.b].join(); });
  await p.keyboard.down('KeyE'); k.key = await reel(); await p.keyboard.up('KeyE'); k.keyUp = await after(); await p.keyboard.press('KeyE'); k.keyTap = await after();
  const box = await p.evaluate(() => { const r = document.getElementById('wHook').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); k.text = await p.evaluate(() => document.getElementById('wBtn').textContent.trim());
  // on a touch screen the button stands right over the nitro
  k.place = []; for (const [width, height] of [[390, 760], [844, 390], [1000, 562]]) { await p.setViewportSize({ width, height }); k.place.push(await p.evaluate(() => { const ui = document.getElementById('ui'), r = i => document.getElementById(i).getBoundingClientRect(); ui.classList.add('touch'); const a = r('wHook'), b = r('nitro'), n = r('wName'), ok = Math.abs(a.x - b.x) < 2 && a.bottom <= b.top && b.top - a.bottom < 20 && n.right <= a.left && Math.abs(n.x + n.width / 2 - innerWidth / 2) < innerWidth * .07; ui.classList.remove('touch'); return ok; })); }
  const down = async () => { await p.mouse.move(...box); await p.mouse.down(); };
  await down(); await p.mouse.up(); k.tap = await after(); await down(); k.hold = await reel(); await p.mouse.up(); k.up = await after(); await down(); await p.evaluate(() => run(4)); await p.mouse.up(); k.tap2 = await after();
  // hooked and reeled in one go: the end of the hold does not let go
  await down(); k.go = await p.evaluate(() => { run(70); return [buggy.winch.reel, !!buggy.winch.b].join(); }); await p.mouse.up(); k.goUp = await after();
  k.pad = await p.evaluate(() => { const B = buggy, g = { id: 'Xbox (STANDARD GAMEPAD)', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, was = navigator.getGamepads, o = [], x = (v, n) => { g.buttons[2] = { pressed: !!v, value: v }; for (let i = 0; i < n; i++) { B.padStep(1 / 60); B.tick(1 / 60); } o.push(B.winch.reel, !!B.winch.b); }; navigator.getGamepads = () => [g]; B.padStep(1 / 60); x(1, 30); x(0, 5); x(1, 5); x(0, 5); navigator.getGamepads = was; return o.join(); });
  log(JSON.stringify(k)); expect(k.aim[0] && !k.aim[1] && /Бревно/.test(k.aim[2]), 'no button for the log'); expect(k.place.every(x => x), 'the button is not over the nitro'); expect(k.text === '', 'the button has text on it'); expect(k.on[0] && k.on[2], 'E does not hook');
  expect(k.key === '0,1,true,true' && k.keyUp === '0,true' && k.keyTap === '0,false', 'E held must reel, a short press must let go'); expect(k.tap === '0,true' && k.hold === '0,1,true,true' && k.up === '0,true' && k.tap2 === '0,false', 'the button on the screen'); expect(k.go === '1,true' && k.goUp === '0,true', 'hooking and reeling in one press'); expect(k.pad === '1,true,0,true,0,true,0,false', 'the gamepad does not work the winch');
  await p.evaluate(() => { if (document.getElementById('menu').classList.contains('on')) document.getElementById('go').click(); });
  const roll = await p.evaluate(() => { buggy.winchOff(); run(60); const h = L.p.clone(); run(300); return [+L.p.distanceTo(h).toFixed(2), L.awake].join(); }); log('let go', roll); expect(parseFloat(roll) < .8 && /false/.test(roll), 'a log that was let go rolls on by itself');
  // a message once the road is clear; a reset lets go; the rope has an end
  const m = await p.evaluate(() => { const B = buggy, o = {}, [key, f] = find(f => f.k === 'pipe'), i = key.split(':')[0]; B.goto(f.z - 60); run(40); const G = [...B.loads].filter(([k, b]) => b.block && k.startsWith(i + ':')).map(x => x[1]); o.n = G.length; for (const b of G) { const c = B.at(b.p.z).c; b.p.x = c + 8.5 * (b.p.x < c ? -1 : 1); b.q.identity(); b.awake = true; } run(20); o.clear = G.every(b => b.done) && document.getElementById('padMsg').textContent;
    const w = bring(f => f.at === 'mud', 10); B.winchHook(B.aim); run(30); o.hooked = !!B.winch.b; B.reset(B.car.p.z); run(1); o.reset = !!B.winch.b;
    face(w.p.x, w.p.z, 10); B.winchHook(B.aim); run(30); w.M = 1e7; w.I.multiplyScalar(1e4); B.winch.L = 27; run(2); o.end = !!B.winch.b; return o; });
  log(JSON.stringify(m)); expect(m.n > 0 && m.clear === 'Дорога свободна', 'no message about the clear road'); expect(m.hooked && !m.reset, 'a reset must let the load go'); expect(!m.end, 'the rope has no end');
  // a boulder of the scenery moves, a tree holds and the car pulls itself
  const s = await p.evaluate(() => { const B = buggy, o = {}, pick = ok => { for (let z = 100; z < 1500; z += 50) { B.goto(z); B.stream(z, 1, 3000); run(2); for (const [i, c] of B.chunks) for (const r of c.rocks || []) if (ok(r) && Math.abs(r.x - B.at(r.z).c) > 5 && Math.abs(r.x - B.at(r.z).c) < 11) { face(r.x, r.z, 9); const a = B.aim; if (a && !a.b && Math.hypot(a.x - r.x, a.z - r.z) < r.r + .6) return [r, a]; } } };
    const A = pick(r => r.kind === 2 && r.r > .45 && r.r < .75); if (A) { o.rock = document.getElementById('wName').textContent; B.winchHook(A[1]); const b = B.winch.b, h = b && b.p.clone(); run(30); B.keys.q = 1; run(300); B.keys.q = 0; o.moved = b && +b.p.distanceTo(h).toFixed(1); B.winchOff(); run(30); }
    const T = pick(r => r.kind === 3); if (T) { o.tree = document.getElementById('wName').textContent; B.winchHook(T[1]); run(30); const c = B.car.p.clone(); B.keys.q = 1; run(300); B.keys.q = 0; o.self = +B.car.p.distanceTo(c).toFixed(1); B.winchOff(); } return o; });
  log(JSON.stringify(s)); expect(/Валун/.test(s.rock) && s.moved > 1, 'a boulder cannot be pulled'); expect(/Дерево/.test(s.tree) && s.self > 1.5, 'the car cannot pull itself to a tree');
  // a log hit at speed is pushed, nothing explodes; the autopilot gets past the logs
  const h = await p.evaluate(() => { const B = buggy, o = {}, b = (B.loads.clear(), bring(f => f.k === 'log', 22)), z = b.p.clone(); B.keys.u = 1; let v = 0, y = 0; run(240, () => { v = Math.max(v, b.v.length()); y = Math.max(y, B.car.p.y - B.groundAt(B.car.p.x, B.car.p.z)); }); o.hit = +b.p.distanceTo(z).toFixed(1); o.v = +v.toFixed(1); o.jump = +y.toFixed(1); B.keys.u = 0; o.ok = isFinite(b.p.x + B.car.p.x);
    const [, f] = find(f => f.k === 'log' && Math.abs(f.z - z.z) > 100); B.goto(f.z - 60); document.getElementById('bAuto').click(); let n = 0; run(1500, () => { if (!n && B.car.p.z > f.z + 15) n = 1; }); o.auto = n; o.far = +(B.car.p.z - f.z).toFixed(0); return o; });
  log(JSON.stringify(h)); expect(h.ok && h.hit > .3 && h.v < 16 && h.jump < 4, 'a collision with the log goes wrong'); expect(h.auto, 'the autopilot is stuck at the log');
}));
