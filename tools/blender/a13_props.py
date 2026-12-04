# Apollo 13's props, modelled and baked in Blender (Blender x = game x, y = game -z, z up):
#
#  On Ed Smylie's table in Houston (chapter 33), each lying on z = 0 with its origin under its middle:
#   box         the cardboard box of everything the crew have on board: open, hollow, its flaps out (the +x flap
#               stands straight up, so when the box is tipped over toward +x that flap lies flat on the table)
#   lioh        one of Odyssey's square lithium hydroxide canisters (the real shape: a square can with rounded
#               corners, a screen at each end, a red band, its label). Origin: its CENTRE, the screens at +-z
#   fp_cover    a cover off the flight plan: stiff printed card with its ring holes
#   bag_flat    a folded plastic stowage bag          (the game draws anything named *bag* see-through)
#   hose_coil   a suit hose: ribbed, a red and a blue connector
#   tape_roll   a roll of grey tape, a loose end lifted
#   sock        a sock
#   mug, ashtray, papers   a coffee mug, a full ashtray, working papers with a pencil and a slide rule (the back room's table)
#  The "mailbox" the crew build in Aquarius, each part modelled where it sits on the finished thing, so every
#  part's origin is the canister's centre (put them all at one point and it is built):
#   mb_card     the flight-plan cover arched over the canister's top screen (it keeps the bag off the screen)
#   mb_bag      the plastic bag over that end and down the sides
#   mb_hose     the suit hose through the top of the bag, curving away to its red connector
#   mb_tape     the grey tape: two bands tight round the sides, the collar sealing the hose in
#  In the cabins:
#   cuecard     the problem list's clipboard: a board with a spring clip and a sheet of paper, standing in the x-z
#               plane, its face toward -y (game +z); origin: the middle of the paper's face (the game lays its own
#               printed sheet, 0.232 x 0.322, on that face)
#   lm_can      one of Aquarius's own ROUND canisters (axis z, origin its centre)
#   gauge       the case and bezel of the carbon dioxide gauge (face toward -y, origin the middle of the dial,
#               dial radius 0.064)
#   notepad     Lovell's pad (lies in the x-z plane, face toward -y; the game lays its own page 0.11 x 0.15 on it)
#
#   python3 -I tools/blender/a13_props.py            (writes models/sets/a13.glb)
#   python3 -I tools/blender/a13_props.py preview <dir>   (also renders each piece to <dir>)
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import setkit as K
from setkit import Piece, M, srgb, flat
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'a13.glb')
K.reset()
rnd = random.Random(1970)


def speck(name, c, var=0.12, scale=3.0, fine=0.1, fscale=160):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(scale, 6).outputs['Fac'], var, 'OVERLAY')
    return m.out(m.mix(col, m.noise(fscale, 2, 0.8).outputs['Fac'], fine, 'OVERLAY'))


def mesh_mat(name, hole, wire, cell=0.0052):
    """a perforated screen: dark holes in a light sheet"""
    m = M(name)
    b = m.brick(srgb(hole), srgb(hole), srgb(wire), cell, cell, 0.3)
    b.inputs['Scale'].default_value = 1.0
    sep = m.N.new('ShaderNodeSeparateXYZ'); m.link(m.obj(), sep.inputs[0])
    comb = m.N.new('ShaderNodeCombineXYZ'); m.link(sep.outputs['X'], comb.inputs['X']); m.link(sep.outputs['Y'], comb.inputs['Y'])
    m.link(comb.outputs[0], b.inputs['Vector'])
    return m.out(b.outputs['Color'])


def crinkle(name, c, hi, scale=38):
    """crumpled plastic film or foil: sharp bright creases"""
    m = M(name)
    n = m.noise(scale, 5, 0.7).outputs['Fac']
    crease = m.ramp(n, [(0.42, 0), (0.5, 1), (0.58, 0)])
    col = m.mix(m.rgb(srgb(c)), m.rgb(srgb(hi)), crease)
    return m.out(m.mix(col, m.noise(7, 4).outputs['Fac'], 0.25, 'OVERLAY'))


def card_mat(name, c, line, row=0.012):
    """printed card: faint ruled lines of type"""
    m = M(name)
    w = m.wave(1 / row * 6.283 / 6.283, 'Y', 0.0, 0)
    w.inputs['Scale'].default_value = 1 / row
    lines = m.ramp(w.outputs['Fac'], [(0.0, 0), (0.78, 0), (0.86, 1)])
    patchy = m.ramp(m.noise(55, 2, 0.5).outputs['Fac'], [(0.4, 0), (0.55, 1)])
    col = m.mix(m.rgb(srgb(c)), m.rgb(srgb(line)), m.mix(m.rgb((0, 0, 0)), lines, patchy), 'MIX')
    return m.out(m.mix(col, m.noise(4, 5).outputs['Fac'], 0.1, 'OVERLAY'))


speck('cardboard', 0xb08a5c, 0.18, 5, 0.16, 220); speck('cardboard_in', 0xc29d6e, 0.15, 5, 0.16, 220); speck('ptape', 0xcaa868, 0.1, 9, 0.05)
speck('can', 0xd9dcd6, 0.1, 8, 0.05); speck('can_rim', 0xa9adb0, 0.14, 12, 0.08); speck('alu', 0xb9bdc0, 0.14, 12, 0.08); speck('steel_dk', 0x55585c, 0.15, 12, 0.08)
mesh_mat('screen', 0x1c1d1e, 0x8f9498); flat('red', 0xb3261e, 0.1, 6); flat('blue', 0x26479c, 0.1, 6); flat('ink', 0x1d1f24, 0.06, 6); flat('label', 0xeeeadc, 0.06, 8)
card_mat('cardstock', 0xe6d9b4, 0x6f6a5e); speck('cardstock_bk', 0xddd0aa, 0.1, 6, 0.08); speck('paper', 0xf1ecdc, 0.06, 6, 0.04)
crinkle('plastic', 0xbfd3e2, 0xf6fbff); crinkle('duct', 0x8b8d90, 0xa9abae, 60); speck('duct_edge', 0x74767a, 0.1, 20, 0.1)
speck('hose', 0xd8d3c2, 0.1, 30, 0.06); speck('hose_dk', 0x9d9889, 0.1, 30, 0.06)
speck('sock', 0xe2ded2, 0.14, 14, 0.25, 420); speck('sock_cuff', 0x9a9892, 0.14, 14, 0.25, 420)
speck('mug', 0xe9e6dc, 0.06, 8, 0.04); flat('coffee', 0x2a170c, 0.1, 9); flat('yellow', 0xd9a520, 0.1, 9); card_mat('ruled', 0xf1ecdc, 0x7f93b8, 0.009); speck('ash', 0x77726c, 0.3, 60, 0.3)
speck('board', 0x5c4630, 0.2, 9, 0.12); speck('black', 0x17181a, 0.1, 8, 0.05); speck('panel_grey', 0x6f7475, 0.1, 9, 0.06)


# ---------------- shapes ----------------
def rrect(w, d, rad, n=4):
    """a rounded rectangle's outline, anticlockwise from +x"""
    pts = []
    for cx, cy, a0 in ((w / 2 - rad, d / 2 - rad, 0), (-w / 2 + rad, d / 2 - rad, 90), (-w / 2 + rad, -d / 2 + rad, 180), (w / 2 - rad, -d / 2 + rad, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    return pts


def smooth_since(p, n0):
    """round things: every face added since there were n0 faces is shaded smooth"""
    p.bm.faces.ensure_lookup_table()
    for f in list(p.bm.faces)[n0:]: f.smooth = True


def loft(p, rings, mat, cap0=None, cap1=None, mats=None, smooth=False):
    """rings: lists of points (same count), joined ring to ring; cap0 / cap1: material to close an end with"""
    n = len(rings[0])
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            f = p.poly([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], mats[k] if mats else mat); f.smooth = smooth
    if cap0: p.poly(rings[0][::-1], cap0)
    if cap1: p.poly(rings[-1], cap1)


def ring(outline, z, s=1.0, jit=0.0):
    return [(x * s + (rnd.random() - 0.5) * jit, y * s + (rnd.random() - 0.5) * jit, z + (rnd.random() - 0.5) * jit) for (x, y) in outline]


def spline(pts, n):
    """Catmull-Rom through pts, n samples"""
    P = [Vector(q) for q in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []
    segs = len(P) - 3
    for s in range(n + 1):
        t = s / n * segs; i = min(int(t), segs - 1); u = t - i
        a, b, c, d = P[i], P[i + 1], P[i + 2], P[i + 3]
        out.append(0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3))
    return out


def sweep(p, path, rad, mat, segs=8, squash=(1, 1), cap=True, mats=None, up=Vector((0, 0, 1)), smooth=True):
    """a tube along a path; rad(i) its radius at sample i; squash: (sideways, up-down) scale of the section"""
    rings = []; n = len(path)
    for i, c in enumerate(path):
        t = (path[min(i + 1, n - 1)] - path[max(i - 1, 0)]).normalized()
        u = t.cross(up); u = u.normalized() if u.length > 1e-4 else Vector((1, 0, 0)); v = u.cross(t)
        r = rad(i) if callable(rad) else rad
        rings.append([tuple(c + (u * math.cos(2 * math.pi * k / segs) * squash[0] + v * math.sin(2 * math.pi * k / segs) * squash[1]) * r) for k in range(segs)])
    loft(p, rings, mat, mat if cap else None, mat if cap else None, mats=mats, smooth=smooth)
    return rings


def text(p, s, at, size, mat, right=(1, 0, 0), up=(0, 1, 0), depth=0.0005, align='CENTER'):
    """flat lettering lying in the plane (right, up) at `at`, lifted `depth` off it"""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = align; cu.resolution_u = 1
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
    tmp = bmesh.new(); tmp.from_mesh(me); bmesh.ops.triangulate(tmp, faces=tmp.faces)
    R, U = Vector(right), Vector(up); N = R.cross(U); A = Vector(at)
    for f in tmp.faces:
        pts = [tuple(A + R * v.co.x + U * v.co.y + N * depth) for v in f.verts]
        try: p.poly(pts, mat)
        except Exception: pass
    tmp.free(); ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)


def slab(p, c, s, mat, top=None, rot=0.0):
    p.box(c, s, mat, rot=rot, top=top, bottom=True)


def ribbed(i, r, every=2, deep=0.0028): return r + (deep if i % every == 0 else 0)


def connector(p, a, d, col):
    """a suit-hose connector at point a, pointing along d: the anodised barrel, its locking ring, the open mouth"""
    d = Vector(d).normalized(); a = Vector(a)
    p.cyl(tuple(a), 0.0215, 0.012, 'alu', segs=12, axis=tuple(d)); p.cyl(tuple(a + d * 0.012), 0.024, 0.03, col, segs=12, axis=tuple(d))
    p.cyl(tuple(a + d * 0.042), 0.027, 0.01, 'alu', segs=12, axis=tuple(d)); p.cyl(tuple(a + d * 0.052), 0.02, 0.014, 'alu', segs=12, axis=tuple(d))
    p.cyl(tuple(a + d * 0.0662), 0.015, 0.0004, 'black', segs=12, axis=tuple(d))


# ---------------- the table's things ----------------
def box():
    p = Piece('box', 'a'); W, D, H, t = 0.46, 0.34, 0.28, 0.007
    out = [(-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, D / 2), (-W / 2, D / 2)]; inn = [(x * (1 - 2 * t / W), y * (1 - 2 * t / D)) for (x, y) in out]
    for i in range(4):
        j = (i + 1) % 4
        p.poly([(*out[i], 0), (*out[j], 0), (*out[j], H), (*out[i], H)], 'cardboard')
        p.poly([(*inn[j], t), (*inn[i], t), (*inn[i], H), (*inn[j], H)], 'cardboard_in')
        p.poly([(*out[i], H), (*out[j], H), (*inn[j], H), (*inn[i], H)], 'cardboard_in')
    p.poly([(*q, t) for q in inn], 'cardboard_in'); p.poly([(*q, 0) for q in out][::-1], 'cardboard')
    # the flaps: +x straight up; -x folded back and down; the two long ones splayed out
    def flap(a, b, L, ang, outward):
        a, b = Vector(a), Vector(b); o = Vector(outward); d = (Vector((0, 0, 1)) * math.cos(ang) + o * math.sin(ang)) * L
        n = (b - a).cross(d).normalized() * t * 0.5
        q = [a, b, b + d, a + d]
        p.poly([tuple(v + n) for v in q], 'cardboard_in'); p.poly([tuple(v - n) for v in q][::-1], 'cardboard')
        for i in range(1, 4):
            j = (i + 1) % 4; p.poly([tuple(q[i] + n), tuple(q[i] - n), tuple(q[j] - n), tuple(q[j] + n)], 'cardboard_in')
    flap((W / 2 - t / 2, -D / 2, H), (W / 2 - t / 2, D / 2, H), D / 2, 0.0, (1, 0, 0))
    flap((-W / 2 + t / 2, D / 2, H), (-W / 2 + t / 2, -D / 2, H), D / 2, 2.2, (-1, 0, 0))
    flap((W / 2, D / 2 - t / 2, H), (-W / 2, D / 2 - t / 2, H), D / 2, 1.9, (0, 1, 0))
    flap((-W / 2, -D / 2 + t / 2, H), (W / 2, -D / 2 + t / 2, H), D / 2, 1.3, (0, -1, 0))
    # packing tape down the seam of each side, the stowage label on the front
    p.box((0, -D / 2 - 0.0006, 0), (0.05, 0.0012, 0.1), 'ptape', bottom=True); p.box((0, D / 2 + 0.0006, 0), (0.05, 0.0012, 0.1), 'ptape', bottom=True)
    p.box((0, -D / 2 - 0.0008, 0.12), (0.2, 0.0016, 0.1), 'label', bottom=True)
    text(p, 'APOLLO 13', (0, -D / 2 - 0.0017, 0.182), 0.026, 'ink', (1, 0, 0), (0, 0, 1))
    text(p, 'CREW STOWAGE', (0, -D / 2 - 0.0017, 0.148), 0.02, 'ink', (1, 0, 0), (0, 0, 1))
    p.box((0, -D / 2 - 0.0017, 0.128), (0.17, 0.0004, 0.008), 'red', bottom=True)
    return p


def canister(p, lab=True):
    """Odyssey's square canister, centre at the origin, the screens at +-z"""
    S, H, rad = 0.184, 0.127, 0.022
    o = rrect(S, S, rad); h = H / 2
    loft(p, [ring(o, -h + 0.008), ring(o, h - 0.008)], 'can', smooth=True)
    for sg in (-1, 1):                               # the rolled rim at each end, the screen set in it under its two bars
        z0, z1 = sg * (h - 0.008), sg * h
        rr = [ring(o, z0), ring(o, z0, 1.022), ring(o, z1, 1.022), ring(o, z1, 0.9), ring(o, z1 - sg * 0.005, 0.9)]
        if sg < 0: rr = [r[::-1] for r in rr]
        loft(p, rr, 'can_rim')
        face = ring(o, z1 - sg * 0.005, 0.9); p.poly(face if sg > 0 else face[::-1], 'screen')
        for a in (0, math.pi / 2):
            p.box((0, 0, min(z1, z1 - sg * 0.005)), (S * 0.9, 0.012, 0.005), 'can_rim', rot=a, bottom=True)
        p.cyl((0, 0, min(z1, z1 - sg * 0.0055)), 0.017, 0.0055, 'can_rim', segs=10)
    loft(p, [ring(o, h - 0.034, 1.004), ring(o, h - 0.022, 1.004)], 'red')
    if lab:
        y = -S / 2 - 0.0007
        p.box((0, y, -0.04), (0.11, 0.0014, 0.052), 'label', bottom=True)
        text(p, 'LiOH', (0, y - 0.0008, -0.013), 0.021, 'ink', (1, 0, 0), (0, 0, 1)); text(p, 'CANISTER', (0, y - 0.0008, -0.033), 0.011, 'ink', (1, 0, 0), (0, 0, 1))
        for sx in (-1, 1): p.cyl((sx * 0.062, 0, -0.03), 0.004, 0.012, 'alu', segs=6, axis=(0, 1, 0))
    return S, H, o


def lioh():
    p = Piece('lioh', 'a'); canister(p); return p


def fp_cover():
    p = Piece('fp_cover', 'a'); W, D, t = 0.21, 0.27, 0.003
    slab(p, (0, 0, 0), (W, D, t), 'cardstock_bk', top='cardstock')
    text(p, 'APOLLO 13', (0.012, 0.07, t), 0.024, 'ink'); text(p, 'FLIGHT PLAN', (0.012, 0.035, t), 0.02, 'ink')
    p.box((0.012, 0.022, t), (0.15, 0.003, 0.0005), 'ink'); p.box((0.012, 0.1, t), (0.15, 0.003, 0.0005), 'ink')
    text(p, 'AS-508 / CSM-109 / LM-7', (0.012, -0.1, t), 0.0085, 'ink')
    p.box((0.05, -0.02, t), (0.06, 0.03, 0.0005), 'blue')
    for y in (-0.085, 0, 0.085): p.cyl((-W / 2 + 0.014, y, t), 0.0045, 0.0005, 'black', segs=10)
    return p


def bag_flat():
    p = Piece('bag_flat', 'a'); W, D, nx, ny = 0.27, 0.2, 9, 7; top = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            u, v = i / nx, j / ny; edge = min(u, 1 - u, v, 1 - v)
            z = 0.002 + (0.012 * min(1, edge * 6) * (0.4 + 0.6 * rnd.random()) if edge > 0 else 0)
            row.append(((u - 0.5) * W + (rnd.random() - 0.5) * 0.006, (v - 0.5) * D + (rnd.random() - 0.5) * 0.006, z))
        top.append(row)
    for j in range(ny):
        for i in range(nx): p.poly([top[j][i], top[j][i + 1], top[j + 1][i + 1], top[j + 1][i]], 'plastic')
    p.poly([(-W / 2, -D / 2, 0.0005), (-W / 2, D / 2, 0.0005), (W / 2, D / 2, 0.0005), (W / 2, -D / 2, 0.0005)], 'plastic')
    p.box((0, D / 2 - 0.012, 0.0125), (W * 0.96, 0.008, 0.0012), 'blue')     # its zip strip
    return p


def hose_coil():
    p = Piece('hose_coil', 'a'); r = 0.017
    path = spline([(-0.2, -0.05, r), (-0.1, 0.03, r), (0.02, 0.05, r), (0.1, -0.02, r), (0.17, -0.07, r), (0.24, -0.02, r)], 64)
    sweep(p, path, lambda i: ribbed(i, r - 0.0028), 'hose', segs=8, cap=False, mats=['hose' if i % 2 else 'hose_dk' for i in range(64)])
    connector(p, path[0], path[0] - path[1], 'red'); connector(p, path[-1], path[-1] - path[-2], 'blue')
    return p


def tape_roll():
    p = Piece('tape_roll', 'a'); r0, r1, w = 0.038, 0.057, 0.048
    p.lathe((0, 0, 0), [(r1, 0), (r1, w)], 'duct', segs=24); p.lathe((0, 0, 0), [(r0, w), (r0, 0)], 'cardboard', segs=24); smooth_since(p, 0)
    p.lathe((0, 0, 0), [(r0, 0), (r1, 0)], 'duct_edge', segs=24); p.lathe((0, 0, 0), [(r1, w), (r0, w)], 'duct_edge', segs=24)
    # the loose end, lifted off the roll
    q = [(r1 * math.cos(a) + d * math.cos(a), r1 * math.sin(a) + d * math.sin(a)) for (a, d) in ((0.0, 0.0), (0.25, 0.004), (0.5, 0.014), (0.72, 0.03))]
    for i in range(3):
        p.poly([(*q[i], 0), (*q[i + 1], 0), (*q[i + 1], w), (*q[i], w)], 'duct'); p.poly([(*q[i], w), (*q[i + 1], w), (*q[i + 1], 0), (*q[i], 0)], 'duct_edge')
    return p


def sock():
    """a crew sock lying on its side: ribbed cuff, leg, heel, foot, toe (grey heel and toe)"""
    p = Piece('sock', 'a'); h = 0.0125; N = 44
    path = spline([(-0.16, 0.012, h), (-0.09, 0.004, h), (-0.03, 0.0, h), (0.012, 0.012, h), (0.035, 0.05, h), (0.05, 0.1, h), (0.058, 0.145, h)], N)
    def rad(i):
        t = i / N
        r = 0.034 + 0.004 * math.sin(t * 3.0)
        if t < 0.14: r *= 1.05 + (0.035 if i % 2 else 0)            # the ribbed cuff
        if 0.5 < t < 0.68: r *= 1 + 0.16 * math.sin((t - 0.5) / 0.18 * math.pi)   # the heel
        if t > 0.88: r *= math.sqrt(max(0.03, 1 - ((t - 0.88) / 0.12) ** 2))        # the toe
        return r
    mats = ['sock_cuff' if (i < 6 and i % 2 == 0) or i > N - 6 or 23 <= i <= 28 else 'sock' for i in range(N)]
    sweep(p, path, rad, 'sock', segs=12, squash=(1, 0.34), cap=True, mats=mats)
    return p


def mug():
    p = Piece('mug', 'a'); r, h = 0.04, 0.092
    p.lathe((0, 0, 0), [(0.0, 0.0), (r * 0.86, 0.0), (r, 0.006), (r, h), (r - 0.004, h), (r - 0.004, 0.012)], 'mug', segs=18); smooth_since(p, 0)
    n0 = len(p.bm.faces); p.lathe((0, 0, 0), [(r - 0.004, h - 0.016), (0.0, h - 0.016)], 'coffee', segs=18)
    path = [Vector((r - 0.003 + 0.03 * math.sin(a), 0, 0.048 + 0.03 * math.cos(a))) for a in [math.pi * i / 10 for i in range(11)]]
    sweep(p, path, 0.0055, 'mug', segs=6, cap=False, up=Vector((0, 1, 0)))
    return p


def ashtray():
    p = Piece('ashtray', 'a'); r = 0.062
    p.lathe((0, 0, 0), [(0.0, 0.0), (r * 0.9, 0.0), (r, 0.008), (r, 0.026), (r - 0.007, 0.026), (r - 0.012, 0.008), (0.0, 0.007)], 'steel_dk', segs=18); smooth_since(p, 0)
    p.lathe((0, 0, 0), [(r - 0.016, 0.0085), (0.0, 0.0105)], 'ash', segs=10)
    for (a, rr) in ((0.4, 0.03), (2.2, 0.036), (3.9, 0.02)):
        c = Vector((math.cos(a) * rr, math.sin(a) * rr, 0.013)); d = Vector((math.cos(a + 0.7), math.sin(a + 0.7), 0.28)).normalized()
        p.cyl(tuple(c), 0.004, 0.03, 'label', segs=6, axis=tuple(d)); p.cyl(tuple(c + d * 0.03), 0.004, 0.012, 'cardboard', segs=6, axis=tuple(d))
    return p


def papers():
    """working papers: three ruled sheets fanned out, a yellow pencil across them, a slide rule beside"""
    p = Piece('papers', 'a')
    for i, (x, y, a) in enumerate(((0.0, 0.0, 0.0), (0.02, 0.012, 0.16), (-0.015, 0.02, -0.12))):
        p.box((x, y, 0.0006 * i), (0.21, 0.28, 0.0006), 'ruled', rot=a, bottom=(i == 0), top='ruled')
    p.cyl((-0.07, -0.06, 0.006), 0.0036, 0.15, 'yellow', segs=6, axis=(0.9, 0.44, 0)); p.cyl((-0.07 + 0.9 * 0.15 / 1.0017, -0.06 + 0.44 * 0.15 / 1.0017, 0.006), 0.0036, 0.012, 'cardboard', segs=6, axis=(0.9, 0.44, 0), r2=0.0006)
    p.cyl((-0.07 - 0.9 * 0.012, -0.06 - 0.44 * 0.012, 0.006), 0.0038, 0.012, 'red', segs=6, axis=(0.9, 0.44, 0))
    # the slide rule
    p.box((0.2, 0.0, 0), (0.045, 0.3, 0.006), 'label', rot=0.1, bottom=True); p.box((0.2 + 0.006, 0.05, 0.006), (0.016, 0.3, 0.002), 'paper', rot=0.1)
    p.box((0.2 - 0.004, -0.04, 0.006), (0.052, 0.03, 0.004), 'plastic', rot=0.1); p.box((0.2 - 0.004, -0.04, 0.0101), (0.0012, 0.03, 0.0004), 'red', rot=0.1)
    for k in range(14): p.box((0.2 - 0.016 + 0.014 * math.sin(0.1), -0.13 + k * 0.02, 0.006), (0.008, 0.0012, 0.0004), 'ink', rot=0.1)
    return p


# ---------------- the mailbox's parts (all about the canister's centre) ----------------
S_, H_ = 0.184, 0.127


def mb_card():
    p = Piece('mb_card', 'a'); w, half, rise, n, t = 0.15, S_ / 2 - 0.004, 0.05, 12, 0.002
    top = []; z0 = H_ / 2
    for i in range(n + 1):
        u = i / n; x = -half + 2 * half * u; z = z0 + rise * math.sin(math.pi * u) ** 0.8 + 0.002
        top.append((x, z))
    for i in range(n):
        (x0, a), (x1, b) = top[i], top[i + 1]
        p.poly([(x0, -w / 2, a + t), (x1, -w / 2, b + t), (x1, w / 2, b + t), (x0, w / 2, a + t)], 'cardstock')
        p.poly([(x0, -w / 2, a), (x0, w / 2, a), (x1, w / 2, b), (x1, -w / 2, b)], 'cardstock_bk')
        for sy in (-1, 1): p.poly([(x0, sy * w / 2, a), (x1, sy * w / 2, b), (x1, sy * w / 2, b + t), (x0, sy * w / 2, a + t)][::sy], 'cardstock_bk')
    # its two ends folded down the canister's sides
    for sx in (-1, 1):
        x = sx * (S_ / 2 + 0.003)
        p.poly([(x, -w / 2, z0 + 0.004), (x, w / 2, z0 + 0.004), (x, w / 2, z0 - 0.04), (x, -w / 2, z0 - 0.04)][::sx], 'cardstock')
        p.poly([(sx * half, -w / 2, z0 + 0.004), (sx * half, w / 2, z0 + 0.004), (x, w / 2, z0 + 0.004), (x, -w / 2, z0 + 0.004)][::-sx], 'cardstock')
    return p


def mb_bag():
    p = Piece('mb_bag', 'a'); o = rrect(S_, S_, 0.022, 5); h = H_ / 2
    prof = [(1.115, -0.028, 0.004), (1.105, 0.0, 0.004), (1.1, 0.03, 0.005), (1.11, h + 0.004, 0.005), (1.04, h + 0.03, 0.007), (0.86, h + 0.052, 0.007), (0.6, h + 0.066, 0.006), (0.34, h + 0.074, 0.004), (0.19, h + 0.078, 0.002)]
    rings = [ring(o, z, s, j) for (s, z, j) in prof]
    rings[0] = [(x, y, z - rnd.random() * 0.02) for (x, y, z) in rings[0]]
    loft(p, rings, 'plastic', smooth=True)
    return p


HOSE = [(0, 0, H_ / 2 + 0.07), (0, 0, H_ / 2 + 0.13), (0.05, -0.012, H_ / 2 + 0.2), (0.15, -0.035, H_ / 2 + 0.215), (0.25, -0.06, H_ / 2 + 0.17), (0.31, -0.08, H_ / 2 + 0.08), (0.335, -0.095, H_ / 2 - 0.03)]


def mb_hose():
    p = Piece('mb_hose', 'a'); r = 0.017
    path = spline(HOSE, 72)
    sweep(p, path, lambda i: ribbed(i, r - 0.0028), 'hose', segs=8, cap=False, mats=['hose' if i % 2 else 'hose_dk' for i in range(72)])
    connector(p, path[-1], path[-1] - path[-2], 'red')
    return p


def mb_tape():
    p = Piece('mb_tape', 'a'); o = rrect(S_, S_, 0.022, 5); h = H_ / 2
    for (z, wd) in ((-0.012, 0.046), (0.036, 0.046)):          # two bands, real tight, round the sides
        loft(p, [ring(o, z - wd / 2, 1.122, 0.0015), ring(o, z, 1.126, 0.0015), ring(o, z + wd / 2, 1.122, 0.0015)], 'duct', smooth=True)
    # the collar that seals the hose into the bag, and two strips over the top holding the arch
    p.lathe((0, 0, 0), [(0.05, h + 0.071), (0.034, h + 0.079), (0.0215, h + 0.088), (0.0205, h + 0.118)], 'duct', segs=12)
    for a in (0.5, 2.3):
        ca, sa = math.cos(a), math.sin(a); wd = 0.022; pts = []
        for (s, z) in ((1.12, 0.062), (1.11, h + 0.006), (1.04, h + 0.032), (0.86, h + 0.054), (0.6, h + 0.068), (0.34, h + 0.076), (0.2, h + 0.081)):
            rr = S_ / 2 * s; pts.append((ca * rr, sa * rr, z + 0.0015))
        for sg in (1, -1):
            q = [(sg * x, sg * y, z) for (x, y, z) in pts]
            for i in range(len(q) - 1):
                a0, a1 = Vector(q[i]), Vector(q[i + 1]); sd = Vector((-sa, ca, 0)) * wd
                p.poly([tuple(a0 - sd), tuple(a0 + sd), tuple(a1 + sd), tuple(a1 - sd)][::sg], 'duct')
    return p


# ---------------- in the cabins ----------------
def cuecard():
    p = Piece('cuecard', 'a'); W, Hh, t = 0.26, 0.37, 0.006
    # the board (behind the paper, +y), the paper, the clip at the top with its lever and rivets, a pencil on a cord
    p.box((0, 0.002 + t / 2, -Hh / 2 - 0.004), (W, t, Hh), 'board', bottom=True)
    p.box((0, 0.001, -0.322 / 2), (0.232, 0.002, 0.322), 'paper', bottom=True)
    zt = Hh / 2 - 0.03
    p.box((0, -0.004, zt), (0.12, 0.012, 0.03), 'alu', bottom=True)
    q = [(-0.011, zt + 0.004), (-0.02, zt + 0.02), (-0.016, zt + 0.045), (-0.006, zt + 0.06)]
    for i in range(3):
        (y0, z0), (y1, z1) = q[i], q[i + 1]
        p.poly([(-0.045, y0, z0), (0.045, y0, z0), (0.045, y1, z1), (-0.045, y1, z1)][::-1], 'alu'); p.poly([(-0.045, y0 + 0.002, z0), (0.045, y0 + 0.002, z0), (0.045, y1 + 0.002, z1), (-0.045, y1 + 0.002, z1)], 'steel_dk')
    p.cyl((-0.062, -0.004, zt + 0.028), 0.006, 0.124, 'steel_dk', segs=8, axis='X')
    for sx in (-1, 1): p.cyl((sx * 0.045, -0.0105, zt + 0.012), 0.005, 0.002, 'steel_dk', segs=8, axis=(0, -1, 0))
    p.box((0, -0.002, -Hh / 2 - 0.004), (W, 0.01, 0.012), 'alu', bottom=True)
    for sx in (-1, 1): p.box((sx * (W / 2 - 0.02), 0.01, 0), (0.03, 0.006, 0.05), 'black', bottom=True)   # the Velcro that holds it to the wall
    path = spline([(W / 2 - 0.006, -0.004, zt), (W / 2 + 0.03, -0.01, zt - 0.1), (W / 2 + 0.015, -0.008, zt - 0.2), (W / 2 + 0.012, -0.006, zt - 0.25)], 14)
    sweep(p, path, 0.0012, 'ink', segs=4, cap=False)
    p.cyl((W / 2 + 0.012, -0.006, zt - 0.37), 0.0042, 0.12, 'red', segs=6); p.cyl((W / 2 + 0.012, -0.006, zt - 0.385), 0.0005, 0.015, 'ink', segs=6, r2=0.0042)
    return p


def lm_can():
    p = Piece('lm_can', 'a'); r, h = 0.092, 0.28
    p.lathe((0, 0, -h / 2), [(0.0, 0.0), (r * 0.82, 0.0), (r, 0.012), (r, 0.03)], 'can_rim', segs=20)
    p.lathe((0, 0, -h / 2), [(r, 0.03), (r, 0.075)], 'screen', segs=20)
    p.lathe((0, 0, -h / 2), [(r, 0.075), (r + 0.003, 0.08), (r + 0.003, h - 0.08), (r, h - 0.075)], 'can', segs=20)
    p.lathe((0, 0, -h / 2), [(r, h - 0.075), (r, h - 0.03)], 'screen', segs=20)
    p.lathe((0, 0, -h / 2), [(r, h - 0.03), (r, h - 0.012), (r * 0.82, h), (0.03, h), (0.0, h)], 'can_rim', segs=20)
    loft(p, [[(math.cos(i * math.pi / 10) * (r + 0.0035), math.sin(i * math.pi / 10) * (r + 0.0035), z) for i in range(20)] for z in (0.02, 0.034)], 'blue'); smooth_since(p, 0)
    # the handle across its top
    for sx in (-1, 1): p.cyl((sx * 0.045, 0, h / 2), 0.006, 0.03, 'alu', segs=6)
    p.cyl((-0.051, 0, h / 2 + 0.03), 0.006, 0.102, 'alu', segs=6, axis='X')
    return p


def gauge():
    p = Piece('gauge', 'a'); S = 0.172
    p.box((0, 0.012, -S / 2), (S, 0.02, S), 'panel_grey', bottom=True)
    # the bezel: a ring standing out toward -y round the dial (radius 0.064), a recess behind the glass
    seg = 28; rs = [(0.086, 0.002), (0.082, -0.01), (0.07, -0.012), (0.066, -0.004), (0.0645, 0.0)]
    rings = [[(r * math.cos(2 * math.pi * i / seg), y, r * math.sin(2 * math.pi * i / seg)) for i in range(seg)] for (r, y) in rs]
    loft(p, [r[::-1] for r in rings], 'black')
    for sx in (-1, 1):
        for sz in (-1, 1): p.cyl((sx * 0.072, 0.002, sz * 0.072), 0.006, 0.004, 'alu', segs=8, axis=(0, -1, 0))
    p.box((0, -0.001, -0.086 - 0.02), (0.07, 0.003, 0.016), 'label', bottom=True)
    text(p, 'CO2 PP  mm Hg', (0, -0.0028, -0.086 - 0.016), 0.0075, 'ink', (1, 0, 0), (0, 0, 1))
    return p


def notepad():
    p = Piece('notepad', 'a'); W, Hh = 0.12, 0.165
    p.box((0, 0.005, -Hh / 2), (W, 0.008, Hh), 'paper', bottom=True, sides=['paper', 'label', 'cardboard', 'label'])
    p.box((0, 0.0095, -Hh / 2), (W + 0.002, 0.0015, Hh + 0.002), 'cardboard', bottom=True)
    for i in range(9):                               # the wire binding along the top
        x = -W / 2 + 0.012 + i * (W - 0.024) / 8
        for k in range(6):
            a0, a1 = k * math.pi / 3, (k + 1) * math.pi / 3
            c = Vector((x, 0.005, Hh / 2 - 0.004)); f = lambda a: tuple(c + Vector((0, math.cos(a) * 0.007, math.sin(a) * 0.007)))
            p.poly([f(a0), f(a1), tuple(Vector(f(a1)) + Vector((0.0025, 0, 0))), tuple(Vector(f(a0)) + Vector((0.0025, 0, 0)))], 'alu')
    return p


pieces = [box(), lioh(), fp_cover(), bag_flat(), hose_coil(), tape_roll(), sock(), mug(), ashtray(), papers(), mb_card(), mb_bag(), mb_hose(), mb_tape(), cuecard(), lm_can(), gauge(), notepad()]
if 'preview' in sys.argv:
    pv = sys.argv[sys.argv.index('preview') + 1]
else: pv = None
tris = K.bake_export(pieces, OUT, {'a': 2048}, samples=24, ao_strength=0.75, saturation=1.05, gain=1.0)
