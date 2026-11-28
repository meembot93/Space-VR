# Tereshkova's aeroclub (Yaroslavl, 1959) and every parachute descent in Era 3, detail-baked GLBs:
#   an2.glb         the Antonov An-2 biplane the club jumped from: radial engine, braced wings, fixed gear, the
#                   port-side door open. Level flight attitude; origin = on the centreline under the wings'
#                   leading edge at the cabin floor; nose = -y in Blender = +z in the game. Real size (12.4 m long).
#   an2_prop.glb    its four-blade propeller, on its own so it can spin: put it at PROP (printed below), turn about z (game).
#   parachute.glb   a round canopy, open: 24 gores orange and white, scalloped hem, crown vent, 24 rigging lines
#                   down to two risers. Origin = where the risers meet the harness (the jumper's shoulders);
#                   canopy radius 3.7 m, top 9 m up. Scale it for capsules; squash x/z and stretch y to billow.
#   python3 -I tools/blender/aero.py [names]
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh  # (loads mathutils)
from mathutils import Matrix, Vector
from kit import Kit, reset
from detail import export_detail

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'era3', 'craft')
WANT = [a for a in sys.argv[1:] if not a.endswith('.py') and not a.startswith('-')]
T = Matrix.Translation
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
def aim(n): return Vector((0, 0, 1)).rotation_difference(Vector(n).normalized()).to_matrix().to_4x4()
def rod(k, a, b, r, color, segs=6):
    a, b = Vector(a), Vector(b); d = b - a
    k.tube(T(a) @ aim(d), r, d.length, color, segs=segs, cap=True)

PAL = {
    'green': ((0.22, 0.33, 0.2), 0.6, 0.1), 'green2': ((0.17, 0.27, 0.16), 0.65, 0.1), 'belly': ((0.55, 0.68, 0.78), 0.6, 0.1), 'yellow': ((0.86, 0.68, 0.12), 0.55, 0.0),
    'red': ((0.72, 0.08, 0.06), 0.5, 0.0), 'white': ((0.9, 0.9, 0.86), 0.6, 0.0), 'black': ((0.03, 0.03, 0.035), 0.75, 0.0), 'tyre': ((0.05, 0.05, 0.055), 0.9, 0.0),
    'glass': ((0.12, 0.18, 0.22), 0.06, 0.2), 'steel': ((0.5, 0.5, 0.52), 0.4, 0.9), 'alu': ((0.72, 0.72, 0.7), 0.35, 0.9), 'dark': ((0.1, 0.1, 0.11), 0.6, 0.3),
    'inside': ((0.2, 0.24, 0.2), 0.8, 0.0), 'orange': ((0.9, 0.38, 0.08), 0.8, 0.0), 'cloth': ((0.93, 0.92, 0.86), 0.85, 0.0), 'cord': ((0.82, 0.8, 0.72), 0.9, 0.0),
    'web': ((0.45, 0.42, 0.3), 0.9, 0.0),
}
SURF = {k: 'plain' for k in PAL}
SURF.update({'green': ('hull', {'rows': 9, 'cols': 14, 'line': 0.5, 'rivet': 0.5}), 'belly': ('hull', {'rows': 6, 'cols': 14, 'line': 0.5, 'rivet': 0.5}), 'steel': 'metal', 'alu': 'metal'})

def save(k, name, **kw):
    if WANT and name not in WANT: return
    tris = export_detail(k, os.path.join(OUT, name + '.glb'), SURF, **kw)
    print(f'MODEL {name}: {tris} triangles')

def skin(k, rings, color, caps=(True, True)):
    """Quads between consecutive closed rings of 3D points (all the same length)."""
    bm = k.bm; R = [[bm.verts.new(p) for p in ring] for ring in rings]; faces = []; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n): faces.append(bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])))
    if caps[0]: faces.append(bm.faces.new(list(reversed(R[0]))))
    if caps[1]: faces.append(bm.faces.new(R[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=faces); k._faces(faces, color); return faces

def fus_ring(y, w, h, zc, n=16, flat=0.0):
    """A fuselage frame at station y: a rounded box w wide, h high, centred at height zc."""
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); e = 0.72
        pts.append((math.copysign(abs(c) ** e, c) * w / 2, y, zc + math.copysign(abs(s) ** e, s) * h / 2))
    return pts

def wing(k, x0, x1, z0, z1, chord, y_le, color, under, thick=0.13, tip=0.75, n=7):
    """A wing panel from x0 (root) to x1 (tip): flat-bottomed section, rounded tip."""
    rings = []
    for i in range(n + 1):
        t = i / n; x = x0 + (x1 - x0) * t; z = z0 + (z1 - z0) * t; c = chord * (1 if t < 0.86 else 1 - (1 - tip) * ((t - 0.86) / 0.14) ** 1.6); yl = y_le + (chord - c) * 0.35
        th = c * thick
        prof = [(0, 0.3 * th), (0.04 * c, 0.75 * th), (0.2 * c, th), (0.5 * c, 0.85 * th), (c, 0.12 * th), (c, 0.0), (0.5 * c, -0.06 * th), (0.06 * c, -0.02 * th)]
        rings.append([(x, yl + py, z + pz) for py, pz in prof])
    f = skin(k, rings, color)
    for face in f:
        if face.normal.z < -0.5: face[k.col] = k.ci(under)

def an2(k):
    # --- fuselage: cowl, cabin, the long taper to the tail ---
    ST = [(-2.55, 1.28, 1.28, 0.75), (-1.9, 1.38, 1.4, 0.76), (-1.2, 1.5, 1.75, 0.9), (-0.2, 1.62, 1.92, 0.94), (2.4, 1.62, 1.9, 0.93), (4.2, 1.4, 1.62, 0.98), (6.2, 0.9, 1.15, 1.12), (8.3, 0.36, 0.7, 1.28), (9.6, 0.12, 0.42, 1.38)]
    f = skin(k, [fus_ring(y, w, h, zc) for y, w, h, zc in ST], 'green')
    for face in f:
        c = face.calc_center_median()
        if face.normal.z < -0.35: face[k.col] = k.ci('belly')
    # the cowl ring, the engine's cylinders in the mouth, the spinner's hub, exhaust, oil cooler
    k.lathe([(0.56, 0), (0.66, 0.06), (0.68, 0.3), (0.64, 0.34)], 24, 'green2', m=T((0, -2.86, 0.75)) @ RX(-math.pi / 2))
    k.lathe([(0, 0.05), (0.56, 0.05)], 24, 'black', m=T((0, -2.86, 0.75)) @ RX(-math.pi / 2))
    for i in range(9):
        a = i * 2 * math.pi / 9; k.tube(T((math.cos(a) * 0.36, -2.83, 0.75 + math.sin(a) * 0.36)) @ RX(math.pi / 2), 0.09, 0.1, 'steel', segs=8)
    k.lathe([(0, 0.0), (0.14, 0.0), (0.17, 0.12), (0.12, 0.26), (0, 0.3)], 12, 'dark', m=T((0, -2.86, 0.75)) @ RX(math.pi / 2))
    rod(k, (0.62, -2.3, 0.3), (0.72, -0.9, 0.22), 0.06, 'steel', segs=8); k.box((0, -1.9, 0.02), (0.5, 0.7, 0.22), 'green2', bevel=0.05)
    # the cockpit: a glazed greenhouse bulging past the fuselage sides, framed
    k.box((0, -1.05, 1.72), (1.5, 1.25, 0.56), 'glass', bevel=0.12)
    for y in (-1.66, -1.25, -0.82, -0.44): k.box((0, y, 1.73), (1.53, 0.035, 0.59), 'green')
    for x in (-0.5, 0, 0.5): k.box((x, -1.05, 2.005), (0.035, 1.26, 0.02), 'green')
    for sx in (-1, 1): k.box((sx * 0.755, -1.05, 1.72), (0.02, 1.26, 0.035), 'green')
    k.box((0, -1.67, 1.5), (1.2, 0.03, 0.12), 'dark')
    # cabin windows (round-cornered), the open door on the port side (x > 0 in Blender is the aircraft's left), its step
    for sx in (-1, 1):
        for i in range(4):
            y = 0.55 + i * 0.95
            if sx > 0 and 2.2 < y < 3.6: continue
            k.lathe([(0, 0), (0.2, 0), (0.22, -0.012)], 14, 'glass', m=T((sx * 0.815, y, 1.3)) @ RY(sx * math.pi / 2)); k.lathe([(0.2, 0.004), (0.24, 0.004)], 14, 'alu', m=T((sx * 0.815, y, 1.3)) @ RY(sx * math.pi / 2))
    k.box((0.8, 2.9, 0.9), (0.06, 0.86, 1.46), 'black')                                             # the dark doorway
    k.box((0.55, 2.9, 0.2), (0.5, 0.86, 0.03), 'inside'); k.box((0.3, 2.9, 0.9), (0.02, 0.9, 1.46), 'inside')
    k.box((1.2, 3.38, 0.9), (0.8, 0.045, 1.42), 'green', rot=(0, 0, -0.5), bevel=0.02)                # the door, swung open aft
    k.lathe([(0, 0), (0.17, 0)], 12, 'glass', m=T((1.2, 3.35, 1.25)) @ RZ(-0.5) @ RX(math.pi / 2))
    rod(k, (0.82, 2.55, 0.14), (1.0, 2.55, -0.1), 0.015, 'steel'); rod(k, (0.82, 3.2, 0.14), (1.0, 3.2, -0.1), 0.015, 'steel'); k.box((1.0, 2.88, -0.1), (0.2, 0.7, 0.025), 'steel')
    rod(k, (0.55, 2.5, 1.55), (0.55, 3.3, 1.55), 0.012, 'steel')                                     # the static-line cable inside
    # --- wings: the big upper wing on the roof, the shorter lower wing, I-struts and bracing wires ---
    ZU, ZL = 2.02, -0.02
    for sx in (-1, 1):
        wing(k, sx * 0.0, sx * 9.05, ZU, ZU + 0.42, 2.4, -0.55, 'green', 'belly')
        wing(k, sx * 0.78, sx * 7.05, ZL, ZL + 0.42, 2.0, -0.2, 'green', 'belly')
        # the I-strut: a broad streamlined strut near the tip of the lower wing, with its diagonal
        xs = sx * 5.6
        k.box((xs, 0.55, (ZU + ZL) / 2 + 0.42), (0.07, 0.42, ZU - ZL - 0.12), 'green2', rot=(0.12, 0, 0), bevel=0.02)
        k.box((xs, 0.2, ZU + 0.24), (0.07, 1.5, 0.06), 'green2'); k.box((xs, 0.55, ZL + 0.42), (0.07, 1.3, 0.06), 'green2')
        for (a, b) in (((sx * 0.8, 0.1, ZL + 0.25), (xs, 0.2, ZU + 0.2)), ((sx * 0.8, 1.0, ZL + 0.25), (xs, 0.9, ZU + 0.2)), ((sx * 0.6, 0.1, ZU + 0.05), (xs, 0.2, ZL + 0.5)), ((sx * 0.6, 1.0, ZU + 0.05), (xs, 0.9, ZL + 0.5))): rod(k, a, b, 0.012, 'steel', segs=4)
        # ailerons and flaps scored along the trailing edges; the red star on the fin goes on below
        k.box((sx * 4.6, 1.42, ZU + 0.25), (8.6, 0.012, 0.012), 'green2'); k.box((sx * 3.9, 1.5, ZL + 0.22), (6.0, 0.012, 0.012), 'green2')
        # main gear: a sprung V leg each side to a fat wheel
        rod(k, (sx * 0.62, -0.75, 0.05), (sx * 1.6, -0.7, -1.25), 0.07, 'green2', segs=8); rod(k, (sx * 0.3, 0.2, 0.0), (sx * 1.55, -0.6, -1.25), 0.045, 'green2', segs=8); rod(k, (sx * 0.3, -0.75, -0.3), (sx * 1.55, -0.7, -1.25), 0.03, 'steel')
        m = T((sx * 1.72, -0.7, -1.28)) @ RY(sx * math.pi / 2)
        k.lathe([(0, -0.13), (0.26, -0.13), (0.4, -0.09), (0.42, 0), (0.4, 0.09), (0.26, 0.13), (0, 0.13)], 18, 'tyre', m=m); k.lathe([(0, 0.14), (0.2, 0.135), (0.24, 0.12)], 18, 'green2', m=m)
        # tailplane halves with their bracing struts
        wing(k, sx * 0.1, sx * 3.6, 1.42, 1.42, 1.5, 8.0, 'green', 'belly', thick=0.09, n=5)
        rod(k, (sx * 0.3, 8.7, 0.95), (sx * 2.3, 8.7, 1.4), 0.025, 'green2')
    # fin and rudder: tall, round-topped, with the star; tail wheel; aerial mast and wire; pitot
    fin = [(8.0, 1.5), (8.5, 2.6), (9.1, 3.35), (9.75, 3.55), (10.25, 3.3), (10.45, 2.6), (10.4, 1.3), (9.9, 1.05)]
    bm = k.bm
    for sx in (-1, 1):
        vs = [bm.verts.new((sx * 0.05, y, z)) for y, z in fin]; face = bm.faces.new(vs if sx > 0 else list(reversed(vs))); k._faces([face], 'green')
    for i in range(len(fin)):
        (ya, za), (yb, zb) = fin[i], fin[(i + 1) % len(fin)]; rod(k, (0, ya, za), (0, yb, zb), 0.055, 'green', segs=6)
    k.box((0, 9.62, 2.3), (0.125, 0.02, 2.2), 'green2')
    for sx in (-1, 1):
        star = [(math.sin(i * math.pi / 5) * (0.32 if i % 2 == 0 else 0.13), math.cos(i * math.pi / 5) * (0.32 if i % 2 == 0 else 0.13)) for i in range(10)]
        vs = [bm.verts.new((sx * 0.062, 9.0 + a, 2.45 + b)) for a, b in star]; cen = bm.verts.new((sx * 0.064, 9.0, 2.45)); fs = []
        for i in range(10):
            tri = (cen, vs[i], vs[(i + 1) % 10]); fs.append(bm.faces.new(tri if sx > 0 else tri[::-1]))
        k._faces(fs, 'red')
        # the club's yellow band round the rear fuselage and the number on the side
        k.text('07', T((sx * 0.74, 4.9 - sx * 0.35, 0.95)) @ RZ(sx * math.pi / 2 + 0.07 * sx) @ RX(math.pi / 2), 0.55, 'white', depth=0.012)
    k.lathe([(0.52, 0), (0.6, 0.0), (0.56, 0.3), (0.5, 0.3)], 18, 'yellow', m=T((0, 5.9, 1.1)) @ RX(-math.pi / 2) @ Matrix.Diagonal((1, 1.27, 1, 1)))
    rod(k, (0, 8.2, 0.95), (0, 8.5, 0.35), 0.035, 'green2'); k.lathe([(0, -0.05), (0.13, -0.05), (0.15, 0), (0.13, 0.05), (0, 0.05)], 12, 'tyre', m=T((0, 8.55, 0.3)) @ RY(math.pi / 2))
    rod(k, (0, 0.3, 2.25), (0, 0.3, 2.95), 0.02, 'steel'); rod(k, (0, 0.3, 2.93), (0, 9.7, 3.5), 0.006, 'steel', segs=4)
    rod(k, (6.3, -0.6, ZU + 0.3), (6.3, -1.0, ZU + 0.3), 0.012, 'steel')
    return k

PROP = (0, -3.0, 0.75)   # Blender; in the game: (0, 0.75, 3.0)
def an2_prop(k):
    # origin = the hub; blades in the x-z plane (Blender), axis = y, so in the game it spins about z
    k.lathe([(0, -0.02), (0.13, 0.0), (0.15, 0.1), (0.1, 0.24), (0, 0.3)], 12, 'dark', m=RX(math.pi / 2))
    for i in range(4):
        m = RY(i * math.pi / 2)
        rings = []
        for j in range(8):
            t = j / 7; r = 0.14 + t * 1.66; w = 0.1 + 0.2 * math.sin(min(1, t * 1.25) * math.pi) ** 0.7 * (1 - 0.35 * t); th = 0.05 * (1 - 0.75 * t) + 0.008; tw = 0.9 - 0.65 * t
            c, s = math.cos(tw), math.sin(tw)
            rings.append([tuple(m @ Vector((px * c - py * s, px * s + py * c, r))) for px, py in ((-w, 0), (-w * 0.4, th), (w * 0.6, th * 0.8), (w, 0), (w * 0.4, -th * 0.5), (-w * 0.5, -th * 0.5))])
        f = skin(k, rings, 'dark')
        for face in f:
            if face.calc_center_median().length > 1.62: face[k.col] = k.ci('yellow')
    return k

def parachute(k, R=3.7, H=9.0, gores=24):
    # the canopy: a flattened dome, each gore bellied out between its lines, hem scalloped, a vent at the crown;
    # an inner skin a hair below so it is cloth from underneath too
    bm = k.bm; rows = 9; top = H; depth = 2.5
    def pt(i, j, sub, inner):
        a = 2 * math.pi * (i + sub / 4) / gores; t = j / rows; ang = 0.07 + t * 1.5                       # from near the pole down past the widest part a little
        r = R * math.sin(ang) / math.sin(1.57); z = top - depth * (1 - math.cos(ang)) / (1 - math.cos(1.57))
        belly = math.sin(sub / 4 * math.pi) * 0.13 * r * (0.3 + 0.7 * t)                                    # each gore puffs out between its seams
        scallop = -math.sin(sub / 4 * math.pi) * 0.0 + (math.sin(sub / 4 * math.pi) * 0.22 if j == rows else 0)   # the hem lifts between the lines
        r2 = (r + belly) * (0.992 if inner else 1); return (math.cos(a) * r2, math.sin(a) * r2, z + scallop - (0.02 if inner else 0))
    for inner in (False, True):
        for i in range(gores):
            col = ('orange' if i % 2 == 0 else 'cloth')
            for j in range(rows):
                for sub in range(4):
                    v = [bm.verts.new(pt(i, j, sub, inner)), bm.verts.new(pt(i, j, sub + 1, inner)), bm.verts.new(pt(i, j + 1, sub + 1, inner)), bm.verts.new(pt(i, j + 1, sub, inner))]
                    face = bm.faces.new(v if inner else list(reversed(v))); k._faces([face], col if not inner else ('cloth' if i % 2 else 'orange'))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    k.lathe([(R * 0.075, 0), (R * 0.095, 0.0), (R * 0.095, 0.03), (R * 0.075, 0.03)], gores, 'web', m=T((0, 0, top - 0.02)))   # the vent's hem band
    # rigging lines from each seam at the hem down to the two risers' links, then the risers to the harness
    hem = [Vector(pt(i, rows, 0, False)) for i in range(gores)]
    links = [Vector((0, sy * 0.22, 0.62)) for sy in (-1, 1)]
    for i, h in enumerate(hem):
        L = links[0] if h.y < 0 else links[1]; rod(k, tuple(L), tuple(h), 0.012, 'cord', segs=3)
        k.box(tuple(h), (0.07, 0.07, 0.05), 'web')
    for sy, L in zip((-1, 1), links):
        k.box((0, sy * 0.21, 0.31), (0.045, 0.012, 0.62), 'web', rot=(sy * -0.03, 0, 0)); k.box((0.05, sy * 0.21, 0.31), (0.045, 0.012, 0.62), 'web', rot=(sy * -0.03, 0.1, 0))
        k.lathe([(0.02, -0.006), (0.032, 0), (0.02, 0.006)], 8, 'steel', m=T(tuple(L)) @ RX(math.pi / 2)); k.box((0.02, sy * 0.2, 0.0), (0.09, 0.03, 0.05), 'steel', bevel=0.008)
    return k

reset(); save(an2(Kit(PAL)), 'an2')
reset(); save(an2_prop(Kit(PAL)), 'an2_prop', tex=512)
reset(); save(parachute(Kit(PAL)), 'parachute', tex=1024)
print('PROP', PROP)
