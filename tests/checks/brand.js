// Title lockup, loader and screen wipes: complete, cover the whole screen, clean up after themselves
const { check, main } = require('../harness');
main(async () => { for (const [width, height] of [[390, 844], [1280, 600]]) await check({ width, height }, async ({ p, expect, log }) => {
  await p.waitForSelector('#intro .lk', { timeout: 20000 }); // visible: the loader has started the intro by itself
  const t = await p.evaluate(() => { const l = document.getElementById('load'); l?.remove(); BRAND.intro(); document.getAnimations().forEach(a => { if (a.effect.getComputedTiming().iterations == 1) a.finish(); });
    const r = document.querySelector('.lk').getBoundingClientRect(), go = document.getElementById('go').getBoundingClientRect(), pick = document.getElementById('cPrev').getBoundingClientRect(), next = document.getElementById('cNext').getBoundingClientRect();
    return { title: document.title, layers: document.querySelectorAll('.lk .ly').length, empty: [...document.querySelectorAll('.lk .ly svg')].filter(s => !s.innerHTML).length, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0, clear: r.bottom - r.height * .06 <= Math.min(go.top, pick.top), go: go.bottom <= innerHeight && pick.right <= go.left && next.left >= go.right }; });
  log(JSON.stringify(t)); expect(t.title === 'Wasteland Wheelers', 'wrong title'); expect(t.layers === 26, 'the logo is incomplete'); expect(!t.empty, 'empty logo layer'); expect(t.inside, 'the logo is cut'); expect(t.clear && t.go, 'the logo overlaps the buttons');
  for (const car of [false, true]) {
    // stop at the moment of the swap and look for holes: a bright page behind must not show
    const r = await p.evaluate(car => new Promise(ok => { let n = 0; const s = document.createElement('div'); s.id = 'probe'; s.style.cssText = 'position:fixed;inset:0;background:#0f0;z-index:40'; document.body.append(s);
      BRAND.wipe(() => { n++; document.querySelector('.wipe').getAnimations({ subtree: true }).forEach(a => { if (a.effect.getComputedTiming().iterations == 1) a.finish(); }); let off = 0; const c = document.querySelector('.ride'); if (c) { // the car has to move along the stroke it stands on
          const m = c.getAnimations()[1], pos = t => { m.currentTime = t; const r = c.getBoundingClientRect(); return [r.x, r.y]; }, a = pos(0), b = pos(m.effect.getComputedTiming().endTime); m.finish(); off = Math.atan2(a[1] - b[1], b[0] - a[0]) * 57.3 - (180 + 10.2); off = Math.abs(((off + 540) % 360) - 180); } else if (car) off = -1;
        window.__left = window.setTimeout; window.setTimeout = f => { window.__go = f; }; setTimeout; ok({ n, off }); }, { car }); }), car);
    await p.waitForTimeout(400); const png = (await p.screenshot()).toString('base64');
    const holes = await p.evaluate(async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 1] > 150 && d[k] < 90 && d[k + 2] < 90) n++; return n; }, png);
    await p.evaluate(() => { window.setTimeout = window.__left; document.getElementById('probe').remove(); window.__go(); }); await p.waitForFunction(() => !BRAND.busy && !document.querySelector('.wipe'), null, { timeout: 8000 });
    log(car ? 'wipe with the car' : 'quick wipe', JSON.stringify(r), 'holes', holes, 'px'); expect(r.off >= 0 && r.off < 1, 'the car does not move along the stroke'); expect(r.n === 1, 'the swap ran more than once'); expect(holes === 0, 'the wipe does not cover the screen');
  }
}); });
