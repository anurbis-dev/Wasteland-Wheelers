"""Rebuilds brand/logo.svg from brand/source.png and the redrawn car. Run from the repo root: python3 brand/make.py
Needs numpy, scipy, pillow, potracer."""
import sys; sys.path.insert(0, 'brand')
import math, random
from trace import *
from wheel import wheel
import car

r, g, b = (SRC[..., i] for i in range(3))
lum = r*.3+g*.59+b*.11
g_ = lambda i, s: f'<g id="{i}">{s}</g>'

def cut(mask, *lines):
    from PIL import ImageDraw
    im = Image.fromarray(mask); d = ImageDraw.Draw(im)
    for L in lines: d.line(L, fill=0, width=2)
    return np.asarray(im).copy()
def letters(mask, box, lines, n):
    m = np.zeros_like(mask); x0, y0, x1, y1 = box; m[y0:y1, x0:x1] = mask[y0:y1, x0:x1]
    P = sorted(parts(cut(m, *lines), 900)[:n], key=lambda q: q[0][1].start+q[0][1].stop)
    assert len(P) == n, len(P)
    return P

# ---- ground line: everything of the brush plate lies below it
RIDGE = [(40,560), (62,548), (110,533), (150,508), (172,512), (225,489), (290,470), (340,461), (420,450), (500,436), (560,428), (610,412), (660,404), (720,397), (800,388), (850,381), (890,379), (908,381)]
below = poly_mask(RIDGE+[(960,385), (960,860), (0,860), (0,560)])
cream = (r > 215) & (g > 175) & (b > 120); red = (r > 200) & (g > 50) & (g < 140) & (b < 90)
row1 = poly_mask([(75,540), (250,470), (330,468), (520,450), (700,392), (806,388), (880,391), (902,420), (880,500), (700,565), (520,600), (330,650), (190,700), (150,730), (70,740)]) & cream
row2 = poly_mask([(215,625), (450,600), (640,560), (740,548), (905,505), (915,520), (890,600), (840,680), (700,690), (430,745), (225,815)]) & red
L1 = letters(row1, (70,385,905,740), [[(424,484), (420,500), (418,513)], [(530,466), (512,473.5), (512,483), (490,492)], [(546,545), (544,563)], [(608,527), (612,535), (610,545), (603,553)]], 9)
L2 = letters(row2, (190,480,915,820), [[(502,682), (504,701)], [(584,670), (585,689)], [(657,650), (655,669)], [(731,632), (732,653)], [(804,622), (816,642), (823,651)]], 8)

text = np.zeros_like(cream)
for _, m in L1+L2: text |= N.binary_dilation(m, iterations=3)
plate = below & ((lum < 105) | text | poly_mask([(200,560), (860,420), (880,560), (820,640), (420,750), (240,790), (120,690), (110,570)]))
plate = plate | (poly_mask(RIDGE+[(880,420), (600,470), (300,520), (100,570)]))
strokes = below & ~N.binary_dilation(text, iterations=2) & (r-b > 28) & (lum > 38) & (lum < 215) & N.binary_erosion(N.binary_fill_holes(plate), iterations=1)
PLATE = f'<path fill="#15100f" d="{trace(plate, turd=5, blur=.8, tol=.7)}"/>' + flats(strokes, ['#4a2320', '#7d3524', '#c4531f', '#f08a3c'], turd=14, blur=1, tol=.8)
def glyph(m, col, k, name):
    m = N.binary_closing(np.pad(m, 0), iterations=1)
    return f'<g id="{name}"><path fill="{col}" d="{trace(m, turd=8, blur=1, tol=.9, alpha=.9)}"/></g>'
WORD1 = ''.join(glyph(m, '#fde7c4', i, f'a{i}') for i, (_, m) in enumerate(L1))
WORD2 = ''.join(glyph(m, '#fb5a22', i, f'b{i}') for i, (_, m) in enumerate(L2))

# ---- buttes and dust
ROCK = ['#5b3440', '#8a4245', '#c04a26', '#f2612a']
bg = (np.abs(SRC-SRC[5, 5]).sum(-1) < 40)
mr = poly_mask([(668,300), (676,285), (680,240), (684,205), (712,205), (735,215), (745,150), (795,150), (806,205), (832,205), (846,275), (866,278), (880,330), (893,335), (916,376), (880,381), (800,392), (690,400), (664,380), (664,320)]) & ~bg & ~((r > 245) & (g > 140) & (b < 70) & (np.mgrid[:H, :W][1] < 682))
ml = poly_mask([(40,536), (48,480), (78,470), (80,420), (98,380), (140,380), (166,430), (176,440), (190,455), (190,500), (100,540)]) & ~bg
dust_r = poly_mask([(640,412), (664,392), (678,350), (700,335), (712,322), (740,325), (750,335), (764,330), (775,352), (792,340), (802,360), (812,348), (832,358), (850,357), (868,372), (900,376), (890,382), (800,394), (700,408)])
dust_l = poly_mask([(48,552), (62,535), (62,515), (80,508), (106,514), (104,495), (124,484), (126,460), (148,450), (166,458), (172,434), (190,445), (196,470), (225,490), (170,515), (110,536)])
warm = (r > 185) & (g > 105) & (b > 45) & (g-b > 25)
DUST = ['#d9834a', '#eeae6c', '#fbd596']
def rock(m, dust, foot):
    solid = m & ~(dust & warm)
    base = N.binary_fill_holes(solid) | (foot & ~bg)
    return flats(m & ~(dust & warm), ROCK, base=base, draw=facet, smooth=1.3, med=5)
BR = rock(mr, dust_r, poly_mask([(672,330), (690,318), (850,318), (890,350), (912,374), (870,378), (700,392), (672,392)]))
BL = rock(ml, dust_l, poly_mask([(50,515), (90,475), (160,450), (180,470), (180,500), (120,525), (60,535)]))
def puffs(m, x, y): return flats(m & warm, DUST, base=N.binary_closing(m & warm, iterations=4), turd=14, blur=1, tol=.8, smooth=1.2, med=5)
DR, DL = puffs(dust_r, 0, 0), puffs(dust_l, 0, 0)
# dust under the car, drawn: the source shows only scraps of it between the wheels
rnd = random.Random(4)
def cloud(x0, y0, x1, y1, n, r):
    """Puffs along a line: dark rim behind, light lobes, darker lobes at the foot."""
    out = ''
    for col, m, k, dy, side in ((DUST[1], n, 1.12, -.55, .2), (DUST[2], n, 1, -.35, 0), (DUST[1], n+2, .62, .25, .1), (DUST[0], n+3, .5, .55, 0)):
        d = ''
        for i in range(m):
            t = (i+.5)/m; q = r*k*rnd.uniform(.72, 1.15)*(1-.45*abs(2*t-1)**3); x = x0+(x1-x0)*t+rnd.uniform(-.2, .2)*r+side*r; y = y0+(y1-y0)*t+dy*r
            d += f'M{num(x-q)} {num(y)}a{num(q)} {num(q*.86)} 0 1 1 {num(q*2)} 0a{num(q)} {num(q*.86)} 0 1 1{num(-q*2)} 0z'
        out += f'<path fill="{col}" d="{d}"/>'
    return out
DM = cloud(296, 470, 420, 446, 5, 24)+cloud(480, 434, 640, 402, 6, 25)
DL = cloud(168, 492, 240, 476, 3, 22)+DL

# ---- sun
SX, SY, SR = 428, 388, 264
def sun():
    bars = [(118,253), (261,294.5), (303,334.5), (343.5,368), (382,396), (411,420)]
    clip = ''.join(f'<path d="M{SX-SR-4} {a+3}L{SX+SR+4} {a-1.5}V{z-1.5}L{SX-SR-4} {z+3}z"/>' for a, z in bars)
    q = random.Random(7); s = ''
    for i in range(26): # dry brush streaks
        y = 140+q.random()**.8*240; w = q.uniform(60, 250); left = q.random() < .3; x = SX-SR+q.uniform(0, 120) if left else SX+SR-w-q.uniform(0, 90); h = q.uniform(1.2, 6)
        s += f'<path fill="{q.choice(["#ffa13a", "#ffa13a", "#fb5a22"])}" opacity="{q.choice([.55, .8])}" d="M{num(x)} {num(y)}l{num(w*.4)}{num(-h*.5)} {num(w*.6)}{num(-h*.1)}{num(-w*.07)} {num(h*.5)} {num(w*.05)} {num(h*.4)}{num(-w*.5)} {num(h*.25)}{num(-w*.2)}{num(-h*.3)}z"/>'
    return (f'<defs><linearGradient id="sg" gradientUnits="userSpaceOnUse" x1="0" y1="124" x2="0" y2="420"><stop offset="0" stop-color="#f6482a"/><stop offset=".3" stop-color="#fb6a2a"/><stop offset=".6" stop-color="#ff9130"/><stop offset="1" stop-color="#ffc45e"/></linearGradient>'
            f'<clipPath id="sc"><circle cx="{SX}" cy="{SY}" r="{SR}"/></clipPath><clipPath id="sb">{clip}</clipPath></defs><g clip-path="url(#sb)"><g clip-path="url(#sc)"><path fill="url(#sg)" d="M160 120h540v310H160z"/>{s}</g></g>')

w = {n: f'<g id="w-{n}">{wheel(*v, inner=n=="far")}</g>' for n, v in car.WHEELS.items()}
def write(name, vb, body): open('brand/'+name, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{body}</svg>\n')
write('logo.svg', '10 114 946 744', g_('sun', sun())+g_('butteR', BR)+g_('butteL', BL)+g_('dustR', DR)+g_('dustL', DL)+g_('dustM', DM)+g_('plate', PLATE)
      + g_('car', w['far']+g_('arms', car.ARMS)+w['rear']+g_('body', car.BODY)+g_('lamps', car.LAMPS)+w['near'])+g_('word1', WORD1)+g_('word2', WORD2))
