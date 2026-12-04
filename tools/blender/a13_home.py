# Apollo 13's way home (js/chapters/era3_a13_home.js), modelled and baked in Blender. Blender axes, z up.
#   cm_base      the Command Module's heat shield as it looks in space, before the fire: the shallow bowl of honey-tan
#                ablator in rings of tiles, the rounded shoulder, the six compression pads and three tie-rod sockets that
#                held it to the Service Module, the band of bolts. It closes the Command Module of the CSM model
#                (models/era3/craft/apollo_csm.glb is one hollow shell: cut at the joint it showed an open bottom).
#                Built bowl-up (so it bakes clean); origin: the middle of the widest ring, the bowl bulging toward +z.
#                js/era3/cm.js `cmBase()` turns it over and sizes it to the model.
#   The loose things that float about Aquarius's cabin, each with its origin at its own middle so it can tumble:
#   loose_tape   the roll of grey duct tape (the mailbox's)      loose_light  a brass penlight
#   loose_pen    a silver pen                                    loose_book   the flight plan: a ring-bound book, open covers shut
#   loose_food   a food pouch with its feed spout                loose_watch  a wristwatch on its long velcro strap (Swigert timed the burn on his)
#   python3 -I tools/blender/a13_home.py     (writes models/sets/a13_home.glb)
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'a13_home.glb')
K.reset()
random.seed(13)


def mat(name, c, var=0.2, rough=0.6, grain=40):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(5, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(grain, 3, 0.7).outputs['Fac'], 0.1, 'OVERLAY')
    m.out(col, rough)


# the heat shield, new: tan ablator in two shades, the darker filler between tiles, pads, steel
mat('abl', 0xb49c78, 0.2, 0.85); mat('abl2', 0xa68e6a, 0.2, 0.85); mat('abl3', 0x94805e, 0.25, 0.9); mat('seam', 0x6a5a44, 0.15, 0.9)
mat('pad', 0x8a7458, 0.25, 0.9); mat('dark', 0x16171a, 0.1, 0.5); mat('steel', 0xc2c4c2, 0.15, 0.3); mat('band', 0xb6b8b6, 0.12, 0.35)
# the loose things
mat('tape', 0x8c9094, 0.18, 0.55, 90); mat('tape_dk', 0x6c7074, 0.15, 0.6, 90); mat('core', 0xb89a6a, 0.15, 0.85)
mat('brass', 0xb08a3a, 0.2, 0.3); mat('brass_dk', 0x7a5c22, 0.2, 0.4); mat('lens', 0xe8ecf0, 0.05, 0.1); mat('chrome', 0xd4d6d8, 0.1, 0.2)
mat('black', 0x18181a, 0.1, 0.5); mat('cover', 0xd8d2be, 0.12, 0.8); mat('paper', 0xf2eee0, 0.06, 0.9); mat('ink', 0x2a2e4a, 0.1, 0.8); mat('redp', 0xb02a20, 0.1, 0.7)
mat('pouch', 0xdcd8c8, 0.2, 0.35); mat('food', 0xc8843a, 0.3, 0.6); mat('blue', 0x2a4a8a, 0.1, 0.6); mat('velcro', 0x3a3a34, 0.25, 0.95); mat('dial', 0xf0f0e8, 0.04, 0.3)


class C(Piece):
    def quad(self, pts, m, out):
        q = [Vector(p) for p in pts]; n = (q[1] - q[0]).cross(q[2] - q[0])
        if n.dot(Vector(out)) < 0: q = q[::-1]
        self.poly([tuple(v) for v in q], m)


def cm_base():
    p = C('cm_base', 'b'); NA = 72
    # the same bowl as the capsule that comes home (tools/blender/apollo_cm.py), turned over: +z is outward
    RS, DEP = 1.83, 0.5
    def sh(r): return 0.12 + DEP * (1 - (r / RS) ** 2) * 0.76
    rings = [0.0, 0.2, 0.42, 0.66, 0.9, 1.14, 1.36, 1.56, 1.72, RS]
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]; g = 0.006
        for j in range(NA):
            a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
            tile = max(1, [1, 3, 4, 4, 6, 6, 6, 6, 6][i]); edge = (j % tile == 0)
            m = 'seam' if edge and i > 0 else ('abl', 'abl2', 'abl3')[(i * 2 + j // tile + (j // (tile * 3)) % 2) % 3]
            if r0 == 0: p.quad([(0, 0, sh(0)), (r1 * math.sin(a0), r1 * math.cos(a0), sh(r1)), (r1 * math.sin(a1), r1 * math.cos(a1), sh(r1))], 'abl3', (0, 0, 1))
            else:
                # each ring of tiles stands a hair proud of the seam round it
                rr0, rr1 = r0 + g, r1 - g
                p.quad([(rr0 * math.sin(a0), rr0 * math.cos(a0), sh(rr0) + 0.003), (rr0 * math.sin(a1), rr0 * math.cos(a1), sh(rr0) + 0.003), (rr1 * math.sin(a1), rr1 * math.cos(a1), sh(rr1) + 0.003), (rr1 * math.sin(a0), rr1 * math.cos(a0), sh(rr1) + 0.003)], m, (0, 0, 1))
                for (ra, rb) in ((r0 - g, r0 + g), (r1 - g, r1 + g)):
                    if ra <= 0.01: continue
                    p.quad([(ra * math.sin(a0), ra * math.cos(a0), sh(ra)), (ra * math.sin(a1), ra * math.cos(a1), sh(ra)), (rb * math.sin(a1), rb * math.cos(a1), sh(rb)), (rb * math.sin(a0), rb * math.cos(a0), sh(rb))], 'seam', (0, 0, 1))
    # the shoulder: a rounded corner out to the widest ring, then a short skirt that tucks inside the cone's foot
    sp = [(RS + 0.006, sh(RS)), (1.9, 0.07), (1.95, 0.01), (1.956, -0.05), (1.88, -0.12), (1.7, -0.12)]
    for k, ((r0, z0), (r1, z1)) in enumerate(zip(sp, sp[1:])):
        for j in range(NA):
            a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
            p.quad([(r0 * math.sin(a0), r0 * math.cos(a0), z0), (r0 * math.sin(a1), r0 * math.cos(a1), z0), (r1 * math.sin(a1), r1 * math.cos(a1), z1), (r1 * math.sin(a0), r1 * math.cos(a0), z1)],
                   'band' if k >= 3 else ('abl' if (j // 3) % 2 else 'abl2'), (math.sin(a0), math.cos(a0), 0.3 if k < 4 else -1))
    # the six compression pads and three tie-rod sockets that held it to the Service Module; the band of bolts
    for i in range(6):
        a = 2 * math.pi * (i + 0.5) / 6; r = 1.5
        p.cyl((r * math.sin(a), r * math.cos(a), sh(r) - 0.004), 0.12, 0.022, 'pad', segs=16); p.cyl((r * math.sin(a), r * math.cos(a), sh(r) + 0.018), 0.06, 0.008, 'steel', segs=12)
        p.cyl((r * math.sin(a), r * math.cos(a), sh(r) + 0.026), 0.022, 0.006, 'dark', segs=8)
    for i in range(3):
        a = 2 * math.pi * i / 3; r = 1.5
        p.cyl((r * math.sin(a), r * math.cos(a), sh(r) - 0.004), 0.07, 0.014, 'steel', segs=12); p.cyl((r * math.sin(a), r * math.cos(a), sh(r) + 0.01), 0.04, 0.006, 'dark', segs=10)
    # the umbilical's scar on the shoulder (where the Service Module's lines were cut away)
    p.cyl((0, 1.9, 0.05), 0.11, 0.02, 'steel', segs=14, axis=(0, 1, 0.5)); p.cyl((0, 1.91, 0.06), 0.075, 0.016, 'dark', segs=12, axis=(0, 1, 0.5))
    for j in range(48): a = 2 * math.pi * j / 48; p.cyl((1.95 * math.sin(a), 1.95 * math.cos(a), -0.04), 0.014, 0.012, 'steel', segs=5, axis=(math.sin(a), math.cos(a), 0))
    return p


def tape():
    p = Piece('loose_tape', 'g'); R, r, h = 0.058, 0.038, 0.048
    p.lathe((0, 0, -h / 2), [(r, 0), (R, 0), (R + 0.001, h * 0.5), (R, h), (r, h), (r, 0)], 'tape', segs=24)
    p.lathe((0, 0, -h / 2 + 0.002), [(r - 0.003, 0), (r, 0), (r, h - 0.004), (r - 0.003, h - 0.004), (r - 0.003, 0)], 'core', segs=24)
    # the wound edge shows as rings on the two flat faces, and the loose end lifts a little
    for z in (-h / 2 - 0.0004, h / 2 + 0.0004):
        for k in range(3): rr = r + 0.005 + k * 0.005; p.lathe((0, 0, z), [(rr, 0), (rr + 0.0012, 0)] if z > 0 else [(rr + 0.0012, 0), (rr, 0)], 'tape_dk', segs=24)
    p.box((R + 0.004, 0.01, -h / 2), (0.003, 0.05, h), 'tape_dk', rot=0.35, bottom=True)
    return p


def penlight():
    p = Piece('loose_light', 'g'); L = 0.13
    p.cyl((-L / 2, 0, 0), 0.0105, L * 0.72, 'brass', segs=14, axis='X')
    for k in range(7): p.cyl((-L / 2 + 0.02 + k * 0.009, 0, 0), 0.0112, 0.004, 'brass_dk', segs=14, axis='X')
    p.cyl((-L / 2 + L * 0.72, 0, 0), 0.0105, 0.012, 'brass_dk', segs=14, axis='X', r2=0.014); p.cyl((-L / 2 + L * 0.72 + 0.012, 0, 0), 0.014, 0.022, 'brass', segs=14, axis='X')
    p.cyl((L / 2 - 0.004, 0, 0), 0.0118, 0.0045, 'lens', segs=14, axis='X'); p.cyl((-L / 2 - 0.006, 0, 0), 0.007, 0.006, 'black', segs=10, axis='X')
    p.box((-L / 2 + 0.03, 0, 0.0105), (0.045, 0.005, 0.0025), 'chrome', bottom=True)
    return p


def pen():
    p = Piece('loose_pen', 'g'); L = 0.132
    p.cyl((-L / 2, 0, 0), 0.0048, L * 0.8, 'chrome', segs=10, axis='X'); p.cyl((-L / 2 + L * 0.8, 0, 0), 0.0048, L * 0.16, 'chrome', segs=10, axis='X', r2=0.0016)
    p.cyl((L / 2 - 0.006, 0, 0), 0.0012, 0.006, 'black', segs=6, axis='X'); p.cyl((-L / 2 - 0.004, 0, 0), 0.0036, 0.004, 'black', segs=8, axis='X')
    p.box((-L / 2 + 0.024, 0, 0.0048), (0.04, 0.003, 0.0016), 'chrome', bottom=True); p.cyl((-L / 2 + L * 0.42, 0, 0), 0.0051, 0.003, 'black', segs=10, axis='X')
    return p


def book():
    """the flight plan: a ring-bound book of loose leaves, 20 x 26 cm, 2.4 cm thick; lies in the x-y plane, cover up (+z)"""
    p = Piece('loose_book', 'g'); w, d, t = 0.2, 0.26, 0.024
    p.box((0.004, 0, -t / 2 + 0.002), (w - 0.012, d - 0.008, t - 0.004), 'paper', bottom=True)
    for z in (-t / 2, t / 2 - 0.002): p.box((0, 0, z), (w, d, 0.002), 'cover', bottom=True)
    # pages: thin dark lines down the fore-edge, a few leaves standing proud, index tabs
    for k in range(9): p.box((w / 2 - 0.0035, 0, -t / 2 + 0.0035 + k * 0.002), (0.001, d - 0.012, 0.0005), 'seam', bottom=True)
    for k, col in enumerate(('redp', 'blue', 'tape', 'food', 'redp')): p.box((w / 2 + 0.003, -0.09 + k * 0.042, -t / 2 + 0.005 + k * 0.003), (0.012, 0.026, 0.0012), col, bottom=True)
    # the three rings down the spine
    for y in (-0.085, 0, 0.085):
        for k in range(10):
            a0, a1 = math.pi * 2 * k / 10, math.pi * 2 * (k + 1) / 10; R = 0.017
            a, b = Vector((-w / 2 + 0.012 + R * math.cos(a0) * 0.6, y, R * math.sin(a0))), Vector((-w / 2 + 0.012 + R * math.cos(a1) * 0.6, y, R * math.sin(a1)))
            p.cyl(tuple(a), 0.0016, (b - a).length, 'chrome', segs=5, axis=tuple(b - a))
    # the cover: the title block, the mission's name, a red "flight copy" stripe
    z = t / 2 + 0.0003
    p.box((0.01, 0.07, z), (0.13, 0.05, 0.0004), 'paper', bottom=True); p.box((0.01, 0.083, z + 0.0004), (0.11, 0.009, 0.0003), 'ink', bottom=True)
    p.box((0.01, 0.066, z + 0.0004), (0.085, 0.006, 0.0003), 'ink', bottom=True); p.box((0.01, 0.054, z + 0.0004), (0.06, 0.004, 0.0003), 'ink', bottom=True)
    p.box((0.01, -0.07, z), (0.15, 0.014, 0.0004), 'redp', bottom=True); p.cyl((0.055, -0.01, z), 0.022, 0.0004, 'blue', segs=20)
    return p


def food():
    """a food pouch: a soft plastic bag, plump in the middle, pinched at its sealed ends, with the feed spout"""
    p = Piece('loose_food', 'g'); w, d = 0.11, 0.075; NX, NY = 8, 6
    def top(u, v): return 0.013 * math.sin(math.pi * u) ** 0.7 * math.sin(math.pi * v) ** 0.6 + 0.0012
    for i in range(NX):
        for j in range(NY):
            u0, u1, v0, v1 = i / NX, (i + 1) / NX, j / NY, (j + 1) / NY
            P = lambda u, v, s: ((u - 0.5) * w, (v - 0.5) * d, s * top(u, v))
            m = 'food' if 1 <= i < NX - 1 and 1 <= j < NY - 1 else 'pouch'
            p.poly([P(u0, v0, 1), P(u1, v0, 1), P(u1, v1, 1), P(u0, v1, 1)], m); p.poly([P(u0, v0, -1), P(u0, v1, -1), P(u1, v1, -1), P(u1, v0, -1)], m)
    p.box((0, 0, -0.0012), (w, d, 0.0024), 'pouch')
    p.cyl((w / 2 - 0.002, 0, 0), 0.007, 0.03, 'pouch', segs=10, axis='X'); p.cyl((w / 2 + 0.026, 0, 0), 0.009, 0.006, 'blue', segs=10, axis='X')
    p.box((-0.01, 0, 0.0128), (0.05, 0.03, 0.0005), 'paper', bottom=True); p.box((-0.01, 0.004, 0.0134), (0.04, 0.004, 0.0003), 'ink', bottom=True)
    return p


def watch():
    """a chronograph on its long velcro strap, done up in a loop: the case's face looks along +z"""
    p = Piece('loose_watch', 'g'); R = 0.036
    for k in range(20):
        a0, a1 = 2 * math.pi * k / 20, 2 * math.pi * (k + 1) / 20
        o = lambda a, r, y: (r * math.cos(a), y, r * math.sin(a) - R)
        p.poly([o(a0, R, -0.011), o(a1, R, -0.011), o(a1, R, 0.011), o(a0, R, 0.011)], 'velcro'); p.poly([o(a0, R - 0.002, -0.011), o(a0, R - 0.002, 0.011), o(a1, R - 0.002, 0.011), o(a1, R - 0.002, -0.011)], 'black')
        for y, s in ((-0.011, 1), (0.011, -1)): p.poly([o(a0, R - 0.002, y), o(a1, R - 0.002, y), o(a1, R, y), o(a0, R, y)][::s], 'velcro')
    p.cyl((0, 0, -0.001), 0.021, 0.011, 'chrome', segs=20); p.cyl((0, 0, 0.01), 0.0185, 0.0015, 'black', segs=20); p.cyl((0, 0, 0.0115), 0.0165, 0.0006, 'dial', segs=20)
    for (x, y) in ((0, 0.008), (-0.007, -0.003), (0.007, -0.003)): p.cyl((x, y, 0.0121), 0.004, 0.0004, 'black', segs=10)
    p.box((0, 0.006, 0.0123), (0.0012, 0.013, 0.0004), 'chrome', bottom=True); p.box((0.004, 0, 0.0123), (0.009, 0.001, 0.0004), 'redp', bottom=True)
    for a in (-0.5, 0, 0.5): p.cyl((0.021 * math.cos(a), 0.021 * math.sin(a), 0.0045), 0.0028, 0.006, 'chrome', segs=8, axis=(math.cos(a), math.sin(a), 0))
    return p


if __name__ == '__main__':
    pieces = [cm_base(), tape(), penlight(), pen(), book(), food(), watch()]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'b': 1024, 'g': 512}, samples=24, ao_strength=0.75, ao_distance=0.5)
