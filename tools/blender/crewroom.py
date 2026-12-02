# The Apollo crew's rooms (ch22, js/chapters/era3_a11_morning.js): bedroom furniture and the suit room's
# recliners, built in Blender with rounded edges, wood grain, cloth and baked soft shadows.
# Blender: x right, y back, z up. The game's +z (front, toward the feet of a bed) is Blender's -y.
#   bed          0.92 x 2.0 m wooden bed, head at +y (game -z): mattress top at 0.50 m, a pillow with the dent
#                of a head in it (its middle 0.76 m from the bed's middle)
#   blanket      a wool blanket drawn over someone asleep on their back in that bed (hips 0.02 m toward the
#                head from the bed's middle), sheet folded over its top edge at the chest, hanging over both
#                sides. It has one shape key, 'off': pushed down into the lap of the same person sitting up.
#   blanket_off  the same blanket thrown back toward the foot of an empty bed
#   nightstand   0.45 x 0.40 x 0.55 m with a drawer, a lamp, an alarm clock and a book
#   wardrobe     0.6 x 0.52 x 1.9 m, two doors
#   recliner     a suit-room lounge chair: seat and leg rest level at 0.32 m, back laid back 35 degrees and ending
#                below the neck (a helmet goes on behind it), padded arms. Origin on the floor under the
#                sitter's hips (hip joint 0.48 m up); the feet go toward -y (game +z).
#   python3 -I tools/blender/crewroom.py     (writes models/sets/crewroom.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import setkit as K
from setkit import Piece, M, srgb, flat

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'crewroom.glb')
K.reset()

m = M('wood'); g = m.wave(22, 'Y', 6, 3).outputs['Fac']
col = m.mix(m.rgb(srgb(0x7a5230)), m.rgb(srgb(0x55361c)), m.ramp(g, [(0.25, 0), (0.75, 0.85)]))
m.out(m.mix(col, m.noise(40, 4).outputs['Fac'], 0.12, 'OVERLAY'))
m = M('woodv'); g = m.wave(22, 'Z', 6, 3).outputs['Fac']
col = m.mix(m.rgb(srgb(0x7a5230)), m.rgb(srgb(0x55361c)), m.ramp(g, [(0.25, 0), (0.75, 0.85)]))
m.out(m.mix(col, m.noise(40, 4).outputs['Fac'], 0.12, 'OVERLAY'))
m = M('sheet'); m.out(m.mix(m.rgb(srgb(0xe6e2d8)), m.noise(9, 5, 0.6).outputs['Fac'], 0.1, 'OVERLAY'))
m = M('pillow'); m.out(m.mix(m.rgb(srgb(0xf0ede4)), m.noise(7, 5, 0.6).outputs['Fac'], 0.1, 'OVERLAY'))
m = M('wool'); w1 = m.wave(160, 'X', 0, 1).outputs['Fac']          # a woven wool blanket, light grey (the game tints it)
col = m.mix(m.rgb(srgb(0xb4b4b0)), m.rgb(srgb(0x9c9c98)), m.ramp(w1, [(0, 0), (1, 0.7)]))
m.out(m.mix(col, m.noise(55, 6, 0.7).outputs['Fac'], 0.22, 'OVERLAY'))
m = M('leather'); m.out(m.mix(m.rgb(srgb(0x6a4630)), m.noise(22, 8, 0.7).outputs['Fac'], 0.28, 'OVERLAY'))   # brown lounge-chair vinyl
m = M('leather2'); m.out(m.mix(m.rgb(srgb(0x4e3222)), m.noise(22, 8, 0.7).outputs['Fac'], 0.25, 'OVERLAY'))
m = M('chrome'); m.out(m.mix(m.rgb(srgb(0xc4c8cc)), m.wave(3, 'Z', 1, 2).outputs['Fac'], 0.3, 'OVERLAY'))
m = M('shade'); m.out(m.mix(m.rgb(srgb(0xeadbb0)), m.wave(90, 'X', 0, 1).outputs['Fac'], 0.08, 'OVERLAY'))
flat('brass', 0xc8a860, 0.1, 10)
flat('dark', 0x2a1a10, 0.05)
flat('black', 0x1c1c1e, 0.05)
flat('face', 0xf0ece0, 0.03)
flat('book', 0x7a2a22, 0.1, 8)

RH = 0.48          # the hip joint of someone lying back in the recliner
MT = 0.50          # the top of the mattress
HIP = -0.02        # the sleeper's hips, from the bed's middle (+ toward the foot)


def bevel(ob, w=0.008, segs=1):
    md = ob.modifiers.new('b', 'BEVEL'); md.width = w; md.segments = segs; md.limit_method = 'ANGLE'
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.modifier_apply(modifier='b')


def grid(p, nx, ny, f, mat, flip=False):
    """A sheet of nx x ny quads: f(i, j) -> ((x, y, z), material or None)."""
    vs = [[None] * (nx + 1) for _ in range(ny + 1)]; ms = [[mat] * (nx + 1) for _ in range(ny + 1)]
    for j in range(ny + 1):
        for i in range(nx + 1):
            pt, mm = f(i, j); vs[j][i] = p.bm.verts.new(pt); ms[j][i] = mm or mat
    for j in range(ny):
        for i in range(nx):
            q = [vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]]
            fc = p.bm.faces.new(q[::-1] if flip else q); fc.material_index = p.mi(ms[j][i]); fc.smooth = True
    return vs


def prism(p, prof, x0, x1, mat):
    """A side profile [(y, z), ...] (counter-clockwise seen from +x) pushed across from x0 to x1."""
    n = len(prof)
    a = [(x0, y, z) for (y, z) in prof]; b = [(x1, y, z) for (y, z) in prof]
    for i in range(n):
        j = (i + 1) % n
        p.poly([a[j], a[i], b[i], b[j]], mat)
    p.poly(b, mat); p.poly(a[::-1], mat)


def pad(p, y0, z0, y1, z1, th, x0, x1, mat):
    """A cushion: its top face runs from (y0, z0) to (y1, z1) in the side view, th thick below that."""
    dy, dz = y1 - y0, z1 - z0; L = math.hypot(dy, dz); ny, nz = -dz / L, dy / L     # normal of the top face
    if nz < 0 and abs(nz) > abs(ny): ny, nz = -ny, -nz
    prism(p, [(y0, z0), (y1, z1), (y1 - ny * th, z1 - nz * th), (y0 - ny * th, z0 - nz * th)], x0, x1, mat)


def sm(a, b, v):
    v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v)


def lerp(a, b, t): return a + (b - a) * t


def curve(pts, x):
    if x <= pts[0][0]: return pts[0][1]
    for (a, b) in zip(pts, pts[1:]):
        if x <= b[0]: return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
    return pts[-1][1]


def bed():
    p = Piece('bed', 'c')
    for sx in (-1, 1):
        for sy in (-1, 1): p.box((sx * 0.43, sy * 0.975, 0), (0.06, 0.06, 0.34), 'woodv', batter=0.004)
        p.box((sx * 0.445, 0, 0.2), (0.03, 1.93, 0.15), 'wood')
    p.box((0, 0.985, 0.12), (0.92, 0.04, 0.8), 'woodv')                      # headboard
    p.box((0, 0.985, 0.9), (0.96, 0.06, 0.03), 'wood')
    p.box((0, -0.985, 0.12), (0.92, 0.04, 0.46), 'woodv')                    # footboard
    p.box((0, -0.985, 0.56), (0.96, 0.06, 0.03), 'wood')
    p.box((0, 0, 0.24), (0.86, 1.92, 0.06), 'dark', top=False)               # the slats
    p.box((0, 0, 0.30), (0.86, 1.92, MT - 0.30), 'sheet', batter=0.012)      # the mattress in its sheet
    # the pillow: a soft squared cushion with the dent of a head in it
    n1, n2 = 18, 10

    def pil(i, j):
        lam = 2 * math.pi * i / n1; phi = -math.pi / 2 + math.pi * j / n2
        x, y, z = math.cos(phi) * math.cos(lam), math.cos(phi) * math.sin(lam), math.sin(phi)
        sq = lambda v, e: math.copysign(abs(v) ** e, v)
        X, Y, Z = sq(x, 0.55) * 0.31, sq(y, 0.55) * 0.2, sq(z, 0.7) * 0.065
        if z > 0: Z -= 0.045 * math.exp(-(X * X + Y * Y) / 0.012)
        return (X, 0.76 + Y, MT + 0.055 + Z), None
    grid(p, n1, n2, pil, 'pillow')
    return p


def blanket_at(u, v, off=False, body=True, seed=0.0):
    """u -1..1 across, v 0 (chest edge) .. 1 (foot). Returns (x, game z, height)."""
    gz0, gz1 = -0.36, 0.955
    gz = lerp(gz0, gz1, v); ax = abs(u) * 0.62
    if body:
        top = curve([(-0.36, 0.335), (-0.1, 0.33), (0.15, 0.32), (0.3, 0.305), (0.5, 0.295), (0.75, 0.275), (1.0, 0.265)], gz) + 0.23 * math.exp(-((gz - 0.87) ** 2) / 0.012)
        half = lerp(0.40, 0.22, sm(0.1, 0.32, gz))
        if off:
            fold = HIP + 0.38
            if gz < fold:                                                    # the top of the blanket, bunched in the lap
                t = (gz - gz0) / (fold - gz0)
                gz = HIP + 0.19 + 0.19 * t
                top = 0.3 + 0.05 * abs(math.sin(t * math.pi * 2.5)) + 0.02 * (1 - t)
                half = 0.27
    else:                                                                    # nobody under it: thrown back in a roll
        t = sm(0.0, 0.3, v)
        gz = lerp(0.28, gz1, v ** 0.8)
        top = 0.035 + 0.1 * math.exp(-((gz - 0.36) ** 2) / 0.006) + 0.05 * math.exp(-((gz - 0.5) ** 2) / 0.004) + 0.012 * math.sin(gz * 31 + u * 4 + seed)
        half = 0.5
    flat = lerp(0.5, 0.85, sm(0.1, 0.32, gz)) if body else 0.5                 # (over the legs and feet it stays up nearly to their sides)
    y = 0.012 + (top - 0.012) * (1 - sm(half * flat, half + 0.13, ax)) + 0.006 * math.sin(gz * 23 + u * 5 + seed) * (1 - v * 0.5)
    x = u * 0.62
    if ax > 0.445:                                                           # over the side of the bed
        y = 0.012 - (ax - 0.445) * 1.9 - 0.015 * math.sin(gz * 9 + seed)
        x = math.copysign(0.445 + (ax - 0.445) * 0.2 + 0.014, u)
    if v > 0.97: y = min(y, lerp(y, 0.08, (v - 0.97) / 0.03))                # down over the end of the mattress
    return x, gz, MT + y


NXB, NYB = 26, 36


def blanket(name='blanket', body=True, seed=0.0):
    p = Piece(name, 'c')

    def f(i, j):
        x, gz, h = blanket_at(i / NXB * 2 - 1, j / NYB, body=body, seed=seed)
        return (x, -gz, h), ('sheet' if j < 3 else None)                     # the sheet turned down over the top edge
    grid(p, NXB, NYB, f, 'wool', flip=True)                                  # (faces up)
    return p


def nightstand():
    p = Piece('nightstand', 'c'); w, d, h = 0.45, 0.40, 0.55
    p.box((0, 0, h - 0.03), (w + 0.02, d + 0.02, 0.03), 'wood')
    p.box((0, 0, 0.30), (w, d, h - 0.33), 'wood', top=False)
    p.box((0, -d / 2 - 0.006, 0.34), (w - 0.06, 0.012, 0.15), 'woodv')       # the drawer
    p.cyl((0, -d / 2 - 0.03, 0.415), 0.014, 0.022, 'brass', segs=8, axis='Y')
    p.box((0, 0, 0.1), (w - 0.04, d - 0.04, 0.02), 'wood')                   # a shelf underneath
    for sx in (-1, 1):
        for sy in (-1, 1): p.box((sx * (w / 2 - 0.025), sy * (d / 2 - 0.025), 0), (0.04, 0.04, 0.30), 'woodv', batter=0.004)
    # the bedside lamp
    lx, ly = -0.1, 0.06
    p.lathe((lx, ly, h), [(0.06, 0), (0.06, 0.012), (0.03, 0.03), (0.035, 0.07), (0.05, 0.12), (0.035, 0.17), (0.012, 0.19), (0.012, 0.25)], 'brass', segs=12)
    p.lathe((lx, ly, h + 0.22), [(0.115, 0), (0.075, 0.17)], 'shade', segs=16)
    p.lathe((lx, ly, h + 0.39), [(0.075, 0), (0.0, 0.001)], 'shade', segs=16)
    # an alarm clock, a book
    p.cyl((0.11, -0.04, h + 0.055), 0.05, 0.04, 'brass', segs=14, axis='Y')
    p.cyl((0.11, -0.082, h + 0.055), 0.043, 0.002, 'face', segs=14, axis='Y')
    for sx in (-1, 1): p.cyl((0.11 + sx * 0.03, -0.02, h), 0.006, 0.02, 'black', segs=5)
    p.box((0.1, 0.11, h), (0.15, 0.1, 0.03), 'book', rot=0.3)
    return p


def wardrobe():
    p = Piece('wardrobe', 'c'); w, d, h = 0.6, 0.52, 1.9
    p.box((0, 0, 0), (w - 0.02, d - 0.03, 0.08), 'dark', top=False)
    p.box((0, 0, 0.08), (w, d, h - 0.12), 'woodv', top=False)
    p.box((0, -0.01, h - 0.04), (w + 0.05, d + 0.04, 0.04), 'wood')          # cornice
    for sx in (-1, 1):
        p.box((sx * (w / 4 - 0.002), -d / 2 - 0.008, 0.11), (w / 2 - 0.012, 0.016, h - 0.19), 'woodv')    # the doors
        p.box((sx * (w / 4 - 0.002), -d / 2 - 0.02, 0.2), (w / 2 - 0.1, 0.01, 0.62), 'wood')              # their panels
        p.box((sx * (w / 4 - 0.002), -d / 2 - 0.02, 0.92), (w / 2 - 0.1, 0.01, 0.78), 'wood')
        p.cyl((sx * 0.03, -d / 2 - 0.045, 0.95), 0.008, 0.12, 'brass', segs=6)
    return p


def recliner():
    p = Piece('recliner', 'c')
    th = math.radians(35); s, c = math.sin(th), math.cos(th)
    # (side view below is (game z toward the feet, height); Blender y = -that)
    P2 = lambda gz, hh: (-gz, hh)
    p.box((0, -0.1, 0.05), (0.6, 0.66, 0.15), 'leather2', top=False)                      # the base
    for sx in (-1, 1):
        for gy in (-0.38, 0.18): p.cyl((sx * 0.26, gy, 0), 0.025, 0.05, 'black', segs=8)
    pad(p, *P2(-0.2, 0.32), *P2(0.47, 0.32), 0.13, -0.28, 0.28, 'leather')                # the seat
    pad(p, *P2(0.5, 0.325), *P2(1.0, 0.325), 0.09, -0.26, 0.26, 'leather')                # the leg rest, out
    for sx in (-1, 1):                                                                    # its steel arms
        p.cyl((sx * 0.2, -0.4, 0.14), 0.012, 0.36, 'chrome', segs=6, axis=(0, -0.33, 0.11))
        p.cyl((sx * 0.2, -0.86, 0.24), 0.012, 0.41, 'chrome', segs=6, axis=(0, 0.4, -0.1))
    # the back: its face 0.18 m behind the sitter's spine, from the seat to below the neck
    f0 = (-0.18 * c + 0.1 * s, RH - 0.18 * s - 0.1 * c); f1 = (-0.18 * c - 0.54 * s, RH - 0.18 * s + 0.54 * c)
    prism(p, [P2(*f1), P2(*f0), P2(f0[0] - 0.14 * c, f0[1] - 0.14 * s), P2(f1[0] - 0.11 * c, f1[1] - 0.11 * s)], -0.28, 0.28, 'leather')
    for sx in (-1, 1):                                                                    # the padded arms
        p.box((sx * 0.345, 0.0, 0.05), (0.11, 0.78, 0.42), 'leather2', batter=0.006)
        p.box((sx * 0.345, -0.02, 0.47), (0.125, 0.7, 0.05), 'leather', batter=0.018)
    return p


pieces = [bed(), blanket(), blanket('blanket_off', body=False, seed=2.0), nightstand(), wardrobe(), recliner()]
objs = [pc.obj() for pc in pieces]
for ob in objs:
    if not ob.name.startswith('blanket'): bevel(ob, 0.012 if ob.name == 'recliner' else 0.008, 2 if ob.name == 'recliner' else 1)
# the blanket's other shape: pushed down into the lap of the sleeper sitting up
bl = objs[1]
bl.shape_key_add(name='Basis'); key = bl.shape_key_add(name='off')
n = 0
for j in range(NYB + 1):
    for i in range(NXB + 1):
        x, gz, h = blanket_at(i / NXB * 2 - 1, j / NYB, off=True)
        key.data[n].co = (x, -gz, h); n += 1
assert n == len(bl.data.vertices)
_orig = Piece.obj
it = iter(objs)
Piece.obj = lambda self: next(it)
K.bake_export(pieces, OUT, {'c': 1024}, samples=24, ao_strength=0.75, saturation=1.2)
