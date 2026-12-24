// The page rebuilds its own source when a look is saved into the game: with no changes it must equal index.html byte for byte
const { check, main, root } = require('../harness'), fs = require('fs'), path = require('path');
main(() => check({}, async ({ p, expect, log }) => {
  const a = await p.evaluate(() => buggy.pageSource({})), b = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  log(a.length, 'characters'); expect(a === b, `differs at ${i}: ${JSON.stringify(a.slice(i - 40, i + 40))} / ${JSON.stringify(b.slice(i - 40, i + 40))}`);
}));
