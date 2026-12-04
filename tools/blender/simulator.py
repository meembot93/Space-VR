# The Command Module Simulator in Building 5 at Houston (js/era3/simulator.js; Apollo 13: chapters 30 and 35),
# modelled and baked in Blender. The real one was a Command Module cabin stood on a steel deck three metres up,
# buried in big faceted white boxes (the optics that threw stars, Earth and Moon into each window), reached by a
# carpeted stair and an entry platform with rails: "the great train wreck".
#
# Coordinates are the white room's (tools/blender/whiteroom.py): x east, y up, z toward the cabin, the entry
# platform's floor at y = 0 and the hatch where the white room's is, so the SAME hull, hatch rim, step, grab bar and
# boarding work here. The hall's floor is FLOOR below. js/era3/simulator.js turns the lot to face the hall.
#   trainer   the cabin's shell with its hatch opening, rim, step and grab bar; the display housings round it and
#             on top, each on its own frame, with doors, vents, optics barrels, conduits
#   gantry    the steel deck on its braced legs, the entry platform, the stair (ten risers, carpeted treads), rails,
#             toe boards, and what lives under the deck: hydraulic pack, air handler and duct, cable trays and drops
# The cabin inside is the real one (cabins_open.glb), put there by the game.
#   python3 -I tools/blender/simulator.py              (writes models/sets/simulator.glb)
#   python3 -I tools/blender/simulator.py preview DIR  (renders it from where you stand, no bake)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import whiteroom as WR   # (resets Blender and paints the shared materials; builds nothing until asked)
import bpy, bmesh
from mathutils import Vector

K, P, G, paint = WR.K, WR.P, WR.G, WR.paint
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'simulator.glb')
c = WR.CRAFT['apollo']; R, at, hole = WR.hull_fn(c)
FLOOR = -1.9                      # the hall floor, below the entry platform
AXZ = c['tz'] - WR.EYE            # the cabin's axis (x = 0, z = AXZ)
RISE, RUN, NRISE = 0.19, 0.27, 10
STAIR_X, STAIR_W, PLAT_Z0 = 1.25, 1.0, -0.4
PLAT_X0, PLAT_X1 = -1.25, 2.0
DECK = (-3.8, 3.8, 1.5, 7.0)      # x0, x1, z0, z1

paint('sim', 0xe9e7dc, 0.08, 0.55, 0.2); paint('sim2', 0xd9d8cb, 0.08, 0.55, 0.2); paint('simskin', 0xb9c2b8, 0.1, 0.5, 0.25); paint('simskin2', 0xaab4ab, 0.1, 0.5, 0.25)
paint('frame', 0x5d666c, 0.12, 0.5, 0.3); paint('deck', 0x7d8283, 0.16, 0.6, 0.4); paint('carpet', 0x34506e, 0.22, 0.95, 0.15); paint('carpet2', 0x2c4560, 0.22, 0.95, 0.15)
paint('orange', 0xc8641c, 0.08, 0.5); paint('cream', 0xcfc9b0, 0.1, 0.6)


def facet(p, pts, mat):
    """a faceted solid: the convex hull of game points"""
    bm = bmesh.new(); vs = [bm.verts.new(Vector(G(*q))) for q in pts]
    r = bmesh.ops.convex_hull(bm, input=vs)
    junk = [e for e in r['geom_interior'] + r['geom_unused'] if isinstance(e, bmesh.types.BMVert)]
    if junk: bmesh.ops.delete(bm, geom=junk, context='VERTS')
    bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts[:], edges=bm.edges[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces: p.poly([tuple(v.co) for v in f.verts], mat)
    bm.free()


def prism_x(p, poly, x0, x1, mat):
    """a (z, y) outline pushed along x from x0 to x1 (a stair stringer, a bracket)"""
    n = len(poly); mid = ((x0 + x1) / 2, sum(q[1] for q in poly) / n, sum(q[0] for q in poly) / n)
    for i in range(n):
        (za, ya), (zb, yb) = poly[i], poly[(i + 1) % n]
        out = (mid[0], mid[1] + (ya + yb - 2 * mid[1]) * 2, mid[2] + (za + zb - 2 * mid[2]) * 2)
        p.gquad([(x0, ya, za), (x1, ya, za), (x1, yb, zb), (x0, yb, zb)], mat, out)
    for x, o in ((x0, x0 - 1), (x1, x1 + 1)):
        q = [Vector(G(x, y, z)) for (z, y) in poly]; nrm = (q[1] - q[0]).cross(q[2] - q[0])
        if nrm.dot(Vector(G(o, mid[1], mid[2])) - Vector(G(*mid))) < 0: q = q[::-1]
        p.poly([tuple(v) for v in q], mat)


class Unit:
    """a display housing: a chamfered box at cabin angle a (0 = the hatch side), its middle `rad` out from the axis
    and y up; half sizes hr (along the radius), ht (across), hy; the end toward the cabin narrowed by `nose`"""
    def __init__(self, p, a, rad, y, hr, ht, hy, ch=0.14, nose=0.62, drop=0.0, mat='sim'):
        self.p, self.a, self.y, self.hr, self.ht, self.hy = p, a, y, hr, ht, hy
        ar = math.radians(a); self.r = (-math.sin(ar), -math.cos(ar)); self.t = (-math.cos(ar), math.sin(ar))
        self.c = (self.r[0] * rad, AXZ + self.r[1] * rad); self.rad = rad
        pts = []
        for sr in (-1, 1):
            for st in (-1, 1):
                for sy in (-1, 1):
                    for (cr, ct, cy) in ((ch, ch, 0), (ch, 0, ch), (0, ch, ch)):
                        lr, lt, ly = sr * (hr - cr), st * (ht - ct), sy * (hy - cy)
                        if sr < 0: lt *= nose; ly = ly * nose + drop
                        pts.append(self.pt(lr, lt, ly))
        facet(p, pts, mat)

    def pt(self, lr, lt, ly): return (self.c[0] + self.r[0] * lr + self.t[0] * lt, self.y + ly, self.c[1] + self.r[1] * lr + self.t[1] * lt)

    def box(self, lr, lt, ly, sr, st, sy, mat, **kw):
        x, y, z = self.pt(lr, lt, ly)
        self.p.box((x, -z, y - sy / 2), (st, sr, sy), mat, rot=math.radians(self.a) + math.pi, bottom=True, **kw)

    def bar(self, a, b, r, mat, segs=8): self.p.gbar(self.pt(*a), self.pt(*b), r, mat, segs)

    def dress(self, legs=True, vents=True):
        """the outer end's access door with latches, handle and placards, a vent grille, ribs, lifting lugs, the
        optics barrel in to the cabin's window, a conduit down to the deck, and the frame it stands on"""
        p, hr, ht, hy = self.p, self.hr, self.ht, self.hy
        self.box(hr + 0.006, 0, 0.02, 0.016, ht * 1.3, hy * 1.25, 'sim2')
        for (lt, ly) in ((-ht * 0.56, hy * 0.5), (-ht * 0.56, -hy * 0.45), (ht * 0.56, hy * 0.5), (ht * 0.56, -hy * 0.45)): self.box(hr + 0.02, lt, ly, 0.02, 0.05, 0.09, 'steel')
        self.bar((hr + 0.05, ht * 0.4, -0.1), (hr + 0.05, ht * 0.4, 0.12), 0.012, 'steel'); self.box(hr + 0.03, ht * 0.4, -0.1, 0.05, 0.03, 0.03, 'steel'); self.box(hr + 0.03, ht * 0.4, 0.12, 0.05, 0.03, 0.03, 'steel')
        self.box(hr + 0.018, -ht * 0.2, hy * 0.42, 0.01, ht * 0.5, 0.1, 'blue'); self.box(hr + 0.018, -ht * 0.3, hy * 0.2, 0.01, 0.16, 0.08, 'red'); self.box(hr + 0.018, -ht * 0.05, hy * 0.2, 0.01, 0.12, 0.08, 'yellow')
        if vents:
            self.box(hr + 0.016, -ht * 0.15, -hy * 0.32, 0.012, ht * 0.7, hy * 0.4, 'dark')
            for i in range(7): self.box(hr + 0.026, -ht * 0.15, -hy * 0.32 - hy * 0.17 + i * hy * 0.057, 0.014, ht * 0.68, 0.014, 'steel')
        # ribs and seams round the body, the top's lifting lugs
        for lr in (-hr * 0.3, hr * 0.38):
            for st in (-1, 1): self.box(lr, st * (ht + 0.004), 0, 0.045, 0.014, (hy - 0.14) * 2, 'seam')
            self.box(lr, 0, hy + 0.004, 0.045, (ht - 0.14) * 2, 0.014, 'seam')
        for st in (-1, 1):
            self.box(hr * 0.05, st * (ht + 0.012), hy * 0.1, hr * 0.55, 0.012, hy * 0.7, 'sim2')
            for (dr, dy) in ((-0.22, 0.3), (0.22, 0.3), (-0.22, -0.3), (0.22, -0.3)): self.box(hr * 0.05 + hr * dr, st * (ht + 0.02), hy * 0.1 + hy * dy, 0.03, 0.012, 0.03, 'steel')
            self.box(hr * 0.5, st * (ht - 0.3), hy + 0.03, 0.05, 0.02, 0.07, 'steel'); self.box(-hr * 0.4, st * (ht - 0.3) * 0.7, hy + 0.03, 0.05, 0.02, 0.07, 'steel')
        # the optics barrel from the nose in to the hull, with its flange
        zc = c['ty'] - self.y; rh, _ = R(max(c['prof'][-1][1], min(c['prof'][0][1], zc))); hull = self.rad - (rh + c['th'])
        self.bar((-hr + 0.05, 0, 0), (-hull + 0.02, 0, 0), min(0.3, hy * 0.42), 'dark', 14)
        self.bar((-hr - 0.01, 0, 0), (-hr + 0.03, 0, 0), min(0.36, hy * 0.5), 'steel', 14); self.bar((-hull + 0.02, 0, 0), (-hull + 0.06, 0, 0), min(0.34, hy * 0.47), 'steel', 14)
        # a flexible conduit out of the underside, down to the deck and along it
        bot = self.y - hy
        pts = [self.pt(hr * 0.5, -ht * 0.5, -hy + 0.02), self.pt(hr * 0.5, -ht * 0.5, -hy - min(0.3, bot * 0.4))]
        q = self.pt(hr * 0.62, -ht * 0.62, 0); pts.append((q[0], max(0.05, bot * 0.3), q[2])); q = self.pt(hr * 0.9, -ht * 0.8, 0); pts.append((q[0], 0.045, q[2]))
        p.gtube(pts, 0.035, 'black', 8)
        if legs:
            # four posts down to the deck, tied and braced
            ft = [(sr * (hr - 0.2), st * (ht - 0.16)) for sr in (-1, 1) for st in (-1, 1)]
            for (lr, lt) in ft:
                x, _, z = self.pt(lr, lt, 0); top = bot + 0.16
                p.box((x, -z, 0.0), (0.09, 0.09, top), 'frame', rot=math.radians(self.a)); p.box((x, -z, 0.0), (0.2, 0.2, 0.014), 'steel', rot=math.radians(self.a))
            if bot > 0.5:
                for st in (-1, 1):
                    self.bar((-(hr - 0.2), st * (ht - 0.16), -hy - bot + 0.1), (hr - 0.2, st * (ht - 0.16), -hy - 0.02), 0.02, 'frame'); self.bar((hr - 0.2, st * (ht - 0.16), -hy - bot + 0.1), (-(hr - 0.2), st * (ht - 0.16), -hy - 0.02), 0.02, 'frame')
                for sr in (-1, 1): self.bar((sr * (hr - 0.2), -(ht - 0.16), -hy - bot * 0.5), (sr * (hr - 0.2), ht - 0.16, -hy - bot * 0.5), 0.02, 'frame')
            for sr in (-1, 1): self.box(sr * (hr - 0.2), 0, -hy - 0.04, 0.1, (ht - 0.1) * 2, 0.08, 'frame')


def trainer():
    p = P('trainer', 'trainer'); room_pt = (0, 1.2, 0)
    # the cabin's shell: fine strips round the hatch (so the opening is true), broad panels the rest of the way round
    NEAR = 36; zs = [0.9, 0.6, 0.2, -0.2, -0.55, -0.9, -1.25, -1.6, -1.95, -2.05]
    def outward(a, z): return at(a, z, 1.0)
    nz = int(round((0.9 + 2.05) / 0.05))
    for j in range(nz):
        z0, z1 = 0.9 - j * 0.05, 0.9 - (j + 1) * 0.05
        for i in range(NEAR):
            a0, a1 = -NEAR + i * 2, -NEAR + (i + 1) * 2
            if hole((a0 + a1) / 2, (z0 + z1) / 2, 1.05): continue
            p.gquad([at(a0, z0), at(a1, z0), at(a1, z1), at(a0, z1)], ('simskin', 'simskin2')[(i // 9) % 2], outward((a0 + a1) / 2, (z0 + z1) / 2))
    for (z0, z1) in zip(zs, zs[1:]):
        for i in range(32):
            a0, a1 = NEAR + i * 9, NEAR + (i + 1) * 9
            p.gquad([at(a0, z0), at(a1, z0), at(a1, z1), at(a0, z1)], ('simskin', 'simskin2')[(i // 2 + (z0 < -0.3)) % 2], outward((a0 + a1) / 2, (z0 + z1) / 2))
    top = [at(i * 15, -2.05) for i in range(24)]; q = [Vector(G(*v)) for v in top]
    if (q[1] - q[0]).cross(q[2] - q[0]).z < 0: q = q[::-1]
    p.poly([tuple(v) for v in q], 'simskin2')
    # seams down the shell and two bolted bands round it
    for a in range(-162, 181, 18):
        for (z0, z1) in ((0.9 - j * 0.05, 0.9 - (j + 1) * 0.05) for j in range(nz)) if abs(a) <= NEAR else zip(zs, zs[1:]):
            if hole(a, (z0 + z1) / 2, 1.22): continue
            p.gquad([at(a - 0.5, z0, 0.004), at(a + 0.5, z0, 0.004), at(a + 0.5, z1, 0.004), at(a - 0.5, z1, 0.004)], 'seam', outward(a, (z0 + z1) / 2))
    for zb in (0.62, -1.3):
        for i in range(90):
            a0, a1 = -180 + i * 4, -176 + i * 4
            if hole((a0 + a1) / 2, zb, 1.25): continue
            p.gquad([at(a0, zb + 0.03, 0.007), at(a1, zb + 0.03, 0.007), at(a1, zb - 0.03, 0.007), at(a0, zb - 0.03, 0.007)], 'steel', outward((a0 + a1) / 2, zb))
            b = Vector(G(*at(a0 + 2, zb, 0.007))); nrm = (Vector(G(*at(a0 + 2, zb, 0.1))) - b).normalized(); p.cyl(tuple(b), 0.009, 0.006, 'dark', segs=6, axis=tuple(nrm))
    # the skirt it stands on
    for i in range(40):
        a0, a1 = i * 9, (i + 1) * 9
        p.gquad([at(a0, 0.9, 0.03), at(a1, 0.9, 0.03), at(a1, 0.78, 0.03), at(a0, 0.78, 0.03)], 'frame', outward(a0 + 4, 0.85))
        p.gquad([at(a0, 0.78, 0.03), at(a1, 0.78, 0.03), at(a1, 0.78, 0.0), at(a0, 0.78, 0.0)], 'frame', (0, 9, AXZ))
    WR.hatch_trim(p, c, R, at, room_pt)
    WR.hatch_step(p, c, R, at, False)
    # the display housings. Either side over the hatch: the two rendezvous windows' (high, clear of the grab bar)
    for a in (-34, 34):
        u = Unit(p, a, 1.95, 2.86, 0.72, 0.5, 0.52, ch=0.12, nose=0.7, drop=-0.12); u.dress(legs=False, vents=False)
        # each hangs from a post on the deck beside the step, with a strut and a bracket under it
        x, _, z = u.pt(0.42, math.copysign(0.3, a) * (1 if a > 0 else 1), 0)
        p.box((x, -z, 0.0), (0.1, 0.1, 2.86 - 0.52), 'frame', rot=math.radians(a)); p.box((x, -z, 0.0), (0.24, 0.24, 0.016), 'steel', rot=math.radians(a))
        u.box(0.42, 0, -0.52 - 0.04, 0.12, 0.9, 0.08, 'frame'); u.bar((0.42, math.copysign(0.3, a), -0.52 - 1.1), (-0.3, math.copysign(0.3, a), -0.52 - 0.04), 0.022, 'frame')
    # the side windows' (big, standing on the deck), the sextant's at the back, and two more at the quarters
    for (a, rad, y, hr, ht, hy, nose) in ((-82, 2.75, 1.55, 0.95, 0.78, 0.95, 0.6), (82, 2.75, 1.55, 0.95, 0.78, 0.95, 0.6), (180, 2.7, 1.75, 0.9, 1.0, 1.1, 0.55), (-131, 2.6, 2.05, 0.8, 0.6, 0.7, 0.65), (131, 2.6, 2.05, 0.8, 0.6, 0.7, 0.65)):
        Unit(p, a, rad, y, hr, ht, hy, nose=nose).dress()
    # on top: the docking window's housing over the apex on its ring, a beam back to the rear housing, a beacon
    topy = c['ty'] + 2.05
    p.gbar((0, topy, AXZ), (0, topy + 0.16, AXZ), 0.5, 'frame', 20); p.gbar((0, topy + 0.16, AXZ), (0, topy + 0.2, AXZ), 0.56, 'steel', 20)
    u = Unit(p, 180, 0.25, topy + 0.62, 0.75, 0.6, 0.42, ch=0.13, nose=0.8); u.box(0.756, 0, 0, 0.016, 0.8, 0.5, 'sim2')
    for lt in (-0.45, 0.45): u.box(0.3, lt, 0.44, 0.05, 0.02, 0.07, 'steel')
    for i in range(6): u.box(-0.1 + i * 0.1, 0.604, 0.05, 0.02, 0.012, 0.4, 'dark')
    p.gbar((0, topy + 0.5, AXZ + 0.9), (0, 2.9, AXZ + 1.9), 0.04, 'frame'); p.gbar((0.5, topy + 0.3, AXZ + 0.3), (1.6, 2.8, AXZ + 1.5), 0.03, 'frame'); p.gbar((-0.5, topy + 0.3, AXZ + 0.3), (-1.6, 2.8, AXZ + 1.5), 0.03, 'frame')
    p.gbar((0.3, topy + 1.04, AXZ + 0.2), (0.3, topy + 1.14, AXZ + 0.2), 0.05, 'steel', 10); p.gbar((0.3, topy + 1.14, AXZ + 0.2), (0.3, topy + 1.26, AXZ + 0.2), 0.06, 'red', 12)
    # two tall electronics racks on the deck at the back corners, doors, handles, vents, lamps
    for sx in (-1, 1):
        x, z = sx * 3.2, 6.45
        p.gbox((x, 1.05, z), (0.9, 2.1, 0.8), 'cream', batter=0.0); p.gbox((x, 1.05, z - 0.405), (0.84, 2.0, 0.012), 'sim2'); p.gbox((x, 1.05, z - 0.412), (0.012, 2.0, 0.012), 'seam')
        for dx in (-0.06, 0.06): p.gbox((x + dx, 1.1, z - 0.425), (0.02, 0.2, 0.03), 'steel')
        for i in range(6): p.gbox((x, 0.2 + i * 0.045, z - 0.416), (0.6, 0.016, 0.012), 'dark')
        for i, mat in enumerate(('red', 'green', 'yellow', 'green')): p.gbox((x - 0.24 + i * 0.07, 1.86, z - 0.416), (0.035, 0.035, 0.014), mat)
        p.gbox((x, 2.13, z), (0.94, 0.06, 0.84), 'frame')
    return p


def rail(p, a, b, posts=None, top=1.05, toe=True):
    """a guard rail from game (x, z) a to b on the platform's floor: top and middle tube, posts, toe board"""
    (ax, az), (bx, bz) = a, b; L = math.hypot(bx - ax, bz - az); n = posts or max(1, round(L / 1.1))
    for y in (top, top * 0.52): p.gbar((ax, y, az), (bx, y, bz), 0.021, 'yellow', 10)
    for i in range(n + 1):
        t = i / n; x, z = ax + (bx - ax) * t, az + (bz - az) * t
        p.gbar((x, 0, z), (x, top, z), 0.021, 'yellow', 10); p.gbar((x, 0, z), (x, 0.012, z), 0.05, 'steel', 10); p.dome((x, -z, top - 0.004), 0.021, 0.02, 'yellow', segs=10, rings=2)
    if toe: p.gbox(((ax + bx) / 2, 0.05, (az + bz) / 2), (abs(bx - ax) + 0.01 if abs(bx - ax) > 0.01 else 0.012, 0.1, abs(bz - az) + 0.01 if abs(bz - az) > 0.01 else 0.012), 'frame')


def gantry():
    p = P('gantry', 'gantry')
    x0, x1, z0, z1 = DECK
    # the deck: plate in panels with seams, a deep edge beam all round, joists under it
    nx, nzp = 6, 5
    for i in range(nx):
        for j in range(nzp):
            xa, xb = x0 + (x1 - x0) * i / nx, x0 + (x1 - x0) * (i + 1) / nx; za, zb = z0 + (z1 - z0) * j / nzp, z0 + (z1 - z0) * (j + 1) / nzp
            p.gquad([(xa + 0.006, 0, za + 0.006), (xb - 0.006, 0, za + 0.006), (xb - 0.006, 0, zb - 0.006), (xa + 0.006, 0, zb - 0.006)], 'deck', (0, 5, 4))
    p.gbox(((x0 + x1) / 2, -0.03, (z0 + z1) / 2), (x1 - x0, 0.05, z1 - z0), 'dark')
    for (cx, cz, sx, sz) in (((x0 + x1) / 2, z0, x1 - x0 + 0.1, 0.1), ((x0 + x1) / 2, z1, x1 - x0 + 0.1, 0.1), (x0, (z0 + z1) / 2, 0.1, z1 - z0), (x1, (z0 + z1) / 2, 0.1, z1 - z0)):
        p.gbox((cx, -0.14, cz), (sx, 0.28, sz), 'frame')
        p.gbox((cx, -0.01, cz), (sx + 0.04 if sx > 1 else 0.14, 0.02, sz + 0.04 if sz > 1 else 0.14), 'frame'); p.gbox((cx, -0.27, cz), (sx + 0.04 if sx > 1 else 0.14, 0.02, sz + 0.04 if sz > 1 else 0.14), 'frame')
    for i in range(1, 8): p.gbox((x0 + (x1 - x0) * i / 8, -0.15, (z0 + z1) / 2), (0.07, 0.2, z1 - z0 - 0.1), 'frame')
    for z in (3.3, 5.2): p.gbox(((x0 + x1) / 2, -0.17, z), (x1 - x0 - 0.1, 0.22, 0.09), 'frame')
    # its legs: square columns on bolted base plates, braced corner to corner along every outside face
    LX, LZ = (x0 + 0.1, -1.25, 1.25, x1 - 0.1), (z0 + 0.1, 4.25, z1 - 0.1)
    for x in LX:
        for z in LZ:
            p.gbox((x, (FLOOR - 0.28) / 2, z), (0.14, -FLOOR - 0.28, 0.14), 'frame'); p.gbox((x, FLOOR + 0.01, z), (0.34, 0.02, 0.34), 'steel'); p.gbox((x, -0.32, z), (0.24, 0.08, 0.24), 'frame')
            for (dx, dz) in ((-0.12, -0.12), (0.12, -0.12), (-0.12, 0.12), (0.12, 0.12)): p.gbar((x + dx, FLOOR + 0.02, z + dz), (x + dx, FLOOR + 0.04, z + dz), 0.018, 'dark', 6)
    for x in (LX[0], LX[-1]):
        for (za, zb) in zip(LZ, LZ[1:]): p.gbar((x, FLOOR + 0.1, za), (x, -0.36, zb), 0.026, 'frame'); p.gbar((x, -0.36, za), (x, FLOOR + 0.1, zb), 0.026, 'frame'); p.gbox((x, FLOOR + 0.75, (za + zb) / 2), (0.06, 0.06, zb - za), 'frame')
    for (xa, xb) in zip(LX, LX[1:]):
        p.gbar((xa, FLOOR + 0.1, LZ[-1]), (xb, -0.36, LZ[-1]), 0.026, 'frame'); p.gbar((xa, -0.36, LZ[-1]), (xb, FLOOR + 0.1, LZ[-1]), 0.026, 'frame')
        if xa < -1.3 or xa > 1.2: p.gbar((xa, FLOOR + 0.1, LZ[0]), (xb, -0.36, LZ[0]), 0.026, 'frame'); p.gbar((xa, -0.36, LZ[0]), (xb, FLOOR + 0.1, LZ[0]), 0.026, 'frame')
    # the entry platform in front of the hatch: carpet in strips with a metal edge, beams and legs under it
    px0, px1, pz0, pz1 = PLAT_X0, PLAT_X1, PLAT_Z0, z0 + 0.05
    p.gbox(((px0 + px1) / 2, -0.04, (pz0 + pz1) / 2), (px1 - px0, 0.08, pz1 - pz0), 'frame')
    n = 8
    for i in range(n):
        xa, xb = px0 + 0.03 + (px1 - px0 - 0.06) * i / n, px0 + 0.03 + (px1 - px0 - 0.06) * (i + 1) / n
        p.gquad([(xa, 0.004, pz0 + 0.03), (xb, 0.004, pz0 + 0.03), (xb, 0.004, pz1), (xa, 0.004, pz1)], 'carpet' if i % 2 else 'carpet2', (0, 5, 0))
    p.gbox(((px0 + px1) / 2, 0.004, pz0 + 0.015), (px1 - px0, 0.012, 0.03), 'alu')
    for x in (px0 + 0.015, px1 - 0.015): p.gbox((x, 0.004, (pz0 + pz1) / 2), (0.03, 0.012, pz1 - pz0), 'alu')
    for (cx, cz, sx, sz) in (((px0 + px1) / 2, pz0 + 0.05, px1 - px0, 0.1), (px0 + 0.05, (pz0 + pz1) / 2, 0.1, pz1 - pz0), (px1 - 0.05, (pz0 + pz1) / 2, 0.1, pz1 - pz0), ((px0 + px1) / 2, 0.6, px1 - px0, 0.08)): p.gbox((cx, -0.18, cz), (sx, 0.2, sz), 'frame')
    PL = [(px0 + 0.07, pz0 + 0.07), (px1 - 0.07, pz0 + 0.07), (STAIR_X - STAIR_W / 2 - 0.12, pz0 + 0.07)]
    for (x, z) in PL:
        p.gbox((x, (FLOOR - 0.28) / 2, z), (0.12, -FLOOR - 0.28, 0.12), 'frame'); p.gbox((x, FLOOR + 0.01, z), (0.3, 0.02, 0.3), 'steel')
    p.gbar((PL[0][0], FLOOR + 0.1, PL[0][1]), (PL[2][0], -0.3, PL[2][1]), 0.024, 'frame'); p.gbar((PL[0][0], -0.3, PL[0][1]), (PL[2][0], FLOOR + 0.1, PL[2][1]), 0.024, 'frame')
    for (x, z) in (PL[0], PL[1]): p.gbar((x, FLOOR + 0.1, z), (x, -0.3, z0), 0.024, 'frame'); p.gbar((x, -0.3, z), (x, FLOOR + 0.1, z0 + 0.1), 0.024, 'frame')
    # rails: round the platform (open at the stair's head and toward the hatch), and along the deck's front edge
    sx0, sx1 = STAIR_X - STAIR_W / 2, STAIR_X + STAIR_W / 2
    rail(p, (px0 + 0.03, pz0 + 0.03), (sx0 - 0.04, pz0 + 0.03)); rail(p, (sx1 + 0.04, pz0 + 0.03), (px1 - 0.03, pz0 + 0.03), posts=1)
    rail(p, (px0 + 0.03, pz0 + 0.03), (px0 + 0.03, pz1), posts=2); rail(p, (px1 - 0.03, pz0 + 0.03), (px1 - 0.03, pz1), posts=2)
    rail(p, (x0 + 0.05, z0 + 0.04), (px0 + 0.03, z0 + 0.04), posts=3); rail(p, (px1 - 0.03, z0 + 0.04), (x1 - 0.05, z0 + 0.04), posts=2)
    # the stair: two steel stringers, ten risers; each tread a steel pan with carpet and a bright nosing
    zf = lambda i: PLAT_Z0 - (NRISE - i) * RUN       # tread i's front edge (i = 1 .. 9; the platform is the tenth)
    ty = lambda i: FLOOR + i * RISE
    for x in (sx0 - 0.025, sx1 + 0.025):
        prism_x(p, [(zf(1) - 0.16, FLOOR), (zf(1) + 0.12, FLOOR), (PLAT_Z0 + 0.02, -0.3), (PLAT_Z0 + 0.02, -0.02), (PLAT_Z0 - 0.1, -0.02), (zf(1) - 0.16, FLOOR + 0.2)], x - 0.02, x + 0.02, 'frame')
    for i in range(1, NRISE):
        y, z = ty(i), zf(i)
        p.gbox((STAIR_X, y - 0.02, z + 0.15), (STAIR_W, 0.04, 0.3), 'steel'); p.gbox((STAIR_X, y + 0.004, z + 0.17), (STAIR_W - 0.04, 0.012, 0.25), 'carpet' if i % 2 else 'carpet2')
        p.gbox((STAIR_X, y - 0.012, z + 0.012), (STAIR_W, 0.05, 0.03), 'alu')
        for sx in (sx0 + 0.01, sx1 - 0.01): p.gbox((sx, y - 0.07, z + 0.15), (0.02, 0.06, 0.26), 'frame')
    p.gbox((STAIR_X, FLOOR + 0.006, zf(1) - 0.4), (STAIR_W + 0.2, 0.012, 0.7), 'rubber')
    # its handrails: parallel to the nosings, posts every third tread, turned in to the platform's posts at the top
    for x in (sx0 - 0.04, sx1 + 0.04):
        foot, head = (x, ty(1) + 0.92, zf(1) + 0.03), (x, 0.0 + 1.05, PLAT_Z0 + 0.03)
        for dy in (0, -0.45): p.gbar((foot[0], foot[1] + dy, foot[2]), (head[0], head[1] + dy + (0 if dy == 0 else -0.05), head[2]), 0.021, 'yellow', 10)
        for i in (1, 4, 7):
            t = (zf(i) + 0.03 - foot[2]) / (head[2] - foot[2]); yy = foot[1] + (head[1] - foot[1]) * t
            p.gbar((x, ty(i) - 0.04, zf(i) + 0.03), (x, yy, zf(i) + 0.03), 0.021, 'yellow', 10)
        p.gbar((x, ty(1) + 0.92, zf(1) + 0.03), (x, ty(1) + 0.92, zf(1) - 0.16), 0.021, 'yellow', 10); p.gbar((x, ty(1) + 0.92, zf(1) - 0.16), (x, FLOOR, zf(1) - 0.16), 0.021, 'yellow', 10); p.gbar((x, FLOOR, zf(1) - 0.16), (x, FLOOR + 0.012, zf(1) - 0.16), 0.05, 'steel', 10)
        p.dome((x, -(zf(1) - 0.16), ty(1) + 0.92 - 0.004), 0.021, 0.02, 'yellow', segs=10, rings=2)
    # under the deck: the hydraulic pack, the air handler with its duct up into the cabin, cable trays and drops
    p.gbox((2.3, FLOOR + 0.45, 4.6), (1.3, 0.8, 0.9), 'simskin', batter=0.02); p.gbox((2.3, FLOOR + 0.03, 4.6), (1.5, 0.06, 1.1), 'frame'); p.gbar((2.6, FLOOR + 0.85, 4.6), (2.6, FLOOR + 1.25, 4.6), 0.16, 'blue', 14); p.gbar((2.0, FLOOR + 0.85, 4.4), (2.0, FLOOR + 1.1, 4.4), 0.2, 'frame', 14)
    for i in range(5): p.gbox((2.3, FLOOR + 0.25 + i * 0.07, 4.145), (0.9, 0.02, 0.012), 'dark')
    p.gtube([(2.0, FLOOR + 1.1, 4.4), (2.0, FLOOR + 1.45, 4.4), (1.2, FLOOR + 1.5, 4.0), (0.8, -0.3, 3.8)], 0.03, 'black', 8); p.gtube([(2.6, FLOOR + 1.25, 4.6), (2.6, FLOOR + 1.5, 4.6), (1.5, FLOOR + 1.55, 4.2), (1.0, -0.3, 4.0)], 0.03, 'red', 8)
    p.gbox((-2.2, FLOOR + 0.6, 5.3), (1.1, 1.2, 1.0), 'cream', batter=0.01); p.gbox((-2.2, FLOOR + 0.6, 4.795), (0.8, 0.7, 0.012), 'dark')
    for i in range(9): p.gbox((-2.2, FLOOR + 0.3 + i * 0.075, 4.79), (0.78, 0.02, 0.014), 'steel')
    p.gtube([(-2.2, FLOOR + 1.2, 5.3), (-2.2, FLOOR + 1.5, 5.3), (-0.9, FLOOR + 1.55, 4.4), (-0.5, -0.05, 4.0)], 0.17, 'hose', 12)
    for i in range(7): p.gbar((-2.2 + 0.24 * i, FLOOR + 1.5 + 0.008 * i, 5.3 - 0.166 * i), (-2.2 + 0.24 * i + 0.04, FLOOR + 1.5 + 0.008 * i, 5.3 - 0.166 * i - 0.03), 0.18, 'steel', 12)
    p.gbox((0, -0.42, 6.2), (x1 - x0 - 0.6, 0.03, 0.4), 'steel')
    for sz in (-0.2, 0.2): p.gbox((0, -0.39, 6.2 + sz), (x1 - x0 - 0.6, 0.08, 0.015), 'steel')
    for i, mat in enumerate(('black', 'black', 'red', 'blue', 'hose', 'black')): p.gbar((x0 + 0.4, -0.385, 6.06 + i * 0.055), (x1 - 0.4, -0.385, 6.06 + i * 0.055), 0.02, mat, 6)
    for x in (-2.6, -1.3, 0, 1.3, 2.6): p.gbar((x, -0.42, 6.2), (x, -0.28, 6.2), 0.012, 'steel', 6)
    # (the cables drop to the floor trench on the computers' side)
    for i, mat in enumerate(('black', 'black', 'red', 'blue', 'hose')):
        zc = 6.06 + i * 0.055
        p.gtube([(x0 + 0.5, -0.385, zc), (x0 + 0.34 + i * 0.02, -0.5, zc), (x0 + 0.32 + i * 0.02, FLOOR + 0.3, zc - 0.3 - i * 0.1), (x0 + 0.36, FLOOR + 0.04, zc - 1.2 - i * 0.12)], 0.022, mat, 6)
    return p


def preview(out):
    """the look from where you stand in chapter 30, lit simply, without baking"""
    os.makedirs(out, exist_ok=True)
    obs = [trainer().obj(), gantry().obj()]
    sc = K.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('SAMPLES', 24)); sc.render.resolution_x, sc.render.resolution_y = 900, 620
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.5, 0.52, 1)
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, -4, FLOOR))
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.5; so = bpy.data.objects.new('s', sun); so.rotation_euler = (0.9, 0.2, 2.6); sc.collection.objects.link(so)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    for name, eye, look, lens in (('you', (-1.2, -0.3, -6.4), (0.3, 1.0, 2.0), 22), ('stair', (3.2, -0.3, -3.6), (0.8, 0.2, 0.5), 22), ('hatch', (-0.9, 1.6, -0.2), (0.1, 1.2, 2.0), 20), ('side', (-7.5, -0.3, 0.5), (0, 1.0, 3.5), 22), ('back', (4.5, 0.6, 11.5), (0, 1.0, 3.7), 22), ('top', (0.5, 7.5, -3.5), (0, 0.5, 3.0), 22)):
        co.location = G(*eye); d = Vector(G(*look)) - Vector(G(*eye)); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.lens = lens
        sc.render.filepath = os.path.join(out, 'sim_' + name + '.png'); bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'preview': preview(sys.argv[2])
    else:
        pieces = [trainer(), gantry()]
        for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
        K.bake_export(pieces, OUT, {'trainer': 2048, 'gantry': 2048}, samples=24, ao_strength=0.75, ao_distance=1.2)
