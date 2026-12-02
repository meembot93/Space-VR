// Rooms and set pieces for Era 3's indoor and outdoor places: a room with painted walls, floor and
// ceiling and real window openings (you see the world outside through them), furniture (desks,
// chairs, an armchair, a rug, lamps, shelves, framed pictures, curtains), brick walls and fences,
// floodlights, a concrete apron. Everything that can be is merged into one mesh per material.
import * as THREE from 'three';
import { Kit, FLAT, SMOOTH, segs } from '../kit.js';
import { canvasTex } from '../util.js';
import { rng, noise2 } from '../shapes.js';
import { surface } from '../surfaces.js';
import { loadGLB } from '../models.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- Furniture built in Blender (tools/blender/furniture.py) ----------
// Rounded edges, wood grain, upholstery, baked soft shadows. desk/chair/table/shelf/armchair/sofa use
// these (stretched to the size asked for) and fall back to boxes without them (?noset = boxes).
// They ride along in the Kit you pass: kit.mesh() gets them as a child mesh (one per texture).
const FURN = new Map();
if (!new URLSearchParams(location.search).has('noset')) {
  // (crewroom.glb, tools/blender/crewroom.py: the Apollo crew's bed, blankets, nightstand, wardrobe and the suit room's recliner)
  for (const gl of await Promise.all(['sets/furniture.glb', 'sets/crewroom.glb'].map((f) => loadGLB(f).catch(() => null)))) {
    if (gl) { gl.scene.updateMatrixWorld(true); gl.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); FURN.set(o.name, { g, map: o.material.map, mesh: o }); } }); }
  }
}
const _fm = new THREE.Matrix4(), _fq = new THREE.Quaternion(), _fy = new THREE.Vector3(0, 1, 0);
export function furn(k, name, x, y, z, yaw, sx = 1, sy = 1, sz = 1, tint = null) {
  const p = FURN.get(name); if (!p) return false;
  const g = p.g.clone(); g.applyMatrix4(_fm.compose(new THREE.Vector3(x, y, z), _fq.setFromAxisAngle(_fy, yaw), new THREE.Vector3(sx, sy, sz)));
  const c = new THREE.Color(tint ?? 0xffffff), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  k.addTextured(p.map, g);
  return true;
}
// a tint that turns the piece's own upholstery colour into col
const tintFor = (col, own) => { const a = new THREE.Color(col), b = new THREE.Color(own); return new THREE.Color(Math.min(2, a.r / b.r), Math.min(2, a.g / b.g), Math.min(2, a.b / b.b)).getHex(); };

// ---------- Painted surfaces ----------
// Each returns a repeating CanvasTexture; rep: [u, v] metres per repeat
const texCache = new Map();
function cached(key, make) { if (!texCache.has(key)) texCache.set(key, make()); return texCache.get(key); }
export function surf(kind, col = null) {
  return cached(kind + (col || ''), () => {
    let t;
    if (kind === 'boards') t = canvasTex(512, 512, (g, w, h) => {   // wooden floorboards, 8 across
      const r = rng(5); for (let i = 0; i < 8; i++) { const b = 90 + r() * 40 | 0; g.fillStyle = col || `rgb(${b + 40},${b + 10},${b - 30})`; if (col) g.globalAlpha = 1; g.fillRect(i * 64, 0, 64, h); g.fillStyle = `rgba(${b},${b - 30},${b - 60},0.25)`; g.fillRect(i * 64, 0, 64, h);
        for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.08})`; g.beginPath(); const x = i * 64 + r() * 64; g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.6, x + 2, h); g.stroke(); }
        g.fillStyle = 'rgba(30,15,5,0.7)'; g.fillRect(i * 64, 0, 2, h); const j = r() * h; g.fillRect(i * 64, j, 64, 2); }
    });
    else if (kind === 'parquet') t = canvasTex(512, 512, (g, w, h) => { const r = rng(9); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const b = 110 + r() * 40 | 0; g.fillStyle = `rgb(${b + 30},${b},${b - 40})`; g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = 'rgba(50,25,10,0.5)'; for (let k = 0; k < 4; k++) { if ((x + y) % 2) g.strokeRect(x * 64 + k * 16, y * 64, 16, 64); else g.strokeRect(x * 64, y * 64 + k * 16, 64, 16); } } });
    else if (kind === 'lino') t = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? (col || '#8a8274') : '#c8c0b0'; g.fillRect(x * 128, y * 128, 128, 128); } const r = rng(3); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); } });
    else if (kind === 'concrete') t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = col || '#a8a49c'; g.fillRect(0, 0, w, h); const r = rng(7); for (let i = 0; i < 9000; i++) { const v = r() * 0.08; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${v})` : `rgba(255,255,255,${v})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(30,30,30,${0.03 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); g.fill(); } });
    else if (kind === 'brick') t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8a8478'; g.fillRect(0, 0, w, h); const r = rng(13); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const b = 120 + r() * 50 | 0, ox = (y % 2) * 32; g.fillStyle = col ? col : `rgb(${b + 30},${b - 40},${b - 60})`; g.fillRect(x * 64 + ox + 2, y * 32 + 2, 60, 28); g.fillStyle = `rgba(0,0,0,${r() * 0.15})`; g.fillRect(x * 64 + ox + 2, y * 32 + 2, 60, 28); } });
    else if (kind === 'plaster') t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = col || '#d8d0bc'; g.fillRect(0, 0, w, h); const r = rng(17); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},0.03)`; g.fillRect(r() * w, r() * h, 3, 3); } for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,100,70,0.04)'; g.beginPath(); g.ellipse(r() * w, r() * h, 80, 60, 0, 0, 7); g.fill(); } });
    else if (kind === 'wallpaper') t = canvasTex(256, 512, (g, w, h) => { g.fillStyle = col || '#c8b88a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,80,40,0.22)'; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const ox = (y / 64) % 2 * 32; g.beginPath(); g.ellipse(x + ox + 16, y + 20, 8, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + ox + 16, y + 44, 4, 0, 7); g.fill(); } g.fillStyle = 'rgba(90,60,30,0.15)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); });
    else if (kind === 'panelwood') t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = col || '#6a4428'; g.fillRect(0, 0, w, h); const r = rng(21); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(30,15,5,${0.05 + r() * 0.1})`; g.beginPath(); const y = r() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 8, w * 0.6, y - 8, w, y + 3); g.stroke(); } g.strokeStyle = 'rgba(20,10,0,0.6)'; g.lineWidth = 4; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = 'rgba(255,220,180,0.15)'; g.lineWidth = 2; g.strokeRect(26, 26, w - 52, h - 52); });
    else if (kind === 'tiles') t = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = col || '#e8e8e0'; g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = 'rgba(80,80,80,0.5)'; g.strokeRect(x * 64 + 0.5, y * 64 + 0.5, 63, 63); } });
    else if (kind === 'acoustic') t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = col || '#e0dcd0'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,0.3)'; g.strokeRect(0, 0, w, h); });
    else if (kind === 'deck') t = canvasTex(512, 512, (g, w, h) => { const r = rng(23); for (let i = 0; i < 16; i++) { const b = 150 + r() * 30 | 0; g.fillStyle = col || `rgb(${b},${b - 20},${b - 50})`; g.fillRect(0, i * 32, w, 32); g.fillStyle = '#1a1612'; g.fillRect(0, i * 32, w, 3); } });
    else if (kind === 'grass') t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = col || '#6a7a3a'; g.fillRect(0, 0, w, h); const r = rng(29); for (let i = 0; i < 12000; i++) { const v = r(); g.strokeStyle = v < 0.5 ? 'rgba(40,60,20,0.25)' : 'rgba(170,170,90,0.22)'; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 6); g.stroke(); } });
    else t = canvasTex(64, 64, (g) => { g.fillStyle = col || '#888'; g.fillRect(0, 0, 64, 64); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
  });
}
// a material with a painted surface repeating every `rep` metres (world-sized UVs from boxUV)
// Real photo detail (js/surfaces.js) for the plain kinds; patterned ones (wallpaper, tiles, acoustic,
// panelling) keep their painted pattern and get the photo's bumps only.
const REAL = { boards: 'boards', parquet: 'parquet', concrete: 'concrete', brick: 'brick', plaster: 'plaster', deck: 'boards', grass: 'grass' };
const BUMPS = { wallpaper: 'plaster', tiles: 'marble', lino: 'marble', panelwood: 'boards', acoustic: 'plaster' };
export function surfMat(kind, col, { rough = 0.9, metal = 0, tint = 0xffffff, emissive = 0 } = {}) {
  if (REAL[kind] && !emissive) { const m = surface(REAL[kind], col, { rough, metal, tint, rep: kind === 'lino' ? 0.5 : 1 }); if (m) return m; }
  const m = new THREE.MeshStandardMaterial({ map: surf(kind, col), roughness: rough, metalness: metal, color: tint });
  if (BUMPS[kind]) surface(BUMPS[kind], null, { keepMap: true, base: m, bump: 0.6 });
  if (emissive) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = emissive; }
  return m;
}
// A flat rectangle (w × h metres) with UVs in metres / rep
export function quad(w, h, mat, rep = 1) {
  const g = new THREE.PlaneGeometry(w, h);
  // a picture (a texture that doesn't repeat: signs, maps, painted views) is stretched over it once
  if (mat.map && mat.map.wrapS !== THREE.ClampToEdgeWrapping) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / rep, uv.getY(i) * h / rep); }
  return new THREE.Mesh(g, mat);
}

// ---------- A room ----------
// w (x) × d (z) × h, floor at y 0, centred on 0. opts: { floor: material, wall: material (or per
// side {n,s,e,w}), ceil: material, windows: [{ side: 'n'|'s'|'e'|'w', at (m along, from the middle),
// y (bottom), w, h }], doors: [{ side, at, w, h }], skirting colour, rep }
// Walls are built with real holes for the windows and doors. Returns { group, windows: [{ pos, normal }] }
export function room(w, d, h, { floor, wall, ceil, windows = [], doors = [], skirt = 0x3a2a1e, rep = 1.5, frame = 0xe8e4d8, outside = null, thick = 0.14, open = [] } = {}) {
  const group = new THREE.Group();
  const F = quad(w, d, floor || surfMat('boards'), rep); F.rotation.x = -Math.PI / 2; group.add(F);
  if (ceil !== false) { const C = quad(w, d, ceil || surfMat('plaster', '#e8e4d8'), 2); C.rotation.x = Math.PI / 2; C.position.y = h; group.add(C); }
  const sides = { n: { len: w, pos: [0, 0, -d / 2], rot: 0 }, s: { len: w, pos: [0, 0, d / 2], rot: Math.PI }, e: { len: d, pos: [w / 2, 0, 0], rot: -Math.PI / 2 }, w: { len: d, pos: [-w / 2, 0, 0], rot: Math.PI / 2 } };
  const wins = [];
  const k = new Kit();
  for (const [name, S] of Object.entries(sides)) {
    if (open.includes(name)) continue;   // a side left open (a glass partition, a stage)
    const holes = [...windows.filter((x) => x.side === name).map((x) => ({ ...x, win: true })), ...doors.filter((x) => x.side === name).map((x) => ({ ...x, y: 0 }))];
    const shape = new THREE.Shape(); shape.moveTo(-S.len / 2, 0); shape.lineTo(S.len / 2, 0); shape.lineTo(S.len / 2, h); shape.lineTo(-S.len / 2, h); shape.lineTo(-S.len / 2, 0);
    for (const o of holes) { const p = new THREE.Path(); const x0 = o.at - o.w / 2, y0 = o.y ?? 0.9; p.moveTo(x0, y0); p.lineTo(x0, y0 + o.h); p.lineTo(x0 + o.w, y0 + o.h); p.lineTo(x0 + o.w, y0); p.lineTo(x0, y0); shape.holes.push(p); }
    const g = new THREE.ShapeGeometry(shape); const uv = g.attributes.uv, P = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, P.getX(i) / rep, P.getY(i) / rep);
    const mat = (wall && !wall.isMaterial ? wall[name] : wall) || surfMat('plaster');
    const m = new THREE.Mesh(g, mat); m.position.set(...S.pos); m.rotation.y = S.rot; group.add(m);
    // outside: the same wall seen from outdoors (its back face), set out by the wall's thickness,
    // with reveals round the openings so the wall reads solid from both sides
    if (outside) {
      const om = outside.isMaterial ? outside : outside[name]; const ob = om.userData.back || (om.userData.back = Object.assign(om.clone(), { side: THREE.BackSide }));
      const o = new THREE.Mesh(g, ob); o.rotation.y = S.rot; o.position.set(...S.pos).addScaledVector(new THREE.Vector3(Math.sin(S.rot), 0, Math.cos(S.rot)), -thick); group.add(o);
    }
    // skirting, and window frames with sills and glazing bars
    const dir = new THREE.Vector3(Math.sin(S.rot), 0, Math.cos(S.rot)), right = new THREE.Vector3(Math.cos(S.rot), 0, -Math.sin(S.rot));
    const at = (u, y, inn = 0.02) => new THREE.Vector3(...S.pos).addScaledVector(right, u).addScaledVector(dir, inn).setY(y).toArray();
    k.box(S.len, 0.1, 0.02, skirt, at(0, 0.05), [0, S.rot, 0]);
    for (const o of holes) {
      const y0 = o.y ?? 0.9;
      if (outside) {   // reveals: the opening's sides, top and sill through the wall's thickness
        k.box(o.w, 0.02, thick, frame, at(o.at, y0 + o.h, -thick / 2), [0, S.rot, 0]); if (o.y !== 0) k.box(o.w, 0.02, thick, frame, at(o.at, y0, -thick / 2), [0, S.rot, 0]);
        for (const sx of [-1, 1]) k.box(0.02, o.h, thick, frame, at(o.at + sx * o.w / 2, y0 + o.h / 2, -thick / 2), [0, S.rot, 0]);
      }
      k.box(o.w + 0.12, 0.06, 0.08, frame, at(o.at, y0 + o.h + 0.03, 0.03), [0, S.rot, 0]);
      for (const sx of [-1, 1]) k.box(0.06, o.h, 0.08, frame, at(o.at + sx * (o.w / 2 + 0.03), y0 + o.h / 2, 0.03), [0, S.rot, 0]);
      if (o.win) {
        k.box(o.w + 0.2, 0.04, 0.2, frame, at(o.at, y0 - 0.02, 0.08), [0, S.rot, 0]);
        k.box(0.04, o.h, 0.04, frame, at(o.at, y0 + o.h / 2, -0.06), [0, S.rot, 0]);
        k.box(o.w, 0.04, 0.04, frame, at(o.at, y0 + o.h * 0.66, -0.06), [0, S.rot, 0]);
        wins.push({ pos: new THREE.Vector3(...at(o.at, y0 + o.h / 2, 0)), normal: dir.clone().negate(), w: o.w, h: o.h });
      }
    }
  }
  if (outside) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(thick + 0.04, h, thick + 0.04, frame, [sx * (w / 2 + thick / 2), h / 2, sz * (d / 2 + thick / 2)]);   // corner posts
  group.add(k.mesh(FLAT));
  // faint glass in each window
  for (const wn of wins) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(wn.w, wn.h), new THREE.MeshBasicMaterial({ color: 0xa8c0d0, transparent: true, opacity: 0.08, depthWrite: false })); gm.position.copy(wn.pos).addScaledVector(wn.normal, 0.06); gm.lookAt(gm.position.clone().add(wn.normal)); group.add(gm); }
  return { group, windows: wins };
}

// ---------- Furniture (all built into a Kit you pass in, so one mesh per room) ----------
export const WOOD = 0x6a4428, DARKWOOD = 0x3a2416, STEEL = 0x8a8e92;
export function desk(k, x, z, yaw = 0, { w = 1.5, d = 0.75, h = 0.76, col = WOOD, drawers = true } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz);
  if (drawers && furn(k, 'desk', x, 0, z, yaw, w / 1.5, h / 0.76, d / 0.75, tintFor(col, WOOD))) return;
  k.box(w, 0.04, d, col, R(0, h - 0.02, 0), [0, yaw, 0]);
  if (drawers) { k.box(0.42, h - 0.05, d - 0.05, col, R(-w / 2 + 0.23, (h - 0.05) / 2, 0), [0, yaw, 0]); for (let i = 0; i < 3; i++) { k.box(0.38, 0.18, 0.01, shadeHex(col, 0.85), R(-w / 2 + 0.23, 0.15 + i * 0.22, d / 2 - 0.02), [0, yaw, 0]); k.box(0.08, 0.015, 0.02, 0xc8b070, R(-w / 2 + 0.23, 0.18 + i * 0.22, d / 2), [0, yaw, 0]); } }
  for (const [sx, sz] of [[1, 1], [1, -1]].concat(drawers ? [] : [[-1, 1], [-1, -1]])) k.box(0.05, h - 0.04, 0.05, col, R(sx * (w / 2 - 0.05), (h - 0.04) / 2, sz * (d / 2 - 0.05)), [0, yaw, 0]);
  k.box(w - 0.1, 0.25, 0.02, col, R(0, h - 0.17, -d / 2 + 0.04), [0, yaw, 0]);   // modesty panel
}
export function chair(k, x, z, yaw = 0, { col = WOOD, seat = 0x6a2a1e, h = 0.46 } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz);
  if (furn(k, 'chair', x, 0, z, yaw, 1, h / 0.46, 1, tintFor(col, WOOD))) return;
  k.box(0.44, 0.05, 0.42, seat, R(0, h, 0), [0, yaw, 0]);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(0.035, h, 0.035, col, R(sx * 0.19, h / 2, sz * 0.18), [0, yaw, 0]);
  for (const sx of [-1, 1]) k.box(0.035, 0.5, 0.035, col, R(sx * 0.19, h + 0.25, -0.18), [0, yaw, 0]);
  k.box(0.42, 0.18, 0.025, col, R(0, h + 0.38, -0.19), [0, yaw, 0]);
}
export function armchair(k, x, z, yaw = 0, { col = 0x6a3a2a, leg = DARKWOOD } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz);
  if (furn(k, 'armchair', x, 0, z, yaw, 1, 1, 1, tintFor(col, 0x7a3a2a))) return;
  k.box(0.72, 0.22, 0.7, col, R(0, 0.3, 0), [0, yaw, 0]);
  k.box(0.6, 0.12, 0.58, shadeHex(col, 1.1), R(0, 0.46, 0.04), [0, yaw, 0]);
  k.box(0.72, 0.6, 0.16, col, R(0, 0.65, -0.29), [0, yaw, 0]);
  for (const sx of [-1, 1]) k.box(0.12, 0.3, 0.68, col, R(sx * 0.32, 0.55, 0), [0, yaw, 0]);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(0.05, 0.2, 0.05, leg, R(sx * 0.3, 0.1, sz * 0.28), [0, yaw, 0]);
}
export function sofa(k, x, z, yaw = 0, { col = 0x4a5a3a, w = 1.8 } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz);
  if (furn(k, 'sofa', x, 0, z, yaw, w / 1.8, 1, 1, tintFor(col, 0x4a5a3a))) return;
  k.box(w, 0.24, 0.8, col, R(0, 0.3, 0), [0, yaw, 0]);
  for (let i = 0; i < 3; i++) k.box(w / 3 - 0.04, 0.12, 0.66, shadeHex(col, 1.1), R((i - 1) * w / 3, 0.47, 0.05), [0, yaw, 0]);
  k.box(w, 0.55, 0.18, col, R(0, 0.62, -0.32), [0, yaw, 0]);
  for (const sx of [-1, 1]) k.box(0.16, 0.3, 0.78, col, R(sx * (w / 2 - 0.08), 0.55, 0), [0, yaw, 0]);
}
export function table(k, x, z, yaw = 0, { w = 1.2, d = 0.8, h = 0.75, col = WOOD, cloth = null } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz);
  if (furn(k, 'table', x, 0, z, yaw, w / 1.2, h / 0.75, d / 0.8, tintFor(col, WOOD))) { if (cloth) k.box(w + 0.1, 0.01, d + 0.1, cloth, R(0, h + 0.005, 0), [0, yaw, 0]); return; }
  k.box(w, 0.04, d, col, R(0, h - 0.02, 0), [0, yaw, 0]);
  if (cloth) k.box(w + 0.1, 0.01, d + 0.1, cloth, R(0, h + 0.005, 0), [0, yaw, 0]);
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(0.05, h - 0.04, 0.05, col, R(sx * (w / 2 - 0.06), (h - 0.04) / 2, sz * (d / 2 - 0.06)), [0, yaw, 0]);
}
export function shelf(k, x, z, yaw = 0, { w = 1.0, h = 1.8, d = 0.32, col = WOOD, seed = 3, books = true } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz), r = rng(seed);
  const n = Math.round(h / 0.36), model = n === 5 && furn(k, 'shelf', x, 0, z, yaw, w / 1.0, h / 1.8, d / 0.32, tintFor(col, WOOD));
  if (!model) { for (const sx of [-1, 1]) k.box(0.03, h, d, col, R(sx * w / 2, h / 2, 0), [0, yaw, 0]); k.box(w, h, 0.02, shadeHex(col, 0.8), R(0, h / 2, -d / 2), [0, yaw, 0]); }
  for (let i = 0; i <= n; i++) {
    const y = i * h / n; if (!model) k.box(w, 0.025, d, col, R(0, y, 0), [0, yaw, 0]);
    if (books && i < n) { let bx = -w / 2 + 0.03; while (bx < w / 2 - 0.06) { const bw = 0.025 + r() * 0.035, bh = 0.2 + r() * 0.1; if (r() < 0.9) k.box(bw, bh, d * 0.8, [0x6a1a1a, 0x1a3a5a, 0x2a4a2a, 0x8a6a3a, 0x3a2a4a, 0xc8b890, 0x5a3a1a][(r() * 7) | 0], R(bx + bw / 2, y + 0.015 + bh / 2, 0.01), [0, yaw, 0]); bx += bw + 0.004; } }
  }
}
export function rug(k, x, z, yaw = 0, { w = 2.4, d = 1.7, col = 0x8a2a20, border = 0xc8a050 } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz);
  k.box(w, 0.012, d, border, R(0, 0.006, 0), [0, yaw, 0]);
  k.box(w - 0.2, 0.014, d - 0.2, col, R(0, 0.007, 0), [0, yaw, 0]);
  k.box(w * 0.4, 0.016, d * 0.4, border, R(0, 0.008, 0), [0, yaw + Math.PI / 4 * 0, 0]);
}
export function lampStand(k, x, z, { h = 1.5, shade = 0xe8c888 } = {}) {
  k.cyl(0.16, 0.18, 0.03, 12, 0x2a2a2a, [x, 0.015, z]); k.cyl(0.012, 0.012, h, 6, 0x8a7a5a, [x, h / 2, z]);
  k.cyl(0.14, 0.24, 0.28, 14, shade, [x, h, z]);
  return new THREE.Vector3(x, h - 0.05, z);
}
export function deskLamp(k, x, y, z, yaw = 0) {
  k.cyl(0.08, 0.09, 0.02, 10, 0x2a3a2a, [x, y + 0.01, z]);
  k.cyl(0.008, 0.008, 0.36, 5, 0x8a8a7a, [x, y + 0.18, z]);
  k.add(new THREE.ConeGeometry(0.1, 0.12, segs(12), 1, true), 0x2a4a2a, [x + Math.sin(yaw) * 0.1, y + 0.36, z + Math.cos(yaw) * 0.1], [0.5, yaw, 0]);
  return new THREE.Vector3(x + Math.sin(yaw) * 0.12, y + 0.3, z + Math.cos(yaw) * 0.12);
}
export function curtains(k, wn, { col = 0x8a3a2a } = {}) {
  const right = new THREE.Vector3(-wn.normal.z, 0, wn.normal.x), yaw = Math.atan2(wn.normal.x, wn.normal.z);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const p = wn.pos.clone().addScaledVector(right, s * (wn.w / 2 + 0.05 + i * 0.07)).addScaledVector(wn.normal, 0.08 + (i % 2) * 0.03);
    k.box(0.08, wn.h + 0.5, 0.03, shadeHex(col, 0.9 + (i % 2) * 0.15), [p.x, wn.pos.y + 0.1, p.z], [0, yaw, 0]);
  }
}
// a framed picture on a wall: draw(g, w, h) paints it. Returns the mesh (front faces +z)
export function picture(w, h, draw, { frame = 0x3a2416, px = 256, basic = false } = {}) {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.03), new THREE.MeshLambertMaterial({ color: frame })); g.add(f);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE[basic ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ map: canvasTex(px, Math.round(px * h / w), draw) })); p.position.z = 0.017; g.add(p);
  return g;
}

// ---------- Outdoors ----------
// A brick (or plank) wall from a to b ([x, z]), h tall, with piers every few metres
export function wall(a, b, h = 2.4, { kind = 'brick', col = null, t = 0.3, pier = 4 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.PI / 2;
  const g = new THREE.BoxGeometry(len, h, t); const uv = g.attributes.uv, P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(N.getX(i)) > 0.5 ? P.getZ(i) : P.getX(i); uv.setXY(i, ax / 2, P.getY(i) / 1); }
  const m = new THREE.Mesh(g, surfMat(kind, col)); m.position.set((a[0] + b[0]) / 2, h / 2, (a[1] + b[1]) / 2); m.rotation.y = -yaw;
  return m;
}
// A floodlight tower (a lattice mast with a bank of lamps on top), facing yaw. Returns { mesh, lamp: world pos of the lamps }
export function floodTower(k, x, z, yaw, h = 22) {
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.cyl(0.06, 0.06, h, 4, 0x5a5e62, [x + Math.cos(a) * 0.5, h / 2, z + Math.sin(a) * 0.5]); }
  for (let y = 2; y < h; y += 2.2) k.box(1.1, 0.05, 1.1, 0x5a5e62, [x, y, z]);
  const fx = x + Math.sin(yaw) * 0.4, fz = z + Math.cos(yaw) * 0.4;
  k.box(2.6, 1.6, 0.4, 0x3a3e42, [fx, h + 0.8, fz], [-0.3, yaw, 0]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) k.cyl(0.24, 0.24, 0.05, 10, 0xfff8e0, [fx + Math.cos(yaw) * (c - 1.5) * 0.6 + Math.sin(yaw) * 0.22, h + 0.3 + r * 0.5, fz - Math.sin(yaw) * (c - 1.5) * 0.6 + Math.cos(yaw) * 0.22], [Math.PI / 2 - 0.3, yaw, 0]);
  return new THREE.Vector3(fx, h + 0.8, fz);
}
// A birch tree (white bark, yellow autumn leaves): built in code, one mesh into kit k
export function birch(k, x, z, { h = 9, seed = 1, leaf = 0xd8b040, bare = 0 } = {}) {
  const r = rng(seed);
  k.cyl(0.11, 0.16, h, 7, 0xe8e4dc, [x, h / 2, z]);
  for (let i = 0; i < 9; i++) k.box(0.2, 0.03, 0.02, 0x2a2a28, [x + (r() - 0.5) * 0.1, 0.5 + r() * h * 0.8, z + 0.13]);
  for (let i = 0; i < 7; i++) { const y = h * (0.45 + i * 0.08), a = r() * 6.28, L = 1.2 + r() * 1.2; k.cyl(0.02, 0.05, L, 4, 0xd8d4cc, [x + Math.cos(a) * L * 0.4, y + L * 0.25, z + Math.sin(a) * L * 0.4], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); }
  if (bare < 1) for (let i = 0; i < 14; i++) { const a = r() * 6.28, rr = 0.6 + r() * 1.6, y = h * (0.55 + r() * 0.45); k.ball(0.6 + r() * 0.7, 1, shadeHex(leaf, 0.8 + r() * 0.4), [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr], 0, [1, 0.8, 1]); }
}

// rotate a local (lx, ly, lz) by yaw about (x, z)
function rot(x, z, yaw, lx, ly, lz) { const c = Math.cos(yaw), s = Math.sin(yaw); return [x + lx * c + lz * s, ly, z - lx * s + lz * c]; }
export function shadeHex(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return c.getHex(); }
export { rot };

// A steel lattice tower w × d × h at (x, z): four legs, girders every `step` metres, X bracing.
// gate: [y0, y1], a doorway in the -x face (no braces or rail across it between those heights)
export function lattice(k, x, z, w, d, h, { col = 0xb84a2a, step = 3, leg = 0.25, br = 0.08, y0 = 0, floors = false, gate = null } = {}) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(leg, h, leg, col, [x + sx * w / 2, y0 + h / 2, z + sz * d / 2]);
  for (let y = y0 + step; y <= y0 + h + 0.01; y += step) {
    k.box(w, br * 1.6, br * 1.6, col, [x, y, z - d / 2]); k.box(w, br * 1.6, br * 1.6, col, [x, y, z + d / 2]);
    if (!gate || y < gate[0] + 0.05 || y > gate[1]) k.box(br * 1.6, br * 1.6, d, col, [x - w / 2, y, z]); k.box(br * 1.6, br * 1.6, d, col, [x + w / 2, y, z]);
    if (floors) k.box(w, 0.06, d, 0x4a4a48, [x, y, z]);
    const L1 = Math.hypot(w, step), a1 = Math.atan2(step, w), L2 = Math.hypot(d, step), a2 = Math.atan2(step, d);
    for (const s of [-1, 1]) {
      k.box(L1, br, br, col, [x, y - step / 2, z - d / 2], [0, 0, s * a1]); k.box(L1, br, br, col, [x, y - step / 2, z + d / 2], [0, 0, s * a1]);
      if (!gate || y - step >= gate[1] || y <= gate[0]) k.box(br, br, L2, col, [x - w / 2, y - step / 2, z], [s * a2, 0, 0]); k.box(br, br, L2, col, [x + w / 2, y - step / 2, z], [s * a2, 0, 0]);
    }
  }
}
// A 1960s bus (front = +z), into kit k
export function bus(k, x, z, yaw = 0, { col = 0x3a6a9a, roof = 0xe8e4d8 } = {}) {
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz), r = [0, yaw, 0];
  k.box(2.4, 1.6, 8.5, col, R(0, 1.3, 0), r); k.box(2.3, 0.9, 8.3, roof, R(0, 2.5, 0), r);
  k.box(2.42, 0.6, 7.6, 0x2a3a4a, R(0, 2.45, -0.2), r);   // the windows band
  for (let i = 0; i < 7; i++) k.box(2.44, 0.62, 0.08, roof, R(0, 2.45, -3.6 + i * 1.1), r);
  k.box(2.2, 0.7, 0.05, 0x2a3a4a, R(0, 2.4, 4.26), r); k.box(2.3, 0.3, 0.2, 0x9a9a9a, R(0, 0.55, 4.3), r);
  for (const sx of [-1, 1]) for (const sz of [-2.8, 2.8]) k.add(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 12), 0x1a1a1a, R(sx * 1.1, 0.48, sz), [0, yaw, Math.PI / 2]);
  for (const sx of [-0.8, 0.8]) k.cyl(0.12, 0.12, 0.05, 8, 0xfff8d0, R(sx, 0.9, 4.27), [Math.PI / 2, yaw, 0]);
}
// A wooden bed (head toward -z local), built in Blender (tools/blender/crewroom.py): frame, mattress, a pillow with
// the dent of a head. thrown: a blanket of that colour thrown back toward the foot (an empty bed).
// BED: the top of the mattress, and where a sleeper's hips go (along the bed from its middle, - toward the head) so
// the head lands on the pillow; someone lying on their back has their middle line `lie` above the mattress.
export const BED = { top: 0.50, hip: -0.02, lie: 0.155 };
const WOOL = 0xa4a4a0;   // the Blender blanket's own grey
export function bed(k, x, z, yaw = 0, { thrown = null, frame = 0x3a3a3a } = {}) {
  if (furn(k, 'bed', x, 0, z, yaw)) { if (thrown != null) furn(k, 'blanket_off', x, 0, z, yaw, 1, 1, 1, tintFor(thrown, WOOL)); return; }
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz), r = [0, yaw, 0];
  k.box(0.9, 0.2, 2.0, frame, R(0, 0.35, 0), r); for (const sz of [-1, 1]) k.box(0.9, sz < 0 ? 0.9 : 0.6, 0.05, frame, R(0, sz < 0 ? 0.45 : 0.3, sz * 1.0), r);
  k.box(0.86, 0.1, 1.94, 0xe8e4dc, R(0, 0.45, 0), r); k.box(0.6, 0.1, 0.36, 0xf0ece4, R(0, 0.55, -0.75), r);
}
// The blanket drawn over someone asleep in that bed, as its own mesh (add it to the room): sheet turned down at the
// chest, shaped over the body and the feet, hanging over both sides. m.off(0..1) pushes it down into the sleeper's
// lap as they sit up (the Blender model's shape key).
export function bedBlanket(x, z, yaw = 0, col = 0x5a6a8a) {
  const p = FURN.get('blanket'); if (!p) return null;
  const m = new THREE.Mesh(p.mesh.geometry, new THREE.MeshStandardMaterial({ map: p.map, color: tintFor(col, WOOL), roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
  m.position.set(x, 0, z); m.rotation.y = yaw; m.frustumCulled = false;
  m.off = (k) => { if (m.morphTargetInfluences) m.morphTargetInfluences[0] = k; };
  return m;
}
// A bedside table with its lamp, alarm clock and book; a two-door wardrobe (front +z local); the suit room's
// recliner (feet toward +z local). All Blender (crewroom.py); plain boxes stand in without the models.
export function nightstand(k, x, z, yaw = 0) {
  if (furn(k, 'nightstand', x, 0, z, yaw)) return;
  k.box(0.45, 0.55, 0.4, 0x5a4030, [x, 0.275, z], [0, yaw, 0]);
}
export function wardrobe(k, x, z, yaw = 0) {
  if (furn(k, 'wardrobe', x, 0, z, yaw)) return;
  k.box(0.6, 1.9, 0.52, 0x6a5038, [x, 0.95, z], [0, yaw, 0]);
}
// LOUNGE: someone lying back in the recliner has their hip joint `hip` up over its origin, leaning back by `lean`
// (radians); the leg rest's and the arms' tops are at `rest` and `arm`.
export const LOUNGE = { hip: 0.48, lean: 0.61, rest: 0.325, arm: 0.52 };
export function lounge(k, x, z, yaw = 0, { col = null } = {}) {
  if (furn(k, 'recliner', x, 0, z, yaw, 1, 1, 1, col == null ? null : tintFor(col, 0x6a4630))) return;
  const R = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz), r = [0, yaw, 0];
  k.box(0.7, 0.32, 1.25, col ?? 0x6a4630, R(0, 0.16, 0.38), r); k.box(0.56, 0.7, 0.14, col ?? 0x6a4630, R(0, 0.6, -0.42), [-0.61, yaw, 0]);
}

// ---------- The Mobile Quarantine Facility (Apollo 11's silver trailer on the Hornet's hangar deck) ----------
// A polished aluminium trailer body with rounded shoulders and domed ends, riveted panel seams, a
// rub rail, a picture window in the near (+x) wall with the room behind it left hollow (the crew
// stand inside), a door with steps, air units and vents on the roof, the flag and lettering, all on
// its cargo pallet, chained down. Origin = middle of the trailer at deck level, length along z.
//   const T = quarantineTrailer({ env: envMap('day') }); T.position.set(0, 0, -9); g.add(T);
//   T.userData.window = { z0, z1, y0, y1, x }  (the opening, in the trailer's own measures)
export function quarantineTrailer({ env = null, W = 1.3, L = 5, sign = 'HORNET + 3' } = {}) {
  const out = new THREE.Group(); out.name = 'quarantine_trailer';
  const Y0 = 0.2, YS = 2.3, Y1 = 2.8, R = Y1 - YS, WZ0 = 1.8, WZ1 = 3.2, WY0 = 1.55, WY1 = 2.25, DEP = 0.95;
  const AL = 0xd4d8dc, AL2 = 0xb4b8be, SEAM = 0x8a8e94, DARK = 0x2a2c30;
  const m = new Kit(), k = new Kit();          // m: the bright metal (smooth, mirrors the sky), k: everything painted or rubber
  // the two long walls: far one whole, near one round the window
  m.box(0.05, YS - Y0, 2 * L, AL, [-W, (Y0 + YS) / 2, 0]);
  m.box(0.05, WY0 - Y0, 2 * L, AL, [W, (Y0 + WY0) / 2, 0]); m.box(0.05, YS - WY1, 2 * L, AL, [W, (WY1 + YS) / 2, 0]);
  m.box(0.05, WY1 - WY0, WZ0 + L, AL, [W, (WY0 + WY1) / 2, (-L + WZ0) / 2]); m.box(0.05, WY1 - WY0, L - WZ1, AL, [W, (WY0 + WY1) / 2, (WZ1 + L) / 2]);
  // the rounded shoulders and the roof between them
  for (const sx of [-1, 1]) { const q = new THREE.CylinderGeometry(R, R, 2 * L, 10, 1, true, sx > 0 ? 0 : -Math.PI / 2, Math.PI / 2); q.rotateX(Math.PI / 2); m.add(q, AL, [sx * (W - R), YS, 0]); }
  m.box(2 * (W - R), 0.04, 2 * L, AL, [0, Y1 - 0.02, 0]);
  k.box(2 * W - 0.1, 0.08, 2 * L, 0x7a7468, [0, Y0, 0]);                                           // the floor inside
  k.box(2 * W - 0.12, 0.03, 2 * L, 0xe4e0d4, [0, YS + 0.2, 0]);                                    // the ceiling inside
  // the domed ends: the wall's outline drawn in toward a rounded nose
  const prof = []; prof.push([W, Y0], [W, YS]); for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; prof.push([W - R + R * Math.cos(a), YS + R * Math.sin(a)]); }
  for (let i = 1; i <= 5; i++) { const a = Math.PI / 2 + i / 5 * Math.PI / 2; prof.push([-(W - R) + R * Math.cos(a), YS + R * Math.sin(a)]); } prof.push([-W, Y0]);
  for (const dir of [-1, 1]) {
    const RINGS = 7, pos = [], idx = [], yc = 1.25;
    for (let r = 0; r <= RINGS; r++) { const a = r / RINGS * Math.PI / 2, c = Math.pow(Math.cos(a), 0.75), sy = 0.5 + 0.5 * c; for (const [x, y] of prof) pos.push(x * (0.12 + 0.88 * c), Math.max(Y0, yc + (y - yc) * sy), dir * (L + DEP * Math.sin(a))); }
    const n = prof.length;
    for (let r = 0; r < RINGS; r++) for (let j = 0; j < n - 1; j++) { const a = r * n + j, b = a + 1, c = a + n, d = c + 1; if (dir > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const last = RINGS * n; for (let j = 1; j < n - 2; j++) { if (dir > 0) idx.push(last, last + j + 1, last + j); else idx.push(last, last + j, last + j + 1); }   // close the nose
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); m.add(geo, AL);
  }
  // panel seams (raised strips) every metre, belt lines, and the rub rail with its rivets
  for (let z = -L; z <= L + 0.01; z += 1) for (const sx of [-1, 1]) { if (sx > 0 && z > WZ0 - 0.2 && z < WZ1 + 0.2) continue; m.box(0.012, YS - Y0, 0.035, SEAM, [sx * (W + 0.028), (Y0 + YS) / 2, z]); }
  for (const sx of [-1, 1]) {
    m.box(0.03, 0.09, 2 * L + 0.2, AL2, [sx * (W + 0.035), 1.02, 0]); m.box(0.012, 0.03, 2 * L, SEAM, [sx * (W + 0.028), YS - 0.02, 0]); m.box(0.012, 0.03, 2 * L, SEAM, [sx * (W + 0.028), Y0 + 0.28, 0]);
    for (let z = -L + 0.125; z < L; z += 0.25) { m.box(0.014, 0.022, 0.022, 0xe8ecf0, [sx * (W + 0.052), 1.02, z]); m.box(0.012, 0.018, 0.018, 0xe8ecf0, [sx * (W + 0.034), YS - 0.07, z]); }
  }
  // the picture window: a dark rubber gasket in a bright frame, a sill
  { const zc = (WZ0 + WZ1) / 2, zw = WZ1 - WZ0, yc = (WY0 + WY1) / 2, yh = WY1 - WY0;
    for (const [y, z, h, d] of [[WY0 - 0.035, zc, 0.07, zw + 0.14], [WY1 + 0.035, zc, 0.07, zw + 0.14], [yc, WZ0 - 0.035, yh + 0.14, 0.07], [yc, WZ1 + 0.035, yh + 0.14, 0.07]]) { m.box(0.07, h, d, AL2, [W + 0.02, y, z]); k.box(0.075, Math.max(0.02, h - 0.045), Math.max(0.02, d - 0.045), DARK, [W + 0.021, y + (h < 0.1 ? Math.sign(yc - y) * 0.02 : 0), z + (d < 0.1 ? Math.sign(zc - z) * 0.02 : 0)]); }
    k.box(0.5, 0.04, zw + 0.3, 0xd8d4c8, [W - 0.28, WY0 - 0.03, zc]);                              // the shelf inside, under the window (the microphone sat here)
    k.cyl(0.02, 0.03, 0.16, 8, DARK, [W - 0.2, WY0 + 0.07, zc + 0.3]); k.box(0.06, 0.05, 0.04, 0x8a8e94, [W - 0.2, WY0 + 0.17, zc + 0.3]);
    // inside: pale panelled far wall, a bunk and lockers, so the room behind the crew is not a blank
    k.box(0.02, YS - Y0 - 0.1, 2 * L - 0.1, 0xe8e2d2, [-W + 0.04, (Y0 + YS) / 2, 0]); for (let z = -4; z <= 4; z += 1) k.box(0.03, YS - Y0 - 0.1, 0.03, 0xc8c0aa, [-W + 0.06, (Y0 + YS) / 2, z]);
    k.box(0.5, 0.9, 1.6, 0xa8b0b4, [-W + 0.32, Y0 + 0.5, zc + 0.9]); k.box(0.52, 0.03, 1.62, 0x6a7074, [-W + 0.32, Y0 + 0.96, zc + 0.9]); k.box(0.7, 0.12, 1.9, 0x4a6a8a, [-W + 0.42, Y0 + 0.5, zc - 1.6]); k.box(0.7, 0.4, 1.9, 0x8a8478, [-W + 0.42, Y0 + 0.24, zc - 1.6]);
    out.userData.window = { z0: WZ0, z1: WZ1, y0: WY0, y1: WY1, x: W }; }
  // the door (toward the far end of the near wall): its seam, a porthole, the handle, two steps
  { const dz = -2.6, dw = 0.78; for (const z of [dz - dw / 2, dz + dw / 2]) m.box(0.016, 1.9, 0.03, SEAM, [W + 0.03, Y0 + 1.0, z]); m.box(0.016, 0.03, dw, SEAM, [W + 0.03, Y0 + 1.95, dz]);
    m.add(new THREE.TorusGeometry(0.17, 0.03, 6, 16), AL2, [W + 0.035, 1.75, dz], [0, Math.PI / 2, 0]); k.cyl(0.16, 0.16, 0.02, 16, 0x1a2630, [W + 0.03, 1.75, dz], [0, 0, Math.PI / 2]);
    m.box(0.05, 0.035, 0.16, AL2, [W + 0.06, 1.12, dz + 0.26]); for (const z of [dz - 0.3, dz + 0.3]) m.box(0.03, 0.1, 0.04, AL2, [W + 0.04, 0.45, z]);
    k.box(0.5, 0.04, 0.9, 0x8a8e92, [W + 0.3, 0.2, dz]); k.box(0.4, 0.04, 0.9, 0x8a8e92, [W + 0.75, 0.02, dz]); for (const z of [dz - 0.43, dz + 0.43]) { k.box(0.5, 0.2, 0.03, 0x6a6e72, [W + 0.3, 0.1, z]); } }
  // on the roof: two air units with grilles, mushroom vents, a hatch
  for (const z of [-2.6, 1.2]) { m.box(1.0, 0.28, 1.3, AL2, [0, Y1 + 0.14, z]); k.box(0.8, 0.03, 1.0, 0x3a3e42, [0, Y1 + 0.285, z]); for (let i = -3; i <= 3; i++) k.box(0.78, 0.035, 0.03, 0x9a9ea2, [0, Y1 + 0.29, z + i * 0.14]); }
  for (const z of [-4.3, -0.6, 3.6]) { m.cyl(0.07, 0.07, 0.14, 10, AL2, [0.35, Y1 + 0.07, z]); m.cyl(0.16, 0.16, 0.05, 12, AL, [0.35, Y1 + 0.16, z]); }
  m.box(0.7, 0.05, 0.7, AL2, [-0.3, Y1 + 0.025, 3.4]);
  // the cargo pallet it rides on, tie-down chains to the deck, a power lead to a deck box
  k.box(2 * W + 0.5, 0.14, 2 * L + 1.5, 0x5a5e62, [0, 0.07, 0]); for (const sx of [-1, 1]) k.box(0.1, 0.2, 2 * L + 1.5, 0x4a4e52, [sx * (W + 0.25), 0.1, 0]);
  for (const sx of [-1, 1]) for (const z of [-4.2, -1.4, 1.4, 4.2]) { k.cyl(0.018, 0.018, 0.95, 5, 0x3a3a3c, [sx * (W + 0.55), 0.3, z], [0, 0, sx * 0.95]); k.cyl(0.05, 0.05, 0.03, 8, 0x3a3a3c, [sx * (W + 0.94), 0.015, z]); k.box(0.07, 0.07, 0.05, 0x6a6e72, [sx * (W + 0.06), 0.58, z]); }
  k.tube([[W + 0.03, 0.5, -4.4], [W + 0.25, 0.12, -4.5], [W + 0.9, 0.03, -4.9], [W + 1.6, 0.03, -5.6], [W + 1.9, 0.03, -6.4]], 0.025, 0x1a1a1c, 5); k.box(0.4, 0.5, 0.3, 0x8a7a2a, [W + 1.9, 0.25, -6.6]); k.box(0.42, 0.04, 0.32, 0x5a4e1a, [W + 1.9, 0.52, -6.6]);
  const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.3, envMap: env, envMapIntensity: 1.0 });
  out.add(m.mesh(metal), k.mesh(FLAT));
  // painted on the side: the flag, the name, the welcome sign over the window
  const flag = picture(0.62, 0.36, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f4f0e8' : '#b22234'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, w * 0.42, h * 7 / 13); c.fillStyle = '#f4f0e8'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) c.fillRect(w * (0.03 + x * 0.065), h * (0.035 + y * 0.1), 3, 3); }, { frame: 0xd4d8dc, px: 256 });
  flag.position.set(W + 0.045, 1.9, -0.2); flag.rotation.y = Math.PI / 2; out.add(flag);
  const name = picture(2.6, 0.2, (c, w, h) => { c.fillStyle = '#d0d4d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a2a5a'; c.font = `bold ${h * 0.6 | 0}px sans-serif`; c.textAlign = 'center'; c.fillText('MOBILE  QUARANTINE  FACILITY', w / 2, h * 0.72); }, { frame: 0xb4b8be, px: 1024 });
  name.position.set(W + 0.045, 1.3, (WZ0 + WZ1) / 2 - 0.1); name.rotation.y = Math.PI / 2; out.add(name);
  if (sign) { const s = picture(2.4, 0.42, (c, w, h) => { c.fillStyle = '#f4f0e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a2a5a'; c.font = `bold ${h * 0.6 | 0}px sans-serif`; c.textAlign = 'center'; c.fillText(sign, w / 2, h * 0.72); }, { frame: 0x1a2a5a, px: 512 });
    s.position.set(W + 0.3, Y1 + 0.3, (WZ0 + WZ1) / 2); s.rotation.y = Math.PI / 2; out.add(s); for (const dz of [-1.0, 1.0]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 5), new THREE.MeshLambertMaterial({ color: 0x8a8e92 })); p.position.set(W + 0.28, Y1 + 0.0, (WZ0 + WZ1) / 2 + dz); out.add(p); } }
  return out;
}
