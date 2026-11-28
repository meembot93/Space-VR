# Era 3 spacecraft at close-up quality: the same sizes, origins and axes as early_craft.py / apollo_csm.py / lm.py
# (so the game's staging does not change), rebuilt with real hardware (bolted rings, straps, pipes, handrails,
# antennas, thrusters) and painted by detail.py (panel lines, quilted blankets, foil, solar cells, normal maps).
#   python3 -I tools/blender/craft_detail.py [name ...]      -> models/era3/craft/<name>.glb
# Each stands on its own origin (bottom centre), +z = nose, real sizes in metres. One mesh, one material.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
from kit import Kit, reset
from detail import export_detail

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'models', 'era3', 'craft')
WANT = [a for a in sys.argv[1:] if not a.startswith('-') and not a.endswith('.py')]

PAL = {
    'white':   ((0.86, 0.86, 0.84), 0.55, 0.05),
    'white2':  ((0.74, 0.75, 0.74), 0.55, 0.1),
    'quilt':   ((0.80, 0.80, 0.77), 0.5, 0.35),    # silvered insulation quilt (Vostok ball)
    'black':   ((0.05, 0.05, 0.055), 0.6, 0.1),
    'dark':    ((0.15, 0.15, 0.16), 0.55, 0.5),
    'grey':    ((0.48, 0.49, 0.50), 0.5, 0.5),
    'silver':  ((0.80, 0.81, 0.83), 0.28, 1.0),
    'skin':    ((0.70, 0.72, 0.74), 0.38, 0.9),    # bare aluminium skin panels
    'steel':   ((0.60, 0.60, 0.58), 0.35, 1.0),
    'gold':    ((0.90, 0.62, 0.20), 0.3, 1.0),
    'copper':  ((0.62, 0.36, 0.20), 0.4, 1.0),
    'heat':    ((0.30, 0.22, 0.15), 0.8, 0.0),
    'glass':   ((0.02, 0.03, 0.05), 0.06, 0.0),
    'red':     ((0.70, 0.08, 0.08), 0.6, 0.0),
    'blue':    ((0.06, 0.12, 0.40), 0.6, 0.0),
    'green':   ((0.33, 0.40, 0.29), 0.8, 0.0),     # Soviet green thermal blanket
    'green2':  ((0.25, 0.31, 0.22), 0.85, 0.0),
    'panel':   ((0.10, 0.13, 0.30), 0.25, 0.5),    # solar cells
    'cloth':   ((0.74, 0.73, 0.68), 0.95, 0.0),    # airlock fabric
    'boom':    ((0.66, 0.66, 0.60), 0.9, 0.0),     # the airlock's air-filled ribs
    'orange':  ((0.80, 0.38, 0.10), 0.6, 0.0),
    'label':   ((0.86, 0.84, 0.74), 0.6, 0.0),     # stencil plates
    'yellow':  ((0.85, 0.68, 0.12), 0.6, 0.0),
    'rubber':  ((0.06, 0.06, 0.06), 0.9, 0.0),
    'shingle': ((0.10, 0.10, 0.11), 0.45, 0.6),    # Gemini's corrugated shingles
    'shingle2': ((0.16, 0.16, 0.17), 0.5, 0.6),
}
SURF = {
    'white': ('hull', {'rows': 0.6, 'cols': 10}), 'white2': ('hull', {'rows': 0.45, 'cols': 14}), 'skin': ('hull', {'rows': 0.42, 'cols': 16, 'tint': 0.16}),
    'quilt': ('blanket', {'cell': 0.3}), 'green': ('blanket', {'cell': 0.3}), 'green2': ('blanket', {'cell': 0.22}),
    'cloth': ('blanket', {'cell': 0.18, 'puff': 0.25}), 'boom': 'plain', 'gold': 'foil', 'panel': 'solar', 'heat': 'heat',
    'black': 'plain', 'red': 'plain', 'blue': 'plain', 'label': 'plain', 'yellow': 'plain', 'rubber': 'plain', 'glass': 'plain', 'orange': 'plain',
    'dark': ('plate', {'cell': 0.3}), 'grey': 'metal',
    'shingle': ('hull', {'rows': 0.3, 'cols': 72, 'rivet': 0, 'line': 0.008, 'tint': 0.3}), 'shingle2': ('plate', {'cell': 0.2}),
}


def new():
    reset()
    return Kit(PAL)


def aim(n):
    return Vector((0, 0, 1)).rotation_difference(Vector(n).normalized()).to_matrix().to_4x4()


def rod(k, a, b, r, color, segs=6, cap=False):
    a, b = Vector(a), Vector(b); d = b - a
    k.tube(Matrix.Translation(a) @ aim(d), r, d.length, color, segs=segs, cap=cap)


def sphere(k, c, r, color, segs=24, rings=12, colors=None, m=None):
    prof = [(r * math.sin(math.pi * i / rings), -r * math.cos(math.pi * i / rings)) for i in range(rings + 1)]
    k.lathe(prof, segs, color, m=(m if m is not None else Matrix.Translation(c)), colors=colors)


def ring(k, m, r, w, h, color, segs=32):
    """A flat band (flange) of outer radius r, width w, height h, on matrix m."""
    k.lathe([(r - w, 0), (r, 0), (r, h), (r - w, h)], segs, color, m=m)


def bolts(k, m, r, n, color='steel', size=0.018, h=0.012):
    for i in range(n):
        a = i * 2 * math.pi / n
        k.tube(m @ Matrix.Translation((r * math.cos(a), r * math.sin(a), 0)), size, h, color, segs=6)


def porthole(k, c, n, r, frame='steel'):
    """A round window at c facing n: a bolted bezel, a recessed rim and the glass."""
    n = Vector(n).normalized(); m = Matrix.Translation(Vector(c) - n * 0.02) @ aim(n)
    k.lathe([(r + 0.075, 0.0), (r + 0.075, 0.035), (r + 0.02, 0.05), (r, 0.03)], 20, frame, m=m)
    k.lathe([(0, 0.026), (r, 0.026)], 20, 'glass', m=m)
    bolts(k, m @ Matrix.Translation((0, 0, 0.035)), r + 0.05, 10, 'dark', 0.011, 0.008)


def strap(k, z, r, color='steel', w=0.035, t=0.012, segs=40, m=Matrix()):
    k.lathe([(r, z - w / 2), (r + t, z - w / 2), (r + t, z + w / 2), (r, z + w / 2)], segs, color, m=m)


def whip(k, a, b, r=0.008, base=0.03, color='steel'):
    a, b = Vector(a), Vector(b); d = (b - a).normalized()
    k.tube(Matrix.Translation(a - d * 0.02) @ aim(d), base, 0.07, 'dark', segs=8)
    rod(k, a, b, r, color, 4)
    k.tube(Matrix.Translation(b) @ aim(d), r * 1.8, 0.02, color, segs=5)


def plate(k, c, n, w, h, text=None, color='label', tcolor='black', up=(0, 0, 1)):
    """A small stencil plate lying on a surface at c facing n, with raised lettering."""
    n = Vector(n).normalized(); upv = Vector(up); x = upv.cross(n).normalized(); y = n.cross(x)
    m = Matrix(((x.x, n.x, y.x, c[0]), (x.y, n.y, y.y, c[1]), (x.z, n.z, y.z, c[2]), (0, 0, 0, 1)))
    k.box((0, 0, 0), (w, 0.006, h), color, m=m @ Matrix.Translation((0, 0.003, 0)))
    if text:
        k.text(text, m @ Matrix.Translation((0, 0.0065, -h * 0.3)) @ Matrix.Rotation(math.pi, 4, 'Z'), h * 0.62, tcolor, depth=0.002)


def save(k, name, **kw):
    if WANT and name not in WANT: return
    tris = export_detail(k, os.path.join(OUT, name + '.glb'), SURF, **kw)
    print(f'MODEL {name}: {tris} triangles')


# ================= Vostok / Voskhod 2 =================
def vostok_body(k):
    # --- service module: two cones back to back; skin panels, a belt of gas bottles, louvres, harness ---
    k.lathe([(0, 0), (0.45, 0.0), (0.47, 0.03), (1.20, 1.03), (1.22, 1.08), (1.22, 1.17), (1.15, 1.22), (0.67, 1.93), (0.65, 1.95), (0, 1.95)], 48,
            colors=lambda i, b: 'skin' if b in (2, 6) else 'steel')
    for z, r in ((0.03, 0.475), (1.03, 1.205), (1.22, 1.155), (1.93, 0.675)): strap(k, z, r, 'steel', 0.04, 0.014, 48)
    for z in (0.36, 0.7): strap(k, z, 0.45 + (z - 0.0) * 0.735, 'grey', 0.02, 0.008, 48)
    for i in range(16):                                                           # nitrogen and oxygen bottles
        a = i * 2 * math.pi / 16; c = Vector((1.13 * math.cos(a), 1.13 * math.sin(a), 1.12))
        sphere(k, c, 0.185, 'grey' if i % 4 else 'orange', segs=14, rings=8)
        k.tube(Matrix.Translation(c + Vector((0, 0, 0.17))), 0.03, 0.06, 'steel', segs=6)
        rod(k, c + Vector((0, 0, 0.21)), Vector((1.0 * math.cos(a), 1.0 * math.sin(a), 1.4)), 0.012, 'copper', 4)
    k.lathe([(1.0, 1.39), (1.015, 1.39), (1.015, 1.41), (1.0, 1.41)], 48, 'copper')      # the manifold pipe they feed
    strap(k, 1.12, 1.31, 'steel', 0.03, 0.01, 48)                                  # the band holding the bottles
    for i in range(8):                                                             # radiator louvres: frames of slats
        a = (i + 0.5) * 2 * math.pi / 8
        m = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0.905, 0, 1.575)) @ Matrix.Rotation(-0.6, 4, 'Y')
        k.box((0, 0, 0), (0.03, 0.4, 0.52), 'dark', m=m)
        for j in range(7):
            k.box((0, 0, 0), (1, 1, 1), 'silver', m=m @ Matrix.Translation((0.022, 0, -0.21 + j * 0.07)) @ Matrix.Rotation(0.5, 4, 'Y') @ Matrix.Diagonal((0.012, 0.36, 0.055, 1)))
        for s in (-1, 1): k.box((0, 0, 0), (1, 1, 1), 'steel', m=m @ Matrix.Translation((0.02, s * 0.2, 0)) @ Matrix.Diagonal((0.035, 0.025, 0.54, 1)))
    for i in range(4):                                                             # cable ducts down the lower cone
        a = i * math.pi / 2 + 0.2
        rod(k, (0.5 * math.cos(a), 0.5 * math.sin(a), 0.08), (1.17 * math.cos(a), 1.17 * math.sin(a), 1.0), 0.028, 'dark', 6)
    # retro engine: the bell and four small steering nozzles
    k.lathe([(0.1, 0.0), (0.13, -0.08), (0.2, -0.26), (0.19, -0.26), (0.11, -0.06)], 20, 'dark')
    k.lathe([(0, -0.02), (0.11, -0.05)], 16, 'black')
    ring(k, Matrix.Translation((0, 0, -0.005)), 0.3, 0.2, 0.02, 'steel', 24); bolts(k, Matrix.Translation((0, 0, -0.012)), 0.26, 12)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        k.lathe([(0.02, 0.0), (0.045, -0.1)], 10, 'dark', m=Matrix.Translation((0.36 * math.cos(a), 0.36 * math.sin(a), 0.0)))
    # --- the ball cabin, 2.3 m, under its quilted insulation ---
    c = Vector((0, 0, 1.95 + 1.15))
    sphere(k, c, 1.15, 'quilt', segs=48, rings=24)
    k.lathe([(0.78, 0.0), (0.78, 0.05), (0.62, 0.16), (0.6, 0.16)], 32, 'steel', m=Matrix.Translation((0, 0, 1.95)))     # the seat ring
    bolts(k, Matrix.Translation((0, 0, 2.0)), 0.8, 16, 'dark', 0.016, 0.02)
    for d in ((0.8, -0.8, 0.3), (-0.9, -0.5, -0.4), (0.2, 0.9, 0.6)):
        n = Vector(d).normalized(); porthole(k, c + n * 1.15, n, 0.17)
    n = Vector((0, -1, 0.35)).normalized(); hatch_c = c + n * 1.12; rot = aim(n)
    k.lathe([(0.56, 0.0), (0.56, 0.06), (0.5, 0.075), (0.46, 0.075), (0.44, 0.09), (0, 0.105)], 28, 'white2', m=Matrix.Translation(hatch_c) @ rot,
            colors=lambda i, b: 'steel' if b < 3 else 'white2')
    bolts(k, Matrix.Translation(hatch_c + n * 0.06) @ rot, 0.53, 18, 'dark', 0.014, 0.012)
    for d2 in ((0.95, 0.25, -0.2), (-0.6, 0.75, -0.25)):                           # the two other hatches (parachute, equipment)
        n2 = Vector(d2).normalized(); m2 = Matrix.Translation(c + n2 * 1.13) @ aim(n2)
        k.lathe([(0.46, 0.0), (0.46, 0.04), (0.4, 0.055), (0, 0.075)], 24, 'white2', m=m2, colors=lambda i, b: 'steel' if b < 2 else 'white2')
        bolts(k, m2 @ Matrix.Translation((0, 0, 0.04)), 0.43, 14, 'dark', 0.013, 0.012)
    k.tube(Matrix.Translation(c + Vector((0, 0, 1.12))), 0.13, 0.12, 'steel', segs=14)                                     # top connector
    ring(k, Matrix.Translation(c + Vector((0, 0, 1.2))), 0.17, 0.05, 0.03, 'dark', 14)
    # the umbilical plug plate and the cable mast that joined ball and service module
    um = Vector((-0.75, -0.75, 0)).normalized()
    k.box(c + um * 1.14 + Vector((0, 0, -0.55)), (0.3, 0.1, 0.42), 'dark', rot=(0, 0, math.atan2(um.y, um.x) + math.pi / 2), bevel=0.01)
    rod(k, c + um * 1.19 + Vector((0, 0, -0.6)), Vector((um.x * 0.9, um.y * 0.9, 1.6)), 0.05, 'dark', 8)
    for i in range(4):                                                             # the four straps that held the ball down
        a = i * math.pi / 2 + math.pi / 4
        p0 = Vector((0.95 * math.cos(a), 0.95 * math.sin(a), 1.4)); p1 = c + Vector((0.97 * math.cos(a), 0.97 * math.sin(a), -0.62))
        rod(k, p0, p1, 0.022, 'steel', 6); k.box(p1, (0.1, 0.14, 0.06), 'dark', rot=(0, 0, a)); k.box(p0, (0.09, 0.12, 0.08), 'dark', rot=(0, 0, a))
    # antennas: two long whips off the top, two command aerials on the service module, a ring of small ones
    for a, l in ((0.0, 1.5), (math.pi, 1.5)):
        whip(k, c + Vector((0.42 * math.cos(a), 0.42 * math.sin(a), 1.07)), c + Vector((0.95 * math.cos(a), 0.95 * math.sin(a), 1.07 + l)))
    for a in (math.pi / 2, -math.pi / 2):
        whip(k, Vector((0.52 * math.cos(a), 0.52 * math.sin(a), 1.9)), Vector((1.45 * math.cos(a), 1.45 * math.sin(a), 0.55)))
    for a in (0.9, 2.6, 4.1, 5.5):
        whip(k, Vector((1.2 * math.cos(a), 1.2 * math.sin(a), 1.2)), Vector((1.75 * math.cos(a), 1.75 * math.sin(a), 0.95)), 0.006, 0.022)
    k.text('CCCP', Matrix.Translation(c) @ Matrix.Rotation(-0.5, 4, 'Z'), 0.28, 'red', depth=0.012, wrap_r=1.162)
    return c


def vostok():
    k = new(); vostok_body(k); save(k, 'vostok')


def voskhod2():
    k = new(); c = vostok_body(k)
    # the backup solid retro rocket on top: a strapped drum with a domed end and its nozzle
    b = c + Vector((0, 0, 1.15))
    k.lathe([(0.3, 0.0), (0.33, 0.04), (0.33, 0.5), (0.27, 0.6), (0.12, 0.64), (0.1, 0.72), (0.17, 0.82), (0.16, 0.82), (0.08, 0.7), (0, 0.69)], 24, 'white2', m=Matrix.Translation(b),
            colors=lambda i, bb: 'white2' if bb in (1, 2) else 'dark' if bb > 4 else 'steel')
    for z in (0.1, 0.27, 0.44): strap(k, z, 0.33, 'steel', 0.03, 0.01, 24, Matrix.Translation(b))
    for i in range(4):
        a = i * math.pi / 2 + 0.4
        rod(k, b + Vector((0.33 * math.cos(a), 0.33 * math.sin(a), 0.3)), c + Vector((0.62 * math.cos(a), 0.62 * math.sin(a), 0.97)), 0.02, 'steel', 6)
    # the Volga airlock: a fabric tube stiffened by forty air-filled ribs, a metal ring at each end
    n = Vector((0, -1, 0.35)).normalized(); rot = aim(n); base = c + n * 1.05; M0 = Matrix.Translation(base) @ rot
    k.lathe([(0.66, 0.0), (0.66, 0.2), (0.6, 0.24), (0.58, 0.24), (0.58, 2.36), (0.6, 2.36), (0.64, 2.4), (0.64, 2.5), (0.58, 2.56), (0.5, 2.56)], 40, 'cloth', m=M0,
            colors=lambda i, bb: 'steel' if bb < 2 or bb > 4 else 'cloth')
    bolts(k, M0 @ Matrix.Translation((0, 0, 0.2)), 0.63, 24, 'dark', 0.014, 0.014); bolts(k, M0 @ Matrix.Translation((0, 0, 2.56)), 0.6, 24, 'dark', 0.014, 0.012)
    for i in range(40):
        a = i * 2 * math.pi / 40
        k.tube(M0 @ Matrix.Translation((0.6 * math.cos(a), 0.6 * math.sin(a), 0.24)), 0.046, 2.12, 'boom', segs=6, cap=False)
    for z in (0.62, 1.0, 1.38, 1.76, 2.14): strap(k, z, 0.645, 'white2', 0.05, 0.008, 40, M0)                  # the hoops round it
    # outer hatch rim (the lid itself is the game's, so it can swing), inner dark throat
    k.lathe([(0.5, 2.56), (0.5, 2.3), (0, 2.3)], 28, 'black', m=M0)
    # air bottles in a row along the tube, with their pipes, and the cine camera on its bracket at the rim
    for i in range(3):
        a = i * 2 * math.pi / 3 + 0.5; off = (rot @ Vector((math.cos(a), math.sin(a), 0)).to_4d()).to_3d()
        p0 = base + off * 0.74 + n * 0.3; p1 = base + off * 0.74 + n * 1.9
        rod(k, p0, p1, 0.07, 'grey', 10, cap=True); sphere(k, p0, 0.07, 'grey', 10, 6); sphere(k, p1, 0.07, 'grey', 10, 6)
        for t in (0.25, 0.75): k.tube(Matrix.Translation(p0 + (p1 - p0) * t - n * 0.02) @ rot, 0.078, 0.04, 'steel', segs=10, cap=False)
        rod(k, p1, base + off * 0.66 + n * 2.38, 0.012, 'copper', 4)
    up = (rot @ Vector((0, 1, 0)).to_4d()).to_3d(); side = (rot @ Vector((1, 0, 0)).to_4d()).to_3d()
    cam = base + n * 2.62 + up * 0.78
    rod(k, base + n * 2.45 + up * 0.62, cam, 0.018, 'steel', 6); k.box(cam, (0.16, 0.13, 0.22), 'dark', m=Matrix.Translation(cam) @ rot)
    k.tube(Matrix.Translation(cam + n * 0.1) @ rot, 0.045, 0.09, 'black', segs=10); k.tube(Matrix.Translation(cam + n * 0.19) @ rot, 0.04, 0.005, 'glass', segs=10)
    # a handrail by the rim, a floodlamp, stencil plates
    h0 = base + n * 2.3 - up * 0.66 + side * 0.25; h1 = base + n * 2.3 - up * 0.66 - side * 0.25
    for p in (h0, h1): rod(k, p + up * 0.03, p - up * 0.1, 0.012, 'steel', 5)
    rod(k, h0 - up * 0.1, h1 - up * 0.1, 0.014, 'yellow', 6)
    lamp = base + n * 2.5 + side * 0.72
    k.tube(Matrix.Translation(lamp) @ rot, 0.06, 0.08, 'dark', segs=10); k.tube(Matrix.Translation(lamp + n * 0.08) @ rot, 0.05, 0.004, 'label', segs=10)
    plate(k, base + n * 0.1 + up * 0.668, up, 0.3, 0.07, 'ВОЛГА', up=n)
    save(k, 'voskhod2')


# ================= Soyuz 19 (Apollo-Soyuz, 1975) =================
def soyuz19():
    k = new(); RS = 1.36
    # service module: flared skirt, the white radiator band, green blankets, engine, thruster clusters
    k.lathe([(0, 0.0), (0.72, 0.0), (1.08, 0.06), (RS, 0.42), (RS, 0.95), (RS + 0.012, 0.95), (RS + 0.012, 1.75), (RS, 1.75), (RS, 2.24), (1.12, 2.4), (0, 2.4)], 48,
            colors=lambda i, b: 'steel' if b in (0, 1, 9) else 'white2' if b == 5 else 'green' if b in (2, 3) else 'green2')
    for z in (0.42, 0.95, 1.75, 2.24): strap(k, z, RS + 0.012, 'steel', 0.035, 0.012, 48)
    k.lathe([(0.24, 0.0), (0.27, -0.1), (0.42, -0.34), (0.41, -0.34), (0.24, -0.08)], 24, 'dark'); k.lathe([(0, -0.03), (0.25, -0.06)], 16, 'black')
    for s in (-1, 1): k.lathe([(0.09, 0.0), (0.16, -0.2), (0.15, -0.2), (0.08, 0.0)], 14, 'dark', m=Matrix.Translation((0, s * 0.5, 0)))      # backup engine nozzles
    ring(k, Matrix.Translation((0, 0, -0.005)), 0.72, 0.12, 0.02, 'steel', 32); bolts(k, Matrix.Translation((0, 0, -0.012)), 0.66, 20)
    for i in range(4):                                                             # attitude thruster quads on the skirt
        a = i * math.pi / 2 + math.pi / 4; c = Vector((1.3 * math.cos(a), 1.3 * math.sin(a), 0.3))
        k.box(c, (0.16, 0.2, 0.14), 'dark', rot=(0, 0, a), bevel=0.01)
        for d in ((0, 0, -1), (-math.sin(a), math.cos(a), 0), (math.sin(a), -math.cos(a), 0), (math.cos(a), math.sin(a), 0)):
            k.tube(Matrix.Translation(c + Vector(d) * 0.07) @ aim(d), 0.022, 0.07, 'steel', segs=8, cap=False, r2=0.04)
    for i in range(8):                                                             # stiffeners and cable runs up the module
        a = i * math.pi / 4 + 0.39
        k.box((1.385 * math.cos(a), 1.385 * math.sin(a), 1.35), (0.035, 0.06, 0.8), 'white', rot=(0, 0, a))
    for a in (0.9, 4.0): rod(k, (RS * math.cos(a), RS * math.sin(a), 0.5), (1.12 * math.cos(a), 1.12 * math.sin(a), 2.42), 0.03, 'dark', 6)
    # the two solar wings: four hinged panels each, cells on the front, a frame and ribs behind
    for s in (-1, 1):
        rod(k, (s * RS, 0, 1.6), (s * (RS + 0.3), 0, 1.6), 0.035, 'steel', 8)
        for sy in (-1, 1): rod(k, (s * RS, sy * 0.25, 1.2 + 0.1 * sy), (s * (RS + 0.32), sy * 0.02, 1.6), 0.014, 'steel', 5)
        for pnl in range(4):
            x0 = s * (RS + 0.32 + pnl * 0.84 + 0.41)
            k.box((x0, 0, 1.6), (0.8, 0.016, 1.3), 'panel'); k.box((x0, 0.011, 1.6), (0.8, 0.006, 1.3), 'gold')
            for dz in (-0.65, 0.65): k.box((x0, 0, 1.6 + dz), (0.82, 0.03, 0.025), 'steel')
            for dx in (-0.4, 0.4): k.box((x0 + dx, 0, 1.6), (0.025, 0.03, 1.32), 'steel')
            k.box((x0, 0.02, 1.6), (0.02, 0.012, 1.28), 'steel'); k.box((x0, 0.02, 1.6), (0.78, 0.012, 0.02), 'steel')
        whip(k, (s * (RS + 3.68), 0, 1.6), (s * (RS + 4.5), 0.0, 1.9), 0.006, 0.02)
    # descent module: the headlight-shaped cabin under its blanket; periscope, portholes, hatch seam
    z1 = 2.4
    k.lathe([(1.1, z1), (1.11, z1 + 0.1), (1.06, z1 + 0.6), (0.86, z1 + 1.45), (0.42, z1 + 2.08), (0.38, z1 + 2.15)], 48, colors=lambda i, b: 'green2' if b else 'heat')
    strap(k, z1 + 0.1, 1.112, 'steel', 0.03, 0.01, 48)
    porthole(k, Vector((0, -1.0, z1 + 0.9)), (0, -1, 0.26), 0.11); porthole(k, Vector((0.99, 0.12, z1 + 0.9)), (1, 0.1, 0.26), 0.1)
    rod(k, (0.35, -0.98, z1 + 0.55), (0.42, -1.5, z1 + 0.3), 0.04, 'dark', 8, cap=True); k.box((0.42, -1.52, z1 + 0.27), (0.12, 0.1, 0.14), 'dark', bevel=0.01)   # periscope
    for a in (2.3, 5.2): rod(k, (1.0 * math.cos(a), 1.0 * math.sin(a), z1 + 0.75), (0.5 * math.cos(a), 0.5 * math.sin(a), z1 + 1.98), 0.02, 'dark', 5)
    # orbital module: the ball, its side hatch, handrails, rendezvous antennas and lights
    z2 = z1 + 1.95; C = Vector((0, 0, z2 + 1.13))
    sphere(k, C, 1.13, 'green', segs=48, rings=24)
    k.lathe([(0.4, z2 - 0.02), (0.44, z2 + 0.06), (0.62, z2 + 0.2)], 28, 'steel')
    for d in ((0.75, -0.75, 0.15), (-0.8, 0.5, 0.3)):
        n = Vector(d).normalized(); porthole(k, C + n * 1.13, n, 0.1)
    nh = Vector((-0.6, -0.8, 0.05)).normalized(); mh = Matrix.Translation(C + nh * 1.11) @ aim(nh)
    k.lathe([(0.4, 0.0), (0.4, 0.04), (0.35, 0.055), (0, 0.075)], 24, 'green2', m=mh, colors=lambda i, b: 'steel' if b < 2 else 'green2'); bolts(k, mh @ Matrix.Translation((0, 0, 0.04)), 0.375, 12, 'dark', 0.012, 0.012)
    for a0 in (0.5, 2.1, 3.7, 5.3):                                                # handrails round the ball
        pts = [C + Vector((1.19 * math.cos(a0 + t) * math.cos(e), 1.19 * math.sin(a0 + t) * math.cos(e), 1.19 * math.sin(e))) for t, e in ((0, 0.45), (0.25, 0.45), (0.5, 0.45))]
        for i in range(2): rod(k, pts[i], pts[i + 1], 0.012, 'yellow', 5)
        for p_ in (pts[0], pts[2]): rod(k, p_, C + (p_ - C) * 0.95, 0.01, 'steel', 4)
    for a, l in ((0.4, 0.9), (2.5, 0.9), (4.4, 0.7)): whip(k, C + Vector((0.95 * math.cos(a), 0.95 * math.sin(a), 0.6)), C + Vector(((0.95 + l) * math.cos(a), (0.95 + l) * math.sin(a), 0.6 + l * 0.7)), 0.007, 0.024)
    for a in (1.2, 3.4):                                                           # the two dish/cone rendezvous aerials on stalks
        b0 = C + Vector((1.0 * math.cos(a), 1.0 * math.sin(a), 0.52)); b1 = C + Vector((1.5 * math.cos(a), 1.5 * math.sin(a), 0.95))
        rod(k, b0, b1, 0.016, 'steel', 5); k.lathe([(0.0, 0.0), (0.03, 0.0), (0.11, 0.12), (0.1, 0.12)], 12, 'white2', m=Matrix.Translation(b1) @ aim(b1 - b0))
    k.tube(Matrix.Translation(C + Vector((0.3, -1.05, 0.4))) @ aim((0.25, -1, 0.35)), 0.05, 0.07, 'dark', segs=10); k.tube(Matrix.Translation(C + Vector((0.32, -1.12, 0.43))) @ aim((0.25, -1, 0.35)), 0.04, 0.004, 'label', segs=10)
    # the APAS-75 docking unit: collar, guide ring on its six struts, three petals, latches
    zd = z2 + 2.18
    k.lathe([(0.62, zd - 0.14), (0.66, zd), (0.66, zd + 0.22), (0.6, zd + 0.25), (0.5, zd + 0.25), (0.5, zd + 0.05), (0, zd + 0.05)], 32, 'steel', colors=lambda i, b: 'steel' if b < 4 else 'dark')
    bolts(k, Matrix.Translation((0, 0, zd + 0.25)), 0.63, 24, 'dark', 0.014, 0.012)
    k.lathe([(0.46, zd + 0.5), (0.56, zd + 0.5), (0.56, zd + 0.56), (0.46, zd + 0.56)], 32, 'gold')
    for i in range(6):
        a = i * math.pi / 3; b = a + (0.3 if i % 2 else -0.3)
        rod(k, (0.56 * math.cos(a), 0.56 * math.sin(a), zd + 0.25), (0.51 * math.cos(b), 0.51 * math.sin(b), zd + 0.5), 0.016, 'steel', 5)
    for i in range(3):
        a = i * 2 * math.pi / 3
        k.prism([(-0.2, 0.0), (0.2, 0.0), (0.09, 0.3), (-0.09, 0.3)], 0.03, 'gold', m=Matrix.Translation((0, 0, zd + 0.56)) @ Matrix.Rotation(a + math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -0.5, 0)) @ Matrix.Rotation(0.5, 4, 'X'))
        k.box((0.6 * math.cos(a + 1.05), 0.6 * math.sin(a + 1.05), zd + 0.32), (0.08, 0.1, 0.1), 'dark', rot=(0, 0, a + 1.05))
    k.text('CCCP', Matrix.Translation((0, 0, z1 + 0.3)) @ Matrix.Rotation(0.6, 4, 'Z'), 0.25, 'red', depth=0.012, wrap_r=1.1)
    k.text('COЮЗ', Matrix.Translation((0, 0, 1.25)) @ Matrix.Rotation(2.2, 4, 'Z'), 0.22, 'red', depth=0.012, wrap_r=RS + 0.02)
    save(k, 'soyuz19')


# ================= Gemini =================
def gemini():
    k = new(); AD = 2.3
    # the white adapter: ribbed skin, thrusters round the rim, gold blanket across the open back
    k.lathe([(1.52, 0), (1.525, 0.1), (1.15, AD)], 48, 'white')
    k.lathe([(1.5, 0.08), (1.2, 0.2), (0, 0.24)], 48, 'gold')
    for z in (0.1, 0.9, 1.6, AD - 0.04):
        r = 1.525 - (1.525 - 1.15) * (z - 0.1) / (AD - 0.1); strap(k, z, r, 'white2', 0.05, 0.014, 48)
    for i in range(24):
        a = i * math.pi / 12; r0, r1 = 1.535, 1.16
        rod(k, (r0 * math.cos(a), r0 * math.sin(a), 0.12), (r1 * math.cos(a), r1 * math.sin(a), AD - 0.02), 0.012, 'white2', 4)
    for i in range(8):                                                             # OAMS thrusters
        a = i * math.pi / 4 + math.pi / 8; c = Vector((1.5 * math.cos(a), 1.5 * math.sin(a), 0.36))
        d = Vector((math.cos(a), math.sin(a), 0)) if i % 2 else Vector((-math.sin(a), math.cos(a), 0))
        k.box(c, (0.1, 0.16, 0.16), 'white2', rot=(0, 0, a)); k.tube(Matrix.Translation(c + d * 0.04) @ aim(d), 0.035, 0.12, 'dark', segs=10, cap=False, r2=0.075)
    for s in (0.6, 2.4, 3.9, 5.4): k.tube(Matrix.Translation((0.7 * math.cos(s), 0.7 * math.sin(s), 0.2)) @ Matrix.Rotation(math.pi, 4, 'X'), 0.06, 0.16, 'dark', segs=12, cap=False, r2=0.12)   # retro / aft thrusters
    for a in (1.0, 4.1): whip(k, (1.3 * math.cos(a), 1.3 * math.sin(a), 1.2), (1.9 * math.cos(a), 1.9 * math.sin(a), 0.7), 0.006, 0.022)
    # the reentry module: corrugated black shingles, the two hatches, the radar nose
    z0 = AD
    k.lathe([(1.15, z0), (1.14, z0 + 0.1), (0.98, z0 + 0.9), (0.62, z0 + 1.65), (0.5, z0 + 1.7), (0.5, z0 + 2.3), (0.45, z0 + 2.4), (0.42, z0 + 3.0), (0.35, z0 + 3.2), (0.3, z0 + 3.26), (0.3, z0 + 3.3), (0, z0 + 3.3)], 48,
            colors=lambda i, b: 'shingle' if b < 3 else ('dark' if b < 6 else 'white2' if b < 9 else 'steel'))
    for z, r in ((z0 + 0.1, 1.142), (z0 + 1.65, 0.625), (z0 + 2.3, 0.505), (z0 + 3.0, 0.425)): strap(k, z, r, 'steel', 0.03, 0.008, 48)
    for i in range(16):                                                            # RCS ports round the neck
        a = i * math.pi / 8; k.tube(Matrix.Translation((0.5 * math.cos(a), 0.5 * math.sin(a), z0 + 1.95 + (i % 2) * 0.12)) @ aim((math.cos(a), math.sin(a), 0)), 0.03, 0.012, 'black', segs=8)
    for s in (-1, 1):
        m = Matrix.Translation((s * 0.38, 0, 0)) @ Matrix.Translation((0, -0.885, z0 + 0.55)) @ Matrix.Rotation(-0.45, 4, 'X')
        k.prism([(-0.33, 0.0), (0.33, 0.0), (0.27, 1.02), (-0.27, 1.02)], 0.05, 'shingle2', m=m)
        k.prism([(-0.35, -0.02), (0.35, -0.02), (0.29, 1.04), (-0.29, 1.04)], 0.02, 'steel', m=m @ Matrix.Translation((0, 0.02, 0)))
        k.prism([(-0.14, 0.55), (0.14, 0.55), (0.12, 0.9), (-0.06, 0.92)], 0.075, 'glass', m=m @ Matrix.Translation((s * 0.04, 0, 0)))
        k.prism([(-0.17, 0.52), (0.17, 0.52), (0.15, 0.93), (-0.09, 0.95)], 0.065, 'steel', m=m @ Matrix.Translation((s * 0.04, 0, 0)))
        for t in (0.15, 0.85): k.box((0, 0, 0), (0.08, 0.05, 0.1), 'steel', m=m @ Matrix.Translation((-s * 0.3, -0.03, t)))      # hinges
        k.box((0, 0, 0), (0.05, 0.04, 0.16), 'yellow', m=m @ Matrix.Translation((s * 0.26, -0.035, 0.35)))                       # the handle
    k.box((0, 0.8, z0 + 0.85), (0.34, 0.04, 0.5), 'dark', rot=(0.42, 0, 0), bevel=0.01)                                           # equipment door at the back
    k.tube(Matrix.Translation((0.62, 0.62, z0 + 0.5)) @ aim((0.7, 0.7, 0.2)), 0.09, 0.05, 'steel', segs=12); k.tube(Matrix.Translation((0.65, 0.65, z0 + 0.51)) @ aim((0.7, 0.7, 0.2)), 0.07, 0.02, 'glass', segs=12)   # horizon scanner
    k.lathe([(0.26, z0 + 3.3), (0.26, z0 + 3.34), (0.2, z0 + 3.36), (0, z0 + 3.36)], 24, 'dark')                                  # the radar's flat face
    for a in (0.0, 2.1, 4.2): rod(k, (0.31 * math.cos(a), 0.31 * math.sin(a), z0 + 3.2), (0.31 * math.cos(a), 0.31 * math.sin(a), z0 + 3.5), 0.012, 'steel', 5)   # docking index bars
    k.text('UNITED STATES', Matrix.Translation((0, 0, z0 + 1.3)) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), 0.09, 'white', depth=0.006, wrap_r=0.8)
    for i in range(7): k.box((0.86 - i * 0.004, 0.42, z0 + 0.98 - i * 0.03), (0.02, 0.26, 0.03), 'red' if i % 2 == 0 else 'white', rot=(0, -0.2, 0.42))
    k.box((0.875, 0.34, z0 + 0.95), (0.022, 0.1, 0.1), 'blue', rot=(0, -0.2, 0.42))
    save(k, 'gemini')


# ================= Agena target vehicle =================
def agena():
    k = new(); R = 0.76
    k.lathe([(0, 0), (0.25, 0.0), (0.45, 0.6), (R, 0.75), (R, 2.0), (R, 6.2), (R, 6.9)], 40, colors=lambda i, b: 'steel' if b < 2 else 'dark' if b == 2 else 'white2' if b == 3 else 'white')
    k.lathe([(0.15, -0.62), (0.16, -0.62), (0.38, -0.05), (0.27, 0.0), (0.25, 0.0)], 24, 'dark'); k.lathe([(0, -0.02), (0.25, -0.03)], 16, 'black')
    for z in (0.75, 2.0, 3.4, 4.8, 6.2, 6.9): strap(k, z, R, 'steel', 0.035, 0.01, 40)
    for i in range(2): k.lathe([(R + 0.006, 2.3 + i * 1.5), (R + 0.006, 2.75 + i * 1.5)], 40, 'gold')
    for i in range(6):                                                             # gas spheres and pipes round the engine
        a = i * math.pi / 3; c = Vector((0.52 * math.cos(a), 0.52 * math.sin(a), 0.32))
        sphere(k, c, 0.15, 'gold' if i % 2 else 'grey', 12, 7); rod(k, c, (0.3 * math.cos(a), 0.3 * math.sin(a), 0.05), 0.012, 'copper', 4)
    for s in (-1, 1):                                                              # the two secondary engine pods
        k.box((s * (R + 0.09), 0, 0.95), (0.16, 0.22, 0.5), 'white2', bevel=0.02)
        k.tube(Matrix.Translation((s * (R + 0.09), 0, 0.7)) @ Matrix.Rotation(math.pi, 4, 'X'), 0.03, 0.12, 'dark', segs=10, cap=False, r2=0.07)
    for a in (0.8, 2.4, 3.9, 5.5): rod(k, (R * math.cos(a) * 1.01, R * math.sin(a) * 1.01, 0.8), (R * math.cos(a) * 1.01, R * math.sin(a) * 1.01, 6.85), 0.022, 'dark', 5)   # cable tunnels
    for i in range(3): plate(k, (R * math.cos(-1.2) + 0.005 * math.cos(-1.2), R * math.sin(-1.2) + 0.005 * math.sin(-1.2), 3.0 + i * 0.9), (math.cos(-1.2), math.sin(-1.2), 0), 0.34, 0.2, None, 'dark')
    # the target docking adapter: the cone the Gemini's nose slides into, on its shock mounts; status panel; lights
    k.lathe([(R, 6.9), (0.66, 7.05), (0.66, 7.5), (0.72, 7.56)], 40, 'white2')
    for i in range(7):
        a = i * 2 * math.pi / 7; rod(k, (0.66 * math.cos(a), 0.66 * math.sin(a), 7.42), (0.82 * math.cos(a), 0.82 * math.sin(a), 7.72), 0.022, 'steel', 6)
    k.lathe([(0.9, 7.66), (0.97, 7.95), (0.94, 7.99), (0.88, 7.97), (0.5, 7.6), (0.47, 7.6), (0.47, 7.52), (0, 7.52)], 40, colors=lambda i, b: 'white2' if b < 1 else 'steel' if b < 3 else 'dark')
    k.lathe([(0.5, 7.6), (0.9, 7.66)], 40, 'white2')
    for i in range(3):
        a = i * 2 * math.pi / 3 + 0.5; k.box((0.72 * math.cos(a), 0.72 * math.sin(a), 7.79), (0.12, 0.08, 0.06), 'steel', rot=(0, 0, a))       # mooring latches
    k.box((0.56, -0.5, 7.2), (0.36, 0.1, 0.27), 'dark', rot=(0, 0, -0.8), bevel=0.012)
    for i, col in enumerate(('red', 'white', 'orange', 'yellow')): k.box((0.47 + i * 0.065, -0.585 + i * 0.002, 7.26), (0.045, 0.04, 0.045), col, rot=(0, 0, -0.8))
    for i in range(2): k.box((0.5 + i * 0.1, -0.56, 7.14), (0.08, 0.03, 0.06), 'glass', rot=(0, 0, -0.8))
    for a, col in ((0.3, 'red'), (2.4, 'label'), (4.5, 'orange')): k.tube(Matrix.Translation((0.67 * math.cos(a), 0.67 * math.sin(a), 7.3)) @ aim((math.cos(a), math.sin(a), 0)), 0.04, 0.04, col, segs=10)
    # aerials: the L-band boom with its spiral, two whips, a dipole
    rod(k, (R * 0.72, R * 0.72, 6.6), (1.5, 1.5, 7.1), 0.02, 'steel', 6); k.lathe([(0.02, 0.0), (0.1, 0.0), (0.03, 0.28), (0, 0.28)], 12, 'white2', m=Matrix.Translation((1.5, 1.5, 7.1)) @ aim((1, 1, 0.5)))
    for a in (2.6, 5.0): whip(k, (R * math.cos(a), R * math.sin(a), 6.5), (1.45 * math.cos(a), 1.45 * math.sin(a), 7.0), 0.007, 0.024)
    k.text('UNITED STATES', Matrix.Translation((0, 0, 5.3)) @ Matrix.Rotation(0.4, 4, 'Z'), 0.16, 'black', depth=0.006, wrap_r=R + 0.004)
    save(k, 'agena')


BUILD = {'vostok': vostok, 'voskhod2': voskhod2, 'soyuz19': soyuz19, 'gemini': gemini, 'agena': agena}

for name, fn in BUILD.items():
    if not WANT or name in WANT: fn()
