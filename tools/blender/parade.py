# Glenn's ticker-tape motorcade (New York, 1 March 1962), one GLB each, detail-baked (tools/blender/detail.py):
#   parade_car.glb         a long open 1961-style four-door convertible, top down, red leather, flags on the wings
#   sedan_60s.glb          a black four-door hardtop (the follow cars)      sedan_60s_b.glb  the same in cream and green
#   police_motorcycle.glb  a big police motorcycle: windshield, saddlebags, red lamp, siren
# Origin = the road under the middle of the car; front = -y in Blender = +z in the game; metres.
#   python3 -I tools/blender/parade.py [names]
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

def pal(body, body2, seat):
    return {
        'body': (body, 0.28, 0.35), 'body2': (body2, 0.3, 0.35), 'seat': (seat, 0.6, 0.0), 'seat2': (tuple(c * 0.7 for c in seat), 0.65, 0.0),
        'chrome': ((0.82, 0.83, 0.85), 0.12, 1.0), 'steel': ((0.5, 0.5, 0.52), 0.4, 0.9), 'black': ((0.03, 0.03, 0.035), 0.75, 0.0), 'tyre': ((0.045, 0.045, 0.05), 0.9, 0.0),
        'white': ((0.9, 0.9, 0.87), 0.6, 0.0), 'glass': ((0.10, 0.15, 0.19), 0.06, 0.2), 'lamp': ((0.95, 0.93, 0.8), 0.15, 0.3), 'red': ((0.75, 0.06, 0.05), 0.3, 0.1),
        'amber': ((0.9, 0.5, 0.08), 0.3, 0.1), 'dark': ((0.09, 0.09, 0.1), 0.6, 0.3), 'blue': ((0.05, 0.1, 0.42), 0.6, 0.0), 'wood': ((0.3, 0.18, 0.09), 0.5, 0.0),
    }
SURF = {k: 'plain' for k in ['body', 'body2', 'seat', 'seat2', 'black', 'tyre', 'white', 'glass', 'lamp', 'red', 'amber', 'blue', 'wood']}
SURF.update({'chrome': 'metal', 'steel': 'metal', 'dark': 'plain'})

def save(k, name):
    if WANT and name not in WANT: return
    tris = export_detail(k, os.path.join(OUT, name + '.glb'), SURF, tex=1024)
    print(f'MODEL {name}: {tris} triangles')

def aim(n): return Vector((0, 0, 1)).rotation_difference(Vector(n).normalized()).to_matrix().to_4x4()
def rod(k, a, b, r, color, segs=8):
    a, b = Vector(a), Vector(b); d = b - a
    k.tube(T(a) @ aim(d), r, d.length, color, segs=segs, cap=True)

def section(w, zb, zt, crown, tuck=0.0):
    """The body's outline at one place along the car, left sill round over the top to the right sill (13 points)."""
    half = [(-w * 0.86, zb), (-w + tuck * 0.5, zb + 0.09), (-w, zb + (zt - zb) * 0.55), (-w, zt - 0.07), (-w + 0.045, zt - 0.012), (-w * 0.52, zt + crown * 0.75), (0.0, zt + crown)]
    return half + [(-x, z) for x, z in reversed(half[:-1])]

def loft(k, stations, color, top=True, caps=(True, True)):
    """Skin a body through stations [(y, outline)]; top=False leaves the top open (a convertible's cabin)."""
    bm = k.bm; rings = [[bm.verts.new((x, y, z)) for x, z in pts] for y, pts in stations]; faces = []; n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n - 1):
            if not top and 3 <= i <= 8: continue
            faces.append(bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])))
        faces.append(bm.faces.new((a[n - 1], a[0], b[0], b[n - 1])))
    if caps[0]: faces.append(bm.faces.new(list(reversed(rings[0]))))
    if caps[1]: faces.append(bm.faces.new(rings[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    k._faces(faces, color)

def wheel(k, x, y, r=0.36, w=0.22, white=True):
    s = 1 if x > 0 else -1; m = T((x, y, r)) @ RY(s * math.pi / 2)
    k.lathe([(0, -w / 2), (r * 0.72, -w / 2), (r * 0.95, -w * 0.42), (r, -w * 0.2), (r, w * 0.2), (r * 0.95, w * 0.42), (r * 0.9, w / 2)], 20, 'tyre', m=m)
    if white: k.lathe([(r * 0.62, w / 2 + 0.004), (r * 0.9, w / 2 + 0.004)], 20, 'white', m=m)
    else: k.lathe([(r * 0.62, w / 2 + 0.004), (r * 0.9, w / 2 + 0.004)], 20, 'tyre', m=m)
    k.lathe([(0, w / 2 + 0.05), (r * 0.2, w / 2 + 0.045), (r * 0.5, w / 2 + 0.02), (r * 0.62, w / 2 + 0.004)], 20, 'chrome', m=m)

def arch(k, x, y, r=0.47):
    s = 1 if x > 0 else -1
    k.lathe([(0, 0), (r, 0)], 20, 'black', m=T((x + s * 0.004, y, 0.36)) @ RY(s * math.pi / 2), a0=0.0, a1=2 * math.pi)

def lamp(k, x, y, z, r, color, front=True):
    m = T((x, y, z)) @ RX(math.pi / 2 if front else -math.pi / 2)
    k.lathe([(r * 1.18, -0.02), (r * 1.18, 0.012), (r, 0.016)], 14, 'chrome', m=m)
    k.lathe([(0, 0.035), (r * 0.6, 0.03), (r, 0.014)], 14, color, m=m)

def car(k, L=5.4, W=1.0, open_top=True, roof='body2'):
    """A slab-sided early-sixties four-door. W = half width. Nose at -L/2."""
    zb, belt = 0.24, 0.94; nose, tail = -L / 2, L / 2
    cab0, cab1 = nose + 1.95, tail - 1.55                     # the cabin, from the windshield base to the back of the rear seat
    S = lambda w, zt, cr, zb2=zb: section(w, zb2, zt, cr)
    front = [(nose, S(W * 0.93, belt - 0.05, 0.0, zb + 0.1)), (nose + 0.07, S(W * 0.985, belt - 0.02, 0.012)), (nose + 0.5, S(W, belt, 0.03)), (cab0, S(W, belt + 0.01, 0.045))]
    mid = [(cab0, S(W, belt + 0.01, 0.045)), (cab1, S(W, belt + 0.01, 0.03))]
    rear = [(cab1, S(W, belt + 0.01, 0.03)), (tail - 0.5, S(W, belt - 0.01, 0.02)), (tail - 0.07, S(W * 0.985, belt - 0.04, 0.01)), (tail, S(W * 0.93, belt - 0.07, 0.0, zb + 0.1))]
    loft(k, front, 'body', caps=(True, False)); loft(k, mid, 'body', top=False, caps=(False, False)); loft(k, rear, 'body', caps=(False, True))
    # the chrome spear along the wing tops (the car's signature line), the sill strip, door seams and handles
    for sx in (-1, 1):
        k.box((sx * (W - 0.02), 0, belt - 0.0), (0.035, L - 0.16, 0.03), 'chrome')
        k.box((sx * (W + 0.004), 0, zb + 0.12), (0.012, L - 1.9, 0.05), 'chrome')
        for y in (cab0 + 0.05, (cab0 + cab1) / 2 + 0.05, cab1 - 0.1): k.box((sx * (W + 0.002), y, 0.6), (0.006, 0.012, 0.62), 'black')
        for y in ((cab0 + cab1) / 2 - 0.12, (cab0 + cab1) / 2 + 0.22): k.box((sx * (W + 0.02), y, belt - 0.16), (0.02, 0.13, 0.022), 'chrome', bevel=0.006)
        k.box((sx * (W - 0.12), nose + 0.25, belt + 0.03), (0.03, 0.34, 0.035), 'chrome', bevel=0.008)       # wing-top ornaments
    # wheels in their arches
    for y in (nose + 0.98, tail - 1.12):
        for sx in (-1, 1): arch(k, sx * (W + 0.003), y); wheel(k, sx * (W - 0.1), y)
    # the face: a full-width grille of fine bars between paired headlamps, a heavy bumper with over-riders
    k.box((0, nose - 0.012, 0.66), (W * 1.2, 0.03, 0.22), 'dark')
    for i in range(9): k.box((0, nose - 0.03, 0.57 + i * 0.023), (W * 1.2, 0.012, 0.007), 'chrome')
    for i in range(13): k.box((-W * 0.58 + i * W * 1.16 / 12, nose - 0.032, 0.66), (0.008, 0.012, 0.2), 'chrome')
    for sx in (-1, 1):
        for dx in (0.72, 0.9): lamp(k, sx * W * dx, nose - 0.012, 0.68, 0.078, 'lamp')
        lamp(k, sx * W * 0.8, nose - 0.05, 0.42, 0.04, 'amber')
        k.box((sx * W * 0.42, nose - 0.13, 0.42), (0.07, 0.07, 0.2), 'chrome', bevel=0.02)
        k.box((sx * W * 0.42, tail + 0.13, 0.44), (0.07, 0.07, 0.2), 'chrome', bevel=0.02)
        k.box((sx * (W - 0.03), nose + 0.04, 0.42), (0.12, 0.3, 0.13), 'chrome', bevel=0.03); k.box((sx * (W - 0.03), tail - 0.04, 0.44), (0.12, 0.3, 0.13), 'chrome', bevel=0.03)
        # tail lamps set in the wing ends, reversing lamps, the fuel flap
        k.box((sx * W * 0.84, tail + 0.006, 0.7), (0.2, 0.02, 0.24), 'chrome', bevel=0.01); k.box((sx * W * 0.84, tail + 0.018, 0.7), (0.15, 0.02, 0.19), 'red', bevel=0.01)
        lamp(k, sx * W * 0.55, tail + 0.0, 0.6, 0.04, 'lamp', front=False)
    k.box((0, nose - 0.1, 0.42), (W * 1.96, 0.1, 0.13), 'chrome', bevel=0.035); k.box((0, tail + 0.1, 0.44), (W * 1.96, 0.1, 0.13), 'chrome', bevel=0.035)
    k.box((0, nose - 0.155, 0.4), (0.34, 0.012, 0.11), 'white'); k.box((0, tail + 0.155, 0.42), (0.34, 0.012, 0.11), 'white')     # number plates
    k.box((0, tail - 0.75, belt + 0.035), (0.02, 1.1, 0.012), 'chrome'); k.box((0, tail + 0.004, 0.72), (0.5, 0.012, 0.035), 'chrome')   # boot-lid spine and handle
    k.box((0, nose + 0.9, belt + 0.047), (0.03, 1.5, 0.014), 'chrome'); k.box((0, nose + 0.12, belt + 0.07), (0.02, 0.16, 0.06), 'chrome', bevel=0.008)  # bonnet spine and mascot
    # under the car: a dark pan so you never see through it
    k.box((0, 0, zb + 0.02), (W * 1.7, L - 0.3, 0.04), 'black')
    for sx in (-1, 1): rod(k, (sx * W * 0.5, tail - 0.9, 0.2), (sx * W * 0.5, tail + 0.08, 0.22), 0.03, 'steel')                      # twin exhausts
    # the cabin
    fl = 0.36
    k.box((0, (cab0 + cab1) / 2, fl), (W * 1.86, cab1 - cab0, 0.04), 'dark')
    for sx in (-1, 1):
        k.box((sx * (W - 0.075), (cab0 + cab1) / 2, (fl + belt) / 2), (0.05, cab1 - cab0 - 0.02, belt - fl), 'seat2')                # door trims
        k.box((sx * (W - 0.06), (cab0 + cab1) / 2, belt + 0.012), (0.12, cab1 - cab0, 0.03), 'body', bevel=0.01)                    # door tops
        k.box((sx * (W - 0.11), (cab0 + cab1) / 2 - 0.3, 0.7), (0.03, 0.32, 0.05), 'seat', bevel=0.012)                             # armrests
    k.box((0, cab0 + 0.1, 0.8), (W * 1.86, 0.3, 0.3), 'dark', bevel=0.05)                                                           # the dash
    k.box((0, cab0 + 0.235, 0.84), (W * 1.3, 0.02, 0.1), 'chrome'); k.box((W * 0.42, cab0 + 0.246, 0.84), (0.34, 0.01, 0.07), 'black'); k.box((-W * 0.3, cab0 + 0.246, 0.84), (0.3, 0.01, 0.06), 'wood')
    k.box((0, cab1 + 0.1, 0.78), (W * 1.86, 0.3, belt - 0.5), 'body')                                                                # the bulkhead behind the rear seat
    for y, wide in ((cab0 + 1.05, 1), (cab1 - 0.42, 1)):   # two bench seats: cushion, squab, pleats
        k.box((0, y, 0.52), (W * 1.7, 0.58, 0.2), 'seat', bevel=0.05)
        k.box((0, y + 0.3, 0.8), (W * 1.7, 0.2, 0.52), 'seat', rot=(-0.2, 0, 0), bevel=0.05)
        for i in range(-5, 6):
            k.box((i * W * 0.15, y - 0.02, 0.625), (0.012, 0.5, 0.006), 'seat2'); k.box((i * W * 0.15, y + 0.2 - 0.02, 0.82), (0.012, 0.012, 0.42), 'seat2', rot=(-0.2, 0, 0))
    k.box((0, cab0 + 1.38, 0.72), (W * 1.72, 0.1, 0.56), 'seat2')                                                                    # the back of the front seat
    k.box((0, cab0 + 1.44, 0.98), (W * 1.5, 0.03, 0.03), 'chrome')                                                                   # the grab rail parade riders hold
    # steering wheel and column (left-hand drive: the driver sits at x > 0 in Blender, which is the car's left, looking toward -y)
    rod(k, (W * 0.42, cab0 + 0.2, 0.78), (W * 0.42, cab0 + 0.52, 0.94), 0.022, 'dark')
    k.lathe([(0.17, -0.012), (0.19, 0), (0.17, 0.012), (0.155, 0)], 20, 'white', m=T((W * 0.42, cab0 + 0.52, 0.94)) @ aim((0, 0.32, 0.16)))
    k.box((W * 0.42, cab0 + 0.52, 0.94), (0.33, 0.018, 0.03), 'chrome', rot=(0.46, 0, 0))
    # the windshield: a chrome frame with raked glass, quarter-light posts, the mirror; wipers
    rake = 0.52; zh = 0.46; y0 = cab0 + 0.02; top = (y0 + zh * math.tan(rake), belt + 0.03 + zh)
    def ws(x, z): return (x, y0 + (z - belt - 0.03) * math.tan(rake), z)
    for sx in (-1, 1): rod(k, ws(sx * (W - 0.05), belt + 0.02), ws(sx * (W - 0.09), belt + 0.03 + zh), 0.022, 'chrome')
    rod(k, ws(-(W - 0.09), belt + 0.03 + zh), ws(W - 0.09, belt + 0.03 + zh), 0.02, 'chrome'); rod(k, ws(-(W - 0.05), belt + 0.035), ws(W - 0.05, belt + 0.035), 0.018, 'chrome')
    k.box(((0), y0 + zh / 2 * math.tan(rake), belt + 0.03 + zh / 2), (2 * W - 0.17, 0.012, zh / math.cos(rake)), 'glass', rot=(-rake, 0, 0))
    k.box((0, top[0] + 0.05, top[1] - 0.06), (0.2, 0.02, 0.06), 'chrome', bevel=0.008)
    for sx in (-1, 1): rod(k, (sx * 0.1 - 0.5, cab0 - 0.03, belt + 0.06), (sx * 0.1 - 0.12, cab0 + 0.1, belt + 0.2), 0.008, 'chrome', segs=5)
    if open_top:
        # the hood folded down under its boot behind the rear seat; little flags on the front wings
        k.box((0, cab1 + 0.18, belt + 0.07), (W * 1.9, 0.5, 0.13), 'black', bevel=0.05)
        for sx, col in ((-1, 'blue'), (1, 'red')):
            rod(k, (sx * (W - 0.1), nose + 0.3, belt + 0.03), (sx * (W - 0.1), nose + 0.3, belt + 0.5), 0.008, 'chrome', segs=5)
            k.box((sx * (W - 0.1), nose + 0.42, belt + 0.41), (0.006, 0.24, 0.15), col); k.box((sx * (W - 0.1), nose + 0.42, belt + 0.37), (0.008, 0.24, 0.02), 'white')
    else:
        # a formal hardtop: pillars, glass all round, a flat roof with a little crown
        y1 = cab1 + 0.25; zr = belt + 0.5; ya = top[0] + 0.02
        loft(k, [(ya, section(W - 0.11, zr - 0.05, zr, 0.03)), (ya + 0.5, section(W - 0.09, zr - 0.05, zr + 0.015, 0.04)), (y1 - 0.35, section(W - 0.09, zr - 0.05, zr + 0.01, 0.04)), (y1 - 0.02, section(W - 0.1, zr - 0.06, zr - 0.02, 0.03))], roof)
        for sx in (-1, 1):
            k.box((sx * (W - 0.085), (ya + y1) / 2 + 0.02, belt + 0.25), (0.012, y1 - ya - 0.1, 0.44), 'glass')
            for y in ((cab0 + cab1) / 2 + 0.05, cab1 - 0.02): k.box((sx * (W - 0.08), y, belt + 0.25), (0.03, 0.07, 0.46), roof)
            k.box((sx * (W - 0.08), y1 - 0.17, belt + 0.24), (0.035, 0.34, 0.46), roof, rot=(0.0, 0, 0))                         # the wide rear pillar
            k.box((sx * (W - 0.078), (ya + y1) / 2, belt + 0.035), (0.02, y1 - ya, 0.02), 'chrome')
        k.box((0, y1 + 0.05, belt + 0.25), (2 * W - 0.36, 0.012, 0.5), 'glass', rot=(0.5, 0, 0))                                  # the back window
        k.box((0, 0.5 * (cab1 + y1) + 0.2, belt + 0.02), (W * 1.86, 0.5, 0.03), 'body')                                           # the parcel shelf
    return k

def motorcycle(k):
    """A big 1960s police motorcycle. Front = -y. Rider sits at about (0, 0.25, 0.78)."""
    R = 0.33
    for y in (-0.82, 0.78):
        m = T((0, y, R)) @ RY(math.pi / 2)
        k.lathe([(R * 0.62, -0.06), (R * 0.95, -0.055), (R, -0.02), (R, 0.02), (R * 0.95, 0.055), (R * 0.62, 0.06)], 22, 'tyre', m=m)
        for s in (-1, 1): k.lathe([(0.03, s * 0.05), (R * 0.2, s * 0.05), (R * 0.62, s * 0.032)], 22, 'chrome', m=m)
        k.lathe([(0, -0.08), (0.035, -0.08), (0.035, 0.08), (0, 0.08)], 10, 'steel', m=m)
    # mudguards: deep valanced arcs over each wheel
    for y, a0, a1, col in ((-0.82, 0.62, 1.32, 'white'), (0.78, 0.5, 1.42, 'body')):
        k.lathe([(R + 0.0, -0.1), (R + 0.045, -0.085), (R + 0.06, 0.0), (R + 0.045, 0.085), (R + 0.0, 0.1)], 14, col, m=T((0, y, R)) @ RY(math.pi / 2), a0=a0 * math.pi, a1=a1 * math.pi)
    # forks, headlamp, handlebars, the tall windshield with its apron
    for sx in (-1, 1):
        rod(k, (sx * 0.1, -0.82, R), (sx * 0.1, -0.52, 1.0), 0.025, 'chrome'); rod(k, (sx * 0.1, -0.52, 1.0), (sx * 0.36, -0.36, 1.08), 0.014, 'chrome'); rod(k, (sx * 0.36, -0.36, 1.08), (sx * 0.4, -0.24, 1.07), 0.02, 'black')
        lamp(k, sx * 0.19, -0.68, 0.86, 0.045, 'red')                                                                              # the pursuit lamps
    lamp(k, 0, -0.72, 0.9, 0.09, 'lamp'); k.lathe([(0, 0.16), (0.07, 0.14), (0.1, 0.02)], 14, 'chrome', m=T((0, -0.72, 0.9)) @ RX(math.pi / 2))
    k.box((0, -0.585, 1.22), (0.5, 0.012, 0.36), 'glass', rot=(0.3, 0, 0)); k.box((0, -0.53, 1.03), (0.6, 0.02, 0.07), 'chrome', rot=(0.3, 0, 0))
    k.box((0, -0.56, 0.98), (0.3, 0.012, 0.1), 'white', rot=(0.3, 0, 0))
    k.lathe([(0.04, 0), (0.07, 0.03), (0.07, 0.12), (0.03, 0.16)], 12, 'chrome', m=T((0.2, -0.6, 0.72)) @ RX(math.pi / 2))        # the siren
    # frame, engine (a V-twin: two finned barrels), tank, seat, saddlebags, pipes, stand
    rod(k, (0, -0.5, 0.95), (0, 0.1, 0.72), 0.03, 'body'); rod(k, (0, -0.5, 0.9), (0, -0.2, 0.3), 0.028, 'dark'); rod(k, (0, -0.2, 0.3), (0, 0.5, 0.3), 0.028, 'dark'); rod(k, (0, 0.5, 0.3), (0, 0.78, R), 0.025, 'dark'); rod(k, (0, 0.1, 0.72), (0, 0.78, R + 0.05), 0.025, 'dark')
    k.box((0, 0.05, 0.36), (0.3, 0.42, 0.22), 'steel', bevel=0.05)
    for ang, y in ((0.4, -0.08), (-0.4, 0.14)):
        for i in range(6): k.lathe([(0.075, 0), (0.09, 0.008), (0.075, 0.016)], 10, 'steel', m=T((0, y, 0.46)) @ RX(ang) @ T((0, 0, i * 0.03)))
        k.tube(T((0, y, 0.46)) @ RX(ang), 0.065, 0.2, 'dark', segs=10)
    k.lathe([(0.0, -0.32), (0.11, -0.28), (0.16, -0.1), (0.15, 0.12), (0.09, 0.28), (0, 0.3)], 14, 'body', m=T((0, -0.16, 0.84)) @ RX(math.pi / 2) @ Matrix.Diagonal((1, 0.75, 1, 1)))
    k.box((0, -0.16, 0.925), (0.02, 0.5, 0.01), 'chrome'); k.box((0, -0.2, 0.93), (0.16, 0.1, 0.012), 'chrome', bevel=0.004)
    k.box((0, 0.3, 0.8), (0.36, 0.44, 0.1), 'black', bevel=0.04); k.box((0, 0.5, 0.86), (0.34, 0.08, 0.12), 'black', bevel=0.03)
    for sx in (-1, 1):
        k.box((sx * 0.24, 0.78, 0.55), (0.16, 0.5, 0.3), 'white', bevel=0.04); k.box((sx * 0.24, 0.78, 0.71), (0.17, 0.52, 0.03), 'black', bevel=0.01); k.box((sx * 0.325, 0.78, 0.6), (0.006, 0.3, 0.07), 'blue')
        rod(k, (sx * 0.12, 0.1, 0.3), (sx * 0.16, 1.05, 0.26), 0.03, 'chrome'); k.tube(T((sx * 0.16, 0.8, 0.26)) @ RX(-math.pi / 2), 0.045, 0.3, 'chrome', segs=10)
        k.box((sx * 0.2, 0.0, 0.2), (0.14, 0.34, 0.025), 'steel')                                                                  # footboards
        rod(k, (sx * 0.16, 0.45, 0.7), (sx * 0.2, 1.0, 0.9), 0.012, 'chrome', segs=5)
    lamp(k, 0, 1.13, 0.6, 0.045, 'red', front=False); k.box((0, 1.11, 0.5), (0.2, 0.012, 0.1), 'white')
    rod(k, (0, 0.9, 0.74), (0, 0.98, 1.25), 0.012, 'chrome', segs=5); k.lathe([(0, 0), (0.05, 0.01), (0.05, 0.08), (0, 0.11)], 10, 'red', m=T((0, 0.98, 1.25)))   # the pole lamp
    rod(k, (-0.12, 0.2, 0.26), (-0.3, 0.26, 0.02), 0.012, 'steel', segs=5)
    return k

reset(); save(car(Kit(pal((0.03, 0.05, 0.12), (0.03, 0.05, 0.12), (0.5, 0.06, 0.05)))), 'parade_car')
reset(); save(car(Kit(pal((0.025, 0.025, 0.03), (0.025, 0.025, 0.03), (0.35, 0.33, 0.3))), L=5.2, open_top=False, roof='body2'), 'sedan_60s')
reset(); save(car(Kit(pal((0.78, 0.74, 0.6), (0.16, 0.3, 0.26), (0.2, 0.32, 0.28))), L=5.0, W=0.96, open_top=False, roof='body2'), 'sedan_60s_b')
reset(); save(motorcycle(Kit(pal((0.03, 0.05, 0.14), (0.03, 0.05, 0.14), (0.1, 0.1, 0.1)))), 'police_motorcycle')
