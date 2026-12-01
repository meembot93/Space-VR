# The Lunar Module's cabin, modelled and baked in Blender (js/era3/cabin.js, kind 'lm'): the little flat-fronted room
# the two men stand in. Game axes throughout (x right, y up from the floor, z toward the back; the front wall with
# the two triangle windows is at z = F), same sizes as the cabin the chapters were built round.
#   lm_cabin   front wall with the window frames and glare shields, the console's housing and side consoles with real
#              switches, the forward hatch, both side walls with their circuit-breaker panels (every breaker a part),
#              ribs and longerons, cable runs, the ceiling with the overhead hatch, the docking window and the
#              alignment telescope, the floor, the step up to the midsection with the ascent engine's cover, the
#              backpacks, the environmental unit with its canisters, stowage bags, handholds, armrests
#   python3 -I tools/blender/lm_cabin.py     (writes models/sets/lmcabin.glb)
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
import whiteroom as WR
from whiteroom import P, paint, G
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'lmcabin.glb')
random.seed(11)
W, F, B, H = 1.15, -0.8, 0.75, 2.3
IN = (0, 1.2, -0.1)
STEP_Z, STEP_H = 0.3, 0.42

paint('skin', 0x9ea19a, 0.12, 0.55, 0.2); paint('skin2', 0x93968f, 0.12, 0.55, 0.2); paint('rib', 0x7e817b, 0.1, 0.5, 0.2); paint('frame', 0x2a2b2d, 0.1, 0.5, 0.1)
paint('panel', 0x6a6f72, 0.08, 0.5, 0.1); paint('panel2', 0x5c6165, 0.08, 0.5, 0.1); paint('white', 0xe6e3d8, 0.1, 0.85, 0.2); paint('beta', 0xd8d5c8, 0.14, 0.9, 0.25)
paint('floor', 0x5a5c58, 0.15, 0.6, 0.3); paint('tread', 0x2e2f30, 0.1, 0.8, 0.1); paint('amber', 0xd89a28, 0.05, 0.4, 0.0); paint('lit', 0xf2ead0, 0.03, 0.4, 0.0)
paint('velcro', 0xb9a66a, 0.15, 0.95, 0.1); paint('orange', 0xd0601c, 0.08, 0.6, 0.1); paint('gold', 0xb08a3a, 0.2, 0.35, 0.1)


def room():
    p = P('lm_cabin', 'lm')
    q = lambda pts, m, face=IN: p.gquad(pts, m, face)

    # ---------------- the front wall, round the two triangle windows ----------------
    def tri(sx): return [(sx * 0.08, 1.9), (sx * 0.9, 1.9), (sx * 0.08, 1.06)]
    q([(-W, 0, F), (W, 0, F), (W, 1.06, F), (-W, 1.06, F)], 'skin')
    q([(-W, 1.9, F), (W, 1.9, F), (W, H, F), (-W, H, F)], 'skin2')
    q([(-0.08, 1.06, F), (0.08, 1.06, F), (0.08, 1.9, F), (-0.08, 1.9, F)], 'skin2')
    for sx in (-1, 1):
        q([(sx * 0.9, 1.06, F), (sx * W, 1.06, F), (sx * W, 1.9, F), (sx * 0.9, 1.9, F)], 'skin2')
        q([(sx * 0.08, 1.06, F), (sx * 0.9, 1.06, F), (sx * 0.9, 1.9, F)], 'skin')
        # the window: a deep dark frame round the triangle, bolted, a padded glare shield along the top, the
        # landing scale's rail down the inner edge
        t = tri(sx); d = 0.07
        pts = [(x, y) for (x, y) in t]; cx = sum(x for x, y in pts) / 3; cy = sum(y for x, y in pts) / 3
        outer = [(x + (x - cx) * 0.16, y + (y - cy) * 0.16) for (x, y) in pts]
        for i in range(3):
            a, b = pts[i], pts[(i + 1) % 3]; A, Bq = outer[i], outer[(i + 1) % 3]
            q([(a[0], a[1], F), (b[0], b[1], F), (b[0], b[1], F + d), (a[0], a[1], F + d)], 'frame', (cx, cy, F + d / 2))          # the reveal
            q([(a[0], a[1], F + d), (b[0], b[1], F + d), (Bq[0], Bq[1], F + d), (A[0], A[1], F + d)], 'frame')                       # the face
            q([(A[0], A[1], F + d), (Bq[0], Bq[1], F + d), (Bq[0], Bq[1], F), (A[0], A[1], F)], 'frame', (cx + (A[0] + Bq[0] - 2 * cx) * 4, cy + (A[1] + Bq[1] - 2 * cy) * 4, F + d))
            n = 7
            for k in range(n):
                u = (k + 0.5) / n; bx = (a[0] + (b[0] - a[0]) * u + A[0] + (Bq[0] - A[0]) * u) / 2; by = (a[1] + (b[1] - a[1]) * u + A[1] + (Bq[1] - A[1]) * u) / 2
                p.cyl(G(bx, by, F + d), 0.009, 0.006, 'rib', segs=6, axis=(0, -1, 0))
        p.gbox((sx * 0.5, 1.99, F + 0.1), (0.9, 0.06, 0.2), 'tread', batter=0.012)                                                  # glare shield
        p.gbar((sx * 0.105, 1.1, F + 0.085), (sx * 0.105, 1.86, F + 0.085), 0.008, 'white', 6)
        for k in range(9): p.gbox((sx * 0.105, 1.14 + k * 0.085, F + 0.085), (0.03, 0.004, 0.012), 'frame')
    # between the windows: the mullion's instruments (the eight-ball's little brother, tapemeter, two lamps)
    p.gbox((0, 1.5, F + 0.03), (0.13, 0.78, 0.06), 'panel')
    for y, r in ((1.78, 0.04), (1.62, 0.045), (1.44, 0.04)): p.cyl(G(0, y, F + 0.06), r, 0.014, 'frame', segs=18, axis=(0, -1, 0)); p.cyl(G(0, y, F + 0.064), r * 0.8, 0.012, 'lit', segs=18, axis=(0, -1, 0))
    for y in (1.3, 1.24, 1.18): p.gbox((0, y, F + 0.065), (0.07, 0.035, 0.012), 'amber' if y > 1.2 else 'lit')
    # over the windows: the caution and warning lamps in two banks, lighting panels with their knobs
    for sx in (-1, 1):
        p.gbox((sx * 0.5, 2.14, F + 0.04), (0.82, 0.2, 0.08), 'panel2')
        for i in range(10):
            for j in range(3):
                p.gbox((sx * 0.5 - 0.36 + i * 0.08, 2.2 - j * 0.058, F + 0.083), (0.066, 0.044, 0.008), ('amber', 'lit', 'panel', 'panel', 'white')[random.randrange(5)])
    p.gbox((0, 2.14, F + 0.03), (0.16, 0.2, 0.06), 'panel')
    for y in (2.19, 2.1): p.cyl(G(0, y, F + 0.06), 0.022, 0.03, 'frame', segs=10, axis=(0, -1, 0))

    # ---------------- the console: the housing behind the main panel, and the side consoles with their switches ----
    # (the main panel itself is the game's: 0.72 x 0.46 m, centre (0, 0.86, -0.72), leaning back 0.5 rad)
    c5, s5 = math.cos(0.5), math.sin(0.5)
    def on_slope(x, v, lift=0.0):   # a point on the console's sloping face: v up the slope from the panel's centre line
        return (x, 0.86 + v * c5 + lift * s5, -0.72 - v * s5 + lift * c5)
    for sx in (-1, 1):
        x0, x1 = sx * 0.37, sx * (W - 0.02)
        q([on_slope(x0, -0.25), on_slope(x1, -0.25), on_slope(x1, 0.24), on_slope(x0, 0.24)], 'panel', (sx * 0.7, 2.0, 0.5))
        q([on_slope(x0, -0.25, -0.001), on_slope(x0, 0.24, -0.001), (x0, 1.07, F), (x0, 0.6, F)], 'rib', (0, 0.86, -0.6))                 # cheek beside the main panel
        q([on_slope(x0, -0.25), on_slope(x1, -0.25), (x1, 0.6, F), (x0, 0.6, F)], 'rib', (sx * 0.7, 0, 0))                               # underside
        # rows of switches between wicket guards, a few round gauges, a selector
        for r in range(4):
            v = 0.17 - r * 0.115
            p.gbox(on_slope((x0 + x1) / 2, v + 0.045, 0.002), (abs(x1 - x0) - 0.08, 0.004, 0.012), 'white')
            for i in range(9):
                if r == 0 and i > 5: continue
                x = x0 + sx * (0.07 + i * 0.075); b = on_slope(x, v, 0.0)
                p.cyl(G(*b), 0.011, 0.008, 'rib', segs=6, axis=(0, -c5, s5)); lean = (-0.5, 0.5)[(i + r) % 2]
                p.cyl(G(*on_slope(x, v, 0.008)), 0.0045, 0.03, 'lit', segs=5, axis=(0, -c5 + lean * s5 * 0.6, s5 + lean * c5 * 0.6))
        for i in range(3):
            x = x0 + sx * (0.56 + i * 0.075); b = on_slope(x, 0.17, 0.0)
            p.cyl(G(*b), 0.032, 0.014, 'frame', segs=16, axis=(0, -c5, s5)); p.cyl(G(*on_slope(x, 0.17, 0.004)), 0.025, 0.012, 'lit', segs=16, axis=(0, -c5, s5))
        p.cyl(G(*on_slope(x1 - sx * 0.09, -0.17, 0.0)), 0.03, 0.03, 'frame', segs=12, axis=(0, -c5, s5), r2=0.022)
    # the housing under the main panel and the forward hatch below it: square, rounded, with its handle and valve
    q([on_slope(-0.37, -0.25), on_slope(0.37, -0.25), (0.37, 0.6, F), (-0.37, 0.6, F)], 'rib', (0, 0, 0))
    hy, hw = 0.42, 0.4
    n = 28
    def hp(i, g):
        t = 2 * math.pi * i / n; cu, sv = math.cos(t), math.sin(t)
        return (math.copysign(abs(cu) ** 0.4, cu) * hw * g, hy + math.copysign(abs(sv) ** 0.4, sv) * hw * g)
    for i in range(n):
        a, b = hp(i, 1.0), hp(i + 1, 1.0); A, Bq = hp(i, 1.12), hp(i + 1, 1.12)
        q([(0, hy, F + 0.03), (a[0], a[1], F + 0.03), (b[0], b[1], F + 0.03)], 'white' if (i // 2) % 2 else 'beta')
        q([(a[0], a[1], F + 0.05), (b[0], b[1], F + 0.05), (Bq[0], Bq[1], F + 0.05), (A[0], A[1], F + 0.05)], 'rib')
        q([(a[0], a[1], F + 0.05), (b[0], b[1], F + 0.05), (b[0], b[1], F + 0.03), (a[0], a[1], F + 0.03)], 'rib', (0, hy, F + 0.2))
        q([(A[0], A[1], F + 0.05), (Bq[0], Bq[1], F + 0.05), (Bq[0], Bq[1], F), (A[0], A[1], F)], 'rib', (A[0] * 3, hy + (A[1] - hy) * 3, F + 0.05))
        if i % 2 == 0: m = hp(i, 1.06); p.cyl(G(m[0], m[1], F + 0.05), 0.008, 0.005, 'frame', segs=6, axis=(0, -1, 0))
    p.gbox((0.2, hy, F + 0.06), (0.1, 0.16, 0.05), 'rib'); p.gbar((0.2, hy - 0.05, F + 0.1), (0.2, hy + 0.12, F + 0.13), 0.012, 'frame', 8); p.gbar((0.2, hy + 0.12, F + 0.13), (0.2, hy + 0.2, F + 0.13), 0.018, 'tread', 8)
    p.cyl(G(-0.2, hy + 0.12, F + 0.03), 0.045, 0.04, 'rib', segs=14, axis=(0, -1, 0)); p.cyl(G(-0.2, hy + 0.12, F + 0.07), 0.02, 0.03, 'orange', segs=8, axis=(0, -1, 0))
    for x in (-0.12, 0.05): p.gbox((x, hy - 0.05, F + 0.04), (0.012, 0.5, 0.02), 'rib')
    p.gbox((0, hy - 0.2, F + 0.036), (0.2, 0.06, 0.004), 'amber')

    # ---------------- the side walls: skin, ribs, longerons, the circuit-breaker panels, stowage, hoses -------------
    for sx in (-1, 1):
        x = sx * W
        for i in range(5):
            z0, z1 = F + (B - F) * i / 5, F + (B - F) * (i + 1) / 5
            q([(x, 0, z0), (x, 0, z1), (x, H, z1), (x, H, z0)], ('skin', 'skin2')[i % 2])
        for i in range(6): z = F + (B - F) * i / 5; p.gbox((x - sx * 0.02, H / 2, min(B - 0.015, max(F + 0.015, z))), (0.04, H, 0.03), 'rib')
        for y in (0.52, 1.66, 2.16): p.gbox((x - sx * 0.015, y, (F + B) / 2), (0.03, 0.035, B - F), 'rib')
        # the breaker panel: a dark plate standing off the wall, five rows of breakers with their white name strips
        pz0, pz1, py0, py1 = -0.76, 0.0, 0.94, 1.56; px = x - sx * 0.06
        p.gbox((x - sx * 0.03, (py0 + py1) / 2, (pz0 + pz1) / 2), (0.06, py1 - py0, pz1 - pz0), 'panel2')
        for r in range(5):
            y = py1 - 0.075 - r * 0.118
            p.gbox((px - sx * 0.002, y + 0.05, (pz0 + pz1) / 2), (0.004, 0.014, pz1 - pz0 - 0.06), 'white')
            for i in range(15):
                z = pz0 + 0.045 + i * 0.048; out = random.random() < 0.08
                p.cyl(G(px, y, z), 0.0115, 0.03 if out else 0.016, 'frame', segs=6, axis=(-sx, 0, 0))
                if out: p.cyl(G(px - sx * 0.016, y, z), 0.0122, 0.008, 'white', segs=6, axis=(-sx, 0, 0))
        for (yy, zz) in ((py0 + 0.02, pz0 + 0.02), (py0 + 0.02, pz1 - 0.02), (py1 - 0.02, pz0 + 0.02), (py1 - 0.02, pz1 - 0.02)): p.cyl(G(px, yy, zz), 0.008, 0.004, 'rib', segs=6, axis=(-sx, 0, 0))
        # above it: a utility lamp and the rolled window shade; a yellow handhold
        p.gbar((x - sx * 0.07, 2.02, -0.75), (x - sx * 0.07, 2.02, -0.2), 0.03, 'beta', 10); p.gbox((x - sx * 0.05, 1.8, -0.1), (0.07, 0.07, 0.1), 'frame'); p.cyl(G(x - sx * 0.09, 1.8, -0.1), 0.028, 0.012, 'lit', segs=10, axis=(-sx, 0, 0))
        p.gtube([(x - sx * 0.02, 1.75, 0.14), (x - sx * 0.09, 1.75, 0.14), (x - sx * 0.09, 1.75, 0.5), (x - sx * 0.02, 1.75, 0.5)], 0.012, 'yellow', 8)
        # below it: stowage in white cloth bags with their straps and patches
        for (y, z, sy, sz, m) in ((0.72, -0.5, 0.34, 0.5, 'beta'), (0.3, -0.48, 0.42, 0.56, 'white'), (0.72, 0.03, 0.34, 0.42, 'white')):
            p.gbox((x - sx * 0.09, y, z), (0.18, sy, sz), m, batter=0.015)
            for dz in (-sz * 0.25, sz * 0.25): p.gbox((x - sx * 0.181, y, z + dz), (0.006, sy + 0.01, 0.03), 'rib')
            p.gbox((x - sx * 0.182, y + sy * 0.2, z), (0.004, 0.05, 0.1), 'velcro')
        # the cable runs along the top corner
        for k in range(4): p.gbar((x - sx * (0.05 + k * 0.022), H - 0.06 - (k % 2) * 0.02, F + 0.02), (x - sx * (0.05 + k * 0.022), H - 0.06 - (k % 2) * 0.02, B - 0.02), 0.01, ('frame', 'white', 'frame', 'orange')[k], 6)
        for z in (-0.5, -0.1, 0.3, 0.6): p.gbox((x - sx * 0.08, H - 0.07, z), (0.11, 0.06, 0.02), 'rib')
        # the armrest the man leans on, on its bracket from the console
        p.gbox((sx * 0.42, 1.05, -0.5), (0.06, 0.035, 0.46), 'tread', batter=0.008); p.gbar((sx * 0.42, 1.03, -0.66), on_slope(sx * 0.42, 0.1, 0.0), 0.012, 'rib', 6); p.gbar((sx * 0.42, 1.03, -0.4), (sx * 0.42, 0.72, -0.62), 0.01, 'rib', 6)
    # the oxygen hoses on the right, coiled on their hooks; the water gun
    for k, m in enumerate(('red', 'blue')):
        pts = [(W - 0.1 - 0.02 * k, 0.95 + 0.16 * math.sin(a) , 0.42 + 0.02 * k + 0.16 * math.cos(a)) for a in [i * math.pi / 6 for i in range(13)]]
        p.gtube(pts, 0.022, 'hose', 8); p.cyl(G(*pts[0]), 0.028, 0.05, m, segs=10, axis=(0, 0, 1))

    # ---------------- the ceiling: ribs, the overhead hatch, the docking window, the alignment telescope -------------
    for i in range(5):
        z0, z1 = F + (B - F) * i / 5, F + (B - F) * (i + 1) / 5
        q([(-W, H, z0), (W, H, z0), (W, H, z1), (-W, H, z1)], ('skin2', 'skin')[i % 2])
        p.gbox((0, H - 0.02, z0 if i else F + 0.015), (2 * W, 0.04, 0.03), 'rib')
    hz = 0.32
    p.cyl(G(0, H - 0.07, hz), 0.44, 0.07, 'rib', segs=36, axis=(0, 0, 1), cap=False)
    for i in range(36):
        a0, a1 = 2 * math.pi * i / 36, 2 * math.pi * (i + 1) / 36
        q([(0.44 * math.cos(a0), H - 0.07, hz + 0.44 * math.sin(a0)), (0.44 * math.cos(a1), H - 0.07, hz + 0.44 * math.sin(a1)), (0.38 * math.cos(a1), H - 0.07, hz + 0.38 * math.sin(a1)), (0.38 * math.cos(a0), H - 0.07, hz + 0.38 * math.sin(a0))], 'rib', (0, 0, hz))
        q([(0, H - 0.05, hz), (0.38 * math.cos(a0), H - 0.05, hz + 0.38 * math.sin(a0)), (0.38 * math.cos(a1), H - 0.05, hz + 0.38 * math.sin(a1))], 'white' if (i // 3) % 2 else 'beta', (0, 0, hz))
        if i % 3 == 0: p.cyl(G(0.41 * math.cos(a0), H - 0.075, hz + 0.41 * math.sin(a0)), 0.009, 0.006, 'frame', segs=6, axis=(0, 0, 1))
    p.gtube([(-0.14, H - 0.05, hz), (-0.14, H - 0.12, hz), (0.14, H - 0.12, hz), (0.14, H - 0.05, hz)], 0.014, 'yellow', 8)
    p.cyl(G(0, H - 0.085, hz + 0.2), 0.05, 0.035, 'rib', segs=14, axis=(0, 0, 1)); p.gbox((0, H - 0.09, hz - 0.22), (0.16, 0.03, 0.05), 'amber')
    # the docking window over the commander's head (left): a small oblong pane in a deep frame
    p.gbox((-0.52, H - 0.03, -0.38), (0.2, 0.06, 0.36), 'frame'); p.gbox((-0.52, H - 0.062, -0.38), (0.13, 0.004, 0.29), 'glass')
    # the alignment telescope hanging between the two men: barrel, eyepiece, guard ring, the reticle's knob
    p.cyl(G(0, H - 0.42, -0.5), 0.065, 0.42, 'rib', segs=16, axis=(0, 0, 1)); p.cyl(G(0, H - 0.5, -0.5), 0.045, 0.08, 'frame', segs=14, axis=(0, 0, 1))
    p.cyl(G(0, H - 0.52, -0.5), 0.05, 0.02, 'tread', segs=14, axis=(0, 0, 1)); p.cyl(G(0.065, H - 0.3, -0.5), 0.022, 0.03, 'frame', segs=10, axis=(1, 0, 0))
    p.gtube([(-0.09, H - 0.02, -0.5), (-0.12, H - 0.44, -0.5), (0.0, H - 0.47, -0.42), (0.12, H - 0.44, -0.5), (0.09, H - 0.02, -0.5)], 0.008, 'rib', 6)
    # a strip of overhead breakers on the right, lamps
    p.gbox((0.78, H - 0.07, -0.55), (0.56, 0.1, 0.24), 'panel2')
    for i in range(10):
        for j in range(3): p.cyl(G(0.55 + i * 0.05, H - 0.12, -0.63 + j * 0.08), 0.011, 0.016, 'frame', segs=6, axis=(0, 0, -1))
    for (x, z) in ((-0.6, 0.2), (0.6, 0.2)): p.gbox((x, H - 0.03, z), (0.16, 0.04, 0.1), 'frame'); p.gbox((x, H - 0.052, z), (0.13, 0.004, 0.07), 'lit')

    # ---------------- the floor, the step up to the midsection, the ascent engine's cover -------------------------
    q([(-W, 0, F), (W, 0, F), (W, 0, STEP_Z), (-W, 0, STEP_Z)], 'floor')
    for i in range(9):
        for j in range(4): p.gbox((-0.8 + i * 0.2, 0.004, -0.62 + j * 0.24), (0.14, 0.008, 0.035), 'tread')
    for sx in (-1, 1): p.gbox((sx * 0.5, 0.004, -0.2), (0.24, 0.006, 0.1), 'velcro')
    q([(-W, 0, STEP_Z), (W, 0, STEP_Z), (W, STEP_H, STEP_Z), (-W, STEP_H, STEP_Z)], 'skin2', (0, 1, -1))
    q([(-W, STEP_H, STEP_Z), (W, STEP_H, STEP_Z), (W, STEP_H, B), (-W, STEP_H, B)], 'floor')
    p.gbox((0, STEP_H - 0.012, STEP_Z - 0.006), (2 * W - 0.1, 0.024, 0.02), 'yellow')
    for k in range(-3, 4): p.gbox((k * 0.3, STEP_H * 0.5, STEP_Z - 0.008), (0.02, STEP_H, 0.016), 'rib')
    # the engine cover: a white drum on the deck with its ribs, clamp band and lid
    ez = 0.56
    p.cyl(G(0, STEP_H, ez), 0.3, 0.3, 'white', segs=28, axis=(0, 0, 1)); p.cyl(G(0, STEP_H + 0.3, ez), 0.3, 0.05, 'beta', segs=28, axis=(0, 0, 1), r2=0.22)
    p.cyl(G(0, STEP_H + 0.12, ez), 0.306, 0.03, 'rib', segs=28, axis=(0, 0, 1))
    for i in range(10): a = 2 * math.pi * i / 10; p.gbox((0.305 * math.sin(a), STEP_H + 0.15, ez + 0.305 * math.cos(a)), (0.02, 0.3, 0.02), 'rib', rot=-a)
    p.gbox((0, STEP_H + 0.356, ez), (0.12, 0.012, 0.08), 'velcro')

    # ---------------- the back wall and what is stowed against it ---------------------------------------------------
    q([(-W, STEP_H, B), (W, STEP_H, B), (W, H, B), (-W, H, B)], 'skin')
    for k in range(-3, 4): p.gbox((k * 0.33, (STEP_H + H) / 2, B - 0.02), (0.03, H - STEP_H, 0.04), 'rib')
    for y in (1.2, 1.9): p.gbox((0, y, B - 0.018), (2 * W, 0.035, 0.036), 'rib')
    # the two backpacks, one on the deck on the left, one hung on the back wall; helmet bags
    for (x, y, z) in ((-0.72, STEP_H + 0.34, 0.55), (-0.32, 1.55, B - 0.14)):
        p.gbox((x, y, z), (0.5, 0.66, 0.24), 'white', batter=0.02); p.gbox((x, y + 0.2, z - 0.122), (0.3, 0.12, 0.006), 'panel'); p.gbox((x - 0.12, y - 0.1, z - 0.122), (0.1, 0.06, 0.006), 'velcro')
        for dx in (-0.16, 0.16): p.gbox((x + dx, y, z - 0.122), (0.035, 0.68, 0.008), 'rib')
        p.cyl(G(x + 0.18, y + 0.33, z), 0.035, 0.06, 'rib', segs=10, axis=(0, 0, 1)); p.gbox((x, y + 0.36, z), (0.3, 0.06, 0.16), 'beta', batter=0.02)
    for (x, y) in ((0.35, 1.9), (0.8, 1.9)): p.dome(G(x, y - 0.14, B - 0.2), 0.16, 0.3, 'beta', segs=14, rings=4); p.gbox((x, y - 0.13, B - 0.2), (0.34, 0.03, 0.34), 'rib')
    # the environmental unit on the right: its box, the two round canisters with their handles, valves, the fan
    p.gbox((0.72, STEP_H + 0.34, B - 0.2), (0.7, 0.68, 0.36), 'panel', batter=0.01)
    for (x, y, r) in ((0.52, STEP_H + 0.5, 0.1), (0.78, STEP_H + 0.5, 0.1)):
        p.cyl(G(x, y, B - 0.4), r, 0.06, 'rib', segs=20, axis=(0, 1, 0)); p.cyl(G(x, y, B - 0.44), r * 0.86, 0.04, 'white', segs=20, axis=(0, 1, 0)); p.gbar((x - 0.05, y, B - 0.46), (x + 0.05, y, B - 0.46), 0.012, 'frame', 6)
    for i, m in enumerate(('red', 'blue', 'yellow', 'white')): p.cyl(G(0.45 + i * 0.13, STEP_H + 0.2, B - 0.38), 0.03, 0.035, m, segs=10, axis=(0, 1, 0)); p.gbox((0.45 + i * 0.13, STEP_H + 0.27, B - 0.384), (0.09, 0.022, 0.004), 'white')
    p.cyl(G(1.0, STEP_H + 0.5, B - 0.38), 0.06, 0.05, 'frame', segs=14, axis=(0, 1, 0))
    p.gtube([(0.5, STEP_H + 0.68, B - 0.3), (0.5, 1.5, B - 0.1), (0.9, 1.6, B - 0.08), (W - 0.06, 1.3, 0.5)], 0.02, 'hose', 8)
    # a long white stowage bag across the top of the back wall, the yellow handrail under it
    p.gbox((0.2, 2.1, B - 0.12), (1.3, 0.26, 0.22), 'beta', batter=0.03); p.gtube([(-0.9, 1.25, B - 0.03), (-0.9, 1.25, B - 0.1), (-0.3, 1.25, B - 0.1), (-0.3, 1.25, B - 0.03)], 0.012, 'yellow', 8)
    return p


if __name__ == '__main__':
    pieces = [room()]
    for qq in pieces: print(qq.name, sum(len(f.verts) - 2 for f in qq.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'lm': 4096}, samples=24, ao_strength=0.8, ao_distance=0.6)
