# Sets modelled AND LIT in Blender, in the game's own coordinates (x east, y up, z south): the kit that
# tools/blender/msob.py began (its Set piece: boxes by face, quads, bars, turned shapes, prisms, lettering, boolean
# cuts), with the materials, the lamps and the bake as functions, so a new set is only its own geometry.
#   import litkit as LK;  from litkit import Set, paint, glow, T, RX, RY, RZ
#   LK.start()                                   (an empty Blender scene)
#   p = Set('room'); p.box(...); ...
#   LK.finish([p, ...], out_glb, lights=[dict(kind='POINT', at=(x, y, z), power=W, color=(r, g, b), r=0.2), ...],
#             sizes={'room': 2048}, world=((r, g, b), strength), shots='name:x,y,z:x,y,z;...', prefix='astp')
# finish() renders previews when 'preview' is on the command line (no bake), otherwise bakes all the light into one
# picture per piece (the game shows them unlit: one draw call each) and writes the GLB.
# Pieces listed in `plain` are baked under an even studio light instead, far from the rest: things the game moves
# and lights itself (a hatch door, a prop).
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import setkit as K
from setkit import Piece, M, MAT, srgb
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
PREVIEW = 'preview' in sys.argv
GM = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))     # game (x, y, z) -> Blender (x, -z, y)
def T(x, y, z): return Matrix.Translation((x, y, z))
def RX(a): return Matrix.Rotation(a, 4, 'X')
def RY(a): return Matrix.Rotation(a, 4, 'Y')
def RZ(a): return Matrix.Rotation(a, 4, 'Z')
I4 = Matrix()


def start():
    K.reset()


# ---------------- materials ----------------
def paint(name, c, var=0.1, grime=0.0, scale=2.5, speck=0.05, rough=0.8):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(scale, 5).outputs['Fac'], var, 'OVERLAY')
    if speck: col = m.mix(col, m.noise(70, 3, 0.7).outputs['Fac'], speck, 'OVERLAY')
    if grime: col = m.mix(col, m.rgb(srgb(0x4a4840)), m.ramp(m.noise(0.9, 6, 0.8).outputs['Fac'], [(0.55, 0), (0.95, grime)]))
    m.out(col, rough)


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


def quilt(name, c, cell=0.16, seam=0x000000, depth=0.35, var=0.1):
    """padded cloth lining sewn in squares: darker along the seams, a soft mottle on each pillow"""
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(3.0, 5).outputs['Fac'], var, 'OVERLAY')
    col = m.mix(col, m.noise(80, 2, 0.6).outputs['Fac'], 0.08, 'OVERLAY')
    for axis in ('X', 'Y', 'Z'):
        w = m.wave(2 * math.pi / (20 * cell), axis, 0.0, 0)
        col = m.mix(col, m.rgb(srgb(seam)), m.ramp(w.outputs['Fac'], [(0.0, depth), (0.012, depth * 0.5), (0.03, 0.0)]))
    m.out(col, 0.9)


def planks(name, c, c2, row=0.14, length=1.6, gap=0x000000):
    """boards or paving laid in rows (x along, y across in the object's own plan)"""
    m = M(name)
    b = m.brick(srgb(c), srgb(c2), srgb(gap), row, length, 0.006, vec=m.obj())
    col = m.mix(b.outputs['Color'], m.noise(6, 5).outputs['Fac'], 0.25, 'OVERLAY')
    m.out(col, 0.85)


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


def cut(target, cutters):
    """boolean-cut Set `target` by the Sets in `cutters`; returns the Blender object (absorb it)"""
    ob = target.obj()
    for c in cutters:
        co = c.obj(); co.hide_render = True
        md = ob.modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = co; md.solver = 'EXACT'
        try: md.material_mode = 'TRANSFER'
        except Exception: pass
    return ob


def tone(lin, gain=1.0):
    """HDR light -> picture: a soft shoulder so lamps and lit windows keep their colour, then sRGB"""
    x = lin * gain
    x = np.where(x < 0.5, x, 0.5 + (1 - np.exp(-(x - 0.5) * 1.6)) * 0.5)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.clip(x, 0, 1), 1 / 2.4) - 0.055)


PLAIN_AT = 400.0     # pieces baked under an even light stand this far along z (game), out of everything's way


def finish(pieces, out_glb, lights=(), sizes=None, world=((0.1, 0.1, 0.12), 0.02), shots='', prefix='set', plain=(), under=None, gain=1.0, fov=80, smooth=35,
           extra=()):
    """pieces: [Set]. plain: names of pieces lit evenly by themselves. under: (colour hex, y) a floor under everything
    that is not exported (catches and bounces light). extra: Blender objects exported as they are (own materials)."""
    sizes = sizes or {}
    SIZE = int(os.environ.get('SIZE', 0)); SAMPLES = int(os.environ.get('SAMPLES', 24))
    lights = list(lights)
    objs = {}
    for s in pieces:
        ob = s.obj(smooth); objs[s.name] = ob
        if s.name in plain: ob.location = GM @ Vector((0, 0, PLAIN_AT))
    if plain:
        for dx, dy, dz in ((2, 2.5, 2), (-2, 2.5, -1.5), (0.5, 0.5, -2.5), (0, -2, 1)): lights.append(dict(kind='POINT', at=(dx, dy + 1, PLAIN_AT + dz), power=180, color=(1, 1, 1), r=0.6))
    sc = K.scene
    if under:
        bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, under[1])); lawn = bpy.context.object; lawn.scale = (900, 900, 1)
        paint('_under', under[0]); lawn.data.materials.append(MAT['_under'])
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    bg = sc.world.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*world[0], 1); bg.inputs['Strength'].default_value = world[1]
    for i, L in enumerate(lights):
        ld = bpy.data.lights.new(f'L{i}', L['kind']); ld.energy = L['power']; ld.color = L.get('color', (1, 1, 1)); ld.shadow_soft_size = L.get('r', 0.2)
        lo = bpy.data.objects.new(f'L{i}', ld); sc.collection.objects.link(lo); lo.location = GM @ Vector(L['at'])
        if L['kind'] in ('SPOT', 'SUN', 'AREA'):
            if L['kind'] == 'SPOT': ld.spot_size = L.get('cone', 1.6); ld.spot_blend = 0.6
            if L['kind'] == 'SUN': ld.angle = L.get('r', 0.02)
            if L['kind'] == 'AREA': ld.size = L.get('size', 0.5)
            lo.rotation_euler = (GM @ Vector(L['to']) - lo.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    try: sc.cycles.use_denoising = True
    except Exception: pass
    tris = {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objs.items()}
    print('TRIS', tris, 'total', sum(tris.values()), flush=True)
    if PREVIEW:
        out = sys.argv[-1] if not sys.argv[-1].endswith(('preview', '.py')) else os.path.join(HERE, 'out')
        os.makedirs(out, exist_ok=True)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
        cam.data.lens_unit = 'FOV'; cam.data.angle = math.radians(float(os.environ.get('FOV', fov))); cam.data.clip_start = 0.03; cam.data.clip_end = 3000
        sc.render.resolution_x, sc.render.resolution_y = 760, 480; sc.cycles.samples = int(os.environ.get('SAMPLES', 20))
        sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = float(os.environ.get('EXPOSURE', 0))
        for s in os.environ.get('SHOTS', shots).split(';'):
            if not s: continue
            name, a, b = s.split(':'); a = Vector([float(v) for v in a.split(',')]); b = Vector([float(v) for v in b.split(',')])
            cam.location = GM @ a; cam.rotation_euler = ((GM @ b) - (GM @ a)).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(out, f'{prefix}_{name}.png'); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath, flush=True)
        return tris
    from PIL import Image
    sc.render.bake.margin = 6
    jdir = os.environ.get('JPEG_DIR') or os.path.join(HERE, 'out'); os.makedirs(jdir, exist_ok=True)
    final = {}
    for name, ob in objs.items():
        for o in sc.objects: o.select_set(False)
        ob.select_set(True); bpy.context.view_layer.objects.active = ob
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.uv.pack_islands(rotate=True, margin=0.002)
        bpy.ops.object.mode_set(mode='OBJECT')
        SZ = SIZE or sizes.get(name, 1024)
        img = bpy.data.images.new(name + '_bake', SZ, SZ, alpha=False, float_buffer=True)
        for m in MAT.values():
            nt = m.node_tree; t = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'BAKE'; t.image = img; nt.nodes.active = t
        bpy.ops.object.bake(type='COMBINED', pass_filter={'DIFFUSE', 'EMIT', 'DIRECT', 'INDIRECT'}, use_clear=True)
        px = np.array(img.pixels[:]).reshape(SZ, SZ, 4)[..., :3]
        s = tone(px, float(os.environ.get('GAIN', gain)))
        jpg = os.path.join(jdir, f'{prefix}_{name}.jpg')
        Image.fromarray((np.flipud(s) * 255 + 0.5).clip(0, 255).astype(np.uint8)).save(jpg, quality=90)
        print('baked', name, flush=True)
        mat = bpy.data.materials.new(prefix + '_' + name); mat.use_nodes = True
        t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(jpg)
        mat.node_tree.links.new(t.outputs['Color'], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
        final[name] = mat
    for name, ob in objs.items():
        ob.data.materials.clear(); ob.data.materials.append(final[name])
        for p in ob.data.polygons: p.material_index = 0
        if name in plain: ob.location = (0, 0, 0)
    for o in sc.objects: o.select_set(o in objs.values() or o in extra)
    os.makedirs(os.path.dirname(out_glb), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=True, export_yup=True, export_image_format='JPEG', export_jpeg_quality=90, export_extras=False)
    print('exported', out_glb, tris, flush=True)
    return tris
