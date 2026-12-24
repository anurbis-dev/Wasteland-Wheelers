"""Packs the SDL gamepad table into parts/pads.json.
  curl -LO https://raw.githubusercontent.com/mdqinc/SDL_GameControllerDB/master/gamecontrollerdb.txt
  python3 tests/tools/pads.py gamecontrollerdb.txt && npm run build
Result: {platform: [[layout, "vvvvpppp..."], ...]}. A layout lists the controls in the order of F; "3" is button 3, "a2" axis 2, "+a2" and "-a2"
its halves, "a2~" the reversed axis, "h1" a direction of the hat (1 up, 2 right, 4 down, 8 left). An empty id list marks the commonest layout."""
import sys, json, re
from collections import Counter
F = 'a b x y leftshoulder rightshoulder lefttrigger righttrigger back start leftstick rightstick dpup dpdown dpleft dpright leftx lefty rightx righty'.split()
HALF = {'-leftx': 'dpleft', '+leftx': 'dpright', '-lefty': 'dpup', '+lefty': 'dpdown'}  # sticks made of buttons act as the d-pad
P = {'Windows': 'win', 'Mac OS X': 'mac', 'Linux': 'linux'}
rows = {p: [] for p in P.values()}
for line in open(sys.argv[1], encoding='utf-8'):
    if line.startswith('#') or line.count(',') < 3: continue
    guid, _, *kv = line.strip().rstrip(',').split(',')
    m = dict(x.split(':', 1) for x in kv if ':' in x)
    p = P.get(m.get('platform'))
    if not p or not re.fullmatch('[0-9a-f]{32}', guid) or guid[12:16] != '0000' or guid[20:24] != '0000' or guid[8:12] == '0000': continue  # no vendor and product in the id
    for h, f in HALF.items():
        if h in m: m.setdefault(f, m[h])
    def tok(v):
        if re.fullmatch(r'b\d+', v): return v[1:]
        if re.fullmatch(r'[+-]?a\d+~?', v): return v
        return 'h' + v[3:] if v.startswith('h0.') else ''
    vp = guid[10:12] + guid[8:10] + guid[18:20] + guid[16:18]
    rows[p].append((guid[:2] != '03', vp, ','.join(tok(m.get(f, '')) for f in F).rstrip(',')))  # USB first
out = {}
for p, L in rows.items():
    L.sort(key=lambda r: r[0]); by = {}
    for _, vp, s in L:
        ids = by.setdefault(s, [])
        if vp not in ids: ids.append(vp)
    out[p] = [[s, ''.join(i)] for s, i in by.items()] + [[Counter(r[2] for r in L).most_common(1)[0][0], '']]
    print(p, len({r[1] for r in L}), 'devices', len(by), 'layouts;', out[p][-1][0])
json.dump(out, open('parts/pads.json', 'w'), separators=(',', ':'))
