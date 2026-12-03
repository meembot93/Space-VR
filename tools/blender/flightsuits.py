# Apollo-Soyuz crews in the clothes they really wore (ch35). Meem's Tripo models have Deke Slayton in a shirt and tie,
# Stafford in a pressure suit and Leonov in his 1965 spacewalk suit, so until models in the right clothes arrive this
# makes them from the ones we have: one person's HEAD (and neck) put on another model's BODY, same Mixamo rig, one
# mesh, one material (the two textures side by side), and the cloth re-dyed.
#   stafford_flight, slayton_flight   their heads on Vance Brand's coverall, dyed the golden tan of the Apollo crew's
#                                     in-flight jacket and trousers
#   slayton_suit                      Slayton's head on Stafford's pressure suit (launch, with a helmet on)
#   leonov_flight                     Leonov's head on Kubasov's coverall, dyed the Soviet crew's sand-olive
#   kubasov_flight                    Kubasov, his blue coverall dyed the same
#   python3 -I tools/blender/flightsuits.py [name ...]     -> models/era3/<name>.glb  (listed in models/index.json by hand)
import bpy, bmesh, os, sys, colorsys
import numpy as np
from mathutils import Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'era3')
US = (0.86, 0.70, 0.44); SOV = (0.66, 0.64, 0.46)
JOBS = {
    'stafford_flight': dict(head='stafford', body='vance_brand', dye=('white', US)),
    'slayton_flight': dict(head='slayton', body='vance_brand', dye=('white', US)),
    'slayton_suit': dict(head='slayton', body='stafford', dye=None),
    'leonov_flight': dict(head='leonov', body='valeri_kubasov', dye=('blue', SOV)),
    'kubasov_flight': dict(head='valeri_kubasov', body='valeri_kubasov', dye=('blue', SOV)),
}
WANT = [a for a in sys.argv[1:] if a in JOBS] or list(JOBS)
TMP = os.environ.get('JPEG_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'flight')
os.makedirs(TMP, exist_ok=True)


def load(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, name + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    arm = [o for o in new if o.type == 'ARMATURE'][0]
    body = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.vertices))
    for o in new:
        if o is not arm and o is not body: bpy.data.objects.remove(o)
    imgs = {}
    for n in body.material_slots[0].material.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            key = 'col' if 'basecolor' in n.image.name else 'nrm' if 'normal' in n.image.name else 'rm'
            imgs[key] = n.image
    return arm, body, imgs


def joint(arm, bone): return arm.matrix_world @ arm.data.bones['mixamorig:' + bone].head_local


def pixels(img):
    w, h = img.size
    return np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)


def dye(px, kind, tint):
    """re-dye the cloth: 'white' = pale unsaturated cloth takes the tint; 'blue' = blue cloth becomes the tint"""
    rgb = px[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-4)
    t = np.array(tint, np.float32)
    if kind == 'white':
        # (skin is far more saturated than white cloth; the patches and the red neck ring keep their colours)
        m = np.clip((0.2 - sat) / 0.08, 0, 1) * np.clip((mx - 0.25) / 0.2, 0, 1)
        out = rgb * (1 - m[..., None]) + (mx[..., None] * t[None, None, :] * 1.06) * m[..., None]
    else:
        b_dom = (rgb[..., 2] - np.maximum(rgb[..., 0], rgb[..., 1]))
        m = np.clip(b_dom / 0.06, 0, 1)
        out = rgb * (1 - m[..., None]) + (np.clip(mx * 1.5 + 0.12, 0, 1)[..., None] * t[None, None, :]) * m[..., None]
    px = px.copy(); px[..., :3] = np.clip(out, 0, 1); return px


def side_by_side(name, a, b, kind):
    A, B = pixels(a), pixels(b)
    if A.shape != B.shape:
        raise SystemExit('textures differ in size: ' + name)
    h, w = A.shape[:2]
    img = bpy.data.images.new(name, w * 2, h, alpha=False)
    if kind != 'col': img.colorspace_settings.name = 'Non-Color'
    out = np.concatenate([A, B], axis=1); out[..., 3] = 1
    img.pixels = out.ravel().tolist()
    path = os.path.join(TMP, name + '.jpg'); img.filepath_raw = path; img.file_format = 'JPEG'
    bpy.context.scene.render.image_settings.quality = 90
    img.save()
    return bpy.data.images.load(path)


def dominant(ob):
    names = {g.index: g.name for g in ob.vertex_groups}
    out = []
    for v in ob.data.vertices:
        best = max(v.groups, key=lambda g: g.weight) if v.groups else None
        out.append(names[best.group].split(':')[-1] if best else '')
    return out


def keep_faces(ob, test):
    dom = dominant(ob)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    gone = [f for f in bm.faces if not test([(v.co, dom[v.index]) for v in f.verts])]
    bmesh.ops.delete(bm, geom=gone, context='FACES')
    bm.to_mesh(ob.data); bm.free()


for out in WANT:
    J = JOBS[out]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    b_arm, body, b_img = load(J['body'])
    col = pixels(b_img['col'])
    if J['dye']: col = dye(col, *J['dye'])
    b_img['col'].pixels = col.ravel().tolist()
    if J['head'] == J['body']:
        mat = body.material_slots[0].material
        img = bpy.data.images.new(out + '_col', col.shape[1], col.shape[0], alpha=False); img.pixels = col.ravel().tolist()
        path = os.path.join(TMP, out + '_col.jpg'); img.filepath_raw = path; img.file_format = 'JPEG'; img.save()
        for n in mat.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image is b_img['col']: n.image = bpy.data.images.load(path)
    else:
        h_arm, head, h_img = load(J['head'])
        bn, hn = joint(b_arm, 'Neck'), joint(h_arm, 'Neck')
        # the body gives up its head and the neck above its collar; the head model keeps only its head and neck
        zb = bn.z + float(os.environ.get('CUT_B', 0.02)); zh = hn.z - float(os.environ.get('CUT_H', 0.004))
        keep_faces(body, lambda vs: not all(d in ('Head', 'Neck') and (body.matrix_world @ c).z > zb for c, d in vs))
        # (and nothing that merely hangs off the head bone: a suit's antenna, a hose)
        hx = joint(h_arm, 'Head')
        keep_faces(head, lambda vs: all(d in ('Head', 'Neck') and (head.matrix_world @ c).z > zh and ((head.matrix_world @ c) - hx).xy.length < 0.095 for c, d in vs))
        # (a touch thinner at the bottom, so the neck slides inside the body's collar and nothing shows through)
        d = head.matrix_world.inverted().to_3x3() @ (bn - hn)
        for v in head.data.vertices:
            w = head.matrix_world @ v.co; k = max(0.0, min(1.0, (hn.z + 0.05 - w.z) / 0.06))
            v.co.x = hn.x + (v.co.x - hn.x) * (1 - 0.12 * k); v.co.y = hn.y + (v.co.y - hn.y) * (1 - 0.12 * k)
            v.co += d
        for g in list(head.vertex_groups):
            if g.name.split(':')[-1] not in ('Head', 'Neck'): head.vertex_groups.remove(g)
        for ob, off in ((body, 0.0), (head, 0.5)):
            uv = ob.data.uv_layers[0]; uv.name = 'UVMap'
            for l in uv.data: l.uv.x = off + l.uv.x * 0.5
        maps = {k: side_by_side(f'{out}_{k}', b_img[k], h_img[k], k) for k in ('col', 'nrm', 'rm')}
        mat = bpy.data.materials.new(out); mat.use_nodes = True
        nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
        t1 = nt.nodes.new('ShaderNodeTexImage'); t1.image = maps['col']
        t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = maps['rm']; t2.image.colorspace_settings.name = 'Non-Color'
        t3 = nt.nodes.new('ShaderNodeTexImage'); t3.image = maps['nrm']; t3.image.colorspace_settings.name = 'Non-Color'
        sep = nt.nodes.new('ShaderNodeSeparateColor'); nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(t1.outputs['Color'], bsdf.inputs['Base Color']); nt.links.new(t2.outputs['Color'], sep.inputs['Color'])
        nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness']); nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
        nt.links.new(t3.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
        for ob in (body, head):
            ob.data.materials.clear(); ob.data.materials.append(mat)
        for m in list(head.modifiers): head.modifiers.remove(m)
        head.parent = None
        for o in bpy.data.objects: o.select_set(o in (body, head))
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.join()
        bpy.data.objects.remove(h_arm)
        # weights: at most 4 bones, summing to 1
        for v in body.data.vertices:
            gs = sorted(v.groups, key=lambda g: -g.weight)
            tot = sum(g.weight for g in gs[:4]) or 1
            for g in gs[:4]: g.weight /= tot
    for o in bpy.data.objects: o.select_set(o in (body, b_arm))
    path = os.path.join(ROOT, out + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88, use_selection=True,
                              export_yup=True, export_animations=False, export_skins=True, export_tangents=False)
    print('MODEL', out, len(body.data.polygons), 'faces', os.path.getsize(path) // 1024, 'KB')
