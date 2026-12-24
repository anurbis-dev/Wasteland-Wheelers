// node brand/render.js: puts the contour into logo.svg and draws logo.png and emblem.png with a transparent background
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const b = await chromium.launch(), read = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
  const draw = async (svg, width, height, out) => { const p = await b.newPage({ viewport: { width, height } }); await p.setContent(`<body style="margin:0">${svg.replace('<svg', '<svg style="display:block;width:100%"')}`); await p.screenshot({ path: out, omitBackground: true }); await p.close(); };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-')), mask = path.join(dir, 'mask.png');
  await draw(read('logo.svg').replace(/<g id="outline">.*?<\/g>/s, ''), 1924, 1520, mask);
  execFileSync('python3', ['brand/outline.py', mask], { cwd: path.join(__dirname, '..'), stdio: 'inherit' }); fs.rmSync(dir, { recursive: true });
  await draw(read('logo.svg'), 1924, 1520, path.join(__dirname, 'logo.png')); await draw(read('emblem.svg'), 1024, 1024, path.join(__dirname, 'emblem.png'));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
