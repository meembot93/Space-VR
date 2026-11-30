# Spacecraft cabin INTERIORS, modelled and baked in Blender (the room you sit in: js/era3/cabin.js hangs the
# instrument panel, windows' glass, couch and props inside it).
#   mercury   the Mercury capsule's cone from inside: skin panels, ring frames and stringers with rivet rows,
#             the window's pressed frame, the side hatch with its bolts, fuse panel, lockers, oxygen bottles,
#             cable bundles in clamps, the periscope trunk, nose and aft bulkheads
# Each cabin is one piece in the game's cabin frame: the craft's long axis is game z (forward = -z = Blender +y),
# up = game y = Blender z, origin on the axis where the game's profile has z = 0.
#   python3 -I tools/blender/cabins.py     (writes models/sets/cabins.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'cabins.glb')
K.reset()


def metal(name, c, var=0.2, scratch=0.1):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(5, 6).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(70, 3, 0.7).outputs['Fac'], scratch, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x30302c)), m.ramp(m.noise(1.6, 5, 0.75).outputs['Fac'], [(0.5, 0), (0.85, 0.4)]))   # grime in patches
    m.out(col)


metal('skin', 0x5f6460, 0.2, 0.05); metal('skin2', 0x575c58, 0.2, 0.05); metal('frame', 0x767b77, 0.14, 0.04); metal('rivet', 0x9a9e9a, 0.05, 0.02)
metal('dark', 0x3b3e41, 0.15); metal('black', 0x141517, 0.1, 0.03); metal('tan', 0xb7ab8c, 0.15); metal('red', 0xa62a1e, 0.1)
metal('brass', 0xa58a4a, 0.15); metal('green', 0x5f6f5c, 0.15); metal('white', 0xd8d6cc, 0.1); metal('pad', 0x6f716c, 0.25, 0.2)


class Hull:
    """A turned cabin wall seen from inside. prof: [(radius, zg)] from aft to nose (game z falls). Angles in
    degrees: 0 up, 90 right (+x), 180 down, 270 left."""
    def __init__(self, name, prof, wins):
        self.p = Piece(name, name); self.prof = prof; self.wins = wins
        self.uvl = self.p.bm.loops.layers.uv.new('UVMap'); self.done = set()

    def setuv(self, f, uvs):
        for lp, uv in zip(f.loops, uvs): lp[self.uvl].uv = uv
        self.done.add(f)

    def R(self, z):
        P = self.prof
        for i in range(len(P) - 1):
            (r0, z0), (r1, z1) = P[i], P[i + 1]
            if (z0 - z) * (z1 - z) <= 0 and z0 != z1: return r0 + (r1 - r0) * (z - z0) / (z1 - z0), (r1 - r0) / (z1 - z0)
        return (P[0][0], 0.0) if z > P[0][1] else (P[-1][0], 0.0)

    def frame(self, a, z):
        """point on the skin, inward normal n, round-the-hull tangent t, along-the-hull tangent s (toward aft)"""
        r, k = self.R(z); a = math.radians(a)
        e = Vector((math.sin(a), 0, math.cos(a))); ag = Vector((0, -1, 0)); q = math.sqrt(1 + k * k)
        return e * r + ag * z, (ag * k - e) / q, Vector((math.cos(a), 0, -math.sin(a))), (e * k + ag) / q

    def inwin(self, a, z, grow=1.0):
        for w in self.wins:
            r0, k = self.R(w['z'])
            da = ((a - w['ang'] + 180) % 360 - 180) * math.pi / 180 * r0; ds = (z - w['z']) * math.sqrt(1 + k * k)
            u, v = da / (w['w'] / 2 * grow), ds / (w['h'] / 2 * grow)
            if (u * u + v * v < 1) if w['round'] else (u ** 4 + v ** 4 < 1): return True
        return False

    def face(self, pts, mat, inward=True, uvs=None):
        """a face whose front looks at the cabin's axis (or away from it)"""
        pts = [Vector(q) for q in pts]; c = sum(pts, Vector()) / len(pts)
        n = (pts[1] - pts[0]).cross(pts[2] - pts[0]); ax = Vector((0, c.y, 0))
        if (n.dot(ax - c) < 0) == inward:
            pts.reverse()
            if uvs: uvs = uvs[::-1]
        f = self.p.poly([tuple(q) for q in pts], mat)
        if uvs: self.setuv(f, uvs)

    def solid(self, pts8, mat, cap=True):
        """a block from its base quad (pts8[:4], on the wall) to its top quad (pts8[4:]): sides and top"""
        b, t = pts8[:4], pts8[4:]; c = sum((Vector(q) for q in pts8), Vector()) / 8
        def out(q):
            q = [Vector(v) for v in q]; n = (q[1] - q[0]).cross(q[2] - q[0]); m = sum(q, Vector()) / len(q)
            if n.dot(m - c) < 0: q.reverse()
            self.p.poly([tuple(v) for v in q], mat)
        for i in range(4): out([b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]])
        if cap: out(t)

    def box(self, a, z, size, mat, rot=0.0, lift=0.0, taper=1.0):
        """a block standing on the wall at (a, z): size = (round the hull, along it, height off the wall)"""
        c, n, t, s = self.frame(a, z); w, l, h = size
        t2 = t * math.cos(rot) + s * math.sin(rot); s2 = s * math.cos(rot) - t * math.sin(rot)
        c = c + n * (lift - 0.002)
        b = [c + t2 * (sx * w / 2) + s2 * (sy * l / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        tp = [c + n * h + t2 * (sx * w / 2 * taper) + s2 * (sy * l / 2 * taper) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.solid(b + tp, mat)

    def rivet(self, a, z, r=0.0045, lift=0.0):
        c, n, t, s = self.frame(a, z); c = c + n * lift; top = c + n * (r * 0.45)
        q = [c + t * r, c + s * r, c - t * r, c - s * r]
        for i in range(4): self.face([q[i], q[(i + 1) % 4], top], 'rivet')

    def skin(self, z0, z1, na=96, dz=0.05):
        zs = sorted(set([z0, z1] + [z for _, z in self.prof if z1 < z < z0] + [z0 - i * dz for i in range(1, int((z0 - z1) / dz))]), reverse=True)
        for zi in range(len(zs) - 1):
            za, zb = zs[zi], zs[zi + 1]
            for ai in range(na):
                a0, a1 = 360 * ai / na, 360 * (ai + 1) / na
                if self.inwin((a0 + a1) / 2, (za + zb) / 2): continue
                mat = 'skin' if ((ai // 6) + int((za + 9) / 0.35)) % 2 else 'skin2'
                V = lambda z: 0.40 + 0.6 * (z0 - z) / (z0 - z1)
                self.face([self.frame(a0, za)[0], self.frame(a1, za)[0], self.frame(a1, zb)[0], self.frame(a0, zb)[0]], mat,
                          uvs=[(a0 / 360, V(za)), (a1 / 360, V(za)), (a1 / 360, V(zb)), (a0 / 360, V(zb))])
        self.zs = zs

    def ring(self, z, w=0.04, h=0.03, na=96, mat='frame', rivets=True):
        for ai in range(na):
            a = 360 * (ai + 0.5) / na
            if self.inwin(a, z, 1.25): continue
            r, _ = self.R(z); self.box(a, z, (2 * math.pi * r / na * 1.02, w, h), mat)
            if rivets and ai % 2 == 0:
                for d in (-1, 1): self.rivet(a, z + d * (w / 2 + 0.014))

    def stringer(self, a, z0, z1, w=0.026, h=0.02, step=0.07, mat='frame'):
        n = max(1, int((z0 - z1) / step))
        for i in range(n):
            z = z0 - (i + 0.5) * (z0 - z1) / n
            if self.inwin(a, z, 1.25): continue
            _, k = self.R(z); r, _ = self.R(z)
            self.box(a, z, (w, (z0 - z1) / n * math.sqrt(1 + k * k) * 1.03, h), mat)
            if i % 1 == 0:
                for d in (-1, 1): self.rivet(a + d * math.degrees((w / 2 + 0.012) / max(r, 0.1)), z)

    def window_frame(self, w, n=44):
        r0, k = self.R(w['z']); q = math.sqrt(1 + k * k)
        def at(i, g):
            th = 2 * math.pi * i / n; cx, cy = math.cos(th), math.sin(th)
            if not w['round']: m = (cx ** 4 + cy ** 4) ** 0.25; cx /= m; cy /= m
            da, ds = cx * w['w'] / 2 * g, cy * w['h'] / 2 * g
            z = w['z'] + ds / q; r, _ = self.R(z)
            return w['ang'] + math.degrees(da / r), z
        for i in range(n):
            (a0, z0), (a1, z1) = at(i, 1.13), at(i + 1, 1.13)
            p0, p1 = self.frame(a0, z0)[0], self.frame(a1, z1)[0]
            c, nn, t, s = self.frame((a0 + a1) / 2, (z0 + z1) / 2); d = p1 - p0
            rot = math.atan2(d.dot(s), d.dot(t))
            self.box((a0 + a1) / 2, (z0 + z1) / 2, (d.length * 1.12, 0.075, 0.04), 'frame', rot=rot)
            (a2, z2), (a3, z3) = at(i, 1.02), at(i + 1, 1.02); d2 = self.frame(a3, z3)[0] - self.frame(a2, z2)[0]
            self.box((a2 + a3) / 2, (z2 + z3) / 2, (d2.length * 1.12, 0.03, 0.055), 'black', rot=rot)   # the gasket lip
            if i % 2 == 0: self.rivet(*at(i, 1.15), r=0.009, lift=0.04)

    def locker(self, a, z, size, mat, trim='dark'):
        """an equipment box bolted to the wall: body, a recessed door with a rim, two latches, a grab bar, a
        placard and corner bolts"""
        w, l, h = size; r, _ = self.R(z); deg = lambda d: math.degrees(d / max(r, 0.1))
        self.box(a, z, (w, l, h), mat); self.box(a, z, (w + 0.03, l + 0.03, 0.012), 'frame')                 # body on a flange
        self.box(a, z, (w * 0.86, l * 0.86, 0.006), trim, lift=h); self.box(a, z, (w * 0.8, l * 0.8, 0.012), mat, lift=h)   # door in a dark rim
        for sa in (-1, 1):
            self.box(a + sa * deg(w * 0.3), z - l * 0.4, (0.03, 0.045, 0.014), 'frame', lift=h + 0.012)        # latches
            for sz in (-1, 1): self.rivet(a + sa * deg(w / 2 + 0.008), z + sz * (l / 2 + 0.008), r=0.006, lift=0.012)
        c, n, t, s = self.frame(a, z); p0 = c + n * (h + 0.035) - t * (w * 0.22) + s * (l * 0.12)
        self.p.cyl(tuple(p0), 0.007, w * 0.44, 'frame', segs=6, axis=tuple(t))                                 # grab bar on two posts
        for d in (0, w * 0.44): self.p.cyl(tuple(p0 + t * d - n * 0.025), 0.006, 0.025, 'frame', segs=5, axis=tuple(n))
        self.box(a, z + l * 0.24, (w * 0.42, 0.028, 0.003), 'white' if mat != 'white' else 'dark', lift=h + 0.012)

    def cable(self, pts, r=0.012, mat='black', lift=0.02, clamp=4):
        """pts: [(a, z)] along the wall; a tube lying on it, with a clamp every few joints"""
        P = [self.frame(a, z)[0] + self.frame(a, z)[1] * lift for a, z in pts]
        for i in range(len(P) - 1):
            d = P[i + 1] - P[i]; self.p.cyl(tuple(P[i]), r, d.length, mat, segs=6, axis=tuple(d), cap=False)
            if i % clamp == clamp // 2: a, z = pts[i]; self.box(a, z, (r * 5, 0.022, lift + r * 1.3), 'frame')

    def disc(self, z, r, mat, facing_aft, na=48, uvbox=(0, 0, 0.25), ymax=None):
        """a flat bulkhead across the cabin at z, its front toward the cabin's middle"""
        c = Vector((0, -z, 0 if ymax is None else min(0, ymax - 0.2)))
        ring = [Vector((math.sin(2 * math.pi * i / na) * r, -z, math.cos(2 * math.pi * i / na) * r)) for i in range(na)]
        if ymax is not None:   # only the part below ymax (a partial bulkhead with a straight top edge)
            ring = [Vector((v.x if v.z <= ymax else math.copysign(math.sqrt(max(0, r * r - ymax * ymax)), v.x) * min(1, abs(v.x) / max(1e-6, math.sqrt(max(1e-9, r * r - ymax * ymax)))), v.y, min(v.z, ymax))) for v in ring]
        for i in range(na):
            q = [c, ring[i], ring[(i + 1) % na]]
            if (q[1] - q[0]).cross(q[2] - q[0]).length < 1e-9: continue
            n = (q[1] - q[0]).cross(q[2] - q[0])
            if (n.y > 0) == facing_aft: q.reverse()       # Blender +y is forward: facing aft means normal -y
            f = self.p.poly([tuple(v) for v in q], mat); u0, v0, sz = uvbox
            self.setuv(f, [(u0 + sz * (0.5 + 0.49 * v.x / r), v0 + sz * (0.5 + 0.49 * v.z / r)) for v in q])

    def finish(self):
        """UVs for everything that isn't skin or bulkhead: each face gets its own small cell of the atlas (its
        baked colour and shadow); big faces get bigger cells so their paint keeps some texture"""
        rest = sorted((f for f in self.p.bm.faces if f not in self.done), key=lambda f: -f.calc_area())
        big = [f for f in rest if f.calc_area() > 0.004]; small = rest[len(big):]
        def cells(x0, y0, x1, y1, px):
            n = 2048 // px; out = []
            for j in range(int(y0 * n) + 1, int(y1 * n)):
                for i in range(int(x0 * n) + 1, int(x1 * n)): out.append((i / n, j / n, 1 / n))
            return out
        for faces, grid in ((big, cells(0.5, 0.2, 1.0, 0.395, 22)), (small, cells(0.5, 0.0, 1.0, 0.2, 5) + cells(0.14, 0.26, 0.5, 0.395, 5))):
            for k, f in enumerate(faces):
                x, y, s = grid[k % len(grid)]; e = s * 0.2
                q = [(x + e, y + e), (x + s - e, y + e), (x + s - e, y + s - e), (x + e, y + s - e)]
                for i, lp in enumerate(f.loops): lp[self.uvl].uv = q[i % 4]
        print(self.p.name, 'big faces', len(big), 'small faces', len(small))
        return self.p

    def plate(self, z, x, y, size, mat, facing_aft, depth=0.03):
        """a block on a bulkhead at z, centred (x, y up) on it, standing `depth` into the cabin"""
        sgn = -1 if facing_aft else 1; w, h = size; y0 = -z
        b = [Vector((x + sx * w / 2, y0, y + sy * h / 2)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        t = [v + Vector((0, sgn * depth, 0)) for v in b]
        self.solid(b + t, mat)

    def round_plate(self, z, x, y, r, mat, facing_aft, depth=0.03, segs=20, bolts=0):
        sgn = -1 if facing_aft else 1; c = (x, -z, y)
        self.p.cyl(c, r, depth, mat, segs=segs, axis=(0, sgn, 0))
        for i in range(bolts):
            a = 2 * math.pi * i / bolts; self.p.cyl((x + math.cos(a) * r * 0.88, -z + sgn * depth, y + math.sin(a) * r * 0.88), 0.012, 0.01, 'rivet', segs=5, axis=(0, sgn, 0))


def mercury():
    prof = [(0.95, 0.75), (0.95, 0.55), (0.75, -0.1), (0.5, -0.8), (0.38, -1.1)]
    wins = [dict(ang=0, z=-0.84, w=0.5, h=0.5, round=False), dict(ang=270, z=-0.2, w=0.34, h=0.34, round=True)]
    H = Hull('mercury', prof, wins)
    H.skin(0.75, -1.1)
    for z in (0.68, 0.55, 0.3, 0.05, -0.1, -0.32, -0.55, -0.8, -1.04): H.ring(z)
    for i in range(16): H.stringer((i + 0.5) * 22.5, 0.75, -1.1)
    for w in wins: H.window_frame(w)
    # the side hatch (right): a raised rectangular frame, its ring of explosive bolts, the plunger and a placard
    for dz in (0.26, -0.26):
        r, _ = H.R(-0.1 + dz)
        for i in range(12): H.box(90 + math.degrees((i - 5.5) * 0.05 / r), -0.1 + dz, (0.052, 0.045, 0.035), 'frame')
    r, _ = H.R(-0.1)
    for sgn in (-1, 1): H.box(90 + sgn * math.degrees(0.3 / r), -0.1, (0.045, 0.6, 0.035), 'frame')
    for i in range(22):
        t = i / 22 * 4; side = int(t); f = t - side; u, v = ((f * 2 - 1, 1), (1, 1 - f * 2), (1 - f * 2, -1), (-1, f * 2 - 1))[side]
        z = -0.1 + v * 0.26; r, _ = H.R(-0.1 if abs(u) == 1 else z); H.rivet(90 + math.degrees(u * 0.3 / r), z, r=0.009, lift=0.035)
    H.box(90, -0.1, (0.34, 0.3, 0.012), 'pad'); H.box(96, -0.2, (0.05, 0.05, 0.07), 'red'); H.box(84, 0.0, (0.14, 0.06, 0.008), 'tan')
    # the fuse panel (left, below the window): a dark box with rows of breakers and label strips
    H.box(236, -0.5, (0.34, 0.3, 0.05), 'dark')
    for i in range(4):
        for j in range(7): H.box(236 + (j - 3) * 2.6, -0.5 + (i - 1.5) * 0.065, (0.014, 0.014, 0.012), 'white' if (i + j) % 5 else 'red', lift=0.05)
        H.box(236, -0.5 + (i - 1.5) * 0.065 + 0.028, (0.3, 0.012, 0.003), 'tan', lift=0.05)
    # lockers, equipment boxes and placards round the wall
    for a, z, sz, mat in ((304, -0.58, (0.24, 0.3, 0.1), 'tan'), (318, -0.2, (0.2, 0.22, 0.07), 'dark'), (56, -0.62, (0.22, 0.26, 0.12), 'dark'),
                          (124, -0.6, (0.26, 0.3, 0.05), 'tan'), (132, -0.15, (0.3, 0.24, 0.09), 'green'), (228, 0.02, (0.26, 0.2, 0.08), 'dark'),
                          (40, 0.12, (0.28, 0.2, 0.06), 'tan'), (322, 0.16, (0.3, 0.22, 0.1), 'green'), (200, -0.25, (0.22, 0.3, 0.08), 'tan')):
        H.locker(a, z, (sz[0], sz[1], sz[2] + 0.06), mat)
    # two little lamps with hoods, up left and right
    for a in (332, 28): H.box(a, -0.45, (0.07, 0.09, 0.05), 'dark'); H.box(a, -0.45, (0.045, 0.06, 0.012), 'white', lift=0.05)
    # oxygen bottles strapped low on each side, and the environmental unit between them
    for a in (152, 208):
        c, n, t, s = H.frame(a, -0.35); p0 = c + n * 0.09 - s * 0.24
        H.p.cyl(tuple(p0), 0.075, 0.48, 'green', segs=12, axis=tuple(s)); H.p.cyl(tuple(p0 - s * 0.03), 0.03, 0.04, 'brass', segs=8, axis=tuple(s))
        for dz in (-0.15, 0.1): H.box(a, -0.35 + dz, (0.19, 0.03, 0.17), 'dark')
    H.box(180, -0.6, (0.3, 0.34, 0.14), 'dark'); H.box(180, -0.6, (0.2, 0.2, 0.03), 'frame', lift=0.14)
    # cable bundles in clamps: along the roof beside the window, down the left wall, round under the hatch
    for off in (0, 1.6, 3.2): H.cable([(292 + off, 0.5 - i * 0.1) for i in range(15)], mat='black' if off != 1.6 else 'dark')
    for off in (0, 1.8): H.cable([(34 + off, 0.55 - i * 0.1) for i in range(15)])
    H.cable([(100 + i * 5, -0.42 - 0.02 * math.sin(i)) for i in range(13)], r=0.014)
    H.cable([(248 - i * 4, 0.32) for i in range(18)], r=0.01, mat='dark')
    # thick wire bundles (four strands, mixed colours) along both sides at shoulder height and over the roof
    for a0, z0, da in ((262, 0.6, 0), (98, 0.6, 0), (345, 0.6, 0)):
        for k, mat in enumerate(('black', 'tan', 'dark', 'red')): H.cable([(a0 + k * 1.9, z0 - i * 0.1) for i in range(16)], r=0.014, mat=mat, lift=0.03)
    # side consoles by your elbows: left with switch rows and the red abort handle, right with three round gauges
    H.box(246, -0.22, (0.22, 0.5, 0.15), 'dark'); H.box(246, -0.22, (0.19, 0.46, 0.006), 'frame', lift=0.15)
    for i in range(8):
        for j in range(3): H.box(246 + (j - 1) * 4.6, -0.03 - i * 0.052, (0.012, 0.012, 0.022), 'white', lift=0.156)
    c, n, tt, s = H.frame(246, 0.08); H.p.cyl(tuple(c + n * 0.15), 0.014, 0.11, 'frame', segs=8, axis=tuple(n)); H.p.cyl(tuple(c + n * 0.25), 0.026, 0.07, 'red', segs=10, axis=tuple(n))
    H.box(114, -0.25, (0.22, 0.46, 0.13), 'dark'); H.box(114, -0.25, (0.19, 0.42, 0.006), 'frame', lift=0.13)
    for i in range(3):
        c, n, tt, s = H.frame(114, -0.1 - i * 0.14); H.p.cyl(tuple(c + n * 0.136), 0.055, 0.012, 'frame', segs=16, axis=tuple(n)); H.p.cyl(tuple(c + n * 0.148), 0.045, 0.004, 'black', segs=16, axis=tuple(n)); H.p.cyl(tuple(c + n * 0.152), 0.006, 0.004, 'white', segs=6, axis=tuple(n))
    # three braided hoses from under the dashboard down to the floor
    for x in (-0.16, -0.09, -0.02):
        x = x - 0.14; pts = [Vector((x, 0.56, -0.44)), Vector((x - 0.02, 0.52, -0.5)), Vector((x - 0.05, 0.46, -0.56)), Vector((x - 0.06, 0.4, -0.62))]
        for i in range(3): d = pts[i + 1] - pts[i]; H.p.cyl(tuple(pts[i]), 0.022, d.length * 1.05, 'black', segs=8, axis=tuple(d), cap=False)
        for i in (1, 2): d = pts[i] - pts[i - 1]; H.p.cyl(tuple(pts[i] - d.normalized() * 0.012), 0.026, 0.024, 'frame', segs=8, axis=tuple(d))
    # the periscope's trunk: from under the dashboard down through the floor
    H.p.cyl((0, 0.5, -0.62), 0.07, 0.14, 'dark', segs=14); H.p.cyl((0, 0.5, -0.49), 0.082, 0.03, 'frame', segs=14)   # (its stub under the dashboard)
    # THE INSTRUMENT BULKHEAD: the dashboard is not a board hanging in the cabin, it is the face of a frame that
    # spans the capsule below the window: hull metal, stiffeners, a glare shield along its top, a raised collar
    # the instrument plate sits in, rivets round its rim (the game mounts the panel's plate in the collar)
    ZB, YT = -0.6, 0.085; rb, _ = H.R(ZB)
    H.disc(ZB, rb * 1.002, 'skin', True, na=64, uvbox=(0.25, 0, 0.25), ymax=YT)
    half = math.sqrt(rb * rb - YT * YT)
    H.plate(ZB, 0, YT - 0.015, (half * 2, 0.03), 'frame', True, 0.1); H.plate(ZB, 0, YT + 0.004, (half * 2, 0.01), 'black', True, 0.105)      # glare shield and its rubber lip
    for x in (-0.47, 0.47): H.plate(ZB, x, -0.12, (0.035, 0.44), 'frame', True, 0.035)                                                    # uprights
    for y in (-0.44, 0.045): H.plate(ZB, 0, y, (0.86, 0.035), 'frame', True, 0.06)                                                          # the collar, top and bottom
    for x in (-0.395, 0.395): H.plate(ZB, x, -0.185, (0.04, 0.55), 'frame', True, 0.06)                                                   # the collar's sides
    for i in range(40):
        a = math.radians(100 + i * 160 / 39); x, y = math.sin(a) * (rb - 0.03), math.cos(a) * (rb - 0.03)
        H.p.cyl((x, -ZB - 0.0, y), 0.007, 0.006, 'rivet', segs=5, axis=(0, -1, 0))
    for i in range(13):
        for y in (-0.47, 0.07): H.p.cyl((-0.42 + i * 0.07, -ZB - 0.06, y), 0.007, 0.006, 'rivet', segs=5, axis=(0, -1, 0))
    for x, y, sz, mat in ((-0.5, -0.02, (0.07, 0.1), 'dark'), (0.5, -0.02, (0.07, 0.1), 'dark'), (-0.3, -0.5, (0.12, 0.05), 'tan'), (0.3, -0.5, (0.12, 0.05), 'dark')): H.plate(ZB, x, y, sz, mat, True, 0.03)
    # the nose bulkhead (recovery compartment beyond): a small round hatch, bolts, two valves
    H.disc(-1.1, 0.385, 'skin2', True, uvbox=(0, 0.26, 0.12)); H.round_plate(-1.1, 0, 0.02, 0.2, 'frame', True, 0.025, 24, 14); H.round_plate(-1.1, 0, 0.02, 0.15, 'dark', True, 0.035, 20)
    H.plate(-1.1, 0, 0.02, (0.16, 0.03), 'frame', True, 0.05)
    for x in (-0.27, 0.27): H.round_plate(-1.1, x, -0.2, 0.035, 'brass', True, 0.04, 8)
    # the aft bulkhead behind the couch: padded, with a round access plate, strapped bags, a pipe run
    H.disc(0.75, 0.952, 'pad', False); H.round_plate(0.75, 0, 0.1, 0.3, 'frame', False, 0.025, 28, 18); H.round_plate(0.75, 0, 0.1, 0.24, 'dark', False, 0.03, 24)
    for x, y, sz, mat in ((-0.55, 0.3, (0.28, 0.22), 'tan'), (0.56, 0.24, (0.26, 0.26), 'green'), (-0.5, -0.4, (0.3, 0.2), 'dark'), (0.5, -0.42, (0.3, 0.22), 'tan')):
        H.plate(0.75, x, y, sz, mat, False, 0.08)
        for dy in (-0.05, 0.05): H.plate(0.75, x, y + dy, (sz[0] + 0.02, 0.025), 'black', False, 0.085)
    return H.finish()


if __name__ == '__main__':
    pieces = [mercury()]
    K.bake_export(pieces, OUT, {'mercury': 2048}, samples=24, ao_strength=0.85, saturation=1.0, gain=1.0, ao_distance=0.35, keep_uv=True)
