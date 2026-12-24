"""Rebuilds what the animations need: brand/wheels.svg (two strips of 16 frames: outer and inner side of a rolling wheel)
and parts/strokes.json (brush strokes for screen wipes and plates). Run: python3 brand/motion.py"""
import sys; sys.path.insert(0, 'brand')
import json, random
from trace import num
from wheel import wheel, FRAMES
CW, CH, R, X, Y = 124, 130, 56.5, 84, 64  # cell, tyre radius, middle of the visible face
s = ''.join(f'<g id="{n}">' + ''.join(wheel(R, X+i*CW, Y, i, n == 'inner') for i in range(FRAMES)) + '</g>' for n in ('outer', 'inner'))
open('brand/wheels.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {CW*FRAMES} {CH}">{s}</svg>\n')

def stroke(seed, head, tail, rows=15):
    """A dry brush stroke in a 1000 x 100 box; head and tail = how ragged the left and right ends are."""
    q = random.Random(seed); pts = []; y = 3
    def side(depth):
        out = []; h = 94/rows
        for i in range(rows):
            deep = depth*(q.random()**1.6)*(.55 if 3 < i < rows-4 else 1)+(depth*.25 if i in (0, rows-1) else 0)
            y0 = 3+i*h; out += [(deep, y0+h*q.uniform(.2, .5)), (min(depth*1.1, deep+depth*q.uniform(.12, .5)), y0+h*q.uniform(.8, 1))]
        return out
    L, T = side(head), side(tail)
    top = [(x, 3+q.uniform(-2.5, 2.5)) for x in range(int(head)+60, 1000-int(tail)-40, 70)]
    bot = [(x, 97+q.uniform(-2.5, 2.5)) for x in range(int(head)+60, 1000-int(tail)-40, 70)]
    pts = L[::-1]+top+[(1000-x, y) for x, y in T]+bot[::-1]
    P = lambda p: 'M'+'L'.join(f'{round(x)} {num(y)}' for x, y in p)+'z'
    d = P(pts)
    for _ in range(9): # loose bristles
        y = q.uniform(4, 96); a = q.choice((0, 1)); x = q.uniform(0, head*.6) if a else 1000-q.uniform(0, tail*.6)-60; w = q.uniform(20, 70); d += P([(x, y), (x+w*.6, y-1.4), (x+w, y-.3), (x+w*.5, y+1)])
    return d
json.dump({'wipe': [stroke(i, 120, 130) for i in (1, 2, 3)], 'plate': stroke(9, 45, 90, 11)}, open('parts/strokes.json', 'w'))
