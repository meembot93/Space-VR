# Apollo 11 launch morning, "out to the van" (ch22 scene 'van', js/era3/msob.js): the forecourt of the Manned
# Spacecraft Operations Building before dawn, modelled and LIT in Blender. Unlike the other sets (colour + soft
# shadows), this one bakes the whole lighting in place: floodlights, street lamps, the warm doorway, lit offices,
# so the game shows it with an unlit material and it costs four draw calls.
# Game coordinates throughout (x east, y up, z south; the building's face is z = -14, its door x = 0):
#   hero      the astronaut transfer van (a white Clark-Cortez motor home, blue stripe, NASA, door open, cabin inside),
#             two security cars, the rope lines, the paving round them
#   entrance  the building's middle bays: door, lobby, canopy, ramp and rails, planters, four floors of windows
#   ground    forecourt, car park and road with kerbs and painted markings
#   far       the rest of the building and its wings, headquarters across the road, parked cars, lamps, masts, fence
#   vent      the portable ventilator an astronaut carries (lit in the game, not baked in place)
#   fence_mesh  the fence's wire panels (plain quads, u/v in metres: the game gives them a see-through wire picture)
#   python3 -I tools/blender/msob.py            writes models/sets/msob.glb (about 15 min; OUT=path writes elsewhere)
#   python3 -I tools/blender/msob.py preview [dir]   quick renders from the player's spot instead (no bake)
#   SIZE=512 SAMPLES=8 ...                      a fast rough bake
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import setkit as K
from setkit import Piece, M, MAT, srgb
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT') or os.path.join(HERE, '..', '..', 'models', 'sets', 'msob.glb')
PREVIEW = 'preview' in sys.argv
SIZE = int(os.environ.get('SIZE', 2048)); SAMPLES = int(os.environ.get('SAMPLES', 24))
K.reset()
rnd = random.Random(1969)

# where things stand (the same numbers as js/era3/msob.js)
VAN = dict(x=-2.6, z=-5.2, yaw=0.0)                # forward = -z (north, toward the building); the door is on its east side
CARS = [dict(x=9.4, z=-4.6, yaw=0.5), dict(x=-9.0, z=4.5, yaw=2.5)]      # the two security cars
FACE = -14.0                                        # the building's front
SILL = 0.16                                         # the lobby floor above the forecourt (a ramp comes down from it)
RAMP = (-13.4, -10.9)

GM = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))     # game (x, y, z) -> Blender (x, -z, y)
def T(x, y, z): return Matrix.Translation((x, y, z))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
I4 = Matrix()


# ---------------- materials ----------------
def paint(name, c, var=0.1, grime=0.0, scale=2.5, speck=0.05):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(scale, 5).outputs['Fac'], var, 'OVERLAY')
    if speck: col = m.mix(col, m.noise(70, 3, 0.7).outputs['Fac'], speck, 'OVERLAY')
    if grime: col = m.mix(col, m.rgb(srgb(0x4a4840)), m.ramp(m.noise(0.9, 6, 0.8).outputs['Fac'], [(0.55, 0), (0.95, grime)]))
    m.out(col, 0.8)


def glow(name, c, strength, base=0x101010, stripes=0.0):
    m = M(name); bsdf = m.N['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*srgb(base), 1)
    col = m.rgb(srgb(c))
    if stripes:     # venetian blinds: level slats
        w = m.wave(stripes, 'Z', 0.0, 0)
        col = m.mix(col, (0.25, 0.2, 0.12), m.ramp(w.outputs['Fac'], [(0.35, 0), (0.6, 0.7)]))
    else:
        col = m.mix(col, m.noise(0.6, 2).outputs['Fac'], 0.25, 'OVERLAY')
    m.link(col, bsdf.inputs['Emission Color']); bsdf.inputs['Emission Strength'].default_value = strength


paint('concrete', 0xcfcabb, 0.12, 0.35); paint('concrete2', 0xb9b4a4, 0.12, 0.4); paint('granite', 0x4c4a47, 0.2, 0, 14); paint('wallin', 0x1c1c1c)
paint('alu', 0xa9acac, 0.08); paint('steel', 0x3c3e40, 0.1); paint('pole', 0x6e7376, 0.1, 0.2); paint('galv', 0x8d9294, 0.14, 0.2)
paint('glass', 0x141c26, 0.05, 0, 2.5, 0); paint('black', 0x0c0c0d, 0.05); paint('rubber', 0x161616, 0.1); paint('chrome', 0xb8bcc0, 0.05, 0, 2.5, 0)

def tarmac(name, c):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(0.5, 6, 0.6).outputs['Fac'], 0.35, 'OVERLAY')
    col = m.mix(col, m.noise(90, 2, 0.8).outputs['Fac'], 0.3, 'OVERLAY')
    col = m.mix(col, (0.012, 0.012, 0.012), m.ramp(m.noise(0.22, 4, 0.7).outputs['Fac'], [(0.6, 0), (0.75, 0.45)]))          # darker patches
    cr = m.voronoi_edges(0.3, 0.012, vec=m.noise(1.2, 3).outputs['Color'])
    col = m.mix((0.008, 0.008, 0.008), col, cr)
    m.out(col, 0.9)


tarmac('asphalt', 0x4a4a4c); tarmac('asphalt2', 0x3e3e42); paint('kerb', 0xb0ada2, 0.12, 0.3); paint('white', 0xe6e4d8, 0.1, 0.2); paint('yellow', 0xd9b23a, 0.1, 0.2)
paint('hedge', 0x2a4a22, 0.5, 0, 9, 0.3); paint('soil', 0x3a3026, 0.2); paint('terrazzo', 0xb8b0a0, 0.1, 0, 30, 0.3); paint('wood', 0x6a4526, 0.25, 0, 6); paint('plaster', 0xd8d2c0, 0.05)
paint('vwhite', 0xf2f1ea, 0.03, 0.1, 2.5, 0); paint('vblue', 0x1c3c8c, 0.05, 0, 2.5, 0); paint('vin', 0x9a9482, 0.1); paint('seat', 0x7c5a36, 0.12); paint('vfloor', 0x4a4a48, 0.2)
paint('lens', 0xcfd6d8, 0.05, 0, 2.5, 0); paint('red', 0xa81c16, 0.08); paint('rope', 0xdedccf, 0.1); paint('navy', 0x1c2c5c, 0.05, 0, 2.5, 0); paint('flag', 0xb0303a, 0.1)
for i, c in enumerate([0x7a2a2a, 0x2a4a6a, 0xd8d4c4, 0x3a5a4a, 0x26262a, 0x8ab0c0, 0xc8a848, 0xf0efe8]): paint(f'car{i}', c, 0.04, 0.0, 2.5, 0)
m_ = M('paving'); m_.out(m_.mix(m_.brick(srgb(0xa9a698), srgb(0x9d9a8c), srgb(0x5c5a54), 1.5, 1.5, 0.012, vec=m_.obj()).outputs['Color'], m_.noise(3, 5).outputs['Fac'], 0.15, 'OVERLAY'))
m_ = M('grille'); w_ = m_.wave(60, 'Z', 0.0, 0); m_.out(m_.mix(m_.rgb(srgb(0x9a9c9c)), (0.01, 0.01, 0.01), m_.ramp(w_.outputs['Fac'], [(0.4, 0), (0.6, 1)])))
m_ = M('louvre'); w_ = m_.wave(8, 'Z', 0.0, 0); m_.out(m_.mix(m_.rgb(srgb(0x9a968a)), (0.03, 0.03, 0.03), m_.ramp(w_.outputs['Fac'], [(0.4, 0), (0.6, 1)])))
glow('lit', 0xffd9a0, 1.0); glow('lit2', 0xe6f0d8, 0.85); glow('blind', 0xf4dfb0, 0.9, stripes=14); glow('lobbyglass', 0xffe2b0, 0.8)
glow('ceil', 0xfff0d0, 6.0); glow('lamp', 0xf4f8ff, 60.0); glow('lampw', 0xffe6b0, 30.0); glow('tail', 0xff2010, 0.5, 0x400806); glow('amber', 0xffa020, 1.6, 0x402004); glow('dome', 0xff1808, 1.2, 0x500808)


# ---------------- geometry ----------------
class Set(Piece):
    def __init__(self, name):
        super().__init__(name, name); self.m = I4

    def P(self, p): return GM @ self.m @ Vector(p)

    def mat(self, faces, mat):
        i = self.mi(mat)
        for f in faces: f.material_index = i

    def box(self, c, s, mat, rot=None, skip='', only=None, bevel=0.0, m=None):
        """a box centred on c, size s = (x, y, z). skip / only: faces by letter w e b t n s (-x +x -y +y -z +z)"""
        Mx = GM @ self.m @ (m if m is not None else T(*c) @ (rot or I4)) @ Matrix.Diagonal((*s, 1))
        v = [self.bm.verts.new(Mx @ Vector((x, y, z))) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]
        F = {'w': (0, 1, 3, 2), 'e': (4, 6, 7, 5), 'b': (0, 4, 5, 1), 't': (2, 3, 7, 6), 'n': (0, 2, 6, 4), 's': (1, 5, 7, 3)}
        fs = []
        for k, idx in F.items():
            if k in skip or (only and k not in only): continue
            f = self.bm.faces.new([v[i] for i in idx]); fs.append(f)
        self.mat(fs, mat)
        if bevel and not skip and not only:
            edges = list({e for f in fs for e in f.edges})
            out = bmesh.ops.bevel(self.bm, geom=edges, offset=bevel, segments=1, affect='EDGES', profile=0.5)
            self.mat(out['faces'], mat)
        return fs

    def quad(self, pts, mat, face=None):
        """a polygon of local points; face: a local point its front must look toward"""
        q = [self.P(p) for p in pts]
        if face is not None:
            n = (q[1] - q[0]).cross(q[2] - q[0]); c = sum(q, Vector()) / len(q)
            if n.dot(self.P(face) - c) < 0: q = q[::-1]
        f = self.bm.faces.new([self.bm.verts.new(p) for p in q]); f.material_index = self.mi(mat); return f

    def bar(self, a, b, r, mat, segs=8, r2=None, cap=True):
        a, b = self.P(a), self.P(b); d = b - a
        if d.length < 1e-6: return
        self.cyl(tuple(a), r, d.length, mat, segs=segs, axis=tuple(d), r2=r2, cap=cap)

    def tube(self, pts, r, mat, segs=6):
        for a, b in zip(pts, pts[1:]): self.bar(a, b, r, mat, segs)

    def turn(self, c, axis, prof, mats, segs=16):
        """a turned shape: prof = [(radius, distance along the axis), ...], closed if it starts and ends at radius 0"""
        ax = Vector(axis).normalized(); u = ax.orthogonal().normalized(); v = ax.cross(u); c = Vector(c)
        rings = [[self.bm.verts.new(self.P(c + ax * t + (u * math.cos(2 * math.pi * i / segs) + v * math.sin(2 * math.pi * i / segs)) * r)) for i in range(segs if r > 1e-5 else 1)] for r, t in prof]
        fs = []
        for k in range(len(prof) - 1):
            a, b = rings[k], rings[k + 1]
            if len(a) == 1 and len(b) == 1: continue
            for i in range(segs):
                j = (i + 1) % segs
                vs = [a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]]
                f = self.bm.faces.new(vs); f.material_index = self.mi(mats[k] if isinstance(mats, (list, tuple)) else mats); fs.append(f)
        bmesh.ops.recalc_face_normals(self.bm, faces=fs)
        return fs

    def prism(self, pts, xw, mat, strip=None):
        """a side outline [(z, y), ...] given width: x = +-xw(y). strip(i) -> material of the band after point i"""
        n = len(pts); fs = []
        R = [self.bm.verts.new(self.P((xw(y), y, z))) for z, y in pts]; L = [self.bm.verts.new(self.P((-xw(y), y, z))) for z, y in pts]
        fs.append(self.bm.faces.new(R)); fs.append(self.bm.faces.new(L[::-1])); self.mat(fs, mat)
        for i in range(n):
            j = (i + 1) % n
            f = self.bm.faces.new([R[j], R[i], L[i], L[j]]); f.material_index = self.mi((strip(i) if strip else None) or mat); fs.append(f)
        bmesh.ops.recalc_face_normals(self.bm, faces=fs)

    def text(self, s, m, height, mat, depth=0.01, align='CENTER'):
        """lettering in the local x (along) / y (up) plane of m, reading from +z"""
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = height; cu.extrude = depth; cu.align_x = align; cu.resolution_u = 2
        ob = bpy.data.objects.new('t', cu); K.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh()
        tmp = bmesh.new(); tmp.from_mesh(me)
        Mx = GM @ self.m @ m; vm = {v: self.bm.verts.new(Mx @ v.co) for v in tmp.verts}
        for f in tmp.faces:
            if f.normal.z < 0.5: continue          # (the front only)
            self.bm.faces.new([vm[v] for v in f.verts]).material_index = self.mi(mat)
        tmp.free(); ob.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)

    def absorb(self, ob):
        """take in a Blender object's (evaluated) mesh, e.g. after boolean cuts"""
        dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh()
        names = [s.material.name for s in ev.material_slots]
        tmp = bmesh.new(); tmp.from_mesh(me); vm = {v: self.bm.verts.new(ob.matrix_world @ v.co) for v in tmp.verts}
        for f in tmp.faces:
            try: self.bm.faces.new([vm[v] for v in f.verts]).material_index = self.mi(names[f.material_index])
            except ValueError: pass
        tmp.free(); ev.to_mesh_clear()

    def obj(self, smooth=35):
        me = bpy.data.meshes.new(self.name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        loose = [v for v in self.bm.verts if not v.link_faces]
        if loose: bmesh.ops.delete(self.bm, geom=loose, context='VERTS')
        self.bm.to_mesh(me); self.bm.free()
        for m in self.mats: me.materials.append(MAT[m])
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(smooth))
        ob = bpy.data.objects.new(self.name, me); K.scene.collection.objects.link(ob)
        return ob


def cut(target, cutters):
    """boolean-cut Set `target` by the Sets in `cutters`; returns the Blender object (absorb it)"""
    ob = target.obj()
    for c in cutters:
        co = c.obj(); co.hide_render = True
        md = ob.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = co; md.solver = 'EXACT'
        try: md.material_mode = 'TRANSFER'
        except Exception: pass
    return ob


TEMP = []
def temp(name):
    s = Set(name); TEMP.append(s); return s


# ---------------- vehicles ----------------
def wheel(p, x, z, r, w, hub='chrome', segs=16):
    """a wheel on the ground at local (x, z): tyre with a rounded shoulder, a dished rim and a hub cap; outside = sign of x"""
    o = w / 2; s = 1 if x > 0 else -1
    prof = [(0, o + 0.03), (r * 0.22, o + 0.03), (r * 0.5, o - 0.01), (r * 0.6, o - 0.05), (r * 0.63, o), (r * 0.93, o), (r, o * 0.55), (r, -o * 0.55), (r * 0.93, -o), (0, -o)]
    p.turn((x, r, z), (s, 0, 0), prof, ['chrome', hub, hub, 'black', 'rubber', 'rubber', 'rubber', 'rubber', 'rubber'], segs)


def arch(zc, R, y0, yc=None, n=7):
    yc = y0 if yc is None else yc
    return [(zc + R, y0)] + [(zc + R * math.cos(math.pi * i / n), yc + R * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(zc - R, y0)]


def sedan(p, at, paintm, wagon=False, security=False, fine=False):
    """a late-1960s American full-size car, 5.3 m long. Local frame: forward -z, right +x."""
    p.m = T(at['x'], 0, at['z']) @ RY(at['yaw'])
    y0, R, wr, zf, zr = 0.25, 0.43, 0.34, -1.62, 1.52
    body = [(-2.60, 0.30), (-2.66, 0.50), (-2.64, 0.80), (-1.00, 0.88), (1.38, 0.86), (2.60, 0.80), (2.66, 0.52), (2.60, 0.30)]
    ra, fa = arch(zr, R, y0, 0.34), arch(zf, R, y0, 0.34)
    pts = body + ra + fa; nb = len(body), len(body) + len(ra), len(body) + len(ra) + len(fa)
    xw = lambda y: 0.98 - 0.05 * (y - 0.25) / 0.63
    p.prism(pts, xw, paintm, strip=lambda i: 'black' if (nb[0] <= i < nb[1] - 1 or nb[1] <= i < nb[2] - 1) else None)
    g = [(-1.02, 0.86), (-0.45, 1.37), (2.25, 1.38), (2.52, 0.84)] if wagon else [(-1.02, 0.86), (-0.45, 1.37), (0.82, 1.37), (1.44, 0.85)]
    gw = lambda y: 0.93 - 0.19 * (y - 0.86) / 0.51
    p.prism(g, gw, paintm)
    # glass: windscreen, back window, side panes between the pillars
    yb, yt = 0.92, 1.31
    zl = lambda a, b, y: a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])
    for a, b, sgn in ((g[0], g[1], -1), (g[3], g[2], 1)):
        d = Vector((b[0] - a[0], b[1] - a[1])).normalized(); n = Vector((-d.y, d.x)) * 0.008
        if n.x * sgn < 0: n = -n
        q = [(sx * (gw(y) - 0.07), y + n.y, zl(a, b, y) + n.x) for sx, y in ((-1, yb), (1, yb), (1, yt), (-1, yt))]
        p.quad(q, 'glass', face=(0, 1.2, sgn * 9))
    cuts = [zl(g[0], g[1], yb) + 0.07, 0.12, 0.2] + ([1.2, 1.28] if wagon else []) + [zl(g[3], g[2], yb) - 0.09]
    for sx in (-1, 1):
        for k in range(0, len(cuts), 2):
            za, zb = cuts[k], cuts[k + 1]
            zta = max(za, zl(g[0], g[1], yt) + 0.06) if k == 0 else za; ztb = min(zb, zl(g[3], g[2], yt) - 0.07) if k == len(cuts) - 2 else zb
            p.quad([(sx * (gw(yb) + 0.008), yb, za), (sx * (gw(yb) + 0.008), yb, zb), (sx * (gw(yt) + 0.008), yt, ztb), (sx * (gw(yt) + 0.008), yt, zta)], 'glass', face=(sx * 9, 1, 0))
        p.box((sx * (xw(0.62) + 0.006), 0.62, 0), (0.012, 0.025, 4.9), 'chrome', only='ew' if not fine else None)        # the side strip
        for z in (-0.98, 0.16, 1.22): p.box((sx * (xw(0.6) + 0.002), 0.6, z), (0.008, 0.52, 0.012), 'black', only='e' if sx > 0 else 'w')
        for z in (0.0, 1.06): p.box((sx * (xw(0.78) + 0.012), 0.78, z), (0.02, 0.025, 0.13), 'chrome')
        for z in (zf, zr): wheel(p, sx * 0.86, z, wr, 0.2, 'chrome', 16 if fine else 10)
    p.box((-1.04, 0.98, -0.86), (0.06, 0.09, 0.13), 'chrome'); p.box((-0.99, 0.93, -0.86), (0.08, 0.02, 0.02), 'chrome')    # door mirror
    for z, s in ((-2.7, -1), (2.7, 1)):
        p.box((0, 0.4, z), (2.02, 0.13, 0.12), 'chrome', bevel=0.03)
        for sx in (-1, 1): p.box((sx * 0.5, 0.47, z + s * 0.05), (0.07, 0.16, 0.06), 'chrome')
        p.box((0, 0.42, z + s * 0.065), (0.32, 0.15, 0.01), 'white' if s > 0 else 'yellow')        # number plate
    p.box((0, 0.66, -2.665), (1.86, 0.2, 0.03), 'grille')
    for sx in (-1, 1):
        for x in (0.62, 0.83): p.turn((sx * x, 0.66, -2.66), (0, 0, -1), [(0.095, 0), (0.095, 0.035), (0.08, 0.04), (0, 0.05)], ['chrome', 'chrome', 'lens'], 10)
        p.box((sx * 0.62, 0.66, 2.672), (0.56, 0.13, 0.02), 'tail', bevel=0.0)
    p.box((0, 0.66, 2.668), (1.86, 0.17, 0.016), 'chrome')
    if security:
        p.turn((0, 1.37, 0.1), (0, 1, 0), [(0.11, 0), (0.11, 0.03), (0.085, 0.04), (0.08, 0.16), (0.05, 0.2), (0, 0.21)], ['chrome', 'chrome', 'dome', 'dome', 'dome'], 12)
        for sx in (-1, 1):
            p.text('SECURITY', T(sx * (xw(0.72) + 0.004), 0.68, -0.42) @ RY(sx * math.pi / 2) @ RX(-sx * 0.0), 0.13, 'navy', 0.002)
            p.box((sx * (xw(0.5) + 0.003), 0.47, 0), (0.006, 0.07, 4.6), 'navy', only='e' if sx > 0 else 'w')
    p.m = I4


def van(p, at):
    """the astronaut transfer van: a Clark-Cortez motor home, 5.7 m long, white, blue stripe, door open on the right"""
    Mv = T(at['x'], 0, at['z']) @ RY(at['yaw']); p.m = Mv
    Lh, Wh, Y0, Y1, BELT = 2.85, 1.15, 0.36, 2.62, 1.42
    FLOOR, DTOP, DZ0, DZ1 = 0.42, 2.34, -1.12, -0.3            # the door opening
    WZ = (-1.78, 1.6); WR = 0.4
    # the shell: a box, its windscreen raked, corners rounded, a blue band below the windows
    b = temp('vanbody'); b.m = Mv
    b.box((0, (Y0 + Y1) / 2, 0), (Wh * 2, Y1 - Y0, Lh * 2), 'vwhite')
    bm = b.bm
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=b.P((0, BELT, 0)), plane_no=GM @ Mv.to_3x3().to_4x4() @ Vector((0, 1, 0)))
    for v in bm.verts:
        l = Mv.inverted() @ (GM.inverted() @ v.co)
        if l.y > BELT + 0.1 and l.z < 0: v.co = b.P((l.x, l.y, l.z + 0.2))
        if l.y > BELT + 0.1 and l.z > 0: v.co = b.P((l.x, l.y, l.z - 0.05))
    loc = lambda v: Mv.inverted() @ (GM.inverted() @ v.co)
    vert = [e for e in bm.edges if abs(loc(e.verts[0]).x - loc(e.verts[1]).x) < 1e-4 and abs(loc(e.verts[0]).y - loc(e.verts[1]).y) > 0.05 and abs(loc(e.verts[0]).z - loc(e.verts[1]).z) < 0.3]
    bmesh.ops.bevel(bm, geom=vert, offset=0.2, segments=3, affect='EDGES', profile=0.5)
    top = [e for e in bm.edges if all(loc(v).y > Y1 - 1e-3 for v in e.verts)]
    top = [e for e in top if len([f for f in e.link_faces if abs((GM.inverted().to_3x3() @ f.normal).y) > 0.9]) == 1]
    bmesh.ops.bevel(bm, geom=top, offset=0.1, segments=2, affect='EDGES', profile=0.5)
    for yb in (1.12, 1.34):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=b.P((0, yb, 0)), plane_no=GM @ Mv.to_3x3().to_4x4() @ Vector((0, 1, 0)))
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        c = Mv.inverted() @ (GM.inverted() @ f.calc_center_median())
        f.material_index = b.mi('vblue' if 1.12 < c.y < 1.34 else 'vwhite')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # cutters: the cabin (leaving wheel boxes), the wheel arches, the doorway
    cab = temp('vancab'); cab.m = Mv
    cab.box((0, (FLOOR + 2.5) / 2, 0.1), (Wh * 2 - 0.14, 2.5 - FLOOR, Lh * 2 - 0.5), 'vin')
    for f in cab.bm.faces:
        n = GM.inverted().to_3x3() @ f.normal
        if n.y < -0.9: f.material_index = cab.mi('vfloor')
    wb = temp('vanwb'); wb.m = Mv
    for sx in (-1, 1):
        for z in WZ: wb.box((sx * 1.0, 0.5, z), (0.7, 1.0, 1.1), 'vin')
    wells = temp('vanwell'); wells.m = Mv
    for sx in (-1, 1):
        for z in WZ: wells.turn((sx * 0.72, WR + 0.02, z), (sx, 0, 0), [(0, 0), (WR + 0.1, 0), (WR + 0.1, 0.6), (0, 0.6)], 'black', 18)
    door = temp('vandoor'); door.m = Mv
    door.box((Wh, (FLOOR + DTOP) / 2, (DZ0 + DZ1) / 2), (0.4, DTOP - FLOOR, DZ1 - DZ0), 'vin')
    cabo = cut(cab, [wb]); bpy.context.view_layer.update()
    cab2 = temp('vancab2'); cab2.absorb(cabo); cabo.hide_render = True
    ob = cut(b, [cab2, wells, door]); bpy.context.view_layer.update()
    p.absorb(ob)
    for o in list(K.scene.objects):
        if o.name.startswith('van'): bpy.data.objects.remove(o)
    # wheels, bumpers, lights, grille
    for sx in (-1, 1):
        for z in WZ: wheel(p, sx * 0.98, z, WR, 0.24, 'vwhite', 18)
    p.box((0, 0.48, -Lh - 0.05), (2.26, 0.16, 0.12), 'chrome', bevel=0.035); p.box((0, 0.48, Lh + 0.05), (2.26, 0.16, 0.12), 'chrome', bevel=0.035)
    p.box((0, 0.86, -Lh - 0.012), (1.0, 0.3, 0.03), 'grille'); p.box((0, 0.86, -Lh - 0.02), (1.06, 0.36, 0.02), 'chrome', skip='n')
    for sx in (-1, 1):
        for x in (0.66, 0.86): p.turn((sx * x, 0.86, -Lh), (0, 0, -1), [(0.1, 0), (0.1, 0.04), (0.085, 0.05), (0, 0.06)], ['chrome', 'chrome', 'lens'], 12)
        p.box((sx * 0.86, 0.66, -Lh - 0.01), (0.16, 0.07, 0.03), 'amber')
        p.box((sx * 0.9, 0.95, Lh + 0.012), (0.12, 0.3, 0.03), 'tail'); p.box((sx * 0.9, 0.72, Lh + 0.012), (0.12, 0.1, 0.03), 'amber')
        # mirrors on arms at the front corners
        p.tube([(sx * 1.1, 1.75, -Lh + 0.5), (sx * 1.38, 1.8, -Lh + 0.42), (sx * 1.38, 1.5, -Lh + 0.42)], 0.012, 'chrome', 5)
        p.box((sx * 1.38, 1.68, -Lh + 0.4), (0.17, 0.26, 0.03), 'chrome'); p.box((sx * 1.38, 1.68, -Lh + 0.416), (0.14, 0.23, 0.004), 'glass')
    p.box((0, 0.52, Lh + 0.115), (0.3, 0.15, 0.01), 'white')
    for i in range(5): p.box(((i - 2) * 0.42, Y1 - 0.05, -Lh + 0.36), (0.07, 0.04, 0.05), 'amber')            # roof marker lamps
    # windows in rubber frames: windscreen (two panes on the raked front), sides, back
    rake = math.atan2(0.2, Y1 - BELT)
    def pane(m, w, h, frame=0.03):
        p.box(None, (w + frame * 2, h + frame * 2, 0.02), 'rubber', m=m @ T(0, 0, 0.0), skip='n')
        p.box(None, (w, h, 0.008), 'glass', m=m @ T(0, 0, 0.012), only='s')
        p.box(None, (w + frame * 2 + 0.03, h + frame * 2 + 0.03, 0.012), 'chrome', m=m @ T(0, 0, -0.002), skip='n')
    fm = T(0, BELT + 0.02, -Lh) @ RX(rake) @ T(0, 0.5, 0) @ RY(math.pi)
    for sx in (-1, 1): pane(fm @ T(sx * 0.47, 0, 0), 0.86, 0.78)
    for sx in (-1, 1):           # wipers
        p.box(None, (0.5, 0.012, 0.012), 'black', m=fm @ T(sx * 0.47, -0.36, 0.03) @ RZ(0.25))
    ys, hs = 1.93, 0.74
    for sx in (-1, 1):
        sm = T(sx * Wh, ys, 0) @ RY(sx * math.pi / 2)
        zs = [(-1.98, 0.62), (0.42, 1.18), (1.78, 1.18)] if sx > 0 else [(-1.98, 0.62), (-0.82, 1.18), (0.48, 1.18), (1.78, 1.18)]
        for z, w in zs: pane(T(sx * Wh, ys, z) @ RY(sx * math.pi / 2), w, hs)
    pane(T(0, ys, Lh - 0.05), 1.4, 0.66)
    # roof: air conditioner, vent, a gutter rail
    p.box((0, Y1 + 0.11, 0.9), (0.9, 0.22, 1.1), 'vwhite', bevel=0.05); p.box((0, Y1 + 0.1, 0.34), (0.8, 0.14, 0.03), 'grille')
    p.box((0.3, Y1 + 0.05, -1.2), (0.36, 0.1, 0.36), 'vwhite', bevel=0.03)
    for sx in (-1, 1): p.box((sx * (Wh - 0.02), Y1 - 0.14, 0), (0.03, 0.03, Lh * 2 - 0.6), 'chrome')
    # the open door (hinged on its front edge, swung right round against the side), its step, a grab rail
    dw, dh = DZ1 - DZ0, DTOP - FLOOR
    dm = T(Wh + 0.02, FLOOR + dh / 2, DZ0) @ RY(math.radians(-165)) @ T(0, 0, dw / 2)     # leaf along local z
    p.box(None, (0.045, dh, dw), 'vwhite', m=dm, bevel=0.01)
    p.box(None, (0.05, 0.22, dw + 0.002), 'vblue', m=dm @ T(0, 1.23 - FLOOR - dh / 2, 0))
    p.box(None, (0.055, 0.72, dw - 0.2), 'rubber', m=dm @ T(0, ys - FLOOR - dh / 2, 0)); p.box(None, (0.06, 0.66, dw - 0.26), 'glass', m=dm @ T(0, ys - FLOOR - dh / 2, 0))
    p.box(None, (0.09, 0.03, 0.14), 'chrome', m=dm @ T(0, -0.05, dw / 2 - 0.1))
    p.box((Wh + 0.16, 0.2, (DZ0 + DZ1) / 2), (0.3, 0.035, dw - 0.08), 'galv');
    for z in (DZ0 + 0.06, DZ1 - 0.06): p.bar((Wh + 0.02, 0.4, z), (Wh + 0.28, 0.2, z), 0.012, 'galv', 5)
    p.bar((Wh - 0.09, 1.0, DZ1 - 0.06), (Wh - 0.09, 1.9, DZ1 - 0.06), 0.014, 'chrome', 6)
    # NASA lettering on both flanks and the tail, a flag by the door
    p.text('NASA', T(Wh + 0.004, 0.62, 0.42) @ RY(math.pi / 2), 0.3, 'vblue', 0.002)
    p.text('NASA', T(-Wh - 0.004, 0.62, -0.1) @ RY(-math.pi / 2), 0.3, 'vblue', 0.002)
    p.text('NASA', T(0, 1.5, Lh + 0.004), 0.16, 'vblue', 0.002)
    fm2 = T(Wh + 0.004, 1.02, 0.02) @ RY(math.pi / 2)
    p.box(None, (0.26, 0.15, 0.003), 'white', m=fm2, only='s')
    for i in range(4): p.box(None, (0.26, 0.019, 0.004), 'flag', m=fm2 @ T(0, -0.065 + i * 0.0425, 0), only='s')
    p.box(None, (0.11, 0.08, 0.005), 'navy', m=fm2 @ T(-0.075, 0.035, 0), only='s')
    # inside: bench seats along the far wall and across the back, the driver's seat back, a dim roof lamp
    for z0, z1 in ((-0.9, 0.6), (0.75, 2.2)):
        zc, zl = (z0 + z1) / 2, z1 - z0
        p.box((-Wh + 0.35, FLOOR + 0.36, zc), (0.5, 0.14, zl), 'seat', bevel=0.03); p.box((-Wh + 0.35, FLOOR + 0.15, zc), (0.46, 0.3, zl - 0.06), 'vfloor')
        p.box((-Wh + 0.14, FLOOR + 0.72, zc), (0.12, 0.6, zl), 'seat', bevel=0.03)
    p.box((0.45, FLOOR + 0.36, 2.2), (1.1, 0.14, 0.5), 'seat', bevel=0.03); p.box((0.45, FLOOR + 0.72, 2.42), (1.1, 0.6, 0.12), 'seat', bevel=0.03)
    for sx in (-1, 1): p.box((sx * 0.5, FLOOR + 0.62, -1.5), (0.5, 1.0, 0.12), 'seat', bevel=0.03)
    p.box((0, 2.49, 0.2), (0.3, 0.02, 0.5), 'ceil', only='b')
    p.m = I4


# ---------------- the building ----------------
def bays(p, x0, n, floors, near=True, parapet=1.3, wd=6.0, lit=0.2, skipbay=None, base='concrete2', ends=(True, True)):
    """a 1960s office front facing +z at local z = 0: n bays of width wd from x0, pilasters between, ribbon windows
    set back under spandrel panels. floors: [(y of the floor, y of the sill, y of the window head), ...]"""
    top = floors[-1][2]; H = top + parapet
    for k in range(n + 1):
        if (k == 0 and not ends[0]) or (k == n and not ends[1]): continue
        x = x0 + k * wd
        p.box((x, H / 2, 0.02), (0.5, H, 0.7), 'concrete', skip='bn' + ('' if near else 't'))
    edges = [0] + [y for f in floors for y in (f[1], f[2])] + [H]
    for k in range(n):
        xa, xb = x0 + k * wd + 0.25, x0 + (k + 1) * wd - 0.25; xc, w = (xa + xb) / 2, xb - xa
        if skipbay == k: p.box((xc, (floors[0][2] + H) / 2, -0.32), (w + 0.5, H - floors[0][2], 0.04), 'wallin', only='s')
        else: p.box((xc, H / 2, -0.32), (w + 0.5, H, 0.04), 'wallin', only='s')
        for i in range(0, len(edges), 2):
            if skipbay == k and i == 0: continue
            ya, yb = edges[i], edges[i + 1]
            if skipbay == k and i == 2: ya = floors[0][2] + 0.45
            p.box((xc, (ya + yb) / 2, -0.15), (w, yb - ya, 0.3), base if i == 0 else 'concrete', only='stb' if i else 'st')
            if near and i: p.box((xc, ya + 0.04, 0.0), (w, 0.08, 0.06), 'alu', skip='n')                   # drip edge / window head
        for fi, (yf, ys, yh) in enumerate(floors):
            if skipbay == k and fi == 0: continue
            panes = 4; pw = w / panes
            room = rnd.random() < lit; kind = rnd.choice(['lit', 'lit2', 'blind', 'lit'])
            for j in range(panes):
                if j == 2: room = rnd.random() < lit; kind = rnd.choice(['lit', 'lit2', 'blind'])
                p.box((xa + pw * (j + 0.5), (ys + yh) / 2, -0.25), (pw, yh - ys, 0.02), kind if room else 'glass', only='s')
                if j: p.box((xa + pw * j, (ys + yh) / 2, -0.21), (0.06, yh - ys, 0.1), 'alu', only='sew' if near else 's')
            if near:
                p.box((xc, ys + (yh - ys) * 0.68, -0.22), (w, 0.05, 0.07), 'alu', only='stb')
                p.box((xc, ys + 0.03, -0.2), (w, 0.06, 0.12), 'alu', only='st')
    p.box((x0 + n * wd / 2, H + 0.08, -0.05), (n * wd + 0.6, 0.16, 0.9), 'concrete2', skip='n' if near else 'nt')        # coping
    return H


FLOORS = [(0, 1.0, 3.0), (4.0, 5.0, 6.9), (7.6, 8.6, 10.5), (11.2, 12.2, 14.1)]


def entrance(p):
    p.m = T(0, 0, FACE)
    H = bays(p, -9, 3, FLOORS, near=True, skipbay=1)
    p.m = I4
    z = FACE
    # the recessed doorway: granite piers and lintel, an aluminium shop-front with the two doors swung in, the lobby
    for sx in (-1, 1): p.box((sx * 2.5, 1.72, z - 0.3), (0.5, 3.45, 0.6), 'granite', skip='bn')
    p.box((0, 3.25, z - 0.3), (5.5, 0.4, 0.6), 'granite', skip='n')
    zd = z - 0.6
    lob = dict(x=2.25, z0=zd, z1=zd - 5.2, y0=SILL, y1=3.05)
    c = (0, 1.6, zd - 2.5)
    p.quad([(-lob['x'], lob['y0'], lob['z0'] + 0.6), (lob['x'], lob['y0'], lob['z0'] + 0.6), (lob['x'], lob['y0'], lob['z1']), (-lob['x'], lob['y0'], lob['z1'])], 'terrazzo', face=(0, 9, zd - 2))
    p.quad([(-lob['x'], lob['y1'], lob['z0']), (lob['x'], lob['y1'], lob['z0']), (lob['x'], lob['y1'], lob['z1']), (-lob['x'], lob['y1'], lob['z1'])], 'plaster', face=c)
    p.quad([(-lob['x'], lob['y0'], lob['z1']), (lob['x'], lob['y0'], lob['z1']), (lob['x'], lob['y1'], lob['z1']), (-lob['x'], lob['y1'], lob['z1'])], 'wood', face=c)
    for sx in (-1, 1): p.quad([(sx * lob['x'], lob['y0'], lob['z0']), (sx * lob['x'], lob['y0'], lob['z1']), (sx * lob['x'], lob['y1'], lob['z1']), (sx * lob['x'], lob['y1'], lob['z0'])], 'plaster', face=c)
    for ix in (-1, 1):
        for iz in range(3): p.box((ix * 1.0, lob['y1'] - 0.01, zd - 0.9 - iz * 1.6), (1.2, 0.02, 0.6), 'ceil', only='b')
    # the lobby's back wall: a round emblem, a clock, the reception desk, a bench
    p.turn((0, 2.0, lob['z1'] + 0.02), (0, 0, 1), [(0, 0.0), (0.5, 0.0), (0.5, 0.03), (0.42, 0.035), (0, 0.035)], ['chrome', 'chrome', 'chrome', 'navy'], 20)
    p.turn((1.5, 2.45, lob['z1'] + 0.02), (0, 0, 1), [(0, 0.0), (0.17, 0.0), (0.17, 0.04), (0, 0.04)], ['black', 'black', 'white'], 14)
    p.box((-1.2, SILL + 0.52, lob['z1'] + 0.9), (1.9, 1.04, 0.6), 'wood', skip='b'); p.box((-1.2, SILL + 1.06, lob['z1'] + 0.9), (2.0, 0.05, 0.7), 'granite')
    p.box((1.75, SILL + 0.42, zd - 2.6), (0.5, 0.1, 1.6), 'seat', bevel=0.02)
    for dz in (-0.7, 0.7): p.box((1.75, SILL + 0.2, zd - 2.6 + dz), (0.4, 0.38, 0.05), 'steel')
    # shop-front: head, jambs, side lights and transom (lit from the lobby), the doors open inward
    DW, DH = 1.25, 2.35
    p.box((0, SILL + DH + 0.04, zd), (4.5, 0.08, 0.1), 'alu'); p.box((0, 3.02, zd), (4.5, 0.07, 0.1), 'alu'); p.box((0, SILL + 0.03, zd), (4.5, 0.06, 0.1), 'alu', skip='b')
    for x in (-2.22, -DW, DW, 2.22): p.box((x, (SILL + 3.05) / 2, zd), (0.07, 3.05 - SILL, 0.1), 'alu')
    for sx in (-1, 1): p.box((sx * (DW + 2.22) / 2, SILL + DH / 2, zd - 0.02), (2.22 - DW - 0.07, DH, 0.01), 'lobbyglass', only='s')
    p.box((0, SILL + DH + 0.36, zd - 0.02), (4.4, 0.56, 0.01), 'lobbyglass', only='s'); p.box((0, SILL + DH + 0.36, zd), (0.07, 0.6, 0.1), 'alu')
    for sx in (-1, 1):
        hm = T(sx * (DW - 0.04), SILL, zd - 0.03) @ RY(sx * math.radians(-96))      # leaf from the hinge, along local +x for sx=-1
        s2 = -sx
        for xx in (0.03, DW - 0.07): p.box(None, (0.06, DH - 0.02, 0.045), 'alu', m=hm @ T(s2 * xx, DH / 2, 0))
        for yy, hh in ((0.09, 0.18), (DH - 0.06, 0.1), (1.0, 0.035)): p.box(None, (DW - 0.04, hh, 0.045 if hh > 0.04 else 0.09), 'alu' if hh > 0.04 else 'chrome', m=hm @ T(s2 * (DW - 0.04) / 2, yy, 0))
    # the porch landing, the ramp down to the forecourt with its kerbs and handrails
    z0, z1 = RAMP
    p.quad([(-2.2, SILL, zd), (2.2, SILL, zd), (2.2, SILL, z0), (-2.2, SILL, z0)], 'paving', face=(0, 9, -13.8))
    p.quad([(-1.5, SILL, z0), (1.5, SILL, z0), (1.5, 0, z1), (-1.5, 0, z1)], 'paving', face=(0, 9, -12))
    p.quad([(-2.2, SILL, z0), (-1.5, SILL, z0), (-1.5, 0, z0), (-2.2, 0, z0)], 'concrete2', face=(-1.8, 0, 0)); p.quad([(2.2, SILL, z0), (1.5, SILL, z0), (1.5, 0, z0), (2.2, 0, z0)], 'concrete2', face=(1.8, 0, 0))
    for sx in (-1, 1):
        x = sx * 1.56
        for a, b in (((x, SILL + 0.06, z0 + 0.05), (x, 0.06, z1)),):
            p.quad([(x - 0.07, a[1], a[2]), (x + 0.07, a[1], a[2]), (x + 0.07, b[1], b[2]), (x - 0.07, b[1], b[2])], 'concrete2', face=(x, 9, -12))
            for s in (-1, 1): p.quad([(x + s * 0.07, a[1], a[2]), (x + s * 0.07, b[1], b[2]), (x + s * 0.07, 0, b[2]), (x + s * 0.07, 0, a[2])], 'concrete2', face=(x + s * 5, 0.05, -12))
            p.quad([(x - 0.07, b[1], b[2]), (x + 0.07, b[1], b[2]), (x + 0.07, 0, b[2]), (x - 0.07, 0, b[2])], 'concrete2', face=(x, 0, 0))
        rail = [(x, SILL + 0.92, z0 + 0.1), (x, 0.94, z1 - 0.05)]
        for h in (0, -0.42): p.bar((rail[0][0], rail[0][1] + h, rail[0][2]), (rail[1][0], rail[1][1] + h, rail[1][2]), 0.022, 'alu', 8)
        for t in (0, 0.5, 1):
            zz = rail[0][2] + (rail[1][2] - rail[0][2]) * t; yy = rail[0][1] + (rail[1][1] - rail[0][1]) * t
            p.bar((x, yy - 0.92, zz), (x, yy, zz), 0.022, 'alu', 8)
    # the canopy: a slab on two steel columns, lamps in its soffit, the building's name on its edge
    p.box((0, 3.62, z + 1.72), (7.6, 0.3, 3.44), 'concrete', bevel=0.0); p.box((0, 3.62, z + 3.45), (7.66, 0.36, 0.04), 'alu', skip='n');
    for sx in (-1, 1):
        p.box((sx * 3.81, 3.62, z + 1.73), (0.04, 0.36, 3.48), 'alu', skip='e' if sx < 0 else 'w')
        p.bar((sx * 3.4, 0, z + 3.1), (sx * 3.4, 3.47, z + 3.1), 0.085, 'steel', 12); p.box((sx * 3.4, 0.03, z + 3.1), (0.36, 0.06, 0.36), 'steel')
    for ix in (-1.5, 0, 1.5):
        for iz in (0.9, 2.4): p.turn((ix * 1.6, 3.47, z + iz), (0, -1, 0), [(0, 0), (0.14, 0), (0.14, 0.015), (0.11, 0.02), (0, 0.02)], ['chrome', 'chrome', 'chrome', 'lampw'], 10)
    p.text('MANNED SPACECRAFT OPERATIONS BUILDING', T(0, 3.53, z + 3.474), 0.19, 'steel', 0.004)
    # planters with clipped hedges either side of the ramp, a flagpole, a litter bin, a wall sign
    for sx in (-1, 1):
        xc = sx * 5.6
        for dz, dx in ((0.55, 0), (-0.55, 0)): p.box((xc, 0.25, z + 1.3 + dz), (5.6, 0.5, 0.14), 'concrete2', skip='b')
        for dx in (-2.73, 2.73): p.box((xc + dx, 0.25, z + 1.3), (0.14, 0.5, 0.96), 'concrete2', skip='b')
        hedge(p, (xc, 0.78, z + 1.3), (5.2, 0.7, 0.8))
        p.box((sx * 6.0, 2.3, z - 0.02 + 0.39), (0.2, 0.3, 0.12), 'steel'); p.box((sx * 6.0, 2.14, z + 0.39), (0.14, 0.02, 0.08), 'lampw', only='b')     # a lamp on the pilaster... (bay edge)
    p.box((3.9, 1.55, z + 0.385), (0.9, 0.5, 0.03), 'navy', skip='n'); p.text('NASA', T(3.9, 1.52, z + 0.404), 0.16, 'white', 0.002); p.text('JOHN F. KENNEDY SPACE CENTER', T(3.9, 1.38, z + 0.404), 0.04, 'white', 0.002)
    p.turn((2.6, 0, z + 2.6), (0, 1, 0), [(0, 0), (0.2, 0), (0.24, 0.8), (0.2, 0.84), (0, 0.84)], ['steel', 'galv', 'galv', 'black'], 12)
    return H


def hedge(p, c, s):
    before = set(p.bm.faces)
    res = bmesh.ops.create_cube(p.bm, size=1.0, matrix=GM @ p.m @ T(*c) @ Matrix.Diagonal((*s, 1)))
    es = list({e for v in res['verts'] for e in v.link_edges})
    bmesh.ops.subdivide_edges(p.bm, edges=es, cuts=3, use_grid_fill=True)
    fs = [f for f in p.bm.faces if f not in before]
    for v in {v for f in fs for v in f.verts}: v.co += Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.04
    p.mat(fs, 'hedge')


def rope_line(p, pts, sag=0.12):
    """posts with a ball top and a rope sagging between them"""
    for a, b in zip(pts, pts[1:]):
        n = 6; q = []
        for i in range(n + 1):
            t = i / n; q.append((a[0] + (b[0] - a[0]) * t, 0.95 - sag * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t))
        p.tube(q, 0.016, 'rope', 6)
    for x, z in pts:
        p.turn((x, 0, z), (0, 1, 0), [(0, 0), (0.16, 0), (0.16, 0.02), (0.03, 0.05), (0.025, 0.96), (0.045, 0.98), (0.05, 1.02), (0.03, 1.06), (0, 1.07)], 'chrome', 10)


def street_lamp(p, x, z, yaw, h=7.5, arm=1.8, lights=None, power=900, color=(0.75, 0.92, 1.0)):
    p.m = T(x, 0, z) @ RY(yaw)
    p.bar((0, 0, 0), (0, h, 0), 0.09, 'pole', 8, r2=0.055); p.box((0, 0.2, 0), (0.3, 0.4, 0.3), 'pole', skip='b')
    p.tube([(0, h - 0.05, 0), (0, h + 0.35, -arm * 0.45), (0, h + 0.42, -arm)], 0.04, 'pole', 6)
    p.box((0, h + 0.4, -arm - 0.3), (0.3, 0.14, 0.75), 'galv', bevel=0.03); p.box((0, h + 0.325, -arm - 0.32), (0.22, 0.02, 0.5), 'lamp', only='b')
    w = p.m @ Vector((0, h + 0.2, -arm - 0.32)); p.m = I4
    if lights is not None: lights.append(dict(kind='POINT', at=tuple(w), power=power, color=color, r=0.15))
    return w


def flood_mast(p, x, z, aim, h=12.0, lights=None, power=9000, glows=None):
    p.bar((x, 0, z), (x, h, z), 0.17, 'pole', 10, r2=0.09); p.box((x, 0.3, z), (0.6, 0.6, 0.6), 'concrete2', skip='b')
    d = Vector((aim[0] - x, 0, aim[1] - z)).normalized(); yaw = math.atan2(-d.x, -d.z)
    p.m = T(x, h, z) @ RY(yaw)
    p.box((0, 0.1, 0), (2.4, 0.1, 0.1), 'pole'); p.box((0, -0.6, 0), (2.4, 0.08, 0.08), 'pole')
    for sx in (-1, 1): p.box((sx * 1.16, -0.25, 0), (0.08, 0.7, 0.08), 'pole')
    for i in range(4):
        for j in range(2):
            m = T((i - 1.5) * 0.6, 0.38 - j * 0.72, -0.12) @ RX(-0.6)
            p.box(None, (0.44, 0.4, 0.26), 'steel', m=m, bevel=0.03); p.box(None, (0.36, 0.32, 0.01), 'lamp', m=m @ T(0, 0, -0.136), only='n')
    w = p.m @ Vector((0, 0, -0.4)); p.m = I4
    if lights is not None: lights.append(dict(kind='SPOT', at=tuple(w), to=(aim[0], 0, aim[1]), power=power, color=(0.9, 0.95, 1.0), r=0.4, cone=1.9))
    if glows is not None: glows.append(tuple(round(v, 2) for v in w))


def fence(p, mesh, pts, h=2.0, gap=2.6):
    """a chain-link fence along a path of (x, z): posts, top and bottom rails, barbed wire on leaning arms"""
    for (xa, za), (xb, zb) in zip(pts, pts[1:]):
        L = math.hypot(xb - xa, zb - za); n = max(1, round(L / gap)); dx, dz = (xb - xa) / L, (zb - za) / L
        for i in range(n + 1):
            x, z = xa + dx * L * i / n, za + dz * L * i / n
            p.bar((x, 0, z), (x, h, z), 0.035, 'galv', 6); p.bar((x, h, z), (x + dz * 0.25, h + 0.3, z - dx * 0.25), 0.02, 'galv', 4)
        for y, r in ((h - 0.03, 0.022), (0.08, 0.012)): p.bar((xa, y, za), (xb, y, zb), r, 'galv', 5)
        for t in (0.35, 0.65, 0.95): p.bar((xa + dz * 0.25 * t, h + 0.3 * t, za - dx * 0.25 * t), (xb + dz * 0.25 * t, h + 0.3 * t, zb - dx * 0.25 * t), 0.006, 'galv', 3)
        vs = [mesh.bm.verts.new(GM @ Vector(q)) for q in ((xa, 0.06, za), (xb, 0.06, zb), (xb, h - 0.03, zb), (xa, h - 0.03, za))]
        f = mesh.bm.faces.new(vs); uv = mesh.bm.loops.layers.uv.verify()
        for l, (u, v) in zip(f.loops, ((0, 0), (L, 0), (L, h), (0, h))): l[uv].uv = (u, v)


# ---------------- build everything ----------------
LIGHTS, GLOWS = [], []
hero, ent, ground, far = Set('hero'), Set('entrance'), Set('ground'), Set('far')
fmesh = Set('fence_mesh')

van(hero, VAN)
for c in CARS: sedan(hero, c, 'car7', security=True, fine=True)
EROPE = [(1.55, -10.5), (1.55, -9.0), (1.55, -7.5), (1.55, -6.0), (1.55, -4.5)]
WROPE = [(-1.55, -10.5), (-1.55, -9.4), (-1.55, -8.5)]
rope_line(hero, EROPE); rope_line(hero, WROPE)
NEAR = (-7.0, 12.0, -10.8, 6.0)             # the fine-grained paving round the player: x0, x1, z0, z1


def slab(p, x0, x1, z0, z1, mat, y=0.0):
    if x1 - x0 < 1e-3 or z1 - z0 < 1e-3: return
    p.box(((x0 + x1) / 2, y - 0.005, (z0 + z1) / 2), (x1 - x0, 0.01, z1 - z0), mat, only='t')


def stripe(p, a, b, w, mat='white'):
    """a painted line on the ground from a to b (x, z); lands in hero or ground, whichever paving it is on"""
    d = Vector((b[0] - a[0], 0, b[1] - a[1])); L = d.length; c = ((a[0] + b[0]) / 2, 0.004, (a[1] + b[1]) / 2)
    p.box(None, (w, 0.004, L), mat, m=T(*c) @ RY(math.atan2(d.x, d.z)), only='t')


def where(x, z): return hero if NEAR[0] <= x <= NEAR[1] and NEAR[2] <= z <= NEAR[3] else ground


FX0, FX1, FZ1 = -15.5, 18.0, 30.0          # the forecourt's asphalt
slab(hero, *NEAR[:2], *NEAR[2:], 'asphalt')
slab(ground, FX0, NEAR[0], -10.8, FZ1, 'asphalt'); slab(ground, NEAR[1], FX1, -10.8, FZ1, 'asphalt'); slab(ground, NEAR[0], NEAR[1], NEAR[3], FZ1, 'asphalt')
slab(ground, -33, -9, FACE, -10.8, 'paving'); slab(ground, 9, 33, FACE, -10.8, 'paving')
slab(ent, -9, 9, FACE, -10.8, 'paving')
for x0, x1 in ((-33, -2.0), (2.0, 33)):       # the kerb along the pavement, dropped at the ramp
    (ground if abs(x0) > 9 or abs(x1) > 9 else ent).box(((x0 + x1) / 2, 0.01, -10.74), (x1 - x0, 0.02, 0.14), 'kerb', only='t')
# the van's bay, a hatched keep-clear zone, parking bays along the fence side, lane lines
vb = (VAN['x'] - 1.75, VAN['x'] + 1.45, VAN['z'] - 3.4, VAN['z'] + 3.4)
for a, b in (((vb[0], vb[2]), (vb[0], vb[3])), ((vb[0], vb[3]), (vb[1], vb[3])), ((vb[1], vb[3]), (vb[1], vb[3] - 2.6))): stripe(hero, a, b, 0.1)
for i in range(7): stripe(hero, (3.4 + i * 1.0, 3.2), (5.4 + i * 1.0, 5.6), 0.14, 'yellow') if 3.4 + i * 1.0 + 2 < NEAR[1] else None
stripe(hero, (3.2, 3.2), (11.4, 3.2), 0.1, 'yellow'); stripe(hero, (3.2, 5.6), (11.4, 5.6), 0.1, 'yellow')
for i in range(8):
    z = -9.5 + i * 3.0
    stripe(ground, (FX0 + 0.3, z), (FX0 + 5.3, z), 0.1)
for i in range(6): stripe(ground, (2.0, 8.5 + i * 4.0), (2.0, 10.5 + i * 4.0), 0.12)
# kerbs round the forecourt, the drive out to the road
for a, b in (((FX0, -10.8), (FX0, FZ1)), ((FX1, -10.8), (FX1, FZ1)), ((FX0, FZ1), (-5, FZ1)), ((5, FZ1), (FX1, FZ1))):
    c = ((a[0] + b[0]) / 2, 0.07, (a[1] + b[1]) / 2); horiz = abs(b[0] - a[0]) > 0.1
    ground.box(c, (abs(b[0] - a[0]) + 0.16, 0.14, 0.16) if horiz else (0.16, 0.14, abs(b[1] - a[1]) + 0.16), 'kerb', skip='b')
slab(ground, -5, 5, FZ1, 36, 'asphalt')
# the car park east of the forecourt: asphalt, bay lines, cars; a link from the forecourt
PX0, PX1, PZ0, PZ1 = 21.5, 45.5, -10.0, 19.5
slab(ground, PX0, PX1, PZ0, PZ1, 'asphalt2'); slab(ground, FX1, PX0, 8, 13.5, 'asphalt2')
for i in range(28):
    col, row = i % 7, i // 7; x, z = 24.4 + col * 3.0, -6.3 + row * 7.0
    if rnd.random() < 0.2 and row: continue
    sedan(far, dict(x=x + rnd.uniform(-0.15, 0.15), z=z + rnd.uniform(-0.3, 0.3), yaw=(math.pi if row % 2 else 0) + rnd.uniform(-0.04, 0.04)), f'car{rnd.randrange(8)}', wagon=rnd.random() < 0.3)
for row in range(4):
    for col in range(8): stripe(ground, (22.9 + col * 3.0, -6.3 + row * 7.0 - 2.8), (22.9 + col * 3.0, -6.3 + row * 7.0 + 2.8), 0.1)
# the road along the south side: asphalt, dashes, edge lines, lamps; the headquarters building beyond it
RZ0, RZ1 = 36.0, 44.0
slab(far, -70, 90, RZ0, RZ1, 'asphalt2')
for i in range(26): stripe(far, (-68 + i * 6.0, 40), (-65 + i * 6.0, 40), 0.14)
for z in (RZ0 + 0.3, RZ1 - 0.3): stripe(far, (-70, z), (90, z), 0.1)
for i in range(8):
    x = -62 + i * 20
    if abs(x) < 8: x += 9
    street_lamp(far, x, 34.6, math.pi, lights=LIGHTS)
for x, z, yaw in ((19.7, -4, math.pi / 2), (19.7, 16, math.pi / 2), (33.5, 22, 0)): street_lamp(far, x, z, yaw, lights=LIGHTS, power=1100)
flood_mast(far, -13.5, -2.5, (-1.5, -7.0), lights=LIGHTS, glows=GLOWS); flood_mast(far, 14.5, 7.5, (3.0, -3.0), lights=LIGHTS, glows=GLOWS, power=7000)
# the building: the middle three bays in fine grain, the rest and the wings coarser; roof plant
H = entrance(ent)
for x0, n in ((-33, 4), (9, 4)):
    far.m = T(0, 0, FACE); bays(far, x0, n, FLOORS, near=False, ends=(x0 < 0, x0 > 0)); far.m = I4
for sx in (-1, 1):
    far.m = T(sx * 45, 0, FACE - 3); bays(far, -12, 4, FLOORS[:2], near=False, parapet=1.6); far.m = I4
    far.box((sx * 33.1, H / 2, FACE - 4), (0.3, H, 8), 'concrete', only='e' if sx > 0 else 'w')
    far.box((sx * 57.1, 4.2, FACE - 9), (0.3, 8.5, 12), 'concrete', only='e' if sx > 0 else 'w')
for i in range(6): far.box((-27 + i * 10.6, H + 1.3, FACE - 5), (4.2, 2.2, 3), 'louvre', skip='b')
far.bar((12, H, FACE - 4), (12, H + 7, FACE - 4), 0.05, 'pole', 5); far.bar((-20, H, FACE - 3), (-20, H + 4, FACE - 3), 0.04, 'pole', 5)
far.m = T(10, 0, 67) @ RY(math.pi); bays(far, -36, 12, FLOORS[:3], near=False, lit=0.14); far.m = I4
# the fence: down the west side of the forecourt and along the road
fence(far, fmesh, [(-17.0, FACE + 0.2), (-17.0, 33.0), (-62.0, 33.0)])
# a flagpole on the lawn east of the door
far.bar((11.5, 0, -12.2), (11.5, 9, -12.2), 0.06, 'galv', 8, r2=0.035); far.turn((11.5, 9, -12.2), (0, 1, 0), [(0, 0), (0.07, 0.05), (0, 0.1)], 'chrome', 8)
fl = [(11.56 + 0.3 * i, 8.9 - 0.012 * i * i, -12.2 + 0.05 * math.sin(i * 1.3)) for i in range(6)]
for a, b in zip(fl, fl[1:]):
    far.quad([a, b, (b[0], b[1] - 0.95, b[2]), (a[0], a[1] - 0.95, a[2])], 'flag', face=(11, 8, 9)); far.quad([a, b, (b[0], b[1] - 0.95, b[2]), (a[0], a[1] - 0.95, a[2])], 'flag', face=(11, 8, -99))

# lamps that light the scene: the lobby and canopy (warm), the van's roof lamp (dim)
LIGHTS += [dict(kind='POINT', at=(0, 2.7, FACE - 2.2), power=420, color=(1.0, 0.8, 0.55), r=0.3), dict(kind='POINT', at=(0, 3.2, FACE + 1.7), power=300, color=(1.0, 0.82, 0.6), r=0.25),
           dict(kind='POINT', at=(VAN['x'], 2.3, VAN['z'] + 0.2), power=14, color=(1.0, 0.85, 0.65), r=0.1)]

# the press: two lamps on stands by the east rope, a film camera on a wooden tripod; sawhorse barriers at the kerb
def stand(p, x, z, aim, h=2.5, lamp=True):
    for a in range(3):
        an = a * 2.094 + 0.4; p.bar((x + math.cos(an) * 0.55, 0, z + math.sin(an) * 0.55), (x, 0.9, z), 0.014, 'steel', 5)
    p.bar((x, 0.5, z), (x, h, z), 0.016, 'chrome', 6)
    d = Vector((aim[0] - x, 0, aim[1] - z)).normalized(); p.m = T(x, h, z) @ RY(math.atan2(-d.x, -d.z)) @ RX(-0.35)
    if lamp:
        p.turn((0, 0, 0.1), (0, 0, -1), [(0, 0), (0.09, 0), (0.17, 0.2), (0.16, 0.2), (0, 0.16)], ['steel', 'steel', 'steel', 'lampw'], 12)
        w = p.m @ Vector((0, 0, -0.25)); LIGHTS.append(dict(kind='SPOT', at=tuple(w), to=(aim[0], 1.0, aim[1]), power=420, color=(1.0, 0.86, 0.66), r=0.12, cone=1.2)); PRESS.append(tuple(round(v, 2) for v in w))
    else:
        p.box((0, 0.12, 0), (0.16, 0.24, 0.42), 'black', bevel=0.02); p.turn((0, 0.12, -0.21), (0, 0, -1), [(0, 0), (0.06, 0), (0.07, 0.14), (0.05, 0.14), (0, 0.1)], ['black', 'black', 'black', 'glass'], 10)
        for dz in (-0.1, 0.14): p.turn((0.0, 0.36, dz), (1, 0, 0), [(0, -0.03), (0.13, -0.03), (0.13, 0.03), (0, 0.03)], 'black', 12)
    p.m = I4


def sawhorse(p, x, z, yaw, w=2.4):
    p.m = T(x, 0, z) @ RY(yaw)
    p.box((0, 0.95, 0), (w, 0.2, 0.04), 'white'); 
    for i in range(5): p.box((-w / 2 + 0.3 + i * (w - 0.6) / 4, 0.95, 0), (0.22, 0.202, 0.044), 'flag', rot=RZ(0.0))
    for sx in (-1, 1):
        for sz in (-1, 1): p.bar((sx * (w / 2 - 0.2), 1.0, 0), (sx * (w / 2 - 0.2), 0, sz * 0.32), 0.025, 'wood', 4)
    p.m = I4


PRESS = []
stand(ent, 3.5, -11.6, (0.3, -9.0)); stand(ent, -3.6, -11.6, (0.0, -9.5))
stand(hero, 3.8, -9.0, (0.3, -9.5), h=1.55, lamp=False)
sawhorse(hero, 7.2, -9.9, 0.08); sawhorse(hero, 10.0, -9.8, -0.05); sawhorse(ground, -8.5, -9.9, 0.04); sawhorse(ground, -11.3, -9.85, -0.06)
print('PRESS', PRESS)
# the portable ventilator each astronaut carries (built far off to the side under its own plain light; origin = handle)
vent = Set('vent'); vent.m = T(0, 1.0, 300)
vent.box((0, -0.15, 0), (0.3, 0.2, 0.14), 'galv', bevel=0.02); vent.box((0, -0.15, 0.071), (0.18, 0.12, 0.004), 'grille', only='s'); vent.box((0, -0.15, -0.071), (0.18, 0.12, 0.004), 'grille', only='n')
vent.tube([(-0.09, -0.05, 0), (-0.08, 0.0, 0), (0.08, 0.0, 0), (0.09, -0.05, 0)], 0.009, 'steel', 6)
vent.turn((0.15, -0.12, 0), (1, 0, 0), [(0, 0), (0.03, 0), (0.03, 0.03), (0.022, 0.03), (0, 0.02)], ['chrome', 'chrome', 'chrome', 'black'], 10)
vent.box((-0.06, -0.049, 0.03), (0.05, 0.004, 0.03), 'red', only='t'); vent.box((0.05, -0.049, -0.02), (0.08, 0.004, 0.05), 'steel', only='t')
vent.m = I4
for dx, dz in ((2, 2), (-2, -1.5), (0.5, -2.5)): LIGHTS.append(dict(kind='POINT', at=(dx, 2.5, 300 + dz), power=160, color=(1, 1, 1), r=0.5))
objs = {s.name: s.obj() for s in (hero, ent, ground, far, vent)}
fob = fmesh.obj()
sc = K.scene
# a dark lawn under everything (not exported), the pre-dawn sky's own faint blue light
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -0.012)); lawn = bpy.context.object; lawn.scale = (900, 900, 1)
paint('lawn', 0x2c3c22); lawn.data.materials.append(MAT['lawn'])
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.12, 0.2, 0.42, 1); bg.inputs['Strength'].default_value = 0.035
for i, L in enumerate(LIGHTS):
    ld = bpy.data.lights.new(f'L{i}', L['kind']); ld.energy = L['power']; ld.color = L['color']; ld.shadow_soft_size = L['r']
    lo = bpy.data.objects.new(f'L{i}', ld); sc.collection.objects.link(lo); lo.location = GM @ Vector(L['at'])
    if L['kind'] == 'SPOT':
        ld.spot_size = L['cone']; ld.spot_blend = 0.6
        lo.rotation_euler = (GM @ Vector(L['to']) - lo.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
try: sc.cycles.use_denoising = True
except Exception: pass
tris = {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objs.items()}
print('TRIS', tris, 'total', sum(tris.values()), 'GLOWS', GLOWS)


def tone(lin, gain=1.0):
    """HDR light -> picture: a soft shoulder so lamps and lit windows keep their colour, then sRGB"""
    x = lin * gain
    x = np.where(x < 0.5, x, 0.5 + (1 - np.exp(-(x - 0.5) * 1.6)) * 0.5)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 0, 1), 1 / 2.4) - 0.055)


if PREVIEW:
    fob.hide_render = True
    out = sys.argv[-1] if not sys.argv[-1].endswith(('preview', '.py')) else os.path.join(HERE, 'out')
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens_unit = 'FOV'; cam.data.angle = math.radians(float(os.environ.get('FOV', 80))); cam.data.clip_start = 0.05; cam.data.clip_end = 3000
    sc.render.resolution_x, sc.render.resolution_y = 760, 480; sc.cycles.samples = int(os.environ.get('SAMPLES', 24))
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = float(os.environ.get('EXPOSURE', 0))
    shots = os.environ.get('SHOTS', 'door:5.5,1.6,1:0,1.6,-10;van:5.5,1.6,1:-2,1.3,-6;right:5.5,1.6,1:20,1.6,-6;left:5.5,1.6,1:-12,1.6,0').split(';')
    for s in shots:
        name, a, b = s.split(':'); a = Vector([float(v) for v in a.split(',')]); b = Vector([float(v) for v in b.split(',')])
        cam.location = GM @ a; cam.rotation_euler = ((GM @ b) - (GM @ a)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, f'msob_{name}.png'); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath)
    sys.exit(0)

# ---------------- bake the light into one picture per piece, export ----------------
from PIL import Image
sc.render.bake.margin = 6
jdir = os.path.join(HERE, 'out'); os.makedirs(jdir, exist_ok=True)
final = {}
for name, ob in objs.items():
    for o in sc.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin=0.002)
    bpy.ops.object.mode_set(mode='OBJECT')
    SZ = 256 if name == 'vent' else SIZE
    img = bpy.data.images.new(name + '_bake', SZ, SZ, alpha=False, float_buffer=True)
    for m in MAT.values():
        nt = m.node_tree; t = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; t.image = img; nt.nodes.active = t
    bpy.ops.object.bake(type='COMBINED', pass_filter={'DIFFUSE', 'EMIT', 'DIRECT', 'INDIRECT'}, use_clear=True)
    px = np.array(img.pixels[:]).reshape(SZ, SZ, 4)[..., :3]
    s = tone(px, float(os.environ.get('GAIN', 1.0)))
    jpg = os.path.join(jdir, f'msob_{name}.jpg')
    Image.fromarray((np.flipud(s) * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(jpg, quality=90)
    print('baked', name, flush=True)
    mat = bpy.data.materials.new('msob_' + name); mat.use_nodes = True
    t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(jpg)
    mat.node_tree.links.new(t.outputs['Color'], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    final[name] = mat
for name, ob in objs.items():
    ob.data.materials.clear(); ob.data.materials.append(final[name])
    for p in ob.data.polygons: p.material_index = 0
fm = bpy.data.materials.new('msob_fence'); fob.data.materials.clear(); fob.data.materials.append(fm)
for o in sc.objects: o.select_set(o in objs.values() or o is fob)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=90, export_extras=False)
print('exported', OUT, tris)
