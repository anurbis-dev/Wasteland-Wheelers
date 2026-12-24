"""One wheel model seen from one direction. Every wheel of the logo uses it, so all four stand parallel and can roll."""
import math
from trace import num

RATIO = .55                      # face ellipse: minor / major
AX = (.984, -.177)               # wheel axle on the picture, towards the viewer's right
SIDE = math.sqrt(1-RATIO*RATIO)  # how much of the axle length is seen
LUGS, SPOKES, FRAMES = 20, 5, 16 # 16 frames cover 1/5 of a turn: 4 lugs and exactly one spoke
WID = .92                        # tyre width / radius

def P(a, t, r):
    """a along the axle, angle t, radius r (tyre radius = 1) -> picture."""
    c, s = math.cos(t)*r*RATIO, math.sin(t)*r
    u = a*SIDE + c
    return (u*AX[0]-s*AX[1], u*AX[1]+s*AX[0])

def path(pts, k, x, y):
    out = ''; px = py = None
    for i, (X, Y) in enumerate(pts):
        X = round(X*k+x, 1); Y = round(Y*k+y, 1)
        out += f'M{num(X)} {num(Y)}' if i == 0 else ('l' if i == 1 else ('' if num(X-px)[0] == '-' else ' ')) + num(X-px)+('' if num(Y-py)[0] == '-' else ' ')+num(Y-py)
        px, py = X, Y
    return out+'z'

def ring(a, r, n=40): return [P(a, i/n*math.tau, r) for i in range(n)]
def mix(a, b, t):
    A, B = [[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in (a, b)]
    return '#'+''.join(f'{round(p+(q-p)*max(0, min(1, t))):02x}' for p, q in zip(A, B))
def hull(pts):
    pts = sorted(set(pts)); out = []
    for seq in (pts, pts[::-1]):
        h = []
        for p in seq:
            while len(h) > 1 and (h[-1][0]-h[-2][0])*(p[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(p[0]-h[-2][0]) <= 0: h.pop()
            h.append(p)
        out += h[:-1]
    return out

def wheel(k, x, y, frame=0, inner=False):
    """SVG shapes: k = tyre radius in px, (x, y) = middle of the visible face."""
    turn = -frame/FRAMES*math.tau/SPOKES          # the car drives to the left
    S = []; add = lambda pts, c, extra='': S.append(f'<path fill="{c}"{extra} d="{path(pts, k, x, y)}"/>')
    w = WID; h = w/2; mid = -h
    add(hull(ring(0, .93)+ring(-w, .93)+ring(-.1*w, 1.035)+ring(-.9*w, 1.035)), '#120d0f')
    # lugs: two rows of slanted blocks, half a pitch apart
    pit = math.tau/LUGS; blocks = []
    for i in range(LUGS):
        for row in (0, 1):
            t = i*pit + turn + (pit/2 if row else 0); q = pit*.36
            if row: sh = [(mid+.04, t-q+.10), (mid+.20, t-q+.02), (-.10*w, t-q), (-.03, t-q*.7), (-.03, t+q*.7), (-.10*w, t+q), (mid+.20, t+q+.03), (mid+.04, t+q+.12)]
            else:   sh = [(mid-.04, t-q+.10), (mid-.20, t-q+.02), (-.90*w, t-q), (-w+.03, t-q*.7), (-w+.03, t+q*.7), (-.90*w, t+q), (mid-.20, t+q+.03), (mid-.04, t+q+.12)]
            c = math.cos(t+.04)
            if c > .22: continue
            blocks.append((c, t, row, sh))
    for c, t, row, sh in sorted(blocks, key=lambda b: -b[0]):
        up = (-math.sin(t)+1)/2                    # 1 on top of the tyre, 0 at the road
        edge = lambda a: .955 if a > -.05 or a < -w+.05 else 1.03
        add([P(a, u, edge(a)) for a, u in sh], mix('#3a2526', '#b28a74', up**1.25*.95 - max(0, c+.25)*.5 + (.06 if row else 0)))
        if up > .5 and c < 0: # lit front edge of the block
            q = [sh[0], sh[1], sh[2]]; add([P(a, u, 1.03) for a, u in q]+[P(a, u+.045, 1.03) for a, u in q[::-1]], mix('#6b4a42', '#e6c3a2', up*up))
    # side wall
    add(ring(0, .93), '#1a1213'); add(ring(.03, .885), '#3b2f31')
    add([P(.03, i/16*2.3-2.75, .885) for i in range(17)]+[P(.03, i/16*2.3-2.75, .80) for i in range(16, -1, -1)], '#5a4746')
    add(ring(.03, .71), '#2a2022')
    for i in range(LUGS): # shoulder blocks turn with the tyre
        t = i*pit+turn+pit/2; add([P(.0, t-.05, .95), P(.0, t+.05, .95), P(.03, t+.04, .84), P(.03, t-.04, .84)], '#120d0f')
    # rim
    if inner:
        add(ring(.02, .60), '#120d0f'); add(ring(-.10, .50), '#241a1c')
        for i in range(SPOKES):
            t = i*math.tau/SPOKES+turn; add([P(-.1, t-.16, .16), P(-.1, t-.10, .48), P(-.1, t+.10, .48), P(-.1, t+.16, .16)], '#35282a')
        add(ring(-.02, .27), '#4a3a3a'); add(ring(0, .17), '#1a1213'); return ''.join(S)
    add(ring(.05, .60), '#6d3a2a'); add(ring(.06, .575), '#d98554')
    add([P(.06, i/14*2.6-3.5, .585) for i in range(15)]+[P(.06, i/14*2.6-3.5, .53) for i in range(14, -1, -1)], '#ffc78a')
    add(ring(.03, .515), '#120d0f'); add(ring(-.07, .455), '#1f1719')
    for i in range(SPOKES):
        t = i*math.tau/SPOKES+turn; lit = (-math.sin(t)*.6-math.cos(t)*.5+1)/2
        add([P(.0, t-.30, .15), P(-.05, t-.13, .47), P(-.05, t+.13, .47), P(.0, t+.30, .15)], mix('#3a2c2d', '#8d6f63', lit))
        add([P(.0, t-.30, .15), P(-.05, t-.13, .47), P(-.05, t-.05, .47), P(.0, t-.12, .15)], mix('#5b4541', '#d1a58a', lit))
    add(ring(.02, .19), '#120d0f'); add(ring(.06, .15), '#c8683c'); add(ring(.08, .08), '#ffb27a')
    return ''.join(S)
