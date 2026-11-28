# Surface detail for kit.py models: panel lines, quilted blankets, crinkled foil, solar cells, scorched
# heat shields, all painted into real textures (colour, roughness/metal, normal map) instead of flat swatches.
#
#   from detail import export_detail
#   export_detail(k, '/path/model.glb', {'white': 'hull', 'green': ('blanket', {'cell': 0.22}), 'gold': 'foil'})
#
# How: the kit mesh gets a real UV atlas; Blender bakes only *where* each texel sits on the model (its
# position, which swatch it has, how shaded it is), and numpy paints the detail from that, so a new kind of
# surface is a few lines of maths here, not a node graph. Still ONE mesh and ONE material = one draw call.
#
# Surface kinds (per palette name; anything not listed gets a guess from its roughness/metalness):
#   hull     riveted skin panels round the model's long axis (z): {'rows': m, 'cols': n, 'line': m}
#   plate    panels on a square grid in space (boxes, struts, things off the axis): {'cell': m}
#   blanket  quilted thermal blanket / padded cover: {'cell': m}
#   foil     crinkled metal foil (gold or silver Mylar)
#   solar    solar cells with gaps and bus bars: {'cell': m}
#   heat     ablative heat shield: honeycomb and scorching
#   metal    bare machined metal: fine brushing, a little wear
#   plain    nothing but a faint grain (glass, lettering)
import math, os
import bpy, bmesh
import numpy as np


# ---------- small vectorised noise ----------
def _hash(ix, iy, iz, seed=0):
    n = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0


def vnoise(p, scale, seed=0):
    """Smooth value noise 0..1 of points p (..., 3) at a feature size of 1/scale metres."""
    q = p * scale
    i = np.floor(q).astype(np.int64); f = q - i; f = f * f * (3 - 2 * f)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                out = out + w * _hash(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return out


def fbm(p, scale, octaves=4, seed=0):
    a, s, out, tot = 1.0, scale, 0, 0
    for o in range(octaves):
        out = out + a * vnoise(p, s, seed + o * 7); tot += a; a *= 0.5; s *= 2.03
    return out / tot


def cellhash(*ids, seed=0):
    ids = [np.asarray(a).astype(np.int64) for a in ids] + [np.zeros_like(np.asarray(ids[0]).astype(np.int64))] * (3 - len(ids))
    return _hash(ids[0], ids[1], ids[2], seed)


def _line(t, w):
    """1 on a grid line (t = coordinate in cells, w = half width in cells), soft edged."""
    d = np.abs(t - np.round(t))
    return np.clip(1.5 - d / np.maximum(w, 1e-6), 0, 1)


# ---------- the surfaces: each returns (colour multiplier rgb, roughness delta, metal mult, height in metres) ----------
def s_plain(P, o):
    g = fbm(P, 40, 2, 3)
    return 1 + (g - 0.5) * 0.06, 0, 1, 0 * g


def s_metal(P, o):
    r = np.hypot(P[..., 0], P[..., 1])
    streak = fbm(np.stack([np.arctan2(P[..., 1], P[..., 0]) * 40, r * 3, P[..., 2] * 2], -1), 1, 3, 5)
    blot = fbm(P, 3.5, 3, 9)
    return 1 + (streak - 0.5) * 0.16 - np.clip(blot - 0.6, 0, 1) * 0.3, (streak - 0.5) * 0.25 + np.clip(blot - 0.55, 0, 1) * 0.6, 1, 0 * r


def s_hull(P, o):
    rows, cols, lw = o.get('rows', 0.55), o.get('cols', 12), o.get('line', 0.012)
    r = np.maximum(np.hypot(P[..., 0], P[..., 1]), 0.05)
    v = P[..., 2] / rows; row = np.floor(v)
    u = (np.arctan2(P[..., 1], P[..., 0]) / (2 * math.pi) + cellhash(row, seed=4) * (0 if o.get('aligned') else 1)) * cols
    cell_w = 2 * math.pi * r / cols
    ln = np.maximum(_line(v, lw / rows), _line(u, lw / cell_w))
    tint = cellhash(np.floor(u), row, seed=11)
    grime = fbm(P, 2.2, 4, 21); streak = fbm(np.stack([u * 3, P[..., 2] * 0.6, r], -1), 1, 3, 2)
    # rivets: a dot every few centimetres just inside each panel edge
    rv = o.get('rivet', 0.07)
    du = np.abs(u - np.round(u)) * cell_w; dv = np.abs(v - np.round(v)) * rows
    along_u = np.abs((P[..., 2] / rv) - np.round(P[..., 2] / rv)) * rv; along_v = np.abs((u * cell_w / rv) - np.round(u * cell_w / rv)) * rv
    riv = np.maximum(np.clip(1.6 - np.hypot(du - 0.03, along_u) / 0.006, 0, 1), np.clip(1.6 - np.hypot(dv - 0.03, along_v) / 0.006, 0, 1)) if rv else 0
    col = (1 + (tint - 0.5) * o.get('tint', 0.1)) * (1 - ln * 0.62) * (1 - np.clip(grime - 0.52, 0, 1) * 0.5) * (1 + (streak - 0.5) * 0.08) * (1 - riv * 0.25)
    return col, (tint - 0.5) * 0.15 + np.clip(grime - 0.5, 0, 1) * 0.5, 1, -ln * 0.004 + riv * 0.0015 + (tint - 0.5) * 0.0008


def s_plate(P, o):
    c = o.get('cell', 0.4); lw = o.get('line', 0.01)
    q = P / c
    ln = np.maximum.reduce([_line(q[..., 0], lw / c), _line(q[..., 1], lw / c), _line(q[..., 2], lw / c)])
    tint = cellhash(np.floor(q[..., 0]), np.floor(q[..., 1]), np.floor(q[..., 2]), seed=5)
    grime = fbm(P, 2.5, 4, 8)
    return (1 + (tint - 0.5) * 0.1) * (1 - ln * 0.55) * (1 - np.clip(grime - 0.52, 0, 1) * 0.45), (tint - 0.5) * 0.15, 1, -ln * 0.003


def s_blanket(P, o):
    c = o.get('cell', 0.25)
    r = np.maximum(np.hypot(P[..., 0], P[..., 1]), 0.05)
    if o.get('grid') == 'space':
        a, b = P[..., 0] / c + P[..., 1] / c, P[..., 2] / c
    else:
        n = max(3, round(2 * math.pi * float(np.median(r[r > 0.06])) / c)) if np.any(r > 0.06) else 8
        a, b = np.arctan2(P[..., 1], P[..., 0]) / (2 * math.pi) * n, P[..., 2] / c
    fa, fb = np.abs(a - np.round(a)), np.abs(b - np.round(b))
    pillow = np.sqrt(np.clip(fa * 2, 0, 1)) * np.sqrt(np.clip(fb * 2, 0, 1))          # 0 on the seams, 1 mid-cell
    seam = np.maximum(_line(a, 0.02), _line(b, 0.02))
    stitch = seam * (np.abs(((a + b) * 14) % 1 - 0.5) < 0.3)
    wr = fbm(P, 9, 4, 13); weave = fbm(P, 160, 2, 17)
    tint = cellhash(np.round(a + 0.5), np.round(b + 0.5), seed=3)
    col = (0.84 + pillow * 0.2) * (1 - stitch * 0.35) * (1 + (wr - 0.5) * 0.22) * (1 + (weave - 0.5) * 0.1) * (1 + (tint - 0.5) * 0.08)
    return col, 0.05 + (weave - 0.5) * 0.1, 0.3, pillow * 0.012 * o.get('puff', 1) + (wr - 0.5) * 0.008 - seam * 0.002


def s_foil(P, o):
    a = fbm(P, 14, 4, 31); b = fbm(P + 7.3, 30, 3, 37)
    ridge = 1 - np.abs(a - 0.5) * 2; ridge2 = 1 - np.abs(b - 0.5) * 2
    h = ridge ** 3 * 0.006 + ridge2 ** 3 * 0.002
    col = 0.72 + ridge ** 4 * 0.5 + (b - 0.5) * 0.3
    return col, 0.14 + (a - 0.5) * 0.3 - ridge ** 4 * 0.15, o.get('metal', 0.6), h


def s_solar(P, o):
    c = o.get('cell', 0.085)
    ax = o.get('axes', (0, 2))
    a, b = P[..., ax[0]] / c, P[..., ax[1]] / c
    gap = np.maximum(_line(a, 0.05), _line(b, 0.05))
    bus = _line(a / 4, 0.012) * 0 + (np.abs((b % 1) - 0.5) < 0.03) * 0.6 + (np.abs(((a * 3) % 1) - 0.5) < 0.04) * 0.25
    tint = cellhash(np.floor(a), np.floor(b), seed=9)
    frame = np.maximum(_line(a / o.get('frame', 12.35), 0.012), 0)
    col = (1 + (tint - 0.5) * 0.35) * (1 - gap * 0.75) * (1 + bus * 0.5) * (1 - frame * 0.5)
    return col, (tint - 0.5) * 0.2 + gap * 0.3, 1, -gap * 0.0015


def s_heat(P, o):
    c = o.get('cell', 0.035)
    q = P / c
    hx = np.maximum.reduce([_line(q[..., 0], 0.08), _line(q[..., 1], 0.08), _line(q[..., 2], 0.08)])
    scorch = fbm(P, 1.6, 4, 41); streak = fbm(np.stack([np.arctan2(P[..., 1], P[..., 0]) * 9, P[..., 2] * 0.5, 0 * P[..., 0]], -1), 1, 3, 43)
    col = (1 - hx * 0.3) * (0.7 + scorch * 0.6) * (0.8 + streak * 0.4)
    return col, (scorch - 0.5) * 0.2, 1, -hx * 0.0015 + (scorch - 0.5) * 0.003


SURF = {'plain': s_plain, 'metal': s_metal, 'hull': s_hull, 'plate': s_plate, 'blanket': s_blanket, 'foil': s_foil, 'solar': s_solar, 'heat': s_heat}


def _guess(name, rough, metal):
    if 'glass' in name: return 'plain'
    if 'panel' in name or 'solar' in name: return 'solar'
    if 'heat' in name: return 'heat'
    if 'gold' in name or 'foil' in name or 'mylar' in name: return 'foil'
    if 'cloth' in name or 'green' in name or 'blanket' in name: return 'blanket'
    if metal > 0.8: return 'metal'
    if name in ('red', 'blue', 'black', 'letter'): return 'plain'
    return 'hull'


def _bake_emit(ob, mat, src, img, samples):
    nt = mat.node_tree
    em = nt.nodes['EMIT']
    for l in list(em.inputs['Color'].links): nt.links.remove(l)
    nt.links.new(src, em.inputs['Color'])
    t = nt.nodes['BAKE']; t.image = img; nt.nodes.active = t
    bpy.context.scene.cycles.samples = samples
    bpy.ops.object.bake(type='EMIT', use_clear=True)
    W = img.size[0]
    return np.array(img.pixels[:], dtype=np.float32).reshape(W, W, 4)


def export_detail(k, path, surf=None, tex=2048, mr_tex=None, ao=0.55, bump=1.0, smooth_angle=35, jpeg_dir=None, quality=90):
    """k: a kit.Kit that has been built (not exported). surf: {palette name: kind or (kind, {options})}."""
    from PIL import Image
    surf = surf or {}
    scene = bpy.context.scene
    bm = k.bm
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    me = bpy.data.meshes.new('model'); bm.to_mesh(me)
    ob = bpy.data.objects.new('model', me); scene.collection.objects.link(ob)
    # which swatch each face has, as a colour the bake can read (index / 255 in red)
    pal_i = [f[k.col] for f in bm.faces]
    ca = me.color_attributes.new('kswatch', 'FLOAT_COLOR', 'CORNER')
    li = 0
    for p, idx in zip(me.polygons, pal_i):
        for _ in p.loop_indices:
            ca.data[li].color = ((idx + 0.5) / 256.0, 0, 0, 1); li += 1
    for p in me.polygons: p.use_smooth = True
    for o in scene.objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth_angle))
    except Exception: pass
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin=0.004, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')

    mat = bpy.data.materials.new('bake'); mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.name = 'EMIT'
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    bk = nt.nodes.new('ShaderNodeTexImage'); bk.name = 'BAKE'
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    att = nt.nodes.new('ShaderNodeAttribute'); att.attribute_name = 'kswatch'
    # position squeezed into 0..1 so nothing clips
    lo = np.array([min(v.co[i] for v in me.vertices) for i in range(3)]) - 0.01
    hi = np.array([max(v.co[i] for v in me.vertices) for i in range(3)]) + 0.01
    mp = nt.nodes.new('ShaderNodeMapRange'); mp.data_type = 'FLOAT_VECTOR'; mp.clamp = False
    nt.links.new(geo.outputs['Position'], mp.inputs['Vector'])
    mp.inputs[7].default_value = tuple(lo); mp.inputs[8].default_value = tuple(hi)
    mp.inputs[9].default_value = (0, 0, 0); mp.inputs[10].default_value = (1, 1, 1)
    me.materials.append(mat)

    scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'
    scene.render.bake.margin = 8; scene.render.bake.margin_type = 'EXTEND'
    scene.world = bpy.data.worlds.new('w'); scene.world.color = (1, 1, 1)
    T = tex
    fimg = bpy.data.images.new('bakef', T, T, alpha=True, float_buffer=True); fimg.colorspace_settings.name = 'Non-Color'
    pos = _bake_emit(ob, mat, mp.outputs['Vector'], fimg, 1)[..., :3].copy() * (hi - lo) + lo
    raw = _bake_emit(ob, mat, att.outputs['Color'], fimg, 1)
    print('raw swatch', np.unique(np.round(raw[..., 0] * 256, 1))[:30], 'attr', [x.name for x in me.color_attributes], pal_i[:5], len(pal_i), len(me.polygons))
    pidx = np.clip(np.floor(raw[..., 0] * 256.0), 0, len(k.names) - 1).astype(np.int32)
    scene.cycles.samples = 48
    bpy.ops.object.bake(type='AO', use_clear=True)
    aoi = np.array(fimg.pixels[:], dtype=np.float32).reshape(T, T, 4)[..., 0]
    print('baked position, swatches, shade')

    col = np.zeros((T, T, 3), np.float32); rough = np.zeros((T, T), np.float32); metal = np.zeros((T, T), np.float32); h = np.zeros((T, T), np.float32)
    for i, name in enumerate(k.names):
        m = pidx == i
        if not m.any(): continue
        rgb, r0, m0 = k.pal[name]
        s = surf.get(name) or _guess(name, r0, m0)
        kind, opt = (s, {}) if isinstance(s, str) else s
        P = pos[m].astype(np.float64)
        cm, dr, mm, hh = SURF[kind](P, opt)
        cm = np.asarray(cm, np.float64)
        col[m] = np.clip(np.array(rgb)[None, :] * (cm[:, None] if cm.ndim == 1 else cm), 0, 1)
        rough[m] = np.clip(r0 + dr, 0.04, 1); metal[m] = np.clip(m0 * mm, 0, 1); h[m] = hh
    # normal map from the height: slope = change in height over real distance to the next texel
    def grad(a, axis): return (np.roll(a, -1, axis) - np.roll(a, 1, axis)) * 0.5
    du = np.linalg.norm(grad(pos, 1), axis=2) + 1e-5; dv = np.linalg.norm(grad(pos, 0), axis=2) + 1e-5
    same_u = (np.roll(pidx, -1, 1) == pidx) & (np.roll(pidx, 1, 1) == pidx) & (du < 0.05)
    same_v = (np.roll(pidx, -1, 0) == pidx) & (np.roll(pidx, 1, 0) == pidx) & (dv < 0.05)
    nx = np.where(same_u, -grad(h, 1) / du, 0) * bump; ny = np.where(same_v, -grad(h, 0) / dv, 0) * bump
    nl = np.sqrt(nx * nx + ny * ny + 1)
    nrm = np.stack([nx / nl, ny / nl, 1 / nl], -1) * 0.5 + 0.5
    lin = col * ((1 - ao) + ao * np.clip(aoi, 0, 1))[..., None]
    srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(np.clip(lin, 0, 1), 1 / 2.4) - 0.055)
    orm = np.stack([np.clip(aoi, 0, 1), rough, metal], -1)

    jpeg_dir = jpeg_dir or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'detail')
    os.makedirs(jpeg_dir, exist_ok=True)
    base = os.path.splitext(os.path.basename(path))[0]
    def save(arr, tag, size, q=quality):
        im = Image.fromarray((np.flipud(arr) * 255 + 0.5).clip(0, 255).astype(np.uint8))
        if size != T: im = im.resize((size, size), Image.LANCZOS)
        p = os.path.join(jpeg_dir, f'{base}_{tag}.jpg'); im.save(p, quality=q); return bpy.data.images.load(p)
    ic = save(srgb, 'col', T); io = save(orm, 'orm', mr_tex or T // 2); inr = save(nrm, 'nrm', T, 92)
    io.colorspace_settings.name = 'Non-Color'; inr.colorspace_settings.name = 'Non-Color'

    fm = bpy.data.materials.new(base); fm.use_nodes = True
    nt = fm.node_tree; bsdf = nt.nodes['Principled BSDF']
    t1 = nt.nodes.new('ShaderNodeTexImage'); t1.image = ic
    t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = io
    t3 = nt.nodes.new('ShaderNodeTexImage'); t3.image = inr
    sep = nt.nodes.new('ShaderNodeSeparateColor'); nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(t1.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(t2.outputs['Color'], sep.inputs['Color'])
    nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness']); nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
    nt.links.new(t3.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    me.materials.clear(); me.materials.append(fm)
    print('attrs', [a.name for a in me.color_attributes], 'swatches used', np.unique(pidx).tolist())
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    for o in scene.objects: o.select_set(o == ob)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_image_format='JPEG', export_jpeg_quality=quality, export_tangents=False)
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    print(f'exported {path}: {tris} triangles, {os.path.getsize(path) // 1024} KB')
    return tris
