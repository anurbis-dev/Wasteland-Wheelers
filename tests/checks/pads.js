// Gamepads: one set of controls for any device, its layout found by itself; driving, menus and unplugging
const { check, main, out } = require('../harness'), path = require('path');
main(() => check({}, async ({ p, expect, log }) => {
  await p.evaluate(() => { window.LIST = []; navigator.getGamepads = () => LIST; window.mk = (id, b, a, mapping = '', index = 0) => ({ id, index, mapping, connected: true, axes: Array(a).fill(0), buttons: Array.from({ length: b }, () => ({ pressed: false, value: 0 })) });
    window.set = (g, b, v) => { g.buttons[b] = { pressed: v > .5, value: v }; }; window.tap = (g, b) => { set(g, b, 1); buggy.padStep(1 / 60); set(g, b, 0); buggy.padStep(1 / 60); }; });
  const r = await p.evaluate(() => { const B = buggy, o = {}, rd = (g, os, f) => { const d = B.padSetup(g, os), z = { ...B.padRead(d, g) }; f(g); return { d, z, s: { ...B.padRead(d, g) } }; }, sum = x => ({ kind: x.d.kind, brand: x.d.brand, src: x.d.src, rest: +(x.z.rt + x.z.lt).toFixed(2), a: x.s.a, rt: +x.s.rt.toFixed(2), lt: +x.s.lt.toFixed(2), lx: x.s.lx, rx: x.s.rx, ry: x.s.ry, up: x.s.up, right: x.s.right });
    const C = (v, d, n = 'Pad') => `${n} (Vendor: ${v} Product: ${d})`;
    // DualShock 4 as the table knows it: a b1, triggers a3 and a4, right stick a2 and a5
    const ds4 = g => { g.axes = [.5, .01, .25, -1, 1, -.5, 0, 0, 0, -1 + 2 / 7]; set(g, 1, 1); };
    o.ds4win = sum(rd(mk(C('054c', '09cc'), 14, 10), 'win', ds4)); o.ds4ff = sum(rd(mk('054c-09cc-Wireless Controller', 14, 10), 'win', ds4));
    // DragonRise 0079:0006, four axes: X Y Z Rz with a gap in the browser
    o.dragon = sum(rd(mk(C('0079', '0006'), 12, 10), 'win', g => { g.axes = [-1, .004, .5, 0, 0, -.7, 0, 0, 0, 1.29]; set(g, 7, 1); }));
    o.linux = sum(rd(mk(C('0079', '0006'), 12, 7), 'linux', g => { g.axes[g.axes.length - 1] = -1; }));
    o.std = sum(rd(mk('Xbox 360 Controller (XInput STANDARD GAMEPAD)', 17, 4, 'standard'), 'win', g => { set(g, 0, 1); set(g, 7, .4); g.axes[2] = .6; }));
    const wheel = (id, rest, press) => { const g = mk(id, 20, 10), d = B.padSetup(g, 'win'), q = () => { const s = B.padRead(d, g); return [d.kind, +s.rt.toFixed(2), +s.lt.toFixed(2)].join(' '); }; const t = [q()]; g.axes = rest; t.push(q()); g.axes = press; t.push(q()); return t.join(' | '); };
    o.g29 = wheel(C('046d', 'c24f', 'G29'), [0, 1, 1, 0, 0, 1, 0, 0, 0, 1.3], [0, 1, -1, 0, 0, 1, 0, 0, 0, 1.3]); o.g920 = wheel(C('046d', 'c262', 'G920'), [0, 1, 1, 0, 0, 1, 0, 0, 0, 1.3], [0, -1, 1, 0, 0, 1, 0, 0, 0, 1.3]); o.t150 = wheel(C('044f', 'b677', 'T150'), [0, 1, 0, 0, 0, 1, 1, 0, 0, 1.3], [0, -1, 0, 0, 0, 1, 1, 0, 0, 1.3]);
    o.t16 = B.padSetup(mk(C('044f', 'b10a', 'T.16000M'), 16, 10), 'win').kind; o.unknown = B.padSetup(mk(C('abcd', '9999', 'Noname'), 12, 10), 'win').src; o.phone = B.padSetup(mk(C('abcd', '9999', 'Noname'), 17, 4), '').lay; return o; });
  for (const k in r) log(k, JSON.stringify(r[k]));
  for (const k of ['ds4win', 'ds4ff']) expect(r[k].src === 'table' && r[k].brand === 'ps' && r[k].rest === 0 && r[k].a === 1 && r[k].lt === 0 && r[k].rt === 1 && r[k].rx === .25 && r[k].ry === -.5 && r[k].up && r[k].right, k + ': wrong layout');
  expect(r.dragon.src === 'table' && r.dragon.rx === .5 && r.dragon.ry === -.7 && !r.dragon.up, 'the gap between the axes is not skipped'); expect(r.linux.up === 1 && !r.linux.right, 'the hat of Linux is not read');
  expect(r.std.src === 'browser' && r.std.a === 1 && r.std.rt === .4 && r.std.rx === .6, 'the standard mapping is broken');
  expect(r.g29 === 'wheel 0 0 | wheel 0 0 | wheel 1 0' && r.g920 === r.g29, 'Logitech pedals'); expect(r.t150 === 'wheel 0 0 | wheel 0 0 | wheel 0 1', 'Thrustmaster pedals'); expect(r.t16 === 'stick', 'a flight stick is not recognised'); expect(r.unknown === 'guess' && r.phone.startsWith('0,1,2,3,'), 'an unknown device has no layout');

  await p.evaluate(() => { window.G = mk('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 17, 4, 'standard'); LIST = [G]; buggy.padStep(1 / 60); }); const msg = await p.evaluate(() => document.getElementById('padMsg').textContent);
  log(msg); expect(/Геймпад: Xbox Wireless Controller$/.test(msg), 'no message about the new gamepad');
  await p.evaluate(() => tap(G, 0)); await p.waitForFunction(() => !BRAND.busy && !document.getElementById('ui').classList.contains('demo'));
  const d = await p.evaluate(() => { const B = buggy, run = (n, t) => { for (let i = 0; i < n; i++) { B.padStep(1 / 60); B.tick(1 / 60); } return +B.car.v.length().toFixed(2); }, o = {}; o.stand = run(60); set(G, 7, 1); o.gas = run(120); G.axes[0] = 1; run(5); o.steer = B.input.steer; G.axes[0] = 0; set(G, 7, 0); set(G, 6, .5); run(2); o.brake = B.input.brake; set(G, 6, 0); set(G, 1, 1); run(2); o.hand = B.input.hand; set(G, 1, 0); run(2); o.free = B.input.hand;
    const c = document.getElementById('bCam').title; tap(G, 3); o.cam = c !== document.getElementById('bCam').title; const m = () => document.getElementById('menu').classList.contains('on'); tap(G, 9); o.menu = m(); return o; });
  await p.waitForTimeout(500); // hidden controls take no focus
  await p.evaluate(o => { tap(G, 5); o.tab = document.activeElement.id; tap(G, 13); o.down = document.activeElement.id; const v = document.activeElement.value; tap(G, 14); o.range = document.activeElement.value - v; return o; }, d).then(o => Object.assign(d, o));
  // the volume panel: the cross pressed down opens it, the cross and the right stick move the sliders while the car is driven; a press of the right stick resets the camera
  const u = await p.evaluate(() => { const B = buggy, $ = i => document.getElementById(i), st = n => { for (let i = 0; i < n; i++) B.padStep(1 / 60); }, open = () => !$('volBox').hidden, val = i => +$(i).value, tilt = (x, y, n) => { G.axes[2] = x; G.axes[3] = y; st(n); G.axes[2] = G.axes[3] = 0; st(1); }, o = {}; tap(G, 9); o.off = open(); set(G, 7, 1);
    const v = val('q-vol'), m = val('q-mus'); G.axes[2] = -.8; tap(G, 13); st(60); o.open = open() && document.activeElement.id; o.first = val('q-vol') - v; G.axes[2] = 0; st(1);
    const cam = JSON.stringify(B.orbit); tilt(-1, 0, 2); o.stick = val('q-vol') - v; tilt(0, 1, 2); o.stickNext = document.activeElement.id; tilt(1, 0, 40); o.stickHeld = val('q-mus') - m; o.cam = cam === JSON.stringify(B.orbit);
    tap(G, 12); tap(G, 14); o.cross = val('q-vol') - v; tap(G, 13); o.next = document.activeElement.id; const h = val('q-mus'); set(G, 14, 1); st(40); o.held = val('q-mus') - h; o.steer = B.pad.steer; o.gas = B.pad.gas; set(G, 14, 0); st(1);
    set(G, 1, 1); st(2); o.closed = !open(); o.hand = B.pad.hand; set(G, 1, 0); st(1); set(G, 7, 0);
    B.setCam(0); B.look(1, .5); B.tick(1 / 60); tap(G, 11); for (let i = 0; i < 300; i++) B.tick(1 / 60); o.reset = B.orbit.every(x => Math.abs(x) < .02) && !open(); st(1); set(G, 14, 1); st(2); o.after = B.pad.steer; set(G, 14, 0); st(1); const hold = n => { set(G, 10, 1); st(n); set(G, 10, 0); st(1); return B.eng.on; }; o.engine = [hold(15), hold(80), hold(40)]; tap(G, 13); o.again = open(); return o; });
  await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'pads-volume.png') }); log('volume', JSON.stringify(u));
  expect(!u.off && u.open === 'q-vol' && u.first === 0 && u.again, 'the cross does not open the volumes'); expect(u.stick === -5 && u.stickNext === 'q-mus' && u.stickHeld >= 15 && u.cam, 'the right stick does not move the volumes'); expect(u.cross === -10 && u.next === 'q-mus' && u.held <= -15, 'the cross does not move the volumes');
  expect(u.steer === 0 && u.gas === 1 && u.closed && !u.hand && u.after === 1, 'the volume panel gets in the way of driving'); expect(u.engine.join() === 'true,false,true', 'the left stick held down does not switch the engine'); expect(u.reset, 'a press of the right stick does not reset the camera');
  await p.evaluate(() => { tap(G, 9); document.getElementById('t-opt').click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => { document.getElementById('padBox').scrollIntoView(); }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, 'pads.png') });
  const e = await p.evaluate(() => { const m = () => document.getElementById('menu').classList.contains('on'); set(G, 1, 1); buggy.padStep(1 / 60); buggy.padStep(1 / 60); const o = { closed: !m(), eaten: buggy.pad.hand }; set(G, 1, 0); buggy.padStep(1 / 60); LIST = []; buggy.padStep(1 / 60); o.pause = m(); return o; });
  log(JSON.stringify(d), JSON.stringify(e));
  expect(d.stand < .3 && d.gas > 4, 'the trigger does not drive'); expect(d.steer < -.9, 'the stick to the right must steer right'); expect(Math.abs(d.brake - .5) < .01, 'the brake is not analog'); expect(d.hand && !d.free && d.cam, 'handbrake or camera'); expect(d.menu && d.tab === 't-opt' && d.down && d.down !== 't-opt' && d.range < 0, 'the menu does not follow the gamepad'); expect(e.closed && !e.eaten, 'the button that closed the menu pulls the handbrake'); expect(e.pause, 'an unplugged gamepad must pause the game');
}));
