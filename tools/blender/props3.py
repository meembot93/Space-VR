# Era 3 props modelled and baked in Blender (Blender x = game x, y = game -z, z up):
#   memorial34  the Apollo 1 memorial at Launch Complex 34: a stepped granite base, a polished dark granite
#               stone with a bronze frame for the plaque (the plaque's words are the game's own quad, set in
#               the frame), a bronze medallion and three stars above it, low wing walls, three bronze
#               lanterns on plinths in front (one each for Grissom, White and Chaffee), a wreath on its
#               stand, flowers laid at the foot. Its face looks along -y (game +z); origin: ground, the
#               stone's face on y = 0
#   hhmu        Ed White's Hand-Held Manoeuvring Unit ("gas gun"): the handle with its trigger, the body,
#               two oxygen bottles on top, the two arms out to the sides with their tractor nozzles (they
#               blow BACK, past you, and tow you forward), the pusher nozzle in front, the camera on top.
#               It points along +y (game -z); origin: where the hand holds the grip
#   moonkey     Guenter Wendt's "key to the Moon" for Neil Armstrong (foil-wrapped, a crescent Moon for its bow); stands
#               along z, origin where a hand holds the shaft
#   taxi_ticket Neil's "space taxi" ticket for Wendt: a printed card with a stub (the words are the game's own quad)
#   python3 -I tools/blender/props3.py     (writes models/sets/props3.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb, flat
import bmesh

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'props3.glb')
K.reset()


def stone(name, c, speck=0.25, vein=0.0):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(2.2, 6).outputs['Fac'], 0.18, 'OVERLAY')
    col = m.mix(col, m.noise(160, 2, 0.8).outputs['Fac'], speck, 'OVERLAY')
    if vein: col = m.mix(col, m.rgb(srgb(0xb8b4ac)), m.ramp(m.noise(3.5, 6, 0.8).outputs['Fac'], [(0.62, 0), (0.66, vein), (0.7, 0)]))
    m.out(col)


def metal(name, c, var=0.2):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(9, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(60, 3, 0.7).outputs['Fac'], 0.1, 'OVERLAY')
    m.out(col)


stone('granite', 0x3a3a3e, 0.3, 0.25); stone('granite_lt', 0x8a8884, 0.35); stone('granite_md', 0x5e5c5a, 0.3); stone('paving', 0x9a968c, 0.3)
metal('bronze', 0x9a7a3c, 0.3); metal('bronze_dk', 0x5a4424, 0.25); metal('alu', 0xb4b8ba, 0.12); metal('alu_dk', 0x6e7276, 0.15); metal('steel', 0xd4d6d6, 0.1)
flat('glassy', 0xf0e2b8, 0.1, 5); flat('leaf', 0x2e5a2c, 0.3, 14); flat('leaf2', 0x3f6e34, 0.3, 14); flat('rose', 0xb42030, 0.2, 10); flat('lily', 0xeeeae0, 0.12, 10)
metal('foil', 0xc9ccd0, 0.35); metal('foil_dk', 0x8e9296, 0.3); metal('gold', 0xd9ad3c, 0.3); metal('gold_dk', 0x9c7420, 0.25); flat('ribbon_r', 0xb82432, 0.1, 8); flat('card', 0xf1e7c6, 0.08, 9); flat('navy', 0x1c2c5c, 0.08, 6)
flat('ribbon', 0xe8e4d8, 0.08, 6); flat('black', 0x151617, 0.1, 4); flat('brass', 0xb89a50, 0.15, 5); flat('white', 0xe6e4dc, 0.08, 5); flat('redp', 0xb02a20, 0.1, 4)


def memorial34():
    p = Piece('memorial34', 'm')
    # paving and the stepped base
    p.box((0, 0.2, 0), (6.4, 3.0, 0.05), 'paving'); p.box((0, 0.35, 0.05), (4.4, 1.6, 0.14), 'granite_lt', batter=0.03); p.box((0, 0.42, 0.19), (3.6, 1.1, 0.12), 'granite_md', batter=0.03)
    # the stone: a tall polished slab with a bevelled crown, on a plinth
    p.box((0, 0.3, 0.31), (3.0, 0.62, 0.16), 'granite', batter=0.02)
    p.box((0, 0.24, 0.47), (2.72, 0.48, 1.86), 'granite'); p.box((0, 0.24, 2.33), (2.72, 0.48, 0.16), 'granite', batter=0.1)
    # the bronze frame the plaque sits in (plaque: 2.2 x 0.91, its middle 0.84 + 0.31 up) and its rosettes
    cy, w, h = 1.2, 2.2, 0.91
    for (cx, cz, sw, sh) in ((0, cy + h / 2 + 0.03, w + 0.12, 0.06), (0, cy - h / 2 - 0.03, w + 0.12, 0.06), (-w / 2 - 0.03, cy, 0.06, h), (w / 2 + 0.03, cy, 0.06, h)):
        p.box((cx, -0.02, cz - sh / 2), (sw, 0.04, sh), 'bronze')
    p.box((0, 0.0, cy - h / 2), (w, 0.012, h), 'bronze_dk')
    for sx in (-1, 1):
        for sz in (-1, 1): p.cyl((sx * (w / 2 + 0.03), -0.04, cy + sz * (h / 2 + 0.03)), 0.045, 0.02, 'bronze', segs=10, axis=(0, -1, 0))
    # the medallion (the mission's round patch) and three stars, one for each man
    p.cyl((0, 0.0, 2.0), 0.2, 0.03, 'bronze', segs=24, axis=(0, -1, 0)); p.cyl((0, -0.03, 2.0), 0.16, 0.012, 'bronze_dk', segs=24, axis=(0, -1, 0)); p.cyl((0, -0.042, 2.0), 0.07, 0.012, 'bronze', segs=16, axis=(0, -1, 0))
    for sx in (-0.62, 0.62):
        star(p, sx, 2.0, 0.085)
    star(p, 0, 2.0, 0.05, y=-0.056)
    # low wing walls curving forward, with bronze caps
    for sx in (-1, 1):
        for k in range(4):
            a = 0.18 + k * 0.2; x = sx * (1.62 + k * 0.52 * math.cos(a)); y = 0.3 - k * 0.5 * math.sin(a) - 0.05 * k
            p.box((x, y, 0.19), (0.56, 0.3, 0.72 - k * 0.1), 'granite_md', rot=-sx * a); p.box((x, y, 0.91 - k * 0.1), (0.6, 0.34, 0.035), 'bronze_dk', rot=-sx * a)
    # three lanterns on plinths in front (lamp glass 0.42 up, at x -0.55, 0, 0.55, 0.55 in front of the face)
    for i in range(3):
        x = -0.55 + i * 0.55; y = -0.55
        p.box((x, y, 0.05), (0.26, 0.26, 0.2), 'granite', batter=0.02)
        p.cyl((x, y, 0.25), 0.085, 0.03, 'bronze', segs=8); p.cyl((x, y, 0.28), 0.062, 0.26, 'glassy', segs=8)
        for k in range(4): a = k * math.pi / 2 + math.pi / 4; p.box((x + math.cos(a) * 0.066, y + math.sin(a) * 0.066, 0.28), (0.014, 0.014, 0.26), 'bronze_dk', rot=a)
        p.cyl((x, y, 0.54), 0.095, 0.025, 'bronze', segs=8); p.cyl((x, y, 0.565), 0.08, 0.07, 'bronze_dk', segs=8, r2=0.02); p.cyl((x, y, 0.635), 0.022, 0.04, 'bronze', segs=6)
    # the wreath on its stand, to the right: a ring of leaves with roses and lilies, a ribbon across
    wx, wy, wz, R = 1.9, -0.25, 0.95, 0.4; tilt = 0.28
    for s in (-1, 1): p.cyl((wx + s * 0.32, wy + 0.3, 0.05), 0.014, 1.35, 'black', segs=5, axis=(-s * 0.18, -0.28, 1))
    p.cyl((wx, wy + 0.36, 0.05), 0.014, 1.3, 'black', segs=5, axis=(0, -0.05, 1))
    N = 54
    for i in range(N):
        a = i * math.tau / N
        for ring, (dr, mat) in enumerate(((0.0, 'leaf'), (0.07, 'leaf2'), (-0.07, 'leaf2'))):
            rr = R + dr; aa = a + ring * 0.06
            zz = wz + math.sin(aa) * rr; c = (wx + math.cos(aa) * rr, wy + (zz - wz) * math.tan(tilt) - 0.02 * ring, zz)
            leaf(p, c, aa + (0.5 if ring else 0.0), 0.11, mat)
    for i in range(14):
        a = i * math.tau / 14 + 0.2; c = (wx + math.cos(a) * R, wy + math.sin(a) * R * math.tan(tilt) - 0.07, wz + math.sin(a) * R)
        p.cyl(c, 0.05, 0.035, 'rose' if i % 3 else 'lily', segs=7, axis=(0, -1, 0.25), r2=0.025)
    p.box((wx - 0.02, wy - 0.1, wz - 0.42), (0.16, 0.012, 0.5), 'ribbon', rot=0.0); p.box((wx + 0.12, wy - 0.1, wz - 0.46), (0.14, 0.012, 0.42), 'ribbon')
    # flowers laid at the foot of the stone
    import random; rnd = random.Random(34)
    for i in range(16):
        x = -1.2 + rnd.random() * 2.4; y = -0.12 - rnd.random() * 0.2; a = rnd.random() * 3.14
        p.cyl((x, y, 0.32), 0.008, 0.3, 'leaf', segs=4, axis=(math.cos(a), math.sin(a) * 0.4, 0.05))
        p.cyl((x + math.cos(a) * 0.3, y + math.sin(a) * 0.12, 0.33), 0.035, 0.035, ('rose', 'lily', 'rose', 'brass')[i % 4], segs=6, r2=0.02)
    return p


def star(p, x, z, r, y=-0.012):
    pts = []
    for k in range(10):
        a = math.pi / 2 + k * math.pi / 5; rr = r if k % 2 == 0 else r * 0.42
        pts.append((x + math.cos(a) * rr, y, z + math.sin(a) * rr))
    c = (x, y - 0.012, z)
    for k in range(10): p.poly([pts[k], c, pts[(k + 1) % 10]], 'bronze')


def leaf(p, c, a, L, mat):
    x, y, z = c; ca, sa = math.cos(a), math.sin(a); w = L * 0.32
    # a pointed leaf lying on the ring, tipped a little out of its plane
    tip = (x - sa * L * 0.6 + ca * 0.02, y - 0.03, z + ca * L * 0.6); base = (x + sa * L * 0.4, y, z - ca * L * 0.4)
    l = (x + ca * w, y - 0.012, z + sa * w); r = (x - ca * w, y - 0.012, z - sa * w)
    p.poly([base, r, tip], mat); p.poly([base, tip, l], mat)


def hhmu():
    p = Piece('hhmu', 'g')
    # the grip (origin in its middle) and trigger
    p.box((0, -0.012, -0.075), (0.034, 0.042, 0.115), 'black', batter=0.003); p.box((0, 0.018, -0.03), (0.012, 0.03, 0.012), 'redp')
    p.box((0, 0.028, -0.06), (0.008, 0.008, 0.06), 'alu_dk'); p.box((0, 0.012, -0.066), (0.008, 0.036, 0.008), 'alu_dk')
    # the body: a long machined block, valve housing on top
    p.box((0, 0.03, 0.04), (0.06, 0.2, 0.05), 'alu', batter=0.004); p.box((0, 0.1, 0.09), (0.045, 0.05, 0.02), 'alu_dk')
    # two oxygen bottles side by side on top, with domed ends and a strap
    for sx in (-1, 1):
        x = sx * 0.036
        p.cyl((x, -0.07, 0.125), 0.033, 0.19, 'white', segs=12, axis='Y', cap=False)
        for (yy, d) in ((-0.07, -1), (0.12, 1)):
            for k in range(3):
                r0, r1 = 0.033 * math.cos(k * 0.5), 0.033 * math.cos((k + 1) * 0.5)
                p.cyl((x, yy + d * 0.011 * k, 0.125), r0, 0.011, 'white', segs=12, axis=(0, d, 0), r2=r1, cap=(k == 2))
        p.cyl((x, 0.153, 0.125), 0.008, 0.02, 'brass', segs=6, axis='Y')
    for yy in (-0.03, 0.08): p.box((0, yy, 0.088), (0.15, 0.014, 0.075), 'alu_dk')
    # the two arms out to the sides (folding tubes) and their tractor nozzles: bells that open BACKWARD and a little outward
    for sx in (-1, 1):
        p.cyl((sx * 0.03, 0.115, 0.055), 0.009, 0.15, 'steel', segs=8, axis=(sx, -0.08, 0))
        p.cyl((sx * 0.03, 0.115, 0.055), 0.014, 0.02, 'alu_dk', segs=8, axis=(sx, -0.08, 0))
        ex, ey = sx * 0.18, 0.103
        p.cyl((ex, ey + 0.012, 0.055), 0.013, 0.03, 'alu_dk', segs=8, axis=(sx * 0.2, -1, 0))
        p.cyl((ex + sx * 0.006, ey - 0.018, 0.055), 0.008, 0.04, 'brass', segs=10, axis=(sx * 0.2, -1, 0), r2=0.02, cap=False)
    # the pusher nozzle in front, a hose from the bottles, and White's camera on top
    p.cyl((0, 0.13, 0.065), 0.012, 0.03, 'alu_dk', segs=8, axis='Y'); p.cyl((0, 0.16, 0.065), 0.008, 0.035, 'brass', segs=10, axis='Y', r2=0.019, cap=False)
    p.cyl((0.0, 0.15, 0.125), 0.006, 0.07, 'black', segs=5, axis=(0, -0.2, -1))
    p.box((0, 0.02, 0.163), (0.07, 0.05, 0.045), 'black'); p.cyl((0, 0.045, 0.186), 0.017, 0.03, 'alu_dk', segs=10, axis='Y'); p.cyl((0, 0.072, 0.186), 0.013, 0.004, 'glassy', segs=10, axis='Y')
    return p


def tidy(p):
    bmesh.ops.remove_doubles(p.bm, verts=p.bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(p.bm, faces=p.bm.faces)
    return p


def moonkey():
    """Guenter Wendt's present to Neil Armstrong: a big novelty "key to the Moon", foam wrapped in foil, its bow a
    crescent Moon. It stands along z; origin: where a hand holds the shaft. Flat in the x-z plane (faces -y)."""
    p = Piece('moonkey', 'g'); th = 0.034
    # the shaft: a round bar with collars, and the bit with its two teeth at the bottom
    p.cyl((0, 0, -0.34), 0.02, 0.58, 'foil', segs=12)
    for z in (-0.3, 0.14, 0.2): p.cyl((0, 0, z), 0.027, 0.016, 'foil_dk', segs=12)
    p.box((0.055, 0, -0.33), (0.11, th * 0.8, 0.05), 'foil', batter=0.004, bottom=True); p.box((0.04, 0, -0.25), (0.08, th * 0.8, 0.05), 'foil', batter=0.004, bottom=True)
    p.box((0.085, 0, -0.28), (0.035, th * 0.8, 0.03), 'foil', bottom=True)
    # the bow: a crescent Moon, a rim round its edge, three small craters pressed into its face
    R, r, d, zc, n = 0.17, 0.136, 0.06, 0.24 + 0.15, 28
    t0 = math.acos((R * R + d * d - r * r) / (2 * R * d)); f0 = math.atan2(R * math.sin(t0), R * math.cos(t0) - d)
    O = [(R * math.cos(t0 + (2 * math.pi - 2 * t0) * i / n), R * math.sin(t0 + (2 * math.pi - 2 * t0) * i / n)) for i in range(n + 1)]
    I = [(d + r * math.cos(f0 + (2 * math.pi - 2 * f0) * i / n), r * math.sin(f0 + (2 * math.pi - 2 * f0) * i / n)) for i in range(n + 1)]
    P = lambda q, y: (q[0], y, zc + q[1])
    for i in range(n):
        p.poly([P(O[i], -th / 2), P(O[i + 1], -th / 2), P(I[i + 1], -th / 2), P(I[i], -th / 2)], 'gold')
        p.poly([P(O[i], th / 2), P(I[i], th / 2), P(I[i + 1], th / 2), P(O[i + 1], th / 2)], 'gold')
        p.poly([P(O[i], -th / 2), P(O[i], th / 2), P(O[i + 1], th / 2), P(O[i + 1], -th / 2)], 'gold_dk')
        p.poly([P(I[i], -th / 2), P(I[i + 1], -th / 2), P(I[i + 1], th / 2), P(I[i], th / 2)], 'gold_dk')
    for (cx, cz, cr) in ((-0.12, 0.04, 0.02), (-0.105, -0.07, 0.014), (-0.06, 0.125, 0.012)):
        for sy in (-1, 1): p.cyl((cx, sy * th / 2, zc + cz), cr, 0.004, 'gold_dk', segs=10, axis=(0, sy, 0))
    # a ribbon tied round the shaft under the bow
    p.box((0, 0, 0.1), (0.06, 0.05, 0.03), 'ribbon_r', batter=0.004, bottom=True)
    for sx in (-1, 1): p.poly([(sx * 0.02, -0.027, 0.1), (sx * 0.075, -0.03, 0.0), (sx * 0.045, -0.03, -0.02), (sx * 0.005, -0.027, 0.1)][::sx], 'ribbon_r')
    return tidy(p)


def taxi_ticket():
    """Neil's present back: a "space taxi" ticket, a stiff printed card with a border, a tear-off stub and a punched
    hole. It stands in the x-z plane facing -y (game +z); origin: its middle. The words are the game's own quad."""
    p = Piece('taxi_ticket', 'g'); w, h, t = 0.24, 0.115, 0.004
    p.box((0, 0, -h / 2), (w, t, h), 'card', bottom=True)
    for (cx, cz, sw, sh) in ((0, h / 2 - 0.006, w - 0.012, 0.004), (0, -h / 2 + 0.006, w - 0.012, 0.004), (-w / 2 + 0.006, 0, 0.004, h - 0.012), (w / 2 - 0.006, 0, 0.004, h - 0.012)):
        for sy in (-1, 1): p.box((cx, sy * (t / 2 + 0.0004), cz - sh / 2), (sw, 0.0008, sh), 'navy', bottom=True)
    # the stub on the right: a row of perforations, a serial block
    for k in range(9):
        for sy in (-1, 1): p.box((w / 2 - 0.05, sy * (t / 2 + 0.0004), -h / 2 + 0.012 + k * 0.0105), (0.003, 0.0008, 0.005), 'black', bottom=True)
    for sy in (-1, 1): p.box((w / 2 - 0.027, sy * (t / 2 + 0.0004), -0.03), (0.028, 0.0008, 0.06), 'redp', bottom=True)
    return tidy(p)


pieces = [memorial34(), hhmu(), moonkey(), taxi_ticket()]
K.bake_export(pieces, OUT, {'m': 1024, 'g': 512}, samples=24, ao_strength=0.7, saturation=1.0, gain=1.0)
