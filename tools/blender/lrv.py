# The Lunar Roving Vehicle of Apollo 15-17, as Apollo 17's stood at Taurus-Littrow (ch35), close-up quality.
#   lunar_rover.glb   everything but the wheels. Origin: the ground under its middle, front = -y (the game's +z),
#                     the commander's seat on the left (+x). Real sizes: wheelbase 2.29 m, track 1.83 m, 3.1 m long.
#                     Open aluminium chassis in three hinged parts, beaded floor, torsion-bar suspension with its
#                     wishbones and dampers, the two battery boxes and electronics under their dust covers, two tube
#                     seats with nylon webbing, belts and footrests, the T-handle hand controller on its armrest, the
#                     control and display console, hand holds, the umbrella high-gain dish with ribs, feed and sight, the
#                     low-gain helix, the gold-wrapped colour TV camera on its pan-and-tilt head, the communications relay
#                     unit, the 16 mm camera, the tool gate at the back with rake, scoop, tongs, hammer, gnomon, sample
#                     bags and core tubes, the gravimeter, fibreglass fenders, and the right rear fender Cernan and
#                     Schmitt mended with four maps, tape and two lamp clamps.
#   lrv_wheel.glb     one wheel (origin its hub, axle along x, outside = +x): woven wire tyre, riveted titanium
#                     chevrons over half the tread, spun hub with the drive housing. The game turns and steers them.
#   python3 -I tools/blender/lrv.py            -> models/era3/craft/  (then tools/blender/lod.py)
#   python3 -I tools/blender/lrv.py preview dir  quick renders, no textures
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Matrix, Vector
from kit import Kit, reset
import detail
from detail import export_detail, fbm, cellhash

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT') or os.path.join(HERE, '..', '..', 'models', 'era3', 'craft')
PREVIEW = 'preview' in sys.argv
T = Matrix.Translation
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')

PAL = {
    'alu':     ((0.74, 0.75, 0.76), 0.42, 0.9),     # chassis tube and plate
    'alu2':    ((0.62, 0.63, 0.64), 0.5, 0.85),
    'floor':   ((0.70, 0.71, 0.71), 0.5, 0.8),      # beaded floor panels
    'dark':    ((0.13, 0.13, 0.14), 0.6, 0.4),
    'black':   ((0.035, 0.035, 0.04), 0.7, 0.0),
    'wire':    ((0.60, 0.61, 0.60), 0.55, 0.75),    # the tyres' zinc-coated woven wire
    'titan':   ((0.50, 0.49, 0.47), 0.45, 0.9),     # titanium chevrons
    'fender':  ((0.72, 0.42, 0.20), 0.7, 0.0),      # orange-tan fibreglass
    'fender2': ((0.56, 0.31, 0.15), 0.75, 0.0),
    'web':     ((0.70, 0.69, 0.62), 0.9, 0.0),      # nylon webbing
    'belt':    ((0.55, 0.54, 0.47), 0.9, 0.0),
    'gold':    ((0.88, 0.62, 0.22), 0.3, 1.0),      # Kapton foil
    'white':   ((0.90, 0.90, 0.88), 0.7, 0.0),      # beta cloth dust covers, bags
    'white2':  ((0.80, 0.80, 0.77), 0.75, 0.0),
    'panel':   ((0.16, 0.17, 0.19), 0.55, 0.2),     # the console's face
    'dial':    ((0.86, 0.86, 0.80), 0.5, 0.0),
    'glass':   ((0.03, 0.04, 0.06), 0.08, 0.0),
    'red':     ((0.72, 0.09, 0.08), 0.6, 0.0),
    'blue':    ((0.07, 0.13, 0.42), 0.6, 0.0),
    'yellow':  ((0.86, 0.70, 0.14), 0.6, 0.0),
    'map':     ((0.84, 0.82, 0.74), 0.85, 0.0),     # the mended fender's laminated maps
    'tape':    ((0.62, 0.63, 0.62), 0.5, 0.3),
    'mesh':    ((0.80, 0.66, 0.36), 0.5, 0.8),      # the dish's gold-plated mesh
    'steel':   ((0.58, 0.58, 0.57), 0.35, 1.0),
    'rubber':  ((0.07, 0.07, 0.07), 0.9, 0.0),
}


def s_wire(P, o):
    """woven wire: a fine diamond lattice, dark between the strands"""
    r = np.hypot(P[..., 1], P[..., 2]); a = np.arctan2(P[..., 2], P[..., 1])
    u = a * 0.30 / 0.011; v = (P[..., 0] + (r - 0.3) * 0.9) / 0.011
    d = np.minimum(np.abs(((u + v) % 1) - 0.5), np.abs(((u - v) % 1) - 0.5))
    strand = np.clip(d / 0.22, 0, 1)                       # 0 on a strand, 1 in a gap
    g = fbm(P, 30, 3, 5)
    return (1.12 - strand * 0.72) * (1 + (g - 0.5) * 0.25), strand * 0.2, 1 - strand * 0.6, (1 - strand) * 0.0012


def s_web(P, o):
    """nylon webbing: a tight weave"""
    c = 0.006
    a = np.abs(((P[..., 0] / c) % 1) - 0.5) * np.abs((((P[..., 1] + P[..., 2]) / c) % 1) - 0.5) * 4
    g = fbm(P, 12, 3, 9)
    return (0.86 + a * 0.22) * (1 + (g - 0.5) * 0.2), (g - 0.5) * 0.1, 1, a * 0.0006


def s_bead(P, o):
    """beaded sheet: stiffening beads pressed along the car's length, dust in the hollows"""
    b = np.abs(((P[..., 0] / 0.085) % 1) - 0.5) * 2
    bead = np.clip(1 - b * 3.2, 0, 1)
    g = fbm(P, 3.5, 4, 3); f = fbm(P, 60, 2, 4)
    dust = np.clip(g - 0.45, 0, 1) * 0.5
    return (0.9 + bead * 0.16) * (1 - dust) * (1 + (f - 0.5) * 0.1), dust * 0.5 + (f - 0.5) * 0.1, 1 - dust, bead * 0.004


def s_dusty(P, o):
    """painted or cloth surface with Moon dust rubbed in low down and in patches"""
    g = fbm(P, 5, 4, 21); f = fbm(P, 70, 2, 22)
    low = np.clip(1 - P[..., 2] / 0.9, 0, 1)
    dust = np.clip(g - 0.5 + low * 0.3, 0, 1) * o.get('dust', 0.6)
    col = (1 - dust)[..., None] * np.ones(3) + dust[..., None] * np.array(o.get('tint', (0.62, 0.6, 0.58)))
    return col * (1 + (f - 0.5) * 0.12)[..., None], dust * 0.2, 1, (f - 0.5) * 0.0006


detail.SURF.update({'wire': s_wire, 'web': s_web, 'bead': s_bead, 'dusty': s_dusty})
SURF = {'alu': 'metal', 'alu2': 'metal', 'steel': 'metal', 'titan': 'metal', 'floor': 'bead', 'wire': 'wire', 'web': 'web', 'belt': 'web',
        'gold': 'foil', 'mesh': 'wire', 'white': ('dusty', {'dust': 0.5}), 'white2': ('dusty', {'dust': 0.7}), 'fender': ('dusty', {'dust': 0.75}),
        'fender2': ('dusty', {'dust': 0.6}), 'map': ('dusty', {'dust': 0.35}), 'dark': ('plate', {'cell': 0.12}), 'panel': 'plain', 'dial': 'plain',
        'glass': 'plain', 'red': 'plain', 'blue': 'plain', 'yellow': 'plain', 'black': 'plain', 'tape': 'plain', 'rubber': 'plain'}


def aim(n):
    return Vector((0, 0, 1)).rotation_difference(Vector(n).normalized()).to_matrix().to_4x4()


def rod(k, a, b, r, color, segs=6, cap=True, r2=None):
    a, b = Vector(a), Vector(b); d = b - a
    if d.length < 1e-6: return
    k.tube(T(a) @ aim(d), r, d.length, color, segs=segs, cap=cap, r2=r2)


def pipe(k, pts, r, color, segs=6, closed=False):
    """a bent tube through pts, with a ball at every bend so the joints are round"""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    for i in range(n if closed else n - 1):
        rod(k, pts[i], pts[(i + 1) % n], r, color, segs, cap=False)
    for p in pts:
        prof = [(r * math.sin(math.pi * j / 4), -r * math.cos(math.pi * j / 4)) for j in range(5)]
        k.lathe(prof, segs, color, m=T(p))


def sphere(k, c, r, color, segs=10, rings=6, sq=(1, 1, 1)):
    prof = [(r * math.sin(math.pi * i / rings), -r * math.cos(math.pi * i / rings)) for i in range(rings + 1)]
    k.lathe(prof, segs, color, m=T(c) @ Matrix.Diagonal((*sq, 1)))


def save(k, name):
    path = os.path.join(OUT, name + '.glb')
    if PREVIEW:
        k.export(os.path.join(PDIR, name + '.glb'))
        return
    tris = export_detail(k, path, SURF, tex=2048 if name == 'lunar_rover' else 1024, ao=0.6, jpeg_dir=os.environ.get('JPEG_DIR'))
    print(f'MODEL {name}: {tris} triangles')


PDIR = sys.argv[-1] if PREVIEW and not sys.argv[-1].endswith(('preview', '.py')) else os.path.join(HERE, 'out')
os.makedirs(PDIR, exist_ok=True)
WB, TR, WR, WW = 2.29, 1.83, 0.41, 0.23           # wheelbase, track, wheel radius and width
FL = 0.46                                         # the top of the floor


# ====================== one wheel ======================
def wheel(k, m=Matrix(), chev=34):
    """axle along local z, outside = +z"""
    # the woven tyre: a fat hoop from the rim out to the tread
    prof = [(0.205, -0.07), (0.27, -0.105), (0.34, -0.115), (0.385, -0.105), (0.406, -0.075), (0.41, -0.03), (0.41, 0.03), (0.406, 0.075), (0.385, 0.105),
            (0.34, 0.115), (0.27, 0.105), (0.205, 0.07)]
    k.lathe(prof, 40, 'wire', m=m)
    # titanium chevrons riveted over the tread
    for i in range(chev):
        th = 2 * math.pi * i / chev
        for s in (-1, 1):
            # (each arm lies on the crown: leaned a little down toward the tyre's shoulder)
            k.box(None, (0.003, 0.026, 0.094), 'titan', m=m @ RZ(th) @ T((0.4085, 0, s * 0.04)) @ RY(-s * 0.2) @ RX(s * 0.62))
            k.tube(m @ RZ(th) @ T((0.402, s * 0.022, s * 0.07)) @ RY(math.pi / 2 - s * 0.2), 0.004, 0.006, 'steel', segs=5)
    # the spun hub: rim, dished disc, the drive unit's cover outside, the brake and motor housing inside
    hub = [(0.0, 0.085), (0.045, 0.085), (0.062, 0.07), (0.07, 0.04), (0.105, 0.03), (0.185, 0.05), (0.2, 0.074), (0.212, 0.074), (0.212, -0.074),
           (0.2, -0.074), (0.185, -0.05), (0.1, -0.035), (0.085, -0.12), (0.0, -0.12)]
    cols = ['dark', 'dark', 'dark', 'alu', 'alu', 'alu', 'alu2', 'alu2', 'alu2', 'alu', 'alu', 'dark', 'dark']
    k.lathe(hub, 28, 'alu', m=m, colors=lambda i, b: cols[b])
    for i in range(8):
        a = 2 * math.pi * i / 8
        k.tube(m @ T((0.088 * math.cos(a), 0.088 * math.sin(a), 0.03)), 0.007, 0.012, 'steel', segs=6)
    for i in range(16):                             # the rivets holding the tyre to the rim
        a = 2 * math.pi * (i + 0.5) / 16
        k.tube(m @ T((0.208 * math.cos(a), 0.208 * math.sin(a), 0.07)), 0.005, 0.008, 'steel', segs=5)
    # the bump stop: an inner hoop you glimpse through the hub side
    k.lathe([(0.30, -0.06), (0.31, -0.06), (0.31, 0.06), (0.30, 0.06)], 24, 'alu2', m=m)


reset(); k = Kit(PAL)
wheel(k, RY(math.pi / 2))
save(k, 'lrv_wheel')


# ====================== the car ======================
reset(); k = Kit(PAL)
Z = WR
# ---- chassis: two side rails and cross members in three hinged parts ----
for sx in (-1, 1):
    k.box((sx * 0.46, -1.13, FL - 0.07), (0.06, 0.74, 0.09), 'alu', bevel=0.008)          # forward chassis rail
    k.box((sx * 0.5, 0.0, FL - 0.07), (0.07, 1.5, 0.11), 'alu', bevel=0.008)              # centre
    k.box((sx * 0.46, 1.13, FL - 0.07), (0.06, 0.74, 0.09), 'alu', bevel=0.008)           # aft
    for y in (-0.76, 0.76):                                                               # the fold hinges
        k.tube(T((sx * 0.5 - 0.05, y, FL - 0.01)) @ RY(math.pi / 2), 0.022, 0.1, 'steel', segs=8)
for y in (-1.48, -0.95, -0.76, -0.2, 0.3, 0.76, 0.95, 1.48):
    k.box((0, y, FL - 0.07), (0.94 if abs(y) < 0.8 else 0.9, 0.05, 0.08), 'alu2', bevel=0.006)
# floor: the centre section's beaded panels, toe board
k.box((0, 0.0, FL - 0.008), (0.96, 1.5, 0.016), 'floor')
k.box((0, -0.72, FL + 0.06), (0.96, 0.016, 0.13), 'floor', rot=(0.35, 0, 0))
k.box((0, 1.13, FL - 0.02), (0.88, 0.7, 0.012), 'floor')
# ---- suspension: at each wheel two wishbones, a damper and the torsion bars; the drive unit at the hub ----
for sy in (-1, 1):
    for sx in (-1, 1):
        hubc = Vector((sx * (TR / 2 - 0.13), sy * WB / 2, Z))
        for dz, zc in ((0.1, FL - 0.02), (-0.1, FL - 0.13)):
            for dy in (-0.2, 0.2):
                rod(k, hubc + Vector((0, 0, dz)), (sx * 0.47, sy * WB / 2 + dy, zc), 0.016, 'alu', 6)
            sphere(k, hubc + Vector((0, 0, dz)), 0.024, 'steel', 6, 4)
        rod(k, hubc + Vector((-sx * 0.03, 0.04, -0.08)), (sx * 0.45, sy * WB / 2 + 0.06, FL + 0.02), 0.024, 'dark', 8)       # damper
        rod(k, hubc + Vector((-sx * 0.2, 0.04, -0.01)), (sx * 0.45, sy * WB / 2 + 0.06, FL + 0.02), 0.015, 'steel', 6)
        rod(k, (sx * 0.47, sy * WB / 2 - 0.2, FL - 0.02), (sx * 0.47, sy * (WB / 2 - 0.62), FL - 0.02), 0.012, 'steel', 5)   # torsion bar
        k.box(hubc, (0.07, 0.1, 0.26), 'alu2', bevel=0.01)                                                                  # the upright
        k.tube(T(hubc + Vector((-sx * 0.035, 0, 0))) @ RY(sx * math.pi / 2), 0.075, 0.13, 'dark', segs=12)                   # traction drive
        k.tube(T(hubc + Vector((-sx * 0.035, 0, 0))) @ RY(-sx * math.pi / 2), 0.05, 0.1, 'gold', segs=10)
        rod(k, hubc + Vector((0, -sy * 0.08, 0.0)), (sx * 0.1, sy * (WB / 2 - 0.12), FL - 0.1), 0.01, 'steel', 5)            # steering tie rod
        # fender: an arc over the top of the wheel, with its sliding extension and a rolled edge
        c = Vector((sx * TR / 2, sy * WB / 2, Z)); rot = RY(math.pi / 2)
        mended = (sx == -1 and sy == 1)
        def arc(prof, a0, a1, col, segs):
            """a band over the wheel: angles from straight up, toward the back (+y), in degrees"""
            k.lathe(prof, segs, col, m=T(c) @ rot @ RZ(math.pi), a0=math.radians(-a1), a1=math.radians(-a0))
        arc([(WR + 0.055, -0.15), (WR + 0.065, -0.1), (WR + 0.065, 0.1), (WR + 0.055, 0.15)], -62, 62, 'fender', 14)
        arc([(WR + 0.045, -0.155), (WR + 0.055, -0.15)], -62, 62, 'fender2', 14)
        arc([(WR + 0.045, 0.155), (WR + 0.055, 0.15)], -62, 62, 'fender2', 14)
        ext0, ext1 = (56, 104) if sy == 1 else (-104, -56)
        if not mended:
            arc([(WR + 0.06, -0.145), (WR + 0.072, -0.1), (WR + 0.072, 0.1), (WR + 0.06, 0.145)], ext0, ext1, 'fender2', 8)
        else:
            # four laminated maps taped into a sheet, clamped on with two lamp clamps (Apollo 17's own repair)
            for j in range(4):
                a0 = 46 + j * 15.5
                arc([(WR + 0.075, -0.17), (WR + 0.078, 0.17)], a0, a0 + 15, 'map', 3)
                arc([(WR + 0.079, -0.17), (WR + 0.08, 0.17)], a0 + 14.2, a0 + 16.3, 'tape', 1)
            for z in (-0.12, 0.12):
                a = math.radians(54)
                p = c + Vector((z, (WR + 0.075) * math.sin(a), (WR + 0.075) * math.cos(a)))
                k.box(p, (0.035, 0.07, 0.03), 'steel', rot=(-a, 0, 0), bevel=0.004)
        # the fender's brackets down to the chassis
        for a in (-35, 35):
            ar = math.radians(a)
            rod(k, c + Vector((-sx * 0.15, math.sin(ar) * (WR + 0.055), math.cos(ar) * (WR + 0.055))), (sx * 0.49, sy * WB / 2 + math.sin(ar) * 0.25, FL - 0.03), 0.009, 'alu', 5)
# ---- the forward chassis: batteries, drive electronics, under white dust covers with their flaps open ----
for sx in (-1, 1):
    k.box((sx * 0.22, -1.22, FL + 0.11), (0.36, 0.42, 0.22), 'alu2', bevel=0.012)                      # a battery
    k.box((sx * 0.22, -1.22, FL + 0.225), (0.38, 0.44, 0.012), 'white', bevel=0.004)                   # its mirror's dust cover
    k.box((sx * 0.415, -1.22, FL + 0.31), (0.012, 0.44, 0.19), 'white', rot=(0, sx * 0.25, 0))          # the cover flap, standing open
    for y in (-1.36, -1.08):
        k.tube(T((sx * 0.22, y, FL + 0.23)), 0.018, 0.02, 'steel', segs=8)
k.box((0, -0.9, FL + 0.08), (0.52, 0.2, 0.16), 'alu2', bevel=0.01)                                     # drive controller
k.box((0, -0.9, FL + 0.165), (0.54, 0.22, 0.012), 'white')
for i in range(5):                                                                                   # the cable loom running aft
    rod(k, (-0.12 + i * 0.06, -0.8, FL + 0.03), (-0.12 + i * 0.06, -0.72, FL + 0.03), 0.008, 'black', 5)
# the communications relay unit on the very front, in its gold and white blanket, with handle and connectors
k.box((0, -1.6, FL + 0.17), (0.56, 0.2, 0.38), 'gold', bevel=0.02)
k.box((0, -1.6, FL + 0.365), (0.57, 0.21, 0.014), 'white')
k.box((0, -1.705, FL + 0.2), (0.4, 0.008, 0.24), 'white2')
pipe(k, [(-0.12, -1.6, FL + 0.37), (-0.12, -1.6, FL + 0.44), (0.12, -1.6, FL + 0.44), (0.12, -1.6, FL + 0.37)], 0.01, 'alu')
for x in (-0.2, 0.0, 0.2):
    k.tube(T((x, -1.5, FL + 0.3)) @ RX(-math.pi / 2), 0.016, 0.03, 'steel', segs=8)
k.box((0, -1.708, FL + 0.27), (0.15, 0.004, 0.09), 'red'); k.box((-0.045, -1.711, FL + 0.292), (0.06, 0.004, 0.046), 'blue')
for j in range(3): k.box((0.03, -1.711, FL + 0.238 + j * 0.03), (0.09, 0.003, 0.012), 'white')
for sx in (-1, 1): rod(k, (sx * 0.25, -1.5, FL - 0.03), (sx * 0.25, -1.6, FL + 0.02), 0.014, 'alu', 6)
# ---- the two seats: tube frames, woven webbing, belts; footrests with toe holds ----
for sx in (-1, 1):
    x0 = sx * 0.3
    L, Rr = x0 - 0.21, x0 + 0.21
    # seat pan frame and its legs
    pipe(k, [(L, 0.06, FL + 0.24), (Rr, 0.06, FL + 0.24), (Rr, 0.5, FL + 0.22), (L, 0.5, FL + 0.22)], 0.013, 'alu', closed=True)
    for x in (L, Rr):
        rod(k, (x, 0.08, FL + 0.24), (x, 0.12, FL), 0.011, 'alu', 6); rod(k, (x, 0.48, FL + 0.22), (x, 0.44, FL), 0.011, 'alu', 6)
    for i in range(6):                                                                              # webbing across
        y = 0.1 + i * 0.07
        k.box((x0, y, FL + 0.24 - (y - 0.06) * 0.045), (0.42, 0.045, 0.004), 'web')
    for i in range(5):                                                                              # and along, woven over
        x = L + 0.05 + i * 0.08
        k.box((x, 0.28, FL + 0.236), (0.045, 0.44, 0.004), 'web', rot=(-0.045, 0, 0))
    # the back: a tall frame leaning back, three webbing bands, the life-support pack's rest at its foot
    pipe(k, [(L, 0.52, FL + 0.22), (L, 0.62, FL + 0.82), (Rr, 0.62, FL + 0.82), (Rr, 0.52, FL + 0.22)], 0.013, 'alu')
    for i in range(4):
        zz = FL + 0.34 + i * 0.13; y = 0.52 + (zz - FL - 0.22) / 0.6 * 0.1
        k.box((x0, y, zz), (0.42, 0.004, 0.075), 'web', rot=(-0.165, 0, 0))
    for i in range(3):
        x = L + 0.09 + i * 0.12
        k.box((x, 0.572, FL + 0.52), (0.04, 0.004, 0.58), 'web', rot=(-0.165, 0, 0))
    k.box((x0, 0.6, FL + 0.2), (0.36, 0.12, 0.012), 'alu2', rot=(0.1, 0, 0))
    # the seat belt: a strap over the outboard rail with its hook
    k.box((x0 + sx * 0.215, 0.3, FL + 0.17), (0.006, 0.04, 0.16), 'belt')
    k.box((x0 + sx * 0.12, 0.3, FL + 0.252), (0.2, 0.04, 0.005), 'belt', rot=(0, sx * 0.08, 0))
    k.box((x0 + sx * 0.02, 0.3, FL + 0.262), (0.035, 0.05, 0.012), 'steel', bevel=0.003)
    # outboard hand hold / armrest loop
    pipe(k, [(x0 + sx * 0.25, 0.1, FL), (x0 + sx * 0.27, 0.1, FL + 0.42), (x0 + sx * 0.27, 0.42, FL + 0.42), (x0 + sx * 0.25, 0.46, FL)], 0.012, 'alu')
    # footrest: a tilted pan with a toe hold strap
    k.box((x0, -0.52, FL + 0.07), (0.34, 0.26, 0.012), 'floor', rot=(0.42, 0, 0))
    for x in (x0 - 0.16, x0 + 0.16): rod(k, (x, -0.42, FL), (x, -0.58, FL + 0.12), 0.009, 'alu', 5)
    pipe(k, [(x0 - 0.12, -0.6, FL + 0.11), (x0 - 0.12, -0.63, FL + 0.2), (x0 + 0.12, -0.63, FL + 0.2), (x0 + 0.12, -0.6, FL + 0.11)], 0.008, 'alu')
    # under-seat stowage bag
    k.box((x0, 0.3, FL + 0.09), (0.36, 0.34, 0.15), 'white2', bevel=0.03)
# ---- between the seats: armrest with the T-handle hand controller; in front, the console on its post ----
k.box((0, 0.2, FL + 0.2), (0.11, 0.5, 0.4), 'alu2', bevel=0.012)
k.box((0, 0.24, FL + 0.415), (0.12, 0.36, 0.03), 'white', bevel=0.01)                                 # the armrest pad
k.box((0, -0.02, FL + 0.38), (0.1, 0.1, 0.06), 'dark', bevel=0.008)                                   # the controller's base and boot
k.lathe([(0.03, 0), (0.022, 0.03), (0.014, 0.05)], 8, 'rubber', m=T((0, -0.02, FL + 0.41)))
rod(k, (0, -0.02, FL + 0.44), (0, -0.02, FL + 0.56), 0.011, 'steel', 8)
k.tube(T((-0.06, -0.02, FL + 0.565)) @ RY(math.pi / 2), 0.016, 0.12, 'black', segs=10)                  # the T
for x in (-0.062, 0.062): sphere(k, (x, -0.02, FL + 0.565), 0.019, 'black', 8, 5)
k.box((0, 0.012, FL + 0.5), (0.02, 0.01, 0.03), 'red')                                                # the brake release ring
# console post and box
k.box((0, -0.36, FL + 0.27), (0.08, 0.06, 0.54), 'alu', bevel=0.008)
CM = T((0, -0.37, FL + 0.68)) @ RX(0.42)
k.box(None, (0.44, 0.13, 0.3), 'alu2', m=CM, bevel=0.012)
k.box(None, (0.42, 0.004, 0.28), 'panel', m=CM @ T((0, 0.067, 0)))
def face(x, z, w, h, col, d=0.006): k.box(None, (w, d, h), col, m=CM @ T((x, 0.069 + d / 2, z)))
def knob(x, z, r=0.012, col='black', h=0.014): k.tube(CM @ T((x, 0.069, z)) @ RX(-math.pi / 2), r, h, col, segs=10)
# top row: the attitude indicator, heading, bearing/distance/range counters, speed; the Sun-shadow device above
face(-0.15, 0.08, 0.085, 0.085, 'dial'); knob(-0.15, 0.08, 0.036, 'glass', 0.008)
knob(-0.035, 0.085, 0.045, 'dial', 0.006); knob(-0.035, 0.085, 0.04, 'glass', 0.009); face(-0.035, 0.085, 0.004, 0.07, 'red', 0.011)
for j in range(3): face(0.075, 0.115 - j * 0.035, 0.07, 0.024, 'glass'); face(0.058 + 0.0, 0.115 - j * 0.035, 0.012, 0.016, 'dial', 0.008)
face(0.165, 0.085, 0.06, 0.085, 'dial'); face(0.165, 0.085, 0.044, 0.07, 'glass', 0.008); face(0.165, 0.07, 0.03, 0.004, 'red', 0.011)
# middle row: battery and motor meters; bottom rows: switches and circuit breakers with their guards
for j in range(4): face(-0.165 + j * 0.065, -0.01, 0.052, 0.05, 'dial'); face(-0.165 + j * 0.065, -0.005, 0.04, 0.03, 'glass', 0.008)
face(0.14, -0.01, 0.1, 0.05, 'yellow', 0.004)
for j in range(9):
    x = -0.18 + j * 0.045
    rod(k, CM @ Vector((x, 0.069, -0.07)), CM @ Vector((x, 0.1, -0.062)), 0.004, 'steel', 5); face(x, -0.07, 0.02, 0.02, 'dark', 0.004)
for j in range(10):
    knob(-0.18 + j * 0.04, -0.115, 0.007, 'white' if j % 3 else 'black', 0.012)
for sx in (-1, 1): pipe(k, [CM @ Vector((sx * 0.2, 0.069, -0.14)), CM @ Vector((sx * 0.2, 0.11, -0.14)), CM @ Vector((sx * 0.2, 0.11, -0.04)), CM @ Vector((sx * 0.2, 0.069, -0.04))], 0.005, 'alu', 5)
k.box(None, (0.07, 0.05, 0.004), 'alu', m=CM @ T((-0.035, 0.03, 0.155)) @ RX(-0.3))                     # Sun-shadow device, folded up
# inboard hand holds, one each side of the console; the low-gain antenna rides on the commander's
for sx in (-1, 1):
    pipe(k, [(sx * 0.13, -0.42, FL), (sx * 0.15, -0.44, FL + 0.6), (sx * 0.15, -0.44, FL + 0.72), (sx * 0.15, -0.3, FL + 0.74), (sx * 0.15, -0.26, FL + 0.6)], 0.011, 'alu')
lg = Vector((0.15, -0.44, FL + 0.72))
rod(k, lg, lg + Vector((0.02, 0, 0.5)), 0.008, 'alu', 6)
k.lathe([(0.0, 0.0), (0.035, 0.0), (0.035, 0.01), (0.0, 0.01)], 10, 'alu2', m=T(lg + Vector((0.02, 0, 0.5))))
for i in range(20):                                                                                   # the helix
    a0, a1 = i * 1.1, (i + 1) * 1.1; z0, z1 = 0.012 + i * 0.011, 0.012 + (i + 1) * 0.011; rr0 = 0.03 * (1 - i / 26); rr1 = 0.03 * (1 - (i + 1) / 26)
    rod(k, lg + Vector((0.02 + rr0 * math.cos(a0), rr0 * math.sin(a0), 0.5 + z0)), lg + Vector((0.02 + rr1 * math.cos(a1), rr1 * math.sin(a1), 0.5 + z1)), 0.0028, 'gold', 4, cap=False)
rod(k, lg + Vector((0.02, 0, 0.5)), lg + Vector((0.02, 0, 0.75)), 0.003, 'alu', 4)
# the 16 mm film camera on its staff on the right hand hold
dc = Vector((-0.15, -0.44, FL + 0.72))
rod(k, dc, dc + Vector((-0.02, 0, 0.3)), 0.008, 'alu', 6)
k.box(dc + Vector((-0.02, -0.01, 0.36)), (0.06, 0.15, 0.11), 'alu2', bevel=0.008); k.tube(T(dc + Vector((-0.02, -0.085, 0.37))) @ RX(math.pi / 2), 0.022, 0.05, 'black', segs=10)
k.box(dc + Vector((-0.02, 0.03, 0.445)), (0.05, 0.12, 0.06), 'black', bevel=0.01)
# ---- high-gain antenna, front left: mast, gimbal, the umbrella dish (ribs, gold mesh), feed, sighting scope ----
hm = Vector((0.36, -1.42, FL - 0.02)); ht = hm + Vector((0, 0, 1.2))
rod(k, hm, ht, 0.017, 'alu', 8)
k.box(hm + Vector((0, 0, 0.03)), (0.08, 0.08, 0.06), 'alu2', bevel=0.008)
k.box(ht + Vector((0, 0, 0.03)), (0.07, 0.09, 0.07), 'dark', bevel=0.008)                                # the gimbal
pipe(k, [ht + Vector((0.035, 0, 0.03)), ht + Vector((0.16, 0, 0.03)), ht + Vector((0.16, 0.0, -0.1))], 0.008, 'alu', 5)  # pointing handle
k.box(ht + Vector((0.16, 0, -0.12)), (0.025, 0.025, 0.05), 'black')
DM = T(ht + Vector((0, 0, 0.07))) @ RX(math.radians(38))                                                 # the dish looks up and forward, at the Earth
DR, DD = 0.485, 0.15
nr = 5; prof = [(DR * i / nr, DD * (i / nr) ** 2 + 0.02) for i in range(nr + 1)]
k.lathe(prof, 24, 'mesh', m=DM)
k.lathe([(r, z - 0.004) for r, z in prof], 24, 'mesh', m=DM)
for i in range(18):                                                                                   # the umbrella's ribs
    a = 2 * math.pi * i / 18
    pts = [DM @ Vector((math.cos(a) * r, math.sin(a) * r, z - 0.008)) for r, z in prof]
    for p, q in zip(pts, pts[1:]): rod(k, p, q, 0.0045, 'alu', 4, cap=False)
k.lathe([(DR - 0.004, DD + 0.018), (DR + 0.004, DD + 0.018), (DR + 0.004, DD + 0.026), (DR - 0.004, DD + 0.026)], 24, 'alu', m=DM)
k.tube(DM, 0.03, 0.05, 'alu2', segs=10)                                                               # hub
rod(k, DM @ Vector((0, 0, 0.04)), DM @ Vector((0, 0, 0.36)), 0.011, 'alu', 6)                             # the feed's mast
k.lathe([(0.0, 0.0), (0.05, 0.0), (0.05, 0.012), (0.0, 0.012)], 12, 'alu2', m=DM @ T((0, 0, 0.36)))
for i in range(4):
    a = i * math.pi / 2 + 0.4
    rod(k, DM @ Vector((0.03 * math.cos(a), 0.03 * math.sin(a), 0.36)), DM @ Vector((0.085 * math.cos(a), 0.085 * math.sin(a), 0.33)), 0.004, 'gold', 4)
k.tube(DM @ T((0.14, 0, 0.12)) @ RX(0), 0.014, 0.12, 'black', segs=8)                                     # the sighting scope
rod(k, DM @ Vector((0.14, 0, 0.12)), DM @ Vector((0.03, 0, 0.03)), 0.005, 'alu', 4)
pipe(k, [hm + Vector((0, 0.02, 0.1)), hm + Vector((0.02, 0.06, 0.5)), ht + Vector((0, 0.03, -0.05))], 0.005, 'black', 4)   # its cable
# ---- the colour TV camera, front right: mast, pan-and-tilt head, the gold-wrapped camera with lens and Sun shade ----
tm = Vector((-0.36, -1.42, FL - 0.02)); tt = tm + Vector((0, 0, 0.98))
rod(k, tm, tt, 0.017, 'alu', 8)
k.box(tm + Vector((0, 0, 0.03)), (0.08, 0.08, 0.06), 'alu2', bevel=0.008)
k.box(tt + Vector((0, 0, 0.06)), (0.13, 0.16, 0.13), 'gold', bevel=0.012)                                # the control unit
k.box(tt + Vector((0, 0, 0.13)), (0.135, 0.165, 0.012), 'white')
k.tube(T(tt + Vector((0, 0, 0.135))), 0.03, 0.03, 'alu2', segs=10)
cc = tt + Vector((0, -0.02, 0.24)); CMx = T(cc) @ RZ(0.5) @ RX(-0.12)
k.box(None, (0.11, 0.3, 0.14), 'gold', m=CMx, bevel=0.012)
k.box(None, (0.115, 0.31, 0.012), 'white', m=CMx @ T((0, 0, 0.076)))
k.tube(CMx @ T((0, -0.15, 0)) @ RX(math.pi / 2), 0.042, 0.07, 'black', segs=12)
k.lathe([(0.044, 0.0), (0.05, 0.0), (0.056, 0.06), (0.05, 0.06)], 12, 'alu2', m=CMx @ T((0, -0.22, 0)) @ RX(math.pi / 2))
k.lathe([(0.0, 0.0), (0.036, 0.0)], 12, 'glass', m=CMx @ T((0, -0.222, 0)) @ RX(math.pi / 2))
pipe(k, [tm + Vector((0, 0.02, 0.1)), tm + Vector((-0.02, 0.05, 0.5)), tt + Vector((0, 0.05, 0.0))], 0.005, 'black', 4)
# ---- the aft chassis: tool gate (pallet) with the geology tools, sample bags, core tubes, the gravimeter ----
GY = 1.42
pipe(k, [(-0.42, GY, FL - 0.02), (-0.42, GY + 0.04, FL + 0.86), (0.42, GY + 0.04, FL + 0.86), (0.42, GY, FL - 0.02)], 0.016, 'alu', 8)
for zz in (FL + 0.28, FL + 0.58):
    rod(k, (-0.42, GY + 0.02, zz), (0.42, GY + 0.02, zz), 0.011, 'alu', 6)
k.box((0, GY + 0.035, FL + 0.43), (0.8, 0.012, 0.3), 'alu2')                                             # the gate's panel, drilled with lightening holes
for i in range(5):
    for j in range(2):
        k.tube(T((-0.3 + i * 0.15, GY + 0.042, FL + 0.36 + j * 0.14)) @ RX(-math.pi / 2), 0.035, 0.003, 'dark', segs=10)
# the rake, long scoop and tongs clipped upright; the hammer; the gnomon folded; sample bags hanging
tx = -0.33
rod(k, (tx, GY + 0.08, FL + 0.1), (tx, GY + 0.1, FL + 1.02), 0.009, 'alu', 6)                               # rake handle
for i in range(7): rod(k, (tx - 0.09 + i * 0.03, GY + 0.1, FL + 1.02), (tx - 0.09 + i * 0.03, GY + 0.17, FL + 1.16), 0.004, 'steel', 4)
rod(k, (tx - 0.1, GY + 0.1, FL + 1.02), (tx + 0.1, GY + 0.1, FL + 1.02), 0.006, 'steel', 5)
tx = -0.16
rod(k, (tx, GY + 0.08, FL + 0.1), (tx, GY + 0.1, FL + 0.95), 0.009, 'alu', 6)                               # scoop
k.box((tx, GY + 0.13, FL + 1.02), (0.09, 0.05, 0.15), 'steel', rot=(0.3, 0, 0), bevel=0.01)
tx = 0.0
for dx in (-0.012, 0.012): rod(k, (tx + dx, GY + 0.08, FL + 0.12), (tx + dx, GY + 0.1, FL + 0.85), 0.006, 'alu', 5)   # tongs
k.box((tx, GY + 0.1, FL + 0.9), (0.06, 0.03, 0.1), 'alu2', bevel=0.008)
for dx in (-0.03, 0.03): rod(k, (tx + dx * 0.5, GY + 0.08, FL + 0.12), (tx + dx, GY + 0.08, FL + 0.0), 0.005, 'steel', 4)
rod(k, (0.14, GY + 0.08, FL + 0.3), (0.14, GY + 0.09, FL + 0.7), 0.012, 'alu', 6)                           # hammer
k.box((0.14, GY + 0.09, FL + 0.73), (0.12, 0.035, 0.045), 'steel', bevel=0.006)
for i, dx in enumerate((-0.03, 0.0, 0.03)): rod(k, (0.3 + dx, GY + 0.08, FL + 0.18), (0.3 + dx * 0.3, GY + 0.09, FL + 0.68), 0.005, 'alu', 4)   # gnomon legs
rod(k, (0.3, GY + 0.09, FL + 0.68), (0.3, GY + 0.09, FL + 0.98), 0.005, 'alu', 4)
k.box((0.3, GY + 0.095, FL + 0.6), (0.07, 0.006, 0.12), 'dial');
for j, c in enumerate(('red', 'blue', 'yellow')): k.box((0.3, GY + 0.1, FL + 0.56 + j * 0.035), (0.05, 0.004, 0.025), c)
for i, x in enumerate((-0.3, 0.0, 0.3)):                                                              # sample collection bags on the inside of the gate
    k.box((x, GY - 0.07, FL + 0.52), (0.2, 0.12, 0.4), 'white', bevel=0.03)
    k.box((x, GY - 0.07, FL + 0.725), (0.21, 0.13, 0.03), 'white2', bevel=0.01)
    k.box((x, GY - 0.133, FL + 0.6), (0.12, 0.004, 0.04), 'dial')
for i in range(5):                                                                                    # core tubes in their rack
    k.tube(T((-0.4 + i * 0.045, GY - 0.2, FL + 0.0)), 0.017, 0.42, 'alu', segs=8)
k.box((-0.31, GY - 0.2, FL + 0.2), (0.25, 0.05, 0.02), 'alu2')
# the traverse gravimeter and a big bag on the aft floor
k.box((0.2, 1.08, FL + 0.17), (0.3, 0.26, 0.36), 'white', bevel=0.03)
k.box((0.2, 0.948, FL + 0.24), (0.2, 0.006, 0.1), 'panel');
for j in range(3): k.box((0.14 + j * 0.06, 0.944, FL + 0.24), (0.04, 0.004, 0.05), 'dial')
pipe(k, [(0.1, 1.08, FL + 0.35), (0.1, 1.08, FL + 0.42), (0.3, 1.08, FL + 0.42), (0.3, 1.08, FL + 0.35)], 0.008, 'alu', 5)
k.box((-0.2, 1.05, FL + 0.12), (0.34, 0.4, 0.24), 'white2', bevel=0.05)
k.box((-0.2, 1.05, FL + 0.245), (0.2, 0.04, 0.01), 'belt')
# the buddy life-support hose bag behind the seats, and the rear dust flap
k.box((0, 0.74, FL + 0.2), (0.7, 0.1, 0.34), 'white', bevel=0.03)
k.text('LRV', T((0.0, -1.712, FL + 0.11)) @ RZ(0), 0.05, 'black', depth=0.003)
save(k, 'lunar_rover')

if PREVIEW:
    # look at both from a few sides (workbench colours, no bake)
    for nm in ('lunar_rover', 'lrv_wheel'):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=os.path.join(PDIR, nm + '.glb'))
        sc = bpy.context.scene
        if nm == 'lunar_rover':
            for sy in (-1, 1):
                for sx in (-1, 1):
                    bpy.ops.import_scene.gltf(filepath=os.path.join(PDIR, 'lrv_wheel.glb'))
                    o = bpy.context.selected_objects[0]; o.location = (sx * TR / 2, sy * WB / 2, WR); o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, 0 if sx > 0 else math.pi)
        bpy.ops.mesh.primitive_plane_add(size=30); pl = bpy.context.object
        pm = bpy.data.materials.new('g'); pm.diffuse_color = (0.3, 0.3, 0.3, 1); pl.data.materials.append(pm)
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 4; sun.rotation_euler = (0.9, 0.2, 0.6); sc.collection.objects.link(sun)
        sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.35
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
        cam.data.lens_unit = 'FOV'; cam.data.angle = math.radians(50)
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'
        sc.render.resolution_x, sc.render.resolution_y = 900, 620
        try: sc.cycles.use_denoising = True
        except Exception: pass
        views = {'front_left': ((3.2, -3.6, 1.7), (0, 0, 0.75)), 'rear_right': ((-3.0, 3.6, 1.8), (0, 0, 0.75)), 'side': ((4.6, 0.2, 1.3), (0, 0, 0.75)), 'seats': ((1.3, -1.2, 1.9), (0, 0.1, 0.9)), 'top': ((0.01, -0.3, 5.2), (0, 0, 0.5))} if nm == 'lunar_rover' else {'a': ((1.1, -0.8, 0.4), (0, 0, 0)), 'b': ((-0.9, -0.9, 0.3), (0, 0, 0))}
        if nm == 'lrv_wheel': pl.location = (0, 0, -0.41)
        for vn, (a, b) in views.items():
            cam.location = a; cam.rotation_euler = (Vector(b) - Vector(a)).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(PDIR, f'{nm}_{vn}.png'); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath)
