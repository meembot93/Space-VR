# The Mobile Quarantine Facility on USS Hornet's deck (ch29), modelled and baked in Blender (js/era3/mqf.js).
# Apollo 11's crew waved through its window to the President: a polished aluminium Airstream body with rounded
# shoulders and domed ends, riveted panel seams, belt and drip rails, the picture window in the near wall (cut right
# through: the room inside is modelled, the crew stand in it), a door with its porthole and steps, air units, vents
# and a hatch on the roof, all on its cargo pallet, chained to the deck.
# Blender axes: x = game x, y = game -z, z up. Origin: the middle of the trailer at deck level, its length along y.
#   mqf_metal   the bright metal (the game gives it a polished, sky-mirroring material)
#   mqf_paint   everything painted, rubber or cloth: the room inside, gaskets, pallet, chains, flag, lettering, the sign
#   python3 -I tools/blender/mqf.py               (writes models/sets/mqf.glb)
#   python3 -I tools/blender/mqf.py preview dir   (quick renders, no bake)
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
import recovery as RC          # (its kit: the R piece class and the paint materials; K.reset() runs on import)
from recovery import R, paint, V, X, Y, Z, K, M, MAT, srgb

OUT = os.path.join(HERE, '..', '..', 'models', 'sets', 'mqf.glb')
PREVIEW = 'preview' in sys.argv


def alu(name, c, var=0.1):
    """polished sheet: each panel a slightly different tone, faint vertical brushing, rain streaks from the seams"""
    m = M(name)
    sep = m.N.new('ShaderNodeSeparateXYZ'); m.link(m.obj(), sep.inputs[0])
    comb = m.N.new('ShaderNodeCombineXYZ'); m.link(sep.outputs['Y'], comb.inputs['X']); m.link(sep.outputs['Z'], comb.inputs['Y'])
    b = m.brick((0.8, 0.8, 0.8), (1, 1, 1), (0.55, 0.55, 0.55), 1.2, 1.0, 0.004, vec=comb.outputs[0])
    col = m.mix(m.rgb(srgb(c)), b.outputs['Color'], 0.16, 'MULTIPLY')
    g = m.N.new('ShaderNodeMapping'); g.inputs['Scale'].default_value = (14, 14, 0.5); m.link(m.obj(), g.inputs['Vector'])
    col = m.mix(col, m.noise(1.0, 4, 0.6, vec=g.outputs[0]).outputs['Fac'], var, 'OVERLAY')
    m.out(col, 0.3)


alu('alu', 0xd2d6da); alu('alu2', 0xb6bbc0, 0.14); paint('seamc', 0x8a8f95, 0.1); paint('rivet', 0xe4e8ec, 0.04); paint('rubber', 0x1c1d1f, 0.1)
paint('cream', 0xe6e0cf, 0.08); paint('trim', 0xc6bea8, 0.1); paint('lino', 0x7b7568, 0.2); paint('bunk', 0x4a6a8a, 0.15); paint('locker', 0xa8b0b4, 0.1)
paint('pallet', 0x5b5f63, 0.2, 0.3); paint('pallet2', 0x45494d, 0.2, 0.3); paint('chain', 0x35373a, 0.15); paint('sign', 0xf2eee4, 0.05); paint('navy', 0x1a2a5a, 0.06)
paint('flagr', 0xb22234, 0.06); paint('flagw', 0xf2eee6, 0.04); paint('flagb', 0x30306a, 0.06); paint('box_y', 0x8a7a2a, 0.2); paint('grille', 0x34383c, 0.15); paint('lite', 0xfff4dc, 0.02)

W, L, Z0, ZS, Z1 = 1.3, 5.0, 0.2, 2.3, 2.8
RS = Z1 - ZS; DEP = 0.95
WIN = (-3.2, -1.8, 1.55, 2.25)        # the window: y0, y1, z0, z1 (in the +x wall)
DOOR_Y, DOOR_W = 2.6, 0.78
LV = [0.3, 0.74, 1.02, WIN[2], WIN[3], ZS]       # the side wall's levels
NA = 7


def half():
    pts = [(0.0, Z0), (W - 0.1, Z0)] + [(W, z) for z in LV]
    for i in range(1, NA): a = i / NA * math.pi / 2; pts.append((W - RS + RS * math.cos(a), ZS + RS * math.sin(a)))
    return pts + [(W - RS, Z1), (0.0, Z1)]


H = half(); NH = len(H) - 1
JW = 2 + LV.index(WIN[2])            # index of the window sill's point


def ring(y):
    c = 1.0; yy = y
    if abs(y) > L:
        a = min(1.0, (abs(y) - L) / DEP) * math.pi / 2; c = max(0.0, math.cos(a)) ** 0.75; yy = math.copysign(L + DEP * math.sin(a), y)
    sx, sz, zc = 0.12 + 0.88 * c, 0.5 + 0.5 * c, 1.25
    f = lambda x, z: V((x * sx, yy, max(Z0, zc + (z - zc) * sz)))
    return [f(x, z) for (x, z) in H] + [f(-x, z) for (x, z) in H[-2:0:-1]]


def build():
    m = R('mqf_metal', 'm'); p = R('mqf_paint', 'p')
    ys = sorted(set([float(i) for i in range(-5, 6)] + [WIN[0], WIN[1], DOOR_Y - DOOR_W / 2, DOOR_Y + DOOR_W / 2]))
    ends = [L + DEP * k / 7 for k in range(1, 8)]
    stations = [-e for e in ends[::-1]] + ys + ends
    rings = [ring(y) for y in stations]; n = len(rings[0])
    def skin(k, i):
        yc = (stations[k] + stations[k + 1]) / 2
        if i < NH and WIN[0] < yc < WIN[1] and i == JW: return None
        return 'alu' if (k + (i > 1)) % 2 or abs(yc) > L else 'alu2'
    m.skin(rings, skin); m.cap(rings[0], 'alu', -Y); m.cap(rings[-1], 'alu', Y)
    # ---- panel seams with their rivets, the belt (rub) rail, the drip rail under the shoulder, a skirt rail
    def rivets(pts, nrm, r=0.011):
        for q in pts: m.turn(V(q), nrm, [(r, 0), (r * 0.7, r * 0.5), (0.001, r * 0.75)], 'rivet', 5)
    for y in [float(i) for i in range(-5, 6)]:
        for sx in (-1, 1):
            if sx > 0 and WIN[0] - 0.1 < y < WIN[1] + 0.1: zr = [(Z0 + 0.1, WIN[2] - 0.12), (WIN[3] + 0.1, ZS)]
            else: zr = [(Z0 + 0.1, ZS)]
            for (a, b) in zr:
                m.box3((sx * (W + 0.004), y, (a + b) / 2), X * 0.004, Y * 0.022, Z * (b - a) / 2, 'seamc')
                rivets([(sx * (W + 0.008), y + d, a + 0.06 + i * 0.11) for d in (-0.013, 0.013) for i in range(int((b - a - 0.08) / 0.11))][::2], X * sx)
        m.box3((0, y, Z1 + 0.003), X * (W - RS), Y * 0.022, Z * 0.003, 'seamc')
    for sx in (-1, 1):
        for (z, hh, d, mat) in ((1.02, 0.05, 0.03, 'alu2'), (ZS - 0.02, 0.016, 0.014, 'seamc'), (Z0 + 0.28, 0.016, 0.012, 'seamc')):
            if sx > 0 and z > WIN[2]:
                for (a, b) in ((-L, WIN[0] - 0.1), (WIN[1] + 0.1, L)): m.box3((sx * (W + d / 2), (a + b) / 2, z), X * d / 2, Y * (b - a) / 2, Z * hh, mat)
            else: m.box3((sx * (W + d / 2), 0, z), X * d / 2, Y * L, Z * hh, mat)
        rivets([(sx * (W + 0.03), -L + 0.1 + i * 0.2, 1.02) for i in range(50)], X * sx, 0.013)
    # ---- the picture window: bright frame, black rubber gasket, the reveal through the wall, the sill shelf inside
    y0, y1, z0, z1 = WIN; yc, zc = (y0 + y1) / 2, (z0 + z1) / 2; XI = W - 0.07
    for (c, e) in (((W + 0.012, yc, z0 - 0.04), (0.02, (y1 - y0) / 2 + 0.08, 0.04)), ((W + 0.012, yc, z1 + 0.04), (0.02, (y1 - y0) / 2 + 0.08, 0.04)), ((W + 0.012, y0 - 0.04, zc), (0.02, 0.04, (z1 - z0) / 2)), ((W + 0.012, y1 + 0.04, zc), (0.02, 0.04, (z1 - z0) / 2))):
        m.box3(c, X * e[0], Y * e[1], Z * e[2], 'alu2')
    for (c, e) in (((W + 0.02, yc, z0 - 0.012), (0.018, (y1 - y0) / 2 + 0.012, 0.014)), ((W + 0.02, yc, z1 + 0.012), (0.018, (y1 - y0) / 2 + 0.012, 0.014)), ((W + 0.02, y0 - 0.012, zc), (0.018, 0.014, (z1 - z0) / 2)), ((W + 0.02, y1 + 0.012, zc), (0.018, 0.014, (z1 - z0) / 2))):
        p.box3(c, X * e[0], Y * e[1], Z * e[2], 'rubber')
    p.quad([(XI, y0, z0), (W, y0, z0), (W, y1, z0), (XI, y1, z0)], 'trim', Z); p.quad([(XI, y0, z1), (W, y0, z1), (W, y1, z1), (XI, y1, z1)], 'trim', -Z)
    p.quad([(XI, y0, z0), (W, y0, z0), (W, y0, z1), (XI, y0, z1)], 'trim', Y); p.quad([(XI, y1, z0), (W, y1, z0), (W, y1, z1), (XI, y1, z1)], 'trim', -Y)
    rivets([(W + 0.034, y0 - 0.04 + i * 0.123, zz) for zz in (z0 - 0.055, z1 + 0.055) for i in range(13)], X, 0.009)
    # ---- the room inside: lined walls with battens, lino floor, ceiling with its light, bunks, lockers, the shelf and microphone
    FI, CI = Z0 + 0.08, ZS + 0.12
    p.quad([(-XI, -L, FI), (XI, -L, FI), (XI, L, FI), (-XI, L, FI)], 'lino', Z); p.quad([(-XI, -L, CI), (XI, -L, CI), (XI, L, CI), (-XI, L, CI)], 'cream', -Z)
    p.quad([(-XI, -L, FI), (-XI, L, FI), (-XI, L, CI), (-XI, -L, CI)], 'cream', X)
    for (a, b, za, zb) in ((-L, y0, FI, CI), (y1, L, FI, CI), (y0, y1, FI, z0), (y0, y1, z1, CI)): p.quad([(XI, a, za), (XI, b, za), (XI, b, zb), (XI, a, zb)], 'cream', -X)
    for yy in (-L, L): p.quad([(-XI, yy, FI), (XI, yy, FI), (XI, yy, CI), (-XI, yy, CI)], 'trim', Y if yy < 0 else -Y)
    for i in range(-4, 5): p.box3((-XI + 0.012, float(i), (FI + CI) / 2), X * 0.012, Y * 0.02, Z * (CI - FI) / 2, 'trim')
    p.box3((0, yc, CI - 0.02), X * 0.3, Y * 0.5, Z * 0.02, 'lite'); p.box3((0, 2.0, CI - 0.02), X * 0.3, Y * 0.5, Z * 0.02, 'lite')
    p.box3((W - 0.3, yc, z0 - 0.03), X * 0.24, Y * (y1 - y0) / 2 + Y * 0.15, Z * 0.02, 'trim')                                    # the shelf under the window
    p.bar((W - 0.22, yc - 0.3, z0 - 0.01), (W - 0.22, yc - 0.3, z0 + 0.15), 0.018, 'rubber', 8); p.box3((W - 0.2, yc - 0.3, z0 + 0.18), X * 0.035, Y * 0.022, Z * 0.03, 'seamc')
    p.box3((-W + 0.4, yc - 0.9, FI + 0.48), X * 0.26, Y * 0.8, Z * 0.48, 'locker'); p.box3((-W + 0.4, yc - 0.9, FI + 0.97), X * 0.27, Y * 0.81, Z * 0.015, 'pallet')
    for dy in (-0.4, 0.4): p.box3((-W + 0.67, yc - 0.9 + dy, FI + 0.6), X * 0.006, Y * 0.02, Z * 0.06, 'rivet')
    p.box3((-W + 0.48, yc + 1.7, FI + 0.2), X * 0.36, Y * 0.95, Z * 0.2, 'trim'); p.box3((-W + 0.48, yc + 1.7, FI + 0.46), X * 0.36, Y * 0.95, Z * 0.06, 'bunk'); p.box3((-W + 0.48, yc + 2.45, FI + 0.56), X * 0.28, Y * 0.18, Z * 0.05, 'flagw')
    p.box3((-W + 0.48, yc + 1.7, FI + 1.5), X * 0.36, Y * 0.95, Z * 0.03, 'trim'); p.box3((-W + 0.48, yc + 1.7, FI + 1.58), X * 0.36, Y * 0.95, Z * 0.05, 'bunk')
    # ---- the door: its seam, the porthole in its ring, handle, hinges; two steps down to the deck
    for yy in (DOOR_Y - DOOR_W / 2, DOOR_Y + DOOR_W / 2): m.box3((W + 0.006, yy, Z0 + 1.02), X * 0.006, Y * 0.014, Z * 0.94, 'seamc')
    m.box3((W + 0.006, DOOR_Y, Z0 + 1.96), X * 0.006, Y * DOOR_W / 2, Z * 0.014, 'seamc')
    m.turn((W, DOOR_Y, 1.75), X, [(0.2, 0), (0.2, 0.03), (0.15, 0.036), (0.15, 0.0)], 'alu2', 20); p.turn((W, DOOR_Y, 1.75), X, [(0.15, 0.012), (0.001, 0.012)], 'rubber', 20)
    m.box3((W + 0.04, DOOR_Y - 0.27, 1.12), X * 0.022, Y * 0.07, Z * 0.016, 'alu2'); m.box3((W + 0.02, DOOR_Y - 0.27, 1.12), X * 0.02, Y * 0.02, Z * 0.04, 'alu2')
    for zz in (0.6, 1.9): m.box3((W + 0.012, DOOR_Y + DOOR_W / 2 + 0.01, zz), X * 0.012, Y * 0.022, Z * 0.06, 'alu2')
    for (xx, zz) in ((W + 0.3, 0.2), (W + 0.72, 0.03)):
        m.box3((xx, DOOR_Y, zz), X * 0.2, Y * 0.44, Z * 0.016, 'alu2')
        for yy in (-0.44, 0.44): p.box3((xx, DOOR_Y + yy, zz / 2), X * 0.2, Y * 0.012, Z * zz / 2, 'pallet2')
    # ---- on the roof: two air units with grilles, mushroom vents, the escape hatch, a whip aerial
    for yy in (2.6, -1.2):
        m.box3((0, yy, Z1 + 0.14), X * 0.5, Y * 0.65, Z * 0.14, 'alu2'); p.box3((0, yy, Z1 + 0.283), X * 0.4, Y * 0.5, Z * 0.004, 'grille')
        for i in range(-4, 5): m.box3((0, yy + i * 0.11, Z1 + 0.29), X * 0.4, Y * 0.014, Z * 0.008, 'alu')
        for sx in (-1, 1): p.box3((sx * 0.502, yy, Z1 + 0.14), X * 0.003, Y * 0.5, Z * 0.08, 'grille')
    for yy in (4.3, 0.6, -3.6): m.turn((0.35, yy, Z1), Z, [(0.07, 0), (0.07, 0.12), (0.17, 0.13), (0.15, 0.19), (0.001, 0.21)], 'alu2', 14)
    m.box3((-0.3, -3.4, Z1 + 0.03), X * 0.36, Y * 0.36, Z * 0.03, 'alu2'); m.bar((-0.5, 4.5, Z1), (-0.5, 4.5, Z1 + 1.6), 0.008, 'seamc', 4)
    # ---- running lights at the corners, the lifting lugs
    for sx in (-1, 1):
        for yy in (-L + 0.2, L - 0.2): p.box3((sx * (W + 0.012), yy, ZS - 0.16), X * 0.012, Y * 0.05, Z * 0.025, 'flagr' if yy > 0 else 'box_y')
        for yy in (-4.2, -1.4, 1.4, 4.2): m.box3((sx * (W + 0.03), yy, 0.58), X * 0.03, Y * 0.04, Z * 0.03, 'alu2')
    # ---- the cargo pallet it rides on, the tie-down chains to rings in the deck, the power lead to a deck box
    p.box3((0, 0, 0.07), X * (W + 0.25), Y * (L + 0.75), Z * 0.07, 'pallet')
    for sx in (-1, 1): p.box3((sx * (W + 0.25), 0, 0.1), X * 0.05, Y * (L + 0.75), Z * 0.1, 'pallet2')
    for yy in [(-L - 0.7) + i * 0.82 for i in range(15)]: p.box3((0, yy, 0.155), X * (W + 0.2), Y * 0.03, Z * 0.012, 'pallet2')
    for sx in (-1, 1):
        for yy in (-4.2, -1.4, 1.4, 4.2):
            a = V((sx * (W + 0.05), yy, 0.56)); b = V((sx * (W + 0.94), yy, 0.02)); nlink = 9
            for i in range(nlink):
                q0 = a + (b - a) * (i / nlink); q1 = a + (b - a) * ((i + 1.15) / nlink); p.bar(q0, q1, 0.016 if i % 2 else 0.011, 'chain', 5)
            p.turn(b - Z * 0.02, Z, [(0.07, 0), (0.07, 0.025), (0.03, 0.03)], 'chain', 8)
    p.rod([(W + 0.03, 4.4, 0.5), (W + 0.25, 4.5, 0.12), (W + 0.9, 4.9, 0.03), (W + 1.6, 5.6, 0.03), (W + 1.9, 6.4, 0.03)], 0.025, 'rubber', 6)
    p.box3((W + 1.9, 6.6, 0.25), X * 0.2, Y * 0.15, Z * 0.25, 'box_y'); p.box3((W + 1.9, 6.6, 0.51), X * 0.21, Y * 0.16, Z * 0.012, 'pallet2')
    # ---- painted on the side: the flag, the name; the welcome sign on its posts over the window
    fy, fz, fw, fh = 0.2, 1.9, 0.62, 0.36
    for i in range(13): p.box3((W + 0.006, fy, fz + fh / 2 - (i + 0.5) * fh / 13), X * 0.003, Y * fw / 2, Z * fh / 26, 'flagr' if i % 2 == 0 else 'flagw')
    p.box3((W + 0.008, fy - fw / 2 + fw * 0.2, fz + fh / 2 - fh * 7 / 26), X * 0.004, Y * fw * 0.2, Z * fh * 7 / 26, 'flagb')
    for r_ in range(5):
        for c_ in range(6): p.box3((W + 0.011, fy - fw / 2 + fw * (0.035 + c_ * 0.066), fz + fh / 2 - fh * (0.05 + r_ * 0.1)), X * 0.002, Y * 0.007, Z * 0.007, 'flagw')
    p.text('MOBILE  QUARANTINE  FACILITY', (W + 0.008, yc + 0.1, 1.3), Y, Z, 0.13, 'navy', 0.0)
    p.box3((W + 0.3, yc, Z1 + 0.33), X * 0.012, Y * 1.2, Z * 0.21, 'sign')
    for (c, e) in (((W + 0.3, yc, Z1 + 0.55), (0.02, 1.22, 0.014)), ((W + 0.3, yc, Z1 + 0.11), (0.02, 1.22, 0.014)), ((W + 0.3, yc - 1.21, Z1 + 0.33), (0.02, 0.014, 0.23)), ((W + 0.3, yc + 1.21, Z1 + 0.33), (0.02, 0.014, 0.23))): p.box3(c, X * e[0], Y * e[1], Z * e[2], 'navy')
    p.text('HORNET + 3', (W + 0.314, yc, Z1 + 0.33), Y, Z, 0.27, 'navy', 0.0)
    for dy in (-1.0, 1.0): m.bar((W + 0.28, yc + dy, ZS + 0.2), (W + 0.28, yc + dy, Z1 + 0.14), 0.016, 'seamc', 6); m.bar((W - 0.1, yc + dy, ZS + 0.32), (W + 0.28, yc + dy, ZS + 0.32), 0.014, 'seamc', 6)
    return [m, p]


if __name__ == '__main__':
    pieces = build()
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    if PREVIEW:
        out = sys.argv[-1]; objs = [q.obj() for q in pieces]; sc = K.scene
        for nm in ('alu', 'alu2'):
            b = MAT[nm].node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0.9; b.inputs['Roughness'].default_value = 0.28
        bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.01)); pl = bpy.context.object
        pm = bpy.data.materials.new('deck'); pm.use_nodes = True; pm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.1, 0.11, 0.12, 1); pl.data.materials.append(pm)
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), 0, math.radians(125)); sc.collection.objects.link(sun)
        sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.7, 0.9, 1)
        sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = int(os.environ.get('SAMPLES', 12)); sc.render.resolution_x, sc.render.resolution_y = 900, 560; sc.view_settings.view_transform = 'Standard'
        try: sc.cycles.use_denoising = True
        except Exception: pass
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens_unit = 'FOV'
        for s in 'player:4.7,0.3,1.6:1.3,-2.5,1.8:70;side:9,-1,2.2:0,-0.5,1.5:60;win:3.2,-2.5,1.8:1.3,-2.5,1.9:60;end:5,-9,3.5:0,-3,1.5:60'.split(';'):
            name, a, b, fov = s.split(':'); a = V([float(v) for v in a.split(',')]); b = V([float(v) for v in b.split(',')]); cam.data.angle = math.radians(float(fov))
            cam.location = a; cam.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()
            sc.render.filepath = os.path.join(out, f'mqf_{name}.png'); bpy.ops.render.render(write_still=True); print('rendered', sc.render.filepath, flush=True)
        sys.exit(0)
    K.bake_export(pieces, OUT, {'m': 2048, 'p': 1024}, samples=24, ao_strength=0.6, saturation=1.05, gain=1.0)
