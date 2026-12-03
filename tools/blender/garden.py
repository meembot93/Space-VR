# The garden where the Space Race ends (ch35 scene 'garden', js/era3/garden.js): Wernher von Braun's back garden near
# Washington on a July night in 1975, modelled and LIT in Blender (litkit.py): the windows, the open garden doors, the
# string of bulbs over the terrace, the lantern on the table between the chairs, two lamp posts and a low Moon.
# Game coordinates: you stand on the lawn at the origin looking north (-z); the house is behind you (its back wall z = 13).
#   lawn      the mown lawn inside the hedges and fence, with the pools of light on it, stepping stones, flower beds
#   house     the brick house's garden front: two floors of sash windows (lit rooms behind curtains), open French doors,
#             shutters, cornice, roof, chimneys, downpipes, the porch lantern, ivy
#   terrace   the flagstone terrace: steps, planters, pots, the table (radio, pitcher, glasses, a model Saturn V, the
#             newspaper), chairs, the kettle grill, the posts and the string of bulbs
#   near      what stands on the lawn round you: the two garden armchairs and the children's rug (picnic basket, flask,
#             cups, a book of star charts), the little table with the lantern, the telescope on its tripod with its case,
#             the red wagon and ball, the bench, the bird bath, the wheelbarrow and watering can, croquet hoops
#   edge      the clipped hedges, the picket fence and gate, the lamp posts, the shed, the trellis with roses
#   python3 -I tools/blender/garden.py               writes models/sets/garden.glb
#   python3 -I tools/blender/garden.py preview dir   quick renders from where you stand (no bake)
import math, os, random, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy
from mathutils import Matrix, Vector
import litkit as LK
from litkit import Set, paint, glow, planks, T, RX, RY, RZ, M, MAT, srgb

OUT = os.environ.get('OUT') or os.path.join(HERE, '..', '..', 'models', 'sets', 'garden.glb')
LK.start()
rnd = random.Random(1975)
rad = math.radians

# where things stand (the same numbers as js/era3/garden.js)
CHAIRS = [dict(x=-1.5, z=-2.4, yaw=2.498), dict(x=1.5, z=-2.5, yaw=-2.498)]     # von Braun's, Maria's (yaw: the way the sitter faces)
SIDE = (-0.05, -2.75)             # the little table with the lantern between them
RUG = (0.3, -4.1)
SCOPE = (-3.0, -3.3)
HOUSE_Z = 13.0; TER_Z = 8.4; TER_Y = 0.16
LIGHTS = []

# ---------------- materials ----------------
m_ = M('grass'); c_ = m_.mix(m_.rgb(srgb(0x35602a)), m_.rgb(srgb(0x2a4f22)), m_.ramp(m_.wave(0.42, 'X', 0.6, 2).outputs['Fac'], [(0.45, 0), (0.55, 1)]))
c_ = m_.mix(c_, m_.noise(30, 4, 0.7).outputs['Fac'], 0.35, 'OVERLAY'); c_ = m_.mix(c_, m_.rgb(srgb(0x4a6a30)), m_.ramp(m_.noise(0.5, 5).outputs['Fac'], [(0.55, 0), (0.8, 0.5)])); m_.out(c_, 0.95)
m_ = M('brick'); b_ = m_.brick(srgb(0x8a4a38), srgb(0x7a3c2e), srgb(0xb8b0a0), 0.075, 0.22, 0.01); m_.out(m_.mix(b_.outputs['Color'], m_.noise(4, 5).outputs['Fac'], 0.3, 'OVERLAY'), 0.9)
m_ = M('flag'); b_ = m_.brick(srgb(0x9a968a), srgb(0x858276), srgb(0x4a4a44), 0.6, 0.9, 0.02, vec=m_.obj()); m_.out(m_.mix(b_.outputs['Color'], m_.noise(5, 5).outputs['Fac'], 0.3, 'OVERLAY'), 0.9)
m_ = M('roof'); b_ = m_.brick(srgb(0x3c3a3c), srgb(0x444246), srgb(0x1c1c1e), 0.22, 0.3, 0.012); m_.out(m_.mix(b_.outputs['Color'], m_.noise(3, 4).outputs['Fac'], 0.25, 'OVERLAY'), 0.85)
m_ = M('tartan'); b_ = m_.brick(srgb(0x8a1c22), srgb(0x1e3c2a), srgb(0xd8c890), 0.16, 0.16, 0.012, vec=m_.obj()); m_.out(m_.mix(b_.outputs['Color'], m_.noise(60, 2).outputs['Fac'], 0.2, 'OVERLAY'), 0.95)
planks('deck', 0x8a6a48, 0x7a5c3e, 0.1, 1.4, 0x2a2018)
paint('white', 0xe9e6dc, 0.06, 0.12); paint('trim', 0xdedacd, 0.05, 0.1); paint('wood', 0x7a5a3a, 0.2, 0.1, 7); paint('wood2', 0x5e4630, 0.2, 0.1, 7); paint('shutter', 0x24382a, 0.1)
paint('iron', 0x202224, 0.08); paint('steel', 0xa8acae, 0.08); paint('stone', 0xa29e92, 0.2, 0.3, 5); paint('soil', 0x33281e, 0.25); paint('terra', 0xa85e3c, 0.15, 0.15)
paint('leaf', 0x2c4f26, 0.5, 0, 12, 0.3); paint('leaf2', 0x3a6230, 0.5, 0, 14, 0.3); paint('hedge', 0x244422, 0.55, 0, 16, 0.35); paint('ivy', 0x2a4a26, 0.5, 0, 20, 0.3)
paint('red', 0xb02a22, 0.08); paint('redw', 0xc0261c, 0.06, 0.1); paint('yellow', 0xe0b83a, 0.1); paint('pink', 0xd9708a, 0.1); paint('violet', 0x8a58b8, 0.1); paint('cream', 0xefe6c8, 0.08)
paint('orange', 0xd96a1c, 0.08); paint('black', 0x101112, 0.05); paint('rubber', 0x18181a, 0.1); paint('glassk', 0x1a2630, 0.05, 0, 2.5, 0); paint('curtain', 0xc9b48a, 0.15, 0, 9)
paint('paper', 0xe6e2d4, 0.08); paint('ink', 0x30302e, 0.1); paint('wicker', 0xa8844e, 0.3, 0, 40); paint('blue', 0x2c4c8c, 0.08); paint('tin', 0x8fa096, 0.12, 0.2); paint('cloth', 0xe4dcc4, 0.1, 0, 9)
paint('rocketw', 0xeeeeea, 0.03, 0, 2.5, 0); paint('rocketb', 0x161618, 0.03, 0, 2.5, 0); paint('brass', 0xb08a3a, 0.1); paint('radio', 0x5a3c26, 0.12, 0, 9); paint('water', 0x2a4050, 0.1, 0, 3)
glow('win', 0xffd89a, 1.6); glow('win2', 0xffc878, 1.1); glow('door', 0xffe0a8, 2.4); glow('bulb', 0xffd27a, 14.0); glow('flame', 0xffb85a, 22.0); glow('lampg', 0xffe6b4, 12.0); glow('dial', 0xffe8a0, 1.5)


class G(Set):
    """a Set with a few garden-sized helpers; at(x, z, yaw) moves the piece's working frame"""
    def at(self, x, z, yaw=0.0, y=0.0): self.m = T(x, y, z) @ RY(yaw); return self
    def b(self, c, s, mat, rot=None, bevel=0.0): self.box(c, s, mat, rot=rot, bevel=bevel)
    def leg(self, a, b, r, mat, segs=6): self.bar(a, b, r, mat, segs)
    def ball(self, c, r, mat, segs=8, sq=(1, 1, 1)):
        prof = [(r * math.sin(math.pi * i / 5), -r * math.cos(math.pi * i / 5) * sq[1]) for i in range(6)]
        self.turn(c, (0, 1, 0), prof, mat, segs)
    def bush(self, c, r, mat, n=5, seed=1):
        q = random.Random(seed)
        for i in range(n):
            self.ball((c[0] + (q.random() - 0.5) * r, c[1] + q.random() * r * 0.35, c[2] + (q.random() - 0.5) * r), r * (0.55 + q.random() * 0.35), mat, 7)
    def flowers(self, x0, x1, z0, z1, n, seed=1, y=0.0):
        q = random.Random(seed)
        for i in range(n):
            x, z, h = x0 + q.random() * (x1 - x0), z0 + q.random() * (z1 - z0), 0.22 + q.random() * 0.4
            self.bar((x, y, z), (x + (q.random() - 0.5) * 0.06, y + h, z + (q.random() - 0.5) * 0.06), 0.006, 'leaf2', 3)
            col = ('red', 'yellow', 'pink', 'violet', 'cream', 'orange')[q.randrange(6)]
            self.turn((x, y + h, z), (q.random() - 0.5, 1, q.random() - 0.5), [(0.0, 0.0), (0.045 + q.random() * 0.03, 0.02), (0.02, 0.045), (0.0, 0.04)], [col, col, 'yellow'], 6)
            if i % 2 == 0: self.ball((x + 0.05, y + h * 0.35, z), 0.07, 'leaf', 5, (1, 0.5, 1))


# =============================== the lawn ===============================
lawn = G('lawn')
N = 26
for i in range(N):
    for j in range(N):
        x0, x1 = -13.6 + 27.2 * i / N, -13.6 + 27.2 * (i + 1) / N; z0, z1 = -12.6 + 25.7 * j / N, -12.6 + 25.7 * (j + 1) / N
        lawn.quad([(x0, 0, z0), (x0, 0, z1), (x1, 0, z1), (x1, 0, z0)], 'grass', face=((x0 + x1) / 2, 5, (z0 + z1) / 2))
# stepping stones from the terrace round the east side to the gate
PATH = [(4.2, 7.6), (4.9, 6.6), (5.7, 5.6), (6.5, 4.5), (7.2, 3.4), (7.8, 2.2), (8.3, 1.0), (8.7, -0.3), (8.9, -1.6), (9.0, -2.9), (9.0, -4.2), (9.0, -5.5), (9.0, -6.8), (9.0, -8.1), (9.0, -9.4), (9.0, -10.7), (9.0, -11.8)]
for i, (x, z) in enumerate(PATH):
    lawn.turn((x + (rnd.random() - 0.5) * 0.12, 0.0, z), (0, 1, 0), [(0.0, 0.035), (0.3 + rnd.random() * 0.08, 0.035), (0.36 + rnd.random() * 0.06, 0.0)], 'stone', 9)
# flower beds along both hedges and under the house wall: dug soil with an edging of stones, crowded with flowers
for sx in (-1, 1):
    lawn.b((sx * 12.2, 0.05, -1.0), (1.3, 0.1, 19.0), 'soil')
    lawn.flowers(sx * 12.2 - 0.55, sx * 12.2 + 0.55, -10.2, 8.2, 150, seed=3 + sx)
    for i in range(48): lawn.ball((sx * 11.5, 0.03, -10.4 + i * 0.4), 0.11, 'stone', 5, (1, 0.6, 1))
for (x0, x1) in ((-12.5, -6.2), (6.2, 12.5)):
    lawn.b(((x0 + x1) / 2, 0.05, 12.3), (x1 - x0, 0.1, 1.2), 'soil'); lawn.flowers(x0 + 0.2, x1 - 0.2, 11.85, 12.75, 60, seed=int(x0))
    for i in range(4): lawn.bush(((x0 + x1) / 2 - 2.2 + i * 1.5, 0.45, 12.5), 0.6, 'leaf' if i % 2 else 'leaf2', 5, seed=i + int(x0))
# croquet hoops and the winning post left out on the grass
for i, (x, z, yw) in enumerate(((3.4, 3.6, 0.3), (-4.2, 4.8, 1.2), (-6.4, -1.5, 0.1), (4.8, -7.5, 0.8))):
    lawn.at(x, z, yw); lawn.tube([(-0.09, 0, 0), (-0.09, 0.26, 0), (0.09, 0.26, 0), (0.09, 0, 0)], 0.007, 'white', 5)
lawn.at(-5.0, 2.2); lawn.leg((0, 0, 0), (0, 0.5, 0), 0.015, 'white'); lawn.b((0, 0.42, 0), (0.035, 0.06, 0.035), 'red'); lawn.b((0, 0.34, 0), (0.035, 0.06, 0.035), 'blue')
lawn.ball((-4.6, 0.045, 2.6), 0.045, 'red'); lawn.ball((3.1, 0.045, 3.9), 0.045, 'yellow')
lawn.at(0, 0)

# =============================== the house ===============================
house = G('house')
W2, H1, H2 = 8.5, 3.3, 6.4          # half width, the floor between, the eaves
def window(x, y0, w, h, lit='win', shutters=True):
    """a sash window cut into the wall's face: recess, sill, lintel, frame, glazing bars, the lit room behind curtains"""
    z = HOUSE_Z
    house.b((x, y0 + h / 2, z + 0.16), (w, h, 0.02), lit)
    for sx in (-1, 1):
        house.b((x + sx * (w / 2 - 0.16), y0 + h / 2, z + 0.13), (0.34, h, 0.02), 'curtain')                # curtains drawn back
        house.b((x + sx * w / 2, y0 + h / 2, z + 0.07), (0.07, h + 0.1, 0.16), 'trim')
        if shutters:
            house.b((x + sx * (w / 2 + 0.3), y0 + h / 2, z - 0.03), (0.52, h + 0.06, 0.05), 'shutter', bevel=0.008)
            for k in range(9): house.b((x + sx * (w / 2 + 0.3), y0 + 0.12 + k * (h - 0.2) / 8, z - 0.058), (0.42, 0.035, 0.012), 'wood2')
    house.b((x, y0 + h + 0.05, z + 0.07), (w + 0.14, 0.1, 0.18), 'trim'); house.b((x, y0 - 0.04, z + 0.03), (w + 0.24, 0.08, 0.26), 'trim', bevel=0.01)
    house.b((x, y0 + h / 2, z + 0.1), (w, 0.06, 0.05), 'trim')                                              # the meeting rail
    for k in (-1, 0, 1):
        if k: house.b((x + k * w / 3 / 1.0 * 0.5, y0 + h / 2, z + 0.105), (0.025, h, 0.03), 'trim')
    for yy in (0.25, 0.75): house.b((x, y0 + h * yy, z + 0.105), (w, 0.025, 0.03), 'trim')
    # the wall round the opening (the face is built in strips by wall() below)
WINS = [(-6.2, 1.0, 1.1, 1.7, 'win'), (-3.3, 1.0, 1.1, 1.7, 'win2'), (3.3, 1.0, 1.1, 1.7, 'win'), (6.2, 1.0, 1.1, 1.7, 'win2'),
        (-6.2, 4.1, 1.1, 1.6, 'win2'), (-3.3, 4.1, 1.1, 1.6, 'win'), (0.0, 4.1, 1.1, 1.6, 'win2'), (3.3, 4.1, 1.1, 1.6, 'win2'), (6.2, 4.1, 1.1, 1.6, 'win')]
DOOR = (0.0, TER_Y, 1.9, 2.5)
holes = [(x - w / 2, x + w / 2, y, y + h) for x, y, w, h, _ in WINS] + [(DOOR[0] - DOOR[2] / 2, DOOR[0] + DOOR[2] / 2, 0.0, DOOR[1] + DOOR[3])]
# the brick face in a grid of strips that leaves the openings clear
xs = sorted({-W2, W2} | {a for h in holes for a in h[:2]}); ys = sorted({0.0, H2} | {a for h in holes for a in h[2:]})
for i in range(len(xs) - 1):
    for j in range(len(ys) - 1):
        cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
        if any(h[0] < cx < h[1] and h[2] < cy < h[3] for h in holes): continue
        house.quad([(xs[i], ys[j], HOUSE_Z), (xs[i + 1], ys[j], HOUSE_Z), (xs[i + 1], ys[j + 1], HOUSE_Z), (xs[i], ys[j + 1], HOUSE_Z)], 'brick', face=(cx, cy, 0))
for x, y, w, h, lit in WINS: window(x, y, w, h, lit)
# the garden doors standing open, the bright room inside (floor, a rug's edge, a lamp), the stone surround and fanlight
dx, dy, dw, dh = DOOR
house.b((dx, dy + dh / 2, HOUSE_Z + 1.6), (dw + 1.2, dh + 0.3, 0.02), 'door')
house.b((dx, dy + 0.01, HOUSE_Z + 0.8), (dw, 0.02, 1.6), 'deck')
for sx in (-1, 1):
    house.b((dx + sx * (dw / 2 + 0.3), dy + dh / 2 + 0.15, HOUSE_Z + 0.8), (0.02, dh + 0.3, 1.6), 'cream'); house.b((dx + sx * (dw / 2 + 0.11), dy + dh / 2, HOUSE_Z - 0.02), (0.22, dh + 0.1, 0.12), 'trim', bevel=0.01)
    lm = T(dx + sx * dw / 2, dy, HOUSE_Z - 0.02) @ RY(-sx * 1.85)                               # a door leaf, folded back against the wall
    house.box(None, (0.9, dh, 0.045), 'white', m=lm @ T(sx * 0.45, dh / 2, 0))
    for k in range(4): house.box(None, (0.62, 0.42, 0.01), 'win2', m=lm @ T(sx * 0.45, 0.42 + k * 0.56, 0.026))
    house.box(None, (0.02, 0.1, 0.06), 'brass', m=lm @ T(sx * 0.82, 1.05, 0.05))
house.b((dx, dy + dh + 0.12, HOUSE_Z - 0.03), (dw + 0.7, 0.24, 0.16), 'trim', bevel=0.012); house.b((dx, dy + dh + 0.3, HOUSE_Z - 0.06), (dw + 0.95, 0.1, 0.26), 'trim', bevel=0.01)
house.b((dx, dy + dh * 0.5, HOUSE_Z + 0.14), (0.05, dh, 0.05), 'trim')
LIGHTS.append(dict(kind='POINT', at=(0, 2.1, HOUSE_Z + 0.8), power=110, color=(1.0, 0.8, 0.55), r=0.35))
# plinth, the band between the floors, cornice with dentils, corner quoins
house.b((0, 0.2, HOUSE_Z - 0.04), (2 * W2 + 0.1, 0.4, 0.1), 'stone'); house.b((0, H1 + 0.25, HOUSE_Z - 0.03), (2 * W2, 0.16, 0.07), 'trim'); house.b((0, H2 - 0.12, HOUSE_Z - 0.1), (2 * W2 + 0.3, 0.26, 0.24), 'trim', bevel=0.02)
for i in range(56): house.b((-W2 + 0.15 + i * 0.305, H2 - 0.3, HOUSE_Z - 0.08), (0.14, 0.1, 0.1), 'trim')
for sx in (-1, 1):
    for k in range(14): house.b((sx * (W2 - 0.14 - (k % 2) * 0.07), 0.6 + k * 0.42, HOUSE_Z - 0.025), (0.3 + (k % 2) * 0.14, 0.3, 0.05), 'stone')
    house.quad([(sx * W2, 0, HOUSE_Z), (sx * W2, 0, HOUSE_Z + 9), (sx * W2, H2, HOUSE_Z + 9), (sx * W2, H2, HOUSE_Z)], 'brick', face=(sx * 30, 3, HOUSE_Z + 4))
    # downpipe and its hopper
    house.leg((sx * (W2 - 0.5), 0.1, HOUSE_Z - 0.09), (sx * (W2 - 0.5), H2 - 0.3, HOUSE_Z - 0.09), 0.045, 'iron', 8); house.b((sx * (W2 - 0.5), H2 - 0.42, HOUSE_Z - 0.1), (0.18, 0.2, 0.16), 'iron')
# roof (slates), ridge, two chimneys with pots, three dormers with dark panes
RZ0, RZ1, RY1 = HOUSE_Z - 0.35, HOUSE_Z + 4.6, H2 + 3.3
house.quad([(-W2 - 0.3, H2, RZ0), (W2 + 0.3, H2, RZ0), (W2 + 0.3, RY1, RZ1), (-W2 - 0.3, RY1, RZ1)], 'roof', face=(0, 20, -5))
for sx in (-1, 1): house.quad([(sx * (W2 + 0.3), H2, RZ0), (sx * (W2 + 0.3), RY1, RZ1), (sx * (W2 + 0.3), H2, RZ1)], 'brick', face=(sx * 30, 8, HOUSE_Z))
house.b((0, H2 + 0.02, RZ0 - 0.03), (2 * W2 + 0.7, 0.1, 0.12), 'iron')
for sx in (-1, 1):
    house.b((sx * 6.6, RY1 - 0.3, RZ1 - 0.6), (1.0, 2.6, 0.9), 'brick'); house.b((sx * 6.6, RY1 + 1.05, RZ1 - 0.6), (1.14, 0.14, 1.04), 'stone')
    for k in (-0.25, 0.25): house.turn((sx * 6.6 + k, RY1 + 1.1, RZ1 - 0.6), (0, 1, 0), [(0.13, 0), (0.11, 0.4), (0.13, 0.42), (0.0, 0.42)], 'terra', 8)
for x in (-4.4, 0.0, 4.4):
    zf = RZ0 + 1.5; yb = H2 + 1.05
    house.b((x, yb + 0.55, zf + 0.6), (1.1, 1.1, 1.2), 'trim'); house.b((x, yb + 0.55, zf - 0.01), (0.8, 0.85, 0.02), 'glassk')
    for sx in (-1, 1): house.quad([(x + sx * 0.7, yb + 1.05, zf - 0.1), (x, yb + 1.5, zf - 0.1), (x, yb + 1.5, zf + 1.5), (x + sx * 0.7, yb + 1.05, zf + 1.5)], 'roof', face=(x + sx * 5, 20, zf))
    house.quad([(x - 0.7, yb + 1.05, zf - 0.1), (x + 0.7, yb + 1.05, zf - 0.1), (x, yb + 1.5, zf - 0.1)], 'trim', face=(x, yb, 0))
# the porch lantern by the doors, ivy climbing the west end, the garden tap and coiled hose
for sx in (-1, 1):
    px = sx * 1.55
    house.leg((px, 2.25, HOUSE_Z), (px, 2.25, HOUSE_Z - 0.22), 0.012, 'iron'); house.b((px, 2.12, HOUSE_Z - 0.22), (0.14, 0.24, 0.14), 'lampg'); house.b((px, 2.26, HOUSE_Z - 0.22), (0.18, 0.03, 0.18), 'iron'); house.b((px, 1.99, HOUSE_Z - 0.22), (0.16, 0.02, 0.16), 'iron')
    LIGHTS.append(dict(kind='POINT', at=(px, 2.1, HOUSE_Z - 0.45), power=14, color=(1.0, 0.84, 0.6), r=0.08))
q = random.Random(7)
for i in range(240):
    x = -W2 + q.random() ** 1.5 * 3.4; y = q.random() ** 1.3 * 5.6
    if any(h[0] - 0.1 < x < h[1] + 0.1 and h[2] - 0.1 < y < h[3] + 0.1 for h in holes): continue
    house.turn((x, y, HOUSE_Z - 0.01), (0, 0, -1), [(0.0, 0.03 + q.random() * 0.05), (0.16 + q.random() * 0.12, 0.0)], 'ivy' if i % 3 else 'leaf2', 5)
house.leg((5.0, 0.55, HOUSE_Z), (5.0, 0.55, HOUSE_Z - 0.14), 0.014, 'brass'); house.turn((5.0, 0.0, HOUSE_Z - 0.5), (0, 1, 0), [(0.22, 0.0), (0.3, 0.02), (0.3, 0.1), (0.22, 0.12)], 'leaf2', 12)

# =============================== the terrace ===============================
ter = G('terrace')
ter.b((0, TER_Y / 2, (TER_Z + HOUSE_Z) / 2), (11.6, TER_Y, HOUSE_Z - TER_Z), 'flag')
ter.b((0, TER_Y / 4, TER_Z - 0.2), (4.0, TER_Y / 2, 0.4), 'stone')                                                    # a step down to the lawn
for sx in (-1, 1):                                                                                                 # low brick planters at the ends, full of shrubs
    ter.b((sx * 5.45, 0.36, (TER_Z + HOUSE_Z) / 2 - 0.4), (0.7, 0.72, HOUSE_Z - TER_Z - 0.8), 'brick'); ter.b((sx * 5.45, 0.73, (TER_Z + HOUSE_Z) / 2 - 0.4), (0.8, 0.05, HOUSE_Z - TER_Z - 0.7), 'stone')
    for i in range(4): ter.bush((sx * 5.45, 0.95, TER_Z + 0.5 + i * 1.0), 0.5, 'leaf' if i % 2 else 'leaf2', 5, seed=20 + i + sx)
    ter.flowers(sx * 5.45 - 0.25, sx * 5.45 + 0.25, TER_Z + 0.2, HOUSE_Z - 1.0, 18, seed=30 + sx, y=0.75)
for (x, z, r) in ((-2.3, HOUSE_Z - 0.5, 0.26), (2.3, HOUSE_Z - 0.5, 0.26), (-4.4, TER_Z + 0.5, 0.22), (4.4, TER_Z + 0.5, 0.2)):   # terracotta pots
    ter.turn((x, TER_Y, z), (0, 1, 0), [(0.0, 0.0), (r * 0.7, 0.0), (r, r * 1.5), (r * 1.08, r * 1.5), (r * 1.08, r * 1.7), (r * 0.9, r * 1.7), (r * 0.9, r * 1.6), (0, r * 1.6)], ['terra'] * 5 + ['terra', 'soil'], 12)
    ter.bush((x, TER_Y + r * 2.4, z), r * 1.5, 'leaf2', 5, seed=int(x * 7)); ter.flowers(x - r * 0.6, x + r * 0.6, z - r * 0.6, z + r * 0.6, 7, seed=int(x * 9), y=TER_Y + r * 2.0)
# the round garden table and what is on it
TX, TZ = -2.2, 10.4
ter.at(TX, TZ, 0, TER_Y)
ter.turn((0, 0.0, 0), (0, 1, 0), [(0.0, 0.0), (0.28, 0.0), (0.26, 0.03), (0.035, 0.05), (0.035, 0.68), (0.5, 0.7), (0.56, 0.7), (0.56, 0.73), (0.0, 0.73)], ['iron', 'iron', 'iron', 'iron', 'iron', 'white', 'white', 'cloth'], 20)
ter.turn((0, 0.731, 0), (0, 1, 0), [(0.0, 0.0), (0.585, 0.0), (0.6, -0.12), (0.585, -0.12)], 'cloth', 20)
# the model Saturn V he keeps on the table
RM = (0.16, 0.73, -0.12)
ter.turn(RM, (0, 1, 0), [(0.0, 0.0), (0.075, 0.0), (0.075, 0.012), (0.0, 0.012)], 'wood2', 14)
prof = [(0.0, 0.012), (0.033, 0.012), (0.033, 0.19), (0.033, 0.26), (0.033, 0.3), (0.022, 0.34), (0.022, 0.395), (0.013, 0.42), (0.004, 0.455), (0.004, 0.5), (0.0, 0.5)]
ter.turn(RM, (0, 1, 0), prof, ['rocketb', 'rocketw', 'rocketb', 'rocketw', 'rocketb', 'rocketw', 'rocketw', 'rocketw', 'rocketw', 'rocketw'], 14)
for i in range(4):
    a = i * math.pi / 2 + 0.78; ter.quad([(RM[0] + 0.033 * math.cos(a), 0.745, RM[2] + 0.033 * math.sin(a)), (RM[0] + 0.06 * math.cos(a), 0.745, RM[2] + 0.06 * math.sin(a)), (RM[0] + 0.033 * math.cos(a), 0.8, RM[2] + 0.033 * math.sin(a))], 'rocketb', face=(RM[0] + 5 * math.cos(a + 1.57), 0.77, RM[2] + 5 * math.sin(a + 1.57)))
# the portable radio (the flight is on the news), pitcher of lemonade and glasses, the folded newspaper, his glasses case
ter.b((-0.22, 0.83, 0.1), (0.3, 0.2, 0.09), 'radio', bevel=0.012); ter.b((-0.27, 0.83, 0.146), (0.15, 0.13, 0.004), 'cloth'); ter.b((-0.12, 0.85, 0.146), (0.09, 0.06, 0.004), 'dial')
for k in range(2): ter.turn((-0.13 + k * 0.05, 0.79, 0.146), (0, 0, 1), [(0.014, 0), (0.014, 0.012), (0, 0.012)], 'brass', 8)
ter.leg((-0.34, 0.93, 0.08), (-0.2, 1.3, 0.02), 0.003, 'steel', 4); ter.tube([(-0.34, 0.93, 0.1), (-0.34, 0.96, 0.1), (-0.1, 0.96, 0.1), (-0.1, 0.93, 0.1)], 0.006, 'steel', 5)
ter.turn((0.12, 0.73, 0.28), (0, 1, 0), [(0.0, 0.0), (0.055, 0.0), (0.065, 0.08), (0.05, 0.17), (0.055, 0.2), (0.045, 0.2), (0.04, 0.15), (0.0, 0.15)], ['glassk', 'yellow', 'yellow', 'steel', 'steel', 'yellow', 'yellow'], 12)
ter.tube([(0.175, 0.87, 0.28), (0.21, 0.86, 0.28), (0.21, 0.79, 0.28), (0.18, 0.77, 0.28)], 0.006, 'steel', 5)
for (gx, gz) in ((0.3, 0.12), (-0.02, 0.36), (0.32, 0.36)): ter.turn((gx, 0.73, gz), (0, 1, 0), [(0.0, 0.0), (0.026, 0.0), (0.032, 0.1), (0.028, 0.1), (0.024, 0.05), (0.0, 0.05)], ['steel', 'steel', 'steel', 'yellow', 'yellow'], 10)
ter.b((-0.1, 0.74, -0.3), (0.3, 0.02, 0.2), 'paper', rot=RY(0.4)); ter.b((-0.1, 0.752, -0.3), (0.24, 0.004, 0.035), 'ink', rot=RY(0.4))
for k in range(5): ter.b((-0.1 + 0.02 * k * 0, 0.752, -0.3), (0.26, 0.003, 0.004), 'ink', rot=RY(0.4) @ T(0, 0, 0.03 + k * 0.012))
ter.at(0, 0)
def garden_chair(p, x, z, yaw, y=0.0, mat='white', mat2='white'):
    """a slatted garden armchair; the sitter faces local +z. Seat top 0.46 above the ground it stands on."""
    p.at(x, z, yaw, y)
    for sx in (-1, 1):
        p.b((sx * 0.29, 0.34, 0.24), (0.045, 0.68, 0.05), mat); p.b((sx * 0.29, 0.5, -0.27), (0.045, 1.0, 0.05), mat, rot=RX(-0.14))        # front leg (up to the arm), back post
        p.b((sx * 0.29, 0.69, -0.0), (0.075, 0.03, 0.62), mat2, bevel=0.008)                                                             # the arm
        p.b((sx * 0.29, 0.36, -0.01), (0.03, 0.06, 0.5), mat)                                                                           # the seat rail
    p.b((0, 0.2, 0.24), (0.58, 0.035, 0.03), mat); p.b((0, 0.2, -0.24), (0.58, 0.035, 0.03), mat)
    for k in range(7): p.b((0, 0.445 - abs(k - 3) * 0.0, -0.22 + k * 0.077), (0.56, 0.022, 0.062), mat2, bevel=0.004)                    # seat slats
    for k in range(6): p.box(None, (0.075, 0.6, 0.02), mat2, m=p.m @ T(-0.22 + k * 0.088, 0.78, -0.305) @ RX(-0.14), bevel=0.004) if False else p.b((-0.22 + k * 0.088, 0.78, -0.3), (0.075, 0.58, 0.02), mat2, rot=RX(-0.14), bevel=0.004)
    p.b((0, 1.06, -0.34), (0.6, 0.06, 0.03), mat, rot=RX(-0.14), bevel=0.006); p.b((0, 0.5, -0.262), (0.56, 0.05, 0.025), mat, rot=RX(-0.14))
    p.at(0, 0)
for (x, z, yw) in ((TX - 1.0, TZ + 0.3, 1.5), (TX + 0.9, TZ - 0.5, -1.1), (TX + 0.2, TZ + 1.1, 3.0)): garden_chair(ter, x, z, yw, TER_Y)
# the kettle grill in the corner, cold, with its lid on; a broom leaning on the wall
ter.at(4.3, 12.0, 0, TER_Y)
ter.turn((0, 0.62, 0), (0, 1, 0), [(0.0, 0.0), (0.16, 0.02), (0.27, 0.12), (0.29, 0.2), (0.29, 0.22), (0.27, 0.3), (0.16, 0.4), (0.0, 0.42)], ['black', 'black', 'black', 'steel', 'black', 'black', 'black'], 16)
ter.b((0, 1.06, 0), (0.1, 0.03, 0.03), 'wood')
for a in (0.5, 2.6, 4.7): ter.leg((0.2 * math.cos(a), 0.68, 0.2 * math.sin(a)), (0.32 * math.cos(a), 0.0, 0.32 * math.sin(a)), 0.012, 'steel')
ter.at(-4.6, 12.75, 0, TER_Y); ter.leg((0, 0, 0), (0.1, 1.4, 0.2), 0.015, 'wood'); ter.b((0, 0.08, 0), (0.3, 0.16, 0.05), 'wicker')
ter.at(0, 0)
# two posts at the terrace's front corners and one mid-way, the string of bulbs sagging between them and back to the house
POSTS = [(-5.2, TER_Z + 0.15), (0.0, TER_Z + 0.15), (5.2, TER_Z + 0.15)]
for (x, z) in (POSTS[0], POSTS[2]):
    ter.b((x, 1.45, z), (0.09, 2.9 - TER_Y, 0.09), 'white'); ter.b((x, 2.9, z), (0.13, 0.04, 0.13), 'white')
def string(a, b, sag, n):
    pts = [Vector(a) + (Vector(b) - Vector(a)) * (i / n) - Vector((0, sag * math.sin(math.pi * i / n), 0)) for i in range(n + 1)]
    ter.tube(pts, 0.006, 'black', 4)
    for i, q in enumerate(pts[1:-1]):
        ter.leg(q, q - Vector((0, 0.05, 0)), 0.008, 'black', 5); ter.ball(tuple(q - Vector((0, 0.085, 0))), 0.038, 'bulb', 7)
        if i % 3 == 1: LIGHTS.append(dict(kind='POINT', at=tuple(q - Vector((0, 0.16, 0))), power=5.5, color=(1.0, 0.8, 0.5), r=0.05))
string((-5.2, 2.9, TER_Z + 0.15), (5.2, 2.9, TER_Z + 0.15), 0.5, 22)
string((-5.2, 2.9, TER_Z + 0.15), (-4.6, 3.5, HOUSE_Z - 0.05), 0.3, 9); string((5.2, 2.9, TER_Z + 0.15), (4.6, 3.5, HOUSE_Z - 0.05), 0.3, 9)

# =============================== round you on the lawn ===============================
near = G('near')
for c in CHAIRS: garden_chair(near, c['x'], c['z'], c['yaw'], 0.0, 'white', 'white')
# a cushion on each seat and a blanket over the arm of his
for i, c in enumerate(CHAIRS):
    near.at(c['x'], c['z'], c['yaw']); near.b((0, 0.475, 0.02), (0.5, 0.045, 0.48), 'blue' if i == 0 else 'redw', bevel=0.02)
near.at(CHAIRS[0]['x'], CHAIRS[0]['z'], CHAIRS[0]['yaw']); near.b((0.3, 0.73, -0.05), (0.14, 0.05, 0.4), 'tartan', bevel=0.02); near.b((0.375, 0.52, -0.05), (0.03, 0.42, 0.4), 'tartan', bevel=0.01)
# the little folding table between them: hurricane lantern (lit), two cups, his pipe? no: a pair of binoculars and the star atlas
near.at(SIDE[0], SIDE[1], 0.2)
near.b((0, 0.5, 0), (0.5, 0.025, 0.4), 'wood', bevel=0.006)
for sx in (-1, 1):
    near.leg((sx * 0.22, 0.49, -0.17), (sx * 0.22, 0.0, 0.17), 0.012, 'wood2'); near.leg((sx * 0.22, 0.49, 0.17), (sx * 0.22, 0.0, -0.17), 0.012, 'wood2')
near.turn((0.02, 0.5125, -0.02), (0, 1, 0), [(0.0, 0.0), (0.075, 0.0), (0.075, 0.05), (0.045, 0.065), (0.055, 0.07), (0.07, 0.12), (0.062, 0.2), (0.04, 0.23), (0.05, 0.235), (0.05, 0.25), (0.02, 0.27), (0.0, 0.27)],
          ['iron', 'iron', 'iron', 'iron', 'glassk', 'glassk', 'glassk', 'iron', 'iron', 'iron', 'iron'], 12)
near.turn((0.02, 0.585, -0.02), (0, 1, 0), [(0.0, 0.0), (0.014, 0.01), (0.02, 0.05), (0.008, 0.1), (0.0, 0.12)], 'flame', 7)
near.tube([(-0.055, 0.6, -0.02), (-0.085, 0.7, -0.02), (-0.05, 0.84, -0.02), (0.02, 0.87, -0.02), (0.09, 0.84, -0.02), (0.125, 0.7, -0.02), (0.095, 0.6, -0.02)], 0.004, 'iron', 4)
LIGHTS.append(dict(kind='POINT', at=(SIDE[0] + 0.02, 0.66, SIDE[1] - 0.02), power=34, color=(1.0, 0.72, 0.4), r=0.03))
for (cx, cz) in ((-0.17, 0.1), (0.19, 0.12)):
    near.turn((cx, 0.5125, cz), (0, 1, 0), [(0.0, 0.0), (0.03, 0.0), (0.038, 0.07), (0.033, 0.07), (0.028, 0.012), (0.0, 0.012)], ['cream'] * 3 + ['wood2', 'wood2'], 10)
    near.tube([(cx + 0.036, 0.57, cz), (cx + 0.06, 0.565, cz), (cx + 0.06, 0.535, cz), (cx + 0.034, 0.53, cz)], 0.005, 'cream', 4)
near.b((-0.14, 0.522, -0.1), (0.2, 0.018, 0.15), 'blue', rot=RY(0.5), bevel=0.003); near.b((-0.14, 0.533, -0.1), (0.13, 0.003, 0.03), 'cream', rot=RY(0.5))
for sx in (-1, 1): near.turn((0.16 + sx * 0.035, 0.545, -0.13), (0.2, 0, 1), [(0.0, 0.0), (0.024, 0.0), (0.03, 0.05), (0.03, 0.11), (0.02, 0.12), (0.0, 0.12)], 'black', 8)
near.b((0.16, 0.545, -0.08), (0.05, 0.02, 0.03), 'black')
# the children's rug: tartan, rumpled at one corner; picnic basket, flask, cups, a plate of biscuits, the book of star charts lying open, a torch
near.at(RUG[0], RUG[1], 0.15)
for i in range(6):
    for j in range(5):
        x0, x1 = -1.1 + i * 2.2 / 6, -1.1 + (i + 1) * 2.2 / 6; z0, z1 = -0.8 + j * 1.6 / 5, -0.8 + (j + 1) * 1.6 / 5
        h = lambda x, z: 0.018 + 0.012 * math.sin(x * 5.1) * math.cos(z * 4.3) + (0.07 * max(0, x - 0.8) * max(0, z - 0.4) * 8)
        near.quad([(x0, h(x0, z0), z0), (x0, h(x0, z1), z1), (x1, h(x1, z1), z1), (x1, h(x1, z0), z0)], 'tartan', face=((x0 + x1) / 2, 5, (z0 + z1) / 2))
near.b((0.75, 0.15, 0.45), (0.42, 0.24, 0.3), 'wicker', bevel=0.03); near.b((0.75, 0.275, 0.38), (0.44, 0.015, 0.16), 'wicker', rot=RX(-0.5)); near.b((0.75, 0.272, 0.52), (0.44, 0.015, 0.15), 'wicker')
near.tube([(0.56, 0.27, 0.45), (0.56, 0.4, 0.45), (0.94, 0.4, 0.45), (0.94, 0.27, 0.45)], 0.012, 'wicker', 5)
near.b((0.75, 0.29, 0.52), (0.3, 0.02, 0.1), 'cloth')
near.turn((0.3, 0.02, 0.5), (0, 1, 0), [(0.0, 0.0), (0.045, 0.0), (0.045, 0.2), (0.03, 0.23), (0.03, 0.27), (0.0, 0.27)], ['redw', 'redw', 'steel', 'steel', 'steel'], 10)
for (cx, cz) in ((0.1, 0.42), (0.42, 0.25)): near.turn((cx, 0.03, cz), (0, 1, 0), [(0.0, 0.0), (0.03, 0.0), (0.036, 0.06), (0.031, 0.06), (0.027, 0.01), (0.0, 0.01)], 'tin', 9)
near.turn((-0.15, 0.03, 0.5), (0, 1, 0), [(0.0, 0.0), (0.07, 0.0), (0.11, 0.015), (0.0, 0.012)], 'cream', 12)
for k in range(5): near.turn((-0.15 + 0.04 * math.cos(k * 1.26), 0.045, 0.5 + 0.04 * math.sin(k * 1.26)), (0, 1, 0), [(0.0, 0.0), (0.025, 0.0), (0.025, 0.008), (0.0, 0.008)], 'wicker', 7)
BK = T(-0.55, 0.035, 0.1) @ RY(-0.3)
for sx in (-1, 1): near.box(None, (0.2, 0.012, 0.28), 'paper', m=near.m @ BK @ T(sx * 0.102, 0, 0) @ RZ(sx * 0.07))
near.box(None, (0.42, 0.008, 0.29), 'blue', m=near.m @ BK @ T(0, -0.01, 0))
q = random.Random(4)
for k in range(26): near.box(None, (0.006, 0.002, 0.006), 'ink', m=near.m @ BK @ T((q.random() - 0.5) * 0.36, 0.012 + abs(q.random() * 0.006), (q.random() - 0.5) * 0.24))
near.turn((-0.9, 0.045, -0.35), (1, 0, 0.4), [(0.0, 0.0), (0.02, 0.0), (0.02, 0.12), (0.03, 0.14), (0.03, 0.17), (0.0, 0.17)], ['steel', 'steel', 'steel', 'steel', 'glassk'], 8)
# the telescope: an orange-tubed Schmidt-Cassegrain on its fork and wedge, on a tripod, pointed at the northern sky; its case open on the grass
near.at(SCOPE[0], SCOPE[1], 0.0)
for k in range(3):
    a = k * 2.094 + 0.5; near.leg((0.05 * math.cos(a), 0.95, 0.05 * math.sin(a)), (0.5 * math.cos(a), 0.0, 0.5 * math.sin(a)), 0.02, 'black', 8); near.leg((0.2 * math.cos(a), 0.6, 0.2 * math.sin(a)), (0, 0.5, 0), 0.008, 'steel', 5)
near.turn((0, 0.93, 0), (0, 1, 0), [(0.0, 0.0), (0.09, 0.0), (0.09, 0.05), (0.0, 0.05)], 'black', 12)
WX = Vector((0, 0.57, -0.82)).normalized()                                           # the polar axis: up to the north
near.turn((0, 0.98, 0), WX, [(0.0, 0.0), (0.11, 0.0), (0.11, 0.06), (0.0, 0.06)], 'black', 14)
fu = WX.cross(Vector((1, 0, 0))).normalized()
for sx in (-1, 1):
    near.box(None, (0.03, 0.06, 0.34), 'black', m=near.m @ T(*(Vector((sx * 0.125, 0.98, 0)) + WX * 0.22)) @ WX.to_track_quat('Z', 'Y').to_matrix().to_4x4(), bevel=0.006)
TC = Vector((0, 0.98, 0)) + WX * 0.36; TD = (WX * 0.8 + fu * -0.6).normalized()        # the tube, tipped over from the pole
near.turn(TC - TD * 0.2, TD, [(0.0, -0.01), (0.07, -0.01), (0.108, 0.02), (0.108, 0.0), (0.108, 0.4), (0.112, 0.4), (0.112, 0.43), (0.1, 0.43), (0.1, 0.415), (0.0, 0.415)],
          ['black', 'black', 'black', 'orange', 'black', 'black', 'black', 'black', 'glassk'], 18)
near.turn(TC - TD * 0.2 + TD * 0.416, TD, [(0.0, 0.0), (0.033, 0.0), (0.033, 0.006), (0.0, 0.006)], 'black', 10)
near.turn(TC - TD * 0.21, -TD, [(0.0, 0.0), (0.02, 0.0), (0.02, 0.05), (0.0, 0.05)], 'steel', 8)                # visual back, the star diagonal and eyepiece
near.turn(TC - TD * 0.26 , fu * -1 + TD * 0.0, [(0.0, 0.0), (0.018, 0.0), (0.018, 0.06), (0.024, 0.06), (0.024, 0.1), (0.0, 0.1)], ['steel', 'steel', 'black', 'black', 'black'], 8)
fs = TC + Vector((0.09, 0, 0)) * 1.0 + fu * -0.08                                    # the finder
near.turn(fs - TD * 0.02, TD, [(0.0, 0.0), (0.016, 0.0), (0.016, 0.16), (0.022, 0.16), (0.022, 0.2), (0.0, 0.2)], ['black'] * 4 + ['glassk'], 8)
near.b((0.75, 0.09, 0.5), (0.5, 0.18, 0.34), 'tin', rot=RY(0.5), bevel=0.012); near.b((0.75, 0.3, 0.72), (0.5, 0.34, 0.03), 'tin', rot=RY(0.5) @ RX(0.35))
near.b((0.75, 0.165, 0.5), (0.44, 0.03, 0.28), 'blue', rot=RY(0.5))
for k in range(3): near.turn((0.62 + k * 0.12, 0.18, 0.46 + k * 0.06), (0, 1, 0), [(0.0, 0.0), (0.02, 0.0), (0.02, 0.05), (0.0, 0.05)], 'black', 8)
near.at(-3.75, -2.85, 0.6)                                                              # a folding stool beside it
near.b((0, 0.42, 0), (0.34, 0.02, 0.3), 'cloth')
for sx in (-1, 1): near.leg((sx * 0.16, 0.42, -0.14), (sx * 0.16, 0, 0.14), 0.012, 'wood'); near.leg((sx * 0.16, 0.42, 0.14), (sx * 0.16, 0, -0.14), 0.012, 'wood')
# the red wagon with a ball and a toy rocket in it, its handle lying on the grass
near.at(3.5, -2.0, 0.7)
near.b((0, 0.27, 0), (0.42, 0.03, 0.86), 'redw');
for sx in (-1, 1): near.b((sx * 0.21, 0.34, 0), (0.02, 0.13, 0.88), 'redw', bevel=0.006)
for sz in (-1, 1): near.b((0, 0.34, sz * 0.43), (0.42, 0.13, 0.02), 'redw', bevel=0.006)
for sx in (-1, 1):
    for sz in (-1, 1):
        near.turn((sx * 0.2, 0.12, sz * 0.3), (sx, 0, 0), [(0.0, 0.0), (0.05, 0.0), (0.1, 0.01), (0.12, 0.025), (0.12, 0.055), (0.1, 0.07), (0.0, 0.07)], ['white', 'white', 'rubber', 'rubber', 'rubber', 'white'], 12)
    near.leg((-0.2, 0.12, sx * 0.3), (0.2, 0.12, sx * 0.3), 0.01, 'iron')
near.tube([(0, 0.2, 0.42), (0, 0.16, 0.7), (0, 0.03, 1.25)], 0.012, 'black', 6); near.b((0, 0.03, 1.27), (0.16, 0.025, 0.025), 'black')
near.ball((0.03, 0.42, -0.2), 0.13, 'yellow', 12); near.b((0.03, 0.42, -0.2), (0.264, 0.05, 0.264), 'blue', bevel=0.02)
near.turn((-0.08, 0.3, 0.2), (0.3, 0.25, 1), [(0.0, 0.0), (0.03, 0.0), (0.03, 0.2), (0.0, 0.28)], ['rocketb', 'rocketw', 'red'], 8)
# the bench by the path, the bird bath, the wheelbarrow with a watering can, a rake leaning on the hedge
near.at(7.6, -5.2, -1.25)
for sx in (-1, 1):
    near.b((sx * 0.7, 0.22, 0.2), (0.06, 0.44, 0.06), 'wood2'); near.b((sx * 0.7, 0.45, -0.22), (0.06, 0.9, 0.06), 'wood2', rot=RX(-0.12)); near.b((sx * 0.7, 0.62, 0.0), (0.07, 0.035, 0.52), 'wood2')
for k in range(5): near.b((0, 0.45, -0.18 + k * 0.095), (1.5, 0.025, 0.08), 'wood', bevel=0.004)
for k in range(4): near.b((0, 0.6 + k * 0.1, -0.27 - k * 0.012), (1.5, 0.08, 0.022), 'wood', rot=RX(-0.12), bevel=0.004)
near.at(-7.0, 3.0)
near.turn((0, 0, 0), (0, 1, 0), [(0.0, 0.0), (0.26, 0.0), (0.24, 0.06), (0.1, 0.1), (0.075, 0.4), (0.09, 0.72), (0.16, 0.78), (0.36, 0.84), (0.38, 0.9), (0.33, 0.9), (0.3, 0.855), (0.0, 0.84)], ['stone'] * 10 + ['water'], 16)
near.at(10.2, 6.5, 2.2)
near.turn((0, 0.2, 0.62), (1, 0, 0), [(0.0, -0.04), (0.14, -0.04), (0.2, -0.02), (0.2, 0.02), (0.14, 0.04), (0.0, 0.04)], ['steel', 'rubber', 'rubber', 'rubber', 'steel'], 14)
for sx in (-1, 1):
    near.tube([(sx * 0.07, 0.2, 0.62), (sx * 0.28, 0.42, 0.1), (sx * 0.3, 0.55, -0.85)], 0.016, 'wood2', 6); near.leg((sx * 0.28, 0.44, -0.3), (sx * 0.28, 0.0, -0.35), 0.014, 'iron')
for i, (y, w, l) in enumerate(((0.36, 0.34, 0.6), (0.5, 0.5, 0.78), (0.62, 0.62, 0.9))): near.b((0, y, 0.0), (w, 0.14, l), 'tin', bevel=0.02)
near.turn((0.02, 0.69, -0.05), (0, 1, 0), [(0.0, 0.0), (0.11, 0.0), (0.12, 0.22), (0.1, 0.24), (0.0, 0.24)], 'tin', 12); near.leg((0.1, 0.78, -0.05), (0.36, 0.95, -0.05), 0.014, 'tin', 6)
near.turn((0.36, 0.95, -0.05), (0.8, 0.5, 0), [(0.0, 0.0), (0.014, 0.0), (0.045, 0.04), (0.0, 0.04)], 'tin', 8)
near.at(0, 0)

# =============================== the garden's edge ===============================
edge = G('edge')
# clipped hedges down both sides and across the back corners: rounded tops, a little uneven
for sx in (-1, 1):
    for i in range(26):
        z = -12.0 + i * 0.97; h = 1.75 + 0.08 * math.sin(i * 1.7 + sx)
        edge.b((sx * 13.4, h / 2, z), (1.15, h, 1.02), 'hedge', bevel=0.22)
# the white picket fence along the bottom of the garden with its gate (ajar) in line with the stepping stones
FZ = -12.3
x = -13.0
while x < 13.0:
    if not (8.45 < x < 9.55):
        edge.b((x, 0.52, FZ), (0.085, 1.0, 0.025), 'white'); edge.quad([(x - 0.0425, 1.02, FZ - 0.0125), (x + 0.0425, 1.02, FZ - 0.0125), (x, 1.1, FZ - 0.0125)], 'white', face=(x, 1, 0)); edge.quad([(x - 0.0425, 1.02, FZ + 0.0125), (x + 0.0425, 1.02, FZ + 0.0125), (x, 1.1, FZ + 0.0125)], 'white', face=(x, 1, -30))
    x += 0.15
for (x0, x1) in ((-13.0, 8.4), (9.6, 13.0)):
    for y in (0.3, 0.8): edge.b(((x0 + x1) / 2, y, FZ - 0.03), (x1 - x0, 0.08, 0.035), 'white')
    n = int((x1 - x0) / 2.3) + 1
    for i in range(n + 1): px = x0 + (x1 - x0) * i / n; edge.b((px, 0.6, FZ - 0.05), (0.1, 1.2, 0.1), 'white'); edge.ball((px, 1.26, FZ - 0.05), 0.07, 'white', 7)
GM_ = T(8.45, 0, FZ) @ RY(0.7)
for k in range(7): edge.box(None, (0.085, 1.0, 0.025), 'white', m=GM_ @ T(0.08 + k * 0.155, 0.52, 0))
for y in (0.3, 0.8): edge.box(None, (1.1, 0.08, 0.03), 'white', m=GM_ @ T(0.55, y, -0.03))
edge.box(None, (1.25, 0.06, 0.025), 'white', m=GM_ @ T(0.55, 0.55, -0.03) @ RZ(0.42))
# two garden lamp posts: by the gate and by the west hedge
for (x, z) in ((7.9, -11.2), (-10.8, -3.5)):
    edge.turn((x, 0, z), (0, 1, 0), [(0.0, 0.0), (0.12, 0.0), (0.1, 0.12), (0.045, 0.2), (0.035, 2.3), (0.06, 2.34), (0.0, 2.34)], 'iron', 10)
    edge.b((x, 2.5, z), (0.2, 0.3, 0.2), 'lampg');
    for sx in (-1, 1):
        for sz in (-1, 1): edge.leg((x + sx * 0.105, 2.34, z + sz * 0.105), (x + sx * 0.105, 2.66, z + sz * 0.105), 0.008, 'iron', 4)
    edge.turn((x, 2.66, z), (0, 1, 0), [(0.17, 0.0), (0.05, 0.14), (0.0, 0.2)], 'iron', 4)
    LIGHTS.append(dict(kind='POINT', at=(x, 2.5, z), power=26, color=(1.0, 0.86, 0.62), r=0.1))
# the shed in the south-east corner (door, window, felt roof), a trellis of climbing roses on the west side
edge.at(10.6, 10.2, 0)
edge.b((0, 1.05, 0), (2.4, 2.1, 2.0), 'wood', bevel=0.0); edge.b((0, 2.32, -0.52), (2.7, 0.07, 1.25), 'roof', rot=RX(-0.42)); edge.b((0, 2.32, 0.52), (2.7, 0.07, 1.25), 'roof', rot=RX(0.42))
for k in range(12): edge.b((-1.1 + k * 0.2, 1.05, -1.005), (0.012, 2.1, 0.012), 'wood2')
edge.b((-0.45, 0.95, -1.02), (0.8, 1.8, 0.04), 'wood2'); edge.b((-0.15, 1.0, -1.05), (0.03, 0.1, 0.03), 'iron'); edge.b((0.65, 1.35, -1.02), (0.6, 0.5, 0.03), 'glassk'); edge.b((0.65, 1.35, -1.03), (0.66, 0.04, 0.03), 'white'); edge.b((0.65, 1.35, -1.03), (0.04, 0.56, 0.03), 'white')
edge.at(-12.75, 5.0, 0)
for k in range(7): edge.b((0, 1.2, -1.5 + k * 0.5), (0.025, 2.4, 0.03), 'white')
for k in range(6): edge.b((0, 0.3 + k * 0.4, 0), (0.025, 0.03, 3.1), 'white')
q = random.Random(11)
for i in range(70):
    z, y = (q.random() - 0.5) * 3.0, 0.2 + q.random() * 2.1
    edge.ball((0.06, y, z), 0.11 + q.random() * 0.07, 'leaf' if i % 2 else 'leaf2', 5, (0.5, 1, 1))
    if i % 3 == 0: edge.ball((0.14, y + 0.03, z + 0.04), 0.05, 'pink' if i % 2 else 'red', 6)
edge.at(0, 0)
# a low Moon lights the garden from the north-east
LIGHTS.append(dict(kind='SUN', at=(60, 38, -80), to=(0, 0, 0), power=float(os.environ.get('MOONW', 0.16)), color=(0.62, 0.74, 1.0), r=0.02))

SHOTS = ('north:0,1.6,0:0,1.5,-10;ne:0,1.6,0:8,1.2,-6;nw:0,1.6,0:-8,1.2,-6;east:0,1.6,0:10,1.2,0;west:0,1.6,0:-10,1.2,0;south:0,1.6,0:0,2.4,10;se:0,1.6,0:7,2,7;sw:0,1.6,0:-7,2,7;'
         'down:0,1.6,0:0,0,-2.5;table:-0.9,1.3,8.9:-2.2,0.9,10.4;scope:-1.6,1.4,-1.8:-3,0.9,-3.3;rug:0.2,1.5,-2.2:0.3,0,-4.1')
LK.finish([lawn, house, ter, near, edge], OUT, LIGHTS, sizes={'lawn': 2048, 'house': 2048, 'terrace': 2048, 'near': 2048, 'edge': 1024},
          world=((0.10, 0.16, 0.36), float(os.environ.get('SKYW', 0.035))), shots=SHOTS, prefix='garden', gain=float(os.environ.get('GAIN', 1.0)))
