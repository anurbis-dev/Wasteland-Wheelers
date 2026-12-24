"""Rebuilds brand/emblem.svg: ring text and rocks traced, the car's front view redrawn as a mirrored half. Run: python3 brand/emblem.py"""
import sys; sys.path.insert(0, 'brand')
import random
from trace import *
from car import p, l, K
g_ = lambda i, s: f'<g id="{i}">{s}</g>'
r, g, b = (SRC[..., i] for i in range(3)); yy, xx = np.mgrid[:H, :W]
CX, CY = 1234, 435; rad = np.hypot(xx-CX, yy-CY)
INK, CREAM = '#15100f', '#fde7c4'

# ---- ring: circles are drawn, the letters are traced
band = (rad > 182) & (rad < 246)
light = band & (r > 190) & (g > 150)
P = [m for s, m in parts(light, 330)]
def ang(m): return np.degrees(np.arctan2(yy[m].mean()-CY, xx[m].mean()-CX))
stars = [m for m in P if abs(abs(ang(m))-90) > 85]
lett = [m for m in P if abs(abs(ang(m))-90) <= 85]
top = sorted([m for m in lett if ang(m) < 0], key=ang); bot = sorted([m for m in lett if ang(m) > 0], key=ang, reverse=True)
print('letters', len(top), len(bot), 'stars', len(stars))
def star(x, y, q): return 'M'+'L'.join(f'{num(x+q*(1 if i%2==0 else .40)*np.sin(i*np.pi/5))} {num(y-q*(1 if i%2==0 else .40)*np.cos(i*np.pi/5))}' for i in range(10))+'z'
rnd = random.Random(3)
def arc_wear(R, n):
    s = ''
    for _ in range(n):
        a = rnd.uniform(0, 6.283); w = rnd.uniform(.03, .22); q = R+rnd.uniform(-2.5, 2.5)
        s += f'M{num(CX+q*np.cos(a))} {num(CY+q*np.sin(a))}A{num(q)} {num(q)} 0 0 1 {num(CX+q*np.cos(a+w))} {num(CY+q*np.sin(a+w))}'
    return s
circ = lambda R, c, e='': f'<circle cx="{CX}" cy="{CY}" r="{R}" fill="{c}"{e}/>'
RING = (circ(270, INK)+circ(265.5, CREAM)+f'<path fill="none" stroke="#e08a4c" stroke-width="2.6" stroke-linecap="round" d="{arc_wear(261.5, 34)}"/><path fill="none" stroke="#b9552a" stroke-width="1.2" stroke-linecap="round" d="{arc_wear(262, 22)}"/>'
        + circ(253, INK)+circ(175.5, CREAM)+circ(167, '#ff8a30'))
# upright letters 51 px high, set on the measured angles of the source lettering
S_ = 'M31.5 13.5C28 8 22.5 6.700 18 6.700C11.5 6.700 7 10 7 15C7 27.5 29 21.5 29 35C29 41 24 44.300 17.5 44.300C11.5 44.300 6 42 2.5 37'
FONT = {'W': (65, 'M0 0H15L20 29 27 0H38L45 29 50 0H65L54 51H39L32.5 24 26 51H11z'), 'A': (48, 'M17 0H31L48 51H32L29.600 42H18.400L16 51H0zM24 15L20.700 30.5H27.3z'),
        'T': (38, 'M0 0H38V13H26.5V51H11.5V13H0z'), 'E': (32, 'M0 0H32V12.5H15V19.5H29V31.5H15V38.5H32V51H0z'), 'L': (31, 'M0 0H15V38H31V51H0z'), 'N': (42, 'M0 0H14L28 26V0H42V51H28.5L14 25V51H0z'),
        'D': (42, 'M0 0H17C34 0 42 10 42 25.5S34 51 17 51H0zM15 13V38H18C24 38 27 33.5 27 25.5S24 13 18 13z'), 'H': (42, 'M0 0H15V18.5H27V0H42V51H27V31.5H15V51H0z'),
        'R': (41, 'M0 0H21C32 0 38 6 38 16.5C38 24 34.5 29 28.5 31.5L41 51H24L15 34V51H0zM15 12.5V23H19C22 23 23.5 20.800 23.5 17.700S22 12.5 19 12.5z')}
def setting(word, masks, low):
    """Even gaps between the letters, the same ends as in the source."""
    R = 212; W_ = [FONT.get(c, (34, S_))[0] for c in word]; A0, A1 = ang(masks[0]), ang(masks[-1]); arc = abs(np.radians(A1-A0))*R
    gap = (arc-sum(W_)+(W_[0]+W_[-1])/2)/(len(word)-1); s = ''; at = 0
    for i, c in enumerate(word):
        if i: at += (W_[i-1]+W_[i])/2+gap
        a = A0+np.degrees(at/R)*(-1 if low else 1); q = np.radians(a); x, y = CX+R*np.cos(q), CY+R*np.sin(q)
        w, d = FONT.get(c, (34, S_)); e = f' fill="none" stroke="{CREAM}" stroke-width="13.4"' if c == 'S' else f' fill="{CREAM}" fill-rule="evenodd"'
        s += f'<path{e} transform="translate({num(x)} {num(y)})rotate({num(a+(-90 if low else 90))})translate({-w/2} -25.5)" d="{d}"/>'
    return s
TEXT = setting('WASTELAND', top, 0)+setting('WHEELERS', bot, 1)+f'<path fill="{CREAM}" d="{star(1019, 435, 28)}{star(1449, 435, 28)}"/>'

# ---- view inside the ring
bands = ''
Y = [(268,'#f8502a'), (300,'#fb6a2c'), (322,'#fd7c2e'), (345,'#fe8c30'), (367,'#ff9a36'), (384,'#ffa83f'), (404,'#ffb54c')]
for i, (y, c) in enumerate(Y): bands += f'<path fill="{c}" d="M1060 {y}h350v170h-350z"/>'
for y, h in ((295,4.5), (317,6), (341,5), (361,6), (380,4), (396,3.5)): bands += f'<path fill="#ffd38c" d="M1060 {y+1}L1410 {y-1}V{y+h-1.5}L1060 {y+h}z"/>'
inside = rad < 167
rock = inside & (yy < 436) & (r*.3+g*.59+b*.11 < 122) & (r-b > 25)
rock |= inside & poly_mask([(1066,424), (1130,408), (1200,392), (1236,385), (1290,396), (1340,405), (1402,412), (1402,440), (1066,440)])
for q in ([(1233,316), (1240,314), (1266,314), (1275,321), (1284,372), (1300,392), (1190,395), (1226,372)], [(1200,351), (1206,348), (1215,350), (1219,385), (1188,394)], [(1344,375), (1366,375), (1374,405), (1336,405)], [(1126,384), (1148,384), (1156,402), (1116,402)]): rock |= poly_mask(q)
rock = N.binary_opening(N.binary_closing(rock, iterations=1), iterations=1)
rock &= ~poly_mask([(1225,300), (1250,300), (1250,311), (1225,311)])
ROCKS = f'<path fill="#a8432a" d="{facet(rock, 1.0, .9, 60)}"/>'
shade = rock & (yy < 402) & (N.gaussian_filter(r, 1.4) < 122)
ROCKS += f'<path fill="#6e2f2c" d="{facet(shade, 1.0, .9, 12)}"/>'
GROUND = '<path fill="#d9622b" d="M1060 432h350v170h-350z"/><path fill="#ee8238" d="M1060 440h350v60h-350z"/>'
for y, c, h, n in ((446,'#c8552a',5,7), (462,'#ffa548',6,8), (478,'#e06c30',5,7), (500,'#ffb55c',10,6), (520,'#ffc777',22,5)):
    for i in range(n):
        x = 1060+350*(i+rnd.random())/n; w = rnd.uniform(40, 110); GROUND += f'<path fill="{c}" d="M{num(x-w/2)} {y}q{num(w/2)}{num(-h*.8)} {num(w)} 0q{num(-w/2)} {num(h)}{num(-w)} 0z"/>'
GROUND += '<path fill="#9a3f22" d="M1060 549h350v60h-350z"/><path fill="#c25528" d="M1060 549h350v7q-70 9-150 4t-200 7z"/>'
for x, y, w, h, c in ((1190,571,30,9,'#5b2a22'), (1268,578,38,14,'#5b2a22'), (1212,589,70,5,'#7b3320'), (1290,563,44,4,'#5b2a22'), (1230,560,50,4,'#7b3320'), (1300,586,50,5,'#7b3320'), (1160,561,40,4,'#7b3320')):
    GROUND += f'<path fill="{c}" d="M{x-w/2} {y}q{w*.3} {-h} {w*.55} {-h*.8}t{w*.45} {h*.8}z"/>'

# ---- the car from the front: right half, mirrored
def half(*a): return a
def both(c, *xy):
    m = [v if i % 2 else 2*CX-v for i, v in enumerate(xy)]
    return p(c, *xy)+p(c, *m)
def lines(c, w, *xy):
    m = [v if i % 2 else 2*CX-v for i, v in enumerate(xy)]
    return l(c, w, *xy)+l(c, w, *m)
def tyre():
    s = ''
    out = [1325,450.5, 1331,447.5, 1358,447.5, 1364,452, 1368,462, 1370,480, 1370,522, 1367,540, 1361,551, 1330,551, 1325,540, 1322,500, 1323,465]
    s += both(K, *out)
    for i in range(11): # tread blocks get lower towards the edges of the wheel
        t0, t1 = -1.12+i*.215, -1.12+i*.215+.165; f = lambda t: 499+54*np.sin(t); a, z = f(t0), f(t1); c = ['#8a6656', '#7d5a4d', '#6b4a42', '#5b3f3a', '#503634', '#473030', '#402b2c', '#392728', '#332325', '#2d2022', '#281c1e'][i]
        k = 3.5*(1-np.cos((t0+t1)/2))*1.6
        o = 2.2 if i % 2 else 0
        s += both(c, 1328+k,a+o, 1341,a+o, 1344,(a+z)/2+o, 1341,z+o, 1328+k,z+o)+both(c, 1348,a-o+2, 1366-k,a-o+2, 1366-k,z-o+2, 1348,z-o+2, 1345.5,(a+z)/2-o+2)
    return s
CAR = (p(K, 1140,540, 1328,540, 1328,547, 1140,547)
    + both(K, 1234,412, 1290,434, 1332,452, 1332,530, 1300,512, 1234,516)
    + lines('#5b4342', 4.5, 1290,483, 1326,496)+lines('#5b4342', 4.5, 1286,508, 1326,512)+lines('#8b5f52', 1.400, 1291,481.5, 1326,494.5)
    + tyre()
    + both(K, 1234,398.5, 1262,398.5, 1264,404, 1281,404, 1304,429, 1304,418.5, 1322,418.5, 1331,425, 1331.5,433, 1314,433.5, 1328,438, 1331,446, 1320,462, 1302,476, 1296,499, 1275,505, 1270,518.5, 1234,518.5)
    + p('#2f272a', 1214,401, 1254,401, 1256,404.5, 1212,404.5)+l('#fff3dc', 1.2, 1211,400, 1257,400)
    + both('#4d413f', 1307,421.5, 1321,421.5, 1327,426, 1327,429.5, 1307,429.5)+both('#93786a', 1307,421.5, 1321,421.5, 1323,423.5, 1307,424.5)
    # roof, pillars, glass
    + both('#fce3bd', 1234,407, 1279,407, 1292,433.5, 1286,433.5, 1276.5,414, 1234,414)+both('#fffaf0', 1234,407, 1279,407, 1280,409.5, 1234,409.5)
    + both('#8a7466', 1283,409, 1301,430, 1294,432.5)
    + p('#3a3f4c', 1196,419, 1206,419, 1199,433, 1190,433)+p('#2a2d36', 1210,419, 1215,419, 1210,430, 1205,432)+p('#2a2d36', 1262,419, 1272,419, 1278,430, 1270,430)
    # bonnet and wings
    + both('#fce3bd', 1234,440.5, 1262,440.5, 1284,436, 1265.5,460.5, 1234,460.5)+both('#fffaf0', 1234,440.5, 1262,440.5, 1284,436, 1279,443, 1234,445)
    + both('#fce3bd', 1287,435.5, 1302,434.5, 1316,439, 1307,448, 1268,460.5)+both('#fffaf0', 1287,435.5, 1302,434.5, 1316,439, 1311,443, 1282,444)
    + both('#6b4138', 1318,440, 1310,474, 1303,474, 1309,448)
    + both(K, 1253,442.5, 1266,442.5, 1262,447, 1253,447)+p('#8a4c3d', 1223,449.5, 1245,449.5, 1243,455, 1225,455)
    # lamps
    + both('#0f1c2e', 1270,462, 1308,449.5, 1303,470, 1275,482)+both('#1577b5', 1274,464, 1304,453, 1300,468, 1281,476)+both('#39b4e6', 1276,464.5, 1302,454.5, 1298.5,467, 1282,474)
    + lines('#ffd9b8', 1.5, 1268,462.5, 1274.5,483.5, 1303,471, 1307,455)
    # nose
    + both('#5d3f38', 1234,462.5, 1265,462.5, 1273,485, 1270,502, 1263,492, 1258,469, 1234,469)+both('#8a5a48', 1265,463, 1273,485, 1271.5,496, 1262,466)
    + both('#4a3231', 1275.5,486, 1302,474, 1294,496, 1276,502)+both('#7a4c3f', 1296,477, 1302,474, 1294,496, 1289,497.5))
for y, w0 in ((475,23), (483,24), (491,24)): CAR += p('#5b413d', CX-w0, y, CX+w0, y, CX+w0-1, y+3, CX-w0+1, y+3)
CAR += p('#6b4840', 1206,500, 1262,500, 1259,505, 1209,505)+both('#46302f', 1234,509, 1258,509, 1256,513, 1234,513)
LAMP = both('#fff', 1277.5,464.5, 1300.5,456, 1297,466.5, 1283,472.5)
clip = f'<defs><clipPath id="ec"><circle cx="{CX}" cy="{CY}" r="167"/></clipPath></defs>'
view = f'<g clip-path="url(#ec)">{g_("sky", bands)}{g_("rocks", ROCKS)}{g_("ground", GROUND)}{g_("front", CAR+g_("frontLamps", LAMP))}</g>'
open('brand/emblem.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{CX-272} {CY-272} 544 544">{clip}{g_("ring", RING+TEXT)}{g_("view", view)}</svg>\n')
