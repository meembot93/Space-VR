# Apollo 13's blown-out bay (Service Module sector 4), built into apollo_csm.py's kit when it is run with `a13`.
#
# What the crew photographed when the Service Module was cast off: one whole skin panel gone, from the shelf under
# the fairing down to the engine end, and the bay behind it open to space. In the bay, top to bottom: the three fuel
# cells standing on their shelf, the two oxygen tanks side by side (tank 2 burst: only a torn, blackened half shell
# is left), and the two hydrogen tanks, one above and one below their shelf. Round them the radial beams, the
# tunnel wall, pipes and wiring; shredded Mylar and Kapton insulation hangs out of the hole, the skin's edges are
# torn and bent outward, and soot streaks the panels on either side.
#
# The bay's middle faces -y (game +z). build_bay(k, R, ZT, ZB, A0, A1): k the kit, R the skin's radius, ZT..ZB the
# panel's top and bottom, A0..A1 the angles of its two edges.
import math, random
from mathutils import Matrix, Vector


def build_bay(k, R, ZT, ZB, A0, A1):
    rnd = random.Random(13)
    RI = 0.6                                        # the centre tunnel's wall
    P = lambda s, r, z: Vector((s, -r, z))          # a point in the bay: s across it, r out from the axis, z along it
    C = lambda a, r, z: Vector((r * math.cos(a), r * math.sin(a), z))

    def poly(pts, col):
        f = k.bm.faces.new([k.bm.verts.new(p) for p in pts]); f[k.col] = k.ci(col); return f

    def cable(pts, r, col, segs=5):
        for a, b in zip(pts, pts[1:]):
            d = b - a
            if d.length < 1e-4: continue
            q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
            k.tube(Matrix.Translation(a) @ q, r, d.length, col, segs=segs, cap=False)

    def sag(a, b, drop, n=6, wob=0.0):
        """points along a hanging line from a to b"""
        return [a.lerp(b, i / n) + Vector(((rnd.random() - 0.5) * wob, (rnd.random() - 0.5) * wob, -drop * math.sin(math.pi * i / n))) for i in range(n + 1)]

    def ball(c, r, col, segs=16, rings=9, lo=0.0, hi=1.0):
        prof = []
        for i in range(rings + 1):
            t = lo + (hi - lo) * i / rings; a = -math.pi / 2 + math.pi * t
            prof.append((0.0 if abs(math.cos(a)) < 1e-4 else r * math.cos(a), r * math.sin(a)))
        return k.lathe(prof, segs, col, m=Matrix.Translation(c))

    def sheet(o, u, v, nu, nv, col, amp=0.05, curl=0.0, ragged=0.35, n=None):
        """a crinkled sheet of insulation: o a corner of the edge it hangs from, u along that edge, v the way it hangs;
        the free end is ragged and curls along n"""
        n = (n or u.cross(v)).normalized(); grid = []
        taper, lean = 0.25 + rnd.random() * 0.5, (rnd.random() - 0.5) * 0.5       # torn to a ragged tongue, off to one side
        for j in range(nv + 1):
            row = []
            for i in range(nu + 1):
                fj = j / nv; fi = i / nu
                fi = 0.5 + (fi - 0.5) * (1 - taper * fj * fj) + lean * fj * fj
                p = o + u * fi + v * (fj * (1 - (ragged * rnd.random() if j == nv else ragged * 0.25 * rnd.random() * fj)))
                p = p + n * ((rnd.random() - 0.5) * amp * (0.3 + fj) + curl * fj * fj) + u.normalized() * (rnd.random() - 0.5) * amp * fj
                row.append(k.bm.verts.new(p))
            grid.append(row)
        for j in range(nv):
            for i in range(nu):
                f = k.bm.faces.new([grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]); f[k.col] = k.ci(col)

    def pie(z, col, r0=RI, r1=None, th=0.0):
        r1 = r1 or R - 0.05
        k.lathe([(r0, z), (r1, z)], 7, col, a0=A0, a1=A1)
        if th:
            k.lathe([(r1, z - th), (r0, z - th)], 7, col, a0=A0, a1=A1)
            k.lathe([(r1, z - th), (r1, z)], 7, col, a0=A0, a1=A1)

    # ---- the bay's own walls: the tunnel, the two radial beams with their ribs, the ends ----
    k.lathe([(RI, ZB), (RI, ZT)], 8, 'beam', a0=A0 - 0.02, a1=A1 + 0.02)
    for (a, sg) in ((A0, 1), (A1, -1)):
        poly([C(a, RI, ZB), C(a, R - 0.005, ZB), C(a, R - 0.005, ZT), C(a, RI, ZT)], 'beam')
        n = 11
        for i in range(n):                           # ribs across the web, a flange down its outer edge
            z = ZB + (ZT - ZB) * (i + 0.5) / n; mid = C(a + sg * 0.012, (RI + R) / 2, z)
            k.box(None, (R - RI - 0.04, 0.035, 0.05), 'beam', m=Matrix.Translation(mid) @ Matrix.Rotation(a, 4, 'Z'))
        k.box(None, (0.06, 0.07, ZT - ZB), 'beam', m=Matrix.Translation(C(a + sg * 0.016, R - 0.04, (ZT + ZB) / 2)) @ Matrix.Rotation(a, 4, 'Z'))
    pie(ZT - 0.01, 'beam'); pie(ZB + 0.03, 'beam')
    Z1, Z2, Z3 = -2.5, -3.85, -5.35                 # the fuel-cell shelf, the oxygen shelf, the hydrogen shelf
    for z in (Z1, Z2, Z3): pie(z, 'beam', th=0.06)

    # ---- the three fuel cells on the top shelf: a wide can, a flange, the narrower pressure jacket, a domed top ----
    for n, (s, r) in enumerate(((-0.38, 1.42), (0.38, 1.42), (0.0, 0.98))):
        c = P(s, r, Z1)
        k.tube(Matrix.Translation(c), 0.25, 0.5, 'fcell', segs=16)
        k.tube(Matrix.Translation(c + Vector((0, 0, 0.5))), 0.285, 0.04, 'beam', segs=16)
        k.tube(Matrix.Translation(c + Vector((0, 0, 0.54))), 0.21, 0.52, 'fcell', segs=16, cap=False)
        ball(c + Vector((0, 0, 1.06)), 0.21, 'fcell', segs=16, rings=5, lo=0.5, hi=1.0)
        k.tube(Matrix.Translation(c + Vector((0, 0, 1.27))), 0.05, 0.1, 'tank', segs=8)
        for j in range(8):                           # the bolts round the flange
            a = j * math.pi / 4; k.box(c + Vector((0.265 * math.cos(a), 0.265 * math.sin(a), 0.55)), (0.03, 0.03, 0.03), 'tank2')
        k.box(c + Vector((0.0, -0.2 if r > 1.2 else 0.0, 0.25)) + Vector((0.16 if s <= 0 else -0.16, 0, 0)), (0.14, 0.14, 0.2), 'beam', bevel=0.012)   # its pump pack
        # pipes from its top up to the radiator lines under the fairing
        top = c + Vector((0, 0, 1.37)); up = Vector((top.x * 0.6, -0.75, ZT - 0.12))
        cable([top, top + Vector((0, 0, 0.12)), up], 0.018, 'tank', 6)
        cable([c + Vector((0.1, 0.1, 1.2)), c + Vector((0.14, 0.2, 1.42)), Vector((top.x * 0.4, -0.7, ZT - 0.2))], 0.012, 'wire_y')
    for z in (ZT - 0.12, ZT - 0.2): k.lathe([(0.72, z - 0.016), (0.74, z), (0.72, z + 0.016)], 7, 'tank', a0=A0, a1=A1)

    # ---- the oxygen shelf: tank 1 whole, tank 2 burst ----
    zc = Z2 + 0.39
    t1 = P(-0.37, 1.33, zc)
    ball(t1, 0.33, 'tank', segs=18, rings=10)
    k.lathe([(0.336, -0.03), (0.345, 0), (0.336, 0.03)], 18, 'beam', m=Matrix.Translation(t1))
    k.tube(Matrix.Translation(t1 + Vector((0, 0, 0.31))), 0.07, 0.12, 'beam', segs=10)
    for j in range(3):                               # its three feet
        a = j * 2.1 + 0.4; k.tube(Matrix.Translation(t1 + Vector((0.2 * math.cos(a), 0.2 * math.sin(a), -0.39))), 0.025, 0.16, 'beam', segs=5)
    cable([t1 + Vector((0, 0, 0.43)), t1 + Vector((0.0, 0.25, 0.6)), P(-0.2, 0.68, Z1 - 0.2)], 0.016, 'tank', 6)
    # tank 2: the bottom of its shell, ripped open and black, on its bent feet; the shelf under it scorched
    t2 = P(0.37, 1.33, zc - 0.03)
    rings = ball(t2, 0.33, 'soot', segs=18, rings=6, lo=0.0, hi=0.52)
    for i, v in enumerate(rings[-1]):
        j = rnd.random(); v.co += Vector(((v.co.x - t2.x) * 0.25 * j, (v.co.y - t2.y) * 0.25 * j, -0.2 * rnd.random() + (0.16 if i % 3 == 0 else 0)))
    for i, v in enumerate(rings[-2]): v.co += Vector((0, 0, -0.08 * rnd.random()))
    ball(t2 + Vector((0, 0, 0.02)), 0.26, 'tank', segs=10, rings=3, lo=0.0, hi=0.3)        # the bright inner shell showing through
    k.lathe([(0.2, Z2 + 0.004), (0.62, Z2 + 0.004)], 9, 'soot', m=Matrix.Translation(Vector((t2.x, t2.y, 0))))
    for j in range(3):
        a = j * 2.1 + 1.0; k.tube(Matrix.Translation(t2 + Vector((0.2 * math.cos(a), 0.2 * math.sin(a), -0.36))) @ Matrix.Rotation(0.5 - j * 0.4, 4, 'X'), 0.025, 0.16, 'soot', segs=5)
    # shreds of the burst tank's insulation, blown outward and upward
    for j in range(7):
        a = -0.9 + j * 0.3 + rnd.random() * 0.15; d = Vector((math.sin(a), -math.cos(a) * 0.9, 0.35 + rnd.random() * 0.5)).normalized()
        w = Vector((d.y, -d.x, 0)).normalized() * (0.1 + rnd.random() * 0.12)
        sheet(t2 + d * 0.22 - w * 0.5, w, d * (0.35 + rnd.random() * 0.45), 2, 4, 'kapton' if j % 2 else 'mylar', amp=0.07, curl=(rnd.random() - 0.5) * 0.3)
    # the valve module and its plumbing at the back of the shelf
    k.box(P(0.0, 0.78, Z2 + 0.2), (0.4, 0.16, 0.36), 'beam', bevel=0.015)
    for j in range(4): k.tube(Matrix.Translation(P(-0.14 + j * 0.095, 0.87, Z2 + 0.25)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 0.03, 0.05, 'tank', segs=8)
    cable([P(-0.1, 0.88, Z2 + 0.3), P(-0.3, 1.0, Z2 + 0.5), t1 + Vector((0.1, 0.2, 0.25))], 0.014, 'tank', 6)
    cable([P(0.1, 0.88, Z2 + 0.3), P(0.3, 1.0, Z2 + 0.45), P(0.42, 1.15, Z2 + 0.62), P(0.5, 1.5, Z2 + 0.8)], 0.014, 'soot', 6)   # tank 2's line: torn off, bent out

    # ---- the two hydrogen tanks, one above and one below their shelf, joined through it ----
    for sg in (1, -1):
        h = P(0.0, 1.27, Z3 + (0.5 if sg > 0 else -0.56))
        ball(h, 0.43, 'tank2', segs=18, rings=10)
        k.lathe([(0.436, -0.035), (0.447, 0), (0.436, 0.035)], 18, 'beam', m=Matrix.Translation(h))
        for j in range(4):
            a = j * math.pi / 2 + 0.6
            cable([h + Vector((0.44 * math.cos(a), 0.44 * math.sin(a), 0)), Vector((h.x + 0.5 * math.cos(a), h.y + 0.5 * math.sin(a), Z3 - (0.06 if sg < 0 else 0)))], 0.02, 'beam')
        cable([h + Vector((0, 0, 0.43 * sg)), h + Vector((0.0, 0.3, 0.5 * sg)), P(0.12, 0.68, h.z + 0.5 * sg)], 0.016, 'tank', 6)
    k.tube(Matrix.Translation(P(0.0, 1.27, Z3 - 0.14)), 0.09, 0.22, 'beam', segs=10)

    # ---- pipes up the tunnel wall, the wiring harness down the beam, loose ends hanging out of the hole ----
    for j in range(4):
        a = (A0 + A1) / 2 - 0.36 + j * 0.24
        cable([C(a, RI + 0.035, ZB + 0.1), C(a, RI + 0.035, ZT - 0.1)], 0.02 if j % 2 else 0.028, 'tank' if j != 1 else 'kapton', 6)
    for i in range(9):
        z = ZB + 0.4 + i * 0.68; k.lathe([(RI + 0.07, z - 0.02), (RI + 0.07, z + 0.02)], 5, 'beam', a0=(A0 + A1) / 2 - 0.45, a1=(A0 + A1) / 2 + 0.45)
    for j, col in enumerate(('wire_w', 'wire_y', 'wire_r', 'wire_w')):
        r = 1.0 + j * 0.035; pts = [C(A0 + 0.03, r, ZB + 0.2)]
        for i in range(1, 12): pts.append(C(A0 + 0.03 + (rnd.random() - 0.5) * 0.006, r + (rnd.random() - 0.5) * 0.02, ZB + 0.2 + i * (ZT - ZB - 0.4) / 11))
        cable(pts, 0.011, col, 4)
    for i in range(6):
        z = ZB + 0.6 + i * 1.05; k.box(None, (0.2, 0.03, 0.035), 'beam', m=Matrix.Translation(C(A0 + 0.05, 1.05, z)) @ Matrix.Rotation(A0, 4, 'Z'))
    # torn wires out of the hole, by the burst tank and lower down
    for j, (s, z, col) in enumerate(((0.62, Z2 + 0.9, 'wire_r'), (0.7, Z2 + 0.7, 'wire_w'), (0.5, Z2 + 1.1, 'wire_y'), (-0.66, Z3 + 0.9, 'wire_w'), (0.74, Z1 + 0.5, 'wire_r'), (-0.7, Z1 + 0.3, 'wire_y'), (0.2, Z2 + 0.02, 'wire_w'), (-0.1, Z3 + 0.02, 'wire_r'))):
        a = P(s * 0.9, 1.25, z); b = P(s * (1.05 + rnd.random() * 0.4), R + 0.25 + rnd.random() * 0.5, z - 0.3 - rnd.random() * 0.5)
        cable(sag(a, b, 0.12 + rnd.random() * 0.2, 7, 0.05), 0.009, col, 4)

    # ---- insulation: big torn sheets of Mylar hanging out from the top, strips along the beams and shelves ----
    w = R * math.sin((A1 - A0) / 2) * 0.9
    sheet(P(-w * 0.9, R - 0.06, ZT - 0.04), Vector((w * 0.8, 0, 0)), Vector((0.05, -0.45, -0.95)), 5, 7, 'mylar', amp=0.09, curl=0.25, n=Vector((0, -1, 0.3)))
    sheet(P(w * 0.15, R - 0.06, ZT - 0.04), Vector((w * 0.7, 0, 0)), Vector((0.1, -0.25, -0.6)), 4, 5, 'kapton', amp=0.08, curl=0.2, n=Vector((0, -1, 0.3)))
    for (sg, z, L, col) in ((1, Z1 - 0.1, 1.1, 'mylar'), (1, Z2 - 0.5, 0.8, 'kapton'), (-1, Z2 + 0.3, 1.0, 'mylar'), (-1, Z3 - 0.2, 1.2, 'mylar'), (1, Z3 + 0.2, 0.7, 'mylar'), (-1, Z1 + 0.6, 0.7, 'kapton')):
        a = A1 if sg > 0 else A0; o = C(a, R - 0.03, z)
        out = Vector((sg * 0.25, -1, -0.15 - rnd.random() * 0.3)).normalized()
        sheet(o, Vector((0, 0, -(0.35 + rnd.random() * 0.4))), out * L * 0.6, 3, 5, col, amp=0.08, curl=(rnd.random() - 0.3) * 0.3, n=Vector((sg, 0.2, 0)))
    for (z, s0, s1, col) in ((Z1, -0.6, -0.1, 'mylar'), (Z2, -0.2, 0.5, 'kapton'), (Z3, 0.1, 0.62, 'mylar'), (ZB + 0.03, -0.55, 0.3, 'kapton')):
        sheet(P(s0, R - 0.08, z - 0.06), Vector((s1 - s0, 0, 0)), Vector((0, -0.18, -0.4 - rnd.random() * 0.3)), 4, 4, col, amp=0.07, curl=0.12, n=Vector((0, -1, 0)))
    # blankets still on the tunnel wall, scorched where the tank went
    sheet(C(A0 + 0.1, RI + 0.09, Z2 + 1.25), C(A1 - 0.1, RI + 0.09, Z2 + 1.25) - C(A0 + 0.1, RI + 0.09, Z2 + 1.25), Vector((0, 0, -1.2)), 5, 5, 'soot', amp=0.05, ragged=0.1)
    sheet(C(A0 + 0.1, RI + 0.09, Z3 + 1.4), C(A1 - 0.1, RI + 0.09, Z3 + 1.4) - C(A0 + 0.1, RI + 0.09, Z3 + 1.4), Vector((0, 0, -1.3)), 5, 5, 'kapton', amp=0.05, ragged=0.1)
    sheet(C(A0 + 0.1, RI + 0.09, ZB + 1.4), C(A1 - 0.1, RI + 0.09, ZB + 1.4) - C(A0 + 0.1, RI + 0.09, ZB + 1.4), Vector((0, 0, -1.3)), 5, 5, 'mylar', amp=0.05, ragged=0.1)

    # ---- the skin's torn edges, bent outward, and the soot beside the hole ----
    n = 30
    for (a, sg) in ((A0, 1), (A1, -1)):
        zs = [ZB + (ZT - ZB) * i / n for i in range(n + 1)]
        # the tear: teeth of skin left along the edge, curling out
        edge = [C(a, R, z) for z in zs]
        tip = [C(a + sg * (0.02 + rnd.random() * 0.07), R + 0.02 + rnd.random() * (0.2 if abs(z - (Z2 + 0.5)) < 1.0 else 0.09), z + (rnd.random() - 0.5) * 0.1) for z in zs]
        for i in range(n):
            if rnd.random() < 0.12: continue
            poly([edge[i], edge[i + 1], tip[i + 1], tip[i]] if rnd.random() < 0.6 else [edge[i], edge[i + 1], tip[i]], 'white' if rnd.random() < 0.7 else 'mylar')
        # soot: a ragged dark band on the skin beside the hole, widest level with the oxygen shelf
        far = [a - sg * (0.035 + rnd.random() * 0.05 + 0.2 * math.exp(-((z - (Z2 + 0.6)) / 0.9) ** 2) * (0.5 + rnd.random())) for z in zs]
        for i in range(n):
            poly([C(a, R + 0.004, zs[i]), C(a, R + 0.004, zs[i + 1]), C(far[i + 1], R + 0.004, zs[i + 1]), C(far[i], R + 0.004, zs[i])][::sg], 'soot')
            m = (far[i] + far[i + 1]) / 2
            if rnd.random() < 0.5: poly([C(far[i], R + 0.004, zs[i]), C(far[i + 1], R + 0.004, zs[i + 1]), C(m - sg * (0.05 + rnd.random() * 0.12), R + 0.004, (zs[i] + zs[i + 1]) / 2 + (rnd.random() - 0.5) * 0.3)][::sg], 'soot')
    m = 9
    for (z, sg) in ((ZT, -1), (ZB, 1)):
        aa = [A0 + (A1 - A0) * i / m for i in range(m + 1)]
        tip = [C(x + (rnd.random() - 0.5) * 0.03, R + 0.02 + rnd.random() * 0.1, z + sg * (0.04 + rnd.random() * 0.16)) for x in aa]
        for i in range(m):
            if rnd.random() < 0.15: continue
            poly([C(aa[i], R, z), C(aa[i + 1], R, z), tip[i + 1], tip[i]], 'white' if rnd.random() < 0.6 else 'mylar')
    # soot above the hole on the top band
    zs = ZT
    for i in range(m):
        a0, a1 = A0 + (A1 - A0) * i / m, A0 + (A1 - A0) * (i + 1) / m
        poly([C(a0, R + 0.004, zs), C(a1, R + 0.004, zs), C((a0 + a1) / 2 + (rnd.random() - 0.5) * 0.05, R + 0.004, zs + 0.08 + rnd.random() * 0.3)], 'soot')
