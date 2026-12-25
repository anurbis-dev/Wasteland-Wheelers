// Wheel and pedals only for touch, handbrake button, camera cycle, interface that hides when idle, seat setting in the cockpit
const { check, main } = require('../harness');
main(() => check({ width: 390, height: 760 }, async ({ p, expect, log }) => {
  await p.evaluate(() => document.getElementById('go').click()); await p.waitForFunction(() => !BRAND.busy && !document.getElementById('ui').classList.contains('demo'));
  const start = await p.evaluate(() => { const B = buggy, d = (n, z) => { const x = B.car.p.x, y = B.car.p.z; for (let i = 0; i < n; i++) B.tick(1 / 60); return +Math.hypot(B.car.p.x - x, B.car.p.z - y).toFixed(2); }; const stands = d(300); B.keys.u = 1; const goes = d(120); B.keys.u = 0; B.takeOver(); return { stands, goes }; });
  log('start', JSON.stringify(start)); expect(start.stands < .3, 'the car rolls away before the player starts'); expect(start.goes > 5, 'the car does not start'); 
  const shown = () => p.evaluate(() => ['stick', 'pedals', 'hand', 'top', 'gauge'].map(i => +(document.getElementById(i).getClientRects().length > 0)).join('')), pc = await shown();
  await p.evaluate(() => document.getElementById('view').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', pointerId: 1, bubbles: true }))); const mouse = await shown();
  await p.evaluate(() => { for (const t of ['pointerdown', 'pointerup']) document.getElementById('top').dispatchEvent(new PointerEvent(t, { pointerType: 'touch', pointerId: 77, bubbles: true })); }); const touched = await shown();
  log('wheel, pedals, handbrake, top buttons, gauge: computer', pc, 'mouse', mouse, 'touch', touched);
  expect(pc === '00011' && mouse === pc, 'a computer must show no wheel and pedals'); expect(touched === '11111', 'a touch does not bring the wheel and pedals');
  const hand = () => p.evaluate(() => { buggy.tick(1 / 60); return buggy.input.hand; }), at = await p.evaluate(() => { const r = document.getElementById('hand').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  await p.mouse.move(...at); await p.mouse.down(); const on = await hand(); await p.mouse.up(); const off = await hand();
  log('handbrake', on, off); expect(on && !off, 'the handbrake button does not press and release');
  await p.evaluate(() => { window.acts = 0; addEventListener('action', () => acts++); }); const eng = []; for (const k of ['KeyE', 'KeyI', 'KeyI']) { await p.keyboard.press(k); eng.push(await p.evaluate(() => buggy.eng.on)); } log('engine keys', eng.join()); expect(await p.evaluate(() => acts) === 1, 'E does not call the action'); expect(eng.join() === 'true,false,true', 'I must switch the engine, E is kept for the character');
  const seen = [], full = []; for (let i = 0; i < 5; i++) { await p.keyboard.press('KeyC'); const [t, f] = await p.evaluate(() => { buggy.tick(1 / 60); return [document.getElementById('bCam').title, !!buggy.cab.hi?.visible]; }); seen.push(t); if (f) full.push(t); }
  log(seen.join(' | ')); expect(new Set(seen).size === 5, 'the camera button does not go through five views'); expect(full.length === 1 && /кабин/.test(full[0]), 'the detailed cabin must show only in the cockpit view');
  await p.evaluate(() => { for (let j = 0; j < 330; j++) buggy.tick(1 / 60); }); const idle = await p.evaluate(() => document.getElementById('ui').classList.contains('idle'));
  await p.mouse.move(200, 300); await p.mouse.down(); await p.mouse.move(215, 300, { steps: 3 }); await p.mouse.up(); const back = await p.evaluate(() => !document.getElementById('ui').classList.contains('idle'));
  log('idle', idle, 'back', back); expect(idle, 'the interface does not hide'); expect(back, 'a touch does not bring the interface back');
  await p.evaluate(() => { buggy.setCam(4); buggy.tick(1 / 60); }); const seat = () => p.evaluate(() => [buggy.OPT.cab.f, buggy.OPT.cab.h, buggy.OPT.chase.d]);
  const drag = async (dx, dy) => { await p.mouse.move(195, 250); await p.mouse.down({ button: 'middle' }); await p.mouse.move(195 + dx, 250 + dy, { steps: 12 }); await p.mouse.up({ button: 'middle' }); return seat(); };
  const s0 = await seat(), s1 = await drag(80, 5), s2 = await drag(4, -70); log('seat', JSON.stringify([s0, s1, s2]));
  expect(s1[0] > s0[0] && s1[1] === s0[1], 'a sideways drag must move the seat forward only'); expect(s2[1] > s1[1] && s2[0] === s1[0], 'an upward drag must raise the seat only'); expect(s2[2] === s0[2], 'the chase zoom changed from the cockpit');
  // inverted camera: the mouse and the gamepad turn the other way, each axis on its own, and the choice is kept
  const look = async () => { const m = []; for (const cam of [0, 4]) { await p.evaluate(c => { buggy.setCam(c); buggy.look(0, .1); }, cam); await p.mouse.move(195, 250); await p.mouse.down(); await p.mouse.move(235, 290, { steps: 4 }); m.push(await p.evaluate(() => [buggy.orbit[0], buggy.orbit[1] - .1])); await p.mouse.up(); }
    m.push(await p.evaluate(() => { const B = buggy, g = { id: 'Pad (STANDARD GAMEPAD)', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 1, 1], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }, was = navigator.getGamepads; navigator.getGamepads = () => [g]; B.look(0, .1); B.padStep(.05); B.padStep(.05); const o = [B.orbit[0], B.orbit[1] - .1]; g.axes = [0, 0, 0, 0]; B.padStep(.05); navigator.getGamepads = was; return o; }));
    return m.map(v => v.map(x => Math.abs(x) < .01 ? '0' : x > 0 ? '+' : '-').join('')).join(' '); };
  const flip = id => p.evaluate(i => { document.getElementById(i).click(); return [document.getElementById(i).getAttribute('aria-checked'), JSON.parse(localStorage.getItem('buggy.settings'))[i.slice(2)]].join(); }, id);
  const l0 = await look(), fx = await flip('o-invX'), l1 = await look(), fy = await flip('o-invY'), l2 = await look(); log('look', l0, '| x', fx, l1, '| x and y', fy, l2);
  expect(l0 === '-+ -+ -+', 'the camera turns the wrong way by default'); expect(l1 === '++ ++ ++' && l2 === '+- +- +-', 'the camera is not inverted'); expect(fx === 'true,true' && fy === 'true,true', 'the inversion is not saved');
}));
