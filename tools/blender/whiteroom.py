# The white room at the top of the launch tower, modelled and baked in Blender (js/era3/whiteroom.js).
# Game coordinates throughout (x east, y up, z south: the spacecraft is beyond z = +1.6), turned into Blender's by G().
#   room          the clean room itself: tiled floor, panelled walls, lit ceiling, duct, bench, lockers, tool board,
#                 ventilator and hoses, handrails. Its south side is open to the spacecraft.
#   apollo_bay    the Command Module's flank filling that side (white boost cover, leaning away as the cone narrows),
#                 its hatch opening with a real rim, the boot curtains either side, the step, and the crew's grab bar
#                 overhead (they take it in both hands and swing their legs in)
#   gemini_bay    the same for Gemini: black shingled skin, two hatch openings side by side
#   apollo_hatch / gemini_hatch   the doors, in their own frame (x across, y toward the nose, z outward; origin: centre)
# The cabin behind the opening is the real one (tools/blender/cabins.py open -> cabins_open.glb), stood on its tail:
# js/era3/whiteroom.js puts it there with the same numbers as CRAFT below.
#   python3 -I tools/blender/whiteroom.py     (writes models/sets/whiteroom.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb, flat
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'whiteroom.glb')
K.reset()
EYE = 1.6
# where each cabin stands: cabin (x, y, z) -> room (-x, -z + ty, tz - y); its hatches (ang, z, w round, h along)
CRAFT = {
    'apollo': dict(prof=[(1.95, 0.9), (1.95, 0.6), (1.6, -0.2), (1.0, -1.25), (0.55, -1.95), (0.42, -2.05)], ty=0.92, tz=5.3, th=0.09, hatches=[(0, -0.2, 0.8, 0.9)], sector=62, z0=0.9, z1=-1.75),
    'gemini': dict(prof=[(1.15, 0.75), (1.15, 0.5), (0.95, -0.2), (0.62, -0.95), (0.42, -1.3)], ty=0.6, tz=4.4, th=0.06, hatches=[(-27, -0.5, 0.62, 1.2), (27, -0.5, 0.62, 1.2)], sector=80, z0=0.75, z1=-1.3),
}


def G(x, y, z): return (x, -z, y)


def paint(name, c, var=0.1, rough=0.6, grime=0.25):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(2.5, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(60, 3, 0.7).outputs['Fac'], 0.05, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x55524a)), m.ramp(m.noise(1.3, 6, 0.8).outputs['Fac'], [(0.6, 0), (0.95, grime)]))
    m.out(col, rough)


paint('wall', 0xeeeee8); paint('wall2', 0xe2e3dd); paint('seam', 0x9a9c96, 0.05); paint('ceil', 0xf4f4ee, 0.05); paint('lamp', 0xffffff, 0.0, 0.3, 0.0)
paint('tile', 0xdcdcd4, 0.12, 0.35); paint('tile2', 0xc9cac2, 0.12, 0.35); paint('grout', 0x7c7d78, 0.05)
paint('steel', 0xb9bcbc, 0.14, 0.4); paint('dark', 0x2c2e30, 0.1, 0.5); paint('black', 0x151617, 0.06, 0.6); paint('yellow', 0xd8b21c, 0.08, 0.5); paint('red', 0xb02a20, 0.08, 0.5)
paint('blue', 0x2a4a8a, 0.08); paint('green', 0x4f6a52, 0.1); paint('tan', 0xcfc6a8, 0.12, 0.8); paint('rubber', 0x74776f, 0.2, 0.9, 0.4); paint('canvas', 0xd9d6c6, 0.16, 0.9)
paint('bpc', 0xe9e8e0, 0.1, 0.55, 0.3); paint('bpc2', 0xdcdbd2, 0.1, 0.55, 0.3); paint('shingle', 0x1c1d20, 0.25, 0.5, 0.1); paint('shingle2', 0x26272b, 0.25, 0.45, 0.1)
paint('glass', 0x0c1420, 0.05, 0.1, 0.0); paint('hose', 0xcfd2cc, 0.1, 0.7); paint('alu', 0x8e9392, 0.14, 0.45)


class P(Piece):
    def gbox(self, c, s, mat, **kw):
        """a box centred on c = (x, y, z), size (sx, sy, sz), all in game axes"""
        self.box((c[0], -c[2], c[1] - s[1] / 2), (s[0], s[2], s[1]), mat, bottom=True, **kw)

    def gquad(self, pts, mat, face=None):
        """a quad of game points; face: a game point the front must look toward"""
        q = [Vector(G(*p)) for p in pts]
        if face is not None:
            n = (q[1] - q[0]).cross(q[2] - q[0]); c = sum(q, Vector()) / len(q)
            if n.dot(Vector(G(*face)) - c) < 0: q = q[::-1]
        self.poly([tuple(v) for v in q], mat)

    def gbar(self, a, b, r, mat, segs=8):
        a, b = Vector(G(*a)), Vector(G(*b)); d = b - a
        self.cyl(tuple(a), r, d.length, mat, segs=segs, axis=tuple(d))

    def gtube(self, pts, r, mat, segs=8):
        for a, b in zip(pts, pts[1:]): self.gbar(a, b, r, mat, segs)
        for p in pts[1:-1]: q = G(*p); self.dome((q[0], q[1], q[2] - r), r, r * 2, mat, segs=segs, rings=2)


def room():
    p = P('room', 'room')
    X, Z0, Z1, H = 1.7, -1.6, 1.6, 2.5
    inside = (0, 1.2, 0)
    # the floor: tiles, each its own quad so the grout shows, out to under the spacecraft
    n = 0
    z = Z0
    while z < 2.6:
        x = -X
        while x < X - 1e-6:
            p.gquad([(x + 0.006, 0, z + 0.006), (x + 0.334, 0, z + 0.006), (x + 0.334, 0, z + 0.334), (x + 0.006, 0, z + 0.334)], 'tile' if (n + int(round((z - Z0) / 0.34))) % 2 else 'tile2', (0, 1, 0)); n += 1; x += 0.34
        z += 0.34
    p.gquad([(-X, -0.004, Z0), (X, -0.004, Z0), (X, -0.004, 2.7), (-X, -0.004, 2.7)], 'grout', (0, 1, 0))
    # walls: north and west whole, east with its window, the south only outside the boot (|x| > 1.25)
    def wall(a, b, holes=()):
        """a wall from game (x, z) a to b, floor to ceiling, in 0.6 m panels with a seam strip between and rails"""
        ax, az = a; bx, bz = b; L = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / L, (bz - az) / L
        nseg = max(1, round(L / 0.6))
        for i in range(nseg):
            s0, s1 = L * i / nseg, L * (i + 1) / nseg
            for (y0, y1) in ((0.0, 0.9), (0.9, 2.5)):
                cells = [(s0, s1, y0, y1)]
                for (hs0, hs1, hy0, hy1) in holes:
                    nxt = []
                    for (c0, c1, d0, d1) in cells:
                        if hs1 <= c0 or hs0 >= c1 or hy1 <= d0 or hy0 >= d1: nxt.append((c0, c1, d0, d1)); continue
                        if hs0 > c0: nxt.append((c0, hs0, d0, d1))
                        if hs1 < c1: nxt.append((hs1, c1, d0, d1))
                        m0, m1 = max(c0, hs0), min(c1, hs1)
                        if hy0 > d0: nxt.append((m0, m1, d0, hy0))
                        if hy1 < d1: nxt.append((m0, m1, hy1, d1))
                    cells = nxt
                for (c0, c1, d0, d1) in cells:
                    p.gquad([(ax + ux * c0, d0, az + uz * c0), (ax + ux * c1, d0, az + uz * c1), (ax + ux * c1, d1, az + uz * c1), (ax + ux * c0, d1, az + uz * c0)], 'wall' if (i + (y0 > 0)) % 2 else 'wall2', inside)
            # the seam strip standing a little proud of the wall
            cx, cz = ax + ux * s1, az + uz * s1; nx, nz = -uz, ux
            if (inside[0] - cx) * nx + (inside[2] - cz) * nz < 0: nx, nz = -nx, -nz
            if i < nseg - 1 and not any(hs0 < s1 < hs1 for (hs0, hs1, _, _) in holes):
                p.gbox((cx + nx * 0.006, 1.25, cz + nz * 0.006), (0.03 if abs(ux) > 0.5 else 0.012, 2.5, 0.012 if abs(ux) > 0.5 else 0.03), 'seam')
        mx, mz = (ax + bx) / 2, (az + bz) / 2; nx, nz = -uz, ux
        if (inside[0] - mx) * nx + (inside[2] - mz) * nz < 0: nx, nz = -nx, -nz
        if not holes:
            for y, hh, mat in ((0.06, 0.12, 'seam'), (0.9, 0.05, 'steel')):
                p.gbox((mx + nx * 0.012, y, mz + nz * 0.012), (L if abs(ux) > 0.5 else 0.024, hh, 0.024 if abs(ux) > 0.5 else L), mat)
    wall((-X, Z0), (X, Z0)); wall((-X, Z1), (-X, Z0))
    wall((X, Z0), (X, Z1), holes=[(1.6 + 0.2 - 0.35, 1.6 + 0.2 + 0.35, 1.2, 1.7)])
    wall((-X, Z1), (-1.25, Z1)); wall((1.25, Z1), (X, Z1))
    # the window's frame (east)
    for (y, hh) in ((1.2, 0.04), (1.7, 0.04)): p.gbox((X - 0.02, y, 0.2), (0.06, hh, 0.78), 'steel')
    for dz in (-0.37, 0.37): p.gbox((X - 0.02, 1.45, 0.2 + dz), (0.06, 0.54, 0.04), 'steel')
    # the ceiling, with four lit panels, two filter grilles and the supply duct along the north side
    p.gquad([(-X, H, Z0), (X, H, Z0), (X, H, 3.4), (-X, H, 3.4)], 'ceil', inside)
    for (x, z) in ((-0.8, -0.6), (0.8, -0.6), (-0.8, 0.7), (0.8, 0.7)):
        p.gbox((x, H - 0.02, z), (0.96, 0.04, 0.56), 'steel'); p.gbox((x, H - 0.045, z), (0.86, 0.012, 0.46), 'lamp')
        for i in range(1, 4): p.gbox((x - 0.43 + i * 0.215, H - 0.052, z), (0.008, 0.01, 0.46), 'steel')
    for x in (-0.8, 0.8):
        p.gbox((x, H - 0.015, 0.05), (0.54, 0.03, 0.54), 'steel')
        for i in range(9): p.gbox((x, H - 0.04, -0.2 + i * 0.0625), (0.48, 0.02, 0.012), 'dark')
    p.gbox((0, 2.3, -1.44), (3.3, 0.26, 0.3), 'steel')
    for i in range(7): p.gbox((-1.5 + i * 0.5, 2.3, -1.44), (0.03, 0.28, 0.32), 'seam')
    for x in (-1.0, 0.0, 1.0): p.gbox((x, 2.16, -1.36), (0.3, 0.03, 0.12), 'dark')
    # the bench on the north wall with helmet bags, the lockers over it, overshoes below
    p.gbox((0.6, 0.45, -1.36), (1.44, 0.04, 0.44), 'steel')
    for x in (-0.08, 1.28): p.gbox((x, 0.215, -1.36), (0.04, 0.43, 0.4), 'steel')
    p.gbox((0.6, 0.12, -1.36), (1.36, 0.03, 0.4), 'steel')
    for i, x in enumerate((0.15, 0.6, 1.03)):
        p.gbox((x, 0.6, -1.37), (0.3, 0.26, 0.28), 'canvas', batter=0.03); p.gbox((x, 0.745, -1.37), (0.18, 0.03, 0.04), 'dark'); p.gbox((x, 0.6, -1.225), (0.12, 0.08, 0.01), 'blue' if i != 1 else 'red')
    for x in (0.2, 0.44): p.gbox((x, 0.175, -1.3), (0.13, 0.08, 0.3), 'wall', batter=0.02)
    for i in range(3):
        x = 0.12 + i * 0.48
        p.gbox((x, 2.0, -1.44), (0.46, 0.5, 0.3), 'wall2'); p.gbox((x, 2.0, -1.285), (0.42, 0.46, 0.02), 'wall'); p.gbox((x + 0.16, 1.96, -1.27), (0.025, 0.1, 0.03), 'steel'); p.gbox((x, 2.17, -1.272), (0.2, 0.05, 0.008), 'blue')
        for j in range(4): p.gbox((x - 0.1 + j * 0.03, 1.82, -1.272), (0.012, 0.05, 0.008), 'dark')
    # the tool board on the west wall: every tool on its hooks, with its black outline
    p.gbox((-1.68, 1.45, -0.3), (0.03, 0.72, 0.94), 'tan')
    for (dz, dy, w, h, mat) in ((-0.34, 0.2, 0.05, 0.22, 'steel'), (-0.2, 0.2, 0.05, 0.26, 'red'), (-0.04, 0.24, 0.14, 0.05, 'steel'), (0.16, 0.2, 0.05, 0.2, 'alu'), (0.32, 0.2, 0.09, 0.16, 'steel'),
                               (-0.28, -0.15, 0.18, 0.05, 'alu'), (0.0, -0.15, 0.05, 0.22, 'yellow'), (0.25, -0.17, 0.15, 0.15, 'steel'), (-0.04, 0.1, 0.03, 0.14, 'red'), (0.36, -0.2, 0.04, 0.2, 'alu')):
        p.gbox((-1.662, 1.45 + dy, -0.3 + dz), (0.008, h + 0.03, w + 0.03), 'black'); p.gbox((-1.652, 1.45 + dy, -0.3 + dz), (0.02, h, w), mat)
        p.gbox((-1.65, 1.45 + dy + h / 2 + 0.02, -0.3 + dz), (0.03, 0.012, 0.012), 'steel')
    # the portable ventilator by the east wall, its two ribbed suit hoses running across the floor to the hatch
    p.gbox((1.42, 0.36, 1.0), (0.42, 0.6, 0.36), 'wall2', batter=0.01); p.gbox((1.205, 0.5, 1.0), (0.012, 0.22, 0.28), 'dark')
    for i in range(6): p.gbox((1.198, 0.42 + i * 0.032, 1.0), (0.008, 0.012, 0.26), 'steel')
    for dz in (-0.14, 0.14): p.gbar((1.3, 0.04, 1.0 + dz), (1.54, 0.04, 1.0 + dz), 0.045, 'black', 10)
    p.gtube([(1.6, 0.66, 0.86), (1.6, 1.12, 0.86), (1.3, 1.12, 0.86)], 0.013, 'steel', 6)
    for k, (z0, mat) in enumerate(((0.94, 'blue'), (1.06, 'red'))):
        pts = [(1.3 + (0.62 - 1.3) * t, max(0.045, 0.6 - math.sin(t * math.pi) * 0.1 - t * 0.5 + (0.3 if t > 0.92 else 0) * (t - 0.92) / 0.08), z0 + t * (0.66 + k * 0.06)) for t in [i / 22 for i in range(23)]]
        for i, (a, b) in enumerate(zip(pts, pts[1:])): p.gbar(a, b, 0.036 if i % 2 else 0.03, 'hose' if i % 2 else mat, 8)
    # cable tray along the east wall at the ceiling, the intercom and the phone, a coil of hose on its hook
    p.gbox((1.6, 2.2, 0.2), (0.16, 0.03, 2.6), 'steel')
    for i, mat in enumerate(('black', 'red', 'blue', 'hose')): p.gbar((1.55 + i * 0.033, 2.235, -1.1), (1.55 + i * 0.033, 2.235, 1.5), 0.012, mat, 6)
    for z in (-0.9, -0.2, 0.5, 1.2): p.gbox((1.6, 2.33, z), (0.02, 0.24, 0.02), 'steel')
    p.gbox((1.62, 1.4, -0.6), (0.12, 0.3, 0.2), 'dark'); p.gbox((1.555, 1.44, -0.6), (0.012, 0.1, 0.12), 'steel'); p.gbox((1.57, 1.3, -0.6), (0.05, 0.05, 0.16), 'black')
    p.gbox((1.63, 1.42, -1.05), (0.1, 0.26, 0.22), 'alu')
    for i, mat in enumerate(('red', 'green', 'yellow')): p.gbar((1.58, 1.5 - i * 0.07, -1.05), (1.56, 1.5 - i * 0.07, -1.05), 0.02, mat, 8)
    for i in range(16):
        a0, a1 = i / 16 * 2 * math.pi, (i + 1) / 16 * 2 * math.pi
        p.gbar((1.65, 1.75 + math.sin(a0) * 0.16, 1.2 + math.cos(a0) * 0.16), (1.65, 1.75 + math.sin(a1) * 0.16, 1.2 + math.cos(a1) * 0.16), 0.03, 'black', 6)
    p.gbox((1.66, 1.93, 1.2), (0.06, 0.05, 0.05), 'steel')
    # a fire bottle on the west wall by the boot, handrails on the south wall stubs
    p.gbar((-1.6, 0.34, 1.25), (-1.6, 0.76, 1.25), 0.07, 'red', 12); p.gbar((-1.6, 0.76, 1.25), (-1.6, 0.86, 1.25), 0.03, 'dark', 8); p.gbox((-1.6, 0.88, 1.21), (0.03, 0.03, 0.12), 'dark'); p.gbox((-1.69, 1.0, 1.25), (0.012, 0.22, 0.2), 'red')
    for sx in (-1, 1):
        p.gtube([(sx * 1.48, 0.7, 1.58), (sx * 1.48, 0.7, 1.46), (sx * 1.48, 1.45, 1.46), (sx * 1.48, 1.45, 1.58)], 0.02, 'yellow', 8)
    return p


def hull_fn(c):
    prof = c['prof']
    def R(z):
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            if (z0 - z) * (z1 - z) <= 0 and z0 != z1: return r0 + (r1 - r0) * (z - z0) / (z1 - z0), (r1 - r0) / (z1 - z0)
        return (prof[0][0], 0.0) if z > prof[0][1] else (prof[-1][0], 0.0)
    def at(a, z, lift=0.0):
        """game point on the outer skin at cabin angle a (deg), cabin z; lift: further out along the normal"""
        r, k = R(z); ar = math.radians(a); q = math.sqrt(1 + k * k)
        x, y, zz = (r + c['th']) * math.sin(ar), EYE + (r + c['th']) * math.cos(ar), z
        nx, ny, nz = math.sin(ar) / q, math.cos(ar) / q, -k / q
        x += nx * lift; y += ny * lift; zz += nz * lift
        return (-x, -zz + c['ty'], c['tz'] - y)
    def hole(a, z, grow=1.0):
        for (ha, hz, w, h) in c['hatches']:
            r0, k = R(hz); u = math.radians((a - ha + 180) % 360 - 180) * r0 / (w / 2 * grow); v = (z - hz) * math.sqrt(1 + k * k) / (h / 2 * grow)
            if u ** 4 + v ** 4 < 1: return True
        return False
    return R, at, hole


def hatch_trim(p, c, R, at, room_pt):
    """each hatch opening: the tunnel through the hull's thickness, a raised rim outside with its bolts, the seal"""
    for (ha, hz, w, h) in c['hatches']:
        r0, k = R(hz); q = math.sqrt(1 + k * k); n = 56
        def rim(i, grow, lift):
            t = 2 * math.pi * i / n; cu, sv = math.cos(t), math.sin(t)
            u = math.copysign(abs(cu) ** 0.5, cu); v = math.copysign(abs(sv) ** 0.5, sv)
            return at(ha + math.degrees(u * w / 2 * grow / r0), hz + v * h / 2 * grow / q, lift)
        for i in range(n):
            j = i + 1
            # the tunnel
            p.gquad([rim(i, 1.0, -c['th'] - 0.02), rim(j, 1.0, -c['th'] - 0.02), rim(j, 1.0, 0.02), rim(i, 1.0, 0.02)], 'alu', rim(0, 0.0, 0))
            # the rim's face
            p.gquad([rim(i, 1.0, 0.02), rim(j, 1.0, 0.02), rim(j, 1.13, 0.02), rim(i, 1.13, 0.02)], 'alu', room_pt)
            p.gquad([rim(i, 1.13, 0.02), rim(j, 1.13, 0.02), rim(j, 1.16, 0.0), rim(i, 1.16, 0.0)], 'alu', room_pt)
            # the seal
            p.gquad([rim(i, 0.985, 0.0), rim(j, 0.985, 0.0), rim(j, 1.0, 0.022), rim(i, 1.0, 0.022)], 'black', room_pt)
            if i % 2 == 0:
                b = Vector(G(*rim(i, 1.065, 0.02))); nrm = (Vector(G(*rim(i, 1.065, 0.05))) - b).normalized(); p.cyl(tuple(b), 0.011, 0.01, 'steel', segs=6, axis=tuple(nrm))


# the Apollo crew's grab bar: over the hatch, above head height, out from the hull on two braced brackets
# (js/era3/whiteroom.js BAR uses the same numbers: 0.5 above the opening's top, 0.45 out toward the room)
BAR_UP, BAR_OUT, BAR_HALF = 0.5, 0.45, 0.4


def hatch_step(p, c, R, at, gem):
    """the step up to the sill with its hazard edge, and the grab bar over each hatch"""
    for (ha, hz, w, h) in c['hatches']:
        cx, cy, cz = at(ha, hz); r0, k = R(hz); q = math.sqrt(1 + k * k)
        sill = at(ha, hz + h / 2 / q); top = at(ha, hz - h / 2 / q)
        sw = w + 0.36
        p.gbox((cx, 0.11, (1.05 + sill[2]) / 2 + 0.1), (sw, 0.22, sill[2] - 1.05 + 0.2), 'alu')
        nst = 9
        for i in range(nst): p.gbox((cx - sw / 2 + (i + 0.5) * sw / nst, 0.224, 1.1), (sw / nst + 0.002, 0.008, 0.1), 'black' if i % 2 else 'yellow')
        for i in range(8): p.gbox((cx, 0.224, 1.22 + i * 0.07), (sw - 0.06, 0.006, 0.02), 'dark')
        if gem:
            bz = top[2] - 0.12; by = top[1] + 0.2
            p.gtube([(cx - w / 2 + 0.06, by, bz + 0.16), (cx - w / 2 + 0.06, by, bz), (cx + w / 2 - 0.06, by, bz), (cx + w / 2 - 0.06, by, bz + 0.16)], 0.018, 'yellow', 8)
            continue
        p.gbox((cx, 0.36, sill[2] - 0.12), (sw - 0.2, 0.28, 0.3), 'alu'); p.gbox((cx, 0.504, sill[2] - 0.12), (sw - 0.24, 0.008, 0.26), 'dark')
        by, bz = top[1] + BAR_UP, top[2] - BAR_OUT
        # the bar itself: yellow steel tube with two black rubber grips where the hands go, end caps
        p.gbar((cx - BAR_HALF - 0.06, by, bz), (cx + BAR_HALF + 0.06, by, bz), 0.019, 'yellow', 12)
        for sx in (-1, 1):
            p.gbar((cx + sx * 0.12, by, bz), (cx + sx * 0.34, by, bz), 0.024, 'black', 12)
            p.gbar((cx + sx * (BAR_HALF + 0.06), by, bz), (cx + sx * (BAR_HALF + 0.075), by, bz), 0.026, 'steel', 12)
            # each bracket: an arm straight back to the hull, a brace up to it, a bolted foot plate on the skin at each
            for (dy, rr) in ((0.03, 0.016), (0.42, 0.013)):
                zc = c['ty'] - (by + dy); rh, kh = R(zc); a = math.degrees(math.asin(max(-1, min(1, -sx * BAR_HALF / (rh + c['th'])))))
                foot = at(a, zc, 0.0); out = at(a, zc, 0.02)
                p.gbar((cx + sx * BAR_HALF, by, bz), out, rr, 'steel', 8)
                fb = Vector(G(*foot)); nrm = (Vector(G(*out)) - fb).normalized()
                p.cyl(tuple(fb), 0.045, 0.014, 'steel', segs=10, axis=tuple(nrm))
                for j in range(4):
                    u = nrm.orthogonal().normalized(); v = nrm.cross(u); o = fb + (u * math.cos(j * 1.5708 + 0.785) + v * math.sin(j * 1.5708 + 0.785)) * 0.032 + nrm * 0.014
                    p.cyl(tuple(o), 0.007, 0.006, 'dark', segs=6, axis=tuple(nrm))
            p.gbar((cx + sx * BAR_HALF, by - 0.03, bz), (cx + sx * BAR_HALF, by + 0.03, bz), 0.028, 'steel', 10)


def bay(kind):
    c = CRAFT[kind]; p = P(kind + '_bay', kind + '_bay'); R, at, hole = hull_fn(c)
    A = c['sector']; gem = kind == 'gemini'
    room_pt = (0, 1.2, 0)
    # the skin: narrow strips round the hull, alternating shade (Apollo: the cover's gores; Gemini: shingle rows)
    da, dz = 2.0, 0.05
    nz = int(round((c['z0'] - c['z1']) / dz)); na = int(2 * A / da)
    for j in range(nz):
        z0, z1 = c['z0'] - j * dz, c['z0'] - (j + 1) * dz
        for i in range(na):
            a0, a1 = -A + i * da, -A + (i + 1) * da
            if hole((a0 + a1) / 2, (z0 + z1) / 2, 1.05): continue
            mat = ('shingle', 'shingle2')[(j // 2 + (i // 4 if (j // 2) % 2 else (i + 2) // 4)) % 2] if gem else ('bpc', 'bpc2')[(i // 9) % 2]
            p.gquad([at(a0, z0), at(a1, z0), at(a1, z1), at(a0, z1)], mat, room_pt)
    if gem:   # the shingles' lapped edges: a thin dark lip every second row
        for j in range(0, nz, 2):
            z0 = c['z0'] - j * dz
            for i in range(na):
                a0, a1 = -A + i * da, -A + (i + 1) * da
                if hole((a0 + a1) / 2, z0, 1.12): continue
                p.gquad([at(a0, z0, 0.006), at(a1, z0, 0.006), at(a1, z0 - 0.012, 0.0), at(a0, z0 - 0.012, 0.0)], 'black', room_pt)
    else:      # the boost cover's seams and bolt rows
        for a in range(-54, 55, 18):
            for j in range(nz):
                z0, z1 = c['z0'] - j * dz, c['z0'] - (j + 1) * dz
                if hole(a, (z0 + z1) / 2, 1.2): continue
                p.gquad([at(a - 0.5, z0, 0.004), at(a + 0.5, z0, 0.004), at(a + 0.5, z1, 0.004), at(a - 0.5, z1, 0.004)], 'seam', room_pt)
    hatch_trim(p, c, R, at, room_pt)
    # the boot: grey curtain walls from the room's south wall back past the hull, either side, pleated; and overhead
    for sx in (-1, 1):
        for i in range(12):
            z0, z1 = 1.6 + i * 0.15, 1.6 + (i + 1) * 0.15; x0 = sx * (1.25 + (0.03 if i % 2 else 0)); x1 = sx * (1.25 + (0 if i % 2 else 0.03))
            p.gquad([(x0, 0, z0), (x1, 0, z1), (x1, 2.5, z1), (x0, 2.5, z0)], 'rubber', room_pt)
        p.gbox((sx * 1.25, 1.25, 1.6), (0.07, 2.5, 0.07), 'steel')
    # behind it all, the service structure's wall closes the bay (steel sheet on girders)
    p.gquad([(-1.3, 0, 3.38), (1.3, 0, 3.38), (1.3, 2.5, 3.38), (-1.3, 2.5, 3.38)], 'seam', room_pt)
    for x in (-0.9, -0.3, 0.3, 0.9): p.gbox((x, 1.25, 3.36), (0.06, 2.5, 0.05), 'steel')
    for y in (0.6, 1.5, 2.3): p.gbox((0, y, 3.365), (2.6, 0.05, 0.04), 'steel')
    hatch_step(p, c, R, at, gem)
    return p


def hatch(kind):
    """the door, in its own frame: Blender x across, z toward the nose, -y outward (so the GLB's z is outward)"""
    p = P(kind + '_hatch', 'hatch'); gem = kind == 'gemini'
    w, h = (0.66, 1.24) if gem else (0.86, 0.96)
    def b(c, s, mat, **kw): p.box((c[0], -c[2], c[1] - s[1] / 2), (s[0], s[2], s[1]), mat, bottom=True, **kw)   # (x across, y nose, z out)
    skin = 'shingle' if gem else 'bpc'
    b((0, 0, 0.0), (w, h, 0.07), 'alu'); b((0, 0, 0.04), (w - 0.03, h - 0.03, 0.012), skin)
    # the inner face: a deep frame, pressure ribs, the latch gear all round and its handle
    for (x, y, sx, sy) in ((0, h / 2 - 0.035, w - 0.04, 0.05), (0, -h / 2 + 0.035, w - 0.04, 0.05), (w / 2 - 0.035, 0, 0.05, h - 0.04), (-w / 2 + 0.035, 0, 0.05, h - 0.04)): b((x, y, -0.05), (sx, sy, 0.04), 'steel')
    for i in range(1, 4): b((0, -h / 2 + i * h / 4, -0.045), (w - 0.12, 0.022, 0.02), 'steel')
    for i in range(10):
        t = i / 10 * 4; side = int(t); f = t - side; u, v = ((f * 2 - 1, 1), (1, 1 - f * 2), (1 - f * 2, -1), (-1, f * 2 - 1))[side]
        b((u * (w / 2 - 0.035), v * (h / 2 - 0.035), -0.075), (0.05, 0.05, 0.02), 'dark')
    # the window, with its frame, on both faces
    wy = h * 0.2 if not gem else h * 0.3
    for z, s in ((0.05, 1), (-0.062, -1)):
        b((0, wy, z), (0.3 if not gem else 0.34, 0.3 if not gem else 0.26, 0.012), 'steel'); b((0, wy, z + s * 0.004), (0.24 if not gem else 0.28, 0.24 if not gem else 0.2, 0.012), 'glass')
    # outside: the handle in its recess; inside: the gearbox and the pump handle
    b((w * 0.22, -h * 0.18, 0.05), (0.22, 0.12, 0.012), 'dark'); p.cyl((w * 0.14, -0.065, -h * 0.18), 0.012, 0.16, 'steel', segs=8, axis='X')
    b((-w * 0.2, -h * 0.2, -0.08), (0.16, 0.26, 0.08), 'dark'); p.cyl((-w * 0.2, 0.12, -h * 0.2 + 0.02), 0.014, 0.2, 'steel', segs=8, axis=(0.3, 0.2, 1)); p.cyl((-w * 0.2 + 0.06, 0.15, -h * 0.2 + 0.2), 0.02, 0.07, 'black', segs=8, axis=(0.3, 0.2, 1))
    return p


if __name__ == '__main__':
    pieces = [room(), bay('apollo'), bay('gemini'), hatch('apollo'), hatch('gemini')]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'room': 2048, 'apollo_bay': 2048, 'gemini_bay': 1024, 'hatch': 1024}, samples=24, ao_strength=0.8, ao_distance=0.5)
