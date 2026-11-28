# Navy ship pieces for the splashdown scenes (Blender x = game x, y = game -z; base on z = 0):
#   carrier_island  USS Hornet's island: the long grey house on the deck edge, flag and navigation bridges
#                   with their window bands, the capped funnel, the tripod mast with radar dishes and
#                   yards, the big white hull number 12, ladders, rails, life-raft canisters, floodlights
#   deckhouse       a recovery ship's superstructure (ch15, USS Donner): two-storey house with portholes,
#                   doors, the bridge with its windows and wings, a funnel, a mast, rails, life rings
#   sea_king        the recovery helicopter (white top, grey belly, number 66), rotors spread
#   python3 -I tools/blender/ships.py     (writes models/sets/ships.glb)
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
from setkit import Piece, M, srgb, flat

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'ships.glb')
K.reset()

def steel(name, c, rust=0.25):
    m = M(name)
    col = m.mix(m.rgb(srgb(c)), m.noise(1.4, 6).outputs['Fac'], 0.22, 'OVERLAY')
    col = m.mix(col, m.noise(26, 3, 0.7).outputs['Fac'], 0.1, 'OVERLAY')
    col = m.mix(col, m.rgb(srgb(0x6a4030)), m.ramp(m.noise(0.5, 5, 0.75).outputs['Fac'], [(0.6, 0), (0.85, rust)]))
    m.out(col)
steel('grey', 0x8a9298); steel('grey_dk', 0x626a70, 0.3); steel('grey_lt', 0xa8b0b4, 0.15); steel('deckgrey', 0x4a4e52, 0.2)
flat('glass', 0x1e2a34, 0.2, 2); flat('white', 0xf0eee6, 0.08, 4); flat('black', 0x16181a, 0.1, 4); flat('orange', 0xd86a20, 0.1, 4)
flat('red', 0xb02a20, 0.1, 4); flat('brass', 0xb89a50, 0.15, 5); flat('buff', 0xc8b888, 0.12, 3); flat('navy', 0x2a3a5a, 0.1, 3)

def rail(p, x0, y0, x1, y1, z, mat='grey_lt', h=1.0):
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / 1.6)); a = math.atan2(y1 - y0, x1 - x0)
    for i in range(n + 1):
        t = i / n; p.cyl((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z), 0.025, h, mat, segs=4)
    for hh in (h, h * 0.5): p.box(((x0 + x1) / 2, (y0 + y1) / 2, z + hh - 0.02), (L, 0.04, 0.04), mat, rot=a)
def ladder(p, x, y, z0, z1, face='x', mat='grey_lt'):
    dx, dy = (0.25, 0) if face == 'y' else (0, 0.25)
    for s in (-1, 1): p.cyl((x + s * dx, y + s * dy, z0), 0.025, z1 - z0, mat, segs=4)
    for i in range(int((z1 - z0) / 0.32)): p.box((x, y, z0 + 0.2 + i * 0.32), ((0.5, 0.04, 0.03) if face == 'y' else (0.04, 0.5, 0.03)), mat)
def porthole(p, x, y, z, nx, ny):
    ax = (nx, ny, 0); p.cyl((x, y, z), 0.24, 0.05, 'brass', segs=10, axis=ax); p.cyl((x + nx * 0.03, y + ny * 0.03, z), 0.17, 0.04, 'glass', segs=10, axis=ax)
def door(p, x, y, z, nx, ny, mat='grey_dk'):
    s = (0.08, 0.8, 1.9) if nx else (0.8, 0.08, 1.9)
    p.box((x, y, z), s, mat); p.cyl((x + nx * 0.05, y + ny * 0.05, z + 1.45), 0.13, 0.04, 'glass', segs=8, axis=(nx, ny, 0))
    p.cyl((x + nx * 0.05 + (0.28 if ny else 0), y + ny * 0.05 + (0.28 if nx else 0), z + 0.95), 0.06, 0.05, 'brass', segs=6, axis=(nx, ny, 0))
def windows(p, x0, y0, x1, y1, z, h, nx, ny, n):
    for i in range(n):
        t = (i + 0.5) / n; x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t; L = math.hypot(x1 - x0, y1 - y0) / n * 0.78
        p.box((x + nx * 0.04, y + ny * 0.04, z), ((0.06, L, h) if nx else (L, 0.06, h)), 'glass')
def number(p, digits, x, y, z, h, nx, mat='white'):
    """Big block digits on a wall facing +-x, running along y."""
    SEG = {'1': 'bc', '2': 'abged', '6': 'afedcg', '0': 'abcdef'}
    w = h * 0.5; t = h * 0.14
    for k, d in enumerate(digits):
        oy = y + (k - (len(digits) - 1) / 2) * w * 1.5 * (-nx)
        for s in SEG[d]:
            if s in 'adg': zz = {'a': z + h - t, 'g': z + h / 2 - t / 2, 'd': z}[s]; p.box((x, oy, zz), (0.06, w, t), mat)
            else:
                side = (1 if s in 'bc' else -1) * (-nx); zz = z + h / 2 if s in 'bf' else z
                p.box((x, oy + side * (w / 2 - t / 2), zz), (0.06, t, h / 2), mat)

def carrier_island():
    p = Piece('carrier_island', 'i'); W, L = 5.6, 27.0
    p.box((0, 0, 0), (W, L, 7.4), 'grey'); p.box((0, 1.0, 7.4), (W - 0.6, L - 5, 2.9), 'grey'); p.box((0, 3.0, 10.3), (W - 1.2, 12, 2.7), 'grey_lt')
    p.box((0, 0, 7.4), (W + 1.3, L + 0.6, 0.14), 'deckgrey'); p.box((0, 1.0, 10.3), (W + 0.9, L - 4, 0.14), 'deckgrey'); p.box((0, 3.0, 13.0), (W, 13, 0.14), 'deckgrey')
    # the bridges: window bands round the front and the deck side
    for (z, yl, yr, hw) in ((8.5, -L / 2 + 3.6, L / 2 - 1.6, (W - 0.6) / 2), (11.2, -3.0, 9.0, (W - 1.2) / 2)):
        windows(p, -hw, yl, -hw, yr, z, 0.9, -1, 0, int((yr - yl) / 1.0)); windows(p, hw, yl, hw, yr, z, 0.9, 1, 0, int((yr - yl) / 1.0))
        windows(p, -hw, yr, hw, yr, z, 0.9, 0, 1, 4)
    for sx in (-1, 1):
        for (z, yl, yr, o) in ((7.54, -L / 2, L / 2, 0.6), (10.44, -L / 2 + 3.2, L / 2 - 1.2, 0.4), (13.14, -3, 9.5, 0.0)): rail(p, sx * (W / 2 + o), yl, sx * (W / 2 + o), yr, z)
        for i in range(9): porthole(p, sx * W / 2, -L / 2 + 2 + i * 2.9, 5.2, sx, 0)
        for i in range(6): porthole(p, sx * W / 2, -L / 2 + 3.4 + i * 4.3, 2.6, sx, 0)
    for y in (-9.5, -1.5, 7.5): door(p, -W / 2, y, 0.25, -1, 0); ladder(p, -W / 2 - 0.08, y + 2.2, 0.2, 7.4)
    number(p, '12', -W / 2 - 0.04, 3.0, 2.2, 4.2, -1); number(p, '12', W / 2 + 0.04, 3.0, 2.2, 4.2, 1)
    # the funnel: raked, capped black, steam pipes up its back
    p.box((0, -5.5, 10.3), (3.4, 6.0, 6.2), 'grey', batter=0.3); p.box((0, -5.5, 16.5), (3.0, 5.6, 1.3), 'black', batter=0.15)
    for dx in (-0.8, 0, 0.8): p.cyl((dx, -8.7, 10.3), 0.16, 7.6, 'grey_dk', segs=6)
    # the tripod mast: yards, the big air-search radar, the dish, signal halyards, lights
    for (dx, dy) in ((0, 3.2), (-1.3, 0.4), (1.3, 0.4)): p.cyl((dx, 3.0 + dy, 13.0), 0.2, 17.5, 'grey_dk', segs=6, axis=(-dx * 0.06, (1.6 - dy) * 0.07 - 0.04, 1))
    p.cyl((0, 4.2, 30.0), 0.14, 5.5, 'grey_dk', segs=6); p.box((0, 4.2, 26.0), (9.0, 0.16, 0.16), 'grey_dk'); p.box((0, 4.2, 22.0), (6.0, 0.14, 0.14), 'grey_dk')
    p.box((0, 4.2, 20.4), (2.6, 2.6, 0.2), 'deckgrey'); p.box((0, 4.2, 28.0), (5.2, 0.5, 1.9), 'grey_lt'); p.cyl((0, 4.2, 26.3), 0.12, 1.8, 'grey_dk', segs=5)
    for i in range(9): p.box((-2.4 + i * 0.6, 4.2, 28.05), (0.05, 0.56, 1.8), 'grey_dk')
    p.cyl((0, 3.4, 20.6), 1.2, 0.5, 'grey_lt', segs=12, axis=(0, 0.6, 0.8), r2=0.2)
    for s in (-1, 1): p.cyl((s * 4.4, 4.2, 22.0), 0.015, 4.0, 'buff', segs=3, axis=(-s * 0.05, 0, 1)); p.cyl((s * 4.4, 4.2, 25.6), 0.12, 0.25, 'red' if s < 0 else 'white', segs=6)
    # the forward gun-director tub, floodlights, raft canisters, vents, a boat crane aft
    p.cyl((0, 11.0, 7.4), 1.7, 1.2, 'grey', segs=12); p.box((0, 11.0, 8.6), (1.6, 1.6, 1.5), 'grey_lt'); p.cyl((0, 11.6, 9.5), 0.5, 0.6, 'grey_dk', segs=8, axis='Y')
    for i in range(8): p.cyl((W / 2 + 0.7, -L / 2 + 2 + i * 3.2, 7.7), 0.3, 1.1, 'white', segs=8, axis='Y')
    for y in (-11, -3, 5, 11): p.box((-W / 2 - 0.5, y, 9.0), (0.5, 0.4, 0.4), 'black'); p.cyl((-W / 2 - 0.8, y, 9.2), 0.2, 0.1, 'white', segs=8, axis='X')
    for y in (-12, -10.5): p.cyl((0.8, y, 7.4), 0.4, 1.4, 'grey_lt', segs=8); p.cyl((0.8, y, 8.8), 0.55, 0.3, 'grey_dk', segs=8)
    p.cyl((-1.2, -12.2, 7.4), 0.2, 4.5, 'buff', segs=6); p.cyl((-1.2, -12.2, 11.6), 0.14, 6.0, 'buff', segs=6, axis=(-0.9, 0.2, 0.25))
    # flags and bunting line from the masthead
    p.box((0.9, 4.2, 33.6), (1.6, 0.03, 0.95), 'red'); p.box((0.5, 4.2, 34.05), (0.7, 0.04, 0.5), 'navy')
    for i in range(14):
        t = i / 13; p.box((0, 4.2 + 10.5 * t - 15 * t * 0, 30.0 - 16 * t + 2.5 * math.sin(t * math.pi) * -1), (0.03, 0.55, 0.4), ('red', 'white', 'navy', 'orange')[i % 4])
    return p

def deckhouse():
    p = Piece('deckhouse', 'd'); W, D = 12.0, 7.0          # front (toward the deck) is -y... the open deck is at +y in Blender = game -z? no: game +z = Blender -y
    p.box((0, 0, 0), (W, D, 3.0), 'grey'); p.box((0, 0, 3.0), (W + 0.8, D + 0.8, 0.12), 'deckgrey'); p.box((0, 0.3, 3.12), (W - 1.2, D - 1.4, 2.9), 'grey'); p.box((0, 0.3, 6.02), (W, D - 0.4, 0.12), 'deckgrey')
    p.box((0, 0.2, 6.14), (8.0, 4.6, 2.6), 'grey_lt'); p.box((0, 0.2, 8.74), (9.0, 5.4, 0.14), 'deckgrey'); p.box((0, -2.1, 6.14), (13.5, 1.2, 0.1), 'deckgrey')     # bridge and its wings
    windows(p, -4.0, -2.1, 4.0, -2.1, 7.1, 0.95, 0, -1, 9); windows(p, -4.0, -2.1, -4.0, 2.5, 7.1, 0.95, -1, 0, 4); windows(p, 4.0, -2.1, 4.0, 2.5, 7.1, 0.95, 1, 0, 4)
    for i in range(6): porthole(p, -5.0 + i * 2.0, -D / 2, 1.75, 0, -1); porthole(p, -4.4 + i * 1.76, -D / 2 + 1.0, 4.7, 0, -1)
    for s in (-1, 1):
        for i in range(3): porthole(p, s * W / 2, -2.2 + i * 2.2, 1.75, s, 0); porthole(p, s * (W / 2 - 0.6), -1.6 + i * 2.0, 4.7, s, 0)
        door(p, s * 3.6, -D / 2, 0.1, 0, -1); rail(p, s * (W / 2 + 0.4), -D / 2 - 0.4, s * (W / 2 + 0.4), D / 2 + 0.4, 3.12); rail(p, s * 6.7, -2.7, s * 6.7, -1.5, 6.24); rail(p, s * 4.2, -2.7, s * 6.7, -2.7, 6.24)
        ladder(p, s * 5.2, -D / 2 - 0.08, 0.1, 3.1, face='y'); p.cyl((s * 5.6, -D / 2 - 0.12, 2.1), 0.38, 0.1, 'orange', segs=10, axis='Y'); p.cyl((s * 5.6, -D / 2 - 0.2, 2.1), 0.2, 0.06, 'grey', segs=10, axis='Y')
        p.box((s * 3.0, -D / 2 - 0.05, 2.3), (1.2, 0.06, 0.5), 'white'); p.box((s * 2.2, 0.3, 6.14), (0.5, 0.5, 0.9), 'grey_dk'); p.cyl((s * 4.4, 2.0, 8.88), 0.3, 0.5, 'white', segs=8)
    rail(p, -W / 2 - 0.4, -D / 2 - 0.4, W / 2 + 0.4, -D / 2 - 0.4, 3.12); rail(p, -4.5, -2.5, 4.5, -2.5, 8.88)
    door(p, 0, -D / 2 + 0.68, 3.2, 0, -1); p.box((0, -D / 2 - 0.3, 0), (1.4, 0.6, 0.12), 'deckgrey')
    # the funnel with its black cap and a coloured band, the mast with radar bar and yard, a searchlight
    p.cyl((0, 2.6, 6.14), 1.3, 5.2, 'buff', segs=12, r2=1.1); p.cyl((0, 2.6, 10.6), 1.14, 0.5, 'navy', segs=12, r2=1.12); p.cyl((0, 2.6, 11.34), 1.1, 0.9, 'black', segs=12)
    p.cyl((0, 0.2, 8.88), 0.16, 9.0, 'grey_dk', segs=6); p.box((0, 0.2, 14.6), (5.4, 0.12, 0.12), 'grey_dk'); p.box((0, 0.2, 16.4), (3.0, 0.4, 0.9), 'grey_lt'); p.cyl((0, 0.2, 17.9), 0.1, 2.2, 'grey_dk', segs=5)
    for s in (-1, 1): p.cyl((s * 2.5, 0.2, 9.0), 0.015, 5.7, 'buff', segs=3)
    p.cyl((2.6, -1.6, 8.88), 0.08, 0.9, 'grey_dk', segs=5); p.cyl((2.6, -1.9, 9.9), 0.32, 0.5, 'grey_lt', segs=10, axis='Y'); p.cyl((2.6, -1.42, 9.9), 0.27, 0.04, 'white', segs=10, axis='Y')
    p.box((1.1, 0.2, 12.5), (1.5, 0.03, 0.9), 'red'); p.box((0.7, 0.2, 12.95), (0.66, 0.04, 0.45), 'navy')
    return p

def sea_king():
    p = Piece('sea_king', 'h')          # nose toward +y, wheels on z = 0
    p.box((0, 0.5, 0.9), (2.1, 9.0, 1.0), 'grey_lt', batter=0.2); p.box((0, 0.5, 1.9), (2.1, 9.0, 1.2), 'white', batter=0.25)                         # the boat hull and cabin
    p.box((0, 5.6, 1.1), (1.9, 1.6, 1.6), 'white', batter=0.5); windows(p, -0.8, 6.42, 0.8, 6.42, 2.0, 0.6, 0, 1, 2)
    for s in (-1, 1):
        windows(p, s * 0.98, 4.4, s * 0.98, 5.8, 2.05, 0.55, s, 0, 2)
        for i in range(4): p.box((s * 0.98, 2.8 - i * 1.2, 2.2), (0.06, 0.55, 0.4), 'glass')
        p.box((s * 1.9, 1.2, 0.5), (1.3, 2.0, 0.6), 'grey_lt', batter=0.15); p.cyl((s * 1.9, 1.2, 0.0), 0.3, 0.2, 'black', segs=8, axis='X'); p.box((s * 1.4, 1.2, 0.9), (1.0, 0.25, 0.12), 'grey_lt')
        number(p, '66', s * 1.0, -1.8, 1.25, 0.9, s, 'black')
    p.box((0, 1.0, 3.1), (1.5, 4.6, 0.75), 'white', batter=0.2); p.cyl((0, 3.2, 3.5), 0.3, 0.5, 'black', segs=8, axis='Y')                          # the engines' hump
    p.box((0, -6.0, 1.9), (0.7, 5.0, 0.8), 'white', batter=0.1); p.box((0, -9.0, 2.5), (0.25, 1.3, 2.4), 'white', taper_y=0.7); p.box((0.9, -9.0, 4.0), (1.6, 0.6, 0.1), 'white')   # tail boom, pylon, stabiliser
    p.cyl((-0.2, -9.0, 4.2), 1.5, 0.05, 'grey_dk', segs=14, axis='X'); p.cyl((0, -8.4, 0.0), 0.2, 0.15, 'black', segs=8, axis='X'); p.cyl((0, -8.4, 0.2), 0.05, 1.7, 'grey_dk', segs=4)
    p.cyl((0, 1.0, 3.85), 0.22, 0.7, 'grey_dk', segs=8); p.cyl((0, 1.0, 4.5), 0.45, 0.14, 'grey_dk', segs=10)
    for i in range(5):
        a = i * math.tau / 5 + 0.3; p.box((math.cos(a) * 4.9, 1.0 + math.sin(a) * 4.9, 4.52 - 0.0), (9.0, 0.42, 0.05), 'grey_dk', rot=a)
    p.box((0, 0.5, 2.55), (2.14, 9.02, 0.1), 'orange'); p.box((1.07, 2.0, 1.3), (0.05, 1.4, 0.5), 'navy')
    return p

pieces = [carrier_island(), deckhouse(), sea_king()]
K.bake_export(pieces, OUT, {'i': 1024, 'd': 1024, 'h': 512}, samples=16, ao_strength=0.6, saturation=1.05, gain=1.0)
