# The Moon's dust, seen from a metre and a half up and at your feet (js/era3/moonsurf.js uses all of this):
#   textures/ground/moon_fine.png      fine regolith, 2 m across: grains, clods, pebbles half buried, tiny pits
#   textures/ground/moon_craters.png   a field of small craters with raised rims (laid on at several sizes)
#       both: R, G = the ground's slope along x and y (0.5 = flat), B = how bright the dust is there
#   textures/ground/bootprint.png      one Apollo overshoe print, 16.5 x 33 cm: R, G = slope, B = height
#                                      (1 = the untouched dust, 0 = the bottom of the grooves), A = where the print is
#   models/sets/moonrocks.glb          rocks: rock_hi0..5 (boulders you can walk up to), rock_mid0..5, rock_lo0..5
#                                      (pebbles), broken and angular, dust on their tops baked into vertex colours;
#                                      and `bootprint`: the same print as real geometry (pressed 1.6 cm into the dust)
#   python3 tools/blender/moondust.py [preview <dir>]
import math, os, sys
import numpy as np
import bpy, bmesh
from mathutils import Vector, noise
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, '..', '..', 'textures', 'ground')
OUT = os.path.join(HERE, '..', '..', 'models', 'sets', 'moonrocks.glb')
rs = np.random.RandomState(1969)


def fbm(S, octaves, base=4, seed=0, gain=0.5):
    """tileable value noise, S x S, about -1..1"""
    r = np.random.RandomState(seed); out = np.zeros((S, S), np.float32); amp = 1.0; f = base
    ys, xs = np.mgrid[0:S, 0:S].astype(np.float32) / S
    for _ in range(octaves):
        g = r.rand(f, f).astype(np.float32) * 2 - 1
        x = xs * f; y = ys * f; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); fx = x - x0; fy = y - y0
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        a = g[y0 % f, x0 % f]; b = g[y0 % f, (x0 + 1) % f]; c = g[(y0 + 1) % f, x0 % f]; d = g[(y0 + 1) % f, (x0 + 1) % f]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy)
        amp *= gain; f *= 2
        if f > S: break
    return out


def stamp(h, al, cx, cy, rad, fn):
    """add fn(d) (d = distance / rad, d < 2) round (cx, cy), wrapping at the edges"""
    S = h.shape[0]; e = int(math.ceil(rad * 2)) + 1
    ys, xs = np.mgrid[-e:e + 1, -e:e + 1]
    d = np.hypot(xs + (round(cx) - cx), ys + (round(cy) - cy)) / rad
    dh, da = fn(d)
    iy = (ys + int(round(cy))) % S; ix = (xs + int(round(cx))) % S
    np.add.at(h, (iy, ix), dh.astype(np.float32))
    if al is not None and da is not None: np.add.at(al, (iy, ix), da.astype(np.float32))


def crater(D, fresh):
    """a bowl with a soft floor and a raised rim that falls away outside (heights in texels)"""
    def fn(d):
        bowl = np.where(d < 1, -D * np.clip(1 - d * d, 0, 1) ** 1.25 + D * 0.22 * d ** 6, 0)
        rim = np.where(d >= 1, D * 0.22 * np.clip(1 - (d - 1) / 0.75, 0, 1) ** 2.2, 0)
        a = np.where(d < 1, fresh * 0.08 * d ** 3 - 0.035 * (1 - d), fresh * 0.1 * np.clip(1 - (d - 1) / 0.9, 0, 1) ** 2)
        return np.where(d < 2, bowl + rim, 0), np.where(d < 2, a, 0)
    return fn


def lump(H, sharp=1.0):
    """a pebble or a clod sitting in the dust"""
    def fn(d):
        return np.where(d < 1, H * np.clip(1 - d * d, 0, 1) ** (0.5 * sharp), 0), np.where(d < 1, 0.05 * (1 - d), 0)
    return fn


def save_slopes(name, h, al, k, extra=None):
    """h: heights in texels. slopes scaled by k into 0..1; the brightness in B"""
    sx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; sy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    img = np.zeros(h.shape + (3,), np.float32)
    img[..., 0] = 0.5 + sx * k; img[..., 1] = 0.5 + sy * k; img[..., 2] = al
    im = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB')
    im.save(os.path.join(TEX, name), optimize=True)
    print(name, 'slope range', float(np.abs(sx).max()), float(np.abs(sy).max()), 'clipped', float((np.abs(sx) * k > 0.5).mean()))


# ---------- fine regolith: 2 m across, 1024 px (2 mm a texel) ----------
def fine_tile():
    S = 1024; h = np.zeros((S, S), np.float32); al = np.full((S, S), 0.5, np.float32)
    h += fbm(S, 6, 4, 1) * 5.0 + fbm(S, 5, 32, 2) * 1.6 + fbm(S, 3, 128, 3, 0.7) * 0.55      # soft hummocks, clods, grain
    al += fbm(S, 5, 8, 4) * 0.05 + fbm(S, 3, 128, 5, 0.8) * 0.035
    for _ in range(90):       # tiny impact pits (2 to 14 cm)
        rad = 5 + rs.rand() ** 2.2 * 30; stamp(h, al, rs.rand() * S, rs.rand() * S, rad, crater(rad * (0.2 + rs.rand() * 0.12), 0.3))
    for _ in range(700):      # pebbles and clods, most of them very small
        rad = 1.5 + rs.rand() ** 3.5 * 16; stamp(h, al, rs.rand() * S, rs.rand() * S, rad, lump(rad * (0.5 + rs.rand() * 0.5), 0.8 + rs.rand()))
    for _ in range(2600):     # grit
        rad = 0.8 + rs.rand() * 1.4; stamp(h, al, rs.rand() * S, rs.rand() * S, rad, lump(rad * 0.7))
    save_slopes('moon_fine.png', h, al, 0.5 / 1.6)


# ---------- small craters: laid on at 26 m, 110 m and 470 m across ----------
def crater_tile():
    S = 1024; h = np.zeros((S, S), np.float32); al = np.full((S, S), 0.5, np.float32)
    h += fbm(S, 5, 4, 11) * 9.0
    al += fbm(S, 4, 4, 12) * 0.05
    for _ in range(16):
        rad = 40 + rs.rand() ** 1.6 * 60; stamp(h, al, rs.rand() * S, rs.rand() * S, rad, crater(rad * (0.16 + rs.rand() * 0.1), 1 if rs.rand() < 0.3 else 0.2))
    for _ in range(170):
        rad = 9 + rs.rand() ** 2.2 * 32; stamp(h, al, rs.rand() * S, rs.rand() * S, rad, crater(rad * (0.18 + rs.rand() * 0.14), 1 if rs.rand() < 0.25 else 0.2))
    for _ in range(1500):
        rad = 2.5 + rs.rand() ** 2 * 6; stamp(h, al, rs.rand() * S, rs.rand() * S, rad, crater(rad * (0.22 + rs.rand() * 0.14), 0.3))
    save_slopes('moon_craters.png', h, al, 0.5 / 1.2)


# ---------- the bootprint ----------
BW, BL, BPX = 0.165, 0.33, 0.33 / 512       # the quad it lies on, and a texel's size (m)
def boot_height():
    """height in metres (0 = the dust, negative = pressed in), and the mask"""
    W, L = 256, 512
    ys, xs = np.mgrid[0:L, 0:W].astype(np.float32)
    u = (xs + 0.5) / W - 0.5; v = (ys + 0.5) / L - 0.5        # -0.5..0.5 across and along (v > 0: the toe)
    x = u * BW; y = v * BL
    # the sole's outline: a long rounded shape, a little wider at the ball than at the heel, waisted at the arch
    half = 0.058 + 0.008 * np.clip(y / 0.12, -1, 1) - 0.007 * np.exp(-((y + 0.03) / 0.05) ** 2)
    ex = np.abs(x) / half; ey = np.abs(y) / 0.142
    sd = (np.power(ex ** 3.2 + ey ** 3.2, 1 / 3.2) - 1) * 0.06          # about the distance from the outline (m), inside < 0
    inside = np.clip(-sd / 0.004, 0, 1); inside = inside * inside * (3 - 2 * inside)
    h = -0.009 * inside                                                # the flat of the sole pressed in
    # the tread: bars across the sole (the overshoe's ribs), sharp-edged; a plain band at the arch
    per = 0.0285; ph = (y + 0.004) / per; tri = np.abs((ph - np.floor(ph)) - 0.5) * 2      # 0 at a bar's middle .. 1 between bars
    bar = np.clip((0.56 - tri) / 0.1, 0, 1)
    inner = np.clip((-sd - 0.007) / 0.003, 0, 1)
    h -= 0.0075 * bar * inner
    # the lip of dust squeezed up round the edge, and crumbs fallen from it
    h += 0.0035 * np.exp(-((sd - 0.004) / 0.005) ** 2) * (1 + 0.5 * fbm(512, 3, 32, 21)[:L, :W])
    h += 0.0006 * fbm(512, 3, 64, 22, 0.8)[:L, :W] * (1 - 0.6 * inside)
    mask = np.clip(1 - (sd - 0.006) / 0.012, 0, 1); mask = mask * mask * (3 - 2 * mask)
    edge = np.minimum(np.minimum(xs, W - 1 - xs), np.minimum(ys, L - 1 - ys)); mask *= np.clip(edge / 6, 0, 1)
    return h * mask, mask


def boot_tile():
    h, mask = boot_height()
    ht = h / BPX                                                        # in texels
    sx = (np.roll(ht, -1, 1) - np.roll(ht, 1, 1)) / 2; sy = (np.roll(ht, -1, 0) - np.roll(ht, 1, 0)) / 2
    img = np.zeros(h.shape + (4,), np.float32)
    img[..., 0] = 0.5 + sx * 0.25; img[..., 1] = 0.5 + sy * 0.25
    img[..., 2] = np.clip(1 + h / 0.0165, 0, 1) * 0.82                  # (0.82 = the dust's own level, so the lip can stand above it)
    img[..., 2] = np.clip(0.82 + h / 0.0165 * 0.82, 0, 1)
    img[..., 3] = mask
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(TEX, 'bootprint.png'), optimize=True)
    print('bootprint.png', 'slope max', float(np.abs(sx).max()), float(np.abs(sy).max()), 'depth', float(h.min()))
    return h


# ---------- Blender: rocks and the print as geometry ----------
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def color_mesh(me, fn):
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices: ca.data[v.index].color = (*fn(v), 1.0)


def rock(name, seed, detail):
    """detail 2: a boulder (bevelled, cracked faces, ~700 tris); 1: a stone (~170); 0: a pebble (~40)"""
    r = np.random.RandomState(seed)
    bm = bmesh.new()
    n = 22 if detail else 14
    sq = np.array([1.0, 0.72 + r.rand() * 0.3, 0.5 + r.rand() * 0.25])
    for _ in range(n):
        p = r.randn(3); p /= np.linalg.norm(p); p *= (0.72 + r.rand() * 0.28)
        bm.verts.new(Vector(p * sq))
    hull = bmesh.ops.convex_hull(bm, input=bm.verts)
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    # a flat broken face or two (a plane sliced off)
    for _ in range(2 if detail else 1):
        nrm = Vector(r.randn(3)).normalized(); nrm.z = abs(nrm.z) * 0.6; nrm.normalize()
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=nrm * (0.5 + r.rand() * 0.2), plane_no=nrm, clear_outer=True)
        edges = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
        if edges: bmesh.ops.contextual_create(bm, geom=edges)
    # it sits in the dust: cut flat a little below its middle
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector((0, 0, -0.22)), plane_no=Vector((0, 0, -1)), clear_outer=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.03)
    if detail >= 1:
        bmesh.ops.bevel(bm, geom=bm.verts[:] + bm.edges[:], offset=0.05 if detail == 2 else 0.07, segments=2 if detail == 2 else 1, profile=0.6, affect='EDGES')
    bmesh.ops.triangulate(bm, faces=bm.faces)
    if detail == 2:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=bm.faces)
    if detail >= 1:
        k = 0.05 if detail == 2 else 0.03
        for v in bm.verts:
            if v.co.z < -0.2: continue
            p = v.co * 2.3 + Vector((seed * 7.1, 0, 0))
            d = noise.noise(p) * k + noise.noise(p * 3.1) * k * 0.4
            v.co += v.normal * d
    for v in bm.verts: v.co.z += 0.22            # origin on the ground (0.22 buried)
    bm.normal_update()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = detail == 2
    # colour: grey-brown stone, darker in the hollows and underneath, pale dust lying on the upward faces
    base = np.array([0.50, 0.48, 0.45]) * (0.85 + r.rand() * 0.3)
    def col(v):
        up = max(0.0, v.normal.z); nz = noise.noise(v.co * 4.0 + Vector((seed, 3, 1)))
        c = base * (0.82 + 0.3 * nz) * (0.7 + 0.3 * min(1.0, v.co.z / 0.35 + 0.3))
        dust = np.array([0.62, 0.6, 0.57]); t = max(0.0, min(1.0, (up - 0.55) / 0.3)) * 0.75
        c = c * (1 - t) + dust * t
        return tuple(float(x) for x in c)
    color_mesh(me, col)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if detail == 2: me.set_sharp_from_angle(angle=math.radians(36))
    return ob


def bootprint_mesh(h):
    """the print as a real dent: a grid over the quad, moved down by the height picture"""
    NX, NY = 44, 88
    L, W = h.shape
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap'); grid = []
    for j in range(NY + 1):
        row = []
        for i in range(NX + 1):
            u = i / NX; v = j / NY
            px = min(W - 1, int(u * W)); py = min(L - 1, int(v * L))
            # (a small box filter, so the bars keep their edges but do not alias)
            z = float(h[max(0, py - 1):py + 2, max(0, px - 1):px + 2].mean())
            row.append((bm.verts.new(((u - 0.5) * BW, (v - 0.5) * BL, z)), (u, v)))
        grid.append(row)
    for j in range(NY):
        for i in range(NX):
            q = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
            f = bm.faces.new([a[0] for a in q])
            for lp, a in zip(f.loops, q): lp[uvl].uv = a[1]
    me = bpy.data.meshes.new('bootprint'); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new('bootprint', me); bpy.context.scene.collection.objects.link(ob)
    return ob


def main():
    os.makedirs(TEX, exist_ok=True)
    fine_tile(); crater_tile(); h = boot_tile()
    reset()
    objs = []
    for i in range(6):
        objs += [rock(f'rock_hi{i}', 100 + i, 2), rock(f'rock_mid{i}', 200 + i, 1), rock(f'rock_lo{i}', 300 + i, 0)]
    objs.append(bootprint_mesh(h))
    mat = bpy.data.materials.new('rock'); mat.use_nodes = True
    for o in objs: o.data.materials.append(mat)
    for o in bpy.context.scene.objects: o.select_set(True)
    kw = dict(filepath=OUT, export_format='GLB', use_selection=True, export_yup=True, export_extras=False, export_apply=True)
    try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
    except TypeError as e:
        print('vertex colour args', e); bpy.ops.export_scene.gltf(**kw)
    print({o.name: sum(len(p.vertices) - 2 for p in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons) for o in objs})
    print('wrote', OUT, os.path.getsize(OUT))


main()
