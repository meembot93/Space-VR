# Red Square, Moscow (Gagarin's welcome, js/chapters/era3_gagarin.js buildSquare), built in Blender.
# Pieces (each at its own origin, base on z = 0; Blender x = game x, y = game -z):
#   wall_seg   20 m of the Kremlin wall running along y, facing +x: brick, a stone base, a white string
#              course, swallow-tail battlements
#   spasskaya  the Saviour Tower: brick shaft with its gate, the white stone lace belt and pinnacles, the
#              clock stage (four black-and-gold faces), the octagon belfry, the green tent, the ruby star
#   basil      St Basil's: the central tent church and eight chapels round it, every onion dome its own
#              colours and pattern, galleries and porches below
#   mausoleum  Lenin's Mausoleum: stepped red and black granite, the columned top
#   stand      a block of the stone viewing stands beside it (10 m)
#   senate     the yellow Senate behind the wall with its green dome and flag
#   gum_bay    10 m of GUM's front (faces -x): three floors of arched windows in cream stone
#   gum_tower  one of GUM's entrance towers with its tent roof
#   museum     the State Historical Museum at the north end: dark red brick, twin towers, white tents
#   python3 -I tools/blender/red_square.py     (writes models/sets/red_square.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb, flat

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'red_square.glb')
K.reset()
TAU = math.pi * 2

# ---------------- materials ----------------
def brickmat(name, a, b, mortar, grime=0.25):
    m = M(name); t = m.brick(srgb(a), srgb(b), srgb(mortar), 0.22, 0.6, 0.018)
    col = m.mix(t.outputs['Color'], m.noise(2.2, 6).outputs['Fac'], 0.3, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x3a2420)), m.ramp(m.noise(0.35, 5, 0.7).outputs['Fac'], [(0.45, 0), (0.8, grime)]))
    m.out(col)
brickmat('brick', 0x9a3226, 0x842a20, 0x5a3a30)
brickmat('brick_dk', 0x7a2a22, 0x66221c, 0x3a2420)
brickmat('basil_red', 0xa83a2a, 0x94301f, 0xd8c8b0, 0.15)
flat('white', 0xe8e2d4, 0.14, 4)
flat('stonebase', 0xb8b0a0, 0.2, 2)
flat('green', 0x2e6a4c, 0.22, 3)
flat('gold', 0xd8a830, 0.2, 6)
flat('dark', 0x16181c, 0.1, 4)
flat('glass', 0x2a3640, 0.2, 2)
flat('ruby', 0xc0181c, 0.15, 6)
flat('clock', 0x101014, 0.06, 6)
flat('cream', 0xd8ccae, 0.14, 2.5)
flat('cream_dk', 0xb8aa8a, 0.14, 3)
flat('roofgrey', 0x6a7074, 0.2, 2)
flat('yellow', 0xd8b860, 0.12, 2)
flat('silver', 0xc8ccd0, 0.14, 4)
flat('redflag', 0xc8201c, 0.05, 4)
m = M('granite_red'); m.out(m.mix(m.mix(m.rgb(srgb(0x7a2a26)), m.noise(40, 4, 0.7).outputs['Fac'], 0.35, 'OVERLAY'), m.noise(1.2, 5).outputs['Fac'], 0.2, 'OVERLAY'))
m = M('granite_blk'); m.out(m.mix(m.mix(m.rgb(srgb(0x1e1c20)), m.noise(40, 4, 0.7).outputs['Fac'], 0.4, 'OVERLAY'), m.noise(1.2, 5).outputs['Fac'], 0.2, 'OVERLAY'))
m = M('granite_gry'); m.out(m.mix(m.mix(m.rgb(srgb(0x8a8684)), m.noise(40, 4, 0.7).outputs['Fac'], 0.35, 'OVERLAY'), m.noise(1.2, 5).outputs['Fac'], 0.2, 'OVERLAY'))
def stripes(name, a, b, scale, axis='X', distortion=0.0, kind='BANDS'):
    m = M(name); w = m.wave(scale, axis, distortion, 2, kind=kind)
    m.out(m.mix(m.mix(m.rgb(srgb(a)), m.rgb(srgb(b)), m.ramp(w.outputs['Fac'], [(0.42, 0), (0.58, 1)])), m.noise(5, 5).outputs['Fac'], 0.15, 'OVERLAY'))
stripes('d_gold', 0xd8a830, 0xb88a20, 3.0, 'Z')
stripes('d_greenyellow', 0x2a8a4a, 0xe8c838, 1.1, 'X', 3.0)
stripes('d_bluewhite', 0x2a5aa8, 0xf0ece0, 1.3, 'Y')
stripes('d_redwhite', 0xb82a22, 0xf0ece0, 1.1, 'X', 2.0)
stripes('d_redgreen', 0xb83a22, 0x2a7a44, 1.6, 'Y', 1.0)
stripes('d_orangegreen', 0xd87a22, 0x2a6a3a, 2.4, 'Z', 4.0)
stripes('d_blueyellow', 0x2a4a9a, 0xe8c040, 1.2, 'X', 4.0)
stripes('d_greenred', 0x3a8a4a, 0xa82a22, 2.0, 'X')
stripes('d_whitegreen', 0xe8e4d4, 0x2a7a5a, 1.5, 'Y', 3.0)
stripes('tent', 0x2e6a4c, 0xa83a2a, 0.9, 'Z', 1.0)


# ---------------- shapes ----------------
def onion(p, c, r, mat, segs=14, cross=True):
    """An onion dome whose widest ring is r, sitting on c; a gold ball and cross on top."""
    prof = []
    N = 11
    for i in range(N + 1):
        t = i / N
        rr = r * (0.72 + 0.28 * math.sin(math.pi * min(1, t / 0.42) * 0.5)) if t < 0.42 else r * max(0.0, math.cos((t - 0.42) / 0.58 * math.pi / 2)) ** 0.75 * (1 - 0.12 * (t - 0.42) / 0.58)
        z = r * 2.1 * t
        prof.append((max(rr, 0.0), z))
    prof[-1] = (0.0, r * 2.1 + r * 0.25)
    p.lathe(c, prof, mat, segs)
    top = (c[0], c[1], c[2] + r * 2.35)
    if cross:
        p.lathe((top[0], top[1], top[2] - 0.15 * r), [(0, 0), (0.16 * r, 0.1 * r), (0.16 * r, 0.25 * r), (0, 0.36 * r)], 'gold', 6)
        p.box((top[0], top[1], top[2] + 0.1 * r), (0.07 * r, 0.07 * r, 0.8 * r), 'gold')
        p.box((top[0], top[1], top[2] + 0.55 * r), (0.4 * r, 0.06 * r, 0.07 * r), 'gold')
    return top


def tent(p, c, r, h, mat, segs=8, r2=0.05, rot=0.0):
    p.cyl(c, r, h, mat, segs=segs, r2=r2, rot=rot)


def gables(p, c, r, n, w, h, mat, rot0=0.0):
    """A ring of little pointed gables (kokoshniki) round a drum of radius r at c."""
    for i in range(n):
        a = rot0 + TAU * i / n; ca, sa = math.cos(a), math.sin(a)
        tx, ty = -sa, ca
        b0 = (c[0] + ca * r - tx * w / 2, c[1] + sa * r - ty * w / 2, c[2]); b1 = (c[0] + ca * r + tx * w / 2, c[1] + sa * r + ty * w / 2, c[2])
        tp = (c[0] + ca * (r - 0.15 * w), c[1] + sa * (r - 0.15 * w), c[2] + h)
        p.poly([b0, b1, tp], mat)


def window(p, x, y, z, w, h, face, frame='white', glass='glass', arch=True, depth=0.12):
    """A window on a wall: face = 'x+', 'x-', 'y+', 'y-' is the way the wall looks. (x, y) on the wall, z = sill."""
    dx, dy = {'x+': (1, 0), 'x-': (-1, 0), 'y+': (0, 1), 'y-': (0, -1)}[face]
    sw, sd = (depth, w) if dx else (w, depth)
    fw, fd = (depth * 0.8, w + 0.3) if dx else (w + 0.3, depth * 0.8)
    p.box((x + dx * depth * 0.4, y + dy * depth * 0.4, z - 0.15), (fw, fd, h + 0.3), frame)
    p.box((x + dx * depth * 0.55, y + dy * depth * 0.55, z), (sw, sd, h), glass)
    if arch:
        p.cyl((x, y, z + h), w / 2 + 0.15, depth * 0.8, frame, segs=10, axis=(dx, dy, 0))
        p.cyl((x + dx * depth * 0.05, y + dy * depth * 0.05, z + h), w / 2, depth, glass, segs=10, axis=(dx, dy, 0))


# ---------------- the Kremlin wall ----------------
def wall_seg(L=20.0, H=13.0, T=4.0):
    p = Piece('wall_seg', 'w')
    p.box((0, 0, 0), (T + 0.6, L, 1.6), 'stonebase', batter=0.25)
    p.box((0, 0, 1.6), (T, L, H - 1.6), 'brick', batter=0.12)
    p.box((0, 0, H), (T + 0.2, L, 0.35), 'white')
    p.box((0, 0, H + 0.35), (T - 0.1, L, 0.5), 'brick')
    n = 8; step = L / n
    for i in range(n):
        y = -L / 2 + step * (i + 0.5)
        for sx in (-1, 1):   # merlons along both edges of the wall walk
            x = sx * (T / 2 - 0.35)
            p.box((x, y, H + 0.85), (0.6, step * 0.56, 1.5), 'brick')
            for sy in (-1, 1):   # the swallow tail: two horns
                yy = y + sy * step * 0.19
                b = [(x - 0.3, yy - step * 0.09, H + 2.35), (x + 0.3, yy - step * 0.09, H + 2.35), (x + 0.3, yy + step * 0.09, H + 2.35), (x - 0.3, yy + step * 0.09, H + 2.35)]
                tip_y = yy + sy * step * 0.09
                t0, t1 = (x - 0.3, tip_y, H + 2.95), (x + 0.3, tip_y, H + 2.95)
                if sy > 0: p.poly([b[0], b[1], t1, t0], 'brick'); p.poly([b[1], b[2], t1], 'brick'); p.poly([b[3], b[0], t0], 'brick'); p.poly([b[2], b[3], t0, t1], 'white')
                else: p.poly([b[2], b[3], t0, t1], 'brick'); p.poly([b[3], b[0], t0], 'brick'); p.poly([b[1], b[2], t1], 'brick'); p.poly([b[0], b[1], t1, t0], 'white')
    # shallow blind arches along the face
    for i in range(4):
        y = -L / 2 + L / 4 * (i + 0.5)
        p.box((T / 2 - 0.02, y, 2.2), (0.16, L / 4 - 1.0, H - 4.2), 'brick_dk')
        p.cyl((T / 2 - 0.1, y, H - 2.0), L / 8 - 0.5, 0.16, 'brick_dk', segs=12, axis='X')
    return p


# ---------------- the Spasskaya tower ----------------
def spasskaya():
    p = Piece('spasskaya', 's')
    W = 13.0
    p.box((0, 0, 0), (W + 1.0, W + 1.0, 2.2), 'stonebase', batter=0.3)
    p.box((0, 0, 2.2), (W, W, 25.8), 'brick', batter=0.25)
    # the gate, facing the square (+x): a deep dark arch in a white frame, an icon above
    p.box((W / 2 - 0.1, 0, 0), (0.5, 6.0, 8.2), 'white'); p.cyl((W / 2 - 0.35, 0, 8.2), 3.0, 0.5, 'white', segs=14, axis='X')
    p.box((W / 2 + 0.02, 0, 0), (0.5, 4.4, 8.0), 'dark'); p.cyl((W / 2 - 0.22, 0, 8.0), 2.2, 0.5, 'dark', segs=14, axis='X')
    p.box((W / 2 + 0.05, 0, 12.0), (0.3, 2.4, 3.2), 'white'); p.box((W / 2 + 0.12, 0, 12.3), (0.3, 1.8, 2.6), 'gold')
    for f, (dx, dy) in (('x+', (1, 0)), ('x-', (-1, 0)), ('y+', (0, 1)), ('y-', (0, -1))):
        for u in (-3.6, 3.6):
            for z in (10.5, 17.5):
                window(p, dx * (W / 2 - 0.25) + (0 if dx else u), dy * (W / 2 - 0.25) + (u if dx else 0), z, 1.1, 2.6, f, depth=0.2)
    # white string courses, and the parapet with its white stone lace: arches, pinnacles, corner spires
    for z in (9.2, 22.0): p.box((0, 0, z), (W - 0.1, W - 0.1, 0.4), 'white')
    p.box((0, 0, 28.0), (W + 0.8, W + 0.8, 0.6), 'white')
    p.box((0, 0, 28.6), (W + 0.4, W + 0.4, 2.2), 'brick', top='roofgrey')
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        for i in range(7):
            u = (i - 3) * (W / 7)
            x, y = dx * (W / 2 + 0.25) + (0 if dx else u), dy * (W / 2 + 0.25) + (u if dx else 0)
            p.box((x, y, 28.8), (0.22 if dx else 1.2, 1.2 if dx else 0.22, 1.5), 'white')
            p.cyl((x, y, 30.8), 0.28, 2.2, 'white', segs=4, r2=0.02, rot=math.pi / 4)
            p.box((x, y, 30.3), (0.4, 0.4, 0.5), 'white')
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (W / 2 + 0.1), sy * (W / 2 + 0.1)
            p.box((x, y, 28.6), (1.5, 1.5, 3.4), 'white'); p.cyl((x, y, 32.0), 1.0, 5.5, 'white', segs=4, r2=0.03, rot=math.pi / 4)
            p.lathe((x, y, 37.4), [(0, 0), (0.22, 0.2), (0, 0.45)], 'gold', 6)
    # the clock stage
    C = 9.4
    p.box((0, 0, 30.8), (C, C, 11.5), 'brick', batter=0.1)
    p.box((0, 0, 42.3), (C + 0.6, C + 0.6, 0.5), 'white')
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        c0 = (dx * (C / 2 - 0.15), dy * (C / 2 - 0.15), 36.8)
        p.cyl(c0, 3.45, 0.3, 'gold', segs=28, axis=(dx, dy, 0))
        p.cyl((c0[0] + dx * 0.06, c0[1] + dy * 0.06, c0[2]), 3.15, 0.3, 'clock', segs=28, axis=(dx, dy, 0))
        for h in range(12):   # gold hour marks, then the hands
            a = TAU * h / 12; rr = 2.72
            ox, oz = math.sin(a) * rr, math.cos(a) * rr
            p.box((c0[0] + dx * 0.38 + (0 if dx else ox), c0[1] + dy * 0.38 + (ox if dx else 0), c0[2] + oz - 0.22), (0.08 if dx else 0.2, 0.2 if dx else 0.08, 0.44), 'gold')
        for (a, ln, wd) in ((0.9, 2.6, 0.16), (5.3, 1.8, 0.22)):
            for k in range(6):
                rr = ln * (k + 0.5) / 6
                p.box((c0[0] + dx * 0.4 + (0 if dx else math.sin(a) * rr), c0[1] + dy * 0.4 + (math.sin(a) * rr if dx else 0), c0[2] + math.cos(a) * rr - ln / 12), (0.07 if dx else wd, wd if dx else 0.07, ln / 6 + 0.05), 'gold')
        p.lathe((c0[0] + dx * 0.4, c0[1] + dy * 0.4, c0[2] - 0.2), [(0, 0), (0.28, 0.2), (0, 0.4)], 'gold', 8)
    # corner turrets on the clock stage, then the octagon belfry with open arches, then the green tent
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.cyl((sx * (C / 2 + 0.1), sy * (C / 2 + 0.1), 42.8), 0.5, 3.6, 'white', segs=4, r2=0.02, rot=math.pi / 4)
    R = 3.9
    p.cyl((0, 0, 42.8), R, 8.2, 'brick', segs=8, rot=math.pi / 8)
    for i in range(8):
        a = TAU * i / 8; dx, dy = math.cos(a), math.sin(a)
        c0 = (dx * (R * 0.924 - 0.05), dy * (R * 0.924 - 0.05), 44.2)
        tx, ty = -dy, dx
        p.box((c0[0], c0[1], 44.2), (0.3, 1.5, 3.6), 'dark', rot=a); p.cyl((c0[0] - dx * 0.15, c0[1] - dy * 0.15, 47.8), 0.75, 0.3, 'dark', segs=10, axis=(dx, dy, 0))
        p.box((dx * (R * 0.924 + 0.02) + tx * 1.25, dy * (R * 0.924 + 0.02) + ty * 1.25, 43.0), (0.28, 0.34, 7.8), 'white', rot=a)
    p.cyl((0, 0, 51.0), R + 0.35, 0.5, 'white', segs=8, rot=math.pi / 8)
    gables(p, (0, 0, 51.5), R + 0.2, 8, 2.6, 2.2, 'white', rot0=0)
    tent(p, (0, 0, 51.5), R, 14.5, 'green', segs=8, r2=0.3, rot=math.pi / 8)
    for i in range(8):   # gold ribs up the tent, little dormers
        a = TAU * i / 8 + math.pi / 8
        for k in range(8):
            t = (k + 0.5) / 8; rr = R * (1 - t) + 0.3 * t + 0.04
            p.box((math.cos(a) * rr, math.sin(a) * rr, 51.5 + 14.5 * k / 8), (0.14, 0.14, 14.5 / 8 + 0.05), 'gold', rot=a)
    p.lathe((0, 0, 66.0), [(0.3, 0), (0.55, 0.3), (0.55, 0.7), (0.12, 1.1), (0.12, 2.2)], 'gold', 8)
    # the ruby star
    pts = []
    for i in range(10):
        a = TAU * i / 10 + math.pi / 2; rr = 1.75 if i % 2 == 0 else 0.72
        pts.append((math.cos(a) * rr, math.sin(a) * rr))
    for sx in (-1, 1):
        for i in range(10):
            j = (i + 1) % 10
            tri = [(sx * 0.05, pts[i][0], 69.9 + pts[i][1]), (sx * 0.05, pts[j][0], 69.9 + pts[j][1]), (sx * 0.34, 0, 69.9)]
            p.poly(tri if sx > 0 else tri[::-1], 'ruby')
    return p


# ---------------- St Basil's ----------------
def basil():
    p = Piece('basil', 'b')
    # the podium and gallery: a broad brick base with white arcades, porches with tent roofs on the corners
    p.box((0, 0, 0), (40, 36, 1.4), 'stonebase', batter=0.3)
    p.box((0, 0, 1.4), (37, 33, 6.6), 'basil_red', batter=0.15)
    p.box((0, 0, 8.0), (37.6, 33.6, 0.5), 'white')
    for i in range(11):
        u = (i - 5) * 3.2
        for (x, y, f) in ((u, -16.4, 'y-'), (u, 16.4, 'y+')): window(p, x, y, 2.6, 1.6, 3.2, f, depth=0.25)
    for i in range(9):
        u = (i - 4) * 3.4
        for (x, y, f) in ((18.4, u, 'x+'), (-18.4, u, 'x-')): window(p, x, y, 2.6, 1.6, 3.2, f, depth=0.25)
    p.box((0, 0, 8.5), (33, 29, 2.6), 'basil_red', top='roofgrey')
    gables(p, (0, 0, 11.1), 15.5, 16, 4.2, 2.6, 'white')
    for (x, y) in ((-17, -17.5), (17, -17.5)):   # the two porches at the front with striped tents
        p.box((x, y, 0), (6, 6, 9.0), 'basil_red', batter=0.1); p.box((x, y, 9.0), (6.5, 6.5, 0.4), 'white')
        window(p, x, y - 2.95, 2.0, 2.4, 4.6, 'y-', glass='dark', depth=0.3)
        tent(p, (x, y, 9.4), 4.2, 8.5, 'tent', segs=4, r2=0.2, rot=math.pi / 4); onion(p, (x, y, 17.7), 0.7, 'd_gold', 8)
    # chapel towers: (x, y, drum radius, tower height, dome radius, dome material, sides)
    CH = [(0, -12.5, 3.3, 26, 3.9, 'd_greenyellow', 8), (0, 12.5, 3.3, 26, 3.9, 'd_redwhite', 8), (-12.5, 0, 3.3, 25, 3.9, 'd_bluewhite', 8), (12.5, 0, 3.3, 25, 3.9, 'd_redgreen', 8),
          (-9, -9, 2.2, 18.5, 2.7, 'd_orangegreen', 8), (9, -9, 2.2, 18.5, 2.7, 'd_blueyellow', 8), (-9, 9, 2.2, 18, 2.7, 'd_greenred', 8), (9, 9, 2.2, 18, 2.7, 'd_whitegreen', 8)]
    for (x, y, r, h, dr, dm, n) in CH:
        p.cyl((x, y, 8.5), r * 1.45, h * 0.42 - 8.5 + 6, 'basil_red', segs=n, rot=math.pi / n)
        z1 = h * 0.42 + 6 - 0.0
        p.cyl((x, y, z1), r * 1.55, 0.45, 'white', segs=n, rot=math.pi / n)
        gables(p, (x, y, z1 + 0.45), r * 1.45, n, r * 1.05, r * 0.9, 'white', rot0=0)
        gables(p, (x, y, z1 + 0.45 + r * 0.5), r * 1.2, n, r * 0.9, r * 0.8, 'basil_red', rot0=math.pi / n)
        p.cyl((x, y, z1), r, h - z1, 'basil_red', segs=n, rot=math.pi / n)
        for i in range(n):   # tall narrow windows up the drum, white pilasters at the corners
            a = TAU * i / n; dx, dy = math.cos(a), math.sin(a)
            p.box((x + dx * r * 0.93, y + dy * r * 0.93, z1 + (h - z1) * 0.45), (0.22, r * 0.3, (h - z1) * 0.4), 'dark', rot=a)
            a2 = a + math.pi / n
            p.box((x + math.cos(a2) * r * 1.0, y + math.sin(a2) * r * 1.0, z1), (0.3, 0.3, h - z1), 'white', rot=a2)
        p.cyl((x, y, h), r * 1.15, 0.5, 'white', segs=n, rot=math.pi / n)
        gables(p, (x, y, h + 0.5), r * 1.05, n, r * 0.8, r * 0.55, 'white')
        p.cyl((x, y, h + 0.5), r * 0.8, r * 0.5, 'white', segs=12)
        onion(p, (x, y, h + 0.5 + r * 0.45), dr, dm, 14)
    # the central church: an octagon rising through three tiers of gables to the great tent and its little gold dome
    p.cyl((0, 0, 8.5), 6.6, 15.5, 'basil_red', segs=8, rot=math.pi / 8)
    for i in range(8):
        a = TAU * i / 8; dx, dy = math.cos(a), math.sin(a)
        p.box((dx * 6.15, dy * 6.15, 13.0), (0.25, 1.3, 6.0), 'dark', rot=a); p.box((dx * 6.12, dy * 6.12, 12.6), (0.2, 1.9, 0.4), 'white', rot=a)
        a2 = a + math.pi / 8
        p.box((math.cos(a2) * 6.6, math.sin(a2) * 6.6, 8.5), (0.4, 0.4, 15.5), 'white', rot=a2)
    p.cyl((0, 0, 24.0), 7.0, 0.6, 'white', segs=8, rot=math.pi / 8)
    gables(p, (0, 0, 24.6), 6.5, 8, 4.6, 3.2, 'white'); gables(p, (0, 0, 26.0), 5.6, 8, 4.0, 3.0, 'basil_red', rot0=math.pi / 8); gables(p, (0, 0, 27.4), 4.8, 8, 3.4, 2.8, 'white')
    p.cyl((0, 0, 24.6), 5.0, 6.4, 'basil_red', segs=8, rot=math.pi / 8)
    p.cyl((0, 0, 31.0), 5.3, 0.5, 'white', segs=8, rot=math.pi / 8)
    tent(p, (0, 0, 31.5), 4.9, 15.5, 'tent', segs=8, r2=1.0, rot=math.pi / 8)
    for i in range(8):
        a = TAU * i / 8 + math.pi / 8
        for k in range(8):
            t = (k + 0.5) / 8; rr = 4.9 * (1 - t) + 1.0 * t + 0.05
            p.box((math.cos(a) * rr, math.sin(a) * rr, 31.5 + 15.5 * k / 8), (0.2, 0.2, 15.5 / 8 + 0.05), 'gold', rot=a)
    p.cyl((0, 0, 47.0), 1.25, 1.8, 'white', segs=8, rot=math.pi / 8); p.cyl((0, 0, 48.8), 1.4, 0.3, 'gold', segs=8, rot=math.pi / 8)
    onion(p, (0, 0, 49.0), 1.7, 'd_gold', 12)
    # the bell tower beside it (east), with its own tent
    bx, by = 23.5, 8
    p.box((bx, by, 0), (7, 7, 15), 'basil_red', batter=0.2); p.box((bx, by, 15), (7.4, 7.4, 0.5), 'white')
    p.cyl((bx, by, 15.5), 3.3, 7.5, 'basil_red', segs=8, rot=math.pi / 8)
    for i in range(8):
        a = TAU * i / 8; p.box((bx + math.cos(a) * 3.0, by + math.sin(a) * 3.0, 17.0), (0.25, 1.3, 3.8), 'dark', rot=a)
    p.cyl((bx, by, 23.0), 3.6, 0.4, 'white', segs=8, rot=math.pi / 8); gables(p, (bx, by, 23.4), 3.3, 8, 2.4, 1.8, 'white')
    tent(p, (bx, by, 23.4), 3.2, 10.5, 'green', segs=8, r2=0.3, rot=math.pi / 8); onion(p, (bx, by, 33.8), 0.8, 'd_gold', 8)
    return p


# ---------------- Lenin's Mausoleum, the stands, the Senate ----------------
def mausoleum():
    p = Piece('mausoleum', 'm')
    # (faces +x, toward the square) steps of dark red granite banded with black labradorite
    tiers = [(24, 24, 3.2, 'granite_red'), (22.8, 22.8, 0.7, 'granite_blk'), (20.5, 20.5, 2.0, 'granite_red'), (19.4, 19.4, 0.6, 'granite_blk'), (16.5, 16.5, 1.8, 'granite_red'), (14.5, 14.5, 1.5, 'granite_red'), (13.6, 13.6, 0.5, 'granite_blk')]
    z = 0
    for (w, d, h, mat) in tiers:
        p.box((0, 0, z), (w, d, h), mat); z += h
    # the top: a portico of square pillars under a stepped slab
    for i in range(6):
        for (x, y) in ((6.2, (i - 2.5) * 2.3), (-6.2, (i - 2.5) * 2.3), ((i - 2.5) * 2.3, 6.2), ((i - 2.5) * 2.3, -6.2)): p.box((x, y, z), (0.8, 0.8, 2.6), 'granite_red')
    p.box((0, 0, z), (10.5, 10.5, 2.6), 'granite_blk')
    p.box((0, 0, z + 2.6), (14, 14, 0.7), 'granite_red'); p.box((0, 0, z + 3.3), (12, 12, 0.6), 'granite_red'); p.box((0, 0, z + 3.9), (9.5, 9.5, 0.5), 'granite_red')
    # the doorway and the black band where the name is (the game paints ЛЕНИН on it), the rostrum
    p.box((12.02, 0, 0), (0.2, 3.2, 2.8), 'granite_blk'); p.box((12.08, 0, 0), (0.2, 2.2, 2.5), 'dark')
    p.box((11.44, 0, 3.25), (0.2, 9.0, 0.6), 'granite_blk')
    p.box((10.6, 0, 5.9), (1.6, 12.0, 1.1), 'granite_red')
    for sy in (-1, 1): p.box((6, sy * 13.5, 0), (10, 3, 2.2), 'granite_red'); p.box((3, sy * 13.5, 2.2), (4, 3, 1.4), 'granite_red')
    return p


def stand():
    p = Piece('stand', 'm')
    for i in range(6): p.box((2.5 - i * 1.0, 0, 0), (1.0, 10, 0.5 + i * 0.5), 'granite_gry')
    p.box((-3.3, 0, 0), (0.5, 10, 4.2), 'granite_gry')
    return p


def senate():
    p = Piece('senate', 'm')
    p.box((0, 0, 0), (40, 70, 24), 'yellow')
    p.box((0, 0, 24), (41, 71, 1.0), 'white'); p.box((0, 0, 25), (38, 68, 1.5), 'roofgrey', batter=3.0)
    for i in range(12):
        y = (i - 5.5) * 5.4
        for z in (15.0, 19.5): window(p, 20.0, y, z, 1.6, 2.6, 'x+', arch=(z > 16), depth=0.2)
        p.box((20.1, y + 2.7, 13), (0.4, 0.7, 11), 'white')
    p.cyl((6, 0, 25), 13, 4.0, 'yellow', segs=20)
    for i in range(20):
        a = TAU * i / 20; p.box((6 + math.cos(a) * 13, math.sin(a) * 13, 25), (0.5, 0.9, 4.0), 'white', rot=a)
    p.cyl((6, 0, 29), 13.5, 0.6, 'white', segs=20)
    p.dome((6, 0, 29.6), 12.8, 9.5, 'green', segs=20, rings=6)
    p.cyl((6, 0, 39.0), 0.12, 9.0, 'silver', segs=6)
    p.box((6, 1.9, 45.4), (0.06, 3.6, 2.3), 'redflag')
    return p


# ---------------- GUM ----------------
def gum_bay(L=10.0, H=21.0, D=8.0):
    p = Piece('gum_bay', 'g')   # faces -x; origin at the middle of its front foot
    x0 = D / 2
    p.box((x0, 0, 0), (D, L, H), 'cream')
    p.box((x0 - 0.1, 0, 0), (D + 0.4, L, 1.4), 'cream_dk')
    for z in (7.2, 13.6): p.box((x0 - 0.1, 0, z), (D + 0.5, L, 0.45), 'white')
    p.box((x0 - 0.2, 0, H - 1.6), (D + 0.9, L, 0.5), 'white'); p.box((x0 - 0.1, 0, H - 1.1), (D + 0.6, L, 1.1), 'cream_dk')
    p.box((x0 - 0.3, 0, H), (D + 1.1, L, 0.4), 'white')
    for i in range(3):
        y = (i - 1) * (L / 3)
        window(p, 0.0, y, 1.9, 2.0, 3.6, 'x-', glass='dark', depth=0.3)                      # the shop arcade
        window(p, 0.0, y, 8.4, 1.7, 3.4, 'x-', depth=0.25)
        window(p, 0.0, y, 14.8, 1.5, 2.6, 'x-', depth=0.25)
        p.box((-0.12, y, 18.0), (0.2, 1.6, 0.9), 'cream_dk')
    for y in (-L / 2 + 0.01, -L / 6, L / 6):   # pilasters between the bays
        p.box((-0.2, y, 1.4), (0.4, 0.7, H - 3.0), 'cream_dk')
    # the roof: a low grey pitch and a run of the long glass vault behind
    p.box((x0, 0, H + 0.4), (D - 0.6, L, 1.4), 'roofgrey', batter=1.6)
    p.cyl((x0 + 5.5, -L / 2, H - 2.0), 5.0, L, 'glass', segs=12, axis='Y')
    return p


def gum_tower():
    p = Piece('gum_tower', 'g')
    p.box((4.5, 0, 0), (10, 9, 27), 'cream'); p.box((4.4, 0, 0), (10.4, 9.4, 1.4), 'cream_dk')
    for z in (7.2, 13.6, 20.6): p.box((4.4, 0, z), (10.5, 9.5, 0.45), 'white')
    window(p, -0.5, 0, 0.0, 3.4, 5.6, 'x-', glass='dark', depth=0.4)
    for y in (-2.4, 2.4):
        window(p, -0.5, y, 8.6, 1.4, 3.4, 'x-', depth=0.25); window(p, -0.5, y, 15.0, 1.4, 3.2, 'x-', depth=0.25)
    window(p, -0.5, 0, 21.8, 2.4, 3.0, 'x-', depth=0.25)
    p.box((4.3, 0, 27), (10.8, 9.8, 0.6), 'white')
    for sy in (-1, 1):
        for sx in (-0.2, 9.2): p.cyl((sx, sy * 4.3, 27.6), 0.7, 4.2, 'cream_dk', segs=4, r2=0.03, rot=math.pi / 4)
    tent(p, (4.5, 0, 27.6), 6.2, 11, 'roofgrey', segs=4, r2=0.5, rot=math.pi / 4)
    p.cyl((4.5, 0, 38.6), 0.1, 4.0, 'silver', segs=5)
    return p


# ---------------- the State Historical Museum ----------------
def museum():
    p = Piece('museum', 'h')   # faces +y (toward the square); 58 m wide
    p.box((0, -14, 0), (58, 28, 20), 'brick_dk', batter=0.15); p.box((0, -14, 0), (58.6, 28.6, 1.6), 'stonebase')
    for z in (7.0, 13.5): p.box((0, -14, z), (58.5, 28.5, 0.4), 'white')
    p.box((0, -14, 20), (59, 29, 0.6), 'white'); p.box((0, -14, 20.6), (55, 25, 4.0), 'roofgrey', batter=5.0)
    for i in range(15):
        x = (i - 7) * 3.7
        if abs(x) < 3: continue
        window(p, x, 0.0, 2.6, 1.3, 3.0, 'y+', depth=0.2); window(p, x, 0.0, 8.4, 1.3, 3.4, 'y+', depth=0.2); window(p, x, 0.0, 14.6, 1.2, 2.8, 'y+', depth=0.2)
    # the porch, the two great front towers with white-capped tents, four lesser turrets
    p.box((0, 2.5, 0), (10, 6, 9), 'brick_dk'); window(p, 0, 5.5, 0, 4.0, 5.0, 'y+', glass='dark', depth=0.4); tent(p, (0, 2.5, 9), 6.4, 6.5, 'silver', segs=4, r2=0.3, rot=math.pi / 4)
    for sx in (-1, 1):
        x = sx * 10.5
        p.box((x, 1.0, 0), (8, 8, 30), 'brick_dk', batter=0.2)
        for z in (9.0, 16.0, 23.0): p.box((x, 1.0, z), (8.1, 8.1, 0.4), 'white'); window(p, x, 5.0, z + 1.2, 1.2, 3.2, 'y+', depth=0.2)
        p.box((x, 1.0, 30), (8.8, 8.8, 0.6), 'white')
        for a in range(4):
            cx, cy = x + (1 if a % 2 else -1) * 3.9, 1.0 + (1 if a > 1 else -1) * 3.9
            p.cyl((cx, cy, 30.6), 0.8, 2.4, 'brick_dk', segs=6); p.cyl((cx, cy, 33.0), 0.9, 3.4, 'silver', segs=6, r2=0.03)
        p.cyl((x, 1.0, 30.6), 3.4, 3.0, 'brick_dk', segs=8, rot=math.pi / 8)
        tent(p, (x, 1.0, 33.6), 3.6, 14.5, 'silver', segs=8, r2=0.25, rot=math.pi / 8)
        p.lathe((x, 1.0, 48.0), [(0.25, 0), (0.5, 0.3), (0.1, 0.9), (0.1, 2.4)], 'gold', 6)
    for (x, y, h) in ((-27, -1.5, 24), (27, -1.5, 24), (-27, -26.5, 22), (27, -26.5, 22)):
        p.cyl((x, y, 0), 2.6, h, 'brick_dk', segs=8, rot=math.pi / 8); p.cyl((x, y, h), 2.9, 0.4, 'white', segs=8, rot=math.pi / 8)
        tent(p, (x, y, h + 0.4), 2.8, 9.0, 'silver', segs=8, r2=0.15, rot=math.pi / 8)
    return p


pieces = [wall_seg(), spasskaya(), basil(), mausoleum(), stand(), senate(), gum_bay(), gum_tower(), museum()]
K.bake_export(pieces, OUT, {'w': 1024, 's': 1024, 'b': 2048, 'm': 1024, 'g': 1024, 'h': 1024}, samples=16, ao_strength=0.65, saturation=1.1, gain=1.0)
