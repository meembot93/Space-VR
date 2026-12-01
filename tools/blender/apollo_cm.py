# The Apollo Command Module as it comes home, and its parachutes, modelled and baked in Blender (js/era3/cm.js).
# Blender axes, z up; the origin is the middle of the capsule's widest ring (where the Service Module was), so the
# heat shield bulges below z = 0 and the cone rises above it, as in the CSM model it replaces in the return scenes.
#   cm            the capsule after re-entry: the closed, charred heat shield with its compression pads; the cone in
#                 rows of scorched tape strips; the hatch with its window, handle and hinges; the two rendezvous and
#                 two side windows; the thruster ports; the umbilical scar; vents, antennas, handholds; the open
#                 forward compartment at the top (parachute bays, mortar tubes, the tunnel hatch, the recovery loop)
#   cm_far        the same in a few hundred triangles, for when it is small in the sky (LOD)
#   cm_bags       the three uprighting bags inflated at the top;  cm_collar: the swimmers' flotation collar
#   chute_main    one ringsail main parachute: orange and white gores, ring slots near the crown, lines to a point
#                 (origin: where the lines meet; canopy radius 1, scale it in the game)
#   chute_drogue  a conical ribbon drogue the same way
#   cm_new        the same capsule brand new (bright tape, the apex cover on) with the side hatch's opening cut through
#                 the hull, for the clean room;  cm_door: its hatch (x across, y up the slope, z outward in the game)
#   python3 -I tools/blender/apollo_cm.py     (writes models/sets/apollo_cm.glb)
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'apollo_cm.glb')
K.reset()
random.seed(8)


def mat(name, c, var=0.2, rough=0.6, soot=0.0, sootc=0x1a1410):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(5, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(40, 3, 0.7).outputs['Fac'], 0.1, 'OVERLAY')
    if soot: col = m.mix(col, m.rgb(srgb(sootc)), m.ramp(m.noise(2.4, 6, 0.8).outputs['Fac'], [(0.35, 0), (0.8, soot)]))
    m.out(col, rough)


# the cone's tape strips, from still-silver through gold and brown to burnt black
mat('tape0', 0xb9b3a2, 0.2, 0.35, 0.35); mat('tape1', 0xa48a5c, 0.25, 0.4, 0.5); mat('tape2', 0x7a5c38, 0.25, 0.5, 0.6); mat('tape3', 0x4c3a28, 0.3, 0.6, 0.7); mat('tape4', 0x2a211a, 0.3, 0.7, 0.6)
mat('lap', 0x1c1612, 0.2, 0.7); mat('shield', 0x3c2e22, 0.35, 0.9, 0.8, 0x0e0b09); mat('shield2', 0x54402c, 0.35, 0.9, 0.8, 0x0e0b09); mat('shield3', 0x241c16, 0.3, 0.95, 0.5, 0x080706)
mat('alu', 0x9a9c98, 0.2, 0.4, 0.45); mat('dark', 0x16171a, 0.1, 0.5); mat('glass', 0x0a1018, 0.05, 0.08); mat('steel', 0xc2c4c2, 0.15, 0.3, 0.3); mat('pad', 0x8a7458, 0.25, 0.9, 0.6)
mat('white', 0xdedcd2, 0.15, 0.8, 0.25); mat('orange', 0xe06a1c, 0.15, 0.8); mat('orange2', 0xc85a14, 0.15, 0.8); mat('cloth', 0xf0ece0, 0.1, 0.85); mat('cloth2', 0xe4dfd0, 0.1, 0.85); mat('line', 0xd9d4c4, 0.1, 0.9)
mat('yellow', 0xd8b020, 0.15, 0.7); mat('green', 0x8ac83a, 0.2, 0.8)

# the same capsule brand new, as it stands in the clean room: bright tape, tan ablator, clean metal
mat('kap0', 0xd6d8d6, 0.12, 0.24); mat('kap1', 0xc2c6c8, 0.12, 0.26); mat('kap2', 0xaeb2b6, 0.12, 0.3); mat('kaplap', 0x8c9094, 0.1, 0.32)
mat('abl', 0xb49c78, 0.2, 0.85); mat('abl2', 0xa68e6a, 0.2, 0.85); mat('alun', 0xb6b8b6, 0.12, 0.35); mat('steeln', 0xd0d2d0, 0.1, 0.28); mat('red', 0xb02a20, 0.1, 0.6)
NEW = {'tape0': 'kap0', 'tape1': 'kap1', 'tape2': 'kap0', 'tape3': 'kap1', 'tape4': 'kap2', 'lap': 'kaplap', 'shield': 'abl', 'shield2': 'abl2', 'shield3': 'abl',
       'alu': 'alun', 'steel': 'steeln', 'pad': 'abl2'}

RB, RT, ZT = 1.93, 0.62, 2.2          # the cone: radius at the shoulder (z 0.12), at its top (z ZT)
Z0 = 0.12


def Rc(z): return RB + (RT - RB) * (z - Z0) / (ZT - Z0)
KS = (RT - RB) / (ZT - Z0); QS = math.sqrt(1 + KS * KS)


class C(Piece):
    rm = {}
    def poly(self, pts, m): return Piece.poly(self, pts, self.rm.get(m, m))
    def cyl(self, c, r, h, m, **kw): return Piece.cyl(self, c, r, h, self.rm.get(m, m), **kw)

    def on(self, a, z, lift=0.0):
        """a point on the cone at angle a (deg, 0 = the hatch side, +y) and height z, `lift` out along the normal"""
        ar = math.radians(a); r = Rc(z)
        n = Vector((math.sin(ar), math.cos(ar), -KS)) / QS
        return Vector((r * math.sin(ar), r * math.cos(ar), z)) + n * lift

    def frame(self, a, z):
        ar = math.radians(a)
        n = Vector((math.sin(ar), math.cos(ar), -KS)) / QS; t = Vector((math.cos(ar), -math.sin(ar), 0)); s = n.cross(t)   # s: up the slope
        if s.z < 0: s = -s
        return n, t, s

    def quad(self, pts, m, out):
        q = [Vector(p) for p in pts]; n = (q[1] - q[0]).cross(q[2] - q[0])
        if n.dot(Vector(out)) < 0: q = q[::-1]
        self.poly([tuple(v) for v in q], m)

    def obox(self, c, ex, ey, ez, m):
        """a box: centre c and three half-extent vectors"""
        c = Vector(c); P = [c + ex * i + ey * j + ez * k for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
        for idx, o in (((0, 1, 3, 2), -ex), ((4, 5, 7, 6), ex), ((0, 1, 5, 4), -ey), ((2, 3, 7, 6), ey), ((0, 2, 6, 4), -ez), ((1, 3, 7, 5), ez)): self.quad([P[i] for i in idx], m, o)

    def sbox(self, a, z, w, h, d, m, lift=0.0):
        """a box lying on the cone: w round it, h up the slope, d deep (standing out by d + lift)"""
        n, t, s = self.frame(a, z); self.obox(self.on(a, z, lift + d / 2), t * w / 2, s * h / 2, n * d / 2, m)

    def port(self, a, z, r, depth=0.05, ring='alu', inner='dark', segs=12, tilt=None):
        """a round port let into the skin: a raised ring and a dark throat"""
        n, t, s = self.frame(a, z); ax = (n + (tilt or Vector())).normalized()
        self.cyl(tuple(self.on(a, z, -depth)), r * 1.25, depth + 0.012, ring, segs=segs, axis=tuple(ax)); self.cyl(tuple(self.on(a, z, -depth + 0.004)), r, depth + 0.012, inner, segs=segs, axis=tuple(ax))

    def bar(self, a, b, r, m, segs=6):
        a, b = Vector(a), Vector(b); d = b - a
        self.cyl(tuple(a), r, d.length, m, segs=segs, axis=tuple(d))


def char(a, z):
    """how burnt the cone is here: more on the windward side (a = 180) and low down, streaked"""
    w = 0.5 - 0.5 * math.cos(math.radians(a - 180)); low = 1 - (z - Z0) / (ZT - Z0)
    return 0.9 * w + 0.8 * low * low + 0.5 * math.sin(math.radians(a) * 7 + z * 3) * 0.3 + random.uniform(-0.45, 0.45)


HW, HH = 0.74, 0.86      # the side hatch


def cm(far=False, new=False):
    """the capsule home from the Moon (cm, cm_far); or, new=True, brand new with its side hatch's opening cut through (cm_new)"""
    p = C('cm_far' if far else 'cm_new' if new else 'cm', 'cmn' if new else 'cm')
    if new: p.rm = NEW
    HZ = 0.75 if new else 0.95
    def hole(a, z, grow=1.0):
        u = math.radians((a + 180) % 360 - 180) * Rc(z) / (HW / 2 * grow); v = (z - HZ) * QS / (HH / 2 * grow)
        return new and abs(u) ** 4.4 + abs(v) ** 4.4 < 1
    NA = 24 if far else 96
    # ---- the heat shield: a shallow spherical bowl, in rings of ablator tiles, darkest at the middle and the windward edge
    RS, DEP = 1.83, 0.5
    def sh(r): return -0.12 - DEP * (1 - (r / RS) ** 2) * 0.76 - 0.0
    rings = [0.0, 0.5, 1.0, 1.45, RS] if far else [0.0, 0.2, 0.42, 0.66, 0.9, 1.14, 1.36, 1.56, 1.72, RS]
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(NA):
            a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
            if r0 == 0: pts = [(0, 0, sh(0)), (r1 * math.sin(a1), r1 * math.cos(a1), sh(r1)), (r1 * math.sin(a0), r1 * math.cos(a0), sh(r1))]
            else: pts = [(r0 * math.sin(a0), r0 * math.cos(a0), sh(r0)), (r0 * math.sin(a1), r0 * math.cos(a1), sh(r0)), (r1 * math.sin(a1), r1 * math.cos(a1), sh(r1)), (r1 * math.sin(a0), r1 * math.cos(a0), sh(r1))]
            m = 'shield3' if (i < 2 or random.random() < 0.25) else ('shield', 'shield2')[(i + j // (2 if far else 6)) % 2]
            p.quad(pts, m, (0, 0, -1))
    # the shoulder: a rounded corner up to the widest ring, then in to the cone's foot
    sp = [(RS, sh(RS)), (1.9, -0.07), (1.95, -0.01), (1.956, 0.05), (RB, Z0)]
    for (r0, z0), (r1, z1) in zip(sp, sp[1:]):
        for j in range(NA):
            a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
            p.quad([(r0 * math.sin(a0), r0 * math.cos(a0), z0), (r0 * math.sin(a1), r0 * math.cos(a1), z0), (r1 * math.sin(a1), r1 * math.cos(a1), z1), (r1 * math.sin(a0), r1 * math.cos(a0), z1)], 'shield' if j % 2 else 'shield2', (math.sin(a0), math.cos(a0), -0.3))
    # ---- the cone: rows of tape strips, each strip its own shade of scorch, every row lapped over the one below
    rows = 6 if far else 22
    for i in range(rows):
        z0, z1 = Z0 + (ZT - Z0) * i / rows, Z0 + (ZT - Z0) * (i + 1) / rows
        strip = 1 if far else 3; off = (i * 2) % strip
        for j in range(NA):
            a0, a1 = 360 * j / NA, 360 * (j + 1) / NA
            sid = (j + off) // strip
            if hole((a0 + a1) / 2, (z0 + z1) / 2, 1.12): continue
            random.seed(i * 1000 + sid); c = char((sid * strip + strip / 2) * 360 / NA, (z0 + z1) / 2)
            if new: c = random.uniform(0, 0.9)
            m = 'tape0' if c < 0.25 else 'tape1' if c < 0.6 else 'tape2' if c < 0.95 else 'tape3' if c < 1.35 else 'tape4'
            lift = 0.0 if far else 0.004 * ((i + sid) % 2)
            p.quad([p.on(a0, z0, lift), p.on(a1, z0, lift), p.on(a1, z1, lift), p.on(a0, z1, lift)], m, (math.sin(math.radians(a0)), math.cos(math.radians(a0)), 0.3))
            if not far and (j + off) % strip == 0: p.quad([p.on(a0 - 0.12, z0, 0.006), p.on(a0 + 0.12, z0, 0.006), p.on(a0 + 0.12, z1, 0.006), p.on(a0 - 0.12, z1, 0.006)], 'lap', p.frame(a0, z0)[0])
        if not far:
            for j in range(NA):
                a0, a1 = 360 * j / NA, 360 * (j + 1) / NA
                if hole((a0 + a1) / 2, z1, 1.12): continue
                p.quad([p.on(a0, z1 - 0.008, 0.007), p.on(a1, z1 - 0.008, 0.007), p.on(a1, z1 + 0.004, 0.003), p.on(a0, z1 + 0.004, 0.003)], 'lap', p.frame(a0, z1)[0])
    random.seed(8)
    if not new:
        # ---- the forward compartment, its cover gone: a short drum with the parachute bays open round the tunnel
        ZD = ZT + 0.42
        drum = [(RT, ZT), (RT, ZD)]
        for j in range(NA):
            a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
            p.quad([(RT * math.sin(a0), RT * math.cos(a0), ZT), (RT * math.sin(a1), RT * math.cos(a1), ZT), (RT * math.sin(a1), RT * math.cos(a1), ZD), (RT * math.sin(a0), RT * math.cos(a0), ZD)], 'alu' if (j // (1 if far else 4)) % 2 else 'tape2', (math.sin(a0), math.cos(a0), 0))
            p.quad([(RT * math.sin(a0), RT * math.cos(a0), ZD), (RT * math.sin(a1), RT * math.cos(a1), ZD), (0.36 * math.sin(a1), 0.36 * math.cos(a1), ZD - 0.2), (0.36 * math.sin(a0), 0.36 * math.cos(a0), ZD - 0.2)], 'dark', (0, 0, 1))
        p.cyl((0, 0, ZD - 0.22), 0.36, 0.5, 'alu', segs=12 if far else 28); p.cyl((0, 0, ZD + 0.28), 0.3, 0.012, 'dark', segs=12 if far else 24)
        if far: return p
        for i in range(12): a = 2 * math.pi * i / 12; p.cyl((0.33 * math.sin(a), 0.33 * math.cos(a), ZD + 0.28), 0.018, 0.02, 'steel', segs=6)
        for i in range(4):        # the bay walls, and in the bays: mortar tubes, the bags' canisters, the beacon light and antennas
            a = math.pi / 4 + i * math.pi / 2; ex = Vector((math.sin(a), math.cos(a), 0)); ey = Vector((math.cos(a), -math.sin(a), 0))
            p.obox(ex * 0.48 + Vector((0, 0, ZD - 0.08)), ex * 0.13, ey * 0.012, Vector((0, 0, 0.12)), 'alu')
        for a, r, h, m in ((0, 0.085, 0.3, 'steel'), (180, 0.085, 0.3, 'steel'), (62, 0.05, 0.22, 'alu'), (118, 0.05, 0.22, 'alu'), (242, 0.05, 0.22, 'alu'), (298, 0.1, 0.16, 'white'), (90, 0.1, 0.16, 'white'), (270, 0.1, 0.16, 'white')):
            ar = math.radians(a); p.cyl((0.49 * math.sin(ar), 0.49 * math.cos(ar), ZD - 0.2), r, h, m, segs=12); p.cyl((0.49 * math.sin(ar), 0.49 * math.cos(ar), ZD - 0.2 + h), r * 0.8, 0.008, 'dark', segs=12)
        for a in (30, 150):   # the recovery antennas, sprung up, and the flashing beacon
            ar = math.radians(a); b = Vector((0.5 * math.sin(ar), 0.5 * math.cos(ar), ZD - 0.05)); p.bar(b, b + Vector((0.12 * math.sin(ar), 0.12 * math.cos(ar), 0.55)), 0.008, 'steel', 5)
        p.cyl((0.5 * math.sin(4.0), 0.5 * math.cos(4.0), ZD - 0.05), 0.035, 0.1, 'white', segs=8)
        # the recovery loop and the parachute riser fitting on the tunnel's rim
        for i in range(10):
            t0, t1 = math.pi * i / 10, math.pi * (i + 1) / 10
            p.bar((0.2 * math.cos(t0), 0, ZD + 0.28 + 0.2 * math.sin(t0)), (0.2 * math.cos(t1), 0, ZD + 0.28 + 0.2 * math.sin(t1)), 0.016, 'steel', 6)
    else:   # the apex cover still on: the forward heat shield, in the same tape, with its seam and the docking ring's cap
        prof = [(RT, ZT), (0.52, ZT + 0.3), (0.36, ZT + 0.58), (0.3, ZT + 0.66), (0.22, ZT + 0.7), (0.0, ZT + 0.7)]
        for k, ((r0, z0), (r1, z1)) in enumerate(zip(prof, prof[1:])):
            for j in range(NA):
                a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
                pts = [(r0 * math.sin(a0), r0 * math.cos(a0), z0), (r0 * math.sin(a1), r0 * math.cos(a1), z0), (r1 * math.sin(a1), r1 * math.cos(a1), z1), (r1 * math.sin(a0), r1 * math.cos(a0), z1)]
                p.quad(pts[:3] if r1 == 0 else pts, ('tape0', 'tape1')[(j // 3 + k) % 2] if k < 3 else 'alu', (math.sin(a0), math.cos(a0), 0.6))
        for j in range(NA):
            a0, a1 = 2 * math.pi * j / NA, 2 * math.pi * (j + 1) / NA
            p.quad([((RT + 0.006) * math.sin(a0), (RT + 0.006) * math.cos(a0), ZT - 0.012), ((RT + 0.006) * math.sin(a1), (RT + 0.006) * math.cos(a1), ZT - 0.012), ((RT + 0.004) * math.sin(a1), (RT + 0.004) * math.cos(a1), ZT + 0.014), ((RT + 0.004) * math.sin(a0), (RT + 0.004) * math.cos(a0), ZT + 0.014)], 'lap', (math.sin(a0), math.cos(a0), 0))
    # ---- the hatch (a = 0): a raised rim with rounded corners, the window, the handle's recess, hinges, bolts
    n0, t0, s0 = p.frame(0, HZ)
    def hpt(u, v, lift): return p.on(0, HZ, lift) + t0 * u + s0 * v
    N = 40
    def rr(i, g):
        t = 2 * math.pi * i / N; cu, sv = math.cos(t), math.sin(t)
        return math.copysign(abs(cu) ** 0.45, cu) * HW / 2 * g, math.copysign(abs(sv) ** 0.45, sv) * HH / 2 * g
    if not new:
        for i in range(N):
            (u0, v0), (u1, v1) = rr(i, 1.0), rr(i + 1, 1.0); (U0, V0), (U1, V1) = rr(i, 1.09), rr(i + 1, 1.09)
            p.quad([hpt(u0, v0, 0.03), hpt(u1, v1, 0.03), hpt(U1, V1, 0.03), hpt(U0, V0, 0.03)], 'alu', n0); p.quad([hpt(U0, V0, 0.03), hpt(U1, V1, 0.03), hpt(U1, V1, 0.0), hpt(U0, V0, 0.0)], 'alu', n0 + Vector((U0, 0, V0)).normalized())
            p.quad([hpt(u0, v0, 0.03), hpt(u1, v1, 0.03), hpt(u1 * 0.96, v1 * 0.96, 0.012), hpt(u0 * 0.96, v0 * 0.96, 0.012)], 'dark', n0)
            p.quad([hpt(0, 0, 0.016), hpt(u0 * 0.96, v0 * 0.96, 0.016), hpt(u1 * 0.96, v1 * 0.96, 0.016)], 'tape1' if i % 5 else 'tape2', n0)
            if i % 2 == 0: b = hpt(*rr(i, 1.045), 0.03); p.cyl(tuple(b), 0.012, 0.008, 'steel', segs=6, axis=tuple(n0))
        p.cyl(tuple(hpt(0, 0.14, 0.012)), 0.15, 0.022, 'alu', segs=20, axis=tuple(n0)); p.cyl(tuple(hpt(0, 0.14, 0.014)), 0.115, 0.024, 'glass', segs=20, axis=tuple(n0))
        p.obox(hpt(0.17, -0.2, 0.02), t0 * 0.1, s0 * 0.05, n0 * 0.01, 'dark'); p.bar(hpt(0.1, -0.2, 0.035), hpt(0.24, -0.2, 0.035), 0.012, 'steel')
        for v in (-0.26, 0.26): p.obox(hpt(-HW / 2 - 0.05, v, 0.03), t0 * 0.05, s0 * 0.06, n0 * 0.025, 'alu')
        for u in (-0.2, 0.2): p.bar(hpt(u, HH / 2 + 0.14, 0.05), hpt(u + 0.16 * (1 if u > 0 else -1), HH / 2 + 0.14, 0.05), 0.012, 'yellow'); p.bar(hpt(u, HH / 2 + 0.14, 0.0), hpt(u, HH / 2 + 0.14, 0.05), 0.01, 'yellow')
    else:   # the opening: a broad machined rim round it, the tunnel through the hull's thickness, the seal, the latch sockets
        DEPTH = 0.27
        for i in range(N):
            (u0, v0), (u1, v1) = rr(i, 1.0), rr(i + 1, 1.0); (U0, V0), (U1, V1) = rr(i, 1.36), rr(i + 1, 1.36); (W0, X0), (W1, X1) = rr(i, 1.4), rr(i + 1, 1.4)
            p.quad([hpt(u0, v0, 0.016), hpt(u1, v1, 0.016), hpt(U1, V1, 0.016), hpt(U0, V0, 0.016)], 'alu', n0)
            p.quad([hpt(U0, V0, 0.016), hpt(U1, V1, 0.016), hpt(W1, X1, -0.13), hpt(W0, X0, -0.13)], 'alu', n0 + (t0 * U0 + s0 * V0).normalized())
            p.quad([hpt(u0, v0, 0.016), hpt(u1, v1, 0.016), hpt(u1, v1, -DEPTH), hpt(u0, v0, -DEPTH)], 'alu', -(t0 * u0 + s0 * v0))
            p.quad([hpt(u0 * 1.05, v0 * 1.05, 0.019), hpt(u1 * 1.05, v1 * 1.05, 0.019), hpt(u1 * 1.11, v1 * 1.11, 0.019), hpt(u0 * 1.11, v0 * 1.11, 0.019)], 'dark', n0)   # the seal
            if i % 2 == 0: b = hpt(*rr(i, 1.25), 0.016); p.cyl(tuple(b), 0.012, 0.008, 'steel', segs=6, axis=tuple(n0))
            if i % 5 == 2: (lu, lv) = rr(i, 0.96); p.obox(hpt(lu, lv, -0.06), t0 * 0.025, s0 * 0.025, n0 * 0.03, 'dark')                                             # latch sockets
        for u in (-0.2, 0.2): p.bar(hpt(u, HH / 2 + 0.2, 0.05), hpt(u + 0.16 * (1 if u > 0 else -1), HH / 2 + 0.2, 0.05), 0.012, 'yellow'); p.bar(hpt(u, HH / 2 + 0.2, -0.02), hpt(u, HH / 2 + 0.2, 0.05), 0.01, 'yellow')
    # ---- windows: two rendezvous windows (forward-facing, deep-set, either side of the hatch) and two square side ones
    for a in (-38, 38):
        n, t, s = p.frame(a, 1.45); c = p.on(a, 1.45, 0.0)
        p.obox(c + n * 0.02, t * 0.13, s * 0.2, n * 0.02, 'alu'); p.obox(c + n * 0.035, t * 0.085, s * 0.15, n * 0.012, 'glass'); p.obox(c + n * 0.04 + s * 0.2, t * 0.14, s * 0.02, n * 0.04, 'alu')
    for a in (-78, 78):
        n, t, s = p.frame(a, 0.95); c = p.on(a, 0.95, 0.0)
        p.obox(c + n * 0.02, t * 0.19, s * 0.19, n * 0.02, 'alu'); p.obox(c + n * 0.035, t * 0.15, s * 0.15, n * 0.012, 'glass')
        for (du, dv) in ((-1, -1), (1, -1), (-1, 1), (1, 1)): p.cyl(tuple(c + t * du * 0.17 + s * dv * 0.17 + n * 0.04), 0.012, 0.006, 'steel', segs=6, axis=tuple(n))
    # ---- thrusters: pitch pairs top and bottom, yaw pairs at the sides, roll pairs low down, each in its scorched ring
    for (a, z) in ((180, 1.75), (176, 0.45), (184, 0.45), (0, 1.9), (90, 1.5), (270, 1.5), (86, 0.5), (94, 0.5), (266, 0.5), (274, 0.5)):
        p.port(a, z, 0.06, 0.06); n, t, s = p.frame(a, z); p.cyl(tuple(p.on(a, z, 0.002)), 0.11, 0.004, 'tape4', segs=14, axis=tuple(n))
    for (a, z) in ((140, 0.5), (220, 0.5), (40, 0.42), (320, 0.42)): p.port(a, z, 0.045, 0.05, tilt=p.frame(a, z)[1] * (0.8 if a < 180 else -0.8)); p.port(a + 6, z, 0.045, 0.05, tilt=p.frame(a, z)[1] * (-0.8 if a < 180 else 0.8))
    # the umbilical's scar at the foot (a = 180), the steam and air vents, the flush antennas, the sea anchor ring
    p.sbox(180, 0.3, 0.34, 0.22, 0.025, 'alu'); p.sbox(180, 0.3, 0.28, 0.16, 0.035, 'dark')
    for u in (-0.09, -0.03, 0.03, 0.09): n, t, s = p.frame(180, 0.3); p.cyl(tuple(p.on(180, 0.3, 0.035) + t * u), 0.02, 0.012, 'steel', segs=8, axis=tuple(n))
    for (a, z, r) in ((120, 1.2, 0.03), (128, 1.15, 0.022), (236, 1.25, 0.03), (24, 0.5, 0.025), (332, 1.75, 0.02)): p.port(a, z, r, 0.03)
    for a in (45, 135, 225, 315): n, t, s = p.frame(a, 1.95); p.cyl(tuple(p.on(a, 1.95, 0.0)), 0.09, 0.012, 'white', segs=16, axis=tuple(n)); p.cyl(tuple(p.on(a, 1.95, 0.012)), 0.07, 0.004, 'alu', segs=16, axis=tuple(n))
    for a in (20, 340): b = p.on(a, 0.22, 0.0); n, t, s = p.frame(a, 0.22); p.bar(b - t * 0.06, b - t * 0.06 + n * 0.05, 0.01, 'steel'); p.bar(b + t * 0.06, b + t * 0.06 + n * 0.05, 0.01, 'steel'); p.bar(b - t * 0.06 + n * 0.05, b + t * 0.06 + n * 0.05, 0.01, 'steel')
    # the handholds up the side by the hatch
    for z in (0.6, 1.0, 1.4):
        n, t, s = p.frame(22, z); b = p.on(22, z, 0.0); p.bar(b - s * 0.1, b - s * 0.1 + n * 0.05, 0.009, 'yellow'); p.bar(b + s * 0.1, b + s * 0.1 + n * 0.05, 0.009, 'yellow'); p.bar(b - s * 0.1 + n * 0.05, b + s * 0.1 + n * 0.05, 0.011, 'yellow')
    # ---- under the shield: the six compression pads and three tie-rod sockets that held it to the Service Module
    for i in range(6):
        a = 2 * math.pi * (i + 0.5) / 6; r = 1.5; p.cyl((r * math.sin(a), r * math.cos(a), sh(r) - 0.012), 0.12, 0.02, 'pad', segs=14); p.cyl((r * math.sin(a), r * math.cos(a), sh(r) - 0.016), 0.06, 0.01, 'shield3', segs=10)
    for i in range(3):
        a = 2 * math.pi * i / 3; r = 1.5; p.cyl((r * math.sin(a), r * math.cos(a), sh(r) - 0.008), 0.05, 0.015, 'dark', segs=10)
    # the shoulder's band of bolts
    for j in range(48): a = 2 * math.pi * j / 48; p.cyl((1.955 * math.sin(a), 1.955 * math.cos(a), 0.04), 0.014, 0.01, 'steel', segs=5, axis=(math.sin(a), math.cos(a), 0))
    return p


def door():
    """the new quick-opening hatch, on its own (cm_door): x across, z up the slope, -y outward; origin: the middle of its
    inner face. Outside: the tape skin, the window, the handle. Inside: the frame, the ring of latches and their
    linkage, the gearbox with its pump handle, the counterbalance bottle."""
    p = C('cm_door', 'cmn'); p.rm = NEW
    X, Yo, Z = Vector((1, 0, 0)), Vector((0, -1, 0)), Vector((0, 0, 1)); TH = 0.07; N = 40
    def rr(i, g):
        t = 2 * math.pi * i / N; cu, sv = math.cos(t), math.sin(t)
        return math.copysign(abs(cu) ** 0.45, cu) * HW / 2 * g, math.copysign(abs(sv) ** 0.45, sv) * HH / 2 * g
    def P(u, v, out): return X * u + Z * v + Yo * out
    for i in range(N):
        (u0, v0), (u1, v1) = rr(i, 0.985), rr(i + 1, 0.985); (a0, b0), (a1, b1) = rr(i, 0.86), rr(i + 1, 0.86)
        p.quad([P(0, 0, TH), P(u0, v0, TH), P(u1, v1, TH)], 'tape0' if (i // 4) % 2 else 'tape1', Yo)                 # outer skin
        p.quad([P(u0, v0, TH), P(u1, v1, TH), P(u1, v1, 0), P(u0, v0, 0)], 'alu', X * u0 + Z * v0)                     # the edge
        p.quad([P(u0, v0, 0), P(u1, v1, 0), P(a1, b1, 0), P(a0, b0, 0)], 'alu', -Yo)                                   # inner frame
        p.quad([P(a0, b0, 0), P(a1, b1, 0), P(a1, b1, 0.03), P(a0, b0, 0.03)], 'alu', -(X * a0 + Z * b0))
        p.quad([P(0, 0, 0.03), P(a0, b0, 0.03), P(a1, b1, 0.03)], 'white', -Yo)                                        # the inner pan
        if i % 5 == 2:   # the latches round the rim, and the linkage rod joining them
            (lu, lv) = rr(i, 0.92); p.obox(P(lu, lv, -0.02), X * 0.03, Z * 0.03, Yo * 0.02, 'steel'); p.obox(P(lu * 1.05, lv * 1.05, -0.02), X * 0.014, Z * 0.014, Yo * 0.012, 'dark')
        (r0, q0), (r1, q1) = rr(i, 0.8), rr(i + 1, 0.8); p.bar(P(r0, q0, 0.012), P(r1, q1, 0.012), 0.008, 'steel', 5)
    # outside: the window, the handle in its recess, the hinge arms
    p.cyl(tuple(P(0, 0.14, TH)), 0.15, 0.012, 'alu', segs=22, axis=tuple(Yo)); p.cyl(tuple(P(0, 0.14, TH + 0.002)), 0.115, 0.012, 'glass', segs=22, axis=tuple(Yo))
    p.obox(P(0.17, -0.2, TH + 0.004), X * 0.1, Z * 0.05, Yo * 0.006, 'dark'); p.bar(P(0.1, -0.2, TH + 0.03), P(0.24, -0.2, TH + 0.03), 0.013, 'dark'); p.bar(P(0.1, -0.2, TH), P(0.1, -0.2, TH + 0.03), 0.01, 'dark'); p.bar(P(0.24, -0.2, TH), P(0.24, -0.2, TH + 0.03), 0.01, 'dark')
    for v in (-0.26, 0.26): p.obox(P(-HW / 2 - 0.02, v, TH * 0.5), X * 0.07, Z * 0.05, Yo * 0.03, 'alu'); p.cyl(tuple(P(-HW / 2 - 0.07, v - 0.06, TH * 0.5)), 0.016, 0.12, 'steel', segs=8, axis=tuple(Z))
    # inside: the window's ring, the gearbox and pump handle, the gas bottle, the placard, stiffening ribs
    p.cyl(tuple(P(0, 0.14, 0.03) - Yo * 0.03), 0.15, 0.03, 'alu', segs=22, axis=tuple(Yo)); p.cyl(tuple(P(0, 0.14, 0.0) - Yo * 0.002), 0.115, 0.004, 'glass', segs=22, axis=tuple(Yo))
    p.obox(P(0.2, -0.16, -0.035), X * 0.08, Z * 0.11, Yo * 0.06, 'alu'); p.obox(P(0.2, -0.16, -0.1), X * 0.05, Z * 0.07, Yo * 0.008, 'dark')
    p.bar(P(0.2, -0.1, -0.1), P(0.2, 0.12, -0.16), 0.012, 'steel'); p.bar(P(0.2, 0.12, -0.16), P(0.2, 0.2, -0.16), 0.02, 'dark', 8)
    p.cyl(tuple(P(-0.2, -0.3, -0.045)), 0.04, 0.24, 'red', segs=12, axis=tuple(Z)); p.cyl(tuple(P(-0.2, -0.06, -0.045)), 0.018, 0.04, 'steel', segs=8, axis=tuple(Z))
    for v in (-0.02, -0.3): p.obox(P(-0.2, v - 0.05 if v else -0.1, -0.02), X * 0.05, Z * 0.012, Yo * 0.03, 'steel')
    p.obox(P(-0.02, -0.24, 0.026), X * 0.08, Z * 0.05, Yo * 0.002, 'yellow')
    for u in (-0.08, 0.06): p.obox(P(u, -0.05, 0.02), X * 0.008, Z * 0.3, Yo * 0.012, 'alu')
    return p


def bags():
    p = C('cm_bags', 'cm')
    ZD = ZT + 0.42
    for a in (90, 210, 330):
        ar = math.radians(a); c = (0.42 * math.sin(ar), 0.42 * math.cos(ar), ZD + 0.02)
        p.dome((c[0], c[1], c[2] - 0.0), 0.34, 0.5, 'white', segs=14, rings=5); p.cyl((c[0], c[1], c[2] - 0.12), 0.3, 0.13, 'white', segs=14, r2=0.34)
    return p


def collar():
    p = C('cm_collar', 'cm')
    # the flotation collar: a fat orange ring round the capsule at the waterline, in sections, with its straps
    R, r = 2.2, 0.32
    n, m = 28, 8
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        for j in range(m):
            b0, b1 = 2 * math.pi * j / m, 2 * math.pi * (j + 1) / m
            pts = [((R + r * math.cos(b)) * math.sin(a), (R + r * math.cos(b)) * math.cos(a), 0.62 + r * math.sin(b)) for (a, b) in ((a0, b0), (a1, b0), (a1, b1), (a0, b1))]
            p.quad(pts, 'orange' if (i // 2) % 2 else 'orange2', (math.sin(a0) * math.cos(b0 + 0.3), math.cos(a0) * math.cos(b0 + 0.3), math.sin(b0 + 0.3)))
        if i % 4 == 0: p.cyl(((R - 0.38) * math.sin(a0), (R - 0.38) * math.cos(a0), 0.62), 0.03, 0.8, 'yellow', segs=5, axis=(math.sin(a0), math.cos(a0), 0))
    return p


def chute(name, gores, rings, slots, cols, depth, lines_len, ribbon=False):
    p = C(name, 'chute')
    # the canopy: a quarter-ellipse profile from skirt (radius 1) to the vent at the crown; each gore bulges between
    # its radial seams; whole rings left out are the slots the air spills through
    def prof(k):   # k 0 skirt .. 1 vent
        th = k * math.pi / 2 * 0.93; return math.cos(th), lines_len + math.sin(th) * depth
    for g in range(gores):
        a0, a1 = 2 * math.pi * g / gores, 2 * math.pi * (g + 1) / gores; am = (a0 + a1) / 2
        for r in range(rings):
            if r in slots: continue
            k0, k1 = r / rings, (r + (0.62 if ribbon else 0.94)) / rings
            (r0, z0), (r1, z1) = prof(k0), prof(k1); b = 1.07
            m = cols[(g // 2 + (r // 3 if not ribbon else 0)) % len(cols)] if not ribbon else cols[r % len(cols)]
            for (aa, ab, ba, bb) in ((a0, am, 1.0, b), (am, a1, b, 1.0)):
                p.quad([(r0 * ba * math.sin(aa), r0 * ba * math.cos(aa), z0), (r0 * bb * math.sin(ab), r0 * bb * math.cos(ab), z0), (r1 * bb * math.sin(ab), r1 * bb * math.cos(ab), z1), (r1 * ba * math.sin(aa), r1 * ba * math.cos(aa), z1)], m, (math.sin(am), math.cos(am), 0.5))
        # the radial seam tape over the gaps, and this gore's suspension line down to the confluence
        pts = [prof(i / 8) for i in range(9)]
        for (r0, z0), (r1, z1) in zip(pts, pts[1:]):
            w = 0.006
            p.quad([(r0 * math.sin(a0 - w), r0 * math.cos(a0 - w), z0), (r0 * math.sin(a0 + w), r0 * math.cos(a0 + w), z0), (r1 * math.sin(a0 + w), r1 * math.cos(a0 + w), z1), (r1 * math.sin(a0 - w), r1 * math.cos(a0 - w), z1)], 'line', (math.sin(a0), math.cos(a0), 0.5))
        s = Vector((math.sin(a0), math.cos(a0), lines_len)); t = Vector((math.cos(a0), -math.sin(a0), 0)) * 0.006; u = Vector((math.sin(a0), math.cos(a0), 0)) * 0.006
        for e in (t, u): p.poly([tuple(s - e), tuple(s + e), (0, 0, 0)], 'line')
    return p


if __name__ == '__main__':
    pieces = [cm(), cm(far=True), cm(new=True), door(), bags(), collar(),
              chute('chute_main', 32, 13, (4, 8), ('orange', 'cloth', 'orange2', 'cloth2'), 0.72, 1.9),
              chute('chute_drogue', 16, 9, (), ('cloth', 'cloth2'), 0.55, 2.4, ribbon=True)]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'cm': 4096, 'cmn': 2048, 'chute': 1024}, samples=24, ao_strength=0.85, ao_distance=0.6)
