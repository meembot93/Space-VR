# The Oval Office late on 20 July 1969, when President Nixon telephoned the Moon (ch27 scene 'oval',
# js/era3/ovaloffice.js). Modelled and LIT in Blender like tools/blender/msob.py: the whole lighting is baked in
# place (cove light over the cornice, table lamps, wall sconces, the television lights on the desk), so the game
# shows it with unlit materials: seven pictures, seven draw calls.
# Game coordinates (x east, y up, z: the three bow windows are at -z, the fireplace at +z; the middle of the room is 0, 0).
# The room is an ellipse 8.8 m (x) by 10.9 m (z), 5.6 m to the ceiling. Things on the curved wall are built in the
# wall's own frame (u along the wall, y up, d out into the room) and bent to the curve, doors included, as the real ones are.
#   walls   curved wall, dado, chair rail, four pedimented doors, two shell-topped bookcase niches, the three windows
#   decor   the marble fireplace with Washington over it, sconces, paintings, the books and porcelain in the niches
#   upper   frieze, dentil cornice with the light cove behind it, the ceiling and its medallion (the Presidential Seal in relief)
#   floor   wood floor, the oval blue rug with its gold stars and the seal in the middle
#   soft    gold drapes with swagged valances, sheers, the US flag and the President's flag, five service flags (two-sided cloth)
#   desk    the Wilson desk and what is on it (the green telephone, pen set, papers, lamp, photographs), the President's
#           tufted leather chair, the table behind it, two side chairs
#   furn    two sofas, two armchairs, tables and lamps, a television camera on its pedestal and two studio lights
#   handset the telephone's green handset, for the President's hand (lit apart; origin at the grip, long axis y)
#   python3 -I tools/blender/ovaloffice.py                  writes models/sets/ovaloffice.glb (about an hour on 4 cores; OUT=path writes elsewhere)
#   python3 -I tools/blender/ovaloffice.py preview [dir]    quick renders from the player's spot and round the room (no bake)
#   SIZE=512 SAMPLES=8 ...                                  a fast rough bake;  ONLY=desk,furn bakes just those (others plain grey)
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import setkit as K
from setkit import M, MAT, srgb
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT') or os.path.join(HERE, '..', '..', 'models', 'sets', 'ovaloffice.glb')
PREVIEW = 'preview' in sys.argv
SIZE = int(os.environ.get('SIZE', 2048)); SAMPLES = int(os.environ.get('SAMPLES', 96))
K.reset()
rnd = random.Random(1969)

# where things stand (the same numbers as js/era3/ovaloffice.js)
A, B, H = 4.4, 5.45, 5.6                         # half the room's width (x) and length (z), the ceiling
DESK = dict(x=0.0, z=-3.3, w=2.05, d=1.3, h=0.78)
SEAT = dict(x=0.0, z=-4.15, yaw=0.15, top=0.45)  # the President's chair (he faces +z, turned a little to +x)
SPOT = (-1.4, -1.8)                              # where the player stands
SOFA = [dict(x=-1.6, z=2.55, yaw=math.pi / 2), dict(x=1.6, z=2.55, yaw=-math.pi / 2)]

GM = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))     # game (x, y, z) -> Blender (x, -z, y)
def T(x, y, z): return Matrix.Translation((x, y, z))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
def SC(x, y, z): return Matrix.Diagonal((x, y, z, 1))
I4 = Matrix()

# the wall: an ellipse, measured along its length s from the middle window (s grows toward +x)
_th = np.linspace(0, 2 * math.pi, 8193); _wx = A * np.sin(_th); _wz = -B * np.cos(_th)
_S = np.concatenate([[0], np.cumsum(np.hypot(np.diff(_wx), np.diff(_wz)))]); PERIM = float(_S[-1])


def wallpt(s, y, d):
    t = float(np.interp(s % PERIM, _S, _th)); x, z = A * math.sin(t), -B * math.cos(t)
    nx, nz = -x / (A * A), -z / (B * B); k = math.hypot(nx, nz)
    return Vector((x + nx / k * d, y, z + nz / k * d))


def wallyaw(s):
    """the turn (about y) that faces a thing standing at the wall into the room"""
    a, b = wallpt(s, 0, 0), wallpt(s, 0, 1); return math.atan2(b.x - a.x, b.z - a.z)


# ---------------- materials ----------------
def paint(name, c, var=0.08, scale=3.0, speck=0.03, rough=0.8):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(scale, 5).outputs['Fac'], var, 'OVERLAY')
    if speck: col = m.mix(col, m.noise(80, 3, 0.7).outputs['Fac'], speck, 'OVERLAY')
    m.out(col, rough)


def wood(name, c1, c2, axis='X', scale=14):
    m = M(name); g = m.wave(scale, axis, 7, 3).outputs['Fac']
    col = m.mix(m.rgb(srgb(c1)), m.rgb(srgb(c2)), m.ramp(g, [(0.2, 0), (0.8, 0.9)]))
    m.out(m.mix(col, m.noise(45, 4).outputs['Fac'], 0.15, 'OVERLAY'), 0.5)


def cloth(name, c, c2=None, scale=260, var=0.1):
    m = M(name); w = m.wave(scale, 'Z', 0.0, 0).outputs['Fac']
    col = m.mix(m.rgb(srgb(c)), m.rgb(srgb(c2 if c2 is not None else c)), m.ramp(w, [(0.3, 0), (0.7, 0.5)]))
    m.out(m.mix(col, m.noise(6, 5, 0.6).outputs['Fac'], var, 'OVERLAY'), 0.9)


def glow(name, c, strength, base=0x202020):
    m = M(name); bsdf = m.N['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*srgb(base), 1)
    m.link(m.rgb(srgb(c)), bsdf.inputs['Emission Color']); bsdf.inputs['Emission Strength'].default_value = strength


paint('plaster', 0xe9e2cc, 0.04, 2.0, 0.02); paint('white', 0xf3efe2, 0.03, 2.0, 0.02); paint('ceil', 0xf4f1e6, 0.03, 1.5, 0.02)
paint('soot', 0x16120f, 0.2); paint('brass', 0xc79a3c, 0.25, 30, 0.1, 0.4); paint('gilt', 0xc9a04a, 0.3, 40, 0.15, 0.5); paint('black', 0x101012, 0.05)
paint('steel', 0x4a4d52, 0.1); paint('chrome', 0xb4b8bc, 0.06, 3, 0); paint('camgrey', 0x8c9aa2, 0.06, 3, 0.04); paint('rubber', 0x191919, 0.1)
paint('green', 0x4f6a3a, 0.05, 3, 0, 0.35); paint('clear', 0xd8dcd4, 0.05, 3, 0); paint('red', 0xa42a22, 0.06); paint('paper', 0xf2eee0, 0.03, 8, 0.02)
paint('blotter', 0x2d4a36, 0.08, 20); paint('glassd', 0x0b0f16, 0.05, 3, 0); paint('skin', 0xe3b79a, 0.06); paint('hair', 0xe8e4da, 0.1, 30)
paint('coat', 0x18161a, 0.1); paint('pbg', 0x4a3524, 0.5, 2.5); paint('sky', 0xb7c7cf, 0.25, 2.0); paint('hill', 0x5f6f4a, 0.4, 5); paint('grass', 0x6f7a3e, 0.4, 7)
paint('water', 0x7f96a0, 0.2, 4); paint('porcelain', 0xeef0ea, 0.03, 3, 0); paint('porcblue', 0x33508c, 0.25, 25, 0); paint('ivy', 0x35582c, 0.45, 30, 0.2)
paint('log', 0x4a3220, 0.4, 20); paint('photo', 0x9c8f7c, 0.5, 14, 0.2); paint('silver', 0xc8c8c4, 0.1, 30, 0, 0.4)
for i, c in enumerate([0x6a2420, 0x24364e, 0x3c4a2c, 0x7a5a2c, 0x2a2a30, 0x70301c, 0x8a7a5a, 0x4a2a3a]): paint(f'book{i}', c, 0.15, 30, 0.1)
m_ = M('marble'); v_ = m_.voronoi_edges(2.2, 0.035, vec=m_.noise(1.6, 4).outputs['Color'])
m_.out(m_.mix(m_.mix(m_.rgb(srgb(0xb9b7b0)), m_.rgb(srgb(0xf2f0ea)), v_), m_.noise(5, 5).outputs['Fac'], 0.1, 'OVERLAY'), 0.35)
wood('mahog', 0x4a2114, 0x2c120a, 'X', 9); wood('mahogv', 0x4a2114, 0x2c120a, 'Z', 9); wood('walnut', 0x5c3a20, 0x3a2212, 'X', 12); wood('polewood', 0x3a2416, 0x24140c, 'Z', 30)
m_ = M('floorwood'); m_.out(m_.mix(m_.brick(srgb(0x9a6e42), srgb(0x86592f), srgb(0x4a321c), 0.09, 0.9, 0.004, vec=m_.obj()).outputs['Color'], m_.noise(30, 4).outputs['Fac'], 0.2, 'OVERLAY'), 0.45)
cloth('gold', 0xcfa63c, 0xb98e2c); cloth('golddeep', 0xa87c22, 0x8f6818); cloth('sheer', 0xf4f2ea, 0xe6e4dc, 420, 0.04); cloth('sofa', 0xdcc88c, 0xcdb777, 300); cloth('sofa2', 0xc9b271, 0xbda564, 300)
cloth('rugblue', 0x1c2f6e, 0x182a64, 500, 0.12); cloth('ruggold', 0xd8b24a, 0xc9a03a, 500); cloth('rugwhite', 0xe8e4d4, None, 500); cloth('rugred', 0xa02828, None, 500); cloth('rugbrown', 0x6a4a2a, None, 500); cloth('ruggreen', 0x4a6a34, None, 500)
cloth('fred', 0xb22234, 0xa01e2e, 300); cloth('fwhite', 0xf2f0e8, None, 300); cloth('fnavy', 0x232a5c, None, 300); cloth('fblue', 0x1a2a66, None, 300); cloth('fringe', 0xd9b040, 0xa88420, 900)
cloth('fscarlet', 0xb01c24, None, 300); cloth('fultra', 0x24449c, None, 300); cloth('farms', 0xc8a858, 0x7a5a30, 40, 0.5)
m_ = M('fstars'); v_ = m_.N.new('ShaderNodeTexVoronoi'); v_.inputs['Scale'].default_value = 16; m_.link(m_.obj(), v_.inputs['Vector'])
m_.out(m_.mix(m_.rgb(srgb(0xf2f0e8)), m_.rgb(srgb(0x232a5c)), m_.ramp(v_.outputs['Distance'], [(0.16, 0), (0.24, 1)])), 0.9)
m_ = M('leather'); m_.out(m_.mix(m_.rgb(srgb(0x3a2014)), m_.noise(26, 8, 0.7).outputs['Fac'], 0.3, 'OVERLAY'), 0.45)
glow('cove', 0xffe2b0, 8.0); glow('shade', 0xffd9a0, 1.6, 0xe8d8b0); glow('bulb', 0xffe0a8, 30.0); glow('tvlamp', 0xfff0d8, 80.0); glow('tally', 0xff2010, 4.0, 0x400806)
glow('fire', 0xff7a20, 0.0, 0x100c0a)


# ---------------- geometry ----------------
class Set:
    def __init__(self, name):
        self.name = name; self.bm = bmesh.new(); self.mats = []; self.m = I4; self.wall = None

    def mi(self, mat):
        if mat not in self.mats: self.mats.append(mat)
        return self.mats.index(mat)

    def at(self, x, z, yaw=0.0, y=0.0): self.wall = None; self.m = T(x, y, z) @ RY(yaw); return self

    def on(self, s, m=None): self.wall = s; self.m = m if m is not None else I4; return self

    def X(self, p):
        q = self.m @ Vector(p)
        if self.wall is not None: q = wallpt(self.wall + q.x, q.y, q.z)
        return GM @ q

    def v(self, p): return self.bm.verts.new(self.X(p))

    def mat(self, faces, mat):
        i = self.mi(mat)
        for f in faces: f.material_index = i

    def front(self, faces, face):
        """turn these faces (all wound the same way) so their fronts look toward the local point `face`"""
        t = self.X(face); s = 0.0
        for f in faces: f.normal_update(); s += f.normal.dot(t - f.calc_center_median()) * f.calc_area()
        if s < 0:
            for f in faces: f.normal_flip()

    def box(self, c, s, mat, rot=None, skip='', only=None, bevel=0.0, m=None, nx=None):
        """a box centred on c, size s = (x, y, z). skip / only: faces by letter w e b t n s (-x +x -y +y -z +z)"""
        Mx = (m if m is not None else T(*c) @ (rot or I4)) @ SC(*s)
        if nx is None: nx = max(1, math.ceil(s[0] / 0.3)) if (self.wall is not None and rot is None and m is None) else 1
        sec = [[self.v(Mx @ Vector((-0.5 + i / nx, y, z))) for y in (-.5, .5) for z in (-.5, .5)] for i in range(nx + 1)]
        fs = []; use = lambda k: k not in skip and (not only or k in only)
        if use('w'): a = sec[0]; fs.append(self.bm.faces.new([a[0], a[1], a[3], a[2]]))
        if use('e'): a = sec[-1]; fs.append(self.bm.faces.new([a[0], a[2], a[3], a[1]]))
        for a, b in zip(sec, sec[1:]):
            if use('b'): fs.append(self.bm.faces.new([a[0], b[0], b[1], a[1]]))
            if use('t'): fs.append(self.bm.faces.new([a[2], a[3], b[3], b[2]]))
            if use('n'): fs.append(self.bm.faces.new([a[0], a[2], b[2], b[0]]))
            if use('s'): fs.append(self.bm.faces.new([a[1], b[1], b[3], a[3]]))
        self.mat(fs, mat)
        if bevel and not skip and not only:
            edges = list({e for f in fs for e in f.edges})
            out = bmesh.ops.bevel(self.bm, geom=edges, offset=bevel, segments=1, affect='EDGES', profile=0.5)
            self.mat(out['faces'], mat)
        return fs

    def quad(self, pts, mat, face=None):
        f = self.bm.faces.new([self.v(p) for p in pts]); f.material_index = self.mi(mat)
        if face is not None: self.front([f], face)
        return f

    def bar(self, a, b, r, mat, segs=8, r2=None, cap=True):
        a, b = Vector(a), Vector(b); ax = b - a
        if ax.length < 1e-6: return
        ax.normalize(); u = ax.orthogonal().normalized(); w = ax.cross(u); r2 = r if r2 is None else r2
        cs = [(math.cos(2 * math.pi * i / segs), math.sin(2 * math.pi * i / segs)) for i in range(segs)]
        lo = [self.v(a + (u * c + w * s) * r) for c, s in cs]; hi = [self.v(b + (u * c + w * s) * r2) for c, s in cs]
        fs = [self.bm.faces.new([lo[i], lo[(i + 1) % segs], hi[(i + 1) % segs], hi[i]]) for i in range(segs)]
        if cap: fs += [self.bm.faces.new(hi), self.bm.faces.new(lo[::-1])]
        self.mat(fs, mat)

    def tube(self, pts, r, mat, segs=6):
        for a, b in zip(pts, pts[1:]): self.bar(a, b, r, mat, segs)

    def turn(self, c, axis, prof, mats, segs=16, face=None):
        """a turned shape: prof = [(radius, distance along the axis), ...], closed if it starts and ends at radius 0"""
        ax = Vector(axis).normalized(); u = ax.orthogonal().normalized(); w = ax.cross(u); c = Vector(c)
        rings = [[self.v(c + ax * t + (u * math.cos(2 * math.pi * i / segs) + w * math.sin(2 * math.pi * i / segs)) * r) for i in range(segs if r > 1e-5 else 1)] for r, t in prof]
        fs = []
        for k in range(len(prof) - 1):
            a, b = rings[k], rings[k + 1]
            if len(a) == 1 and len(b) == 1: continue
            for i in range(segs):
                j = (i + 1) % segs
                vs = [a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]]
                f = self.bm.faces.new(vs); f.material_index = self.mi(mats[k] if isinstance(mats, (list, tuple)) else mats); fs.append(f)
        bmesh.ops.recalc_face_normals(self.bm, faces=fs)
        if face is not None: self.front(fs, face)
        return fs

    def blob(self, c, r, mat, rot=None, segs=8, rings=4):
        """an egg: centre c, radii r = (x, y, z), turned by rot"""
        m0 = self.m; self.m = m0 @ T(*c) @ (rot or I4) @ SC(*r)
        prof = [(math.sin(math.pi * k / rings), -math.cos(math.pi * k / rings)) for k in range(rings + 1)]; prof[0] = (0, -1); prof[-1] = (0, 1)
        self.turn((0, 0, 0), (0, 1, 0), prof, mat, segs); self.m = m0

    def sheet(self, fn, nu, nv, mat, face=None, matfn=None):
        """a cloth or skin: fn(a, b) -> local point for a, b in 0..1; matfn(i, j) -> the material of a cell"""
        vs = [[self.v(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
        fs = []
        for i in range(nu):
            for j in range(nv):
                try: f = self.bm.faces.new([vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]])
                except ValueError: continue
                f.material_index = self.mi((matfn(i, j) if matfn else None) or mat); fs.append(f)
        if face is not None: self.front(fs, face)
        return fs

    def sweep(self, prof, u0, u1, mat, n=None, air=(1.0, 0.0), mats=None):
        """a moulding: the outline prof = [(d, y), ...] run along u from u0 to u1; air: a (d, y) direction that is outside it"""
        n = n or max(1, math.ceil(abs(u1 - u0) / 0.22))
        cols = [[self.v((u0 + (u1 - u0) * i / n, y, d)) for d, y in prof] for i in range(n + 1)]
        # which side of the outline is the air
        sgn = 0.0
        for (d0, y0), (d1, y1) in zip(prof, prof[1:]): sgn += (-(y1 - y0)) * air[0] + (d1 - d0) * air[1]
        for k in range(len(prof) - 1):
            fs = [self.bm.faces.new([a[k], b[k], b[k + 1], a[k + 1]]) for a, b in zip(cols, cols[1:])]
            self.mat(fs, mats[k] if mats else mat)
            (d0, y0), (d1, y1) = prof[k], prof[k + 1]; nd, ny = -(y1 - y0), (d1 - d0)
            if sgn < 0: nd, ny = -nd, -ny
            um = (u0 + u1) / 2; L = math.hypot(nd, ny) or 1
            f = fs[len(fs) // 2]; f.normal_update(); c = f.calc_center_median()
            um = u0 + (u1 - u0) * (len(fs) // 2 + 0.5) / n
            if f.normal.dot(self.X((um, (y0 + y1) / 2 + ny / L * 0.01, (d0 + d1) / 2 + nd / L * 0.01)) - self.X((um, (y0 + y1) / 2, (d0 + d1) / 2))) < 0:
                for g in fs: g.normal_flip()

    def extrude(self, pts, a, b, mat, axis='z', caps=True):
        """an outline swept straight: axis 'z': pts are (x, y), from z = a to b; axis 'x': pts are (z, y), from x = a to b"""
        P = (lambda p, t: (p[0], p[1], t)) if axis == 'z' else (lambda p, t: (t, p[1], p[0]))
        lo = [self.v(P(p, a)) for p in pts]; hi = [self.v(P(p, b)) for p in pts]; n = len(pts)
        fs = [self.bm.faces.new([lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]]) for i in range(n)]
        if caps: fs += [self.bm.faces.new(hi), self.bm.faces.new(lo[::-1])]
        self.mat(fs, mat); bmesh.ops.recalc_face_normals(self.bm, faces=fs)
        return fs

    def star(self, c, R, mat, h=0.0, turn=0.0):
        """a five-pointed star in the local x-y plane, looking toward +z; h raises its middle"""
        c = Vector(c); mid = self.v(c + Vector((0, 0, h)))
        ring = [self.v(c + Vector((math.sin(turn + math.pi * i / 5), math.cos(turn + math.pi * i / 5), 0)) * (R if i % 2 == 0 else R * 0.4)) for i in range(10)]
        fs = [self.bm.faces.new([mid, ring[(i + 1) % 10], ring[i]]) for i in range(10)]; self.mat(fs, mat)
        self.front(fs, c + Vector((0, 0, 9)))

    def obj(self, smooth=38):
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


walls, decor, upper, floor, soft, desk, furn, handset = (Set(n) for n in ('walls', 'decor', 'upper', 'floor', 'soft', 'desk', 'furn', 'handset'))
LIGHTS, GLOWS = [], []       # GLOWS: [x, y, z, size, kind] for the game's soft lamp glows


def light(p, local, power, color=(1.0, 0.8, 0.55), r=0.08, kind='POINT', to=None, cone=1.0, size=0.0, tag=None):
    """a lamp at a local point of piece p (in its current frame)"""
    w = GM.inverted() @ p.X(local)
    L = dict(kind=kind, at=tuple(w), power=power, color=color, r=r, cone=cone)
    if to is not None: L['to'] = tuple(GM.inverted() @ p.X(to))
    LIGHTS.append(L)
    if size: GLOWS.append([round(w.x, 3), round(w.y, 3), round(w.z, 3), size, tag or 'warm'])
    return w


# ---------------- the heraldic eagle of the seal (ceiling relief, rug) ----------------
def eagle(p, S, zs, mt, fine=True):
    """in the local x-y plane, looking toward +z, about S tall. zs: how far the relief stands out.
    mt: materials for body, wing, head, beak, leaf, arrow, sw (shield white), sr (shield red), chief, star"""
    sg, rg = (8, 4) if fine else (6, 3)
    def bl(c, r, mat, ang=0.0, lay=0.0, zr=1.0): p.blob((c[0] * S, c[1] * S, zs * lay), (r[0] * S, r[1] * S, zs * zr), mt[mat], rot=RZ(ang), segs=sg, rings=rg)
    for sx in (-1, 1):
        for i in range(7):                                   # the long wing feathers, fanned
            a = math.radians(14 + i * 13); L = 0.2 - i * 0.012
            bl((sx * (0.1 + math.sin(a) * (0.05 + L)), 0.06 + math.cos(a) * (0.05 + L)), (0.036, L), 'wing', -sx * a, 0.2 + 0.05 * i, 0.5)
        for i in range(5):                                   # the shorter ones over them
            a = math.radians(24 + i * 15)
            bl((sx * (0.09 + math.sin(a) * 0.12), 0.05 + math.cos(a) * 0.12), (0.034, 0.1), 'wing', -sx * a, 0.55, 0.55)
        bl((sx * 0.12, -0.27), (0.03, 0.09), 'body', sx * 0.7, 0.4, 0.6)        # a leg
    for i in range(5):                                       # the tail
        a = math.radians(-28 + i * 14); bl((math.sin(a) * 0.1, -0.26 - math.cos(a) * 0.1), (0.032, 0.11), 'wing', a, 0.3, 0.5)
    bl((0, -0.05), (0.11, 0.2), 'body', 0, 0.6, 1.0)
    bl((0.0, 0.19), (0.05, 0.09), 'head', 0, 0.8, 0.8); bl((-0.035, 0.265), (0.058, 0.046), 'head', 0, 0.9, 0.8); bl((-0.1, 0.262), (0.045, 0.016), 'beak', 0.15, 0.9, 0.5)
    # olive branch in his right talon (your left), arrows in his left
    for i in range(6):
        t = i / 5; bl((-0.17 - t * 0.2 + (0.02 if i % 2 else -0.02), -0.3 + t * 0.1 + (0.035 if i % 2 else -0.03)), (0.022, 0.05), 'leaf', 1.2 + (0.6 if i % 2 else -0.6), 0.5, 0.4)
    for i in range(5):
        a = math.radians(50 + i * 8); bl((0.16 + math.sin(a) * 0.1, -0.3 + math.cos(a) * 0.1), (0.007, 0.15), 'arrow', -a, 0.5, 0.3)
    # the shield on his chest: a blue chief over white and red pales
    z = zs * 1.75; sw = 0.085
    yb = lambda x: -0.17 + 0.11 * abs(x) / sw
    for i in range(7):
        x0, x1 = -sw + i * 2 * sw / 7, -sw + (i + 1) * 2 * sw / 7
        if x0 < 0 < x1:
            f = p.bm.faces.new([p.v((x0 * S, yb(x0) * S, z)), p.v((0, yb(0) * S, z)), p.v((x1 * S, yb(x1) * S, z)), p.v((x1 * S, 0.045 * S, z)), p.v((x0 * S, 0.045 * S, z))]); f.material_index = p.mi(mt['sw' if i % 2 == 0 else 'sr']); p.front([f], (0, 0, z + 9))
        else: p.quad([(x0 * S, yb(x0) * S, z), (x1 * S, yb(x1) * S, z), (x1 * S, 0.045 * S, z), (x0 * S, 0.045 * S, z)], mt['sw' if i % 2 == 0 else 'sr'], face=(0, 0, z + 9))
    p.quad([(-sw * S, 0.045 * S, z), (sw * S, 0.045 * S, z), (sw * S, 0.1 * S, z), (-sw * S, 0.1 * S, z)], mt['chief'], face=(0, 0, z + 9))
    # the glory over his head: a ring of cloud puffs round a cluster of stars
    for i in range(10):
        a = 2 * math.pi * i / 10; bl((math.sin(a) * 0.085, 0.42 + math.cos(a) * 0.07), (0.03, 0.026), 'head', 0, 0.5, 0.5)
    for dx, dy in ((0, 0), (-0.035, 0.012), (0.035, 0.012), (-0.018, -0.03), (0.018, -0.03), (0, 0.04)): p.star((dx * S, (0.42 + dy) * S, zs * 0.7), 0.014 * S, mt['star'], zs * 0.15)


# ---------------- the shell: walls and what is in them ----------------
OPEN = []
S0 = 4.2          # the wall is laid out from here round (no opening crosses this point)
def opening(s, w, y0, y1, kind, pad):
    s = s % PERIM
    if s < S0: s += PERIM
    OPEN.append(dict(s=s, h=w / 2, y0=y0, y1=y1, kind=kind, pad=pad)); return s


WIN_S = [-2.55, 0.0, 2.55]; WIN = dict(w=1.5, y0=0.22, y1=3.75)
DOOR_S = [-12.6, -6.6, 6.6, 12.6]; DOOR = dict(w=1.0, h=2.25)
NICHE_S = [-9.6, 9.6]; NICHE = dict(w=1.3, y0=0.95, spring=2.9, d=0.42)
FIRE_S = PERIM / 2
WALLTOP = 4.72
wins = [opening(s, WIN['w'], WIN['y0'], WIN['y1'], 'win', 0.2) for s in WIN_S]
doors = [opening(s, DOOR['w'], 0, DOOR['h'], 'door', 0.2) for s in DOOR_S]
niches = [opening(s, NICHE['w'], NICHE['y0'], NICHE['spring'] + NICHE['w'] / 2, 'niche', 0.2) for s in NICHE_S]
fire = opening(FIRE_S, 1.1, 0, 0.95, 'fire', 0.5)


def runs(y, extra=0.0):
    """the stretches of wall (s0, s1) clear of openings (and their casings) at height y"""
    cuts = sorted((o['s'] - o['h'] - o['pad'] - extra, o['s'] + o['h'] + o['pad'] + extra) for o in OPEN if o['y0'] - 0.01 < y < o['y1'] + 0.25)
    out = []; s = S0
    for a, b in cuts:
        if a > s + 0.02: out.append((s, a))
        s = max(s, b)
    if S0 + PERIM > s + 0.02: out.append((s, S0 + PERIM))
    return out


def shell(p, up):
    p.on(0)
    # the wall itself, in upright strips, leaving the openings
    edges = sorted(set([round(S0 + i * PERIM / 150, 4) for i in range(151)] + [round(o['s'] + k * o['h'], 4) for o in OPEN for k in (-1, 1)]))
    for a, b in zip(edges, edges[1:]):
        if b - a < 1e-3: continue
        sm = (a + b) / 2; o = next((o for o in OPEN if abs(sm - o['s']) < o['h']), None)
        for y0, y1 in ([(0, WALLTOP)] if o is None else [(0, o['y0']), (o['y1'], WALLTOP)]):
            if y1 - y0 > 1e-3: p.quad([(a, y0, 0), (b, y0, 0), (b, y1, 0), (a, y1, 0)], 'plaster', face=(sm, 1, 3))
    # skirting, dado panels and the chair rail between the openings
    for a, b in runs(0.1): p.sweep([(0, 0), (0.035, 0), (0.035, 0.13), (0.022, 0.15), (0.022, 0.18), (0.01, 0.2), (0, 0.2)], a, b, 'white')
    for a, b in runs(0.92):
        p.sweep([(0, 0.87), (0.012, 0.87), (0.02, 0.89), (0.04, 0.9), (0.04, 0.93), (0.02, 0.94), (0.012, 0.96), (0, 0.96)], a, b, 'white')
        p.sweep([(0.004, 0.2), (0.004, 0.87)], a, b, 'white')
        n = max(1, round((b - a) / 1.05)); w = (b - a) / n
        for i in range(n):
            u0, u1 = a + i * w + 0.07, a + (i + 1) * w - 0.07
            for y in (0.29, 0.79): p.sweep([(0.004, y - 0.016), (0.014, y - 0.012), (0.018, y), (0.014, y + 0.012), (0.004, y + 0.016)], u0, u1, 'white')
            for u in (u0, u1): p.box((u, 0.54, 0.011), (0.03, 0.5, 0.014), 'white', skip='n', nx=1)
    # frieze, cornice with its dentils, and the light cove behind the cornice's lip (the room's own soft light)
    up.on(0)
    prof = [(0, WALLTOP), (0.03, WALLTOP), (0.045, 4.74), (0.03, 4.76), (0.022, 4.78), (0.022, 5.0), (0.05, 5.02), (0.05, 5.11), (0.14, 5.13), (0.15, 5.17), (0.2, 5.2), (0.25, 5.3),
            (0.36, 5.34), (0.37, 5.37), (0.42, 5.38), (0.42, 5.44), (0.38, 5.44), (0.38, 5.39), (0.02, 5.39), (0.0, 5.39), (0.0, H)]
    up.sweep(prof, S0, S0 + PERIM, 'white', n=160)
    up.sweep([(0.06, 5.395), (0.34, 5.395)], S0, S0 + PERIM, 'cove', n=160, air=(0, 1))
    nd = round(PERIM / 0.13)
    for i in range(nd): up.box((S0 + (i + 0.5) * PERIM / nd, 5.065, 0.085), (0.07, 0.075, 0.07), 'white', skip='n', nx=1)
    # the ceiling, rings of plaster moulding on it, the medallion with the seal
    up.at(0, 0, 0, H)
    N = 72; fr = [0.33, 0.55, 0.78, 1.0]
    ring = lambda f: [(A * f * math.sin(2 * math.pi * i / N), 0, -B * f * math.cos(2 * math.pi * i / N)) for i in range(N)]
    f0 = up.bm.faces.new([up.v(q) for q in ring(fr[0])]); f0.material_index = up.mi('ceil'); up.front([f0], (0, -9, 0))
    for fa, fb in zip(fr, fr[1:]):
        ra, rb = ring(fa), ring(fb)
        for i in range(N): up.quad([ra[i], ra[(i + 1) % N], rb[(i + 1) % N], rb[i]], 'ceil', face=(0, -9, 0))
    up.on(0)
    for d, w, h in ((0.75, 0.1, 0.045), (0.95, 0.05, 0.025), (1.7, 0.07, 0.03)):
        up.sweep([(d, H), (d + w * 0.15, H - h * 0.7), (d + w * 0.5, H - h), (d + w * 0.85, H - h * 0.7), (d + w, H)], S0, S0 + PERIM, 'white', n=120, air=(0, -1))
    up.wall = None; up.m = T(0, H, 0) @ RX(math.pi / 2)             # local z looks down at the room, local y toward the fireplace
    up.turn((0, 0, 0), (0, 0, 1), [(1.55, 0), (1.54, 0.03), (1.48, 0.055), (1.42, 0.035), (1.38, 0.035), (1.35, 0.07), (1.29, 0.07), (1.26, 0.03), (0.86, 0.03), (0.84, 0.055), (0.8, 0.055), (0.78, 0.022), (0, 0.022)], 'white', 72, face=(0, 0, 9))
    for i in range(50):
        a = 2 * math.pi * i / 50; up.star((math.sin(a) * 1.06, math.cos(a) * 1.06, 0.03), 0.075, 'white', 0.028, turn=-a)
    for i in range(36):                                            # a beaded ring
        a = 2 * math.pi * i / 36; up.blob((math.sin(a) * 1.32, math.cos(a) * 1.32, 0.07), (0.03, 0.03, 0.02), 'white', segs=6, rings=3)
    up.m = up.m @ T(0, 0, 0.022)
    eagle(up, 1.5, 0.085, dict(body='white', wing='white', head='white', beak='white', leaf='white', arrow='white', sw='white', sr='ceil', chief='white', star='white'))
    up.m = I4


def window(p, s):
    p.on(s); W2 = WIN['w'] / 2; y0, y1 = WIN['y0'], WIN['y1']; D = 0.42; c = (0, (y0 + y1) / 2, -D / 2)
    for sx in (-1, 1): p.quad([(sx * W2, y0, 0), (sx * W2, y1, 0), (sx * W2, y1, -D), (sx * W2, y0, -D)], 'white', face=c)
    for y in (y0, y1): p.sweep([(0, y), (-D, y)], -W2, W2, 'white', n=5, air=(0, 1 if y == y0 else -1))
    # the sashes: three, one over another, six panes each
    ds = -0.36; hs = (y1 - y0) / 3
    for sx in (-1, 1): p.box((sx * (W2 - 0.03), c[1], ds), (0.06, y1 - y0, 0.05), 'white', skip='n')
    for k in range(4): p.box((0, y0 + k * hs + (0.035 if k == 0 else -0.035 if k == 3 else 0), ds), (WIN['w'] - 0.1, 0.07, 0.05), 'white', skip='n')
    for k in range(3):
        p.box((0, y0 + (k + 0.5) * hs, ds), (WIN['w'] - 0.1, 0.024, 0.035), 'white', skip='n')
        for u in (-0.23, 0.23): p.box((u, y0 + (k + 0.5) * hs, ds), (0.024, hs - 0.06, 0.035), 'white', skip='n')
    # the casing on the wall, a sill
    for sx in (-1, 1):
        p.box((sx * (W2 + 0.08), c[1] + 0.06, 0.018), (0.16, y1 - y0 + 0.12, 0.036), 'white', skip='n'); p.box((sx * (W2 + 0.155), c[1] + 0.06, 0.028), (0.03, y1 - y0 + 0.12, 0.056), 'white', skip='n')
    p.box((0, y1 + 0.09, 0.018), (WIN['w'] + 0.32, 0.18, 0.036), 'white', skip='n'); p.box((0, y1 + 0.2, 0.04), (WIN['w'] + 0.4, 0.05, 0.08), 'white', skip='n')
    p.box((0, y0 - 0.02, 0.03), (WIN['w'] + 0.3, 0.04, 0.06), 'white', skip='n')


def drapes(p, s):
    """gold drapes tied back either side, a swagged valance over them with tails at the sides, parted sheers behind"""
    p.on(s); YT = 4.3; TIE = 1.45
    sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
    for sx in (-1, 1):
        def inner(y): return 0.74 - 0.34 * sm(TIE + 0.15, YT - 0.4, y) if y > TIE else 0.74 - 0.14 * sm(TIE, 0.25, y)
        def fn(a, b, sx=sx):
            y = 0.02 + (YT - 0.02) * b; ui, uo = inner(y), 1.0
            wide = uo - ui; squeeze = 1 - wide / 0.62
            fold = math.cos(a * 2 * math.pi * 5.5 + 0.6 * math.sin(b * 5 + sx)) * (0.03 + 0.045 * squeeze)
            u = uo - a * wide; bell = 0.03 * sm(0.5, 0.0, y) * math.sin(a * 17)
            return (sx * u, y, 0.19 + fold + 0.02 * squeeze + bell)
        p.sheet(fn, 44, 22, 'gold', face=(sx * 0.8, 2, 5))
        # the tie-back: a corded band and a tassel
        ui = inner(TIE)
        p.tube([(sx * 1.0, TIE + 0.1, 0.12), (sx * (ui + 0.2), TIE + 0.02, 0.31), (sx * (ui - 0.02), TIE - 0.02, 0.27), (sx * (ui - 0.03), TIE, 0.14)], 0.016, 'golddeep', 6)
        p.turn((sx * (ui + 0.08), TIE - 0.02, 0.31), (0, -1, 0), [(0, 0), (0.028, 0.01), (0.03, 0.05), (0.018, 0.07), (0.04, 0.1), (0.045, 0.24), (0, 0.24)], 'golddeep', 8)
        # the valance's tail: pleats falling in steps
        def tail(a, b, sx=sx):
            L = 0.55 + 0.75 * (1 - a) ** 1.2; u = 1.03 - a * 0.42
            return (sx * u, YT + 0.02 - b * L, 0.3 + 0.035 * math.cos(a * 2 * math.pi * 3.5) + 0.01 * b)
        p.sheet(tail, 28, 6, 'gold', face=(sx * 0.8, 3, 5))
        # sheers inside the window, drawn half across
        def sheer(a, b, sx=sx):
            return (sx * (0.75 - a * 0.5), WIN['y0'] + 0.02 + (WIN['y1'] - WIN['y0'] - 0.04) * b, -0.27 + 0.022 * math.cos(a * 2 * math.pi * 7 + b * 2))
        p.sheet(sheer, 42, 6, 'sheer', face=(sx * 0.5, 2, 5))
    # two swags meeting in the middle, their folds sagging deeper toward the bottom, a fringe along the lowest
    for sx in (-1, 1):
        u0, u1 = (-0.92, 0.06) if sx < 0 else (-0.06, 0.92)
        def swag(a, b, u0=u0, u1=u1, sx=sx):
            arc = math.sin(math.pi * a); sag = (0.04 + 0.62 * b) * arc ** 0.85
            ripple = 0.5 - 0.5 * math.cos(b * 2 * math.pi * 5)
            return (u0 + (u1 - u0) * a, YT - 0.04 - 0.06 * b - sag, 0.33 + 0.07 * arc * ripple + 0.05 * arc * b + (0.012 if sx > 0 else 0))
        p.sheet(swag, 22, 30, 'gold', face=(0, 3, 5), matfn=lambda i, j: 'fringe' if j == 29 else None)
    # a small knot and tail where they meet, and the board they hang from
    p.sheet(lambda a, b: (-0.11 + 0.22 * a, YT - b * (0.42 + 0.25 * math.sin(math.pi * a)), 0.4 + 0.03 * math.cos(a * 2 * math.pi * 2.5)), 12, 5, 'gold', face=(0, 3, 5))
    p.box((0, YT + 0.05, 0.19), (2.12, 0.1, 0.34), 'golddeep', skip='n')
    p.sweep([(0.36, YT), (0.385, YT + 0.02), (0.385, YT + 0.08), (0.4, YT + 0.1), (0.36, YT + 0.1)], -1.06, 1.06, 'gilt', n=7)


def door(p, s, knob=1):
    p.on(s); W2 = DOOR['w'] / 2; h = DOOR['h']; D = 0.07
    for sx in (-1, 1): p.quad([(sx * W2, 0, 0), (sx * W2, h, 0), (sx * W2, h, -D), (sx * W2, 0, -D)], 'white', face=(0, 1, -D / 2))
    p.sweep([(0, h), (-D, h)], -W2, W2, 'white', n=4, air=(0, -1))
    p.sweep([(-D, 0), (-D, h)], -W2, W2, 'white', n=4)                                # the leaf, bent to the wall like the real ones
    for cx in (-0.235, 0.235):
        for cy, ph in ((0.42, 0.52), (1.17, 0.74), (1.86, 0.44)):
            p.box((cx, cy, -D + 0.002), (0.36, ph, 0.004), 'plaster', only='s', nx=2)           # the sunk field
            for dy in (-1, 1): p.sweep([(-D + 0.002, cy + dy * (ph / 2 + 0.015)), (-D + 0.016, cy + dy * (ph / 2 + 0.005)), (-D + 0.016, cy + dy * (ph / 2 - 0.012)), (-D + 0.004, cy + dy * (ph / 2 - 0.03))][::dy], cx - 0.195, cx + 0.195, 'white', n=2)
            for dx in (-1, 1): p.box((cx + dx * 0.19, cy, -D + 0.009), (0.03, ph + 0.03, 0.016), 'white', skip='n', nx=1)
            p.box((cx, cy, -D + 0.012), (0.24, ph - 0.14, 0.02), 'white', skip='n', bevel=0.0, nx=2)
    p.turn((knob * (W2 - 0.09), 1.0, -D), (0, 0, 1), [(0.03, 0), (0.03, 0.006), (0.012, 0.012), (0.012, 0.04), (0.03, 0.05), (0.032, 0.065), (0.02, 0.078), (0, 0.08)], 'brass', 12)
    # the casing: architraves, a frieze and cornice, the pediment
    for sx in (-1, 1):
        p.box((sx * (W2 + 0.08), h / 2, 0.02), (0.16, h, 0.04), 'white', skip='n'); p.box((sx * (W2 + 0.02), h / 2, 0.03), (0.03, h, 0.06), 'white', skip='n'); p.box((sx * (W2 + 0.15), h / 2, 0.035), (0.03, h, 0.07), 'white', skip='n')
        p.box((sx * (W2 + 0.08), 0.1, 0.035), (0.19, 0.2, 0.07), 'white', skip='nb')
    p.box((0, h + 0.03, 0.03), (DOOR['w'] + 0.36, 0.06, 0.06), 'white', skip='n'); p.box((0, h + 0.17, 0.022), (DOOR['w'] + 0.3, 0.22, 0.044), 'white', skip='n')
    p.sweep([(0.03, h + 0.28), (0.06, h + 0.3), (0.06, h + 0.33), (0.1, h + 0.35), (0.12, h + 0.38), (0.12, h + 0.41), (0, h + 0.41)], -W2 - 0.24, W2 + 0.24, 'white', n=6)
    for sx in (-1, 1): p.quad([(sx * (W2 + 0.24), h + 0.28, 0.03), (sx * (W2 + 0.24), h + 0.41, 0.12), (sx * (W2 + 0.24), h + 0.41, 0), (sx * (W2 + 0.24), h + 0.28, 0)], 'white', face=(sx * 9, h, 0))
    yb = h + 0.41; hw = W2 + 0.24; rise = 0.4
    p.quad([(-hw + 0.08, yb, 0.03), (hw - 0.08, yb, 0.03), (0, yb + rise - 0.05, 0.03)], 'white', face=(0, yb, 9))
    ang = math.atan2(rise, hw); L = math.hypot(rise, hw)
    for sx in (-1, 1):
        m = T(sx * hw / 2, yb + rise / 2, 0) @ RZ(sx * -ang) if sx > 0 else T(sx * hw / 2, yb + rise / 2, 0) @ RZ(ang)
        p.box(None, (L + 0.06, 0.07, 0.24), 'white', m=m @ T(0, 0.02, 0), nx=4); p.box(None, (L + 0.02, 0.035, 0.16), 'white', m=m @ T(0, -0.03, 0), nx=4)


def niche(p, s, q):
    """a bookcase let into the wall, round-backed, its head a fluted shell; cupboard doors below it"""
    p.on(s); R = NICHE['w'] / 2; y0, sp, D = NICHE['y0'], NICHE['spring'], NICHE['d']
    n = 14; arc = [(-R * math.cos(math.pi * i / n), sp + R * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for a, b in zip(arc, arc[1:]): p.quad([(a[0], a[1], 0), (b[0], b[1], 0), (b[0], sp + R, 0), (a[0], sp + R, 0)], 'plaster', face=(0, sp + R, 9))
    p.sheet(lambda a, b: (-R * math.cos(math.pi * a), y0 + (sp - y0) * b, -D * math.sin(math.pi * a)), 18, 1, 'white', face=(0, 2, 0))
    def shell_(a, b):
        al = math.pi * a; be = math.pi / 2 * b
        k = 1 - 0.1 * abs(math.sin(9 * al)) * math.sin(be) ** 0.6
        return (-R * math.sin(be) * math.cos(al) * (k if b < 1 else 1), sp + R * math.sin(be) * math.sin(al) * (k if b < 1 else 1), -D * math.cos(be) * k)
    p.sheet(shell_, 72, 8, 'white', face=(0, sp, 0))
    for y in (y0, 1.47, 1.97, 2.45):
        pts = [(-R * math.cos(math.pi * i / 12) * 0.995, y, -D * math.sin(math.pi * i / 12) * 0.995) for i in range(13)]
        for yy, fc in ((y, 9), (y - 0.03, -9)):
            if y == y0 and fc < 0: continue
            f = p.bm.faces.new([p.v((q[0], yy, q[2])) for q in pts]); f.material_index = p.mi('white'); p.front([f], (0, yy + fc, -0.2))
        p.quad([(-R, y - 0.03, 0.0), (R, y - 0.03, 0.0), (R, y, 0.0), (-R, y, 0.0)], 'white', face=(0, y, 9))
        # books, a piece of porcelain here and there (these go in the 'decor' picture)
        q.on(s)
        u = -R + 0.12 + rnd.random() * 0.05; top = 0.42 if y < 2.4 else 0.4
        while u < R - 0.14:
            room_d = D * math.sqrt(max(0.05, 1 - (u / R) ** 2)) - 0.04
            if rnd.random() < 0.12 and R - u > 0.4:
                q.turn((u + 0.09, y, -min(0.16, room_d * 0.6)), (0, 1, 0), [(0, 0), (0.05, 0), (0.08, 0.07), (0.085, 0.14), (0.05, 0.22), (0.035, 0.27), (0.045, 0.3), (0, 0.3)], ['porcelain', 'porcblue', 'porcelain', 'porcblue', 'porcelain', 'porcblue', 'porcelain'], 10); u += 0.22; continue
            w = rnd.uniform(0.028, 0.06); hb = rnd.uniform(0.2, min(0.33, top)); dd = min(rnd.uniform(0.14, 0.19), room_d)
            lean = RZ(rnd.uniform(-0.03, 0.03))
            q.box(None, (w, hb, dd), f'book{rnd.randrange(8)}', m=T(u + w / 2, y + hb / 2, -0.03 - dd / 2) @ lean, skip='nb', nx=1)
            if rnd.random() < 0.3: q.box(None, (w + 0.002, 0.012, 0.002), 'gilt', m=T(u + w / 2, y + hb * 0.78, -0.029) @ lean, only='s', nx=1)
            u += w + (0.001 if rnd.random() < 0.85 else rnd.uniform(0.03, 0.09))
    # the arch's moulding, its keystone, pilasters down the sides
    na = 20
    for k, (ro, rr) in enumerate(((R + 0.03, 0.03), (R + 0.11, 0.022))):
        pts = [(-ro * math.cos(math.pi * i / na), sp + ro * math.sin(math.pi * i / na), 0.012 + k * 0.004) for i in range(na + 1)]
        p.tube(pts, rr, 'white', 6)
    for i in range(na):
        a0, a1 = math.pi * i / na, math.pi * (i + 1) / na
        p.quad([(-(R) * math.cos(a0), sp + R * math.sin(a0), 0.02), (-(R) * math.cos(a1), sp + R * math.sin(a1), 0.02), (-(R + 0.13) * math.cos(a1), sp + (R + 0.13) * math.sin(a1), 0.02), (-(R + 0.13) * math.cos(a0), sp + (R + 0.13) * math.sin(a0), 0.02)], 'white', face=(0, sp, 9))
    p.extrude([(-0.05, sp + R - 0.02), (0.05, sp + R - 0.02), (0.08, sp + R + 0.2), (-0.08, sp + R + 0.2)], 0.0, 0.06, 'white')
    for sx in (-1, 1):
        p.box((sx * (R + 0.065), (y0 + sp) / 2, 0.012), (0.13, sp - y0, 0.024), 'white', skip='n', nx=1); p.box((sx * (R + 0.065), sp - 0.03, 0.02), (0.17, 0.06, 0.04), 'white', skip='n', nx=1)
        # cupboard doors under the shelf
        p.box((sx * 0.32, 0.55, 0.012), (0.56, 0.6, 0.024), 'white', skip='n', nx=2); p.box((sx * 0.32, 0.55, 0.028), (0.42, 0.46, 0.012), 'white', skip='n', nx=2)
        p.turn((sx * 0.07, 0.6, 0.024), (0, 0, 1), [(0.012, 0), (0.012, 0.02), (0.02, 0.03), (0, 0.04)], 'brass', 8)
    p.box((0, y0 - 0.02, 0.03), (NICHE['w'] + 0.3, 0.05, 0.06), 'white', skip='n')


def hang(p, s, w):
    """a flat frame to build a picture in: x along the wall, z out from it, at wall place s (a canvas is flat, the wall is not)"""
    q = wallpt(s, 0, 0); p.at(q.x, q.z, wallyaw(s)); p.m = p.m @ T(0, 0, w * w / 28 + 0.004)


def frame(p, w, h, yc, fw=0.08, mat='gilt'):
    """a moulded picture frame (in hang()'s flat frame), middle at height yc; the picture goes at z = 0.02"""
    for sy in (-1, 1): p.sweep([(0.0, yc + sy * (h / 2 + fw)), (0.05, yc + sy * (h / 2 + fw)), (0.07, yc + sy * (h / 2 + fw * 0.7)), (0.055, yc + sy * (h / 2 + fw * 0.35)), (0.04, yc + sy * (h / 2 + fw * 0.2)), (0.03, yc + sy * h / 2), (0.02, yc + sy * h / 2)][::sy], -w / 2 - fw, w / 2 + fw, mat, n=1)
    m0 = p.m; p.m = m0 @ RZ(math.pi / 2)             # (local x up the wall, local y = -u)
    for sx in (-1, 1): p.sweep([(0.0, -sx * (w / 2 + fw)), (0.05, -sx * (w / 2 + fw)), (0.07, -sx * (w / 2 + fw * 0.7)), (0.055, -sx * (w / 2 + fw * 0.35)), (0.04, -sx * (w / 2 + fw * 0.2)), (0.03, -sx * w / 2), (0.02, -sx * w / 2)], yc - h / 2 - fw, yc + h / 2 + fw, mat, n=1)
    p.m = m0


def landscape(p, w, h, yc, seed):
    r = random.Random(seed); z = 0.02; y0 = yc - h / 2; hz = y0 + h * r.uniform(0.38, 0.5)
    p.quad([(-w / 2, y0, z), (w / 2, y0, z), (w / 2, yc + h / 2, z), (-w / 2, yc + h / 2, z)], 'sky', face=(0, yc, 9))
    n = 10; ridge = [(-w / 2 + w * i / n, hz + h * 0.14 * math.sin(i * 0.9 + seed) * r.uniform(0.3, 1)) for i in range(n + 1)]
    for a, b in zip(ridge, ridge[1:]): p.quad([(a[0], y0, z + 0.001), (b[0], y0, z + 0.001), (b[0], b[1], z + 0.001), (a[0], a[1], z + 0.001)], 'hill', face=(0, yc, 9))
    p.quad([(-w / 2, y0, z + 0.002), (w / 2, y0, z + 0.002), (w / 2, y0 + h * 0.22, z + 0.002), (-w / 2, y0 + h * 0.3, z + 0.002)], 'grass', face=(0, yc, 9))
    p.quad([(-w * 0.1, y0, z + 0.003), (w * 0.3, y0, z + 0.003), (w * 0.12, y0 + h * 0.24, z + 0.003), (w * 0.02, y0 + h * 0.26, z + 0.003)], 'water', face=(0, yc, 9))
    for i in range(4): p.blob((r.uniform(-0.38, 0.38) * w, yc + h * r.uniform(0.2, 0.4), z + 0.001), (w * r.uniform(0.08, 0.16), h * 0.035, 0.0005), 'porcelain', segs=8, rings=3)      # clouds
    for i in range(7):                                                                                                                                      # trees
        tx = (-0.45 + 0.9 * r.random()) * w; ty = y0 + h * r.uniform(0.2, 0.34); th = h * r.uniform(0.1, 0.22)
        if -0.12 * w < tx < 0.32 * w: continue
        p.blob((tx, ty + th, z + 0.004), (th * 0.6, th, 0.0005), 'ivy', segs=8, rings=3); p.quad([(tx - 0.006, ty - th * 0.3, z + 0.0035), (tx + 0.006, ty - th * 0.3, z + 0.0035), (tx + 0.004, ty + th * 0.5, z + 0.0035), (tx - 0.004, ty + th * 0.5, z + 0.0035)], 'log', face=(0, yc, 9))
    frame(p, w, h, yc)


def portrait(p, w, h, yc):
    """General Washington, head and shoulders (after Peale), over the mantel"""
    z = 0.02; y0 = yc - h / 2
    p.quad([(-w / 2, y0, z), (w / 2, y0, z), (w / 2, yc + h / 2, z), (-w / 2, yc + h / 2, z)], 'pbg', face=(0, yc, 9))
    p.quad([(-w * 0.42, y0, z + 0.001), (w * 0.42, y0, z + 0.001), (w * 0.3, y0 + h * 0.4, z + 0.001), (w * 0.08, y0 + h * 0.5, z + 0.001), (-w * 0.08, y0 + h * 0.5, z + 0.001), (-w * 0.3, y0 + h * 0.4, z + 0.001)], 'coat', face=(0, yc, 9))
    p.quad([(-w * 0.07, y0 + h * 0.2, z + 0.002), (w * 0.07, y0 + h * 0.2, z + 0.002), (w * 0.05, y0 + h * 0.5, z + 0.002), (-w * 0.05, y0 + h * 0.5, z + 0.002)], 'hair', face=(0, yc, 9))
    for sx in (-1, 1): p.quad([(sx * w * 0.3, y0 + h * 0.4, z + 0.002), (sx * w * 0.2, y0 + h * 0.43, z + 0.002), (sx * w * 0.24, y0 + h * 0.36, z + 0.002)], 'gilt', face=(0, yc, 9))
    hc = (0, y0 + h * 0.66); n = 16
    f = p.bm.faces.new([p.v((hc[0] + w * 0.17 * math.cos(2 * math.pi * i / n), hc[1] + h * 0.012 + h * 0.135 * math.sin(2 * math.pi * i / n) * (1 if math.sin(2 * math.pi * i / n) > 0 else 1.15), z + 0.003)) for i in range(n)]); f.material_index = p.mi('hair'); p.front([f], (0, yc, 9))
    f = p.bm.faces.new([p.v((hc[0] + w * 0.105 * math.cos(2 * math.pi * i / n), hc[1] - h * 0.015 + h * 0.125 * math.sin(2 * math.pi * i / n), z + 0.004)) for i in range(n)]); f.material_index = p.mi('skin'); p.front([f], (0, yc, 9))
    frame(p, w, h, yc, 0.11)


def sconce(p, s, y):
    p.on(s)
    p.turn((0, y, 0), (0, 0, 1), [(0.07, 0), (0.07, 0.008), (0.05, 0.02), (0.02, 0.03), (0, 0.03)], 'brass', 12)
    p.turn((0, y + 0.1, 0), (0, 0, 1), [(0.03, 0), (0.02, 0.012), (0, 0.016)], 'brass', 8); p.box((0, y + 0.05, 0.006), (0.03, 0.1, 0.012), 'brass', skip='n', nx=1)
    for sx in (-1, 1):
        pts = [(0, y - 0.01, 0.025)] + [(sx * 0.13 * math.sin(t * 1.9), y - 0.01 - 0.05 * math.sin(t * 3.14) + 0.07 * t * t, 0.03 + 0.11 * t) for t in (0.25, 0.5, 0.75, 1.0)]
        p.tube(pts, 0.008, 'brass', 6); e = pts[-1]
        p.turn((e[0], e[1], e[2]), (0, 1, 0), [(0, 0), (0.03, 0.005), (0.034, 0.015), (0.012, 0.022), (0.012, 0.03)], 'brass', 10)
        p.bar((e[0], e[1] + 0.03, e[2]), (e[0], e[1] + 0.13, e[2]), 0.011, 'porcelain', 8)
        p.turn((e[0], e[1] + 0.13, e[2]), (0, 1, 0), [(0, 0), (0.012, 0.005), (0.016, 0.02), (0.006, 0.045), (0, 0.055)], 'bulb', 8)
        light(p, (e[0], e[1] + 0.16, e[2] + 0.02), 5.0, size=0.28)


def fireplace(p, s):
    p.on(s); W2 = 0.55; fh = 0.95
    # the firebox, dark, with logs on brass andirons
    for sx in (-1, 1): p.quad([(sx * W2, 0, 0), (sx * W2, fh, 0), (sx * (W2 - 0.1), fh, -0.42), (sx * (W2 - 0.1), 0, -0.42)], 'soot', face=(0, 0.4, -0.2))
    p.quad([(-W2 + 0.1, 0, -0.42), (W2 - 0.1, 0, -0.42), (W2 - 0.1, fh, -0.42), (-W2 + 0.1, fh, -0.42)], 'soot', face=(0, 0.4, 0))
    p.quad([(-W2, fh, 0), (W2, fh, 0), (W2 - 0.1, fh, -0.42), (-W2 + 0.1, fh, -0.42)], 'soot', face=(0, 0, -0.2)); p.quad([(-W2, 0.001, 0), (W2, 0.001, 0), (W2 - 0.1, 0.001, -0.42), (-W2 + 0.1, 0.001, -0.42)], 'soot', face=(0, 9, -0.2))
    for i, (dy, dz, a) in enumerate(((0.16, -0.2, 0.05), (0.16, -0.08, -0.06), (0.27, -0.14, 0.1))): p.bar((-0.32, dy + a * 0.3, dz), (0.32, dy - a * 0.3, dz), 0.055, 'log', 8)
    for sx in (-1, 1):
        p.turn((sx * 0.22, 0, 0.02), (0, 1, 0), [(0, 0.06), (0.03, 0.06), (0.018, 0.1), (0.035, 0.16), (0.02, 0.24), (0.03, 0.3), (0.045, 0.36), (0.02, 0.42), (0, 0.44)], 'brass', 10)
        p.bar((sx * 0.22, 0.09, 0.02), (sx * 0.22, 0.09, -0.3), 0.012, 'black', 4)
        for dz in (0.06, -0.02): p.bar((sx * 0.22 + dz * 0.8 - 0.02, 0, 0.02 + abs(dz)), (sx * 0.22, 0.07, 0.02), 0.01, 'brass', 4)
    # the marble: slips round the opening, pilasters, a frieze with a tablet, the shelf on its mouldings, the hearth
    p.box((0, fh + 0.07, 0.025), (2 * W2 + 0.3, 0.14, 0.05), 'marble', skip='n')
    for sx in (-1, 1):
        p.box((sx * (W2 + 0.075), fh / 2, 0.025), (0.15, fh, 0.05), 'marble', skip='n', nx=1)
        p.box((sx * (W2 + 0.27), 0.56, 0.06), (0.22, 1.0, 0.12), 'marble', skip='n', nx=1); p.box((sx * (W2 + 0.27), 0.06, 0.07), (0.26, 0.12, 0.14), 'marble', skip='nb', nx=1)
        p.box((sx * (W2 + 0.27), 1.03, 0.07), (0.26, 0.06, 0.14), 'marble', skip='n', nx=1)
        for k in (-1, 0, 1): p.bar((sx * (W2 + 0.27) + k * 0.055, 0.16, 0.12), (sx * (W2 + 0.27) + k * 0.055, 0.98, 0.12), 0.018, 'marble', 6)          # reeds
        p.box((sx * (W2 + 0.27), 1.2, 0.07), (0.24, 0.26, 0.14), 'marble', skip='n', nx=1); p.turn((sx * (W2 + 0.27), 1.2, 0.14), (0, 0, 1), [(0.075, 0), (0.07, 0.012), (0.04, 0.02), (0.03, 0.032), (0, 0.035)], 'marble', 12)
    p.box((0, 1.2, 0.045), (2 * W2 + 0.3, 0.28, 0.09), 'marble', skip='n'); p.box((0, 1.2, 0.1), (0.7, 0.2, 0.03), 'marble', skip='n', bevel=0.0)
    for k in range(-3, 4):
        if k: p.blob((k * 0.085, 1.2, 0.115), (0.03, 0.06, 0.012), 'marble', rot=RZ(-k * 0.25), segs=6, rings=3)
    p.blob((0, 1.2, 0.115), (0.05, 0.05, 0.016), 'marble', segs=8, rings=3)
    p.sweep([(0, 1.34), (0.1, 1.34), (0.13, 1.36), (0.15, 1.39), (0.2, 1.4), (0.24, 1.43), (0.3, 1.43), (0.3, 1.48), (0, 1.48)], -W2 - 0.52, W2 + 0.52, 'marble', n=8)
    for sx in (-1, 1): p.quad([(sx * (W2 + 0.52), 1.34, 0), (sx * (W2 + 0.52), 1.34, 0.1), (sx * (W2 + 0.52), 1.43, 0.3), (sx * (W2 + 0.52), 1.48, 0.3), (sx * (W2 + 0.52), 1.48, 0)], 'marble', face=(sx * 9, 1.4, 0.1))
    p.box((0, 0.012, 0.3), (2 * W2 + 0.9, 0.024, 0.6), 'marble', skip='b')
    # a low brass fender
    p.tube([(-0.7, 0.14, 0.12), (-0.7, 0.14, 0.5), (0.7, 0.14, 0.5), (0.7, 0.14, 0.12)], 0.012, 'brass', 6)
    for u, d in ((-0.7, 0.12), (-0.7, 0.5), (-0.23, 0.5), (0.23, 0.5), (0.7, 0.5), (0.7, 0.12)): p.turn((u, 0.024, d), (0, 1, 0), [(0.02, 0), (0.008, 0.03), (0.008, 0.1), (0.02, 0.116), (0.012, 0.14), (0, 0.15)], 'brass', 6)
    # on the shelf: two porcelain vases with ivy, a clock
    for sx in (-1, 1):
        p.turn((sx * 0.72, 1.48, 0.15), (0, 1, 0), [(0, 0), (0.05, 0), (0.045, 0.02), (0.09, 0.1), (0.095, 0.18), (0.05, 0.26), (0.06, 0.3), (0.05, 0.3), (0, 0.24)], ['porcelain', 'porcblue', 'porcelain', 'porcblue', 'porcelain', 'porcblue', 'porcelain', 'soot'], 12)
        for i in range(14):
            a = i * 2.4; rr = 0.05 + 0.06 * rnd.random(); p.blob((sx * 0.72 + math.cos(a) * rr, 1.8 + 0.05 * rnd.random() + (0.06 if i % 3 == 0 else 0) - rr * 0.8, 0.15 + math.sin(a) * rr), (0.045, 0.02, 0.04), 'ivy', rot=RY(a) @ RX(0.5), segs=6, rings=3)
    p.box((0, 1.6, 0.14), (0.2, 0.24, 0.1), 'mahog', bevel=0.012); p.turn((0, 1.62, 0.19), (0, 0, 1), [(0.075, 0), (0.075, 0.008), (0.065, 0.012), (0, 0.012)], ['brass', 'brass', 'porcelain'], 14)
    p.box((0, 1.73, 0.14), (0.24, 0.02, 0.12), 'mahog'); p.turn((0, 1.74, 0.14), (0, 1, 0), [(0.02, 0), (0.01, 0.02), (0.018, 0.035), (0, 0.05)], 'brass', 8)
    # Washington over the mantel, a sconce either side
    for sx in (-1, 1): sconce(p, s + sx * 1.15, 2.3)
    hang(p, s, 0.95); portrait(p, 0.95, 1.2, 2.5)


# ---------------- the floor and the rug ----------------
def floors(p):
    p.at(0, 0, 0); N = 72
    ring = lambda a, b, y: [(a * math.sin(2 * math.pi * i / N), y, -b * math.cos(2 * math.pi * i / N)) for i in range(N)]
    RA, RB = A - 0.62, B - 0.62
    def band(a0, b0, a1, b1, y, mat):
        ra, rb = ring(a0, b0, y), ring(a1, b1, y)
        for i in range(N): p.quad([ra[i], ra[(i + 1) % N], rb[(i + 1) % N], rb[i]], mat, face=(0, 9, 0))
    band(RA - 0.05, RB - 0.05, A, B, 0.0, 'floorwood')
    y = 0.014
    for f0, f1, mat in ((0.3, 0.6, 'rugblue'), (0.6, 0.905, 'rugblue'), (0.905, 0.915, 'ruggold'), (0.915, 0.95, 'rugblue'), (0.95, 0.975, 'ruggold'), (0.975, 1.0, 'rugblue')): band(RA * f0, RB * f0, RA * f1, RB * f1, y, mat)
    f = p.bm.faces.new([p.v(q) for q in ring(RA * 0.3, RB * 0.3, y)]); f.material_index = p.mi('rugblue'); p.front([f], (0, 9, 0))
    ra, rb = ring(RA, RB, y), ring(RA, RB, 0.0)
    for i in range(N): p.quad([ra[i], ra[(i + 1) % N], rb[(i + 1) % N], rb[i]], 'rugblue', face=(ra[i][0] * 3, 0, ra[i][2] * 3))
    # gold stars round the field, the seal in the middle (read from the fireplace end, looking at the desk)
    p.m = T(0, y + 0.002, 0) @ RX(-math.pi / 2)
    for i in range(50):
        a = 2 * math.pi * (i + 0.5) / 50; p.star((RA * 0.76 * math.sin(a), RB * 0.76 * math.cos(a), 0), 0.13, 'ruggold', 0.0, turn=0)
    R = 1.02
    p.turn((0, 0, 0), (0, 0, 1), [(R * 1.06, 0), (R * 1.02, 0)], 'ruggold', 64, face=(0, 0, 9)); p.turn((0, 0, 0), (0, 0, 1), [(R * 0.74, 0), (R * 0.72, 0)], 'ruggold', 64, face=(0, 0, 9))
    p.turn((0, 0, 0), (0, 0, 1), [(R * 0.72, 0.0005), (0, 0.0005)], 'rugblue', 64, face=(0, 0, 9))
    for i in range(50):
        a = 2 * math.pi * i / 50; p.star((R * 0.88 * math.sin(a), R * 0.88 * math.cos(a), 0), 0.05, 'rugwhite', 0.0, turn=-a)
    p.m = p.m @ T(0, 0, 0.001)
    eagle(p, 1.28, 0.0012, dict(body='rugbrown', wing='rugbrown', head='rugwhite', beak='ruggold', leaf='ruggreen', arrow='rugwhite', sw='rugwhite', sr='rugred', chief='rugblue', star='rugwhite'), fine=False)
    p.m = I4


# ---------------- flags ----------------
def flag(p, x, z, yaw, kind, top=2.72, base=True):
    """a flag on a staff in a brass floor stand, hanging in folds, gold fringe; a gilt eagle (or a spear) on top"""
    p.at(x, z, yaw)
    if base:
        p.turn((0, 0, 0), (0, 1, 0), [(0, 0), (0.19, 0), (0.19, 0.02), (0.15, 0.04), (0.07, 0.06), (0.04, 0.1), (0.045, 0.13), (0.03, 0.15), (0.03, 0.3), (0.02, 0.32), (0, 0.32)], 'brass', 16)
    else: p.turn((0, 0, 0), (0, 1, 0), [(0, 0), (0.1, 0), (0.1, 0.03), (0.04, 0.05), (0.03, 0.2), (0, 0.2)], 'brass', 10)
    p.bar((0, 0.1, 0), (0, top, 0), 0.017, 'polewood', 8)
    p.turn((0, top, 0), (0, 1, 0), [(0.02, 0), (0.028, 0.012), (0.02, 0.03), (0.012, 0.04), (0.034, 0.07), (0.034, 0.09), (0.012, 0.115), (0, 0.12)], 'gilt', 10)
    if base:        # the eagle finial, wings spread
        p.blob((0, top + 0.17, 0), (0.028, 0.055, 0.028), 'gilt', segs=8, rings=4); p.blob((0, top + 0.235, 0.012), (0.02, 0.022, 0.026), 'gilt', segs=6, rings=3)
        for sx in (-1, 1):
            for i in range(3): p.blob((sx * (0.05 + i * 0.022), top + 0.2 + i * 0.012, -0.005), (0.016, 0.06 - i * 0.008, 0.01), 'gilt', rot=RZ(-sx * (0.9 + i * 0.25)), segs=6, rings=3)
    else: p.turn((0, top + 0.12, 0), (0, 1, 0), [(0.012, 0), (0.03, 0.05), (0, 0.16)], 'gilt', 6)
    HO, FL = 1.25, 1.75; yt = top - 0.03; ph = rnd.random() * 6
    def fn(a, b):          # a: down the hoist, b: out along the fly (a little past the edges for the fringe)
        g = max(0.0, b) ** 0.85
        y = yt - (a * HO * (1 - 0.55 * g) + g * FL * 0.8)
        r = 0.022 + 0.34 * math.sin(math.pi * min(1.0, b * 1.25) * 0.5) * (0.5 + 0.5 * a) * (1 + 0.42 * math.sin(a * 2 * math.pi * 3.4 + b * 2.4 + ph))
        phi = (a - 0.5) * 2.7 + 0.35 * math.sin(b * 4.2 + a * 2.5 + ph)
        return (r * math.sin(phi), y, r * math.cos(phi) + 0.0)
    NH, NF = 26, 24
    def mat(i, j):
        a, b = (i + 0.5) / NH, (j + 0.5) / NF
        if i >= NH or j >= NF: return 'fringe'
        if kind == 'us': return 'fstars' if (a < 7 / 13 and b < 0.4) else ('fred' if int(a * 13) % 2 == 0 else 'fwhite')
        q = math.hypot((a - 0.5) * HO, (b - 0.5) * FL)
        if kind == 'president': return 'farms' if q < 0.3 else 'fstars' if 0.38 < q < 0.47 else 'fblue'
        base_, emb = {'army': ('fwhite', 'fblue'), 'marines': ('fscarlet', 'farms'), 'navy': ('fnavy', 'farms'), 'airforce': ('fultra', 'farms'), 'coastguard': ('fwhite', 'fnavy')}[kind]
        return emb if q < 0.3 else base_
    ext = 0.04
    edge_ = lambda t, n: 1 + ext if t * (n + 1) / n > 1 + 1e-6 else t * (n + 1) / n
    p.sheet(lambda a, b: fn(edge_(a, NH), edge_(b, NF)), NH + 1, NF + 1, 'fwhite', face=(0, 1.5, 9), matfn=mat)
    # cord and tassels from the top
    p.tube([(0.02, yt + 0.01, 0.02), (0.05, yt - 0.35, 0.06), (0.03, yt - 0.75, 0.09)], 0.006, 'fringe', 5)
    p.turn((0.03, yt - 0.75, 0.09), (0, -1, 0), [(0, 0), (0.018, 0.01), (0.01, 0.03), (0.022, 0.05), (0.026, 0.15), (0, 0.15)], 'fringe', 6)


# ---------------- furniture ----------------
def leg(p, x, z, h, r=0.03, mat='mahog'):
    p.turn((x, 0, z), (0, 1, 0), [(0, 0), (r * 0.5, 0), (r * 0.62, h * 0.06), (r * 0.42, h * 0.12), (r * 0.7, h * 0.5), (r * 0.9, h * 0.68), (r * 0.55, h * 0.72), (r * 1.1, h * 0.76), (r * 1.1, h * 0.8), (r * 0.6, h * 0.83), (r, h * 0.86), (r, h)], mat, 10)


def sofa(p, x, z, yaw, w=2.15, mat='sofa'):
    """facing local +z; seat at 0.46"""
    p.at(x, z, yaw); d = 0.88; n = 3 if w > 1.5 else 1; inner = w - 0.4
    p.box((0, 0.24, 0), (w, 0.2, d), mat, bevel=0.015)
    for sx in (-1, 1):
        for sz in (-1, 1): p.turn((sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08)), (0, 1, 0), [(0, 0), (0.025, 0), (0.035, 0.04), (0.045, 0.1), (0.03, 0.14), (0, 0.14)], 'mahog', 10)
        # a rolled arm
        p.box((sx * (w / 2 - 0.1), 0.44, 0.0), (0.2, 0.22, d), mat, bevel=0.02)
        p.turn((sx * (w / 2 - 0.1), 0.58, -d / 2 + 0.01), (0, 0, 1), [(0, 0), (0.11, 0.0), (0.125, 0.02), (0.125, d - 0.04), (0.11, d - 0.02), (0, d - 0.02)], mat, 14)
        p.turn((sx * (w / 2 - 0.1), 0.58, d / 2 - 0.012), (0, 0, 1), [(0.03, 0), (0.024, 0.012), (0, 0.014)], 'sofa2', 8)
    for i in range(n):
        cw = inner / n; cx = -inner / 2 + cw * (i + 0.5)
        p.box((cx, 0.4, 0.07), (cw - 0.012, 0.13, d - 0.2), mat, bevel=0.04)
        p.box(None, (cw - 0.012, 0.46, 0.17), mat, m=T(cx, 0.69, -d / 2 + 0.26) @ RX(-0.16), bevel=0.05)
    p.box(None, (w - 0.02, 0.62, 0.14), mat, m=T(0, 0.6, -d / 2 + 0.09) @ RX(-0.1), bevel=0.03)
    p.sweep([(d / 2 + 0.004, 0.15), (d / 2 + 0.004, 0.2)], -w / 2, w / 2, 'sofa2', n=1)
    if n > 1:
        for sx in (-1, 1): p.box(None, (0.38, 0.38, 0.12), 'gold', m=T(sx * (inner / 2 - 0.2), 0.63, -0.02) @ RY(sx * 0.35) @ RX(-0.35), bevel=0.045)


def sidechair(p, x, z, yaw, mat='sofa'):
    """a wooden armchair with a padded seat and back, facing local +z"""
    p.at(x, z, yaw)
    for sx in (-1, 1):
        leg(p, sx * 0.25, 0.22, 0.42, 0.028)
        p.bar((sx * 0.24, 0, -0.24), (sx * 0.22, 0.95, -0.34), 0.022, 'mahog', 8)
        p.tube([(sx * 0.25, 0.42, 0.22), (sx * 0.27, 0.64, 0.2), (sx * 0.27, 0.66, 0.08), (sx * 0.24, 0.64, -0.27)], 0.018, 'mahog', 6)
        p.box((sx * 0.27, 0.675, 0.06), (0.06, 0.03, 0.22), mat, bevel=0.012)
    p.box((0, 0.4, 0), (0.56, 0.06, 0.52), 'mahog', bevel=0.01); p.box((0, 0.455, 0.0), (0.5, 0.08, 0.47), mat, bevel=0.03)
    p.box(None, (0.5, 0.5, 0.05), 'mahog', m=T(0, 0.72, -0.3) @ RX(-0.12), bevel=0.012); p.box(None, (0.42, 0.42, 0.06), mat, m=T(0, 0.72, -0.275) @ RX(-0.12), bevel=0.025)
    p.box(None, (0.5, 0.05, 0.04), 'mahog', m=T(0, 0.98, -0.332) @ RX(-0.12), bevel=0.012)


def table_lamp(p, c, h=0.42, power=55.0, size=0.9):
    x, y, z = c
    p.turn((x, y, z), (0, 1, 0), [(0, 0), (0.075, 0), (0.075, 0.02), (0.04, 0.035), (0.085, 0.12), (0.1, 0.2), (0.07, h * 0.75), (0.03, h * 0.86), (0.035, h * 0.9), (0.012, h * 0.94), (0.012, h + 0.1), (0, h + 0.1)], ['brass', 'brass', 'brass', 'porcelain', 'porcblue', 'porcelain', 'porcelain', 'brass', 'brass', 'brass', 'brass'], 14)
    p.turn((x, y + h + 0.02, z), (0, 1, 0), [(0.21, 0), (0.16, 0.26)], 'shade', 16)
    for k in range(4): p.bar((x, y + h + 0.26, z), (x + 0.16 * math.cos(k * 1.571), y + h + 0.28, z + 0.16 * math.sin(k * 1.571)), 0.003, 'brass', 3)
    p.turn((x, y + h + 0.26, z), (0, 1, 0), [(0.012, 0), (0.016, 0.02), (0, 0.04)], 'brass', 6)
    light(p, (x, y + h + 0.15, z), power, r=0.06, size=size)


def desk_(p):
    """the Wilson desk: a big double-pedestal mahogany partners' desk, drawers on both faces"""
    p.at(DESK['x'], DESK['z']); W, D, Hh = DESK['w'], DESK['d'], DESK['h']
    PW = 0.6; px = W / 2 - PW / 2 - 0.03; pd = D - 0.1
    for sx in (-1, 1):
        p.box((sx * px, 0.06, 0), (PW + 0.04, 0.12, pd + 0.04), 'mahog', skip='b'); p.sweep([(pd / 2 + 0.02, 0.12), (pd / 2 + 0.01, 0.135), (pd / 2, 0.14)], sx * px - PW / 2 - 0.02, sx * px + PW / 2 + 0.02, 'mahog', n=1)
        p.box((sx * px, 0.38, 0), (PW, 0.52, pd), 'mahogv', skip='bt')
        # the outer side: a raised panel
        p.box((sx * (px + PW / 2 + 0.006), 0.38, 0), (0.012, 0.4, pd - 0.16), 'mahog', bevel=0.006)
        for sz in (-1, 1):
            # three drawers a face, each with a moulded edge and two brass drop handles
            yy = 0.64
            for dh in (0.13, 0.16, 0.19):
                yc = yy - dh / 2 - 0.012; yy -= dh + 0.012
                p.box(None, (PW - 0.08, dh - 0.01, 0.016), 'mahog', m=T(sx * px, yc, sz * (pd / 2 + 0.006)), bevel=0.006)
                for hx in (-0.14, 0.14):
                    for k in (-1, 1): p.turn((sx * px + hx + k * 0.035, yc + 0.012, sz * (pd / 2 + 0.014)), (0, 0, sz), [(0.011, 0), (0.008, 0.006), (0, 0.008)], 'brass', 8)
                    p.tube([(sx * px + hx - 0.035, yc + 0.012, sz * (pd / 2 + 0.022)), (sx * px + hx - 0.03, yc - 0.016, sz * (pd / 2 + 0.03)), (sx * px + hx + 0.03, yc - 0.016, sz * (pd / 2 + 0.03)), (sx * px + hx + 0.035, yc + 0.012, sz * (pd / 2 + 0.022))], 0.004, 'brass', 5)
            # reeded quarter columns at the corners
            p.bar((sx * (px + sx * 0 + PW / 2 - 0.0), 0.14, sz * (pd / 2)), (sx * (px + PW / 2), 0.64, sz * (pd / 2)), 0.022, 'mahog', 8)
            p.bar((sx * (px - PW / 2), 0.14, sz * (pd / 2)), (sx * (px - PW / 2), 0.64, sz * (pd / 2)), 0.018, 'mahog', 8)
    # the frieze with the long middle drawer, the top with its moulded edge
    p.box((0, 0.69, 0), (W - 0.06, 0.1, pd), 'mahog', skip='t')
    for sz in (-1, 1):
        p.box(None, (0.72, 0.075, 0.014), 'mahog', m=T(0, 0.69, sz * (pd / 2 + 0.005)), bevel=0.005)
        for hx in (-0.2, 0.2): p.turn((hx, 0.69, sz * (pd / 2 + 0.012)), (0, 0, sz), [(0.014, 0), (0.016, 0.01), (0.008, 0.02), (0, 0.022)], 'brass', 8)
        for sx in (-1, 1): p.box(None, (PW - 0.08, 0.075, 0.014), 'mahog', m=T(sx * px, 0.69, sz * (pd / 2 + 0.005)), bevel=0.005)
    p.box((0, 0.747, 0), (W - 0.03, 0.014, D - 0.03), 'mahog'); p.box((0, Hh - 0.013, 0), (W, 0.026, D), 'mahog', bevel=0.008)
    p.box((0, Hh + 0.0015, 0), (W - 0.2, 0.003, D - 0.2), 'mahogv', only='t')
    y = Hh
    # in front of him: the blotter, papers, a pen; the green telephone to his right, its handset in his hand
    p.box((0.02, y + 0.004, -0.33), (0.62, 0.008, 0.42), 'blotter', bevel=0.0); p.box((0.02, y + 0.006, -0.33), (0.66, 0.012, 0.03), 'leather', nx=1)
    for sx in (-1, 1): p.box((0.02 + sx * 0.31, y + 0.006, -0.33), (0.045, 0.012, 0.43), 'leather')
    p.box(None, (0.21, 0.002, 0.28), 'paper', m=T(-0.02, y + 0.01, -0.34) @ RY(0.12), only='t'); p.box(None, (0.21, 0.002, 0.28), 'paper', m=T(0.02, y + 0.012, -0.32) @ RY(-0.05), only='tsnew')
    p.bar((0.2, y + 0.016, -0.26), (0.17, y + 0.016, -0.4), 0.005, 'black', 6); p.bar((0.2, y + 0.016, -0.26), (0.194, y + 0.016, -0.288), 0.0055, 'gilt', 6)
    phone(p, T(-0.62, y, -0.3) @ RY(math.pi - 0.45))
    # further off: the pen set, a tray of papers, a water carafe, family photographs (turned to him), a lamp at the far corner
    p.box((0.05, y + 0.014, 0.12), (0.26, 0.028, 0.1), 'marble', bevel=0.004)
    for sx in (-1, 1):
        p.turn((0.05 + sx * 0.08, y + 0.028, 0.12), (0, 1, 0), [(0.012, 0), (0.014, 0.012), (0.008, 0.02), (0, 0.02)], 'gilt', 8)
        p.bar((0.05 + sx * 0.08, y + 0.04, 0.12), (0.05 + sx * 0.12, y + 0.17, 0.07), 0.005, 'black', 6, r2=0.003)
    p.box((-0.72, y + 0.006, 0.3), (0.3, 0.012, 0.4), 'walnut');
    for sx in (-1, 1): p.box((-0.72 + sx * 0.145, y + 0.03, 0.3), (0.012, 0.045, 0.4), 'walnut')
    p.box((-0.72, y + 0.03, 0.105), (0.3, 0.045, 0.012), 'walnut')
    for i in range(4): p.box(None, (0.215, 0.004, 0.28), 'paper', m=T(-0.72, y + 0.016 + i * 0.005, 0.31) @ RY(rnd.uniform(-0.06, 0.06)), skip='b')
    p.turn((0.52, y, 0.34), (0, 1, 0), [(0, 0), (0.1, 0), (0.1, 0.008), (0.11, 0.012), (0, 0.012)], 'silver', 14)
    p.turn((0.5, y + 0.012, 0.36), (0, 1, 0), [(0, 0), (0.045, 0), (0.05, 0.1), (0.025, 0.15), (0.02, 0.2), (0.026, 0.21), (0, 0.21)], 'clear', 10)
    p.turn((0.58, y + 0.012, 0.3), (0, 1, 0), [(0, 0), (0.026, 0), (0.03, 0.09), (0, 0.09)], 'clear', 8)
    for px_, pz_, a, w in ((0.55, -0.2, 0.5, 0.15), (0.74, -0.08, 0.85, 0.12), (-0.3, 0.02, -0.25, 0.11)):
        photo(p, T(px_, y, pz_) @ RY(math.pi + a), w)
    # a brass desk lamp with a dark shade
    lx, lz = 0.82, 0.36
    p.turn((lx, y, lz), (0, 1, 0), [(0, 0), (0.08, 0), (0.08, 0.012), (0.03, 0.025), (0.012, 0.04), (0.012, 0.3), (0.02, 0.31), (0.012, 0.32), (0.012, 0.42), (0, 0.42)], 'brass', 12)
    p.turn((lx, y + 0.31, lz), (0, 1, 0), [(0.15, 0), (0.09, 0.14), (0, 0.14)], ['blotter', 'brass'], 14); p.turn((lx, y + 0.312, lz), (0, 1, 0), [(0.145, 0), (0.088, 0.135)], 'shade', 14)
    light(p, (lx, y + 0.3, lz), 5.0, r=0.04, size=0.35)
    p.m = I4


def photo(p, m, w=0.14):
    """a framed photograph on an easel back, facing local +z"""
    h = w * 1.3; mm = m @ T(0, 0, 0) @ RX(-0.2)
    p.box(None, (w + 0.03, h + 0.03, 0.012), 'silver', m=mm @ T(0, h / 2 + 0.015, 0), bevel=0.004)
    p.box(None, (w, h, 0.002), 'photo', m=mm @ T(0, h / 2 + 0.015, 0.0068), only='s')
    p.box(None, (0.03, h * 0.9, 0.004), 'black', m=m @ T(0, h * 0.42, -0.055) @ RX(0.32))


def phone(p, m):
    """a 1960s desk telephone with a row of line buttons, in green; the handset is off its cradle. Faces local +z"""
    m0 = p.m; p.m = m0 @ m
    p.extrude([(-0.1, 0), (0.115, 0), (0.115, 0.035), (0.04, 0.095), (-0.06, 0.115), (-0.1, 0.105)], -0.105, 0.105, 'green', axis='x')
    # the dial on the slope, the line buttons along the front
    sl = math.atan2(0.06, 0.075); mm = T(0, 0.066, 0.078) @ RX(-(math.pi / 2 - sl))
    md = p.m; p.m = md @ mm
    p.turn((0, 0, 0), (0, 0, 1), [(0.056, -0.004), (0.056, 0.004), (0.05, 0.008), (0.022, 0.008), (0.02, 0.011), (0, 0.011)], ['green', 'green', 'clear', 'clear', 'paper'], 16)
    for i in range(10): a = 0.6 + i * 0.52; p.turn((0.038 * math.cos(a), 0.038 * math.sin(a), 0.0082), (0, 0, 1), [(0.007, 0), (0, 0.0005)], 'black', 6)
    p.m = md
    for i in range(6): p.box((-0.075 + i * 0.03, 0.04, 0.118), (0.022, 0.016, 0.012), 'red' if i == 0 else 'clear', bevel=0.002)
    for sx in (-1, 1):          # the cradle's horns
        for dz in (-0.085, -0.05): p.box((sx * 0.07, 0.125, dz), (0.03, 0.03, 0.012), 'green', bevel=0.003)
    for sx in (-1, 1): p.box((sx * 0.02, 0.117, -0.068), (0.014, 0.008, 0.02), 'clear')
    # where the cord leaves its side (the game draws the cord itself, up to the handset in his hand: OVAL.phone)
    p.turn((-0.105, 0.02, 0.02), (-1, 0, 0), [(0.009, 0), (0.007, 0.012), (0, 0.012)], 'green', 6)
    p.m = m0


def handset_(p):
    """the handset alone: grip along y, the ear and mouth pieces toward +z (as the game's hand holds it)"""
    p.at(0, 300, 0, 1.0)
    pts = [(0, -0.095 + 0.19 * i / 8, 0.012 * math.cos(math.pi * (i / 8 - 0.5)) - 0.004) for i in range(9)]
    for a, b in zip(pts, pts[1:]): p.box(None, (0.036, 0.026, 0.024), 'green', m=T((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2) @ RX(-math.atan2(b[2] - a[2], b[1] - a[1])), bevel=0.006)
    for sy in (-1, 1):
        p.turn((0, sy * 0.085, -0.008), (0, 0, 1), [(0, 0), (0.024, 0), (0.03, 0.012), (0.031, 0.03), (0.027, 0.036), (0, 0.034)], ['green', 'green', 'green', 'green', 'black'], 14)
    p.tube([(0, -0.1, 0.0), (0.0, -0.13, -0.01), (0.0, -0.16, -0.04)], 0.004, 'green', 5)
    p.m = I4
    for dx, dz in ((1.5, 1.5), (-1.5, -1.0), (0.3, -1.8)): LIGHTS.append(dict(kind='POINT', at=(dx, 2.5, 300 + dz), power=120, color=(1, 0.97, 0.9), r=0.5, cone=1))


def chair(p):
    """the President's chair: a high-backed swivel armchair in dark buttoned leather"""
    p.at(SEAT['x'], SEAT['z'], SEAT['yaw']); st = SEAT['top']
    for k in range(4):
        a = k * math.pi / 2 + 0.785; ex, ez = 0.3 * math.cos(a), 0.3 * math.sin(a)
        p.box(None, (0.3, 0.035, 0.05), 'mahog', m=T(ex / 2, 0.11, ez / 2) @ RY(-a) @ RZ(-0.18), bevel=0.008)
        p.turn((ex, 0, ez), (0, 1, 0), [(0, 0.0), (0.022, 0.0), (0.026, 0.02), (0.022, 0.045), (0.008, 0.05), (0.008, 0.075)], 'black', 8)
    p.turn((0, 0.1, 0), (0, 1, 0), [(0.045, 0), (0.04, 0.05), (0.022, 0.07), (0.022, 0.2), (0.05, 0.22), (0.05, 0.26)], 'steel', 10)
    p.box((0, st - 0.1, 0), (0.56, 0.05, 0.54), 'mahog', bevel=0.01)
    p.box((0, st - 0.04, 0.01), (0.54, 0.09, 0.52), 'leather', bevel=0.035)
    # the back, leaning, its leather pulled in at rows of buttons
    BW, BH = 0.56, 0.78; bm_ = T(0, st - 0.02, -0.25) @ RX(-0.16)
    m0 = p.m; p.m = m0 @ bm_
    btn = [(0.2 + 0.2 * i + (0.1 if j % 2 else 0), 0.16 + 0.17 * j) for j in range(5) for i in range(4 if j % 2 == 0 else 3)]
    def back(a, b):
        x = (a - 0.5) * BW; y = b * BH
        edge = (max(0.0, math.sin(math.pi * a)) ** 0.35) * (max(0.0, math.sin(math.pi * min(1, b * 1.15 + 0.08))) ** 0.3)
        z = 0.02 + 0.05 * edge
        for (ba, bb) in btn:
            q = ((a - ba) * BW) ** 2 + ((b - bb) * BH) ** 2; z -= 0.026 * math.exp(-q / 0.0016)
        topw = 1 - 0.1 * max(0, b - 0.75) / 0.25
        return (x * topw, y, z)
    p.sheet(back, 28, 34, 'leather', face=(0, 0.4, 9))
    for (ba, bb) in btn: p.blob(((ba - 0.5) * BW, bb * BH, back(ba, bb)[2] + 0.004), (0.011, 0.011, 0.006), 'leather', segs=6, rings=3)
    p.sheet(lambda a, b: ((a - 0.5) * BW * (1 - 0.1 * max(0, b - 0.75) / 0.25), b * BH, -0.05 - 0.02 * math.sin(math.pi * a)), 6, 6, 'leather', face=(0, 0.4, -9))
    p.sweep([(-0.05, BH), (-0.02, BH + 0.02), (0.03, BH + 0.02), (0.07, BH)], -BW * 0.45, BW * 0.45, 'leather', n=4, air=(0, 1))
    for sx in (-1, 1): p.sheet(lambda a, b, sx=sx: (sx * (0.5 * BW * (1 - 0.1 * max(0, b - 0.75) / 0.25)), b * BH, -0.05 + a * 0.07), 1, 6, 'leather', face=(sx * 9, 0.4, 0))
    p.m = m0
    for sx in (-1, 1):       # padded arms on wooden supports
        p.tube([(sx * 0.29, st - 0.1, 0.16), (sx * 0.31, st + 0.17, 0.2), (sx * 0.31, st + 0.2, 0.1), (sx * 0.3, st + 0.2, -0.24)], 0.02, 'mahog', 8)
        p.box((sx * 0.31, st + 0.225, -0.02), (0.075, 0.04, 0.3), 'leather', bevel=0.016)
    p.m = I4


def credenza(p):
    """the table behind his chair, under the middle window: family photographs, a small lamp, books"""
    p.at(0, -4.97); w, d, h = 1.7, 0.36, 0.74
    p.box((0, h - 0.015, 0), (w, 0.03, d), 'mahog', bevel=0.006); p.box((0, h - 0.08, 0), (w - 0.08, 0.1, d - 0.05), 'mahog', skip='t')
    for sx in (-1, 1):
        for sz in (-1, 1): leg(p, sx * (w / 2 - 0.06), sz * (d / 2 - 0.05), h - 0.12, 0.026)
    for x, a, pw in ((-0.68, 0.2, 0.16), (-0.46, -0.1, 0.13), (0.45, 0.12, 0.15), (0.68, -0.22, 0.13), (0.24, 0.05, 0.1)): photo(p, T(x, h, 0.02) @ RY(a), pw)
    for i in range(3): p.box(None, (0.2, 0.035, 0.27), f'book{(i * 3 + 1) % 8}', m=T(-0.2, h + 0.018 + i * 0.036, 0) @ RY(0.1 * i - 0.1), skip='b')
    p.m = I4


def coffee_table(p):
    p.at(0, 2.55); w, d, h = 0.62, 1.3, 0.44
    p.box((0, h - 0.015, 0), (w, 0.03, d), 'mahog', bevel=0.008); p.box((0, h - 0.06, 0), (w - 0.08, 0.06, d - 0.08), 'mahog', skip='t'); p.box((0, 0.16, 0), (w - 0.14, 0.02, d - 0.14), 'mahog')
    for sx in (-1, 1):
        for sz in (-1, 1): leg(p, sx * (w / 2 - 0.05), sz * (d / 2 - 0.05), h - 0.09, 0.024)
    p.turn((0, h, -0.3), (0, 1, 0), [(0, 0), (0.06, 0), (0.07, 0.01), (0.15, 0.07), (0.155, 0.075), (0.06, 0.02), (0, 0.016)], 'silver', 14)
    for i in range(2): p.box(None, (0.22, 0.03, 0.29), f'book{i * 2}', m=T(0.04, h + 0.015 + i * 0.03, 0.28) @ RY(0.2 + 0.15 * i), skip='b')
    p.box((-0.1, h + 0.025, 0.02), (0.12, 0.05, 0.18), 'walnut', bevel=0.005)
    p.m = I4


def end_table(p, x, z):
    p.at(x, z); h = 0.66
    p.turn((0, 0, 0), (0, 1, 0), [(0.04, 0.12), (0.03, 0.18), (0.05, 0.3), (0.028, 0.45), (0.04, h - 0.06), (0.1, h - 0.03), (0.33, h - 0.03), (0.34, h - 0.015), (0.33, h), (0, h)], 'mahog', 20)
    for k in range(3):
        a = k * 2.094 + 0.5; p.tube([(0.03 * math.cos(a), 0.2, 0.03 * math.sin(a)), (0.16 * math.cos(a), 0.1, 0.16 * math.sin(a)), (0.27 * math.cos(a), 0.015, 0.27 * math.sin(a))], 0.018, 'mahog', 6)
    table_lamp(p, (0, h, 0)); p.m = I4


def tv_camera(p, x, z, aim):
    """a studio television camera of the day on its rolling pedestal, pointed at the desk"""
    d = Vector((aim[0] - x, 0, aim[1] - z)).normalized(); yaw = math.atan2(-d.x, -d.z)
    p.at(x, z, yaw)                 # forward = local -z
    p.turn((0, 0, 0), (0, 1, 0), [(0.5, 0.06), (0.5, 0.2), (0.42, 0.3), (0.2, 0.36), (0.12, 0.4), (0.12, 0.95), (0.09, 0.97), (0.075, 1.0), (0.075, 1.2)], 'steel', 20)
    for k in range(3):
        a = k * 2.094; p.turn((0.4 * math.cos(a), 0.06, 0.4 * math.sin(a) - 0.03), (0, 0, 1), [(0, 0), (0.06, 0), (0.06, 0.06), (0, 0.06)], 'rubber', 10)
    ringp = [(0.36 * math.cos(2 * math.pi * i / 20), 0.92, 0.36 * math.sin(2 * math.pi * i / 20)) for i in range(21)]; p.tube(ringp, 0.014, 'chrome', 6)
    for k in range(3): a = k * 2.094 + 0.5; p.bar((0.12 * math.cos(a), 0.9, 0.12 * math.sin(a)), (0.36 * math.cos(a), 0.92, 0.36 * math.sin(a)), 0.01, 'chrome', 5)
    p.box((0, 1.25, 0), (0.24, 0.1, 0.3), 'black', bevel=0.01)
    m0 = p.m; p.m = m0 @ T(0, 1.3, 0) @ RX(-0.06)
    p.box((0, 0.24, 0.05), (0.38, 0.46, 0.95), 'camgrey', bevel=0.03)
    p.box((0, 0.24, -0.43), (0.34, 0.42, 0.02), 'steel', skip='s')
    p.turn((0, 0.24, -0.44), (0, 0, -1), [(0.1, 0), (0.1, 0.12), (0.12, 0.14), (0.12, 0.32), (0.105, 0.32), (0.095, 0.2), (0, 0.2)], ['black', 'black', 'chrome', 'black', 'black', 'glassd'], 18)
    p.box((0, 0.56, 0.3), (0.26, 0.2, 0.3), 'camgrey', bevel=0.02); p.box((0, 0.56, 0.48), (0.22, 0.16, 0.14), 'black', skip='n')        # the viewfinder and its hood
    p.box((0, 0.5, -0.36), (0.07, 0.05, 0.06), 'tally', bevel=0.01)
    for sx in (-1, 1):
        p.box((sx * 0.192, 0.24, 0.05), (0.006, 0.34, 0.7), 'steel', only='e' if sx > 0 else 'w'); p.box((sx * 0.2, 0.3, 0.3), (0.02, 0.05, 0.12), 'chrome', bevel=0.005)
        for i in range(5): p.box((sx * 0.196, 0.12 + i * 0.03, -0.2), (0.004, 0.012, 0.2), 'black', only='e' if sx > 0 else 'w')
    p.tube([(0.16, 0.02, 0.42), (0.26, -0.1, 0.75), (0.3, -0.3, 1.05)], 0.014, 'chrome', 6); p.bar((0.3, -0.3, 1.05), (0.32, -0.38, 1.17), 0.022, 'rubber', 8)
    p.box((0, 0.6, -0.1), (0.18, 0.05, 0.1), 'black', bevel=0.008)
    p.m = m0
    cable = [(0.1, 1.3, 0.5), (0.2, 0.8, 0.7), (0.3, 0.05, 0.75), (0.5, 0.025, 1.3), (0.2, 0.025, 2.0), (0.6, 0.025, 2.9)]; p.tube(cable, 0.02, 'rubber', 6)
    p.m = I4


def tv_light(p, x, z, aim, h=2.5, power=420.0):
    """a studio lamp on a stand, barn doors open, aimed at the President"""
    p.at(x, z)
    for a in range(3):
        an = a * 2.094 + 0.4; p.bar((math.cos(an) * 0.55, 0.01, math.sin(an) * 0.55), (0, 0.8, 0), 0.014, 'steel', 5); p.bar((math.cos(an) * 0.3, 0.38, math.sin(an) * 0.3), (0, 0.45, 0), 0.008, 'steel', 4)
    p.bar((0, 0.4, 0), (0, h - 0.6, 0), 0.02, 'steel', 8); p.bar((0, h - 0.6, 0), (0, h - 0.1, 0), 0.014, 'chrome', 8)
    p.turn((0, h - 0.62, 0), (0, 1, 0), [(0.03, 0), (0.03, 0.04)], 'black', 8)
    d = Vector((aim[0] - x, aim[1] - h, aim[2] - z)).normalized(); yaw = math.atan2(-d.x, -d.z); pitch = math.asin(d.y)
    p.m = T(x, h, z) @ RY(yaw) @ RX(pitch)
    for sx in (-1, 1): p.box((sx * 0.17, -0.06, 0), (0.012, 0.2, 0.03), 'steel')
    p.box((0, -0.16, 0), (0.35, 0.012, 0.03), 'steel')
    p.turn((0, 0, 0.14), (0, 0, -1), [(0, 0), (0.12, 0), (0.15, 0.04), (0.15, 0.27), (0.14, 0.27), (0, 0.25)], ['black', 'black', 'black', 'black', 'tvlamp'], 16)
    for k in range(4):
        a = k * math.pi / 2; c, s = math.cos(a), math.sin(a)
        p.box(None, (0.24, 0.004, 0.15), 'black', m=T(c * 0.0 - s * 0.15, s * 0.0 + c * 0.15, -0.13) @ RZ(a) @ RX(0.5) @ T(0, 0, -0.075))
    w = light(p, (0, 0, -0.2), power, color=(1.0, 0.93, 0.8), r=0.1, kind='SPOT', to=(0, 0, -5), cone=1.0, size=1.1, tag='tv')
    p.m = I4


# ---------------- build everything ----------------
shell(walls, upper)
for s in WIN_S: window(walls, s); drapes(soft, s)
for i, s in enumerate(DOOR_S): door(walls, s, 1 if i % 2 == 0 else -1)
for s in NICHE_S: niche(walls, s, decor)
fireplace(decor, FIRE_S)
for s, w, h, y, seed in ((-4.55, 1.05, 0.75, 2.3, 3), (-8.05, 0.8, 0.6, 2.15, 5), (8.05, 0.8, 0.6, 2.15, 8), (-11.1, 0.7, 0.9, 2.2, 11), (11.1, 0.7, 0.9, 2.2, 14)):
    hang(decor, s, w); landscape(decor, w, h, y, seed)
floors(floor)
# the flags behind the desk: the Stars and Stripes at his right hand, the President's flag at his left; the five services along the wall
for s, kind in ((-1.28, 'us'), (1.28, 'president')):
    q = wallpt(s, 0, 0.5); flag(soft, q.x, q.z, wallyaw(s), kind)
for i, kind in enumerate(('army', 'marines', 'navy', 'airforce', 'coastguard')):
    s = 4.0 + i * 0.42; q = wallpt(s, 0, 0.38); flag(soft, q.x, q.z, wallyaw(s) + 0.5, kind, top=2.5, base=False)
soft.m = I4; soft.wall = None
desk_(desk); chair(desk); credenza(desk)
sidechair(desk, -2.3, -3.05, math.pi / 2 - 0.45); sidechair(desk, 2.3, -3.05, -math.pi / 2 + 0.45)
for S in SOFA: sofa(furn, S['x'], S['z'], S['yaw'])
sofa(furn, -0.95, 4.3, math.pi + 0.3, 0.95); sofa(furn, 0.95, 4.3, math.pi - 0.3, 0.95)
coffee_table(furn)
end_table(furn, -1.75, 0.98); end_table(furn, 1.75, 0.98)
CAM = (2.3, 0.3); tv_camera(furn, *CAM, (SEAT['x'], SEAT['z']))
tv_light(furn, -2.75, -2.35, (0.0, 1.15, -4.1)); tv_light(furn, 2.85, -1.7, (0.0, 1.15, -4.1), power=300.0)
handset_(handset)
print('GLOWS', GLOWS)

objs = {s.name: s.obj() for s in (walls, decor, upper, floor, soft, desk, furn, handset)}
sc = K.scene
# what is outside (not exported): a dark lawn far below, the night's faint blue through the glass
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.1, 0.16, 0.36, 1); bg.inputs['Strength'].default_value = 0.02
for i, L in enumerate(LIGHTS):
    ld = bpy.data.lights.new(f'L{i}', L['kind']); ld.energy = L['power']; ld.color = L['color']; ld.shadow_soft_size = L['r']
    lo = bpy.data.objects.new(f'L{i}', ld); sc.collection.objects.link(lo); lo.location = GM @ Vector(L['at'])
    if L['kind'] == 'SPOT':
        ld.spot_size = L['cone']; ld.spot_blend = 0.5
        lo.rotation_euler = (GM @ Vector(L['to']) - lo.location).to_track_quat('-Z', 'Y').to_euler()
for i, (x, z) in enumerate(((0, -2.9), (0, 2.9), (-2.3, 0), (2.3, 0), (0, 0))):      # the ceiling's glow thrown back down, as soft lamps (lit directly: far less grain than waiting for it to bounce)
    ld = bpy.data.lights.new(f'B{i}', 'AREA'); ld.shape = 'DISK'; ld.size = 3.0; ld.energy = float(os.environ.get('BOUNCE', 21)); ld.color = (1.0, 0.86, 0.66)
    lo = bpy.data.objects.new(f'B{i}', ld); sc.collection.objects.link(lo); lo.location = GM @ Vector((x, H - 0.25, z))
    try: lo.visible_camera = False
    except Exception: pass
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 1; sc.cycles.sample_clamp_indirect = 2.5; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
try: sc.cycles.use_denoising = True
except Exception: pass
tris = {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objs.items()}
print('TRIS', tris, 'total', sum(tris.values()), flush=True)


def tone(lin, gain=1.0):
    """HDR light -> picture: a soft shoulder so lamps and lit cloth keep their colour, then sRGB"""
    x = lin * gain
    x = np.where(x < 0.5, x, 0.5 + (1 - np.exp(-(x - 0.5) * 1.6)) * 0.5)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 0, 1), 1 / 2.4) - 0.055)


if PREVIEW:
    out = sys.argv[-1] if not sys.argv[-1].endswith(('preview', '.py')) else os.path.join(HERE, 'out')
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.lens_unit = 'FOV'; cam.data.angle = math.radians(float(os.environ.get('FOV', 85))); cam.data.clip_start = 0.05; cam.data.clip_end = 3000
    sc.render.resolution_x, sc.render.resolution_y = int(os.environ.get('W', 760)), int(os.environ.get('H', 480)); sc.cycles.samples = int(os.environ.get('SAMPLES', 24))
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = float(os.environ.get('EXPOSURE', 0))
    px, pz = SPOT
    shots = os.environ.get('SHOTS', f'player:{px},1.6,{pz}:0,1.15,-4.3;fire:{px},1.6,{pz}:0.3,1.5,5;ceiling:{px},1.6,{pz}:-0.4,5.6,0.4;desk:-0.9,1.5,-2.2:0,0.8,-3.5;west:{px},1.6,{pz}:-4.4,1.6,0.5;east:{px},1.6,{pz}:4.4,1.6,-0.5;top:0.01,5.2,0.2:0,0,0').split(';')
    for s in shots:
        name, a, b = s.split(':'); a = Vector([float(v) for v in a.split(',')]); b = Vector([float(v) for v in b.split(',')])
        cam.location = GM @ a; cam.rotation_euler = ((GM @ b) - (GM @ a)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, f'oval_{name}.png'); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath, flush=True)
    sys.exit(0)

# ---------------- bake the light into one picture per piece, export ----------------
# Three bakes a piece: its colours (exact), its own glow (exact), and the light falling on it (noisy: smoothed a
# little inside each UV island, never across islands), put together as colour x light + glow.
from PIL import Image
jdir = os.path.join(HERE, 'out'); os.makedirs(jdir, exist_ok=True)
ONLY = [s for s in os.environ.get('ONLY', '').split(',') if s]
GAIN = float(os.environ.get('GAIN', 1.0))


def blur(a, sigma):
    r = max(1, int(sigma * 2.5)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    for ax in (0, 1):
        pad = [(r, r) if i == ax else (0, 0) for i in range(a.ndim)]; b = np.pad(a, pad, mode='edge'); out = np.zeros_like(a)
        for i, w in enumerate(k): out += w * (b[i:i + a.shape[0]] if ax == 0 else b[:, i:i + a.shape[1]])
        a = out
    return a


def spread(img, mask, n=8):
    """grow the picture out past the islands' edges so texture filtering never picks up the background"""
    img = img.copy(); mask = mask.copy()
    for _ in range(n):
        acc = np.zeros_like(img); cnt = np.zeros(mask.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            acc += np.roll(img * mask[..., None], (dy, dx), (0, 1)); cnt += np.roll(mask, (dy, dx), (0, 1))
        new = (mask < 0.5) & (cnt > 0)
        img[new] = acc[new] / cnt[new][:, None]; mask = np.where(new, 1.0, mask).astype(np.float32)
    return img


def grow(a):
    """twice the size, smoothly (the light is baked at half the picture's size, with the samples that saves)"""
    h, w = a.shape[:2]; b = np.pad(a, [(1, 1), (1, 1)] + [(0, 0)] * (a.ndim - 2), mode='edge'); out = np.empty((h * 2, w * 2) + a.shape[2:], a.dtype)
    for dy in (0, 1):
        for dx in (0, 1):
            ny, nx = (-1 if dy == 0 else 1), (-1 if dx == 0 else 1)
            c = b[1:-1, 1:-1]; y = b[1 + ny:h + 1 + ny, 1:-1]; x = b[1:-1, 1 + nx:w + 1 + nx]; d = b[1 + ny:h + 1 + ny, 1 + nx:w + 1 + nx]
            out[dy::2, dx::2] = c * 0.5625 + (x + y) * 0.1875 + d * 0.0625
    return out


# where the eye goes gets more of the picture (and what is never seen, less): piece -> fn(middle of a face in game x, y, z; its material) -> scale
BOOST = {
    'floor': lambda c, m: 2.3 if math.hypot(c.x, c.z) < 1.15 else 0.6 if m == 'floorwood' else 1.0,
    'upper': lambda c, m: 0.25 if m == 'cove' else 2.0 if (c.y > H - 0.2 and math.hypot(c.x, c.z) < 1.6) else 0.6 if m == 'ceil' else 1.0,
    'walls': lambda c, m: 0.8 if (m == 'plaster' and c.y > 3.0) else 1.0,
    'decor': lambda c, m: 0.4 if m == 'soot' else 1.6 if m in ('skin', 'hair', 'coat', 'pbg', 'sky', 'hill', 'grass', 'water') else 1.0,
    'desk': lambda c, m: 1.6 if (c.y > DESK['h'] - 0.03 and abs(c.x) < 1.1 and -4.0 < c.z < -2.6) else 1.0,
    'soft': lambda c, m: 0.6 if m == 'sheer' else 1.3 if m.startswith('f') else 1.0,
}


def bake(kind, SZ, **kw):
    img = bpy.data.images.new('bake_' + kind, SZ, SZ, alpha=False, float_buffer=True)
    img.pixels.foreach_set(np.full(SZ * SZ * 4, -1.0, np.float32))
    for m in MAT.values():
        nt = m.node_tree; t = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; t.image = img; nt.nodes.active = t
    bpy.ops.object.bake(use_clear=False, margin=0, **kw)
    px = np.empty(SZ * SZ * 4, np.float32); img.pixels.foreach_get(px); bpy.data.images.remove(img)
    return px.reshape(SZ, SZ, 4)[..., :3]


final = {}
for name, ob in objs.items():
    for o in sc.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    if name in BOOST:
        bm = bmesh.from_edit_mesh(ob.data); uv = bm.loops.layers.uv.verify(); names = [sl.material.name for sl in ob.material_slots]; GI = GM.inverted()
        for f in bm.faces:
            k = BOOST[name](GI @ f.calc_center_median(), names[f.material_index])
            if k != 1.0:
                for l in f.loops: l[uv].uv = l[uv].uv * k
        bmesh.update_edit_mesh(ob.data)
    bpy.ops.uv.pack_islands(rotate=True, margin=0.0018, shape_method=os.environ.get('PACK', 'CONCAVE'))
    bpy.ops.object.mode_set(mode='OBJECT')
    SZ = 256 if name == 'handset' else SIZE
    jpg = os.path.join(jdir, f'oval_{name}.jpg')
    if ONLY and name not in ONLY and not os.path.exists(jpg): Image.new('RGB', (SZ, SZ), (128, 128, 128)).save(jpg)
    if not ONLY or name in ONLY:
        col = bake('col', SZ, type='DIFFUSE', pass_filter={'COLOR'})
        mask = (col[..., 0] >= 0).astype(np.float32)
        emit = np.maximum(bake('emit', SZ, type='EMIT'), 0)
        LZ = SZ // 2 if SZ >= 1024 else SZ
        sc.cycles.samples = int(SAMPLES * {'walls': 1.7, 'upper': 1.35}.get(name, 1.0))
        lit = bake('lit', LZ, type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}); lmask = (lit[..., 0] >= 0).astype(np.float32); lit = np.maximum(lit, 0) * lmask[..., None]
        sg = float(os.environ.get('SMOOTH', {'walls': 2.4, 'upper': 2.2}.get(name, 1.0)))       # (bare plaster shows grain most: smoothed more, and given more samples)
        if sg > 0.3: lit = blur(lit, sg) / np.maximum(blur(lmask, sg), 1e-4)[..., None]
        lit = spread(lit * lmask[..., None], lmask, 6)
        if LZ != SZ: lit = grow(lit)
        lin = np.maximum(col, 0) * lit + emit
        s = spread(tone(lin, GAIN) * mask[..., None], mask)
        Image.fromarray((np.flipud(s) * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(jpg, quality=90)
        print('baked', name, flush=True)
    mat = bpy.data.materials.new('oval_' + name); mat.use_nodes = True
    t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(jpg)
    mat.node_tree.links.new(t.outputs['Color'], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    final[name] = mat
for name, ob in objs.items():
    ob.data.materials.clear(); ob.data.materials.append(final[name])
    for p in ob.data.polygons: p.material_index = 0
for o in sc.objects: o.select_set(o in objs.values())
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=90, export_extras=False)
print('exported', OUT, tris, 'GLOWS', GLOWS)
