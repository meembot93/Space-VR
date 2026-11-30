# Instrument panels with REAL DEPTH, built in Blender (js/era3/cabin.js panelMesh uses one in place of its flat
# face: opts.relief). A panel's picture (textures/panels/*.webp) stays its colour, but the things in the picture
# become geometry: bezels stand proud with the dial sunk inside and a glass over it, knobs and switches stick out,
# annunciator blocks are raised frames with the lamps set back, sub-panels are raised plates, screws are domes.
# Every part takes its colour from the picture where it stands (uv = its own place in the picture), shaded by
# vertex colour (walls darker towards the plate, dial rims in the bezel's shadow), so the whole panel is still
# one texture and one draw call (+ one for the glasses).
#
# What stands where is listed per panel in tools/blender/panels/<name>.json, in PIXELS of the panel's picture
# (x right, y down), heights in millimetres:
#   { "w": metres, "h": metres, "W": px, "H": px, "curve": metres or 0, "chrome": [x, y], "outline": [[x, y]...]?,
#     "parts": [ ["bezel", x, y, r_out, r_in, mm], ["knob", x, y, r, mm, {src: [x, y, r], cap: [r, mm]}],
#                ["toggle", x, y, r, mm_long, deg_dir, {src}], ["screw", x, y, r], ["slab", [[x, y]...], mm],
#                ["rrect", x0, y0, x1, y1, corner_r, mm], ["grid", x0, y0, x1, y1, mm, [[hx0, hy0, hx1, hy1]...]],
#                ["disc", x, y, r, mm] ] }    an optional trailing {"z": mm} lifts a part (it stands on a slab)
#   python3 -I tools/blender/panels.py     (writes models/sets/panels.glb: meshes panel_<name>, glass_<name>)
import bpy, bmesh, json, math, os, glob
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'models', 'sets', 'panels.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)


class Build:
    def __init__(self, cfg):
        self.c = cfg; self.faces = []   # (pts [(x, y, zmm)], uvs [(px, py)], cols [f], hint (x, y, z), smooth)

    def face(self, pts, uvs, cols, hint, smooth=False):
        a, b, c = (Vector(p) for p in pts[:3]); n = (b - a).cross(c - a)
        h = Vector((hint[0], hint[1], hint[2] * 3.0))   # (z is in mm, x/y in px: about 3 px per mm)
        # (picture y runs down, so a turn that looks anticlockwise here is clockwise on the panel)
        if n.dot(h) > 0: pts, uvs, cols = pts[::-1], uvs[::-1], cols[::-1]
        self.faces.append((pts, uvs, cols, smooth))

    @staticmethod
    def ring(x, y, r, n, a0=0.0, ry=1.0):
        return [(x + r * math.cos(a0 + 2 * math.pi * i / n), y + r * ry * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]

    def wall(self, lo, hi, zlo, zhi, uv, clo, chi, outward=True, smooth=True, centre=None):
        """A closed wall between two loops of (x, y) (same count). uv: loop of picture points both edges take."""
        n = len(lo); cx = sum(p[0] for p in lo) / n if centre is None else centre[0]; cy = sum(p[1] for p in lo) / n if centre is None else centre[1]
        for i in range(n):
            j = (i + 1) % n; mx, my = (lo[i][0] + lo[j][0]) / 2 - cx, (lo[i][1] + lo[j][1]) / 2 - cy
            s = 1 if outward else -1
            self.face([(*lo[i], zlo), (*lo[j], zlo), (*hi[j], zhi), (*hi[i], zhi)], [uv[i], uv[j], uv[j], uv[i]], [clo, clo, chi, chi], (mx * s, my * s, 0.0001), smooth)

    def cap(self, loop, z, uv, col, up=True):
        self.face([(*p, z) for p in loop], uv, [col] * len(loop) if not isinstance(col, list) else col, (0, 0, 1 if up else -1))

    def fan(self, x, y, r, z, n, c_mid, c_rim, inner=0.72):
        """A disc shaded from the middle out (a dial under its bezel's shadow): its colour is the picture's."""
        a, b = self.ring(x, y, r * inner, n), self.ring(x, y, r, n)
        self.cap(a, z, a, c_mid)
        for i in range(n):
            j = (i + 1) % n
            self.face([(*a[i], z), (*a[j], z), (*b[j], z), (*b[i], z)], [a[i], a[j], b[j], b[i]], [c_mid, c_mid, c_rim, c_rim], (0, 0, 1))

    # ---- parts ----
    def cyl(self, x, y, r, z0, z1, src=None, n=20, taper=0.92, top_col=1.0, lo=0.45, hi=0.9):
        sx, sy, sr = src or (x, y, r)
        base, top = self.ring(x, y, r, n), self.ring(x, y, r * taper, n)
        self.wall(base, top, z0, z1, self.ring(sx, sy, sr * 0.9, n), lo, hi)
        self.cap(top, z1, self.ring(sx, sy, sr * taper, n), top_col)

    def bezel(self, x, y, ro, ri, mm, z0=0.0, n=40, ry=1.0, glass=True):
        R = lambda r: self.ring(x, y, r, n, ry=ry)
        o, t, i2, f = R(ro), R(ro - (ro - ri) * 0.22), R(ri), R(ri * 0.985)
        self.wall(o, t, z0, z0 + mm, o, 0.5, 0.95)
        for k in range(n):   # the bezel's own face
            j = (k + 1) % n
            self.face([(*t[k], z0 + mm), (*t[j], z0 + mm), (*i2[j], z0 + mm * 0.86), (*i2[k], z0 + mm * 0.86)], [t[k], t[j], i2[j], i2[k]], [1, 1, 0.9, 0.9], (0, 0, 1))
        self.wall(f, i2, z0 + 0.5, z0 + mm * 0.86, R(ri * 1.02), 0.22, 0.55, outward=False)
        a, b = R(ri * 0.985 * 0.72), f   # the dial, in its bezel's shadow towards the rim
        self.cap(a, z0 + 0.5, a, 1.0)
        for k in range(n):
            j = (k + 1) % n
            self.face([(*a[k], z0 + 0.5), (*a[j], z0 + 0.5), (*b[j], z0 + 0.5), (*b[k], z0 + 0.5)], [a[k], a[j], b[j], b[k]], [1.0, 1.0, 0.5, 0.5], (0, 0, 1))
        if glass: self.glass.append((x, y, ri, z0 + mm * 0.7, ry))

    def slab(self, loop, mm, z0=0.0, lo=0.5, hi=0.92):
        self.wall(loop, loop, z0, z0 + mm, loop, lo, hi, smooth=False)
        self.cap(loop, z0 + mm, loop, 1.0)

    def rrect(self, x0, y0, x1, y1, cr, mm, z0=0.0):
        loop = []
        for cx, cy, a in ((x1 - cr, y1 - cr, 0), (x0 + cr, y1 - cr, 90), (x0 + cr, y0 + cr, 180), (x1 - cr, y0 + cr, 270)):
            for k in range(7): t = math.radians(a + k * 15); loop.append((cx + cr * math.cos(t), cy + cr * math.sin(t)))
        self.slab(loop, mm, z0)

    def grid(self, x0, y0, x1, y1, mm, holes, z0=0.0, floor=1.0):
        xs = sorted({x0, x1, *[h[0] for h in holes], *[h[2] for h in holes]}); ys = sorted({y0, y1, *[h[1] for h in holes], *[h[3] for h in holes]})
        xs = [v for v in xs if x0 <= v <= x1]; ys = [v for v in ys if y0 <= v <= y1]
        hole = lambda cx, cy: any(h[0] <= cx <= h[2] and h[1] <= cy <= h[3] for h in holes)
        for a, b in zip(xs, xs[1:]):
            for c, d in zip(ys, ys[1:]):
                if hole((a + b) / 2, (c + d) / 2): continue
                q = [(a, c), (b, c), (b, d), (a, d)]; self.cap(q, z0 + mm, q, 1.0)
        box = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        self.wall(box, box, z0, z0 + mm, box, 0.5, 0.92, smooth=False)
        for h in holes:
            hx0, hy0, hx1, hy1 = max(h[0], x0), max(h[1], y0), min(h[2], x1), min(h[3], y1)
            q = [(hx0, hy0), (hx1, hy0), (hx1, hy1), (hx0, hy1)]; e = 3
            rim = [(hx0 - e, hy0 - e), (hx1 + e, hy0 - e), (hx1 + e, hy1 + e), (hx0 - e, hy1 + e)]
            self.wall(q, q, z0 + floor, z0 + mm, rim, 0.25, 0.6, outward=False, smooth=False)
            self.cap(q, z0 + floor, q, [0.82, 0.82, 1.0, 1.0])

    def lever(self, x, y, r, z0, length, deg, tilt=24, n=8):
        """A switch lever: a slim chrome stick with a rounded tip, leaning `tilt` degrees towards `deg`
        (picture degrees: 0 right, 90 down, -90 up)."""
        cx, cy = (v * self.c.get('scale', 1.0) for v in self.c['chrome']); d = math.radians(deg); t = math.radians(tilt)
        ax = (math.sin(t) * math.cos(d), math.sin(t) * math.sin(d), math.cos(t))   # px, px, mm (scaled below)
        ppm = self.c['W'] / (self.c['w'] * 1000)   # px per mm
        prev = None
        for k, (f, rr) in enumerate(((0, 0.75), (0.8, 1.0), (0.95, 0.85), (1.0, 0.4))):
            L = length * f; ox, oy, z = x + ax[0] * L * ppm, y + ax[1] * L * ppm, z0 + ax[2] * L
            loop = self.ring(ox, oy, r * rr, n)
            if prev: self.wall(prev[0], loop, prev[1], z, self.ring(cx, cy, 3, n), prev[2], 0.6 + 0.4 * f)
            prev = (loop, z, 0.6 + 0.4 * f)
        self.cap(prev[0], prev[1], self.ring(cx, cy, 2, n), 1.0)

    def build(self):
        c = self.c; self.glass = []
        W, H = c['W'], c['H']
        plate = [(p[0], p[1]) for p in c['outline']] if c.get('outline') else [(0, 0), (W, 0), (W, H), (0, H)]
        self.cap([tuple(p) for p in plate], 0.0, [tuple(p) for p in plate], 1.0)
        k = c.get('scale', 1.0)   # (a list measured on a scaled-down view of the picture)
        P = lambda pts: [(p[0] * k, p[1] * k) for p in pts]
        for part in c['parts']:
            kind, *a = part; o = a.pop() if isinstance(a[-1], dict) else {}; z = o.get('z', 0.0)
            src = [v * k for v in o['src']] if 'src' in o else None
            if kind == 'bezel': self.bezel(a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], z0=z, ry=o.get('ry', 1.0), glass=o.get('glass', True))
            elif kind == 'disc': self.cyl(a[0] * k, a[1] * k, a[2] * k, z, z + a[3], n=40, taper=0.985)
            elif kind == 'screw': self.cyl(a[0] * k, a[1] * k, a[2] * k, z, z + 1.3, n=10, taper=0.7)
            elif kind == 'knob':
                x, y, r, mm = a[0] * k, a[1] * k, a[2] * k, a[3]; self.cyl(x, y, r, z, z + mm, src=src, n=20, taper=o.get('taper', 0.9), lo=0.35, hi=0.85)
                if 'cap' in o: s = src or (x, y, r); self.cyl(x, y, o['cap'][0] * k, z + mm, z + mm + o['cap'][1], src=(s[0], s[1], s[2] * o['cap'][0] * k / r), n=16)
            elif kind == 'toggle':
                x, y, r, mm, deg = a[0] * k, a[1] * k, a[2] * k, a[3], a[4]
                if o.get('nut', True): self.cyl(x, y, r, z, z + 2.5, src=src, n=6 if o.get('hex', True) else 16, taper=0.9)
                self.lever(x, y, r * o.get('thick', 0.42), z + (2.5 if o.get('nut', True) else 0), mm, deg, o.get('tilt', 24))
            elif kind == 'slab': self.slab(P(a[0]), a[1], z)
            elif kind == 'rrect': self.rrect(a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4] * k, a[5], z0=z)
            elif kind == 'grid': self.grid(a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], [[v * k for v in h] for h in a[5]], z0=z, floor=o.get('floor', 1.0))
            else: raise ValueError(kind)
        return self

    def pos(self, x, y, zmm):
        c = self.c; X = (x / c['W'] - 0.5) * c['w']; Y = (0.5 - y / c['H']) * c['h']; Z = zmm / 1000; R = c.get('curve') or 0
        if R: a = X / R; X, Z = math.sin(a) * (R - Z), R - math.cos(a) * (R - Z)
        return Vector((X, -Z, Y))   # Blender: z up, the panel faces -y (glTF: +z)

    def mesh(self, name, faces):
        bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); cl = bm.loops.layers.color.new('Col')
        for pts, uvs, cols, smooth in faces:
            vs = [bm.verts.new(self.pos(*p)) for p in pts]
            try: f = bm.faces.new(vs)
            except ValueError: continue
            f.smooth = smooth
            for lp, uv, col in zip(f.loops, uvs, cols):
                lp[uvl].uv = (uv[0] / self.c['W'], uv[1] / self.c['H'])   # (the exporter flips v: picture y down stays y down)
                k = min(1.0, col); lp[cl] = (k, k, k, 1.0)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        ca = me.color_attributes.get('Col'); me.color_attributes.active_color = ca; me.color_attributes.render_color_index = list(me.color_attributes).index(ca)
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
        mat = bpy.data.materials.new(name); mat.use_nodes = True; me.materials.append(mat)
        return ob, len(me.polygons)

    def objects(self, name):
        a, n = self.mesh('panel_' + name, self.faces)
        gf = []
        for x, y, r, z, ry in self.glass:
            lp = self.ring(x, y, r, 24, ry=ry); gf.append(([(*p, z) for p in lp], lp, [1.0] * 24, False))
        # (glass faces: wound to face the viewer)
        fixed = []
        for pts, uvs, cols, s in gf:
            p0, p1, p2 = (Vector(p) for p in pts[:3])
            if (p1 - p0).cross(p2 - p0).z > 0: pts, uvs = pts[::-1], uvs[::-1]
            fixed.append((pts, uvs, cols, s))
        m = 0
        if fixed: b, m = self.mesh('glass_' + name, fixed)
        print(f'{name}: {n} tris + {m} glass')


for path in sorted(glob.glob(os.path.join(HERE, 'panels', '*.json'))):
    cfg = json.load(open(path)); Build(cfg).build().objects(os.path.splitext(os.path.basename(path))[0])

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                          export_materials='EXPORT', export_normals=True, export_texcoords=True)
print('wrote', OUT, os.path.getsize(OUT))
