"""Bitmap helpers: masks and flat colour regions of brand/source.png -> compact SVG paths."""
import numpy as np, potrace
from PIL import Image
from scipy import ndimage as N

SRC = np.asarray(Image.open('brand/source.png').convert('RGB')).astype(float)
H, W = SRC.shape[:2]

def poly_mask(pts):
    from PIL import ImageDraw
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
    return np.asarray(im) > 0

def num(v):
    s = f'{v:.1f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s

def fmt(cmd, vals):
    out = cmd
    for i, v in enumerate(vals):
        s = num(v)
        out += s if i == 0 or s[0] == '-' else ' ' + s
    return out

def trace(mask, up=4, blur=.6, turd=6, alpha=.95, tol=.3):
    """Smooth outline of a boolean mask, in source pixels."""
    ys, xs = np.where(mask)
    if not len(ys): return ''
    p = 4; y0, y1, x0, x1 = max(ys.min()-p, 0), min(ys.max()+p+1, H), max(xs.min()-p, 0), min(xs.max()+p+1, W)
    m = np.pad(mask[y0:y1, x0:x1].astype(float), 3)
    big = N.zoom(N.gaussian_filter(m, blur), up, order=1, grid_mode=True, mode='nearest')
    big = N.gaussian_filter(big, up*.35) > .5
    d = ''
    for c in potrace.Bitmap(~big).trace(turdsize=turd*up*up, alphamax=alpha, opttolerance=tol*up):
        q = lambda P: (round(P.x/up+x0-3, 1), round(P.y/up+y0-3, 1))
        cx, cy = q(c.start_point); d += fmt('M', (cx, cy))
        for s in c.segments:
            if s.is_corner: pts = [q(s.c), q(s.end_point)]; k = 'l'
            else: pts = [q(s.c1), q(s.c2), q(s.end_point)]; k = 'c'
            rel = []; bx, by = cx, cy
            for X, Y in pts:
                rel += [X-bx, Y-by]
                if k == 'l': bx, by = X, Y
            d += fmt(k, rel); cx, cy = pts[-1]
        d += 'z'
    return d

def label(region, palette, smooth=1.1, med=3):
    """Index of the closest palette colour for each pixel, halftone dots smoothed away."""
    a = np.stack([N.median_filter(N.gaussian_filter(SRC[..., k], smooth), med) for k in range(3)], -1)
    pal = np.array([[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in palette], float)
    return np.where(region, ((a[..., None, :]-pal)**2).sum(-1).argmin(-1), -1)

def flats(region, palette, base=None, draw=None, **kw):
    """Stacked flat shapes: each colour also lies under the later ones, so no seams show."""
    L = label(region, palette, **{k: kw.pop(k) for k in ('smooth', 'med') if k in kw})
    out = []
    for i, c in enumerate(palette):
        m = L >= i
        if i == 0 and base is not None: m = m | base
        d = (draw or trace)(m, **kw)
        if d: out.append(f'<path fill="{c}" d="{d}"/>')
    return ''.join(out)

def parts(mask, least):
    """Connected pieces of a mask, biggest first: [(slice, mask)]."""
    l, k = N.label(mask, np.ones((3, 3))); n = np.bincount(l.ravel()); n[0] = 0
    return [(N.find_objects((l == i).astype(int))[0], l == i) for i in np.argsort(-n) if n[i] >= least]

def facet(mask, tol=1.1, blur=1.0, least=14):
    """Outline of a mask with straight edges and sharp corners, for rocks."""
    from skimage.measure import find_contours, approximate_polygon
    d = ''
    for c in find_contours(N.gaussian_filter(np.pad(mask.astype(float), 2), blur), .5):
        if abs(np.dot(c[:-1, 0], c[1:, 1])-np.dot(c[1:, 0], c[:-1, 1]))/2 < least: continue
        q = approximate_polygon(c, tol)[:-1, ::-1]-1.5
        if len(q) < 3: continue
        q = np.round(q, 1); d += fmt('M', q[0])+fmt('l', np.round(np.diff(q, axis=0), 1).ravel())+'z'
    return d
