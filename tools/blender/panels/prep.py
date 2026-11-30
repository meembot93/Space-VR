# Writes the parts lists (mercury.json, gemini.json, apollo.json) that tools/blender/panels.py builds the 3D panels
# from: where each bezel, knob, raised block and switch lever stands on the panel's picture, measured by eye on
# the picture; each lever's lean is read off the picture (towards its drawn bright tip), and Apollo's ~180 levers
# are found as brightness peaks along its switch rows. (vostok.json is written by hand.)
#   pip install opencv-python-headless;  python3 tools/blender/panels/prep.py mercury gemini apollo
#   then: python3 -I tools/blender/panels.py
import cv2, json, numpy as np, os, re, subprocess, sys, tempfile
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..') + '/'
def load(n): return cv2.imread(ROOT + 'textures/panels/' + n + '2.webp', cv2.IMREAD_COLOR)
def save(n, im):
    if not os.environ.get('TEX'): return   # (TEX=1 rewrites the picture too: only needed when a chrome patch moves)
    t = os.path.join(tempfile.gettempdir(), n + '_out.png'); cv2.imwrite(t, im); subprocess.run(['convert', t, '-quality', '90', ROOT + 'textures/panels/' + n + '2.webp'], check=True)
def chrome(im, x, y):
    x, y = int(x), int(y); im[y-6:y+7, x-6:x+7, :3] = (208, 204, 200)
def inpaint(im, circles, r=4):
    m = np.zeros(im.shape[:2], np.uint8)
    for x, y, rad in circles: cv2.circle(m, (int(x), int(y)), int(rad), 255, -1)
    im[:, :, :3] = cv2.inpaint(np.ascontiguousarray(im[:, :, :3]), m, r, cv2.INPAINT_TELEA)
def dump(n, cfg): json.dump(cfg, open(ROOT+'tools/blender/panels/'+n+'.json', 'w'), separators=(',', ':')); print(n, len(cfg['parts']), 'parts')
def tog(parts, pts, r, mm, z=0, k=1.0, im=None, R=24, **o):
    """Real levers over the picture's drawn ones: each leans the way its drawing does (towards the bright tip)."""
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY).astype(float)
    for x, y in pts:
        X, Y, Rp = int(x * k), int(y * k), int(R * k)
        pa = g[Y - Rp:Y + Rp + 1, X - Rp:X + Rp + 1]; yy, xx = np.mgrid[-Rp:Rp + 1, -Rp:Rp + 1]; d = np.hypot(xx, yy)
        if pa.shape != d.shape: deg = -90
        else:
            w = np.clip(pa - np.percentile(pa, 80), 0, None) ** 2 * ((d > Rp * 0.2) & (d <= Rp))
            deg = -90 if w.sum() < 1 else float(np.degrees(np.arctan2((w * yy).sum(), (w * xx).sum())))
        parts.append(['toggle', x, y, r, mm, round(deg), {'z': z, **o}])

# ---------------- Mercury (1572 x 1062, 0.70 m wide) ----------------
def mercury():
    im = load('mercury'); H, W = im.shape[:2]
    out = [[u * W, (1 - v) * H] for u, v in json.loads(re.search(r'MERCURY_OUTLINE = (\[\[.*?\]\]);', open(ROOT+'js/era3/cabin.js').read()).group(1))]
    P = []
    P.append(['rrect', 565, 20, 895, 215, 40, 8])
    for x, y, r in [(632, 100, 55), (830, 95, 55), (728, 165, 40)]: P.append(['bezel', x, y, r, r * 0.86, 5, {'z': 8}])
    for x, y, r in [(372, 165, 47), (1063, 168, 52), (1175, 180, 46), (380, 295, 44), (378, 408, 52), (378, 563, 70), (1057, 297, 46), (1158, 305, 46), (1258, 310, 44), (1053, 420, 46), (1157, 428, 44), (1050, 545, 44), (1152, 552, 42), (1145, 700, 42), (428, 718, 47)]:
        P.append(['bezel', x, y, r, r * 0.86, 7])
    P.append(['rrect', 495, 240, 715, 462, 14, 6]); P.append(['bezel', 585, 360, 58, 50, 5, {'z': 6}])
    for x, y, r in [(508, 253, 14), (690, 268, 14), (683, 340, 18), (512, 412, 14), (700, 415, 14)]: P.append(['knob', x, y, r, 8, {'z': 6}])
    P.append(['rrect', 745, 305, 975, 462, 10, 5])
    P.append(['bezel', 722, 722, 198, 180, 20, {'glass': False}])   # the periscope's hood
    for x, y, r in [(560, 808, 20), (928, 845, 18)]: P.append(['knob', x, y, r, 10])
    for y0, y1 in [(300, 345), (355, 400), (410, 452), (468, 510), (525, 565), (580, 620), (637, 678), (693, 733), (745, 788), (800, 842), (852, 895), (905, 942)]: P.append(['rrect', 150, y0, 268, y1, 4, 4])
    for y0, y1 in [(375, 412), (420, 455), (465, 498), (515, 548), (558, 595), (600, 635), (645, 680), (685, 720)]: P.append(['rrect', 1310, y0, 1395, y1, 4, 4])
    for x, y, r in [(105, 422, 28), (105, 722, 28), (965, 195, 22)]: P.append(['knob', x, y, r, 14, {'taper': 0.8}])
    for x, y, r in [(105, 485, 20), (108, 543, 24), (108, 600, 24), (112, 772, 24), (1340, 775, 28), (1395, 775, 28)]: P.append(['knob', x, y, r, 9])
    P.append(['knob', 1057, 633, 38, 13, {'taper': 0.82}])
    P.append(['rrect', 1020, 692, 1095, 720, 4, 8])
    for x in (1040, 1082, 1125): P.append(['rrect', x - 16, 808, x + 16, 858, 4, 6])
    T1 = [(205, 215), (100, 318), (100, 372), (108, 657), (125, 828), (125, 880), (125, 925), (1415, 400), (1415, 440), (1415, 483), (1410, 535), (1410, 578), (1410, 618), (1410, 660), (1410, 700),
          (1262, 405), (1255, 465), (1250, 545), (1250, 622), (1245, 662), (1150, 625), (1245, 775), (1045, 768), (1150, 770), (1350, 355), (1113, 358), (960, 120), (1178, 845), (1245, 862), (1318, 875), (1380, 880), (1355, 825), (340, 878), (432, 872)]
    tog(P, T1, 11, 11, im=im, tilt=38)
    chrome(im, 12, 12)
    save('mercury', im); dump('mercury', {'w': 0.70, 'h': 0.473, 'W': W, 'H': H, 'curve': 0, 'chrome': [12, 12], 'outline': out, 'parts': P})

# ---------------- Gemini (2048 x 748, listed on a 2000-wide view; 1.15 m wide, bent) ----------------
def gemini():
    im = load('gemini'); H, W = im.shape[:2]; k = W / 2000; P = []
    for a in [(5, 5, 580, 225), (603, 5, 962, 228), (980, 3, 1283, 228), (1298, 3, 1622, 225), (1640, 5, 1995, 238), (10, 250, 585, 475), (612, 252, 968, 480), (988, 250, 1290, 478), (1308, 250, 1630, 478), (1650, 262, 1992, 488),
              (15, 503, 598, 640), (618, 505, 975, 640), (992, 503, 1298, 725), (1315, 500, 1640, 725), (1655, 512, 1992, 725)]: P.append(['rrect', *a, 12, 3])
    for x, y in [(148, 125), (432, 128)]: P.append(['bezel', x, y, 122, 106, 8, {'z': 3, 'ry': 0.72}])
    for x, y, r in [(1052, 125, 62), (1200, 122, 62), (1062, 375, 66), (1212, 372, 66), (1070, 632, 68), (1220, 630, 68), (1398, 632, 72), (1558, 628, 72)]: P.append(['bezel', x, y, r, r * 0.87, 8, {'z': 3}])
    for x in (1680, 1745, 1810, 1878, 1945): P.append(['rrect', x - 14, 42, x + 14, 212, 4, 4, {'z': 3}])
    rows = {105: [632, 692, 748, 806, 868, 930], 178: [636, 694, 750, 808, 868, 932], 100: [1328, 1380, 1432, 1486, 1540, 1594], 172: [1328, 1380, 1436, 1490, 1542, 1596], 350: [58, 153, 250, 347], 422: [60, 158, 254, 350],
            356: [700, 757, 818, 876, 938], 430: [703, 762, 820, 878, 940], 355: [1338, 1390, 1442, 1496, 1548], 425: [1340, 1392, 1445, 1498, 1550], 370: [1792, 1848, 1905, 1962], 440: [1794, 1850, 1908, 1966],
            608: [66, 163, 260, 357, 455, 553, 650, 708, 766, 826, 886, 945], 612: [1686, 1742, 1796, 1852, 1910, 1966], 680: [1688, 1744, 1798, 1854, 1912, 1968]}
    T1 = [(x, y) for y, xs in rows.items() for x in xs]
    tog(P, T1, 10, 12, z=3, k=k, im=im, tilt=38)
    chrome(im, 1140 * k, 130 * k)
    save('gemini', im); dump('gemini', {'w': 1.15, 'h': 0.42, 'W': W, 'H': H, 'curve': 1.0, 'scale': k, 'chrome': [1140, 130], 'parts': P})

# ---------------- Apollo (2048 x 973, listed on a 2000-wide view; 2.0 m wide, bent) ----------------
def apollo():
    im = load('apollo'); H, W = im.shape[:2]; k = W / 2000; P = []
    P.append(['rrect', 750, 105, 1188, 250, 6, 5]); P.append(['rrect', 432, 225, 520, 345, 8, 8])
    for a in [(1150, 290, 1325, 385), (1358, 268, 1562, 360), (785, 348, 865, 420), (1200, 470, 1320, 548), (372, 645, 480, 722)]: P.append(['rrect', *a, 5, 6])
    for x, y, r in [(532, 158, 38), (392, 500, 98), (697, 340, 72), (328, 660, 32), (1740, 462, 36), (1745, 540, 38), (1908, 748, 42), (265, 412, 30), (385, 348, 28), (1222, 692, 19), (1260, 690, 19), (1300, 690, 19)]: P.append(['bezel', x, y, r, r * 0.85, 8])
    for x, y, r in [(822, 192, 25), (1060, 500, 29), (1115, 500, 29), (1172, 498, 29), (1115, 575, 27), (1170, 572, 27), (995, 505, 23)]: P.append(['bezel', x, y, r, r * 0.84, 5, {'glass': False}])
    for x, y, r in [(378, 215, 32), (1392, 215, 28), (995, 422, 22), (1660, 458, 32), (1765, 632, 34), (1890, 612, 36), (1222, 758, 24), (1288, 755, 24), (1920, 858, 38), (1388, 542, 16)]: P.append(['knob', x, y, r, 16, {'taper': 0.72}])
    strips = [(108, 455, 182, 500), (212, 478, 288, 520), (40, 518, 290, 590), (5, 598, 175, 655), (198, 632, 275, 672), (5, 668, 125, 712), (200, 800, 405, 840), (418, 805, 575, 845), (160, 385, 205, 420),
              (795, 280, 950, 318), (1080, 298, 1142, 328), (875, 378, 960, 408), (1030, 362, 1140, 392), (1030, 412, 1320, 450), (795, 470, 960, 500), (795, 548, 960, 580), (975, 570, 1088, 600), (795, 630, 960, 660), (970, 630, 1240, 660),
              (628, 685, 770, 720), (610, 742, 720, 775), (612, 812, 690, 840), (1158, 685, 1205, 715), (1252, 815, 1322, 842),
              (1488, 430, 1570, 465), (1488, 495, 1570, 530), (1490, 555, 1690, 598), (1395, 570, 1462, 605), (1450, 665, 1690, 705), (1355, 680, 1432, 712), (1355, 745, 1690, 782), (1720, 715, 1860, 750), (1720, 788, 1860, 822),
              (1495, 800, 1690, 838), (1358, 810, 1420, 840), (1495, 868, 1695, 902), (1358, 870, 1422, 900), (1718, 862, 1858, 895)]
    g = cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY); dbg = im[:, :, :3].copy(); n = 0
    for a in strips:
        P.append(['rrect', *a, 4, 4])
        x0, y0, x1, y1 = [int(v * k) for v in a]; roi = g[y0:y1, x0:x1]
        cv2.rectangle(dbg, (x0, y0), (x1, y1), (0, 255, 0), 1)
        bl = cv2.GaussianBlur(roi, (7, 7), 0).astype(float); prof = bl.max(0); base = np.median(prof)
        md = 20; xs = []
        for x in np.argsort(-prof):
            if prof[x] < base + 12 or prof[x] < 120: break
            if all(abs(x - q) >= md for q in xs) and 4 <= x < len(prof) - 4: xs.append(int(x))
        for x in xs:
            y = int(np.argmax(bl[:, x])); X, Y = (x0 + x) / k, (y0 + y) / k
            P.append(['toggle', round(X, 1), round(Y, 1), 7, 9, -90 if (int(X) + int(Y)) % 3 else 90, {'z': 4, 'nut': False, 'tilt': 18, 'thick': 0.62}]); n += 1
            cv2.circle(dbg, (int(X * k), int(Y * k)), 8, (0, 0, 255), 2)
    print('apollo levers', n); cv2.imwrite(os.path.join(tempfile.gettempdir(), 'apollo_dbg.jpg'), dbg)   # (look at this to check the levers found)
    chrome(im, 665 * k, 510 * k)
    save('apollo', im); dump('apollo', {'w': 2.0, 'h': 0.95, 'W': W, 'H': H, 'curve': 1.3, 'scale': k, 'chrome': [665, 510], 'parts': P})

for f in sys.argv[1:]: globals()[f]()
