# The Apollo lunar module (Eagle) for Era 3, in the two halves that separate on the Moon:
#   lm_descent.glb  the gold-foil descent stage with its four legs, footpads, ladder, porch and engine.
#                   Origin = the ground under its centre (footpads rest on z=0). Top deck at z = TOP.
#   lm_ascent.glb   the crew cabin that lifts off. Origin = its own bottom, which sits on the descent
#                   stage's top deck (place it at TOP = 2.62 m above the descent stage's origin).
# Front (hatch, ladder, windows) faces -y in Blender = +z in the game. Real sizes in metres.
#   python3 -I tools/blender/lm.py [out dir]
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # (loads mathutils)
from mathutils import Matrix, Vector
from kit import Kit, reset

OUT = sys.argv[-1] if len(sys.argv) > 1 and not sys.argv[-1].endswith('.py') else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'era3', 'craft')
os.makedirs(OUT, exist_ok=True)

PAL = {
    'gold':   ((0.85, 0.62, 0.22), 0.32, 1.0),    # kapton foil
    'gold2':  ((0.80, 0.56, 0.18), 0.4, 1.0),    # crinkled foil, darker
    'amber':  ((0.68, 0.44, 0.13), 0.45, 1.0),
    'mylar':  ((0.80, 0.80, 0.82), 0.25, 1.0),    # silver foil
    'black':  ((0.05, 0.05, 0.055), 0.6, 0.1),
    'cabin':  ((0.60, 0.60, 0.58), 0.55, 0.4),    # ascent stage grey aluminium
    'cabin2': ((0.48, 0.48, 0.47), 0.6, 0.4),
    'cabin3': ((0.70, 0.70, 0.67), 0.5, 0.5),
    'kblack': ((0.07, 0.065, 0.06), 0.35, 0.6),   # black kapton blanket, a little shiny
    'dark':   ((0.15, 0.15, 0.16), 0.55, 0.5),
    'strut':  ((0.70, 0.68, 0.62), 0.35, 1.0),
    'glass':  ((0.02, 0.03, 0.05), 0.08, 0.0),
    'bell':   ((0.22, 0.22, 0.24), 0.45, 0.7),
    'inside': ((0.03, 0.03, 0.03), 0.9, 0.0),
    'white':  ((0.86, 0.86, 0.84), 0.55, 0.05),
    'red':    ((0.70, 0.08, 0.08), 0.6, 0.0),
    'blue':   ((0.06, 0.12, 0.40), 0.6, 0.0),
    'dish':   ((0.82, 0.82, 0.80), 0.5, 0.2),
    'bronze': ((0.50, 0.33, 0.17), 0.42, 1.0),   # the ascent stage's bronze-gold blankets
    'silver': ((0.74, 0.74, 0.73), 0.33, 0.9),   # its bright aluminium skins
    'bronze': ((0.50, 0.33, 0.17), 0.42, 1.0),   # the ascent stage's bronze-gold blankets
    'silver': ((0.74, 0.74, 0.73), 0.33, 0.9),   # its bright aluminium skins
}
TOP = 2.62        # descent stage top deck, above ground
BOT = 1.0         # descent stage underside


def new():
    reset()
    return Kit(PAL)


def rod(k, a, b, r, color, segs=8):
    """A round strut from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    k.tube(Matrix.Translation(a) @ rot, r, d.length, color, segs=segs, cap=False)


import random
RNG = random.Random(11)


def pick(weights):
    r = RNG.random() * sum(w for _, w in weights)
    for c, w in weights:
        r -= w
        if r <= 0:
            return c
    return weights[-1][0]


def crinkle(k, p0, pu, pv, nu, nv, jit, weights):
    """A foil blanket over the flat quad p0 + u*pu + v*pv: a grid whose inner points are pushed in
    and out at random (the crinkle), each cell coloured from weights [(name, weight)]."""
    p0, pu, pv = Vector(p0), Vector(pu), Vector(pv)
    n = pu.cross(pv).normalized()
    grid = []
    for j in range(nv + 1):
        row = []
        for i in range(nu + 1):
            q = p0 + pu * (i / nu) + pv * (j / nv)
            if 0 < i < nu and 0 < j < nv:
                q = q + n * (RNG.random() * jit) + pu.normalized() * (RNG.random() - 0.5) * jit * 0.6
            row.append(k.bm.verts.new(q))
        grid.append(row)
    for j in range(nv):
        for i in range(nu):
            f = k.bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            f[k.col] = k.ci(pick(weights))


def pbox(k, c, size, weights, cell=0.35, seam=None):
    """A box whose every face is a grid of separately coloured panels (bolted aluminium sheets)."""
    c = Vector(c); sx, sy, sz = (v / 2 for v in size)
    faces = [((-sx, -sy, -sz), (2 * sx, 0, 0), (0, 0, 2 * sz)),      # front (-y)
             ((sx, sy, -sz), (-2 * sx, 0, 0), (0, 0, 2 * sz)),       # back
             ((sx, -sy, -sz), (0, 2 * sy, 0), (0, 0, 2 * sz)),       # right
             ((-sx, sy, -sz), (0, -2 * sy, 0), (0, 0, 2 * sz)),      # left
             ((-sx, -sy, sz), (2 * sx, 0, 0), (0, 2 * sy, 0))]       # top
    for o, u, v in faces:
        u, v = Vector(u), Vector(v)
        crinkle(k, c + Vector(o), u, v, max(1, round(u.length / cell)), max(1, round(v.length / cell)), 0.0, weights)


FOIL = [('gold', 5), ('gold2', 3), ('amber', 2), ('mylar', 0.6)]
PANEL = [('cabin', 5), ('cabin3', 3), ('cabin2', 2)]
BLANKET = [('kblack', 5), ('black', 2), ('dark', 1)]


def save(k, name):
    from detail import export_detail   # painted detail: crinkled foil, panel seams, rivets
    tris = export_detail(k, os.path.join(OUT, name + '.glb'), {
        'gold': 'foil', 'gold2': 'foil', 'amber': 'foil', 'mylar': 'foil', 'kblack': 'foil', 'cabin': ('plate', {'cell': 0.34}), 'cabin2': ('plate', {'cell': 0.27}),
        'cabin3': ('plate', {'cell': 0.4}), 'strut': 'metal', 'bell': 'metal', 'dark': 'plain', 'black': 'plain', 'glass': 'plain', 'inside': 'plain',
        'white': 'plain', 'red': 'plain', 'blue': 'plain', 'dish': 'plain', 'bronze': 'foil', 'silver': ('plate', {'cell': 0.3})}, smooth_angle=20)
    print(f'MODEL {name}: {tris} triangles')


# ================= DESCENT STAGE =================
k = new()
# Octagonal body: long faces front/back/left/right (where the legs sit), short cut corners.
W = 2.1            # half-width of a long face from the centre
C = 1.45           # where the corner cut starts
oct_pts = [(W, -C), (W, C), (C, W), (-C, W), (-W, C), (-W, -C), (-C, -W), (C, -W)]


def foil(i, b):
    return ('gold', 'gold2', 'gold', 'gold2', 'amber')[(i * 7 + b * 3) % 5]


# sides: crinkled foil blankets (gold kapton, with darker and silver patches), the corner bays
# black lower down where the engine's heat reached them
for f in range(8):
    p0, p1 = Vector((*oct_pts[f], BOT)), Vector((*oct_pts[(f + 1) % 8], BOT))
    long = f % 2 == 0
    crinkle(k, p0, p1 - p0, Vector((0, 0, TOP - BOT)), 12 if long else 6, 9, 0.045, FOIL)
# top deck and underside
for z, rev, col in ((TOP, False, 'mylar'), (BOT, True, 'black')):
    vs = [k.bm.verts.new((x, y, z)) for x, y in oct_pts]
    fc = k.bm.faces.new(list(reversed(vs)) if rev else vs)
    fc[k.col] = k.ci(col)
# black thermal panels on the corner bays (the quad bays between the legs)
for f in (1, 3, 5, 7):
    p0, p1 = Vector((*oct_pts[f], 0)), Vector((*oct_pts[(f + 1) % 8], 0))
    mid = (p0 + p1) / 2; n = Vector((mid.x, mid.y, 0)).normalized()
    a = math.atan2(p1.y - p0.y, p1.x - p0.x)
    k.box(mid + n * 0.05 + Vector((0, 0, BOT + 0.35)), ((p1 - p0).length * 0.9, 0.04, 0.5), 'black', rot=(0, 0, a))
# descent engine: bell under the middle
m = Matrix.Translation((0, 0, BOT))
prof = [(0.75, BOT - 1.35 - BOT), (0.55, -0.7), (0.33, -0.25), (0.35, 0.0)]
k.lathe([(r, z) for r, z in prof], 32, 'bell', m=m)
k.lathe([(r - 0.03, z) for r, z in reversed(prof)], 32, 'inside', m=m)
k.lathe([(0.75, -1.35), (0.72, -1.35)], 32, 'bell', m=m)

# legs: one on each long face. Primary strut from the upper side out and down to the footpad,
# two secondary struts from the underside, and the knee braces.
PAD_R = 4.3
for li, ang in enumerate((-math.pi / 2, 0.0, math.pi / 2, math.pi)):
    d = Vector((math.cos(ang), math.sin(ang), 0))
    t = Vector((-d.y, d.x, 0))
    pad = d * PAD_R + Vector((0, 0, 0.12))
    top = d * (W + 0.05) + Vector((0, 0, TOP - 0.15))
    rod(k, top, pad + Vector((0, 0, 0.12)), 0.09, 'strut', 10)                 # primary strut (gold-wrapped tube)
    rod(k, top + d * 0.3 + Vector((0, 0, -0.45)), pad + Vector((0, 0, 0.12)), 0.06, 'gold', 8)  # shock absorber cover
    knee = d * (PAD_R - 0.9) + Vector((0, 0, 0.9))
    for s in (-1, 1):
        base = d * (W - 0.05) + t * (s * 1.25) + Vector((0, 0, BOT + 0.05))
        rod(k, base, knee, 0.045, 'strut', 6)                                      # secondary struts
        rod(k, d * (W - 0.05) + t * (s * 1.0) + Vector((0, 0, BOT + 0.9)), base + (knee - base) * 0.55, 0.03, 'strut', 6)  # deployment truss
    # footpad: a shallow dish
    k.lathe([(0, 0), (0.38, 0.0), (0.47, 0.08), (0.47, 0.16), (0.12, 0.2), (0, 0.2)], 24, 'mylar', m=Matrix.Translation(pad - Vector((0, 0, 0.12))))
    # lunar surface sensing probe (not on the ladder leg)
    if li != 0:
        rod(k, pad + Vector((0, 0, 0.05)) - d * 0.3, pad - d * 0.35 + Vector((0, 0, -0.12)) + Vector((0, 0, 0.001)), 0.012, 'strut', 4)

# ladder on the front (-y) leg, and the porch at the top
d = Vector((0, -1, 0)); t = Vector((1, 0, 0))
top = d * (W + 0.05) + Vector((0, 0, TOP - 0.15)); pad = d * PAD_R + Vector((0, 0, 0.24))
for s in (-1, 1):
    rod(k, top + t * (s * 0.38) + d * 0.08, pad + t * (s * 0.38) + d * 0.08 + Vector((0, 0, 0.35)), 0.025, 'strut', 6)
for i in range(9):
    f = (i + 0.5) / 9.3
    p = top.lerp(pad + Vector((0, 0, 0.35)), f) + d * 0.08
    rod(k, p - t * 0.38, p + t * 0.38, 0.018, 'strut', 5)
k.box(d * (W + 0.45) + Vector((0, 0, TOP - 0.08)), (1.05, 0.85, 0.05), 'mylar')            # porch
for s in (-1, 1):
    rod(k, d * (W + 0.05) + t * (s * 0.5) + Vector((0, 0, TOP - 0.05)), d * (W + 0.85) + t * (s * 0.5) + Vector((0, 0, TOP + 0.6)), 0.018, 'strut', 5)  # handrails
# MESA (equipment bay that swung down to the left of the ladder) folded closed: a silver panel
k.box(Vector((-1.05, -W - 0.04, BOT + 0.85)), (0.9, 0.05, 1.1), 'mylar')
# the plaque on the ladder leg: a small steel plate
k.box(top + d * 0.12 + Vector((0, 0, -0.35)), (0.24, 0.02, 0.16), 'strut', rot=(-0.5, 0, 0))
# US flag folded in its cover on the leg: small panel
k.box(Vector((0.9, -W - 0.04, BOT + 1.1)), (0.6, 0.04, 0.4), 'mylar')
# "UNITED STATES" was painted on the descent stage side: small lettering on the front-right foil
k.text('UNITED STATES', Matrix.Translation((W + 0.04, -0.2, TOP - 0.55)) @ Matrix.Rotation(math.pi / 2, 4, 'Z'), 0.16, 'black', depth=0.01)
if os.environ.get('ONLY') != 'ascent': save(k, 'lm_descent')   # (ONLY=ascent: build it, so the random folds come out the same, but leave its file alone)


# ================= ASCENT STAGE =================
# Modelled on the real thing as Collins photographed it (textures/photos/as11_44_6642.jpg): a faceted drum of a crew
# cabin lying fore-and-aft, black-blanketed on its flanks and bright on top, the flat face with its two triangular
# windows and square hatch, the midsection with the docking tunnel, the two faceted propellant-tank housings (the one on
# the commander's side stands further out), the aft equipment bay, four thruster quads on outriggers, radar and aerials.
# KEEP: the origin (z = 0 is the descent stage's top deck), the docking tunnel and drogue (js/era3/dock.js measures the
# drogue's rim from the vertices: the highest thing within 52 cm of the tunnel's axis at y = 0.15 must stay its rim).
k = new()
import bmesh
CZ = 1.55          # cabin axis height
CR = 1.18          # cabin radius
NS = 16            # the cabin drum's flat panels


def nhash(c, n, m):   # a steady pick 0..m-1 for a facet, from where it is and which way it faces
    return int(abs(math.sin(c.x * 12.9898 + c.y * 78.233 + c.z * 37.719 + n.x * 5.1 + n.z * 9.7) * 43758.5453)) % m


def hull(pts, colour):
    """A faceted solid: the convex hull of pts. colour(centre, normal) -> palette name."""
    vs = [k.bm.verts.new(Vector(p)) for p in pts]
    r = bmesh.ops.convex_hull(k.bm, input=vs)
    junk = [g for g in r['geom_interior'] + r['geom_unused'] if isinstance(g, bmesh.types.BMVert) and g.is_valid]
    faces = [g for g in r['geom'] if isinstance(g, bmesh.types.BMFace)]
    if junk: bmesh.ops.delete(k.bm, geom=junk, context='VERTS')
    faces = [f for f in faces if f.is_valid]
    bmesh.ops.recalc_face_normals(k.bm, faces=faces)
    for f in faces:
        f.normal_update(); f[k.col] = k.ci(colour(f.calc_center_median(), f.normal.copy()))
    return faces


def ring_y(y, r=CR, n=NS, cz=CZ):
    return [(r * math.cos((i + 0.5) * 2 * math.pi / n), y, cz + r * math.sin((i + 0.5) * 2 * math.pi / n)) for i in range(n)]


def bell(at, dv, r0, r1, L, segs=14):   # a thruster's nozzle: outside and inside
    rot = Vector((0, 0, 1)).rotation_difference(Vector(dv).normalized()).to_matrix().to_4x4()
    m = Matrix.Translation(Vector(at)) @ rot
    k.lathe([(r0, 0), (r0 * 1.25, L * 0.3), (r1 * 0.85, L * 0.7), (r1, L)], segs, 'bell', m=m)
    k.lathe([(r1 * 0.9, L), (r1 * 0.75, L * 0.7), (r0, L * 0.25), (0, L * 0.2)], segs, 'inside', m=m)


def dish(at, dv, r, col='dish', segs=28):
    rot = Vector((0, 0, 1)).rotation_difference(Vector(dv).normalized()).to_matrix().to_4x4()
    m = Matrix.Translation(Vector(at)) @ rot
    k.lathe([(0, 0), (r * 0.5, r * 0.07), (r * 0.85, r * 0.22), (r, r * 0.32)], segs, col, m=m)                # back
    k.lathe([(r, r * 0.32), (r * 0.985, r * 0.335), (r * 0.84, r * 0.25), (r * 0.5, r * 0.1), (0, r * 0.03)], segs, 'white', m=m)   # face
    k.tube(m @ Matrix.Translation((0, 0, r * 0.03)), r * 0.05, r * 0.55, 'dark', segs=8)                           # the feed
    for a in range(3):
        aa = a * 2.094; p = m @ Vector((r * 0.7 * math.cos(aa), r * 0.7 * math.sin(aa), r * 0.2))
        rod(k, p, m @ Vector((0, 0, r * 0.58)), r * 0.018, 'strut', 4)
    k.tube(m @ Matrix.Translation((0, 0, r * 0.55)), r * 0.14, r * 0.05, 'dish', segs=10)


# ---- the crew cabin: a 16-sided drum, axis fore-and-aft, and its faceted face ----
YF, YB, PX = -0.98, 0.05, 0.40          # the drum's front and back rims; the flat face's half width
A = {s: Vector((s * PX, -1.27, 2.36)) for s in (-1, 1)}     # the face's top corners
B = {s: Vector((s * PX, -1.36, 1.62)) for s in (-1, 1)}     # ... where the windows' inner edges end
B0 = {s: Vector((s * PX, -1.36, 0.72)) for s in (-1, 1)}    # ... its bottom corners


def cabin_col(c, n):
    if n.y < -0.85 and abs(c.x) < PX + 0.03: return 'cabin'                      # the flat face (hatch, the strip between the windows)
    if n.y < -0.25: return 'cabin3' if c.z > 1.62 else 'black'                  # the canted facets: window panels above, black below
    if n.y > 0.9: return 'dark'
    if n.z > 0.7: return ('silver', 'silver', 'cabin')[nhash(c, n, 3)]           # the roof: bright aluminium
    if n.z > 0.3: return ('black', 'bronze', 'black')[nhash(c, n, 3)]             # the shoulders
    if n.z > -0.5: return 'black'                                                # the flanks: black
    return ('bronze', 'black')[nhash(c, n, 2)]
hull(ring_y(YB) + ring_y(YF) + [tuple(v) for d in (A, B, B0) for v in d.values()], cabin_col)
# the frame hoops at the two rims and the stringers along every edge of the drum (the seams, as real ridges)
for y in (YF, YB - 0.02, (YF + YB) / 2):
    k.lathe([(CR + 0.002, -0.022), (CR + 0.016, -0.022), (CR + 0.016, 0.022), (CR + 0.002, 0.022)], NS, 'strut',
            m=Matrix.Translation((0, y, CZ)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'), a0=math.pi / NS, a1=math.pi / NS + 2 * math.pi)
for p0, p1 in zip(ring_y(YF, CR + 0.004), ring_y(YB, CR + 0.004)):
    if p0[2] > 0.5: rod(k, p0, p1, 0.011, 'strut', 4)
# the two triangular windows on the canted facets: dark frame, glass, and the black glare panel round each
for s in (-1, 1):
    C = Vector((s * CR * math.cos(1.5 * 2 * math.pi / NS), YF, CZ + CR * math.sin(1.5 * 2 * math.pi / NS)))     # the drum's rim, up and out
    nrm = (B[s] - A[s]).cross(C - A[s]); nrm = nrm.normalized() * (1 if nrm.y < 0 else -1)
    cen = (A[s] + B[s] + C) / 3
    def tri(shrink, out, depth, col):
        f = [p.lerp(cen, shrink) + nrm * out for p in (A[s], C, B[s])]
        b = [p - nrm * depth for p in f]
        fs = [k.bm.faces.new([k.bm.verts.new(p) for p in f]), k.bm.faces.new([k.bm.verts.new(p) for p in reversed(b)])]
        for i in range(3):
            j = (i + 1) % 3
            fs.append(k.bm.faces.new([k.bm.verts.new(p) for p in (f[j], f[i], b[i], b[j])]))
        bmesh.ops.recalc_face_normals(k.bm, faces=fs); k._faces(fs, col)
    tri(0.03, 0.012, 0.03, 'kblack')       # the black panel the window sits in
    tri(0.14, 0.03, 0.03, 'strut')         # its bright frame
    tri(0.22, 0.036, 0.02, 'glass')        # the glass
    for (p, q) in ((A[s], C), (C, B[s])):  # the panel's edge strips
        rod(k, p + nrm * 0.02, q + nrm * 0.02, 0.014, 'strut', 4)
# the flat face: the square forward hatch in its black blanket, its handle, hinge and vent; stiffeners; the strip between the windows
FY = -1.36
k.box((0, FY - 0.012, 1.16), (0.8, 0.03, 0.84), 'kblack')
k.box((0, FY - 0.04, 1.16), (0.68, 0.04, 0.72), 'cabin2', bevel=0.035)
k.box((0, FY - 0.066, 1.16), (0.56, 0.012, 0.6), 'cabin', bevel=0.02)
k.box((0.2, FY - 0.085, 1.16), (0.05, 0.04, 0.2), 'strut', bevel=0.01)                 # handle
for z in (0.93, 1.39): k.box((-0.33, FY - 0.07, z), (0.05, 0.04, 0.1), 'strut')        # hinges
k.tube(Matrix.Translation((-0.1, FY - 0.07, 1.32)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.045, 0.03, 'dark', segs=12)   # dump valve
for s in (-1, 1):
    rod(k, (s * (PX - 0.012), FY - 0.012, 0.74), (s * (PX - 0.012), FY - 0.012, 1.62), 0.014, 'strut', 4)
    rod(k, (s * (PX - 0.012), FY - 0.012, 1.62), (s * (PX - 0.012), -1.27 - 0.012, 2.36), 0.014, 'strut', 4)
for z, y in ((1.64, FY), (2.0, -1.316), (2.34, -1.275)): rod(k, (-PX, y - 0.012, z), (PX, y - 0.012, z), 0.012, 'strut', 4)
k.box((0, -1.335, 1.82), (0.5, 0.02, 0.22), 'kblack', rot=(0.121, 0, 0))                # black panel between the windows
rod(k, (-0.3, FY - 0.09, 1.7), (0.3, FY - 0.09, 1.7), 0.013, 'strut', 6)                # the handrail over the hatch
for s in (-1, 1): rod(k, (s * 0.3, FY - 0.09, 1.7), (s * 0.3, FY, 1.7), 0.011, 'strut', 4)
k.tube(Matrix.Translation((0, -1.3, 2.2)) @ Matrix.Rotation(math.pi / 2 + 0.12, 4, 'X'), 0.05, 0.07, 'white', segs=12)    # tracking light
k.tube(Matrix.Translation((0, -1.36, 2.2)) @ Matrix.Rotation(math.pi / 2 + 0.12, 4, 'X'), 0.04, 0.012, 'glass', segs=12)
# the commander's overhead rendezvous window, let into the roof on his side
ox = 0.52; oz = CZ + math.sqrt(CR * CR - ox * ox); ot = math.atan2(ox, oz - CZ)
k.box((ox + 0.012 * math.sin(ot), -0.5, oz + 0.012 * math.cos(ot)), (0.34, 0.46, 0.03), 'strut', rot=(0, ot, 0))
k.box((ox + 0.022 * math.sin(ot), -0.5, oz + 0.022 * math.cos(ot)), (0.26, 0.38, 0.03), 'glass', rot=(0, ot, 0))

# ---- under the cabin: the black and bronze blankets, crinkled (real folds, not paint) ----
SK = [('kblack', 5), ('black', 2)]
crinkle(k, (-1.02, -1.1, 0.03), (2.04, 0, 0), (0, 0.06, 0.76), 22, 8, 0.045, SK)                 # front
crinkle(k, (1.02, -1.1, 0.03), (0, 1.15, 0), (0.06, 0, 0.76), 12, 8, 0.045, SK)                 # the commander's side
crinkle(k, (-1.02, 0.05, 0.03), (0, -1.15, 0), (-0.06, 0, 0.76), 12, 8, 0.045, SK)                # the pilot's side
k.box((0, -0.5, 0.05), (2.0, 1.16, 0.04), 'black')
for p0, pu, pv, nu in (((-0.95, -1.125, 0.28), (0.62, 0, 0), (0, 0.035, 0.46), 6), ((0.42, -1.125, 0.06), (0.55, 0, 0), (0, 0.03, 0.4), 5), ((1.045, -0.75, 0.2), (0, 0.6, 0), (0.04, 0, 0.5), 6), ((-1.045, -0.2, 0.1), (0, -0.7, 0), (-0.04, 0, 0.5), 6)):
    crinkle(k, p0, pu, pv, nu, 4, 0.03, [('bronze', 3), ('gold2', 1)])     # bronze patches over the black

# ---- the midsection behind it, carrying the docking tunnel ----
def mid_col(c, n):
    if n.z > 0.9: return 'silver'
    if n.z > 0.3: return ('cabin', 'silver', 'kblack')[nhash(c, n, 3)]
    if n.z < -0.3 or abs(n.y) > 0.9: return 'black'
    return ('bronze', 'black')[nhash(c, n, 2)]
hull([(s * x, y, z) for y in (0.0, 1.15) for s in (-1, 1) for x, z in ((1.0, 0.6), (1.0, 2.2), (0.64, 2.62), (0.7, 0.04))], mid_col)
for y in (0.6, 1.13): rod(k, (-0.64, y, 2.63), (0.64, y, 2.63), 0.012, 'strut', 4)
# docking tunnel and drogue on top (unchanged: the join with Columbia is measured from these)
k.tube(Matrix.Translation((0, 0.15, CZ + CR - 0.1)), 0.44, 0.42, 'cabin', segs=24)
k.lathe([(0.44, CZ + CR + 0.32), (0.5, CZ + CR + 0.38), (0.5, CZ + CR + 0.42), (0.3, CZ + CR + 0.38), (0, CZ + CR + 0.26)], 24, 'dark',
        m=Matrix.Translation((0, 0.15, 0)))
k.lathe([(0.452, CZ + CR + 0.02), (0.47, CZ + CR + 0.02), (0.47, CZ + CR + 0.06), (0.452, CZ + CR + 0.06)], 24, 'strut', m=Matrix.Translation((0, 0.15, 0)))   # the tunnel's base ring
# the docking target beside it (Columbia's pilot lines his sight up on this)
k.tube(Matrix.Translation((-0.62, -0.42, 2.6)) @ Matrix.Rotation(-0.5, 4, 'Y'), 0.11, 0.03, 'black', segs=14)
k.tube(Matrix.Translation((-0.635, -0.42, 2.627)) @ Matrix.Rotation(-0.5, 4, 'Y'), 0.03, 0.08, 'white', segs=8)

# ---- the propellant tank housings: faceted black blisters, the commander's side further out (the lopsided cheeks) ----
def gem(s, xs, rs, cy=0.55, cz=1.12):
    pts = []
    for x, r in zip(xs, rs):
        pts += [(s * x, cy + r * 0.98 * math.cos((i + 0.5) * math.pi / 4), cz + r * math.sin((i + 0.5) * math.pi / 4)) for i in range(8)]
    def col(c, n):
        if n.z > 0.75: return ('silver', 'cabin')[nhash(c, n, 2)]
        if n.z < -0.6: return 'bronze'
        return ('black', 'black', 'black', 'bronze')[nhash(c, n, 4)] if n.z > 0.2 else 'black'
    hull(pts, col)
gem(1, (0.9, 1.5, 1.86, 2.0), (0.86, 0.8, 0.52, 0.2))
gem(-1, (0.9, 1.32, 1.62, 1.74), (0.84, 0.78, 0.5, 0.2))
for s, x in ((1, 1.5), (-1, 1.32)):   # the seam hoop round each
    k.lathe([(0.805, -0.012), (0.82, -0.012), (0.82, 0.012), (0.805, 0.012)], 8, 'strut', a0=math.pi / 8, a1=math.pi / 8 + 2 * math.pi,
            m=Matrix.Translation((s * x, 0.55, 1.12)) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Diagonal((1, 0.98, 1, 1)))

# ---- the aft equipment bay: a flat rack behind, black radiator face, bright top, on its struts; tanks beneath ----
def aft_col(c, n):
    if n.y > 0.8: return 'black'
    if n.z > 0.8: return 'silver'
    if n.z > 0.2: return 'cabin'
    if abs(n.x) > 0.6: return ('bronze', 'kblack')[nhash(c, n, 2)]
    return 'kblack'
ch = 0.12
hull([(sx * (1.25 - (ch if cz else 0)), y, z) for sx in (-1, 1) for y in (1.3, 2.1) for z, cz in ((0.85, 1), (0.97, 0), (2.23, 0), (2.35, 1))], aft_col)
for x in (-0.84, -0.42, 0, 0.42, 0.84): k.box((x, 2.115, 1.6), (0.36, 0.03, 1.2), 'dark', bevel=0.008)           # the radiator's cold plates
for z in (1.0, 2.2): rod(k, (-1.2, 2.12, z), (1.2, 2.12, z), 0.014, 'strut', 4)
for s in (-1, 1):
    for z in (1.0, 2.2): rod(k, (s * 0.8, 1.15, z), (s * 1.0, 1.32, z), 0.03, 'strut', 6)
    k.lathe([(0, -0.3), (0.16, -0.26), (0.27, -0.14), (0.3, 0), (0.27, 0.14), (0.16, 0.26), (0, 0.3)], 14, 'bronze', m=Matrix.Translation((s * 0.62, 1.62, 0.55)))   # helium and oxygen tanks
    rod(k, (s * 0.62, 1.62, 0.8), (s * 0.62, 1.62, 0.97), 0.03, 'strut', 6)
k.box((0, 1.25, 0.5), (1.3, 0.3, 0.8), 'kblack')                                                               # the engine's cover, behind

# ---- four thruster quads on their outriggers (no plume deflectors: Apollo 11) ----
for sx in (-1, 1):
    for sy in (-1, 1):
        c = Vector((sx * 1.75, 0.3 + sy * 1.05, 2.2))
        for b in ((sx * 0.95, 0.3 + sy * 0.75, 2.25), (sx * 0.98, 0.3 + sy * 0.95, 1.75), (sx * 1.0, 0.3 + sy * 0.4, 2.05)):
            rod(k, b, c - Vector((sx * 0.1, sy * 0.04, 0)), 0.028, 'strut', 6)
        hull([c + Vector((a * 0.16 * (0.72 if abs(d) > 0.5 else 1), b * 0.16 * (0.72 if abs(d) > 0.5 else 1), d * 0.17)) for a in (-1, 1) for b in (-1, 1) for d in (-1, -0.45, 0.45, 1)],
             lambda cc, n: 'cabin2' if n.z > 0.5 else ('kblack' if nhash(cc, n, 3) else 'dark'))
        for dv in ((0, 0, 1), (0, 0, -1), (sx, 0, 0), (0, sy, 0)):
            dv = Vector(dv); bell(c + dv * 0.13, dv, 0.04, 0.095, 0.25)

# ---- radar and aerials ----
# rendezvous radar: over the face, on the centre line
k.box((0, -0.8, CZ + CR + 0.07), (0.34, 0.3, 0.24), 'kblack', bevel=0.03)
rod(k, (0, -0.8, CZ + CR + 0.15), (0, -0.98, CZ + CR + 0.3), 0.05, 'strut', 8)
dish((0, -1.0, CZ + CR + 0.3), (0, -0.85, 0.5), 0.3)
# the steerable S-band dish: out on its boom on the pilot's side, forward
rod(k, (-0.95, -0.35, 2.25), (-1.72, -0.6, 2.78), 0.035, 'strut', 6); rod(k, (-0.95, 0.0, 2.1), (-1.5, -0.5, 2.62), 0.02, 'strut', 5)
k.box((-1.74, -0.62, 2.82), (0.14, 0.14, 0.14), 'dark', bevel=0.02)
dish((-1.76, -0.66, 2.9), (-0.25, -0.5, 0.82), 0.33)
# VHF aerials (two blades, fore and aft), the EVA aerial, the two little S-band in-flight aerials
rod(k, (0.6, 0.8, 2.55), (0.78, 0.92, 3.28), 0.014, 'strut', 5); rod(k, (-0.55, 1.0, 2.6), (-0.66, 1.12, 3.26), 0.014, 'strut', 5)
rod(k, (0.3, 1.6, 2.35), (0.34, 1.75, 3.2), 0.008, 'strut', 4)
for p in ((0.86, -0.3, 2.42), (-0.2, 1.95, 2.36)):
    k.tube(Matrix.Translation(p), 0.05, 0.16, 'white', segs=10, r2=0.02); k.tube(Matrix.Translation(p), 0.07, 0.02, 'dark', segs=10)
# ascent engine: the bell under the cabin
k.lathe([(0.45, -0.25), (0.3, 0.05), (0.2, 0.2), (0.25, 0.35)], 28, 'bell', m=Matrix.Translation((0, 0.2, 0)))
k.lathe([(0.25, 0.33), (0.19, 0.2), (0.28, 0.05), (0.42, -0.24)], 28, 'inside', m=Matrix.Translation((0, 0.2, 0)))
save(k, 'lm_ascent')
