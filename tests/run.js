// node tests/run.js [name part]: every check in its own process, a few at a time
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const dir = path.join(__dirname, 'checks'), want = process.argv[2] || '';
const each = { 'drive.js': [['0', '0'], ['1', '600'], ['2', '0']], 'tub.js': [['0'], ['1'], ['2']], 'winch.js': [['0'], ['1'], ['2'], ['use']] }; // checks that run once per car
const jobs = fs.readdirSync(dir).filter(f => f.endsWith('.js')).flatMap(f => (each[f] || [[]]).map(a => [f, ...a])).filter(j => j.join(' ').includes(want));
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
