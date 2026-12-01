# The crew access arm (swing arm 9) of the Saturn V's launch tower, as you walk along it 100 m up, and the outside of
# the white room at its end; modelled and baked in Blender (js/era3/crewarm.js puts it over the tower model's own
# plain arm). Game axes: x across, y up from the walkway's floor, z along the arm from the tower (z = Z0) to the
# white room (its door at z = ZW, the capsule beyond).
#   crew_arm   the box truss in tube steel (chords, posts, diagonals, top bracing, the lower truss), the grating
#              floor with its kick plates, handrails, the pipe and cable runs, lamps, signs; the white room's ribbed
#              outer walls, roof and plant, the door frame with its open door, lamp and sign
#   python3 -I tools/blender/crew_arm.py     (writes models/sets/crewarm.glb)
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import setkit as K
import whiteroom as WR
from whiteroom import P, paint

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'sets', 'crewarm.glb')
random.seed(4)
Z0, ZW, ZE = -12.4, -4.4, -1.4          # tower face, the white room's door wall, its far end (by the capsule)
HW, TOP, LOW = 1.5, 2.9, -2.9           # half width between the chords, the top chords, the lower truss
paint('oxide', 0xb5442e, 0.14, 0.55, 0.3); paint('oxide2', 0xa23a26, 0.14, 0.55, 0.3); paint('grate', 0x6c7074, 0.2, 0.6, 0.3); paint('plate', 0x858a8e, 0.15, 0.5, 0.3)
paint('rail', 0xd8b21c, 0.08, 0.5, 0.15); paint('siding', 0xe8e6dc, 0.1, 0.6, 0.25); paint('siding2', 0xd9d7cc, 0.1, 0.6, 0.25); paint('pipe', 0xc9ccc8, 0.12, 0.4, 0.2)
paint('door', 0xbfc4c6, 0.1, 0.5, 0.2); paint('inside', 0xf4f2e8, 0.03, 0.5, 0.0); paint('sign', 0x1c3a7a, 0.05, 0.5, 0.1); paint('lamp', 0xfff6d8, 0.0, 0.3, 0.0)


def arm():
    p = P('crew_arm', 'arm')
    UP = (0, 50, (Z0 + ZW) / 2)
    # ---- the truss: four chords, posts and diagonals each side, bracing over the top, the deeper truss below ----
    for sx in (-1, 1):
        for y in (-0.16, TOP, LOW): p.gbar((sx * HW, y, Z0), (sx * HW, y, ZW + 0.05), 0.085 if y != LOW else 0.07, 'oxide', 8)
        n = 5; L = (ZW - Z0) / n
        for i in range(n + 1):
            z = Z0 + i * L
            p.gbar((sx * HW, LOW, z), (sx * HW, TOP, z), 0.06, 'oxide2', 6)
            p.gbox((sx * HW, -0.16, z), (0.26, 0.26, 0.02), 'oxide'); p.gbox((sx * HW, TOP, z), (0.26, 0.26, 0.02), 'oxide')            # gusset plates
            if i < n:
                a, b = (z, z + L) if i % 2 == 0 else (z + L, z)
                p.gbar((sx * HW, -0.16, a), (sx * HW, TOP, b), 0.04, 'oxide2', 6); p.gbar((sx * HW, LOW, b), (sx * HW, -0.16, a), 0.04, 'oxide2', 6)
    n = 5; L = (ZW - Z0) / n
    for i in range(n + 1):
        z = Z0 + i * L
        p.gbar((-HW, TOP, z), (HW, TOP, z), 0.05, 'oxide', 6); p.gbar((-HW, LOW, z), (HW, LOW, z), 0.05, 'oxide', 6); p.gbar((-HW, -0.16, z), (HW, -0.16, z), 0.06, 'oxide', 6)
        if i < n: p.gbar((-HW, TOP, z), (HW, TOP, z + L), 0.035, 'oxide2', 6); p.gbar((HW, TOP, z), (-HW, TOP, z + L), 0.035, 'oxide2', 6)
    # ---- the walkway: grating panels between kick plates, tread strips, the handrails ----
    FW = 1.15
    for i in range(16):
        z0, z1 = Z0 + (ZW - Z0) * i / 16, Z0 + (ZW - Z0) * (i + 1) / 16
        p.gquad([(-FW, 0, z0), (FW, 0, z0), (FW, 0, z1), (-FW, 0, z1)], 'grate' if i % 2 else 'plate', UP)
        p.gquad([(-FW, -0.08, z0), (FW, -0.08, z0), (FW, -0.08, z1), (-FW, -0.08, z1)], 'plate', (0, -50, 0))
        for k in range(5): p.gbox((0, 0.004, z0 + (z1 - z0) * (k + 0.5) / 5), (2 * FW - 0.12, 0.008, 0.016), 'plate' if i % 2 else 'grate')
    for sx in (-1, 1):
        p.gbox((sx * FW, 0.03, (Z0 + ZW) / 2), (0.02, 0.22, ZW - Z0), 'oxide')                                                     # kick plate
        for y, r in ((1.07, 0.024), (0.56, 0.018)): p.gbar((sx * FW, y, Z0), (sx * FW, y, ZW), r, 'rail', 8)
        for i in range(9): z = Z0 + (ZW - Z0) * i / 8; p.gbar((sx * FW, 0, z), (sx * FW, 1.07, z), 0.02, 'rail', 6)
        for i in range(5): z = Z0 + (ZW - Z0) * (i + 0.5) / 5; p.gbar((sx * FW, -0.1, z), (sx * HW, -0.16, z), 0.03, 'oxide2', 6)  # floor outriggers
    # ---- services along the arm: two pipes and a cable tray on the left, conduit and lamps on the right, signs ----
    for k, (y, r, m) in enumerate(((2.45, 0.06, 'pipe'), (2.25, 0.04, 'pipe'), (2.6, 0.03, 'rail'))): p.gbar((-HW + 0.16 + k * 0.02, y, Z0), (-HW + 0.16 + k * 0.02, y, ZW + 0.3), r, m, 8)
    for i in range(6): z = Z0 + 0.5 + i * 1.45; p.gbox((-HW + 0.16, 2.42, z), (0.2, 0.5, 0.03), 'oxide2')
    p.gbox((HW - 0.2, 2.5, (Z0 + ZW) / 2), (0.24, 0.05, ZW - Z0), 'plate')
    for k in range(4): p.gbar((HW - 0.29 + k * 0.06, 2.55, Z0), (HW - 0.29 + k * 0.06, 2.55, ZW + 0.3), 0.018, ('dark', 'pipe', 'dark', 'red')[k], 6)
    for i in range(4):
        z = Z0 + 1.0 + i * 2.1
        p.gbox((HW - 0.2, 2.34, z), (0.16, 0.12, 0.3), 'dark'); p.gbox((HW - 0.2, 2.275, z), (0.12, 0.012, 0.25), 'lamp')
    p.gbox((-HW + 0.08, 1.75, Z0 + 2.3), (0.02, 0.36, 1.3), 'sign'); p.gbox((-HW + 0.092, 1.75, Z0 + 2.3), (0.004, 0.08, 1.05), 'inside')
    p.gbox((HW - 0.08, 1.75, Z0 + 4.6), (0.02, 0.3, 0.3), 'rail'); p.gbox((HW - 0.092, 1.75, Z0 + 4.6), (0.004, 0.2, 0.05), 'dark')
    # ---- the white room from outside: ribbed siding, corner posts, roof with its air plant, the door wall ----
    RW, RH = 1.78, 3.25
    def siding(a, b, face):
        (x0, z0), (x1, z1) = a, b; n = max(2, int(math.hypot(x1 - x0, z1 - z0) / 0.14))
        for i in range(n):
            u0, u1 = i / n, (i + 1) / n; A = (x0 + (x1 - x0) * u0, z0 + (z1 - z0) * u0); Bq = (x0 + (x1 - x0) * u1, z0 + (z1 - z0) * u1)
            p.gquad([(A[0], -0.12, A[1]), (Bq[0], -0.12, Bq[1]), (Bq[0], RH, Bq[1]), (A[0], RH, A[1])], ('siding', 'siding2')[i % 2], face)
            if i % 2 == 0:
                nx, nz = face[0] - (A[0] + Bq[0]) / 2, face[2] - (A[1] + Bq[1]) / 2; d = math.hypot(nx, nz); nx, nz = nx / d * 0.02, nz / d * 0.02
                p.gbox(((A[0] + Bq[0]) / 2 + nx, RH / 2 - 0.06, (A[1] + Bq[1]) / 2 + nz), (0.03 if abs(nz) > abs(nx) else 0.04, RH + 0.12, 0.04 if abs(nz) > abs(nx) else 0.03), 'siding2')
    for sx in (-1, 1): siding((sx * RW, ZW), (sx * RW, ZE), (sx * 60, 1.5, (ZW + ZE) / 2))
    # the door wall, round the doorway (0.95 wide, 2.05 high, in the middle)
    DW, DH = 0.5, 2.08
    siding((-RW, ZW), (-DW - 0.08, ZW), (0, 1.5, -60)); siding((DW + 0.08, ZW), (RW, ZW), (0, 1.5, -60))
    p.gquad([(-DW - 0.08, DH + 0.08, ZW), (DW + 0.08, DH + 0.08, ZW), (DW + 0.08, RH, ZW), (-DW - 0.08, RH, ZW)], 'siding', (0, 1.5, -60))
    for sx in (-1, 1): p.gbox((sx * (DW + 0.04), DH / 2, ZW - 0.02), (0.09, DH + 0.1, 0.14), 'door')
    p.gbox((0, DH + 0.045, ZW - 0.02), (2 * DW + 0.17, 0.09, 0.14), 'door'); p.gbox((0, -0.02, ZW - 0.02), (2 * DW + 0.17, 0.05, 0.2), 'rail')
    # through the doorway: the bright lobby wall a little way in (the room itself is the next scene)
    p.gquad([(-DW, 0, ZW + 1.7), (DW, 0, ZW + 1.7), (DW, DH, ZW + 1.7), (-DW, DH, ZW + 1.7)], 'inside', (0, 1, -60))
    for sx in (-1, 1): p.gquad([(sx * DW, 0, ZW), (sx * DW, 0, ZW + 1.7), (sx * DW, DH, ZW + 1.7), (sx * DW, DH, ZW)], 'inside', (0, 1, ZW + 0.8))
    p.gquad([(-DW, 0, ZW), (DW, 0, ZW), (DW, 0, ZW + 1.7), (-DW, 0, ZW + 1.7)], 'grate', (0, 9, ZW)); p.gquad([(-DW, DH, ZW), (DW, DH, ZW), (DW, DH, ZW + 1.7), (-DW, DH, ZW + 1.7)], 'inside', (0, -9, ZW))
    p.gbox((0, 1.2, ZW + 1.68), (0.5, 0.3, 0.02), 'sign'); p.gbox((0.3, 1.05, ZW + 1.66), (0.05, 2.0, 0.03), 'door')
    # the door itself, swung open against the wall on the right; lamp and sign over the doorway; an intercom box
    p.gbox((DW + 0.12 + 0.48, DH / 2 + 0.02, ZW - 0.1), (0.96, DH, 0.05), 'door'); p.gbox((DW + 0.12 + 0.48, 1.45, ZW - 0.13), (0.34, 0.44, 0.012), 'dark'); p.gbar((DW + 0.95, 1.0, ZW - 0.13), (DW + 0.95, 1.18, ZW - 0.17), 0.016, 'plate', 6)
    for y in (0.3, 1.8): p.gbox((DW + 0.14, y, ZW - 0.1), (0.05, 0.14, 0.07), 'plate')
    p.gbox((0, 2.62, ZW - 0.03), (1.9, 0.4, 0.03), 'sign'); p.gbox((0, 2.62, ZW - 0.047), (1.6, 0.1, 0.004), 'inside')
    p.gbox((0, 2.28, ZW - 0.1), (0.36, 0.1, 0.18), 'dark'); p.gbox((0, 2.225, ZW - 0.1), (0.3, 0.012, 0.14), 'lamp')
    p.gbox((-DW - 0.5, 1.4, ZW - 0.06), (0.26, 0.36, 0.1), 'plate'); p.gbox((-DW - 0.5, 1.46, ZW - 0.113), (0.16, 0.1, 0.006), 'dark'); p.gbar((-DW - 0.5, 1.22, ZW - 0.06), (-DW - 0.5, 0.1, ZW - 0.06), 0.012, 'dark', 6)
    p.gbox((-DW - 1.0, 0.75, ZW - 0.12), (0.2, 0.5, 0.2), 'red')
    # roof, its edge, the air conditioner and ducting, a beacon
    p.gquad([(-RW, RH, ZW), (RW, RH, ZW), (RW, RH, ZE), (-RW, RH, ZE)], 'siding2', (0, 50, 0)); p.gquad([(-RW, -0.12, ZW), (RW, -0.12, ZW), (RW, -0.12, ZE), (-RW, -0.12, ZE)], 'plate', (0, -50, 0))
    for sx in (-1, 1): p.gbox((sx * RW, RH / 2, ZW), (0.1, RH + 0.24, 0.1), 'oxide'); p.gbox((sx * RW, RH + 0.04, (ZW + ZE) / 2), (0.1, 0.1, ZE - ZW), 'oxide')
    p.gbox((0, RH + 0.04, ZW), (2 * RW, 0.1, 0.1), 'oxide')
    p.gbox((-0.7, RH + 0.4, ZW + 1.0), (1.2, 0.7, 1.1), 'plate', batter=0.03); p.gbox((-0.7, RH + 0.42, ZW + 0.44), (0.9, 0.4, 0.02), 'dark')
    p.gtube([(0.3, RH + 0.3, ZW + 1.0), (0.9, RH + 0.3, ZW + 1.0), (0.9, RH + 0.3, ZW + 2.4)], 0.16, 'pipe', 10); p.gbar((1.4, RH, ZW + 0.3), (1.4, RH + 0.5, ZW + 0.3), 0.03, 'plate', 6); p.cyl(WR.G(1.4, RH + 0.5, ZW + 0.3), 0.07, 0.12, 'red', segs=10)
    return p


if __name__ == '__main__':
    pieces = [arm()]
    for q in pieces: print(q.name, sum(len(f.verts) - 2 for f in q.bm.faces), 'tris')
    K.bake_export(pieces, OUT, {'arm': 2048}, samples=24, ao_strength=0.75, ao_distance=1.2)
