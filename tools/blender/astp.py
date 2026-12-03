# Apollo-Soyuz, 17 July 1975 (ch35 scene 'hatch', js/era3/astp.js): the inside of the Docking Module, the hatch into
# the Soyuz, the docking tunnel and the Soyuz orbital module beyond it, modelled and LIT in Blender (litkit.py), and
# the Docking Module seen from outside (scene 'dock').
# Game coordinates: you float on the module's long axis (y = 1.6) looking along -z; the Soyuz hatch is at z = -1.55.
#   dm      the Docking Module inside: padded liner, ring frames and stringers, stowage lockers, the systems panel
#           with its gauges and switches, the furnace, speaker box, radio, TV camera, floodlights, hand rails, cable
#           looms, fire extinguisher, oxygen masks, the closed hatch to the Command Module behind you, and the
#           bulkhead at the Soyuz end with the hatch rim, latches and the equalising valve
#   om      the tunnel through the two docking rings and the Soyuz orbital module: green padded lining, the divan,
#           the sideboard with its control panel, lockers, hand rails, lamps, cables, the TV camera, a porthole (cut
#           right through: the game puts the Earth outside it), the hatch down to the descent module, the flags
#   door    the hatch itself (origin: its hinge at the top; closed as built, it swings up toward +z; lit by the game)
#   python3 -I tools/blender/astp.py               writes models/sets/astp.glb
#   python3 -I tools/blender/astp.py preview dir   quick renders from where you float (no bake)
#   python3 -I tools/blender/astp.py craft         writes models/era3/craft/docking_module.glb (the outside)
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix, Vector

if 'craft' in sys.argv:
    # ---------------- the Docking Module from outside: origin the middle of its Apollo end, +z toward the Soyuz ----------------
    from kit import Kit, reset
    from detail import export_detail
    T = Matrix.Translation
    def RX(a): return Matrix.Rotation(a, 4, 'X')
    def RY(a): return Matrix.Rotation(a, 4, 'Y')
    def RZ(a): return Matrix.Rotation(a, 4, 'Z')
    def aim(n): return Vector((0, 0, 1)).rotation_difference(Vector(n).normalized()).to_matrix().to_4x4()
    def rod(k, a, b, r, color, segs=6):
        a, b = Vector(a), Vector(b); d = b - a
        k.tube(T(a) @ aim(d), r, d.length, color, segs=segs, cap=True)
    PAL = {'white': ((0.86, 0.86, 0.83), 0.6, 0.05), 'skin': ((0.72, 0.73, 0.75), 0.4, 0.9), 'steel': ((0.6, 0.6, 0.58), 0.35, 1.0), 'dark': ((0.14, 0.14, 0.15), 0.55, 0.5),
           'gold': ((0.9, 0.62, 0.2), 0.3, 1.0), 'black': ((0.05, 0.05, 0.055), 0.6, 0.1), 'cover': ((0.8, 0.8, 0.77), 0.7, 0.0), 'red': ((0.7, 0.08, 0.08), 0.6, 0.0),
           'green': ((0.33, 0.4, 0.29), 0.8, 0.0), 'label': ((0.86, 0.84, 0.74), 0.6, 0.0)}
    reset(); k = Kit(PAL)
    R = 0.71
    # the Apollo end: the collar and drogue the Command Module's probe latches into
    k.lathe([(0.0, 0.04), (0.2, 0.02), (0.42, -0.06), (0.47, -0.06), (0.5, 0.0), (0.62, 0.0), (0.62, 0.1), (R, 0.2)], 40, 'skin', colors=lambda i, b: 'dark' if b < 2 else 'steel' if b < 5 else 'skin')
    # the pressure cylinder under its white insulation, bolted ring frames, the taper to the docking system
    k.lathe([(R, 0.2), (R, 2.35), (0.66, 2.55), (0.66, 2.7)], 40, 'white')
    for z in (0.2, 0.75, 1.3, 1.85, 2.35):
        k.lathe([(R, z - 0.025), (R + 0.02, z - 0.025), (R + 0.02, z + 0.025), (R, z + 0.025)], 40, 'skin')
        for i in range(24):
            a = 2 * math.pi * i / 24
            k.tube(T((math.cos(a) * (R + 0.02), math.sin(a) * (R + 0.02), z)) @ RY(math.pi / 2) @ RX(-a), 0.012, 0.012, 'steel', segs=5)
    # four gas tanks (two oxygen, two nitrogen) in pairs on opposite sides, under their covers, with their plumbing
    for sy in (-1, 1):
        for i, z in enumerate((0.78, 1.5)):
            c = Vector((0, sy * (R + 0.2), z))
            prof = [(0.27 * math.sin(math.pi * j / 10), -0.27 * math.cos(math.pi * j / 10)) for j in range(11)]
            k.lathe(prof, 20, 'cover', m=T(c))
            k.lathe([(0.272, -0.02), (0.285, -0.02), (0.285, 0.02), (0.272, 0.02)], 20, 'skin', m=T(c))
            for a in (-0.6, 0.6):
                rod(k, c + Vector((math.sin(a) * 0.26, -sy * 0.1, 0)), (math.sin(a) * 0.5, sy * R * 0.9, z), 0.02, 'skin')
            rod(k, c + Vector((0, 0, 0.27)), c + Vector((0, -sy * 0.2, 0.36)), 0.012, 'steel')
        rod(k, (0, sy * (R + 0.03), 0.4), (0, sy * (R + 0.03), 1.95), 0.014, 'steel')
        k.box((0, sy * (R + 0.04), 2.05), (0.3, 0.1, 0.22), 'gold', bevel=0.015)
    # the docking target, the VHF antenna and its ground plane, hand rails, the spectrometer's reflector box
    rod(k, (R, 0, 1.9), (R + 0.38, 0, 1.9), 0.016, 'skin')
    k.lathe([(0.0, 0.0), (0.17, 0.0), (0.17, 0.012), (0.0, 0.012)], 20, 'black', m=T((R + 0.38, 0, 1.9)) @ RY(math.pi / 2))
    k.box((R + 0.4, 0, 1.9), (0.012, 0.3, 0.035), 'label'); k.box((R + 0.4, 0, 1.9), (0.012, 0.035, 0.3), 'label')
    rod(k, (R + 0.39, 0, 1.9), (R + 0.52, 0, 1.9), 0.008, 'steel'); k.box((R + 0.52, 0, 1.9), (0.008, 0.1, 0.02), 'label'); k.box((R + 0.52, 0, 1.9), (0.008, 0.02, 0.1), 'label')
    rod(k, (-R, 0, 1.2), (-R - 0.3, 0, 1.2), 0.014, 'skin')
    k.lathe([(0.0, 0.0), (0.2, 0.0), (0.2, 0.01), (0.0, 0.01)], 16, 'skin', m=T((-R - 0.3, 0, 1.2)) @ RY(-math.pi / 2))
    for i in range(4):
        a = i * math.pi / 2 + 0.3
        rod(k, (-R - 0.31, 0, 1.2), (-R - 0.55, 0.16 * math.cos(a), 1.2 + 0.16 * math.sin(a)), 0.006, 'steel', 4)
    for a in (0.8, 2.34, 3.94, 5.5):
        ca, sa = math.cos(a), math.sin(a)
        rod(k, (ca * (R + 0.07), sa * (R + 0.07), 0.45), (ca * (R + 0.07), sa * (R + 0.07), 1.15), 0.013, 'gold', 6)
        for z in (0.45, 1.15): rod(k, (ca * R, sa * R, z), (ca * (R + 0.07), sa * (R + 0.07), z), 0.01, 'steel', 5)
    k.box((0.5, 0.52, 2.2), (0.2, 0.2, 0.16), 'gold', bevel=0.015)
    # the docking system at the Soyuz end: base ring, the guide ring on its six struts, three guide petals, latches
    k.lathe([(0.66, 2.7), (0.7, 2.7), (0.7, 2.82), (0.62, 2.82), (0.62, 2.7)], 40, 'steel')
    k.lathe([(0.4, 2.82), (0.62, 2.82)], 40, 'dark')
    GZ = 3.02
    k.lathe([(0.56, GZ - 0.03), (0.66, GZ - 0.03), (0.66, GZ + 0.03), (0.56, GZ + 0.03), (0.56, GZ - 0.03)], 40, 'green')
    for i in range(6):
        a0 = math.pi / 3 * i; a1 = a0 + (0.42 if i % 2 else -0.42)
        rod(k, (0.64 * math.cos(a0), 0.64 * math.sin(a0), 2.82), (0.61 * math.cos(a1), 0.61 * math.sin(a1), GZ - 0.03), 0.018, 'steel', 6)
    for i in range(3):
        a = 2 * math.pi * i / 3 + math.pi / 6
        m = RZ(a) @ T((0.6, 0, GZ + 0.03)) @ RY(0.62)
        k.prism([(-0.02, -0.0), (0.0, 0.22), (0.05, 0.3), (0.12, 0.22), (0.14, 0.0)], 0.34, 'green', m=m @ RZ(math.pi / 2) @ T((-0.06, 0, 0)))
        k.box(None, (0.05, 0.08, 0.06), 'steel', m=RZ(a + math.pi / 3) @ T((0.61, 0, GZ + 0.05)))
    for i in range(8):
        a = 2 * math.pi * i / 8 + 0.2
        k.box(None, (0.05, 0.06, 0.07), 'steel', m=RZ(a) @ T((0.66, 0, 2.86)))
    k.lathe([(0.0, 2.84), (0.4, 2.84)], 32, 'dark')
    out = os.path.join(HERE, '..', '..', 'models', 'era3', 'craft', 'docking_module.glb')
    SURF = {'white': ('blanket', {'cell': 0.3}), 'cover': ('blanket', {'cell': 0.2}), 'skin': 'metal', 'steel': 'metal', 'gold': 'foil', 'green': 'plain', 'dark': ('plate', {'cell': 0.2}), 'black': 'plain', 'red': 'plain', 'label': 'plain'}
    tris = export_detail(k, out, SURF, tex=1024, ao=0.55, jpeg_dir=os.environ.get('JPEG_DIR'))
    print('MODEL docking_module', tris)
    sys.exit(0)

import litkit as LK
from litkit import Set, paint, glow, quilt, T, RX, RY, RZ, MAT

OUT = os.environ.get('OUT') or os.path.join(HERE, '..', '..', 'models', 'sets', 'astp.glb')
LK.start()
AY = 1.6                    # the axis
R = 0.8                     # the Docking Module's inside radius
Z0, Z1 = -1.55, 1.7         # the Soyuz end, the Apollo end
HR = 0.42                   # the hatch's clear radius
OC, OR = Vector((0, AY, -2.95)), 1.1           # the Soyuz orbital module: centre, radius
ZT = OC.z + math.sqrt(OR * OR - HR * HR)       # where the tunnel meets it
rad = math.radians

quilt('liner', 0xd4d1c2, 0.2, 0x3a3830, 0.4); paint('frame', 0xa6a9a6, 0.08, 0.15); paint('locker', 0xc8c0a4, 0.08, 0.2); paint('locker2', 0xb5ad92, 0.08, 0.2)
paint('grey', 0x8b8f8e, 0.1, 0.15); paint('dark', 0x2b2d30, 0.1); paint('black', 0x0f1011, 0.05); paint('rail', 0x2f5ea6, 0.06, 0, 2.5, 0); paint('yellow', 0xd6ae2e, 0.08)
paint('red', 0xb0281e, 0.08); paint('white', 0xe6e4dc, 0.06, 0.1); paint('steel', 0xb2b6b8, 0.08, 0.1); paint('foil', 0xc59a3c, 0.25, 0, 9); paint('cable', 0x1b1b1d, 0.05)
paint('cable2', 0xb9b2a2, 0.08); paint('dial', 0xe2dfd2, 0.04, 0, 2.5, 0); paint('glassk', 0x10161c, 0.04, 0, 2.5, 0); paint('panel', 0x3a3d40, 0.06); paint('velcro', 0x2c4c8c, 0.1)
paint('flagr', 0xb22234, 0.05, 0, 2.5, 0); paint('flagw', 0xf0ede4, 0.04, 0, 2.5, 0); paint('flagb', 0x30306a, 0.05, 0, 2.5, 0); paint('sovr', 0xc41c1c, 0.05, 0, 2.5, 0); paint('sovy', 0xe8c232, 0.05, 0, 2.5, 0)
quilt('sov', 0x7d9374, 0.24, 0x24301f, 0.45, 0.14); quilt('sov2', 0x6b8064, 0.16, 0x1e2a1a, 0.4, 0.14); paint('sovpanel', 0xa3b09f, 0.06, 0.1); paint('sovgrey', 0x8f9a8c, 0.08, 0.15)
paint('divan', 0x6a583e, 0.14, 0.1, 6); paint('sovmetal', 0x9da09a, 0.08, 0.15); paint('bag', 0xb9b49f, 0.15, 0.1, 5); paint('strap', 0x5b5646, 0.1)
glow('lite', 0xf2f6ff, 9.0); glow('litew', 0xfff0d2, 8.0); glow('lamp_g', 0x40e060, 2.0, 0x103010); glow('lamp_a', 0xffb030, 2.0, 0x302008); glow('lamp_r', 0xff3020, 1.6, 0x300808)


def pt(a, r, z): return (r * math.cos(rad(a)), AY + r * math.sin(rad(a)), z)
def F(a, z): return T(0, AY, z) @ RZ(rad(a))          # a frame on the axis at z whose x points out to the wall at angle a


def band(p, r0, z0, r1, z1, mat, toward, segs=32, a0=0.0, a1=360.0, skip=None):
    """a ring of quads between two circles round the axis, their fronts looking toward the point `toward`"""
    n = segs
    for i in range(n):
        if skip and skip(i): continue
        b0, b1 = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n
        p.quad([pt(b0, r0, z0), pt(b1, r0, z0), pt(b1, r1, z1), pt(b0, r1, z1)], mat(i) if callable(mat) else mat, face=toward)


def wbox(p, a, z, depth, w, l, mat, r=R, bevel=0.012, lift=0.0, tilt=0.0):
    """a box standing on the wall at angle a (degrees from +x, anticlockwise seen from +z), centred at z"""
    m = F(a, z) @ T(r - depth / 2 - lift, 0, 0) @ RY(tilt)
    p.box(None, (depth, w, l), mat, m=m, bevel=bevel)
    return m


def rail(p, a, z0, z1, mat='rail', r=R, stand=0.07, rr=0.014):
    """a hand rail along the wall on two standoffs"""
    A, B = Vector(pt(a, r - stand, z0)), Vector(pt(a, r - stand, z1))
    p.bar(A, B, rr, mat, 8)
    for z in (z0 + 0.04, z1 - 0.04):
        p.bar(pt(a, r - stand, z), pt(a, r, z), rr * 0.8, 'steel', 6)


def loom(p, pts, r, mat='cable', segs=6):
    """a cable or hose through points given as (angle, radius, z)"""
    P = [Vector(pt(*q)) for q in pts]
    p.tube(P, r, mat, segs)
    for q in P[1:-1]: p.turn(q, (0, 0, 1), [(0, -r), (r, -r * 0.5), (r, r * 0.5), (0, r)], mat, segs)


def gauge(p, m, x, y, r, face='dial'):
    """a round instrument on the panel face (m: the panel's frame, its +x out of the panel)"""
    c = m @ Vector((0, 0, 0)); ax = (m.to_3x3() @ Vector((1, 0, 0))).normalized()
    o = m @ Vector((0, x, y))
    p.turn(o, ax, [(r, 0), (r, 0.012), (r * 0.86, 0.016), (r * 0.86, 0.008), (0, 0.008)], ['black', 'black', 'black', face], 12)
    p.bar(o + ax * 0.01, m @ Vector((0.011, x + r * 0.5, y + r * 0.35)), 0.0025, 'red', 4)


def switches(p, m, x0, y, n, gap=0.03, guard=True):
    ax = (m.to_3x3() @ Vector((1, 0, 0))).normalized()
    for i in range(n):
        o = m @ Vector((0, x0 + i * gap, y))
        p.bar(o, o + ax * 0.02 + (m.to_3x3() @ Vector((0, 0, 0.008 if i % 3 else -0.008))), 0.0035, 'steel', 5)
        p.box(None, (0.004, 0.012, 0.012), 'dark', m=m @ T(0.002, x0 + i * gap, y))
    if guard:
        for dy in (-0.022, 0.022): p.box(None, (0.022, n * gap + 0.01, 0.004), 'grey', m=m @ T(0.011, x0 + (n - 1) * gap / 2, y + dy))


# =============================== the Docking Module ===============================
dm = Set('dm')
ZM = (Z0 + Z1) / 2
band(dm, R, Z0, R, Z1, 'liner', (0, AY, ZM), 36)
for z in (-1.0, -0.4, 0.2, 0.8, 1.4):                                        # ring frames
    band(dm, R, z - 0.03, R - 0.035, z - 0.03, 'frame', (0, AY, z - 1), 36); band(dm, R - 0.035, z - 0.03, R - 0.035, z + 0.03, 'frame', (0, AY, z), 36); band(dm, R - 0.035, z + 0.03, R, z + 0.03, 'frame', (0, AY, z + 1), 36)
for a in (20, 62, 118, 160, 200, 250, 290, 340):                             # stringers
    wbox(dm, a, ZM, 0.025, 0.04, Z1 - Z0 - 0.02, 'frame', bevel=0.0)
# ---- the Soyuz end: bulkhead, the hatch's rim with its seal, latch dogs, the equalising valve, the hinge lugs ----
band(dm, R, Z0, HR + 0.08, Z0, 'grey', (0, AY, 0), 36)
band(dm, HR + 0.08, Z0, HR + 0.08, Z0 + 0.045, 'steel', (2, AY, Z0), 36); band(dm, HR + 0.08, Z0 + 0.045, HR, Z0 + 0.045, 'steel', (0, AY, 0), 36)
band(dm, HR + 0.012, Z0 + 0.046, HR + 0.045, Z0 + 0.046, 'black', (0, AY, 0), 36)
for i in range(12):
    a = 15 + i * 30
    wbox(dm, a, Z0 + 0.03, 0.05, 0.035, 0.06, 'steel', r=HR + 0.15, bevel=0.006)
    dm.turn(pt(a, HR + 0.2, Z0), (0, 0, 1), [(0.014, 0), (0.014, 0.014), (0, 0.014)], 'steel', 6)
for a in (72, 108): wbox(dm, a, Z0 + 0.05, 0.1, 0.05, 0.1, 'steel', r=HR + 0.17, bevel=0.008)       # hinge lugs
dm.turn(pt(205, 0.63, Z0), (0, 0, 1), [(0.05, 0), (0.05, 0.05), (0.03, 0.07), (0.03, 0.12), (0, 0.12)], ['yellow', 'yellow', 'steel', 'steel'], 12)   # equalising valve
dm.bar(pt(205, 0.63, Z0 + 0.1), pt(215, 0.68, Z0 + 0.1), 0.008, 'red', 6)
dm.box(None, (0.004, 0.16, 0.09), 'white', m=T(0.56, AY - 0.38, Z0 + 0.004) @ RY(-math.pi / 2))          # a placard
for j in range(4): dm.box(None, (0.005, 0.12, 0.006), 'black', m=T(0.56, AY - 0.36 - j * 0.015, Z0 + 0.006) @ RY(-math.pi / 2))
# the two flags side by side on the bulkhead
fx, fy = -0.56, AY - 0.36
dm.box((fx, fy, Z0 + 0.004), (0.2, 0.12, 0.004), 'flagw')
for j in range(7): dm.box((fx, fy + 0.0554 - j * 0.01846, Z0 + 0.007), (0.2, 0.0092, 0.003), 'flagr')
dm.box((fx - 0.06, fy + 0.0277, Z0 + 0.009), (0.08, 0.0646, 0.003), 'flagb')
dm.box((fx, fy - 0.15, Z0 + 0.004), (0.2, 0.12, 0.004), 'sovr'); dm.box((fx - 0.07, fy - 0.115, Z0 + 0.007), (0.03, 0.03, 0.003), 'sovy')
# ---- the Apollo end behind you: bulkhead and the closed hatch to the Command Module ----
band(dm, R, Z1, 0.46, Z1, 'grey', (0, AY, 0), 36)
band(dm, 0.46, Z1, 0.46, Z1 - 0.04, 'steel', (2, AY, Z1), 36); band(dm, 0.46, Z1 - 0.04, 0.4, Z1 - 0.04, 'steel', (0, AY, 0), 36)
dm.turn((0, AY, Z1 - 0.03), (0, 0, -1), [(0.4, 0), (0.36, 0.03), (0.2, 0.06), (0, 0.065)], ['white', 'white', 'white'], 32)
for i in range(6):
    a = i * 60
    dm.bar(pt(a, 0.08, Z1 - 0.09), pt(a, 0.36, Z1 - 0.06), 0.012, 'steel', 6)
    wbox(dm, a + 30, Z1 - 0.05, 0.05, 0.04, 0.04, 'steel', r=0.43, bevel=0.006)
dm.turn((0, AY, Z1 - 0.09), (0, 0, -1), [(0.03, 0), (0.03, 0.05), (0, 0.05)], 'dark', 10)
dm.turn((0, AY, Z1 - 0.15), (0, 0, -1), [(0.11, -0.008), (0.125, -0.008), (0.125, 0.008), (0.11, 0.008), (0.11, -0.008)], 'yellow', 16)       # the handle wheel
for i in range(3): dm.bar((0, AY, Z1 - 0.15), pt(i * 120 + 90, 0.115, Z1 - 0.15), 0.007, 'yellow', 5)
dm.box((0.0, AY + 0.6, Z1 - 0.004), (0.3, 0.07, 0.004), 'yellow')
dm.text('COMMAND MODULE', T(0, AY + 0.585, Z1 - 0.008) @ RY(math.pi), 0.026, 'black', 0.001)
# ---- floodlights ----
LIGHTS = []
for a, z in ((70, 0.7), (110, -0.5), (60, -1.1)):
    m = wbox(dm, a, z, 0.05, 0.11, 0.34, 'grey', bevel=0.008)
    dm.box(None, (0.004, 0.085, 0.3), 'lite', m=m @ T(-0.027, 0, 0))
    LIGHTS.append(dict(kind='POINT', at=pt(a, R - 0.16, z), power=float(os.environ.get('DMW', 9)), color=(0.95, 0.97, 1.0), r=0.12))
# ---- upper left: the systems panel (pressures, oxygen and nitrogen, the valves), the speaker box ----
PM = wbox(dm, 138, -0.25, 0.09, 0.44, 0.74, 'grey', bevel=0.01)
PF = PM @ T(-0.046, 0, 0) @ RY(math.pi)                         # the panel's face: +x out of it, y across, z along
dm.box(None, (0.004, 0.42, 0.72), 'panel', m=PM @ T(-0.046, 0, 0))
for i, (x, y, r, f) in enumerate(((-0.13, 0.26, 0.05, 'dial'), (0.0, 0.26, 0.05, 'dial'), (0.13, 0.26, 0.05, 'dial'), (-0.13, 0.13, 0.04, 'dial'), (0.0, 0.13, 0.04, 'glassk'), (0.13, 0.13, 0.04, 'dial'))):
    gauge(dm, PF, x, y, r, f)
switches(dm, PF, -0.16, 0.03, 9, 0.04); switches(dm, PF, -0.16, -0.06, 9, 0.04); switches(dm, PF, -0.16, -0.15, 6, 0.04)
for i, c in enumerate(('lamp_g', 'lamp_g', 'lamp_a', 'lamp_r')): dm.box(None, (0.008, 0.03, 0.02), c, m=PF @ T(0.004, 0.1 + (i % 2) * 0.045, -0.14 - (i // 2) * 0.035))
for i in range(4):
    dm.turn(PF @ Vector((0, -0.15 + i * 0.1, -0.27)), (PF.to_3x3() @ Vector((1, 0, 0))), [(0.028, 0), (0.028, 0.02), (0.012, 0.03), (0.012, 0.05), (0, 0.05)], ['yellow', 'yellow', 'black', 'black'], 10)
for sy in (-1, 1): dm.tube([PF @ Vector((0, sy * 0.2, -0.33)), PF @ Vector((0.05, sy * 0.2, -0.33)), PF @ Vector((0.05, sy * 0.2, 0.33)), PF @ Vector((0, sy * 0.2, 0.33))], 0.007, 'steel', 6)
SM = wbox(dm, 150, 0.62, 0.12, 0.22, 0.26, 'grey', bevel=0.012)                 # the speaker box
dm.box(None, (0.004, 0.16, 0.12), 'black', m=SM @ T(-0.061, 0, 0.04))
for i in range(4): dm.turn(SM @ Vector((-0.061, -0.07 + i * 0.045, -0.08)), (SM.to_3x3() @ Vector((-1, 0, 0))), [(0.013, 0), (0.013, 0.014), (0, 0.014)], 'dark', 8)
loom(dm, [(150, R - 0.13, 0.76), (146, R - 0.2, 0.95), (135, R - 0.1, 1.15), (128, R - 0.03, 1.3)], 0.009, 'cable')
# ---- upper right: the electric furnace in its gold blanket, its control box, the experiment locker ----
fm = F(42, -0.55) @ T(R - 0.17, 0, 0)
dm.turn(fm @ Vector((0, 0, -0.26)), (0, 0, 1), [(0, 0), (0.115, 0), (0.125, 0.02), (0.125, 0.5), (0.115, 0.52), (0.05, 0.52), (0.05, 0.56), (0, 0.56)], ['foil', 'foil', 'foil', 'foil', 'steel', 'steel', 'steel'], 16)
for z in (-0.18, 0.18): wbox(dm, 42, -0.55 + z, 0.1, 0.2, 0.03, 'steel', bevel=0.004)
FB = wbox(dm, 28, 0.25, 0.12, 0.24, 0.34, 'grey', bevel=0.012)
dm.box(None, (0.004, 0.2, 0.3), 'panel', m=FB @ T(-0.061, 0, 0))
FBF = FB @ T(-0.062, 0, 0) @ RY(math.pi)
gauge(dm, FBF, -0.05, 0.08, 0.035); gauge(dm, FBF, 0.05, 0.08, 0.035); switches(dm, FBF, -0.07, -0.02, 5, 0.035); switches(dm, FBF, -0.07, -0.09, 5, 0.035, False)
loom(dm, [(30, R - 0.1, 0.08), (36, R - 0.22, -0.02), (42, R - 0.2, -0.26)], 0.01, 'cable2')
LM_ = wbox(dm, 52, 0.95, 0.2, 0.42, 0.56, 'locker', bevel=0.014)
for dz in (-0.14, 0.14):
    dm.box(None, (0.006, 0.38, 0.25), 'locker2', m=LM_ @ T(-0.101, 0, dz)); dm.box(None, (0.016, 0.07, 0.022), 'steel', m=LM_ @ T(-0.108, 0, dz + 0.09)); dm.box(None, (0.005, 0.1, 0.03), 'white', m=LM_ @ T(-0.105, -0.1, dz - 0.06))
# ---- the right and left walls: shallow lockers, radio, the TV camera on its arm looking at the hatch ----
for i, z in enumerate((0.55, 1.15)):
    m = wbox(dm, -2, z, 0.1, 0.5, 0.5, 'locker', bevel=0.012)
    dm.box(None, (0.006, 0.46, 0.46), 'locker2', m=m @ T(-0.051, 0, 0)); dm.box(None, (0.016, 0.022, 0.07), 'steel', m=m @ T(-0.058, 0.17, 0)); dm.box(None, (0.005, 0.1, 0.03), 'white', m=m @ T(-0.055, -0.12, 0.15))
m = wbox(dm, 182, 0.85, 0.11, 0.4, 0.5, 'grey', bevel=0.012)                    # the radio
dm.box(None, (0.004, 0.36, 0.46), 'panel', m=m @ T(-0.056, 0, 0))
RF = m @ T(-0.057, 0, 0) @ RY(math.pi)
gauge(dm, RF, -0.09, 0.13, 0.04); switches(dm, RF, -0.02, 0.15, 5, 0.035); switches(dm, RF, -0.14, 0.02, 8, 0.035)
for i in range(3): dm.turn(RF @ Vector((0, -0.1 + i * 0.1, -0.12)), (RF.to_3x3() @ Vector((1, 0, 0))), [(0.022, 0), (0.022, 0.025), (0, 0.025)], 'black', 10)
loom(dm, [(182, R - 0.12, 0.6), (188, R - 0.2, 0.45), (196, R - 0.06, 0.3), (200, R - 0.04, -0.6)], 0.008, 'cable')
# the colour TV camera: wall bracket, arm, the white camera with lens and handle
ca = Vector(pt(128, R - 0.02, 0.15)); cb = Vector(pt(124, R - 0.3, 0.1))
dm.box(None, (0.04, 0.08, 0.08), 'steel', m=F(128, 0.15) @ T(R - 0.03, 0, 0)); dm.bar(ca, cb, 0.012, 'steel', 8)
dm.turn(cb, (0, 1, 0), [(0, -0.02), (0.022, -0.02), (0.022, 0.02), (0, 0.02)], 'dark', 8)
cdir = (Vector((-0.1, AY - 0.05, Z0)) - cb).normalized(); cu = cdir.orthogonal().normalized(); cv = cdir.cross(cu)
cmx = Matrix((cu, cv, cdir)).transposed().to_4x4(); cmx.translation = cb + cdir * 0.02 - Vector((0, 0.07, 0))
dm.box(None, (0.09, 0.11, 0.24), 'white', m=cmx, bevel=0.01)
dm.turn(cmx @ Vector((0, 0, 0.12)), cdir, [(0, 0), (0.036, 0), (0.036, 0.07), (0.042, 0.075), (0.042, 0.1), (0.03, 0.1), (0.03, 0.03), (0, 0.03)], ['dark', 'dark', 'dark', 'dark', 'dark', 'black', 'glassk'], 12)
dm.tube([cmx @ Vector((0, -0.055, -0.08)), cmx @ Vector((0, -0.1, -0.08)), cmx @ Vector((0, -0.1, 0.06)), cmx @ Vector((0, -0.055, 0.06))], 0.008, 'dark', 6)
loom(dm, [(128, R - 0.03, 0.2), (126, R - 0.2, 0.3), (118, R - 0.05, 0.6), (112, R - 0.03, 1.3)], 0.007, 'cable')
# ---- hand rails ----
rail(dm, 212, -1.35, 0.3); rail(dm, 328, -1.35, 0.3); rail(dm, 90, 0.9, 1.6, 'rail'); rail(dm, 232, 0.5, 1.5); rail(dm, 308, 0.5, 1.5)
for a in (25, 155):                                                           # two grips beside the hatch
    A = Vector(pt(a, HR + 0.2, Z0)); B = Vector(pt(a + (18 if a < 90 else -18), HR + 0.25, Z0))
    dm.tube([A, A + Vector((0, 0, 0.07)), B + Vector((0, 0, 0.07)), B], 0.012, 'rail', 8)
# ---- the floor: stowage bags strapped down, the fire extinguisher, oxygen masks, a cable loom the whole length ----
for i, (a, z, w, l, h) in enumerate(((268, -0.75, 0.42, 0.5, 0.12), (274, 0.0, 0.36, 0.44, 0.1), (262, 0.95, 0.46, 0.6, 0.13))):
    m = wbox(dm, a, z, h, w, l, 'bag', bevel=0.035)
    for dz in (-l * 0.25, l * 0.25): dm.box(None, (h + 0.012, w + 0.03, 0.035), 'strap', m=m @ T(0, 0, dz))
    dm.box(None, (0.006, 0.12, 0.05), 'white', m=m @ T(-h / 2 - 0.004, 0.05, 0))
em = F(300, -0.2) @ T(R - 0.08, 0, 0)
dm.turn(em @ Vector((0, 0, -0.17)), (0, 0, 1), [(0, 0), (0.05, 0), (0.055, 0.02), (0.055, 0.26), (0.03, 0.3), (0.018, 0.3), (0.018, 0.34), (0, 0.34)], ['red', 'red', 'red', 'red', 'steel', 'steel', 'dark'], 12)
for dz in (-0.1, 0.05): dm.box(None, (0.03, 0.13, 0.02), 'steel', m=em @ T(0.03, 0, dz))
dm.bar(em @ Vector((-0.02, 0, 0.17)), em @ Vector((-0.07, 0, 0.1)), 0.006, 'black', 5)
for i in range(2):
    m = wbox(dm, 240, -0.9 + i * 0.3, 0.07, 0.2, 0.24, 'yellow', bevel=0.02)
    dm.box(None, (0.004, 0.12, 0.06), 'black', m=m @ T(-0.037, 0, 0))
loom(dm, [(100, R - 0.045, Z1 - 0.05), (99, R - 0.05, 1.0), (101, R - 0.045, 0.2), (99, R - 0.05, -0.6), (100, R - 0.045, Z0 + 0.05)], 0.016, 'cable')
loom(dm, [(96, R - 0.045, Z1 - 0.05), (95, R - 0.05, 0.6), (96, R - 0.045, -0.2), (95, R - 0.045, Z0 + 0.05)], 0.011, 'cable2')
loom(dm, [(104, R - 0.045, Z1 - 0.05), (105, R - 0.05, 0.4), (104, R - 0.045, -0.5), (106, R - 0.045, Z0 + 0.05)], 0.009, 'cable')
for z in (-1.2, -0.7, -0.1, 0.5, 1.1, 1.55): wbox(dm, 100, z, 0.012, 0.13, 0.03, 'steel', r=R - 0.068, bevel=0.0)
# velcro patches on the liner, a checklist held by one, a pen on a string
for a, z in ((10, -0.6), (170, -0.95), (350, -1.0), (190, 0.3), (75, 0.1), (320, 0.9)): wbox(dm, a, z, 0.004, 0.05, 0.05, 'velcro', bevel=0.0)
m = wbox(dm, 12, -0.82, 0.012, 0.15, 0.2, 'white', bevel=0.003)
for j in range(6): dm.box(None, (0.002, 0.11, 0.004), 'black', m=m @ T(-0.007, 0, -0.07 + j * 0.028))

# =============================== the tunnel and the Soyuz orbital module ===============================
om = Set('om')
# the tunnel through the two docking rings: machined rings, the seal, the ring of latch hooks, the guide pins
band(om, HR, Z0 + 0.045, HR, ZT, 'sovmetal', (0, AY, (Z0 + ZT) / 2), 36)
for z in (Z0 - 0.06, Z0 - 0.19, Z0 - 0.3):
    band(om, HR, z + 0.02, HR - 0.022, z + 0.02, 'steel', (0, AY, z + 1), 36); band(om, HR - 0.022, z + 0.02, HR - 0.022, z - 0.02, 'steel', (0, AY, z), 36); band(om, HR - 0.022, z - 0.02, HR, z - 0.02, 'steel', (0, AY, z - 1), 36)
band(om, HR - 0.001, Z0 - 0.118, HR - 0.001, Z0 - 0.132, 'black', (0, AY, Z0 - 0.125), 36)
for i in range(8):
    wbox(om, i * 45 + 10, Z0 - 0.245, 0.03, 0.06, 0.05, 'dark', r=HR, bevel=0.005)
loom(om, [(250, HR - 0.02, Z0 - 0.02), (262, HR - 0.03, Z0 - 0.15), (255, HR - 0.02, ZT + 0.02)], 0.012, 'cable')
# the ball: padded green lining in gores, cut round the tunnel, the porthole and the lower hatch
NS, NR = 40, 22
PORT = dict(th=rad(38), az=rad(128), r=0.15)             # the porthole: its angle from the far pole, its angle round the axis, radius
pc = OC + Vector((math.sin(PORT['th']) * math.cos(PORT['az']), math.sin(PORT['th']) * math.sin(PORT['az']), -math.cos(PORT['th']))) * OR
th0 = math.asin(HR / OR); th1 = math.pi - math.asin(0.34 / OR)
def sp(th, a): return OC + Vector((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), math.cos(th))) * OR
for k in range(NR):
    ta, tb = th0 + (th1 - th0) * k / NR, th0 + (th1 - th0) * (k + 1) / NR
    for i in range(NS):
        a, b = 2 * math.pi * i / NS, 2 * math.pi * (i + 1) / NS
        q = [sp(ta, a), sp(ta, b), sp(tb, b), sp(tb, a)]
        if (sum(q, Vector()) / 4 - pc).length < PORT['r'] + 0.05: continue
        om.quad(q, 'sov' if (k // 4 + i // 5) % 2 else 'sov2', face=OC)
# the porthole: a deep rim, the pane's ring, its cover hinged open beside it
pn = (OC - pc).normalized(); pu = pn.orthogonal().normalized(); pv = pn.cross(pu)
ring_in = [pc + (pu * math.cos(2 * math.pi * i / 20) + pv * math.sin(2 * math.pi * i / 20)) * PORT['r'] for i in range(20)]
ring_wall = []
for i in range(20):
    d = (pu * math.cos(2 * math.pi * i / 20) + pv * math.sin(2 * math.pi * i / 20)); w = pc + d * (PORT['r'] + 0.11)
    ring_wall.append(OC + (w - OC).normalized() * OR)
for i in range(20):
    j = (i + 1) % 20
    om.quad([ring_wall[i], ring_wall[j], ring_in[j] + pn * 0.03, ring_in[i] + pn * 0.03], 'sovmetal', face=OC)
    om.quad([ring_in[i] + pn * 0.03, ring_in[j] + pn * 0.03, ring_in[j] - pn * 0.06, ring_in[i] - pn * 0.06], 'dark', face=pc)
om.turn(pc + pn * 0.03, pn, [(PORT['r'] + 0.035, 0), (PORT['r'] + 0.035, 0.012), (PORT['r'] + 0.005, 0.012), (PORT['r'] + 0.005, 0)], 'steel', 20)
for i in range(8):
    d = (pu * math.cos(2 * math.pi * i / 8) + pv * math.sin(2 * math.pi * i / 8))
    om.turn(pc + pn * 0.04 + d * (PORT['r'] + 0.02), pn, [(0.008, 0), (0.008, 0.008), (0, 0.008)], 'dark', 6)
# the hatch down to the descent module, at the far end: rim, the round lid with its wheel
fz = OC.z - OR * math.cos(math.asin(0.34 / OR))
om.turn((0, AY, fz), (0, 0, 1), [(0.34, 0), (0.34, 0.05), (0.3, 0.05), (0.3, 0.0)], 'sovmetal', 28)
om.turn((0, AY, fz + 0.01), (0, 0, 1), [(0.3, 0), (0.27, 0.035), (0.12, 0.06), (0, 0.065)], ['sovgrey', 'sovgrey', 'sovgrey'], 28)
om.turn((0, AY, fz + 0.1), (0, 0, 1), [(0.1, -0.008), (0.115, -0.008), (0.115, 0.008), (0.1, 0.008), (0.1, -0.008)], 'dark', 16)
for i in range(3): om.bar((0, AY, fz + 0.1), pt(i * 120 + 30, 0.105, fz + 0.1), 0.007, 'dark', 5)
om.bar((0, AY, fz + 0.06), (0, AY, fz + 0.1), 0.014, 'steel', 8)
for i in range(6): wbox(om, i * 60 + 15, fz + 0.04, 0.04, 0.04, 0.05, 'steel', r=0.34, bevel=0.005)
# the divan on the left: a padded locker bench with a hinged lid and straps
def obox(c, s, mat, rot=None, bevel=0.015): om.box(c, s, mat, rot=rot, bevel=bevel)
obox((-0.66, AY - 0.42, -3.25), (0.42, 0.34, 1.0), 'sovpanel'); obox((-0.64, AY - 0.225, -3.25), (0.44, 0.07, 0.98), 'divan', bevel=0.03)
obox((-0.84, AY - 0.02, -3.25), (0.08, 0.36, 0.98), 'divan', rot=RZ(0.25), bevel=0.03)
for z in (-3.55, -2.95): om.box((-0.64, AY - 0.225, z), (0.45, 0.075, 0.04), 'strap')
for z in (-3.5, -3.0): om.box((-0.448, AY - 0.42, z), (0.008, 0.05, 0.1), 'steel');
om.box((-0.448, AY - 0.36, -3.25), (0.006, 0.02, 0.9), 'sovgrey')
# the sideboard on the right: a cabinet whose sloping top is the control panel
obox((0.68, AY - 0.42, -3.3), (0.4, 0.5, 0.9), 'sovpanel')
SB = T(0.6, AY - 0.1, -3.3) @ RZ(rad(28))
om.box(None, (0.4, 0.05, 0.86), 'sovgrey', m=SB, bevel=0.01); om.box(None, (0.36, 0.004, 0.8), 'panel', m=SB @ T(-0.0, 0.027, 0))
SBF = SB @ T(0, 0.029, 0) @ RZ(math.pi / 2)                     # its face: +x out of the panel, y across (toward the wall), z along
for i in range(3): gauge(om, SBF, -0.09, -0.28 + i * 0.13, 0.045, 'dial' if i != 1 else 'glassk')
switches(om, SBF, -0.02, 0.2, 5, 0.035); switches(om, SBF, -0.02, 0.1, 5, 0.035); switches(om, SBF, 0.0, -0.3, 4, 0.035, False); switches(om, SBF, 0.0, -0.18, 4, 0.035, False)
for i, c in enumerate(('lamp_g', 'lamp_a', 'lamp_r', 'lamp_g', 'lamp_g', 'lamp_a')): om.box(None, (0.008, 0.03, 0.022), c, m=SBF @ T(0.004, 0.08, -0.34 + i * 0.05 + (0.36 if i > 2 else 0)))
om.box(None, (0.01, 0.1, 0.14), 'dial', m=SBF @ T(0.005, 0.04, 0.0)); om.box(None, (0.012, 0.08, 0.1), 'glassk', m=SBF @ T(0.006, 0.04, 0.0))
for j in range(2):
    om.box((0.478, AY - 0.42, -3.52 + j * 0.44), (0.006, 0.36, 0.38), 'sovgrey'); om.box((0.47, AY - 0.3, -3.52 + j * 0.44), (0.014, 0.022, 0.08), 'steel')
# lockers over the divan and round the far wall, food containers behind netting, bags held by straps
for a_, z_, w_, l_ in ((150, -3.35, 0.4, 0.5), (30, -3.6, 0.36, 0.4)):
    c = sp(rad(118), rad(a_)) * 1.0; d = (OC - c).normalized()
    u = d.cross(Vector((0, 0, 1))).normalized(); v = d.cross(u)
    mm = Matrix((d, u, v)).transposed().to_4x4(); mm.translation = c + d * 0.09
    om.box(None, (0.16, w_, l_), 'sovpanel', m=mm, bevel=0.012); om.box(None, (0.006, w_ - 0.04, l_ - 0.04), 'sovgrey', m=mm @ T(0.081, 0, 0)); om.box(None, (0.016, 0.07, 0.022), 'steel', m=mm @ T(0.09, 0, l_ * 0.3))
for a_, th_, s_ in ((205, 100, 0.2), (335, 104, 0.22), (92, 62, 0.2), (250, 122, 0.24)):
    c = sp(rad(th_), rad(a_)); d = (OC - c).normalized(); u = d.cross(Vector((0, 0, 1))).normalized(); v = d.cross(u)
    mm = Matrix((d, u, v)).transposed().to_4x4(); mm.translation = c + d * 0.07
    om.box(None, (0.12, s_, s_ * 1.3), 'bag', m=mm, bevel=0.035)
    om.box(None, (0.13, s_ + 0.03, 0.03), 'strap', m=mm); om.box(None, (0.13, 0.03, s_ * 1.3 + 0.03), 'strap', m=mm)
# lamps on the ceiling, the fan's grille, a hand rail ring part way round, hand rails by the tunnel
for a_, th_ in ((70, 70), (112, 112), (55, 128)):
    c = sp(rad(th_), rad(a_)); d = (OC - c).normalized()
    om.turn(c + d * 0.005, d, [(0.075, 0), (0.075, 0.035), (0.06, 0.05), (0, 0.05)], ['sovmetal', 'sovmetal', 'litew'], 14)
    LIGHTS.append(dict(kind='POINT', at=tuple(c + d * 0.22), power=float(os.environ.get('OMW', 7)), color=(1.0, 0.95, 0.82), r=0.1))
c = sp(rad(85), rad(262)); d = (OC - c).normalized()
om.turn(c + d * 0.005, d, [(0.11, 0), (0.11, 0.03), (0.095, 0.03), (0.095, 0.012), (0, 0.012)], ['sovmetal', 'sovmetal', 'sovmetal', 'black'], 16)
for i in range(5):
    u = d.orthogonal().normalized()
    om.bar(c + d * 0.02 + u * (-0.08 + i * 0.04) - d.cross(u) * 0.085, c + d * 0.02 + u * (-0.08 + i * 0.04) + d.cross(u) * 0.085, 0.004, 'sovmetal', 4)
prev = None
for i in range(15):
    a = rad(-40 + i * 20); q = sp(rad(78), a); q = q + (OC - q).normalized() * 0.07
    if prev is not None: om.bar(prev, q, 0.012, 'sovmetal', 6)
    if i % 3 == 0: om.bar(q, sp(rad(78), a), 0.009, 'steel', 5)
    prev = q
for a in (20, 160, 200, 340):
    A = sp(th0 + 0.12, rad(a)); B = sp(th0 + 0.42, rad(a)); dA = (OC - A).normalized() * 0.07
    om.tube([A, A + dA, B + dA, B], 0.012, 'sovmetal', 6)
# their TV camera on a bracket looking back at the hatch, cables to the tunnel, the plate with the ship's name, the flag
tc = sp(rad(96), rad(118)); td = (OC - tc).normalized(); tb = tc + td * 0.26
om.bar(tc, tb, 0.012, 'steel', 6)
cdir = (Vector((0, AY, Z0)) - tb).normalized(); cu = cdir.orthogonal().normalized(); cv = cdir.cross(cu)
cmx = Matrix((cu, cv, cdir)).transposed().to_4x4(); cmx.translation = tb
om.box(None, (0.1, 0.1, 0.22), 'sovgrey', m=cmx, bevel=0.01)
om.turn(tb + cdir * 0.11, cdir, [(0, 0), (0.035, 0), (0.035, 0.08), (0.026, 0.08), (0.026, 0.02), (0, 0.02)], ['dark', 'dark', 'dark', 'black', 'glassk'], 12)
P1 = [sp(rad(96), rad(118)), sp(rad(70), rad(112)), sp(rad(45), rad(104)), sp(th0 + 0.03, rad(100))]
om.tube([q + (OC - q).normalized() * 0.03 for q in P1], 0.009, 'cable', 6)
P2 = [sp(rad(130), rad(96)), sp(rad(100), rad(92)), sp(rad(60), rad(88)), sp(th0 + 0.03, rad(84))]
om.tube([q + (OC - q).normalized() * 0.03 for q in P2], 0.012, 'cable2', 6)
# on the far wall where you see them through the hatch: the red flag and the plate "СОЮЗ-19"
fc = sp(math.pi - rad(31), rad(52)); fd = (OC - fc).normalized(); fu = Vector((0, 1, 0)); fr = fu.cross(fd).normalized(); fu = fd.cross(fr)
fmx = Matrix((fr, fu, fd)).transposed().to_4x4(); fmx.translation = fc + fd * 0.02
om.box(None, (0.3, 0.18, 0.006), 'sovr', m=fmx); om.box(None, (0.045, 0.045, 0.004), 'sovy', m=fmx @ T(-0.1, 0.045, 0.004))
gc = sp(math.pi - rad(33), rad(-20)); gd = (OC - gc).normalized(); gu = Vector((0, 1, 0)); gr = gu.cross(gd).normalized(); gu = gd.cross(gr)
gmx = Matrix((gr, gu, gd)).transposed().to_4x4(); gmx.translation = gc + gd * 0.02
om.box(None, (0.34, 0.1, 0.008), 'white', m=gmx)
om.text('СОЮЗ-19', gmx @ T(0, -0.022, 0.006), 0.06, 'sovr', 0.002)
# a clock and a small fan on the wall over the sideboard
kc = sp(rad(100), rad(8)); kd = (OC - kc).normalized()
om.turn(kc + kd * 0.01, kd, [(0.07, 0), (0.07, 0.03), (0.06, 0.035), (0.06, 0.02), (0, 0.02)], ['dark', 'dark', 'dark', 'dial'], 14)

# =============================== the hatch (its own piece; origin = the hinge at the top) ===============================
door = Set('door')
DC = Vector((0, -(HR + 0.04), 0))                      # the lid's centre below the hinge
door.turn(DC + Vector((0, 0, -0.03)), (0, 0, 1), [(0, -0.01), (0.2, 0.0), (HR - 0.01, 0.02), (HR + 0.03, 0.02), (HR + 0.03, 0.055), (HR - 0.02, 0.055), (0.22, 0.075), (0, 0.085)],
          ['grey', 'grey', 'steel', 'steel', 'steel', 'white', 'white'], 36)
for i in range(6):                                     # stiffening ribs on the face you see
    a = rad(i * 60 + 30)
    door.bar(DC + Vector((math.cos(a) * 0.1, math.sin(a) * 0.1, 0.055)), DC + Vector((math.cos(a) * (HR - 0.04), math.sin(a) * (HR - 0.04), 0.035)), 0.014, 'steel', 6)
door.turn(DC + Vector((0, 0, 0.05)), (0, 0, 1), [(0.05, 0), (0.05, 0.05), (0.03, 0.06), (0, 0.06)], ['dark', 'dark', 'dark'], 12)
door.turn(DC + Vector((0, 0, 0.115)), (0, 0, 1), [(0.13, -0.009), (0.148, -0.009), (0.148, 0.009), (0.13, 0.009), (0.13, -0.009)], 'yellow', 20)
for i in range(3):
    a = rad(i * 120 + 90)
    door.bar(DC + Vector((0, 0, 0.11)), DC + Vector((math.cos(a) * 0.138, math.sin(a) * 0.138, 0.115)), 0.008, 'yellow', 6)
for i in range(8):                                     # the latch dogs round the rim
    a = rad(i * 45 + 22.5)
    door.box(None, (0.07, 0.035, 0.03), 'steel', m=T(*(DC + Vector((math.cos(a) * (HR - 0.01), math.sin(a) * (HR - 0.01), 0.065)))) @ RZ(a), bevel=0.006)
for sx in (-1, 1):                                     # the hinge arms
    door.box((sx * 0.1, -0.03, 0.03), (0.04, 0.12, 0.03), 'steel', bevel=0.006)
    door.turn(Vector((sx * 0.1 - 0.03, 0, 0.03)), (1, 0, 0), [(0, 0), (0.022, 0), (0.022, 0.06), (0, 0.06)], 'dark', 10)
door.box((0, DC.y - 0.2, 0.078), (0.16, 0.05, 0.004), 'yellow')
door.text('3', T(0, DC.y - 0.215, 0.081), 0.04, 'black', 0.001)

SHOTS = ('closed:0,1.6,0.6:0,1.6,-2;left:0,1.6,0.6:-2,1.7,-0.3;right:0,1.6,0.6:2,1.7,-0.3;up:0,1.6,0.6:0,3,-0.2;down:0,1.6,0.6:0,0,-0.2;back:0,1.6,0.6:0,1.6,3;'
         'tunnel:0,1.6,-0.9:0,1.6,-4;om_in:0.2,1.75,-2.2:-0.3,1.6,-4;om_back:0,1.6,-3.6:0,1.6,0')
if LK.PREVIEW and 'open' in sys.argv: pieces = [dm, om]
else: pieces = [dm, om, door]
if LK.PREVIEW:
    # (the lid stands in the opening for the pictures taken from inside the module)
    door.m = T(0, AY + HR + 0.04, Z0 + 0.05)
    door2 = None
LK.finish(pieces, OUT, LIGHTS, sizes={'dm': 2048, 'om': 2048, 'door': 512}, world=((0.02, 0.02, 0.03), 0.0), shots=SHOTS, prefix='astp', plain=() if LK.PREVIEW else ('door',), gain=1.0)
