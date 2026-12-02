# The recovery forces for every splashdown (js/era3/recovery.js), modelled and baked in Blender.
# Blender axes: x = game x, y = game -z (the helicopter's nose points +y), z up.
#   sea_king      Sikorsky SH-3D Sea King, "Helicopter 66" of HS-4: the boat hull with its keel and step, white over
#                 grey, the glazed cockpit (frames, panel, two seats and their pilots), the engines' house with the
#                 twin intakes and exhausts, the open cargo door on the right with the rescue hoist over it and the
#                 cabin inside, sponsons with floats, struts and twin wheels, tail boom, pylon, stabiliser, tail wheel,
#                 NAVY, 66, HS-4, the star and bar, the tail band. Wheels stand on z = 0.
#   sk_glass      its cockpit glazing (the game makes it see-through)
#   sk_hub        the main rotor's head (origin: the middle of the head; the game spins it)
#   sk_blades     the five main blades, drooping as they do when stopped (same origin)
#   sk_tail       the five-blade tail rotor (origin: its hub; it turns round x)
#   sea_king_far  the whole machine in about 1,500 triangles (LOD)
#   collar        the swimmers' flotation collar round the Command Module (the capsule's own frame: origin the middle
#                 of its widest ring, as in tools/blender/apollo_cm.py)
#   raft          a seven-man rubber raft (origin: its middle, on the waterline; long axis y)
#   net           the Billy Pugh rescue net (origin: the middle of its floor; it hangs from its top ring, 1.86 m up)
#   python3 -I tools/blender/recovery.py              (writes models/sets/recovery.glb)
#   python3 -I tools/blender/recovery.py preview dir  (quick renders, no bake)
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy, bmesh
import setkit as K
from setkit import Piece, M, MAT, srgb
from mathutils import Vector

OUT = os.path.join(HERE, '..', '..', 'models', 'sets', 'recovery.glb')
PREVIEW = 'preview' in sys.argv
K.reset()
V = Vector
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


# ---------------- materials ----------------
def paint(name, c, var=0.1, grime=0.0, panels=0.0, scale=3.0, rough=0.6):
    """painted metal: a little mottling, panel lines (rows along the hull), grime streaks running down"""
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(scale, 6).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(38, 3, 0.7).outputs['Fac'], 0.06, 'OVERLAY')
    if panels:
        sep = m.N.new('ShaderNodeSeparateXYZ'); m.link(m.obj(), sep.inputs[0])
        comb = m.N.new('ShaderNodeCombineXYZ'); m.link(sep.outputs['Y'], comb.inputs['X']); m.link(sep.outputs['Z'], comb.inputs['Y'])
        b = m.brick((1, 1, 1), (0.97, 0.97, 0.97), (0.0, 0.0, 0.0), 0.62, 1.3, 0.007, vec=comb.outputs[0])
        col = m.mix(col, m.rgb(srgb(0x3a3d40)), m.ramp(b.outputs['Color'], [(0.0, panels), (0.5, 0.0)]))
    if grime:
        g = m.N.new('ShaderNodeMapping'); g.inputs['Scale'].default_value = (9, 9, 0.6); m.link(m.obj(), g.inputs['Vector'])
        col = m.mix(col, m.rgb(srgb(0x4a4640)), m.ramp(m.noise(1.0, 5, 0.7, vec=g.outputs[0]).outputs['Fac'], [(0.52, 0), (0.8, grime)]))
    m.out(col, rough)


def rubber(name, c, c2):
    """inflated rubberised cloth: weave speckle, faded and salt-streaked patches"""
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.rgb(srgb(c2)), m.ramp(m.noise(1.3, 5, 0.6).outputs['Fac'], [(0.35, 0), (0.75, 1)]))
    col = m.mix(col, m.noise(90, 2, 0.5).outputs['Fac'], 0.1, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0xf4ead8)), m.ramp(m.noise(4.0, 6, 0.8).outputs['Fac'], [(0.66, 0), (0.9, 0.22)]))
    m.out(col, 0.8)


paint('white', 0xe9e8e1, 0.07, 0.2, 0.22); paint('grey', 0x7f888e, 0.09, 0.3, 0.3); paint('white_p', 0xeceae2, 0.06, 0.1)
paint('grey_p', 0x7f888e, 0.1, 0.15); paint('grey_dk', 0x4e5458, 0.14, 0.2); paint('black', 0x17191b, 0.1); paint('ink', 0x101214, 0.04)
paint('glass', 0x18242c, 0.08); paint('red', 0xb3261e, 0.08); paint('blue', 0x1b2c52, 0.06); paint('star', 0xf2f1ec, 0.03)
paint('yellow', 0xe2b21c, 0.1); paint('orange', 0xe2681c, 0.1); paint('olive', 0x5e6657, 0.2, 0.2); paint('olive_dk', 0x3a4038, 0.2)
paint('quilt', 0x6f7868, 0.3, 0.0, 0.0, 14.0); paint('seat', 0xb5532c, 0.2); paint('steel', 0xb9bcbd, 0.12, 0.2, 0, 3, 0.35)
paint('burnt', 0x54483c, 0.3, 0.3); paint('tyre', 0x1c1c1d, 0.15, 0, 0, 12); paint('blade', 0x373c3b, 0.12, 0.1); paint('helmet', 0xe4e2da, 0.05)
paint('suit', 0x59624c, 0.2); paint('skin', 0xc99a7a, 0.08); paint('lamp_r', 0xc8281c, 0.05); paint('lamp_g', 0x1c9a4a, 0.05)
rubber('rub_o', 0xe2641a, 0xcf5714); rubber('rub_o2', 0xd95c16, 0xc24e12); rubber('rub_y', 0xe6ad1e, 0xd99a16); rubber('rub_y2', 0xdb9c18, 0xc98a12)
paint('seam', 0x9c4410, 0.15); paint('seam_y', 0x9a6a10, 0.15); paint('rope', 0xe6dfcc, 0.15, 0, 0, 30); paint('floor', 0x5a5f5c, 0.25, 0.3)
paint('web', 0xd6c9a0, 0.15, 0, 0, 20); paint('tank', 0x8a8f8a, 0.15); paint('bag', 0x6a6f52, 0.25); paint('wood', 0xb08a52, 0.25)


# ---------------- geometry ----------------
class R(Piece):
    LIFT = 0.0     # how far above the bake's shadow-catching floor the piece hangs (things that fly or float: see bake_clear)
    def quad(self, pts, mat, out=None):
        q = [V(p) for p in pts]
        if out is not None:
            n = (q[1] - q[0]).cross(q[2] - q[0])
            if len(q) > 3 and n.length < 1e-9: n = (q[2] - q[0]).cross(q[3] - q[0])
            if n.dot(V(out)) < 0: q = q[::-1]
        return self.poly([tuple(v) for v in q], mat)

    def skin(self, rings, matfn, closed=True, inward=False, glass=None):
        """rows of points joined into a skin; matfn(k, i) -> material, None (leave a hole) or 'GLASS' (goes to `glass`)"""
        for k in range(len(rings) - 1):
            A, B = rings[k], rings[k + 1]; n = len(A)
            cen = (sum(A, V()) / n + sum(B, V()) / n) / 2
            for i in range(n if closed else n - 1):
                j = (i + 1) % n; m = matfn(k, i) if callable(matfn) else matfn
                if m is None: continue
                q = [A[i], A[j], B[j], B[i]]; out = sum(q, V()) / 4 - cen
                if (q[0] - q[1]).length < 1e-6: q = [q[0], q[2], q[3]]
                elif (q[2] - q[3]).length < 1e-6: q = q[:3]
                (glass if m == 'GLASS' else self).quad(q, 'glass' if m == 'GLASS' else m, -out if inward else out)

    def cap(self, ring, mat, out): self.quad(ring, mat, out)

    def box3(self, c, ex, ey, ez, mat):
        """a box: centre and three half-extent vectors"""
        c = V(c); P = [c + ex * i + ey * j + ez * k for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
        for idx, o in (((0, 1, 3, 2), -ex), ((4, 5, 7, 6), ex), ((0, 1, 5, 4), -ey), ((2, 3, 7, 6), ey), ((0, 2, 6, 4), -ez), ((1, 3, 7, 5), ez)): self.quad([P[i] for i in idx], mat, o)

    def bar(self, a, b, r, mat, segs=6, r2=None, cap=True):
        a, b = V(a), V(b); d = b - a
        if d.length < 1e-6: return
        self.cyl(tuple(a), r, d.length, mat, segs=segs, axis=tuple(d), r2=r2, cap=cap)

    def rod(self, pts, r, mat, segs=5, closed=False):
        """a thin rope or pipe along a path"""
        pts = [V(p) for p in pts]; n = len(pts); rings = []
        for i, p in enumerate(pts):
            a = pts[(i - 1) % n] if (closed or i > 0) else p; b = pts[(i + 1) % n] if (closed or i < n - 1) else p
            t = (b - a).normalized(); u = t.orthogonal().normalized() if abs(t.z) > 0.9 else t.cross(Z).normalized(); w = t.cross(u)
            rings.append([p + (u * math.cos(2 * math.pi * s / segs) + w * math.sin(2 * math.pi * s / segs)) * r for s in range(segs)])
        if closed: rings.append(rings[0])
        self.skin(rings, mat)

    def turn(self, c, axis, prof, mat, segs=12):
        """a turned shape: prof [(radius, distance along the axis), ...]; mat a name or one per band"""
        c = V(c); ax = V(axis).normalized(); u = ax.orthogonal().normalized(); w = ax.cross(u); rings = []
        for (r, h) in prof: rings.append([c + ax * h + (u * math.cos(2 * math.pi * s / segs) + w * math.sin(2 * math.pi * s / segs)) * max(r, 1e-4) for s in range(segs)])
        for k in range(len(prof) - 1):
            m = mat if isinstance(mat, str) else mat[k]
            for s in range(segs):
                t = (s + 1) % segs; q = [rings[k][s], rings[k][t], rings[k + 1][t], rings[k + 1][s]]
                if prof[k][0] < 1e-3: q = [rings[k][s], rings[k + 1][t], rings[k + 1][s]]
                elif prof[k + 1][0] < 1e-3: q = [rings[k][s], rings[k][t], rings[k + 1][s]]
                self.quad(q, m, sum(q, V()) / len(q) - (c + ax * (prof[k][1] + prof[k + 1][1]) / 2) + ax * (prof[k + 1][1] - prof[k][1]) * 0.0)
        if prof[0][0] > 1e-3: self.quad(rings[0], mat if isinstance(mat, str) else mat[0], -ax)
        if prof[-1][0] > 1e-3: self.quad(rings[-1], mat if isinstance(mat, str) else mat[-1], ax)

    def ball(self, c, r, mat, segs=12, rings=8, sq=(1, 1, 1)):
        c = V(c); rr = []
        for k in range(rings + 1):
            a = math.pi * k / rings
            rr.append([c + V((math.sin(a) * math.cos(2 * math.pi * s / segs) * r * sq[0], math.sin(a) * math.sin(2 * math.pi * s / segs) * r * sq[1], -math.cos(a) * r * sq[2])) for s in range(segs)])
        for k in range(rings):
            for s in range(segs):
                t = (s + 1) % segs; q = [rr[k][s], rr[k][t], rr[k + 1][t], rr[k + 1][s]]
                if k == 0: q = [rr[0][0], rr[1][t], rr[1][s]]
                elif k == rings - 1: q = [rr[k][s], rr[k][t], rr[k + 1][0]]
                self.quad(q, mat, sum(q, V()) / len(q) - c)

    def text(self, s, o, ux, uy, height, mat, lift=0.012):
        """lettering centred on o, reading along ux, up uy"""
        o, ux, uy = V(o), V(ux).normalized(), V(uy).normalized(); n = ux.cross(uy)
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = height; cu.align_x = 'CENTER'; cu.resolution_u = 2
        ob = bpy.data.objects.new('t', cu); K.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
        for f in me.polygons:
            pts = [o + ux * me.vertices[i].co.x + uy * (me.vertices[i].co.y - height * 0.36) + n * lift for i in f.vertices]
            self.quad(pts, mat, n)
        ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)

    def obj(self, smooth=38):
        me = bpy.data.meshes.new(self.name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.dissolve_degenerate(self.bm, edges=self.bm.edges, dist=1e-6)
        self.bm.to_mesh(me); self.bm.free()
        for m in self.mats: me.materials.append(MAT[m])
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(smooth))
        ob = bpy.data.objects.new(self.name, me); K.scene.collection.objects.link(ob)
        ob['group'] = self.group; ob.delta_location = (0, 0, R.LIFT)
        return ob


def bake_clear(pieces, out, sizes, **kw):
    """bake with every piece hung high over setkit's floor, so nothing but itself shades it (a helicopter's belly, a raft's
    sides: they are never on that floor in the game), then write the GLB again with the pieces back at their origins"""
    R.LIFT = 40.0
    tris = K.bake_export(pieces, out, sizes, **kw)
    objs = [o for o in K.scene.objects if o.type == 'MESH']
    for o in K.scene.objects: o.select_set(o in objs)
    for o in objs: o.delta_location = (0, 0, 0)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=88, export_extras=False)
    R.LIFT = 0.0
    return tris


# ---------------- the Sea King ----------------
# the hull's cross-section along its length:  y, half width, chine half width, keel z, chine z, shoulder z, top z
def _nose(y):                       # the rounded nose: everything draws in to a point at y 7.08, z 1.46
    u = (y - 6.1) / 0.98; s = max(0.0, 1 - u ** 2.3) ** 0.5; st = max(0.0, 1 - u ** 1.7) ** 0.62; w = max(0.03, 0.94 * s); zb = 1.46 - 0.82 * s; zt = 1.46 + 1.0 * st
    return (y, w, w * 0.74, zb, zb + 0.22 * s, zt - 0.48 * st, zt)
KEYS = [_nose(y) for y in (7.08, 7.06, 7.02, 6.95, 6.82, 6.6, 6.35, 6.1)] + [(5.5, 1.04, 0.80, 0.50, 0.76, 2.22, 2.72), (4.9, 1.08, 0.85, 0.43, 0.72, 2.38, 2.80),
        (4.3, 1.08, 0.85, 0.42, 0.72, 2.40, 2.80), (-1.75, 1.08, 0.85, 0.42, 0.72, 2.40, 2.80), (-1.8, 1.08, 0.85, 0.58, 0.80, 2.40, 2.80),
        (-2.6, 1.02, 0.80, 0.86, 1.04, 2.40, 2.80), (-3.6, 0.90, 0.68, 1.26, 1.40, 2.42, 2.80), (-4.6, 0.72, 0.52, 1.66, 1.76, 2.44, 2.79),
        (-6.0, 0.50, 0.34, 1.94, 2.02, 2.47, 2.77), (-8.2, 0.30, 0.20, 2.14, 2.20, 2.50, 2.75), (-8.9, 0.22, 0.14, 2.20, 2.26, 2.52, 2.74)]
SIDE = (0.13, 0.5, 0.93)          # the side's levels between chine and shoulder: door sill, the paint line, door top
NB, NT = 5, 10                    # points across half the bottom, round half the top


def lin(y):
    for (a, b) in zip(KEYS, KEYS[1:]):
        if b[0] <= y <= a[0]: t = (a[0] - y) / (a[0] - b[0]); return [a[i] + (b[i] - a[i]) * t for i in range(1, 7)]
    return list((KEYS[0] if y > KEYS[0][0] else KEYS[-1])[1:])


def par(y, soft=0.22):
    if y > 6.3 or -1.9 < y < -1.6: return lin(y)       # (the nose tip and the hull's step stay crisp)
    s = [lin(y + d * soft) for d in (-1, -0.5, 0, 0.5, 1)]
    return [sum(q[i] for q in s) / 5 for i in range(6)]


def half(y):
    w, wc, zb, zc, zs, zt = par(y)
    pts = [(0.0, zb)] + [(wc * j / NB, zb + (zc - zb) * (j / NB) ** 1.5) for j in range(1, NB)] + [(wc, zc)]
    pts += [(w, zc + (zs - zc) * f) for f in SIDE] + [(w, zs)]
    for j in range(1, NT): t = j / NT * math.pi / 2; pts.append((w * math.cos(t) ** 0.75, zs + (zt - zs) * math.sin(t) ** 0.75))
    return pts + [(0.0, zt)]


JS0 = NB + 1                      # index of the first side level (door sill); JS0 + 1: paint line; JS0 + 2: door top; JS0 + 3: shoulder
NH = NB + 4 + NT                  # index of the top centre


def ring(y):
    h = half(y)
    return [V((x, y, z)) for (x, z) in h] + [V((-x, y, z)) for (x, z) in h[-2:0:-1]]


def side(y, f, sx, lift=0.0):
    """a point on the hull's side at level f (0 chine .. 1 shoulder), and its frame: forward-along, up, outward"""
    def p(yy): w, wc, zb, zc, zs, zt = par(yy); return V((sx * w, yy, zc + (zs - zc) * f))
    a = p(y); ty = (p(y + 0.05) - p(y - 0.05)).normalized(); n = (ty.cross(Z) * sx).normalized(); up = n.cross(ty) * sx
    if up.z < 0: up = -up
    return a + n * lift, ty, up, n


DOOR = (-1.3, 0.4)                # the cargo door's opening (right side), along y
YS = [7.08, 7.06, 7.02, 6.95, 6.82, 6.6, 6.35, 6.1, 5.8, 5.5, 5.2, 4.9, 4.6, 4.45, 4.3, 3.9, 3.5, 3.1, 2.7, 2.35, 2.0, 1.58, 1.15, 0.72, 0.3, -0.1, -0.5, -0.9, -1.3, -1.75,
      -1.8, -2.2, -2.6, -3.1, -3.6, -4.1, -4.6, -5.3, -6.0, -6.7, -7.4, -8.2, -8.9]
MAST = (0.0, 2.2, 4.25)           # the main rotor's head
TAILHUB = (-0.46, -9.74, 4.36)    # the tail rotor's hub (on the left of the pylon)
HOIST = (1.66, 0.12, 2.56)        # where the hoist's cable leaves its arm


def insignia(p, o, ux, uy, n, r):
    o = V(o)
    def rect(w, h, m, lift): p.quad([o + ux * a * w + uy * b * h + n * lift for (a, b) in ((-1, -1), (1, -1), (1, 1), (-1, 1))], m, n)
    rect(2.14 * r, 0.57 * r, 'blue', 0.006); rect(2.0 * r, 0.44 * r, 'star', 0.009); rect(2.0 * r, 0.15 * r, 'red', 0.012)
    disc = [o + (ux * math.cos(2 * math.pi * i / 24) + uy * math.sin(2 * math.pi * i / 24)) * r + n * 0.015 for i in range(24)]
    p.quad(disc, 'blue', n)
    for i in range(5):
        a = math.pi / 2 + i * 2 * math.pi / 5
        tip = o + (ux * math.cos(a) + uy * math.sin(a)) * r * 0.96 + n * 0.018
        l = o + (ux * math.cos(a + 0.628) + uy * math.sin(a + 0.628)) * r * 0.367 + n * 0.018; q = o + (ux * math.cos(a - 0.628) + uy * math.sin(a - 0.628)) * r * 0.367 + n * 0.018
        p.quad([o + n * 0.018, q, tip, l], 'star', n)


def wheel(p, c, r, w, hub='white_p', segs=16):
    c = V(c)
    p.turn(c - X * w / 2, X, [(r * 0.55, 0), (r * 0.9, 0.0), (r, w * 0.2), (r, w * 0.8), (r * 0.9, w), (r * 0.55, w)], 'tyre', segs)
    p.turn(c - X * (w / 2 + 0.005), X, [(0.001, 0), (r * 0.5, 0.0), (r * 0.56, w * 0.12), (r * 0.56, w * 0.88 + 0.01), (r * 0.5, w + 0.01), (0.001, w + 0.01)], hub, segs)


def pilot(p, x, y):
    """a pilot strapped in his seat: helmet with its dark visor, life vest over the flight suit, hands on the controls"""
    zs = 1.36
    p.box3((x, y, zs), X * 0.24, Y * 0.23, Z * 0.045, 'seat'); p.box3((x, y - 0.26, zs + 0.42), X * 0.24, V((0, 0.045, 0.012)), V((0, -0.05, 0.42)), 'seat')
    p.box3((x, y - 0.3, zs + 0.2), X * 0.26, Y * 0.02, Z * 0.52, 'grey_dk'); p.box3((x, y - 0.02, zs - 0.2), X * 0.2, Y * 0.2, Z * 0.14, 'grey_dk')
    p.ball((x, y - 0.1, zs + 0.34), 0.2, 'suit', 12, 8, (1.0, 0.72, 1.45)); p.ball((x, y - 0.03, zs + 0.4), 0.15, 'orange', 10, 6, (1.05, 0.6, 1.2))     # body, life vest
    p.ball((x, y - 0.08, zs + 0.84), 0.135, 'helmet', 14, 10, (1.0, 1.08, 1.0)); p.ball((x, y + 0.01, zs + 0.83), 0.1, 'ink', 10, 6, (1.05, 0.75, 0.62))        # helmet, visor
    p.ball((x, y - 0.0, zs + 0.74), 0.07, 'skin', 8, 6, (1.0, 0.8, 0.9)); p.bar((x, y - 0.1, zs + 0.6), (x, y - 0.09, zs + 0.74), 0.055, 'suit', 8)
    for s in (-1, 1):
        sh = V((x + s * 0.2, y - 0.1, zs + 0.56)); el = V((x + s * 0.25, y + 0.08, zs + 0.3)); hd = V((x + (0.02 if s > 0 else -0.24), y + 0.3, zs + 0.24 if s > 0 else zs + 0.12))
        p.ball(sh, 0.075, 'suit', 8, 6); p.bar(sh, el, 0.055, 'suit', 8); p.ball(el, 0.055, 'suit', 8, 6); p.bar(el, hd, 0.045, 'suit', 8); p.ball(hd, 0.05, 'ink', 8, 6)
        hp = V((x + s * 0.1, y + 0.02, zs + 0.09)); kn = V((x + s * 0.13, y + 0.42, zs + 0.13)); ft = V((x + s * 0.13, y + 0.66, zs - 0.26))
        p.bar(hp, kn, 0.075, 'suit', 8); p.ball(kn, 0.075, 'suit', 8, 6); p.bar(kn, ft, 0.06, 'suit', 8); p.box3(ft + V((0, 0.06, -0.02)), X * 0.05, Y * 0.12, Z * 0.045, 'ink')
    p.bar((x + 0.02, y + 0.32, zs - 0.3), (x + 0.02, y + 0.3, zs + 0.22), 0.014, 'ink', 6); p.bar((x - 0.26, y + 0.1, zs - 0.2), (x - 0.24, y + 0.3, zs + 0.1), 0.014, 'ink', 6)


def sea_king(far=False):
    p = R('sea_king_far' if far else 'sea_king', 'hf' if far else 'h'); g = None if far else R('sk_glass', 'hg')
    ys = YS[::2] + ([YS[-1]] if len(YS) % 2 == 0 else []) if far else YS
    if far: ys = [7.08, 7.02, 6.82, 6.6, 6.1, 5.5, 4.9, 4.45, 2.0, 0.3, -1.75, -1.8, -2.6, -3.6, -4.6, -6.0, -8.2, -8.9]
    rings = [ring(y) for y in ys]; n = len(rings[0])
    def hull(k, i):
        j = min(i, n - 1 - i); yc = (ys[k] + ys[k + 1]) / 2; right = i < NH
        if right and DOOR[0] < yc < DOOR[1] and JS0 <= j < JS0 + 2: return None
        if yc > 6.72: return 'black' if j >= JS0 + 3 else 'white' if j >= JS0 + 1 else 'grey'      # the nose cap, its anti-glare panel on top
        if yc > 4.45 and j >= JS0 + 1 and not (j >= JS0 + 3 + NT // 2 and yc < 5.55): return 'glass' if far else 'GLASS'
        return 'white' if j >= JS0 + 1 else 'grey'
    p.skin(rings, hull, glass=g); p.cap(rings[-1], 'white', -Y)
    # ---- the engines' and gearbox's house on the roof: twin intakes in front, exhausts at the sides
    DK = [(5.12, 0.70, 3.24), (4.6, 0.75, 3.36), (3.6, 0.77, 3.46), (2.8, 0.75, 3.6), (2.2, 0.72, 3.7), (1.6, 0.7, 3.64), (0.6, 0.62, 3.42), (-0.8, 0.5, 3.16), (-2.0, 0.36, 2.96), (-2.9, 0.18, 2.82)]
    def dring(y, wd, zd, nn=10): return [V((wd * math.cos(math.pi * i / nn) ** 1 if False else wd * math.copysign(abs(math.cos(math.pi * i / nn)) ** 0.7, math.cos(math.pi * i / nn)), y, 2.62 + (zd - 2.62) * math.sin(math.pi * i / nn) ** 0.7)) for i in range(nn + 1)]
    dr = [dring(*k, nn=6 if far else 12) for k in DK]
    p.skin(dr, 'white', closed=False); p.cap(dr[0], 'white', Y)
    for s in (-1, 1):
        c = V((s * 0.35, 5.12, 2.96))
        p.turn(c - Y * 0.02, Y, [(0.3, 0), (0.31, 0.16), (0.285, 0.2), (0.26, 0.16), (0.25, -0.1)], ['steel', 'steel', 'steel', 'ink'], 8 if far else 18)
        p.turn(c - Y * 0.1, Y, [(0.25, 0), (0.001, 0.0)], 'ink', 8 if far else 18)
        if not far: p.turn(c - Y * 0.1, Y, [(0.11, 0), (0.1, 0.16), (0.05, 0.27), (0.001, 0.31)], 'grey_p', 12)
        e = V((s * 0.7, 3.15, 3.02)); ax = V((s * 1.0, -0.45, 0.12))
        p.turn(e, ax, [(0.2, 0), (0.19, 0.3), (0.165, 0.3), (0.16, 0.02)], ['burnt', 'burnt', 'ink'], 8 if far else 14)
    p.cyl((MAST[0], MAST[1], 3.6), 0.15, MAST[2] - 3.6 - 0.2, 'grey_dk', segs=8 if far else 14)
    # ---- the tail pylon, swept back, with its band; the stabiliser on the right; the tail rotor's gearbox on the left
    def lens(c, chord, th, nn=6):
        pts = []
        for i in range(2 * nn):
            a = 2 * math.pi * i / (2 * nn); pts.append(V(c) + V((th * math.sin(a), -chord / 2 * math.cos(a) * (1.0 if math.cos(a) > 0 else 1.0), 0)))
        return pts
    PY = [(0.0, (0, -8.35, 2.3), 1.45, 0.24), (0.2, (0, -8.72, 2.85), 1.25, 0.2), (0.45, (0, -9.12, 3.45), 1.05, 0.16), (0.62, (0, -9.4, 3.86), 0.95, 0.14), (0.8, (0, -9.68, 4.3), 0.84, 0.13), (0.94, (0, -9.9, 4.64), 0.72, 0.11), (1.0, (0, -9.98, 4.76), 0.5, 0.07)]
    pr = [lens(c, ch, th, 4 if far else 7) for (_, c, ch, th) in PY]
    p.skin(pr, lambda k, i: 'blue' if k == 3 else 'white'); p.cap(pr[-1], 'white', Z)
    p.box3((0.95, -9.62, 4.26), X * 0.85, Y * 0.36, Z * 0.035, 'white')
    if far:
        for s in (-1, 1):
            p.box3((s * 2.04, 1.55, 1.04), X * 0.24, Y * 1.2, Z * 0.26, 'grey'); p.box3((s * 1.45, 1.6, 1.25), X * 0.45, Y * 0.6, Z * 0.06, 'white')
            p.cyl((s * 2.02 - 0.2, 1.55, 0.33), 0.33, 0.4, 'tyre', segs=8, axis='X')
        return [p]
    for i in range(len(PY) - 1):   # the band's yellow edges
        if i in (3, 4):
            ring_ = lens(PY[i][1], PY[i][2] * 1.01, PY[i][3] * 1.03, 7); up = [q + Z * 0.035 for q in ring_]; p.skin([ring_, up], 'yellow')
    p.quad([V((0.86, -9.3, 4.3)), V((0.12, -9.3, 4.3)), V((0.12, -9.3, 4.0)), ], 'white', Y)
    p.bar((0.1, -9.5, 3.9), (0.9, -9.6, 4.24), 0.03, 'white_p', 6)
    p.turn(V((-0.1, TAILHUB[1], TAILHUB[2])), -X, [(0.19, 0), (0.17, 0.2), (0.1, 0.3), (0.07, 0.36)], 'grey_p', 14)
    p.turn(V((0, -9.98, 4.76)), Z, [(0.05, 0), (0.05, 0.04), (0.04, 0.1), (0.001, 0.13)], ['grey_dk', 'lamp_r', 'lamp_r'], 10)
    # ---- the cabin inside the open door: floor, quilted walls and ceiling, the canvas troop seats, bulkheads
    xi, z0, z1, ya, yb = 1.0, 0.94, 2.3, -2.3, 4.38
    sill = side(0.0, SIDE[0], 1)[0].z; top = side(0.0, SIDE[2], 1)[0].z
    p.quad([(-xi, ya, z0), (xi, ya, z0), (xi, yb, z0), (-xi, yb, z0)], 'floor', Z); p.quad([(-xi, ya, z1), (xi, ya, z1), (xi, yb, z1), (-xi, yb, z1)], 'quilt', -Z)
    p.quad([(-xi, ya, z0), (-xi, yb, z0), (-xi, yb, z1), (-xi, ya, z1)], 'quilt', X); p.quad([(-xi, ya, z0), (xi, ya, z0), (xi, ya, z1), (-xi, ya, z1)], 'olive', Y); p.quad([(-xi, yb, z0), (xi, yb, z0), (xi, yb, z1), (-xi, yb, z1)], 'olive', -Y)
    for (a, b) in ((ya, DOOR[0]), (DOOR[1], yb)): p.quad([(xi, a, z0), (xi, b, z0), (xi, b, z1), (xi, a, z1)], 'quilt', -X)
    p.quad([(xi, DOOR[0], top), (xi, DOOR[1], top), (xi, DOOR[1], z1), (xi, DOOR[0], z1)], 'quilt', -X)
    for (yy, o) in ((DOOR[0], Y), (DOOR[1], -Y)): p.quad([(xi, yy, sill), (1.085, yy, sill), (1.085, yy, top), (xi, yy, top)], 'grey_dk', o)     # the door's jambs, sill and head
    p.quad([(xi, DOOR[0], sill), (1.085, DOOR[0], sill), (1.085, DOOR[1], sill), (xi, DOOR[1], sill)], 'steel', Z); p.quad([(xi, DOOR[0], top), (1.085, DOOR[0], top), (1.085, DOOR[1], top), (xi, DOOR[1], top)], 'grey_dk', -Z)
    p.box3((-0.74, -0.4, 1.36), X * 0.24, Y * 1.7, Z * 0.025, 'seat'); p.box3((-0.96, -0.4, 1.72), X * 0.02, Y * 1.7, Z * 0.34, 'seat')
    for yy in (-2.1, -1.25, -0.4, 0.45, 1.3): p.bar((-0.52, yy, 0.94), (-0.52, yy, 1.36), 0.016, 'steel', 5); p.bar((-0.52, yy, 1.36), (-0.97, yy, 2.06), 0.012, 'steel', 5)
    p.box3((0.55, 3.2, 1.3), X * 0.3, Y * 0.5, Z * 0.36, 'grey_dk'); p.box3((0.55, 3.2, 1.7), X * 0.26, Y * 0.42, Z * 0.05, 'black')         # the sonar operators' console
    for yy in (-1.6, 3.0): p.box3((0.0, yy, 2.27), X * 0.12, Y * 0.2, Z * 0.02, 'star')                                                           # dome lights
    p.rod([(0.2, 3.2, 2.2), (0.3, 1.5, 2.24), (0.5, 0.6, 2.24), (0.8, 0.1, 2.26)], 0.012, 'yellow', 5)                                          # the static line
    # ---- the cockpit: floor, the bulkhead behind, the instrument panel under its glare shield, console, two pilots
    fr = [V((x * 0.93, 4.45, z)) for (x, z) in half(4.45)] + [V((-x * 0.93, 4.45, z)) for (x, z) in half(4.45)[-2:0:-1]]
    p.cap(fr, 'olive_dk', Y)
    p.quad([(-0.98, 4.45, 1.06), (0.98, 4.45, 1.06), (0.72, 6.5, 1.12), (-0.72, 6.5, 1.12)], 'floor', Z)
    p.box3((0, 6.12, 1.5), X * 0.78, Y * 0.1, Z * 0.26, 'black'); p.box3((0, 6.05, 1.78), X * 0.84, Y * 0.2, Z * 0.022, 'ink'); p.box3((0, 5.55, 1.3), X * 0.13, Y * 0.5, Z * 0.2, 'black')
    for (dx, dz, r_) in ((-0.55, 1.56, 0.06), (-0.4, 1.56, 0.06), (-0.55, 1.42, 0.05), (-0.4, 1.42, 0.05), (0.4, 1.56, 0.06), (0.55, 1.56, 0.06), (0.4, 1.42, 0.05), (0.55, 1.42, 0.05), (-0.1, 1.58, 0.045), (0.1, 1.58, 0.045), (0, 1.44, 0.07)):
        p.cyl((dx, 6.02, dz), r_, 0.012, 'star', segs=10, axis=(0, -1, 0)); p.cyl((dx, 6.006, dz), r_ * 0.82, 0.012, 'ink', segs=10, axis=(0, -1, 0))
    pilot(p, -0.44, 5.3); pilot(p, 0.44, 5.3)
    # the glazing's frames: sill, roof edge, the centre post, the corner and door posts, an eyebrow bar
    def gp(y, j, sx=1):
        h = half(y); x, z = h[j]; return V((sx * x, y, z))
    ysg = [y for y in YS if 4.45 <= y <= 6.83]
    for sx in (-1, 1):
        p.rod([gp(y, JS0 + 1, sx) for y in ysg], 0.03, 'white_p', 6); p.rod([gp(y, JS0 + 3 + NT // 2, sx) for y in ysg if y <= 5.55] , 0.028, 'white_p', 6)
        p.rod([gp(y, JS0 + 3 + 2, sx) for y in ysg if y >= 5.5], 0.03, 'white_p', 6)                                                              # the windscreen's corner post
        for yy in (5.5, 4.47): p.rod([gp(yy, j, sx) for j in range(JS0 + 1, JS0 + 4 + NT // 2)], 0.028, 'white_p', 6)
    p.rod([gp(y, NH) for y in ysg if y >= 5.5], 0.032, 'white_p', 6)
    p.rod([gp(5.52, j, 1) for j in range(JS0 + 3 + NT // 2, NH)] + [gp(5.52, j, -1) for j in range(NH, JS0 + 2 + NT // 2, -1)], 0.03, 'white_p', 6)
    for sx in (-1, 1):     # windscreen wipers, pitot tubes
        p.bar(gp(6.6, NH - 3, sx) + Z * 0.02, gp(6.1, NH - 3, sx) + V((0, 0, 0.03)), 0.01, 'ink', 4); p.rod([gp(6.83, j, sx) for j in range(JS0 + 1, NH + 1)], 0.03, 'white_p', 6)
        a = side(6.3, 0.2, sx)[0]; p.bar(a, a + V((sx * 0.1, 0.0, 0)), 0.014, 'steel', 5); p.bar(a + V((sx * 0.1, -0.02, 0)), a + V((sx * 0.1, 0.3, 0)), 0.012, 'steel', 5)
    # ---- the sliding cargo door, run back along its rails; the hoist over the opening
    dm = (DOOR[0] - 0.92); a, ty, up, nn = side(dm, 0.53, 1); hz = (top - sill) / 2 + 0.02
    p.box3(a + nn * 0.05, ty * 0.87, up * hz, nn * 0.02, 'white'); p.box3(a + nn * 0.072 + up * 0.36, ty * 0.24, up * 0.2, nn * 0.004, 'glass'); p.box3(a + nn * 0.07, ty * 0.87, up * 0.012, nn * 0.006, 'grey_dk')
    for zz in (sill - 0.05, top + 0.05): p.rod([V((par(y)[0] + 0.03, y, zz)) for y in (DOOR[0] - 1.85, DOOR[0] - 0.9, DOOR[0], DOOR[1] + 0.05)], 0.022, 'grey_dk', 6)
    hy = HOIST[1]
    p.box3((1.12, hy, 2.52), X * 0.07, Y * 0.2, Z * 0.11, 'grey_p'); p.bar((1.08, hy, 2.6), (HOIST[0] + 0.05, hy, 2.68), 0.055, 'grey_p', 10)
    p.bar((1.02, hy, 3.0), (1.5, hy, 2.72), 0.02, 'grey_dk', 6); p.cyl((1.3, hy - 0.14, 2.62), 0.12, 0.28, 'grey_dk', segs=14, axis='Y'); p.cyl((1.3, hy - 0.16, 2.62), 0.14, 0.02, 'steel', segs=14, axis='Y'); p.cyl((1.3, hy + 0.14, 2.62), 0.14, 0.02, 'steel', segs=14, axis='Y')
    p.cyl((HOIST[0], hy - 0.03, 2.62), 0.075, 0.06, 'steel', segs=12, axis='Y'); p.box3((1.09, 0.82, 2.0), X * 0.006, Y * 0.2, Z * 0.06, 'yellow'); p.text('RESCUE', (1.1, 0.82, 2.0), Y, Z, 0.085, 'ink', 0.0)
    # ---- cabin windows (bulged), steps and handholds up the left side, lights, aerials
    for (sx, yy) in ((-1, 3.5), (-1, 0.4), (-1, -1.0), (1, 3.5), (1, 1.0)):
        a, ty, up, nn = side(yy, 0.74, sx)
        p.box3(a + nn * 0.002, ty * 0.235, up * 0.215, nn * 0.01, 'grey_dk'); p.ball(a + nn * 0.004, 0.2, 'glass', 12, 8, (0.22 if abs(nn.x) > 0.7 else 1, 1.05, 0.98))
    for i, zf in enumerate((0.2, 0.42, 0.64, 0.86)):
        a, ty, up, nn = side(3.75 - i * 0.12, zf, -1); p.box3(a + nn * 0.004, ty * 0.09, up * 0.035, nn * 0.006, 'ink')
    p.turn(V((0, -1.4, 3.05)), Z, [(0.07, 0), (0.07, 0.05), (0.055, 0.12), (0.001, 0.15)], ['grey_dk', 'lamp_r', 'lamp_r'], 10)
    p.turn(V((0, 3.2, par(3.2)[2] + 0.02)), -Z, [(0.07, 0), (0.06, 0.08), (0.001, 0.11)], 'lamp_r', 10)
    p.bar((0.25, 4.6, 3.3), (0.25, 4.6, 3.62), 0.012, 'grey_dk', 5); p.bar((0.25, 4.6, 3.6), (0.0, -9.85, 4.66), 0.006, 'ink', 3)                      # the long wire aerial
    for yy in (-5.2, -6.6): w, wc, zb, zc, zs, zt = par(yy); p.bar((0, yy, zb + 0.02), (0, yy - 0.25, zb - 0.5), 0.01, 'ink', 4)
    p.box3((0, 6.2, par(6.2)[2] - 0.03), X * 0.03, Y * 0.35, Z * 0.05, 'grey_dk')                                                                        # the keel's bow strip
    for sx in (-1, 1):     # chine strakes along the planing bottom
        p.rod([V((sx * (par(y)[1] + 0.012), y, par(y)[3] - 0.01)) for y in (5.6, 4.6, 3.0, 1.0, -1.0, -1.74)], 0.022, 'grey_p', 5)
    # ---- the sponsons: stub wing, float, struts, twin wheels on their leg, a navigation light
    for sx in (-1, 1):
        cx = sx * 2.04; fr_ = []
        for u in [0.0, 0.04, 0.12, 0.25, 0.4, 0.55, 0.7, 0.84, 0.94, 1.0]:
            yy = 3.0 - u * 2.9; a = 0.31 * (math.sin(math.pi * min(1, u * 1.25 + 0.0) if u < 0.4 else math.pi * (0.5 + (u - 0.4) / 1.2)) ** 0.6) if 0 < u < 1 else 0.02
            fr_.append([V((cx + a * math.cos(2 * math.pi * i / 14), yy, 1.02 + a * (1.15 if math.sin(2 * math.pi * i / 14) < 0 else 0.92) * math.sin(2 * math.pi * i / 14) + 0.06 * (1 - u))) for i in range(14)])
        p.skin(fr_, lambda k, i: 'white' if 1 <= i <= 5 and 1 <= k <= 7 else 'grey')
        wr = []
        for (xx, zz, c0, c1, th) in ((sx * 1.02, 1.42, 2.55, 0.75, 0.085), (sx * 1.8, 1.14, 2.3, 0.95, 0.07)):
            wr.append([V((xx, (c0 + c1) / 2 + (c0 - c1) / 2 * math.cos(2 * math.pi * i / 10), zz + th * math.sin(2 * math.pi * i / 10))) for i in range(10)])
        p.skin(wr, lambda k, i: 'white' if i < 5 else 'grey')
        p.bar((sx * 1.05, 2.3, 2.1), (sx * 1.95, 2.1, 1.3), 0.032, 'grey_p', 8)
        p.bar((cx, 1.6, 0.72), (cx, 1.55, 0.33), 0.055, 'steel', 8); p.bar((cx - 0.26, 1.55, 0.33), (cx + 0.26, 1.55, 0.33), 0.04, 'steel', 8); p.bar((cx, 2.1, 0.74), (cx, 1.6, 0.4), 0.025, 'steel', 6)
        for d in (-0.17, 0.17): wheel(p, (cx + d, 1.55, 0.33), 0.33, 0.2)
        p.ball((cx + sx * 0.27, 2.2, 1.1), 0.05, 'lamp_r' if sx < 0 else 'lamp_g', 8, 6)
    # the tail wheel on its fork
    zt_ = par(-3.3)[2]; wheel(p, (0, -3.36, 0.2), 0.2, 0.14, 'grey_p', 14)
    for sx in (-1, 1): p.bar((sx * 0.1, -3.36, 0.2), (sx * 0.1, -3.1, zt_ + 0.05), 0.028, 'steel', 6)
    p.bar((0, -3.1, zt_ - 0.15), (0, -3.0, zt_ + 0.1), 0.05, 'steel', 8)
    # ---- markings: 66 on the nose's sides, NAVY and HS-4 on the boom, the star and bar, a red warning band by the tail rotor
    for sx in (-1, 1):
        a, ty, up, nn = side(5.2, 0.24, sx); p.text('66', a, ty * sx, up, 0.5, 'ink', 0.02)
        a, ty, up, nn = side(-5.95, 0.5, sx); p.text('NAVY', a, ty * sx, up, 0.3, 'ink', 0.016)
        a, ty, up, nn = side(-7.35, 0.5, sx); p.text('HS-4', a, ty * sx, up, 0.15, 'ink', 0.014)
        a, ty, up, nn = side(-4.25, 0.5, sx); insignia(p, a + nn * 0.012, ty * sx, up, nn, 0.24)
        a, ty, up, nn = side(-8.0, 0.5, sx); p.box3(a + nn * 0.004, ty * 0.03, up * 0.13, nn * 0.004, 'red')
    return [p, g]


def rotor():
    hub = R('sk_hub', 'h'); bl = R('sk_blades', 'h')
    hub.turn((0, 0, -0.2), Z, [(0.15, 0), (0.16, 0.06), (0.3, 0.08), (0.3, 0.13), (0.14, 0.15), (0.14, 0.26), (0.36, 0.3), (0.4, 0.36), (0.4, 0.46), (0.3, 0.52), (0.32, 0.55), (0.3, 0.63), (0.14, 0.68), (0.001, 0.69)],
             ['grey_dk', 'steel', 'grey_dk', 'steel', 'grey_dk', 'grey_p', 'grey_p', 'grey_p', 'grey_p', 'grey_dk', 'white_p', 'white_p', 'white_p'], 20)
    for k in range(5):
        a = k * 2 * math.pi / 5; d = V((math.cos(a), math.sin(a), 0)); e = V((-math.sin(a), math.cos(a), 0))
        hub.bar(d * 0.3 + Z * 0.21, d * 0.95 + Z * 0.2, 0.085, 'steel', 10, r2=0.07); hub.bar(d * 0.55 + Z * 0.21, d * 0.75 + Z * 0.21, 0.11, 'grey_dk', 10)
        hub.box3(d * 1.14 + Z * 0.2, d * 0.22, e * 0.13, Z * 0.045, 'grey_dk'); hub.bar(d * 0.36 + e * 0.2 + Z * 0.2, d * 1.05 + e * 0.14 + Z * 0.2, 0.03, 'steel', 6)   # the cuff, the damper
        hub.bar(d * 0.24 - e * 0.14 - Z * 0.1, d * 0.62 - e * 0.2 + Z * 0.17, 0.016, 'steel', 5)                                                                       # the pitch link
        for q in (-1, 1): hub.cyl(tuple(d * 1.1 + e * q * 0.07 + Z * 0.245), 0.022, 0.012, 'steel', segs=6)
        # the blade: an aerofoil section, drooping from its root, a yellow tip
        st = [1.3, 1.6, 2.6, 4.0, 5.4, 6.8, 8.0, 8.9, 9.15, 9.45]; c = 0.46; t = 0.03
        sec = [(-0.5, 0.0), (-0.36, 0.72), (-0.1, 1.0), (0.2, 0.8), (0.5, 0.06), (0.2, -0.45), (-0.1, -0.6), (-0.36, -0.5)]
        rs = []
        for r in st:
            z = 0.2 - 0.62 * ((r - 1.3) / 8.15) ** 1.8; cc = c * (0.6 if r == 1.3 else 1.0) * (0.75 if r == 9.45 else 1.0)
            rs.append([d * r - e * u * cc + Z * (z + v * t) for (u, v) in sec])
        bl.skin(rs, lambda kk, i: 'yellow' if kk >= len(st) - 2 else ('steel' if i in (0, 7) else 'blade')); bl.cap(rs[0], 'blade', -d); bl.cap(rs[-1], 'yellow', d)
    return [hub, bl]


def tail_rotor():
    p = R('sk_tail', 'h')
    p.turn((0.02, 0, 0), -X, [(0.1, 0), (0.11, 0.05), (0.09, 0.12), (0.001, 0.15)], 'grey_dk', 12)
    for k in range(5):
        a = k * 2 * math.pi / 5 + 0.3; d = V((0, math.cos(a), math.sin(a))); e = V((0, -math.sin(a), math.cos(a))); rs = []
        for r in (0.14, 0.3, 0.9, 1.38, 1.6):
            cc = 0.2 * (0.5 if r == 0.14 else 1.0)
            rs.append([d * r + e * u * cc - X * (0.06 + v * 0.012 - u * 0.03) for (u, v) in ((-0.5, 0), (-0.2, 1), (0.2, 0.8), (0.5, 0), (0.2, -0.6), (-0.2, -0.7))])
        p.skin(rs, lambda kk, i: ('red', 'star')[kk % 2] if kk >= 2 else 'blade'); p.cap(rs[-1], 'red', d)
    return [p]


# ---------------- the flotation collar, the raft, the net ----------------
def tube_ring(p, path, r, matfn, segs=12, squash=1.0):
    """an inflated tube along a closed flat path (points in a z plane)"""
    n = len(path); rings = []
    for i, c in enumerate(path):
        t = (V(path[(i + 1) % n]) - V(path[i - 1])).normalized(); o = t.cross(Z).normalized()
        rings.append([V(c) + (o * math.cos(2 * math.pi * s / segs) + Z * math.sin(2 * math.pi * s / segs) * squash) * r for s in range(segs)])
    rings.append(rings[0]); p.skin(rings, matfn)
    return rings


def lifeline(p, path, r, every, lift, sag, rope=0.014, patch='seam'):
    """a grab rope looped along the outside of a tube: held at patches, hanging in scallops between them"""
    n = len(path); pts = []
    for i in range(n):
        c = V(path[i]); t = (V(path[(i + 1) % n]) - V(path[i - 1])).normalized(); o = t.cross(Z).normalized()
        f = (i % every) / every; s = math.sin(math.pi * f)
        pts.append(c + o * (r * 0.96 + 0.02 + 0.02 * s) + Z * (lift - sag * s))
        if i % every == 0: p.box3(c + o * (r * math.cos(math.asin(min(1, lift / r))) + 0.004) + Z * lift, t * 0.06, Z * 0.05, o * 0.008, patch)
    p.rod(pts, rope, 'rope', 5, closed=True)


def collar():
    p = R('collar', 'r'); Rm, r, zc, n = 2.04, 0.37, 0.58, 72
    path = [(Rm * math.sin(2 * math.pi * i / n), Rm * math.cos(2 * math.pi * i / n), zc) for i in range(n)]
    tube_ring(p, path, r, lambda k, i: 'rub_o' if (k // 6) % 2 else 'rub_o2', 14, 0.96)
    for i in range(0, n, 6):      # the seams between its sections, the webbing straps under and over
        a = 2 * math.pi * i / n; c = V((Rm * math.sin(a), Rm * math.cos(a), zc)); o = V((math.sin(a), math.cos(a), 0)); t = V((math.cos(a), -math.sin(a), 0))
        ring_ = [c + (o * math.cos(2 * math.pi * s / 14) + Z * math.sin(2 * math.pi * s / 14) * 0.96) * (r + 0.006) for s in range(14)]
        p.skin([[q - t * 0.03 for q in ring_], [q + t * 0.03 for q in ring_]], 'seam')
    for i in range(3, n, 12):
        a = 2 * math.pi * i / n; c = V((Rm * math.sin(a), Rm * math.cos(a), zc)); o = V((math.sin(a), math.cos(a), 0)); t = V((math.cos(a), -math.sin(a), 0))
        ring_ = [c + (o * math.cos(math.pi * (s / 10) * 1.0 - 0.2) + Z * math.sin(math.pi * (s / 10) - 0.2) * 0.96) * (r + 0.012) for s in range(11)]
        p.skin([[q - t * 0.04 for q in ring_], [q + t * 0.04 for q in ring_]], 'web', closed=False)
        p.bar(c - o * (r * 0.72) + Z * (r * 0.7), V((1.2 * o.x, 1.2 * o.y, 1.3)), 0.014, 'web', 4)           # the strap up to the capsule's side
    lifeline(p, path, r, 6, 0.1, 0.2)
    # the bungee that cinches it to the hull, an inflation bottle, the sea-anchor line's ring, a boarding step
    p.rod([((Rm - r * 0.72) * math.sin(2 * math.pi * i / 36), (Rm - r * 0.72) * math.cos(2 * math.pi * i / 36), zc + r * 0.66) for i in range(36)], 0.016, 'ink', 5, closed=True)
    a = math.radians(140); c = V((Rm * math.sin(a), Rm * math.cos(a), zc + r * 0.9)); t = V((math.cos(a), -math.sin(a), 0))
    p.bar(c - t * 0.2, c + t * 0.2, 0.06, 'tank', 10); p.bar(c + t * 0.2, c + t * 0.26, 0.025, 'steel', 6)
    return [p]


def raft_path(L=3.5, W=1.75, r=0.25, n_arc=12, n_str=5):
    rc = W / 2 - r; hl = L / 2 - r - rc; pts = []
    for i in range(n_str): pts.append((rc, -hl + 2 * hl * i / n_str, 0))
    for i in range(n_arc): a = math.pi * i / n_arc; pts.append((rc * math.cos(a), hl + rc * math.sin(a), 0))
    for i in range(n_str): pts.append((-rc, hl - 2 * hl * i / n_str, 0))
    for i in range(n_arc): a = math.pi + math.pi * i / n_arc; pts.append((rc * math.cos(a), -hl + rc * math.sin(a), 0))
    return pts, rc, hl


def raft():
    p = R('raft', 'r'); r = 0.25; zt = 0.13
    path, rc, hl = raft_path(r=r); path = [(x, y, zt) for (x, y, _) in path]; n = len(path)
    tube_ring(p, path, r, lambda k, i: 'rub_y' if (k // 4) % 2 else 'rub_y2', 12)
    for i in range(2, n, 6):
        c = V(path[i]); t = (V(path[(i + 1) % n]) - V(path[i - 1])).normalized(); o = t.cross(Z).normalized()
        ring_ = [c + (o * math.cos(2 * math.pi * s / 12) + Z * math.sin(2 * math.pi * s / 12)) * (r + 0.005) for s in range(12)]
        p.skin([[q - t * 0.025 for q in ring_], [q + t * 0.025 for q in ring_]], 'seam_y')
    lifeline(p, path, r, 4, 0.08, 0.13, 0.012, 'seam_y')
    # the floor: a sheet sagging between the tubes, with its stiffening battens; the thwart tube across the middle
    fl = [[V((x * (1 - 0.0), y, zt - 0.2 - 0.0)) for (x, y, _) in path]]
    inner = [V((x * 0.5, y * 0.62, zt - 0.3)) for (x, y, _) in path]
    p.skin([fl[0], inner], 'floor', inward=False); p.cap(inner, 'floor', Z)
    for yy in (-0.9, 0.9): p.box3((0, yy, zt - 0.27), X * (rc - 0.1), Y * 0.03, Z * 0.012, 'seam_y')
    p.turn((-rc, 0.0, zt + 0.02), X, [(0.001, 0), (0.15, 0.03), (0.16, rc), (0.15, 2 * rc - 0.03), (0.001, 2 * rc)], 'rub_y', 10)
    # aboard: two paddles, the swimmers' kit bag, a spare air tank, a coil of line, the bailer
    for (x0, s) in ((0.3, 1), (-0.36, -1)):
        p.bar((x0, -1.05, zt - 0.2), (x0 + s * 0.08, 0.5, zt - 0.14), 0.016, 'wood', 6); p.box3((x0 + s * 0.09, 0.72, zt - 0.13), X * 0.085, Y * 0.2, Z * 0.008, 'wood')
    p.box3((0.28, 0.9, zt - 0.1), X * 0.2, Y * 0.28, Z * 0.13, 'bag'); p.box3((0.28, 0.9, zt + 0.035), X * 0.16, Y * 0.2, Z * 0.012, 'olive_dk')
    p.bar((-0.3, 0.72, zt - 0.14), (-0.22, 1.25, zt - 0.08), 0.085, 'tank', 10); p.bar((-0.22, 1.25, zt - 0.08), (-0.21, 1.33, zt - 0.07), 0.03, 'steel', 6)
    for k in range(4): p.rod([(0.05 + (0.16 - k * 0.012) * math.cos(a), -1.1 + (0.16 - k * 0.012) * math.sin(a), zt - 0.24 + k * 0.022) for a in [2 * math.pi * i / 12 for i in range(12)]], 0.013, 'rope', 4, closed=True)
    p.turn((-0.4, -0.95, zt - 0.26), Z, [(0.09, 0), (0.11, 0.16), (0.1, 0.16), (0.085, 0.01)], 'orange', 10)
    # the painter to the collar, fast to a D-ring on the bow
    p.box3((0, hl + rc + r * 0.9, zt + 0.02), X * 0.07, Y * 0.01, Z * 0.06, 'seam_y'); p.rod([(0.04 * math.cos(a), hl + rc + r + 0.03, zt + 0.02 + 0.04 * math.sin(a)) for a in [2 * math.pi * i / 8 for i in range(8)]], 0.008, 'steel', 4, closed=True)
    return [p]


def net():
    """the Billy Pugh net: a floor ring, ribs up to the lifting ring, netting on all sides but the open front, floats"""
    p = R('net', 'r'); r0, r1, zm, zt = 0.46, 0.5, 0.92, 1.86
    def circ(r, z, n=20): return [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
    p.rod(circ(r0, 0.03), 0.028, 'steel', 6, closed=True); p.rod(circ(r1, zm), 0.02, 'steel', 6, closed=True); p.rod(circ(0.07, zt, 10), 0.014, 'steel', 5, closed=True)
    for i in range(20):      # the floats strung round the middle ring
        if i % 2 == 0: a = 2 * math.pi * i / 20; c = V((r1 * math.cos(a), r1 * math.sin(a), zm)); t = V((-math.sin(a), math.cos(a), 0)); p.bar(c - t * 0.06, c + t * 0.06, 0.045, 'rub_o' if i % 4 else 'rub_y', 8)
    ribs = 8
    def rib(a, z):
        if z <= zm: rr = r0 + (r1 - r0) * z / zm
        else: u = (z - zm) / (zt - zm); rr = r1 + (0.07 - r1) * u ** 1.25
        return V((rr * math.cos(a), rr * math.sin(a), z))
    zs = [0.03, 0.3, 0.6, zm, 1.2, 1.5, 1.72, zt]
    for k in range(ribs):
        a = 2 * math.pi * (k + 0.5) / ribs; p.rod([rib(a, z) for z in zs], 0.013, 'steel', 5)
    for k in range(ribs):      # netting: diamonds between the ribs (the front two panels left open below the middle ring)
        a0, a1 = 2 * math.pi * (k + 0.5) / ribs, 2 * math.pi * (k + 1.5) / ribs; front = k in (ribs - 1, 0)
        lv = [0.03, 0.22, 0.41, 0.6, 0.76, zm, 1.1, 1.3, 1.5, 1.68]
        for (za, zb) in zip(lv, lv[1:]):
            if front and zb <= zm + 0.01: continue
            am = (a0 + a1) / 2
            for (pa, pb) in (((a0, za), (am, zb)), ((am, za), (a1, zb)), ((am, za), (a0, zb)), ((a1, za), (am, zb))):
                p.bar(rib(pa[0], pa[1]), rib(pb[0], pb[1]), 0.005, 'rope', 3, cap=False)
    for i in range(6):         # the floor: a web across the bottom ring
        a = math.pi * i / 6; p.bar((r0 * math.cos(a), r0 * math.sin(a), 0.03), (-r0 * math.cos(a), -r0 * math.sin(a), 0.03), 0.008, 'rope', 3, cap=False)
    for rr in (0.15, 0.3): p.rod(circ(rr, 0.03, 14), 0.007, 'rope', 3, closed=True)
    p.rod([(0.07, 0, zt), (0.03, 0, zt + 0.1), (-0.03, 0, zt + 0.1), (-0.07, 0, zt)], 0.012, 'steel', 5)     # the bail the hook takes
    return [p]


if __name__ == '__main__':
    pieces = [q for q in sea_king() + rotor() + tail_rotor() + sea_king(far=True) + collar() + raft() + net() if q]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    if PREVIEW:
        out = sys.argv[-1] if not sys.argv[-1].endswith(('preview', '.py')) else os.path.join(HERE, 'out')
        objs = {q.name: q.obj() for q in pieces}; sc = K.scene
        objs['sk_hub'].location = objs['sk_blades'].location = MAST; objs['sk_tail'].location = TAILHUB
        objs['sea_king_far'].location = (30, 0, 0); objs['collar'].location = (0, -30, 0); objs['raft'].location = (5, -30, 0); objs['net'].location = (9, -30, 0)
        gm = MAT['glass']; gm.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.35
        try: gm.surface_render_method = 'BLENDED'
        except Exception: pass
        bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.01)); pl = bpy.context.object
        pm = bpy.data.materials.new('sea'); pm.use_nodes = True; pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.12, 0.2, 0.3, 1); pl.data.materials.append(pm)
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), 0, math.radians(35)); sc.collection.objects.link(sun)
        sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.7, 0.9, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 1.0
        sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('SAMPLES', 12)); sc.render.resolution_x, sc.render.resolution_y = 900, 560
        sc.view_settings.view_transform = 'Standard'
        try: sc.cycles.use_denoising = True
        except Exception: pass
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens_unit = 'FOV'; cam.data.clip_end = 2000
        shots = os.environ.get('SHOTS', 'right:14,6,3.5:0,0,2.2:50;left:-13,7,2.5:0,-1,2.4:55;door:7,1.2,2.2:0,1.2,1.8:55;nose:2.5,13,2.6:0,4,2.2:45;below:6,5,-6:0,0,2:60;top:6,-8,12:0,-1,2:60;far:44,14,3:30,0,2:40;collar:4,-25,3:0.5,-30,0.3:55;raft:8.5,-27,1.6:5.5,-30,0.1:55;net:11,-28,1.4:9,-30,0.9:50').split(';')
        only = os.environ.get('ONLY')
        for s in shots:
            name, a, b, fov = s.split(':')
            if only and name not in only.split(','): continue
            a = V([float(v) for v in a.split(',')]); b = V([float(v) for v in b.split(',')]); cam.data.angle = math.radians(float(fov))
            pl.hide_render = a.z < 0
            cam.location = a; cam.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(out, f'rec_{name}.png'); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath, flush=True)
        sys.exit(0)
    bake_clear(pieces, OUT, {'h': 2048, 'hg': 64, 'hf': 256, 'r': 2048}, samples=24, ao_strength=0.7, saturation=1.05, gain=1.0)
