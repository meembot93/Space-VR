# Level of detail for the Era 3 machines: a light copy of every heavy model under models/era3/ (craft and props),
# made with Blender's decimator, written without its textures to models/era3/lod/<folder>/<name>.glb (the game puts
# the full model's own materials on it: js/era3/craft.js swaps to the light copy when the thing is far away).
#   python3 -I tools/blender/lod.py            (all models over 4000 triangles; writes lod/index.json)
#   python3 -I tools/blender/lod.py craft/apollo_csm_a13 ...   (only these; they are added to lod/index.json)
import bpy, os, sys, glob, json
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'era3')
ONLY = [a for a in sys.argv[1:] if '/' in a]
names = []
for f in sorted(glob.glob(os.path.join(ROOT, 'craft', '*.glb')) + glob.glob(os.path.join(ROOT, 'props', '*.glb'))):
    if ONLY and os.path.relpath(f, ROOT)[:-4].replace(os.sep, '/') not in ONLY: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
    if tris < 4000: continue
    ratio = max(0.08, min(0.3, 1400 / tris))
    for o in meshes:
        bpy.context.view_layer.objects.active = o
        m = o.modifiers.new('lod', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='lod')
    rel = os.path.relpath(f, ROOT)[:-4]; out = os.path.join(ROOT, 'lod', rel + '.glb'); os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='NONE', export_yup=True, export_apply=True, export_animations=False)
    after = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
    print('LOD', rel, tris, '->', after); names.append(rel.replace(os.sep, '/'))
if ONLY: names = sorted(set(json.load(open(os.path.join(ROOT, 'lod', 'index.json'))) + names))
json.dump(names, open(os.path.join(ROOT, 'lod', 'index.json'), 'w'))
