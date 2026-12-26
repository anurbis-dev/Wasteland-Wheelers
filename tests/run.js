// node tests/run.js [name part]: every check in its own process, a few at a time
// node tests/run.js --changed: only the checks that the changes since origin/main can break; --list shows them and runs nothing
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const dir = path.join(__dirname, 'checks'), args = process.argv.slice(2), want = args.find(a => !a.startsWith('--')) || '';
const each = { 'drive.js': [['0', '0'], ['1', '600'], ['2', '0']], 'tub.js': [['0'], ['1'], ['2']], 'winch.js': [['0'], ['1'], ['2'], ['use']] }; // checks that run once per car
let jobs = fs.readdirSync(dir).filter(f => f.endsWith('.js')).flatMap(f => (each[f] || [[]]).map(a => [f, ...a])).filter(j => j.join(' ').includes(want));

// always: all scripts share one scope, so any change can stop the whole game
const SMOKE = ['live', 'source', 'controls', 'drive.js 0'];
// file in parts/ -> checks. A file that is not here (build.py, a new one) gets the short set and a reminder
const SHARED = /^(core|end|world|chunks|phys|car)\.js$/; // the whole game stands on them: a large change here calls for npm test
const MAP = {
  core: 'pads mixer', end: 'brand swap', world: 'drive slopes plants clarity winch.js_0', chunks: 'plants clarity winch.js_use', phys: 'drive parked slopes water winch.js_0', car: 'drive tub cockpit swap',
  'head.html': 'brand pads mixer swap winch.js_use', menu: 'pads mixer swap cockpit', input: 'pads winch.js_use', pads: 'pads winch.js_use', mixer: 'mixer pads sounds', sound: 'sounds rolling splashes parked mixer',
  winch: 'winch', swap: 'swap', motion: 'brand swap', 'strokes.json': 'brand swap', 'thumbs.json': 'swap', 'pads.json': 'pads', 'bake.json': 'mixer', warm: 'cockpit brand', cabin: 'cockpit wiper tub', cam: 'cockpit slopes lens', camcol: 'slopes cockpit', lens: 'lens wiper',
  beam: 'water cockpit', water: 'water splashes clarity tub', fx: 'water splashes lens tub parked', heaps: 'parked drive', pose: 'drive parked water tub', grass: 'plants', leafsh: 'plants', gi: 'plants clarity', shade: 'plants clarity', sky: 'water clarity plants tub' };
const TEXT = /\.md$|^\.github\/|^\.gitignore$/; // cannot break the game
function plan(files) {
  files = files.filter(f => !TEXT.test(f)); if (!files.length) return null;
  const need = new Set(), wide = f => (need.wide ||= []).push(f); need.wide = null;
  for (const f of files) {
    let m;
    if (f === 'index.html' || /^tests\/(tools\/|run\.js)/.test(f)) continue; // index.html is built from parts/
    if (m = f.match(/^tests\/checks\/(.+)\.js$/)) { need.add(m[1]); continue; }
    if (f.startsWith('audio/')) { MAP.sound.split(' ').forEach(n => need.add(n)); continue; }
    if (f.startsWith('brand/')) { ['brand', 'swap'].forEach(n => need.add(n)); continue; }
    const k = (m = f.match(/^parts\/(.+)$/)) && (MAP[m[1]] ?? MAP[m[1].replace(/\.js$/, '')]);
    if (k) k.split(' ').forEach(n => need.add(n.replace('_', ' '))); else wide(f);
    if (m && SHARED.test(m[1])) wide(f);
  }
  return need;
}
if (args.includes('--changed')) {
  const git = (...a) => execFileSync('git', a, { cwd: path.join(__dirname, '..'), encoding: 'utf8' }).split('\n').filter(Boolean); let need;
  try { const base = git('merge-base', 'origin/main', 'HEAD')[0]; need = plan([...git('diff', '--name-only', '--no-renames', base), ...git('ls-files', '--others', '--exclude-standard')]); } catch (e) { need = new Set(); need.wide = ['(no origin/main to compare with)']; }
  if (!need) { console.log('nothing to check'); process.exit(0); }
  { const total = jobs.length, on = [...SMOKE, ...need]; jobs = jobs.filter(j => on.some(n => { const [f, ...a] = n.replace(/\.js/, '').split(' '); return j[0] === f + '.js' && a.every((x, i) => j[i + 1] === x); })); console.log(`${jobs.length} of ${total}:`, jobs.map(j => j.join(' ')).join(', ')); }
  if (need.wide) console.log('the whole game depends on', need.wide.join(', ') + ': if the change is large, run npm test');
}
if (args.includes('--list')) process.exit(0);
if (!jobs.length) { console.error('no check matches', want); process.exit(1); }
let failed = 0;
const next = () => {
  const j = jobs.shift(); if (!j) return;
  const c = spawn(process.execPath, [path.join(dir, j[0]), ...j.slice(1)]), t = Date.now(); let s = '';
  c.stdout.on('data', d => s += d); c.stderr.on('data', d => s += d);
  const timer = setTimeout(() => { s += '   FAIL timed out\n'; c.kill(); }, 180000);
  c.on('close', code => { clearTimeout(timer); if (code !== 0) failed++; console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${j.join(' ')} (${((Date.now() - t) / 1000).toFixed(0)} s)\n${s.trimEnd()}`); process.exitCode = failed ? 1 : 0; next(); });
};
for (let i = 0; i < Math.max(1, Math.min(4, os.cpus().length)); i++) next();
