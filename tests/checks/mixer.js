// The sound mixer: volumes reach the sounds, a sound is replaced by another one or by a file, the choice outlives a reload and goes into the saved page
const { check, main } = require('../harness');
// a short tone as a WAV file
function wav(sec, hz) { const n = sec * 22050 | 0, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(22050, 24); b.writeUInt32LE(44100, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.sin(i / 22050 * hz * 6.283) * 12000, 44 + i * 2); return b; }
main(() => check({ width: 390, height: 760 }, async ({ p, expect, log, snap }) => {
  const ready = () => p.waitForFunction(() => { const a = buggy.audio(); return a && a.M && a.L['roll-sand'] && a.L.wind && a.B.stone3 && a.B.rock3; }, null, { timeout: 60000 });
  await p.evaluate(() => { buggy.takeOver(); document.getElementById('bMenu').click(); document.getElementById('t-snd').click(); }); await ready();
  const set = (k, v) => p.evaluate(([k, v]) => { const e = document.getElementById('v-' + k); e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }, [k, v]);
  await set('roll-sand', 40); await set('wind', 0); await set('stone', 250); await p.waitForTimeout(700);
  const g = await p.evaluate(() => { const H = buggy.audio().H; return { sand: H['roll-sand'].m.gain.value, wind: H.wind.m.gain.value, dirt: H['roll-dirt'].m.gain.value, mix: buggy.mix().v, save: document.getElementById('sBake').disabled }; });
  log('volumes', JSON.stringify(g)); expect(Math.abs(g.sand - .4) < .02 && g.wind < .01 && g.dirt === 1 && g.mix.stone === 250 && !g.save, 'the sliders do not reach the sounds');
  // the overall volume scales everything, is kept, and is full by default
  const vol = await p.evaluate(async () => { const e = document.getElementById('o-vol'), G = buggy.audio().main.gain, put = async v => { e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 600)); return G.value; }; return { first: [+e.value, G.value], half: await put(50), kept: JSON.parse(localStorage.getItem('buggy.settings')).vol, off: await put(0), full: await put(100) }; });
  log('overall', JSON.stringify(vol)); expect(vol.first[0] === 100 && vol.first[1] === 1 && Math.abs(vol.half - .25) < .02 && vol.kept === .5 && vol.off < .01 && vol.full > .98, 'the overall volume does not work');
  // another sound of the game: a loop and a set of variants
  await p.evaluate(() => { document.querySelector('#s-stone .se').click(); document.querySelector('#s-roll-sand .se').click(); for (const [k, v] of [['stone', 'rock'], ['roll-sand', 'roll-grass']]) { const e = document.querySelector('#s-' + k + ' select'); e.value = v; e.dispatchEvent(new Event('change')); } }); await p.waitForTimeout(800);
  const s = await p.evaluate(() => { const a = buggy.audio(); return { stone: a.B.stone2 === a.B.rock2, sand: a.L['roll-sand'].src }; });
  log('swapped', JSON.stringify(s)); expect(s.stone && s.sand === 'roll-grass', 'a sound is not replaced by another one');
  // a file of the player, a broken file and one that is too large
  const put = (k, name, buffer) => p.setInputFiles('#s-' + k + ' input[type=file]', { name, mimeType: 'audio/wav', buffer });
  await put('roll-sand', 'my tone.wav', wav(2, 440)); await put('tree', 'knock.wav', wav(.3, 200)); await p.waitForFunction(() => buggy.audio().B.tree1 === buggy.audio().B.tree3, null, { timeout: 10000 });
  await put('wade', 'broken.wav', Buffer.from('not a sound')); await put('birds', 'huge.wav', Buffer.alloc(3.2e6)); await p.waitForTimeout(800);
  const own = () => p.evaluate(() => { const a = buggy.audio(), f = buggy.mix().f, q = k => document.querySelector(`#s-${k} .sn`).textContent; return { f: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.own || v])), loop: +a.L['roll-sand'].s.buffer.duration.toFixed(2), knock: +a.B.tree2.duration.toFixed(2), notes: [q('wade'), q('birds')], shown: document.querySelector('#s-roll-sand select').selectedOptions[0].textContent }; });
  const o = await own(); log('own', JSON.stringify(o));
  expect(o.f['roll-sand'] === 'my tone.wav' && o.f.tree === 'knock.wav' && o.loop > 1.5 && o.loop < 2 && o.knock < .4 && /my tone/.test(o.shown), 'a file does not replace a sound'); expect(!o.f.wade && !o.f.birds && o.notes[0] && o.notes[1], 'a bad file is accepted silently');
  await p.evaluate(() => { document.querySelector('#s-roll-sand').scrollIntoView({ block: 'center' }); }); await snap('mixer-phone');
  const fit = await p.evaluate(() => ({ side: document.documentElement.scrollWidth > innerWidth, sheet: document.getElementById('sheet').scrollWidth - document.getElementById('sheet').clientWidth, tabs: document.getElementById('tabs').offsetHeight })); log('layout', JSON.stringify(fit)); expect(!fit.side && fit.sheet <= 0, 'the mixer scrolls sideways');
  await p.setViewportSize({ width: 1100, height: 700 }); await p.evaluate(() => { document.getElementById('sheet').scrollTop = 0; }); await snap('mixer');
  // the saved page carries the mix with its files
  const page = await p.evaluate(async () => { const snd = await buggy.mixPack(), h = buggy.pageSource({ snd }), d = new DOMParser().parseFromString(h, 'text/html'), b = JSON.parse(d.getElementById('bake').textContent).snd; return { v: b.v, f: Object.keys(b.f), own: Object.values(b.own).map(x => x.length), html: h }; });
  log('page', JSON.stringify({ ...page, html: page.html.length })); expect(page.v.stone === 250 && page.f.length === 3 && page.own.length === 2 && page.own.every(n => n > 1000), 'the saved page lacks the mix');
  const load = async () => { await p.waitForFunction(() => window.buggy && buggy.chunks.size >= 7, null, { timeout: 90000 }); await p.evaluate(() => { window.__manual = 1; buggy.takeOver(); }); await ready(); await p.waitForTimeout(500); };
  await p.reload(); await load(); const r = await own(); log('reloaded', JSON.stringify(r)); expect(r.loop === o.loop && r.knock === o.knock && r.f.stone === 'rock', 'the mix is lost after a reload');
  // the saved page on a computer that has never seen these files
  await p.evaluate(() => { localStorage.clear(); return new Promise(r => { const q = indexedDB.deleteDatabase('buggy'); q.onsuccess = q.onerror = q.onblocked = r; }); });
  await p.route('http://game.test/', x => x.fulfill({ body: page.html, contentType: 'text/html' })); await p.goto('http://game.test/', { waitUntil: 'domcontentloaded' }); await load();
  const b = await own(); log('baked', JSON.stringify(b)); expect(b.loop === o.loop && b.knock === o.knock, 'the saved page does not play its own files');
  const z = await p.evaluate(async () => { const c = document.getElementById('sBake').disabled; document.getElementById('sReset').click(); await new Promise(r => setTimeout(r, 900)); const a = buggy.audio(); return { clean: c, mix: buggy.mix(), src: a.L['roll-sand'].src, knock: a.B.tree1 !== a.B.tree2, save: document.getElementById('sBake').disabled }; });
  log('reset', JSON.stringify(z)); expect(z.clean && !Object.keys(z.mix.f).length && !Object.keys(z.mix.v).length && z.src === 'roll-sand' && z.knock && !z.save, 'the reset does not bring the original sounds back');
}));
