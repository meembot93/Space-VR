# Things Neil and Buzz carried and left at Tranquility Base (ch27, js/chapters/era3_a11_moonwalk.js), built with the
# hard-surface kit (one mesh, one material each). Blender x = game x, y = game -z, z up; real sizes in metres.
#   plss.glb          the backpack (life support) with the oxygen pack on top, straps, hose stubs and the aerial.
#                     Origin: the middle of its front face (the side against the astronaut's back)
#   tv_camera.glb     the black-and-white TV camera on its tripod, looking along -y (game +z), its cable on the ground
#   swc.glb           the solar wind sheet: a pole with a roller at the top and the foil hanging from it (faces -y)
#   moon_packet.glb   the little white pouch for the fallen, open on the dust: the Apollo 1 patch, two Soviet medals
#                     (Gagarin, Komarov), a gold olive branch and the small silicon disc of messages
#   moon_scoop.glb    the long-handled scoop, lying along +y, origin at the middle of the handle (where a hand grips)
#   moon_tongs.glb    the tongs, the same way
#   rock_box.glb      the sample return box, lid open
#   lm_plaque.glb     the stainless plate on the ladder leg, bent round the strut, with its frame and bolts (the
#                     words are the game's own quad, set on its face: 0.30 x 0.20, facing -y)
#   lm_hatch.glb      Eagle's forward hatch standing open: the dark doorway with its sill and the door swung in
#   mesa.glb          the equipment tray that swings down beside the ladder when Neil pulls the ring (drawn lowered:
#                     it reaches out along -y from its hinge at the origin; the game folds it up against the stage),
#                     with the TV camera on it looking at the ladder (+x), the two rock boxes and a tool rack
#   python3 -I tools/blender/moonwalk_props.py     (writes models/era3/craft/*.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # (loads mathutils)
from mathutils import Matrix, Vector
from kit import Kit, reset

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'era3', 'craft')
PAL = {
    'white':  ((0.90, 0.90, 0.87), 0.7, 0.0),
    'white2': ((0.76, 0.76, 0.73), 0.75, 0.0),
    'beta':   ((0.84, 0.83, 0.78), 0.9, 0.0),      # beta cloth
    'black':  ((0.04, 0.04, 0.045), 0.6, 0.1),
    'dark':   ((0.14, 0.14, 0.15), 0.5, 0.5),
    'grey':   ((0.45, 0.46, 0.47), 0.55, 0.4),
    'silver': ((0.82, 0.83, 0.85), 0.25, 1.0),
    'steel':  ((0.66, 0.66, 0.64), 0.32, 1.0),
    'alu':    ((0.72, 0.72, 0.70), 0.42, 0.9),
    'foilal': ((0.88, 0.88, 0.86), 0.2, 1.0),      # the solar wind foil
    'gold':   ((0.95, 0.72, 0.25), 0.2, 1.0),
    'red':    ((0.72, 0.10, 0.08), 0.6, 0.0),
    'blue':   ((0.06, 0.12, 0.40), 0.6, 0.0),
    'orange': ((0.88, 0.45, 0.10), 0.6, 0.0),
    'glass':  ((0.03, 0.04, 0.06), 0.05, 0.0),
    'cabin':  ((0.20, 0.21, 0.20), 0.6, 0.3),
    'glow':   ((0.55, 0.50, 0.36), 0.9, 0.0),      # lit instrument faces deep inside the cabin
    'hose':   ((0.20, 0.25, 0.55), 0.6, 0.0),
    'hose2':  ((0.65, 0.12, 0.10), 0.6, 0.0),
}


def new():
    reset(); return Kit(PAL)


def rod(k, a, b, r, color, segs=8, cap=False):
    a, b = Vector(a), Vector(b); d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    k.tube(Matrix.Translation(a) @ rot, r, d.length, color, segs=segs, cap=cap)


def save(k, name):
    tris = k.export(os.path.join(OUT, name + '.glb'))
    print(f'MODEL {name}: {tris} triangles')


# ---- the backpack ----
k = new()
k.box((0, 0.13, 0.0), (0.5, 0.25, 0.66), 'beta', bevel=0.04)                     # the pack in its cloth cover
k.box((0, 0.12, 0.43), (0.46, 0.22, 0.2), 'beta', bevel=0.035)                   # the oxygen purge pack on top
k.box((0, 0.135, 0.31), (0.44, 0.2, 0.03), 'white2')                             # the seam between them
for s in (-1, 1):
    k.box((s * 0.2, -0.005, 0.1), (0.05, 0.012, 0.5), 'white2')                  # shoulder straps
    k.box((s * 0.255, 0.1, -0.12), (0.02, 0.12, 0.2), 'grey', bevel=0.004)       # side fittings
    rod(k, (s * 0.2, 0.02, -0.3), (s * 0.24, -0.1, -0.2), 0.02, 'hose' if s < 0 else 'hose2', 8)   # hose stubs toward the chest
k.box((0, 0.262, 0.05), (0.3, 0.012, 0.36), 'white2', bevel=0.003)               # the back plate
k.box((0.12, 0.27, 0.2), (0.1, 0.012, 0.06), 'red')                              # a label
k.box((-0.14, 0.13, 0.545), (0.05, 0.05, 0.03), 'grey')                          # aerial mount
rod(k, (-0.14, 0.13, 0.55), (-0.15, 0.14, 0.92), 0.004, 'steel', 5)              # the aerial
k.box((0.17, 0.02, 0.43), (0.06, 0.05, 0.08), 'red', bevel=0.006)                # the purge valve's red handle
save(k, 'plss')

# ---- the TV camera on its tripod ----
k = new()
Hc = 1.05
for i in range(3):
    a = math.pi / 2 + i * 2.094
    rod(k, (0, 0, Hc - 0.08), (math.cos(a) * 0.45, math.sin(a) * 0.45, 0.0), 0.011, 'alu', 6)
    k.tube(Matrix.Translation((math.cos(a) * 0.45, math.sin(a) * 0.45, 0.0)), 0.025, 0.012, 'grey', segs=8)
rod(k, (0, 0, Hc - 0.12), (0, 0, Hc), 0.02, 'alu', 8)
k.box((0, 0, Hc + 0.005), (0.07, 0.07, 0.02), 'grey')
k.box((0, -0.03, Hc + 0.095), (0.17, 0.33, 0.16), 'silver', bevel=0.012)         # the camera (silver, to stay cool)
k.box((0, -0.03, Hc + 0.18), (0.12, 0.2, 0.012), 'white2')                       # its top plate
k.tube(Matrix.Translation((0, -0.195, Hc + 0.095)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.05, 0.09, 'dark', segs=20)   # the lens
k.tube(Matrix.Translation((0, -0.287, Hc + 0.095)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.042, 0.004, 'glass', segs=20)
rod(k, (0.0, 0.14, Hc + 0.06), (0.0, 0.3, Hc - 0.05), 0.012, 'dark', 6)          # the handle
pts = [(0.0, 0.13, Hc + 0.03), (0.02, 0.2, 0.6), (0.06, 0.32, 0.02), (0.3, 0.9, 0.012), (0.2, 1.6, 0.012), (0.5, 2.4, 0.012)]
for a, b in zip(pts, pts[1:]): rod(k, a, b, 0.008, 'white', 5)                   # the cable, back toward the lander
save(k, 'tv_camera')

# ---- the solar wind sheet ----
k = new()
rod(k, (0, 0, -0.25), (0, 0, 1.52), 0.013, 'alu', 8)
rod(k, (-0.17, 0, 1.5), (0.17, 0, 1.5), 0.017, 'grey', 8, cap=True)              # the roller
for j in range(10):                                                              # the foil, hanging with a slight curl
    z1, z0 = 1.49 - j * 0.138, 1.49 - (j + 1) * 0.138
    y1, y0 = -0.02 - 0.012 * math.sin(j * 0.9), -0.02 - 0.012 * math.sin((j + 1) * 0.9)
    vs = [k.bm.verts.new(p) for p in ((-0.15, y0, z0), (0.15, y0, z0), (0.15, y1, z1), (-0.15, y1, z1))]
    f = k.bm.faces.new(vs); f[k.col] = k.ci('foilal')
    vs2 = [k.bm.verts.new(v.co + Vector((0, 0.002, 0))) for v in reversed(vs)]
    f2 = k.bm.faces.new(vs2); f2[k.col] = k.ci('foilal')
rod(k, (-0.16, -0.03, 0.11), (0.16, -0.03, 0.11), 0.008, 'grey', 6, cap=True)    # the weight bar at the bottom
save(k, 'swc')

# ---- the packet for the fallen ----
k = new()
k.box((0, 0, 0.006), (0.2, 0.14, 0.012), 'beta', bevel=0.004)                    # the pouch, laid open
k.box((0, 0.085, 0.01), (0.2, 0.05, 0.006), 'white2', rot=(0.5, 0, 0))           # its flap
k.tube(Matrix.Translation((-0.055, 0.0, 0.012)), 0.036, 0.004, 'white', segs=24)  # the Apollo 1 patch
k.tube(Matrix.Translation((-0.055, 0.0, 0.0162)), 0.032, 0.001, 'blue', segs=24)
k.tube(Matrix.Translation((-0.055, 0.0, 0.0173)), 0.02, 0.001, 'orange', segs=20)
k.box((-0.055, -0.008, 0.0185), (0.03, 0.006, 0.001), 'white')
for (x, y, c) in ((0.035, 0.03, 'gold'), (0.075, -0.02, 'gold')):                # the two medals on their ribbons
    k.tube(Matrix.Translation((x, y, 0.012)), 0.019, 0.003, c, segs=20)
    k.tube(Matrix.Translation((x, y, 0.015)), 0.013, 0.0012, 'steel', segs=16)
    k.box((x, y + 0.028, 0.0125), (0.022, 0.026, 0.002), 'red')
rod(k, (-0.01, -0.05, 0.016), (0.075, -0.055, 0.016), 0.0018, 'gold', 5)         # the olive branch
for i in range(7):
    x = 0.0 + i * 0.011
    k.box((x, -0.05 - 0.0006 * i + (0.008 if i % 2 else -0.008), 0.016), (0.012, 0.005, 0.0016), 'gold', rot=(0, 0, 0.7 if i % 2 else -0.7))
k.tube(Matrix.Translation((0.0, -0.02, 0.012)), 0.019, 0.0016, 'silver', segs=20)  # the silicon disc
save(k, 'moon_packet')

# ---- the scoop and the tongs ----
k = new()
rod(k, (0, -0.42, 0), (0, 0.36, 0), 0.011, 'alu', 8, cap=True)
k.box((0, -0.36, 0), (0.03, 0.14, 0.03), 'grey', bevel=0.006)                    # the grip
k.box((0, 0.44, -0.012), (0.1, 0.16, 0.006), 'steel')                            # the scoop's pan
for s in (-1, 1): k.box((s * 0.05, 0.44, 0.008), (0.006, 0.16, 0.045), 'steel')
k.box((0, 0.365, 0.008), (0.1, 0.006, 0.045), 'steel')
save(k, 'moon_scoop')
k = new()
for s in (-1, 1):
    rod(k, (s * 0.012, -0.3, 0), (s * 0.03, 0.3, 0), 0.006, 'alu', 6, cap=True)
    rod(k, (s * 0.03, 0.3, 0), (s * 0.006, 0.4, 0), 0.006, 'steel', 6, cap=True)
k.box((0, -0.32, 0), (0.1, 0.03, 0.03), 'grey', bevel=0.006)                     # the T handle
save(k, 'moon_tongs')

# ---- the rock box ----
k = new()
k.box((0, 0, 0.1), (0.48, 0.27, 0.2), 'alu', bevel=0.01)
k.box((0, 0, 0.195), (0.42, 0.21, 0.012), 'dark')                                # the open top (its dark inside)
k.box((0, 0.2, 0.3), (0.48, 0.03, 0.27), 'alu', rot=(-0.35, 0, 0), bevel=0.008)  # the lid, standing open
for s in (-1, 1): k.box((s * 0.245, 0, 0.12), (0.012, 0.1, 0.03), 'steel')       # handles
k.box((0, -0.138, 0.14), (0.12, 0.008, 0.03), 'steel')                           # the latch
save(k, 'rock_box')

# ---- the plaque on the ladder leg ----
k = new()
PW, PH = 0.30, 0.20
k.box((0, 0.006, 0), (PW + 0.03, 0.01, PH + 0.03), 'steel', bevel=0.003)         # the plate
k.box((0, 0.0, 0), (PW + 0.008, 0.004, PH + 0.008), 'silver')                    # its polished face (the words go on this)
for sx in (-1, 1):
    for sz in (-1, 1): k.tube(Matrix.Translation((sx * (PW / 2 + 0.006), -0.002, sz * (PH / 2 + 0.006))) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.005, 0.004, 'grey', segs=8)
for sz in (-0.07, 0.07):                                                         # the clamps round the strut behind it
    k.box((0, 0.05, sz), (0.12, 0.09, 0.02), 'grey', bevel=0.004)
save(k, 'lm_plaque')

# ---- the open hatch ----
k = new()
HW = 0.82
k.box((0, 0.02, 0), (HW + 0.14, 0.03, HW + 0.14), 'black')                       # the blanket round the doorway
k.box((0, 0.0, 0), (HW, 0.02, HW), 'glass')                                      # the dark inside
k.box((0, 0.012, 0.02), (HW * 0.5, 0.004, HW * 0.2), 'glow')                     # a hint of lit panels deep inside
k.box((0, 0.012, -0.22), (HW * 0.75, 0.004, 0.1), 'cabin')                       # the floor inside catching a little light
k.box((0, -0.02, -HW / 2 - 0.02), (HW + 0.06, 0.07, 0.04), 'grey', bevel=0.006)  # the sill
k.box((HW / 2 - 0.02, 0.012, 0), (0.06, 0.006, HW * 0.96), 'cabin', rot=(0, 0, 0.5))   # the door, swung in to one side
save(k, 'lm_hatch')

# ---- the equipment tray (MESA) ----
k = new()
k.box((0, -0.52, -0.03), (0.95, 1.04, 0.05), 'alu', bevel=0.006)                 # the pallet
k.box((0, -0.52, -0.062), (0.99, 1.08, 0.02), 'foilal')                          # its insulation blanket underneath (the side you see folded up)
for (x, y) in ((-0.2, -0.3), (-0.2, -0.72)):                                    # the two rock boxes
    k.box((x, y, 0.1), (0.48, 0.3, 0.2), 'alu', bevel=0.01); k.box((x, y - 0.153, 0.13), (0.12, 0.008, 0.03), 'steel')
k.box((0.3, -0.2, 0.06), (0.2, 0.26, 0.12), 'beta', bevel=0.02)                  # a bag of tools
for i in range(3): rod(k, (0.42, -0.1 - i * 0.05, 0.02), (0.42, -0.1 - i * 0.05, 0.36), 0.008, 'alu', 6, cap=True)   # handles standing in the rack
k.box((0.28, -0.82, 0.02), (0.16, 0.2, 0.04), 'grey')                            # the camera's mount
k.box((0.28, -0.82, 0.12), (0.33, 0.17, 0.16), 'silver', bevel=0.012)            # the TV camera, looking at the ladder
k.tube(Matrix.Translation((0.445, -0.82, 0.12)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.05, 0.09, 'dark', segs=20)
k.tube(Matrix.Translation((0.537, -0.82, 0.12)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), 0.042, 0.004, 'glass', segs=20)
for s in (-1, 1): rod(k, (s * 0.44, -0.02, -0.03), (s * 0.44, -0.6, 0.55), 0.006, 'steel', 5)   # the straps that lower it
save(k, 'mesa')
