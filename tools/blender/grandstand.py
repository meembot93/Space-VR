# The press site's bleachers at Kennedy Space Center (js/era3/grandstand.js; chapters 20 and 30), modelled and baked
# in Blender. Real bleachers: for every row a SEAT board to sit on and, lower and in front of it, a FOOT board for the
# feet (the row in front sits just below and ahead of that), on steel frames; so people sit ON it with their feet on
# something, not sunk in a step.
# Game coordinates: x along the rows, y up, the crowd looks toward -z; the front row's feet are on the ground at z 0.
#   bleacher   five rows, 14 m wide: frames every 2 m (sloped stringer, posts, ties, braces, base plates), seat planks,
#              double foot planks, kick boards, end rails stepping up, a back rail, steps up each end
#   roof       (the roofed press grandstand of chapter 30) corrugated sheet on trusses and six posts, fascia, gutter,
#              downpipes, strip lamps and two horn loudspeakers under it
# The numbers ROWS, RISE, RUN, SEAT_H, SEAT_Z are copied in js/era3/grandstand.js (where each person sits).
#   python3 -I tools/blender/grandstand.py              (writes models/sets/grandstand.glb)
#   python3 -I tools/blender/grandstand.py preview DIR
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb
import bpy
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'grandstand.glb')
K.reset()
ROWS, RISE, RUN, SEAT_H, SEAT_Z, W = 5, 0.36, 0.75, 0.44, 0.42, 14.0
BACK = SEAT_Z + (ROWS - 1) * RUN + 0.36          # the back edge


def G(x, y, z): return (x, -z, y)


def paint(name, c, var=0.1, rough=0.6, grime=0.25):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(2.5, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(60, 3, 0.7).outputs['Fac'], 0.05, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x55524a)), m.ramp(m.noise(1.3, 6, 0.8).outputs['Fac'], [(0.6, 0), (0.95, grime)]))
    m.out(col, rough)


def planks(name, c, c2):
    """weathered boards: grain along x, each plank its own shade"""
    m = M(name)
    g = m.wave(3.0, 'Y', 6.0, 3).outputs['Fac']
    col = m.mix(m.rgb(srgb(c)), m.rgb(srgb(c2)), g)
    col = m.mix(col, m.noise(0.6, 2).outputs['Fac'], 0.18, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x4a4438)), m.ramp(m.noise(4, 6, 0.8).outputs['Fac'], [(0.62, 0), (0.95, 0.35)]))
    m.out(col, 0.85)


planks('plank', 0xb9a47c, 0xa08c66); planks('plank2', 0xa9966f, 0x94815c)
paint('steel', 0x8f9698, 0.14, 0.45, 0.35); paint('galv', 0xb4babb, 0.16, 0.4, 0.3); paint('dark', 0x34373a, 0.1, 0.5); paint('white', 0xe6e4da, 0.08, 0.6, 0.3)
paint('roof', 0xdad8cc, 0.1, 0.5, 0.35); paint('roof2', 0xc4c3b8, 0.1, 0.5, 0.35); paint('green', 0x3f5a48, 0.1, 0.6); paint('lamp', 0xfffbe8, 0.0, 0.3, 0.0); paint('concrete', 0xa9a69b, 0.14, 0.9, 0.4)


class P(Piece):
    def gbox(self, c, s, mat, **kw): self.box((c[0], -c[2], c[1] - s[1] / 2), (s[0], s[2], s[1]), mat, bottom=True, **kw)

    def gquad(self, pts, mat, face=None):
        q = [Vector(G(*p)) for p in pts]
        if face is not None:
            n = (q[1] - q[0]).cross(q[2] - q[0]); c = sum(q, Vector()) / len(q)
            if n.dot(Vector(G(*face)) - c) < 0: q = q[::-1]
        self.poly([tuple(v) for v in q], mat)

    def gbar(self, a, b, r, mat, segs=8):
        a, b = Vector(G(*a)), Vector(G(*b)); d = b - a
        self.cyl(tuple(a), r, d.length, mat, segs=segs, axis=tuple(d))

    def beam(self, a, b, w, h, mat):
        """a rectangular member from game point a to b (in a plane of constant x, or level): w across x, h deep"""
        ax, ay, az = a; bx, by, bz = b
        if abs(ax - bx) < 1e-6:
            d = math.hypot(by - ay, bz - az); ny, nz = -(bz - az) / d * h / 2, (by - ay) / d * h / 2
            pts = [(ay + ny, az + nz), (by + ny, bz + nz), (by - ny, bz - nz), (ay - ny, az - nz)]; n = 4
            for i in range(n):
                (y0, z0), (y1, z1) = pts[i], pts[(i + 1) % n]; my, mz = (ay + by) / 2, (az + bz) / 2
                self.gquad([(ax - w / 2, y0, z0), (ax + w / 2, y0, z0), (ax + w / 2, y1, z1), (ax - w / 2, y1, z1)], mat, (ax, my + (y0 + y1 - 2 * my) * 4, mz + (z0 + z1 - 2 * mz) * 4))
            for x, o in ((ax - w / 2, ax - 5), (ax + w / 2, ax + 5)): self.gquad([(x, y, z) for (y, z) in pts], mat, (o, (ay + by) / 2, (az + bz) / 2))
        else:
            self.gbox(((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), (abs(bx - ax), h, w), mat)


def seat_y(r): return SEAT_H + r * RISE
def seat_z(r): return SEAT_Z + r * RUN
def foot_y(r): return r * RISE


def bleacher():
    p = P('bleacher', 'bleacher'); hw = W / 2
    # the boards: a seat plank per row (rounded front edge), two foot planks per row above the first, a kick board
    for r in range(ROWS):
        y, z = seat_y(r), seat_z(r)
        for i in range(4):   # (four lengths end to end, a hair apart, alternate shades)
            x0, x1 = -hw + i * W / 4 + 0.004, -hw + (i + 1) * W / 4 - 0.004
            p.gbox(((x0 + x1) / 2, y - 0.022, z), (x1 - x0, 0.044, 0.27), 'plank' if (i + r) % 2 else 'plank2')
            p.gbar((x0, y - 0.022, z - 0.135), (x1, y - 0.022, z - 0.135), 0.022, 'plank' if (i + r) % 2 else 'plank2', 6)
            if r:
                fy = foot_y(r)
                for k, dz in enumerate((-0.47, -0.26)): p.gbox(((x0 + x1) / 2, fy - 0.02, z + dz), (x1 - x0, 0.04, 0.195), 'plank2' if (i + r + k) % 2 else 'plank')
                p.gbox(((x0 + x1) / 2, fy + 0.07, z - 0.585), (x1 - x0, 0.14, 0.022), 'plank' if (i + r) % 2 else 'plank2')
        for x in [-hw + 0.5 + j * 1.0 for j in range(int(W))]:   # (bolt heads down each seat)
            p.gbar((x, y, z - 0.07), (x, y + 0.004, z - 0.07), 0.012, 'dark', 6); p.gbar((x, y, z + 0.07), (x, y + 0.004, z + 0.07), 0.012, 'dark', 6)
    # the frames, every two metres: a sloped stringer under the foot boards, a post and bracket under every seat,
    # a ground sill on base plates, a tall back post, cross braces
    top_y, back_z = foot_y(ROWS - 1), BACK
    FX = [-hw + 0.06 + i * (W - 0.12) / 7 for i in range(8)]
    for x in FX:
        p.beam((x, -0.02, 0.1), (x, top_y - 0.07, back_z - 0.1 - 0.2), 0.05, 0.1, 'steel')
        p.gbox((x, 0.03, back_z / 2), (0.07, 0.06, back_z + 0.2), 'steel')
        for z in (0.1, back_z / 2, back_z - 0.05): p.gbox((x, 0.006, z), (0.22, 0.012, 0.22), 'galv')
        for r in range(ROWS):
            y, z = seat_y(r), seat_z(r)
            p.gbox((x, (y - 0.044) / 2 + 0.03, z + 0.06), (0.05, y - 0.044 - 0.06, 0.05), 'steel'); p.gbox((x, y - 0.064, z), (0.05, 0.04, 0.3), 'steel')
            if r: p.gbox((x, foot_y(r) - 0.06, z - 0.36), (0.05, 0.04, 0.46), 'steel'); p.gbox((x, (foot_y(r) - 0.08) / 2 + 0.03, z - 0.5), (0.04, foot_y(r) - 0.08 - 0.06, 0.04), 'steel')
        p.gbox((x, (top_y + 1.1) / 2 + 0.03, back_z), (0.05, top_y + 1.1 - 0.06, 0.05), 'steel')
        p.beam((x, 0.06, back_z - 1.3), (x, top_y - 0.1, back_z - 0.03), 0.03, 0.045, 'steel')
    for (xa, xb) in zip(FX, FX[1:]):
        if FX.index(xa) % 2 == 0:
            p.gbar((xa, 0.1, back_z), (xb, top_y - 0.15, back_z), 0.016, 'galv'); p.gbar((xb, 0.1, back_z), (xa, top_y - 0.15, back_z), 0.016, 'galv')
        p.gbox(((xa + xb) / 2, top_y - 0.1, back_z), (xb - xa, 0.045, 0.045), 'steel'); p.gbox(((xa + xb) / 2, 0.05, back_z), (xb - xa, 0.045, 0.045), 'steel')
    # rails: along the back (top, middle, and a board to lean on), and down each end, stepping with the rows
    for (dy, r) in ((1.1, 0.021), (0.62, 0.017), (0.2, 0.017)): p.gbar((-hw, top_y + dy, back_z), (hw, top_y + dy, back_z), r, 'galv', 8)
    for sx in (-1, 1):
        x = sx * (hw - 0.03)
        pts = [(x, 1.0, 0.02)] + [(x, foot_y(r) + 1.02, seat_z(r) - 0.55 if r else 0.02) for r in range(1, ROWS)] + [(x, top_y + 1.1, back_z)]
        for (a, b) in zip(pts, pts[1:]):
            p.gbar(a, b, 0.021, 'galv', 8); p.gbar((a[0], a[1] - 0.48, a[2]), (b[0], b[1] - 0.48, b[2]), 0.017, 'galv', 8)
        for r in range(ROWS):
            z = seat_z(r) - 0.55 if r else 0.02; p.gbar((x, foot_y(r), z), (x, pts[r][1], z), 0.021, 'galv', 8)
        p.gbar((x, top_y, back_z), (x, top_y + 1.1, back_z), 0.021, 'galv', 8)
    # steps up the east end (three, with a rail), a concrete pad under the lot
    p.gbox((0, -0.03, back_z / 2 - 0.2), (W + 2.4, 0.06, back_z + 1.6), 'concrete')
    for i in range(1, ROWS):
        p.gbox((hw + 0.5, foot_y(i) - 0.02, seat_z(i) - 0.36), (0.9, 0.04, 0.5), 'plank' if i % 2 else 'plank2')
        for dz in (-0.2, 0.2): p.gbox((hw + 0.9, foot_y(i) / 2, seat_z(i) - 0.36 + dz), (0.04, foot_y(i) - 0.04, 0.04), 'steel')
        p.gbox((hw + 0.5, foot_y(i) - 0.06, seat_z(i) - 0.36), (0.9, 0.04, 0.04), 'steel')
    a, b = (hw + 0.93, 0.95, 0.1), (hw + 0.93, foot_y(ROWS - 1) + 1.0, seat_z(ROWS - 1) - 0.3)
    p.gbar(a, b, 0.021, 'galv', 8); p.gbar((a[0], 0, a[2]), a, 0.021, 'galv', 8); p.gbar((b[0], foot_y(ROWS - 1) - 0.04, b[2]), b, 0.021, 'galv', 8)
    return p


def roof():
    p = P('roof', 'roof'); hw = W / 2 + 0.5
    zf, zb, yf, yb = -1.3, BACK + 0.7, 4.3, 3.7
    ry = lambda z: yf + (yb - yf) * (z - zf) / (zb - zf)
    # corrugated sheet: ridges running down the slope, alternate shades; white underside in panels
    n = 96
    for i in range(n):
        x0, x1 = -hw + i * 2 * hw / n, -hw + (i + 1) * 2 * hw / n; lift = 0.035 if i % 2 else 0.0
        p.gquad([(x0, ry(zf) + lift, zf), (x1, ry(zf) + lift, zf), (x1, ry(zb) + lift, zb), (x0, ry(zb) + lift, zb)], 'roof' if (i // 2) % 2 else 'roof2', (0, 99, 0))
        if i % 2: p.gquad([(x0, ry(zf), zf), (x0, ry(zf) + lift, zf), (x0, ry(zb) + lift, zb), (x0, ry(zb), zb)], 'roof2', (-99, 5, 0)); p.gquad([(x1, ry(zf), zf), (x1, ry(zf) + lift, zf), (x1, ry(zb) + lift, zb), (x1, ry(zb), zb)], 'roof2', (99, 5, 0))
    for i in range(8):
        x0, x1 = -hw + i * 2 * hw / 8 + 0.01, -hw + (i + 1) * 2 * hw / 8 - 0.01
        p.gquad([(x0, ry(zf) - 0.13, zf + 0.05), (x1, ry(zf) - 0.13, zf + 0.05), (x1, ry(zb) - 0.13, zb - 0.05), (x0, ry(zb) - 0.13, zb - 0.05)], 'white', (0, -99, 0))
    # fascia all round, the gutter along the low back edge, a downpipe at each end
    p.gbox((0, ry(zf) - 0.08, zf), (2 * hw + 0.06, 0.24, 0.04), 'green'); p.gbox((0, ry(zb) - 0.08, zb), (2 * hw + 0.06, 0.24, 0.04), 'green')
    for sx in (-1, 1): p.beam((sx * hw, ry(zf) - 0.08, zf), (sx * hw, ry(zb) - 0.08, zb), 0.04, 0.24, 'green')
    p.gbar((-hw, ry(zb) - 0.2, zb + 0.07), (hw, ry(zb) - 0.2, zb + 0.07), 0.06, 'galv', 8)
    for sx in (-1, 1): p.gbar((sx * (hw - 0.1), ry(zb) - 0.2, zb + 0.07), (sx * (hw - 0.1), 0.1, zb + 0.07), 0.04, 'galv', 8)
    # six posts (three along the front, three along the back) on concrete feet; a truss over each pair; purlins
    PX = (-W / 2 - 0.2, 0, W / 2 + 0.2); zpf, zpb = -0.75, BACK + 0.35
    for x in PX:
        for z in (zpf, zpb):
            p.gbox((x, (ry(z) - 0.2) / 2, z), (0.12, ry(z) - 0.2, 0.12), 'white'); p.gbox((x, 0.12, z), (0.36, 0.24, 0.36), 'concrete', batter=0.04); p.gbox((x, ry(z) - 0.26, z), (0.2, 0.05, 0.2), 'white')
        p.beam((x, ry(zf + 0.1) - 0.2, zf + 0.1), (x, ry(zb - 0.1) - 0.2, zb - 0.1), 0.08, 0.12, 'white'); p.gbox((x, ry(zpb) - 0.75, (zpf + zpb) / 2), (0.07, 0.09, zpb - zpf), 'white')
        m = 6
        for i in range(m):
            za, zc = zpf + (zpb - zpf) * i / m, zpf + (zpb - zpf) * (i + 1) / m
            lo, hi = ry(zpb) - 0.75, lambda z: ry(z) - 0.26
            a, b = ((x, lo, za), (x, hi(zc), zc)) if i % 2 == 0 else ((x, hi(za), za), (x, lo, zc))
            p.gbar(a, b, 0.022, 'white', 6)
        for z in (zpf, zpb): p.gbar((x, ry(z) - 0.95, z), (x + (0.7 if x <= 0 else -0.7), ry(z) - 0.28, z), 0.025, 'white', 6)
    for i in range(6):
        z = zf + 0.25 + i * (zb - zf - 0.5) / 5; p.gbox((0, ry(z) - 0.1, z), (2 * hw - 0.1, 0.08, 0.05), 'white')
    for z in (zpf, zpb): p.gbox((0, ry(z) - 0.33, z), (W + 0.4, 0.14, 0.07), 'white')
    # strip lamps under the roof, and a horn loudspeaker at each front corner
    for x in (-4.6, -1.5, 1.5, 4.6):
        z = 1.6; p.gbox((x, ry(z) - 0.2, z), (1.3, 0.06, 0.16), 'galv'); p.gbox((x, ry(z) - 0.245, z), (1.24, 0.03, 0.1), 'lamp')
        for dx in (-0.5, 0.5): p.gbar((x + dx, ry(z) - 0.17, z), (x + dx, ry(z) - 0.12, z), 0.01, 'galv', 6)
    for sx in (-1, 1):
        x = sx * (W / 2 - 0.4); p.gbox((x, ry(zpf) - 0.5, zpf - 0.06), (0.08, 0.14, 0.1), 'dark')
        a, b = Vector(G(x, ry(zpf) - 0.52, zpf - 0.1)), Vector(G(x, ry(zpf) - 0.62, zpf - 0.52)); d = b - a
        p.cyl(tuple(a), 0.05, d.length, 'galv', segs=12, r2=0.21, axis=tuple(d), cap=False); p.cyl(tuple(a - d.normalized() * 0.1), 0.06, 0.1, 'dark', segs=10, axis=tuple(d))
    return p


def preview(out):
    os.makedirs(out, exist_ok=True)
    [q.obj() for q in (bleacher(), roof())]
    sc = K.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('SAMPLES', 20)); sc.render.resolution_x, sc.render.resolution_y = 900, 600
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.7, 1)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.06))
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3; so = bpy.data.objects.new('s', sun); so.rotation_euler = (0.8, 0.2, 0.7); sc.collection.objects.link(so)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    for name, eye, look in (('front', (2, 1.6, -3.2), (0, 1.2, 2)), ('side', (11, 1.6, -1.5), (0, 1.3, 1.8)), ('back', (-6, 2.2, 9), (0, 1.5, 1.5)), ('all', (4, 5, -11), (0, 1.8, 1.5))):
        co.location = G(*eye); d = Vector(G(*look)) - Vector(G(*eye)); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.lens = 22
        sc.render.filepath = os.path.join(out, 'stand_' + name + '.png'); bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'preview': preview(sys.argv[2])
    else:
        pieces = [bleacher(), roof()]
        for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
        K.bake_export(pieces, OUT, {'bleacher': 2048, 'roof': 1024}, samples=24, ao_strength=0.7, ao_distance=1.5)
