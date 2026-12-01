# Launch Complex 34 as it stands today, the Apollo 1 memorial's setting, modelled and baked in Blender
# (js/chapters/era3_saturn.js, scene 'pad34'). Game coordinates (x east, y up, z south), the launch stand's middle
# at (0, 0, -22):
#   stand       the launch pedestal: four board-marked concrete legs, the deck with its round flame hole and steel
#               hold-down ring, cross ties, the access ladder in its cage, railings, conduits, rust
#   deflector   the steel flame deflector under it on its rails, and the rails running out
#   apron       the concrete apron in cast slabs with their joints, and the stubs of the old umbilical tower
#   python3 -I tools/blender/lc34.py     (writes models/sets/lc34.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'lc34.glb')
K.reset()
CZ = -22


def G(x, y, z): return (x, -z, y)


def concrete(name, c, stain=0.5):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(0.6, 6, 0.7).outputs['Fac'], 0.35, 'OVERLAY')
    col = m.mix(col, m.noise(14, 4, 0.8).outputs['Fac'], 0.18, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x3a352c)), m.ramp(m.noise(0.9, 7, 0.85).outputs['Fac'], [(0.5, 0), (0.85, stain)]))      # dark weather stains
    col = m.mix(col, m.rgb(srgb(0x7a4a2a)), m.ramp(m.noise(2.2, 5, 0.8).outputs['Fac'], [(0.66, 0), (0.9, stain * 0.5)]))  # rust bleeding through
    m.out(col, 0.95)


def steel(name, c, rust=0.6):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(3, 5).outputs['Fac'], 0.25, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x6a3a1e)), m.ramp(m.noise(4, 6, 0.8).outputs['Fac'], [(0.4, 0), (0.75, rust)]))
    col = m.mix(col, m.rgb(srgb(0x2e1c12)), m.ramp(m.noise(11, 4, 0.7).outputs['Fac'], [(0.6, 0), (0.9, rust * 0.6)]))
    m.out(col, 0.8)


concrete('conc', 0xa39d90); concrete('conc2', 0x979184); concrete('conc_dk', 0x6f6a60, 0.7); concrete('joint', 0x4a463e, 0.2); concrete('slab', 0x9c978b, 0.35); concrete('slab2', 0x8f8a7f, 0.35)
steel('steel', 0x70685c); steel('rust', 0x6a4028, 0.9); steel('plate', 0x4c4a46, 0.5); steel('yellow', 0xb0902a, 0.5); steel('rail', 0x3a3632, 0.7)


class P(Piece):
    def gbox(self, c, s, mat, **kw): self.box((c[0], -c[2], c[1] - s[1] / 2), (s[0], s[2], s[1]), mat, bottom=True, **kw)

    def gquad(self, pts, mat, face):
        q = [Vector(G(*p)) for p in pts]; n = (q[1] - q[0]).cross(q[2] - q[0]); c = sum(q, Vector()) / len(q)
        if n.dot(Vector(face)) < 0: q = q[::-1]
        self.poly([tuple(v) for v in q], mat)

    def gbar(self, a, b, r, mat, segs=8):
        a, b = Vector(G(*a)), Vector(G(*b)); d = b - a
        self.cyl(tuple(a), r, d.length, mat, segs=segs, axis=tuple(d))


def stand():
    p = P('stand', 'stand')
    # legs: cast in lifts (each lift a hair narrower, a dark joint between), chamfered feet, steel corner guards
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 4.6, CZ + sz * 4.6
            p.gbox((x, 0.3, z), (4.0, 0.6, 4.0), 'conc_dk', batter=0.12)
            for i in range(6):
                y0 = 0.6 + i * 1.1
                p.gbox((x, y0 + 0.54, z), (3.4 - (i % 2) * 0.03, 1.08, 3.4 - (i % 2) * 0.03), 'conc' if i % 2 else 'conc2'); p.gbox((x, y0 + 1.09, z), (3.36, 0.03, 3.36), 'joint')
            for cx in (-1, 1):
                for cz in (-1, 1): p.gbox((x + cx * 1.69, 1.4, z + cz * 1.69), (0.1, 1.6, 0.1), 'rust')
            # a conduit down the outer face with its clamps, and a junction box
            p.gbar((x + sx * 1.74, 0.6, z + sz * 0.6), (x + sx * 1.74, 7.2, z + sz * 0.6), 0.05, 'rust', 8)
            for y in (1.5, 3.2, 4.9, 6.6): p.gbox((x + sx * 1.74, y, z + sz * 0.6), (0.06, 0.08, 0.22), 'plate')
            p.gbox((x + sx * 1.76, 1.5, z - sz * 0.5), (0.12, 0.5, 0.4), 'plate')
    # cross ties between the legs at mid height (east and west sides), haunched
    for sx in (-1, 1):
        p.gbox((sx * 4.6, 4.3, CZ), (1.6, 1.3, 5.8), 'conc2'); p.gbox((sx * 4.6, 3.55, CZ), (1.2, 0.2, 5.8), 'conc_dk')
    # the deck: a thick slab with the round hole. Top and underside as rings of quads from the hole to the square
    Y0, Y1, R0, HW = 7.2, 9.6, 2.9, 6.6
    n = 48
    def sq(a):
        c, s = math.cos(a), math.sin(a); k = HW / max(abs(c), abs(s)); return (c * k, s * k)
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        c0, c1 = (math.cos(a0) * R0, math.sin(a0) * R0), (math.cos(a1) * R0, math.sin(a1) * R0); s0, s1 = sq(a0), sq(a1)
        mid = ((c0[0] + s0[0]) / 2, (c0[1] + s0[1]) / 2), ((c1[0] + s1[0]) / 2, (c1[1] + s1[1]) / 2)
        for (i0, i1, o0, o1, mat) in ((c0, c1, mid[0], mid[1], 'conc_dk'), (mid[0], mid[1], s0, s1, 'conc' if (i // 6) % 2 else 'conc2')):
            p.gquad([(i0[0], Y1, CZ + i0[1]), (i1[0], Y1, CZ + i1[1]), (o1[0], Y1, CZ + o1[1]), (o0[0], Y1, CZ + o0[1])], mat, (0, 0, 1))
            p.gquad([(i0[0], Y0, CZ + i0[1]), (i1[0], Y0, CZ + i1[1]), (o1[0], Y0, CZ + o1[1]), (o0[0], Y0, CZ + o0[1])], 'conc_dk', (0, 0, -1))
        m = ((c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2)
        p.gquad([(c0[0], Y0, CZ + c0[1]), (c1[0], Y0, CZ + c1[1]), (c1[0], Y1, CZ + c1[1]), (c0[0], Y1, CZ + c0[1])], 'plate', G(-m[0], 0, -m[1]))      # the hole's scorched steel liner
    for (a, b, nrm) in (((-HW, -HW), (HW, -HW), (0, 0, -1)), ((HW, -HW), (HW, HW), (1, 0, 0)), ((HW, HW), (-HW, HW), (0, 0, 1)), ((-HW, HW), (-HW, -HW), (-1, 0, 0))):
        for j in range(6):
            t0, t1 = j / 6, (j + 1) / 6; x0, z0 = a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0; x1, z1 = a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1
            for (y0, y1, mat) in ((Y0, Y0 + 1.15, 'conc2' if j % 2 else 'conc'), (Y0 + 1.15, Y0 + 1.2, 'joint'), (Y0 + 1.2, Y1, 'conc' if j % 2 else 'conc2')):
                p.gquad([(x0, y0, CZ + z0), (x1, y0, CZ + z1), (x1, y1, CZ + z1), (x0, y1, CZ + z0)], mat, G(*nrm))
    # the steel hold-down ring round the hole, its bolts, and the eight hold-down arm bases
    ring = [(R0 + 0.02, 0), (R0 + 0.02, 0.3), (R0 + 0.5, 0.3), (R0 + 0.62, 0.12), (R0 + 0.62, 0)]
    p.lathe(G(0, Y1, CZ), ring, 'plate', segs=48)
    for i in range(36):
        a = 2 * math.pi * i / 36; p.cyl(G(math.cos(a) * (R0 + 0.3), Y1 + 0.3, CZ + math.sin(a) * (R0 + 0.3)), 0.05, 0.07, 'rust', segs=6)
    for i in range(8):
        a = 2 * math.pi * (i + 0.5) / 8; x, z = math.cos(a) * (R0 + 1.25), math.sin(a) * (R0 + 1.25)
        p.gbox((x, Y1 + 0.3, CZ + z), (0.9, 0.6, 0.9), 'plate', rot=-a, batter=0.12); p.gbox((x, Y1 + 0.75, CZ + z), (0.34, 0.3, 0.6), 'rust', rot=-a)
    # the railing round the deck's edge (two sides have lost some), and the stencil band the game letters
    for (a, b, skip) in (((-HW, -HW), (HW, -HW), ()), ((HW, -HW), (HW, HW), (3, 4)), ((HW, HW), (-HW, HW), ()), ((-HW, HW), (-HW, -HW), (6,))):
        L = 2 * HW; npost = 10
        for j in range(npost + 1):
            t = j / npost; x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            if j in skip: continue
            p.gbar((x * 0.985, Y1, CZ + z * 0.985), (x * 0.985, Y1 + 1.05, CZ + z * 0.985), 0.035, 'yellow', 6)
            if j < npost and (j + 1) not in skip:
                t1 = (j + 1) / npost; x1, z1 = a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1
                for hh in (0.55, 1.05): p.gbar((x * 0.985, Y1 + hh, CZ + z * 0.985), (x1 * 0.985, Y1 + hh, CZ + z1 * 0.985), 0.028, 'yellow', 6)
    # the access ladder up the south-east leg in its safety cage, to a landing bracket under the deck
    lx, lz = 4.6 + 1.78, CZ + 4.6 + 0.9
    for dz in (-0.22, 0.22): p.gbar((lx, 0.2, lz + dz), (lx, Y1 + 1.0, lz + dz), 0.03, 'rust', 6)
    for i in range(34): p.gbar((lx, 0.5 + i * 0.3, lz - 0.22), (lx, 0.5 + i * 0.3, lz + 0.22), 0.016, 'rust', 5)
    for i in range(9):
        y = 2.6 + i * 0.85; pts = [(lx, y, lz - 0.3), (lx + 0.3, y, lz - 0.36), (lx + 0.62, y, lz - 0.2), (lx + 0.7, y, lz), (lx + 0.62, y, lz + 0.2), (lx + 0.3, y, lz + 0.36), (lx, y, lz + 0.3)]
        for a, b in zip(pts, pts[1:]): p.gbar(a, b, 0.018, 'rust', 5)
    for (dx, dz) in ((0.3, -0.36), (0.7, 0), (0.3, 0.36)): p.gbar((lx + dx, 2.6, lz + dz), (lx + dx, 9.4, lz + dz), 0.012, 'rust', 5)
    return p


def deflector():
    p = P('deflector', 'defl')
    # the wedge: two sloping plate faces meeting at a ridge, ribbed, on a wheeled frame; rails out to the north
    W, L, H = 5.6, 9.0, 3.3
    for sx in (-1, 1):
        for j in range(6):
            z0, z1 = CZ - L / 2 + j * L / 6, CZ - L / 2 + (j + 1) * L / 6
            p.gquad([(0, H + 0.3, z0), (0, H + 0.3, z1), (sx * W / 2, 0.5, z1), (sx * W / 2, 0.5, z0)], 'plate' if j % 2 else 'rust', G(sx, 0.8, 0))
            p.gbar((sx * 0.1, H + 0.32, z0), (sx * (W / 2 + 0.02), 0.55, z0), 0.06, 'rust', 6)
        p.gbar((sx * (W / 2 + 0.02), 0.55, CZ - L / 2), (sx * (W / 2 + 0.02), 0.55, CZ + L / 2), 0.07, 'rust', 6)
        for zz in (-L / 2, L / 2):
            p.gquad([(0, H + 0.3, CZ + zz), (sx * W / 2, 0.5, CZ + zz), (0, 0.5, CZ + zz)] + [(0, 0.5, CZ + zz)], 'plate', G(0, 0, zz))
        p.gbox((sx * 2.2, 0.36, CZ), (0.5, 0.28, L + 0.4), 'plate')
        for zz in (-3.4, -1.1, 1.1, 3.4): p.gbar((sx * 2.2 - 0.14, 0.24, CZ + zz), (sx * 2.2 + 0.14, 0.24, CZ + zz), 0.24, 'rail', 12)
        # the rail and its ties
        p.gbox((sx * 2.2, 0.07, CZ - 14), (0.14, 0.14, 46), 'rail')
    p.gbar((0, H + 0.34, CZ - L / 2), (0, H + 0.34, CZ + L / 2), 0.09, 'rust', 8)
    for i in range(30): p.gbox((0, 0.03, CZ + 8 - i * 1.5), (5.2, 0.06, 0.3), 'conc_dk')
    return p


def apron():
    p = P('apron', 'apron')
    # cast slabs 7 x 8 m, each a touch different and a hair apart, sunk joints between; a few are cracked darker
    for i in range(10):
        for j in range(8):
            x, z = -35 + i * 7 + 3.5, -24 - 32 + j * 8 + 4
            p.gbox((x, 0.125 + ((i * 7 + j * 3) % 3) * 0.006, z), (6.9, 0.25, 7.9), 'slab' if (i + j) % 2 else 'slab2')
    p.gbox((0, 0.09, -24), (70, 0.18, 64), 'joint')
    # the stubs of the umbilical tower: cut-off H columns on bolted base plates, and its concrete footing
    p.gbox((-21, 0.5, -36), (9, 0.5, 11), 'conc_dk', batter=0.2)
    for (x, z, h) in ((-18, -32, 4.5), (-18, -40, 3.0), (-24, -32, 5.5), (-24, -40, 2.5)):
        p.gbox((x, 0.8, z), (1.1, 0.08, 1.1), 'plate')
        for (dx, dz) in ((-0.42, -0.42), (0.42, -0.42), (-0.42, 0.42), (0.42, 0.42)): p.cyl(G(x + dx, 0.84, z + dz), 0.05, 0.1, 'rust', segs=6)
        p.gbox((x, 0.84 + h / 2, z), (0.06, h, 0.6), 'rust'); p.gbox((x - 0.3, 0.84 + h / 2, z), (0.04, h, 0.6), 'rust', rot=math.pi / 2); p.gbox((x + 0.3, 0.84 + h / 2, z), (0.04, h, 0.6), 'rust', rot=math.pi / 2)
    for (a, b) in (((-18, 3.2, -32), (-24, 4.6, -32)), ((-18, 2.4, -40), (-18, 3.8, -32)), ((-24, 2.0, -40), (-24, 4.9, -32))): p.gbar(a, b, 0.09, 'rust', 6)
    # a low blast wall with embedded plates, a cable trench with its lids (two missing)
    p.gbox((-20, 0.85, -27.5), (9, 1.2, 0.5), 'conc2', batter=0.04); p.gbox((-20, 1.47, -27.5), (9.1, 0.06, 0.6), 'conc_dk')
    for i in range(14):
        if i in (4, 9): continue
        p.gbox((12 + i * 1.02, 0.27, -8), (1.0, 0.05, 0.9), 'plate' if i % 3 else 'rust')
    return p


if __name__ == '__main__':
    pieces = [stand(), deflector(), apron()]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'stand': 2048, 'defl': 1024, 'apron': 2048}, samples=24, ao_strength=0.8, ao_distance=3.0)
