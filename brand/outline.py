"""Adds the common contour to brand/logo.svg. Called by brand/render.js with a transparent 2x picture of the logo without it."""
import sys, re; sys.path.insert(0, 'brand')
from trace import *
import potrace
VB = [2, 106, 962, 760]; WIDTH = 7
a = np.asarray(Image.open(sys.argv[1]))[..., 3] > 100
disk = lambda r: np.hypot(*np.mgrid[-r:r+1, -r:r+1]) <= r
l, k = N.label(N.binary_dilation(a, disk(3))); n = np.bincount(l.ravel()); n[0] = 0
body = a & (n > 4000)[l]   # loose specks of paint get no contour
m = N.distance_transform_edt(~body) <= WIDTH*2
m = N.binary_fill_holes(N.binary_erosion(N.binary_dilation(np.pad(m, 40), disk(9)), disk(9)))[40:-40, 40:-40]
m = N.gaussian_filter(m.astype(float), 3) > .5
q = lambda P: (P.x/2+VB[0], P.y/2+VB[1]); d = ''
for c in potrace.Bitmap(~m).trace(turdsize=400, alphamax=1.1, opttolerance=1.2):
    P = [q(c.start_point)]; d += fmt('M', P[0])
    for s in c.segments: d += fmt('L', [*q(s.c), *q(s.end_point)]) if s.is_corner else fmt('C', [*q(s.c1), *q(s.c2), *q(s.end_point)])
    d += 'z'
s = re.sub(r'<g id="outline">.*?</g>', '', open('brand/logo.svg').read())
open('brand/logo.svg', 'w').write(s.replace('>', f'><g id="outline"><path fill="#fde7c4" d="{d}"/></g>', 1))
