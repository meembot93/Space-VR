# The seats of the Era 3 spacecraft, modelled and baked in Blender (js/era3/cabinset.js: couchPiece(name)).
# Every piece is built round the EYES of the person in it: origin = their eye point, Blender x = game x,
# y = game -z (forward, the way they face), z up. In the game you sit upright facing the panel; in the real
# ships the same seat lies on its back on the pad, which is the same thing with the cabin turned.
#   apollo_couch    one Command Module couch: padded back, seat and leg pans on tubular side beams, headrest with
#                   wings, armrests, foot pan with straps, harness straps and buckle
#   apollo_frame    what carries the three couches: cross beams under seat and behind the backs, and the shock
#                   struts out to the cabin's structure (origin: the MIDDLE couch's eye point)
#   apollo_rhc      the rotation hand controller (pistol grip) on its armrest bracket; apollo_thc: the T-handle
#   gemini_seat     the ejection seat: tall back, the egress kit box behind the head, rails, side arm guards
#   mercury_couch   the moulded contour couch: back with side wings, head support, leg troughs
#   vostok_seat     the ejection seat: steel frame, padded back, headrest, the survival-kit boxes at the sides
#   python3 -I tools/blender/couches.py     (writes models/sets/couches.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb, flat
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'couches.glb')
K.reset()


def cloth(name, c, weave=0.22):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(3, 5).outputs['Fac'], 0.2, 'OVERLAY')
    col = m.mix(col, m.noise(260, 2, 0.8).outputs['Fac'], weave, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x2c2a26)), m.ramp(m.noise(2.2, 5, 0.75).outputs['Fac'], [(0.55, 0), (0.9, 0.3)]))
    m.out(col, 0.95)


def metal(name, c, var=0.18):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(7, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(80, 3, 0.7).outputs['Fac'], 0.08, 'OVERLAY')
    m.out(col, 0.5)


cloth('pad', 0x6b6d66); cloth('pad2', 0x5c5e58); cloth('beta', 0xcfcabb, 0.15); cloth('strap', 0xb9a876, 0.3); cloth('orange', 0xb5612a); cloth('green', 0x55604f)
cloth('glass', 0xa9a48f, 0.1)
metal('tube', 0x9da1a2); metal('dark', 0x34373a); metal('steel', 0xc9cccd, 0.1); metal('black', 0x141516, 0.08); metal('alu', 0x868b8a); metal('yellow', 0xc9a51e, 0.1); metal('red', 0xa8281c, 0.1)


class Seat(Piece):
    """Helpers in the seat's own frame."""
    def bar(self, a, b, r=0.016, mat='tube', segs=8):
        a, b = Vector(a), Vector(b); d = b - a
        if d.length > 1e-5: self.cyl(tuple(a), r, d.length, mat, segs=segs, axis=tuple(d))

    def tube(self, pts, r=0.016, mat='tube', segs=8, ball=True):
        for a, b in zip(pts, pts[1:]): self.bar(a, b, r, mat, segs)
        if ball:
            for p in pts[1:-1]: self.dome((p[0], p[1], p[2] - r), r, r * 2, mat, segs=segs, rings=2)

    def slab(self, p0, p1, w, t, mat, n=None, ribs=0, rib_mat=None, puff=0.014):
        """A pan from p0 to p1 (centre line, in the y-z plane), w wide, t thick, its padded face toward `n`
        (default: toward the sitter). ribs: quilted cushions across it, each puffed up."""
        p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length; u = d / L; x = Vector((1, 0, 0))
        nn = Vector(n).normalized() if n else x.cross(u)
        def quad(c0, c1, hw, lift0, lift1, m):
            a = [c0 - x * hw, c0 + x * hw, c1 + x * hw, c1 - x * hw]
            top = [a[0] + nn * lift1, a[1] + nn * lift1, a[2] + nn * lift1, a[3] + nn * lift1]
            bot = [v + nn * lift0 for v in a]
            cen = (c0 + c1) / 2 + nn * (lift0 + lift1) / 2
            for q in ([top[0], top[1], top[2], top[3]], [bot[3], bot[2], bot[1], bot[0]], [bot[0], bot[1], top[1], top[0]], [bot[1], bot[2], top[2], top[1]], [bot[2], bot[3], top[3], top[2]], [bot[3], bot[0], top[0], top[3]]):
                m0 = sum(q, Vector()) / 4; nq = (q[1] - q[0]).cross(q[2] - q[0])
                if nq.dot(m0 - cen) < 0: q = q[::-1]
                self.poly([tuple(v) for v in q], m)
        quad(p0, p1, w / 2, -t, 0, mat)
        if ribs:
            g = 0.012
            for i in range(ribs):
                a, b = p0 + u * (L * i / ribs + g), p0 + u * (L * (i + 1) / ribs - g); m = (a + b) / 2; hw = w / 2 - 0.02
                # a cushion: a low box with a narrower raised top (a soft edge all round)
                quad(a, b, hw, 0, puff * 0.55, rib_mat or 'pad')
                quad(a + u * 0.014, b - u * 0.014, hw - 0.016, puff * 0.55, puff, rib_mat or 'pad')

    def block(self, c, s, mat, batter=0.0):
        """a box centred on c (not on its base)"""
        self.box((c[0], c[1], c[2] - s[2] / 2), s, mat, batter=batter, bottom=True)

    def strut(self, a, b, r=0.02):
        """a shock strut: a fat barrel, a chrome rod, a bellows boot, a clevis at each end"""
        a, b = Vector(a), Vector(b); d = b - a; L = d.length; u = d / L
        self.cyl(tuple(a), r, L * 0.5, 'alu', segs=10, axis=tuple(u)); self.cyl(tuple(a + u * L * 0.5), r * 0.55, L * 0.5, 'steel', segs=8, axis=tuple(u))
        for i in range(5): self.cyl(tuple(a + u * (L * 0.5 + i * r * 0.5)), r * (1.25 if i % 2 == 0 else 0.95), r * 0.5, 'black', segs=10, axis=tuple(u), cap=False)
        for p in (a, b): self.cyl(tuple(p - Vector((r * 1.3, 0, 0))), r * 0.9, r * 2.6, 'dark', segs=8, axis='X')


def apollo_couch():
    p = Seat('apollo_couch', 'couch')
    W = 0.54
    # back pan (leaning back a little), seat pan, calf rest, foot pan
    p.slab((0, -0.20, -0.14), (0, -0.14, -0.78), W, 0.03, 'alu', ribs=5, rib_mat='pad')
    p.slab((0, -0.14, -0.80), (0, 0.36, -0.77), W, 0.03, 'alu', ribs=4, rib_mat='pad2', n=(0, 0, 1))
    p.slab((0, 0.38, -0.80), (0, 0.44, -1.20), W * 0.92, 0.025, 'alu', ribs=3, rib_mat='pad', n=(0, -1, 0.1))
    p.slab((0, 0.40, -1.22), (0, 0.66, -1.20), W * 0.92, 0.025, 'alu', n=(0, 0, 1))
    for sx in (-1, 1):   # foot restraints: a heel bar and a strap over each boot
        p.block((sx * 0.13, 0.46, -1.19), (0.16, 0.02, 0.05), 'dark'); p.tube([(sx * 0.05, 0.56, -1.2), (sx * 0.05, 0.56, -1.10), (sx * 0.21, 0.56, -1.10), (sx * 0.21, 0.56, -1.2)], 0.008, 'strap', 6, False)
    # headrest: a padded block with two wings, on a plate
    p.block((0, -0.215, 0.02), (0.30, 0.03, 0.26), 'alu'); p.block((0, -0.185, 0.02), (0.24, 0.04, 0.2), 'pad2', batter=0.012)
    for sx in (-1, 1): p.box((sx * 0.15, -0.15, -0.08), (0.03, 0.1, 0.2), 'pad2', batter=0.006, rot=sx * 0.25)
    # tubular side beams all the way round, with joints at hip and knee
    for sx in (-1, 1):
        x = sx * (W / 2 + 0.02)
        p.tube([(x, -0.235, 0.14), (x, -0.165, -0.80), (x, 0.37, -0.805), (x * 0.94, 0.44, -1.22), (x * 0.94, 0.66, -1.225)], 0.019, 'tube', 8)
        for c in ((x, -0.165, -0.80), (x, 0.37, -0.805)): p.cyl((c[0] - sx * 0.03, c[1], c[2]), 0.034, 0.06 * 1, 'dark', segs=10, axis='X') if sx > 0 else p.cyl((c[0] - 0.03, c[1], c[2]), 0.034, 0.06, 'dark', segs=10, axis='X')
        # armrest: a padded bar on two posts from the side beam
        p.block((sx * 0.335, 0.08, -0.515), (0.075, 0.42, 0.028), 'alu'); p.block((sx * 0.335, 0.08, -0.492), (0.065, 0.38, 0.024), 'pad2', batter=0.008)
        for y in (-0.08, 0.24): p.bar((sx * 0.335, y, -0.53), (x, y - 0.02, -0.79), 0.012, 'tube', 6)
        # the shoulder strap lying over the back pan, and half the lap belt on the seat
        p.slab((sx * 0.1, -0.196, -0.16), (sx * 0.12, -0.132, -0.70), 0.045, 0.004, 'strap', n=(0, 1, 0.1))
        p.slab((sx * 0.26, 0.02, -0.762), (sx * 0.08, 0.04, -0.758), 0.045, 0.004, 'strap', n=(0, 0, 1)); p.block((sx * 0.07, 0.04, -0.752), (0.05, 0.06, 0.012), 'steel')
    p.block((0, 0.04, -0.75), (0.07, 0.07, 0.016), 'dark')   # the harness buckle
    return p


def apollo_frame():
    p = Seat('apollo_frame', 'couch')
    # the couches hang in a frame: beams across under the seats and behind the shoulders, and eight shock struts
    for y, z, r in ((-0.21, -0.84, 0.03), (0.34, -0.845, 0.03), (-0.27, -0.2, 0.026), (0.5, -1.25, 0.022)): p.bar((-1.02, y, z), (1.02, y, z), r, 'alu', 10)
    for sx in (-1, 1):
        p.bar((sx * 1.02, -0.27, -0.2), (sx * 1.02, -0.21, -0.84), 0.026, 'alu', 10); p.bar((sx * 1.02, -0.21, -0.84), (sx * 1.02, 0.34, -0.845), 0.026, 'alu', 10)
        p.strut((sx * 1.02, -0.27, -0.2), (sx * 1.5, -0.55, 0.12), 0.03); p.strut((sx * 1.02, 0.34, -0.845), (sx * 1.3, 0.75, -1.1), 0.03)
        p.strut((sx * 0.7, -0.27, -0.2), (sx * 0.72, -0.72, -0.25), 0.028); p.strut((sx * 0.5, -0.21, -0.84), (sx * 0.5, -0.7, -0.95), 0.028)
    return p


def controller(name, tee):
    p = Seat(name, 'couch')
    # origin: the top of the armrest's front end; the bracket, a boot, and the grip
    p.block((0, 0.0, 0.02), (0.07, 0.09, 0.04), 'dark', batter=0.006)
    for i in range(4): p.cyl((0, 0, 0.04 + i * 0.012), 0.03 - i * 0.004, 0.012, 'black', segs=10, cap=False)
    if tee:
        p.cyl((0, 0, 0.085), 0.011, 0.05, 'steel', segs=8); p.cyl((-0.05, 0, 0.14), 0.016, 0.1, 'black', segs=10, axis='X')
    else:
        p.cyl((0, 0, 0.085), 0.02, 0.11, 'black', segs=10, r2=0.024, axis=(0, 0.12, 1)); p.block((0, 0.016, 0.205), (0.05, 0.06, 0.035), 'black', batter=0.006)
        p.block((0, 0.05, 0.17), (0.012, 0.02, 0.03), 'red'); p.cyl((0.0, 0.0, 0.222), 0.008, 0.006, 'steel', segs=6)
    return p


def gemini_seat():
    p = Seat('gemini_seat', 'couch')
    W = 0.48
    p.slab((0, -0.19, -0.02), (0, -0.14, -0.78), W, 0.035, 'dark', ribs=6, rib_mat='pad')
    p.slab((0, -0.14, -0.80), (0, 0.33, -0.77), W, 0.035, 'dark', ribs=3, rib_mat='pad2', n=(0, 0, 1))
    # the seat's bucket sides and the leg guards with their stirrups
    for sx in (-1, 1):
        x = sx * (W / 2 + 0.012)
        p.block((x, 0.09, -0.72), (0.022, 0.5, 0.16), 'alu'); p.block((x, -0.165, -0.42), (0.022, 0.07, 0.74), 'alu')
        p.block((sx * 0.15, 0.36, -0.95), (0.16, 0.03, 0.34), 'dark'); p.block((sx * 0.15, 0.43, -1.13), (0.15, 0.16, 0.02), 'alu')
        p.tube([(sx * 0.07, 0.46, -1.12), (sx * 0.07, 0.46, -1.03), (sx * 0.23, 0.46, -1.03), (sx * 0.23, 0.46, -1.12)], 0.008, 'strap', 6, False)
        # ejection rails rising behind the seat, and the arm restraint paddles
        p.block((sx * 0.2, -0.26, -0.25), (0.04, 0.05, 1.5), 'tube'); p.block((sx * 0.2, -0.235, -0.25), (0.02, 0.012, 1.5), 'dark')
        p.block((sx * 0.3, 0.02, -0.56), (0.02, 0.3, 0.14), 'alu'); p.block((sx * 0.3, 0.02, -0.48), (0.05, 0.3, 0.025), 'pad2', batter=0.006)
        p.slab((sx * 0.09, -0.186, -0.06), (sx * 0.11, -0.132, -0.70), 0.045, 0.004, 'strap', n=(0, 1, 0.1))
    # the egress kit and parachute pack behind the head, the headrest on its front, the drogue mortar above
    p.block((0, -0.3, 0.12), (0.4, 0.2, 0.34), 'beta', batter=0.012); p.block((0, -0.185, 0.04), (0.22, 0.045, 0.2), 'pad2', batter=0.012)
    for sx in (-1, 1): p.box((sx * 0.13, -0.15, -0.06), (0.028, 0.09, 0.2), 'pad2', batter=0.006, rot=sx * 0.25)
    p.cyl((0.1, -0.3, 0.3), 0.045, 0.2, 'alu', segs=10); p.block((0, -0.3, -0.18), (0.36, 0.14, 0.22), 'dark')
    # the ejection D-ring's housing between the knees
    p.block((0, 0.3, -0.75), (0.1, 0.05, 0.05), 'yellow'); p.block((0, 0.04, -0.752), (0.07, 0.07, 0.016), 'dark')
    return p


def mercury_couch():
    p = Seat('mercury_couch', 'couch')
    # the fibreglass couch moulded to the astronaut: a shell with side wings all the way down
    W = 0.46
    p.slab((0, -0.20, 0.10), (0, -0.15, -0.76), W, 0.03, 'glass', ribs=1, rib_mat='beta', puff=0.01)
    p.slab((0, -0.15, -0.78), (0, 0.30, -0.74), W, 0.03, 'glass', ribs=1, rib_mat='beta', n=(0, 0, 1), puff=0.01)
    for sx in (-1, 1):
        x = sx * (W / 2 + 0.03)
        # torso wing, hip wing, head wing: each leaning outward
        p.box((x, -0.11, -0.66), (0.03, 0.2, 0.44), 'glass', batter=0.004, rot=-sx * 0.12)
        p.box((x, 0.07, -0.78), (0.03, 0.44, 0.17), 'glass', batter=0.004)
        p.box((sx * 0.14, -0.14, -0.1), (0.03, 0.14, 0.24), 'glass', batter=0.004, rot=-sx * 0.3)
        # the leg troughs: thigh and calf supports, and the heel cups
        p.slab((sx * 0.12, 0.30, -0.745), (sx * 0.13, 0.42, -1.12), 0.17, 0.02, 'glass', n=(0, -1, 0.2)); p.block((sx * 0.13, 0.47, -1.14), (0.15, 0.14, 0.03), 'glass')
        p.block((sx * 0.31, 0.02, -0.5), (0.05, 0.3, 0.022), 'beta', batter=0.006); p.bar((sx * 0.31, 0.02, -0.52), (sx * 0.26, -0.05, -0.76), 0.012, 'tube', 6)
        p.slab((sx * 0.09, -0.196, 0.0), (sx * 0.11, -0.142, -0.70), 0.045, 0.004, 'strap', n=(0, 1, 0.1))
    p.block((0, -0.17, 0.02), (0.2, 0.04, 0.2), 'beta', batter=0.012)
    # its support beams down to the bulkhead
    for sx in (-1, 1): p.bar((sx * 0.2, -0.22, -0.2), (sx * 0.26, -0.5, -0.4), 0.018, 'tube', 8); p.bar((sx * 0.2, -0.17, -0.78), (sx * 0.26, -0.5, -0.95), 0.018, 'tube', 8)
    p.block((0, 0.04, -0.722), (0.07, 0.07, 0.016), 'dark')
    return p


def vostok_seat():
    p = Seat('vostok_seat', 'couch')
    W = 0.5
    p.slab((0, -0.20, -0.02), (0, -0.14, -0.78), W, 0.04, 'dark', ribs=5, rib_mat='green')
    p.slab((0, -0.14, -0.80), (0, 0.34, -0.77), W, 0.04, 'dark', ribs=3, rib_mat='green', n=(0, 0, 1))
    for sx in (-1, 1):
        x = sx * (W / 2 + 0.02)
        p.tube([(x, -0.24, 0.3), (x, -0.165, -0.82), (x, 0.36, -0.82), (x * 0.9, 0.42, -1.18)], 0.02, 'tube', 8)
        # the survival kit and oxygen boxes on the seat's sides, the armrests on top of them
        p.block((sx * 0.34, 0.06, -0.66), (0.12, 0.42, 0.24), 'green', batter=0.006); p.block((sx * 0.34, 0.06, -0.525), (0.1, 0.4, 0.03), 'pad2', batter=0.008)
        for y in (-0.08, 0.2): p.block((sx * 0.405, y, -0.66), (0.012, 0.03, 0.2), 'strap')
        p.slab((sx * 0.1, -0.196, -0.06), (sx * 0.12, -0.132, -0.70), 0.05, 0.004, 'strap', n=(0, 1, 0.1))
        p.block((sx * 0.13, 0.44, -1.17), (0.16, 0.2, 0.025), 'dark'); p.tube([(sx * 0.05, 0.5, -1.16), (sx * 0.05, 0.5, -1.07), (sx * 0.21, 0.5, -1.07), (sx * 0.21, 0.5, -1.16)], 0.008, 'strap', 6, False)
    p.slab((0, 0.36, -0.80), (0, 0.42, -1.16), W * 0.9, 0.03, 'dark', ribs=2, rib_mat='green', n=(0, -1, 0.1))
    # headrest, and the parachute container behind the shoulders
    p.block((0, -0.19, 0.06), (0.24, 0.05, 0.22), 'green', batter=0.012); p.block((0, -0.33, -0.1), (0.46, 0.2, 0.5), 'orange', batter=0.02)
    p.bar((-W / 2 - 0.02, -0.24, 0.3), (W / 2 + 0.02, -0.24, 0.3), 0.02, 'tube', 8)
    p.block((0, 0.04, -0.75), (0.08, 0.08, 0.018), 'steel')
    return p


if __name__ == '__main__':
    pieces = [apollo_couch(), apollo_frame(), controller('apollo_rhc', False), controller('apollo_thc', True), gemini_seat(), mercury_couch(), vostok_seat()]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'couch': 2048}, samples=24, ao_strength=0.8, ao_distance=0.3)
