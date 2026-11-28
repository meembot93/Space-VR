// What you see out of a room's window: a real little piece of the world beyond the glass, never a
// flat colour. Ground, a street or yard, buildings with drawn fronts, real trees, far hills or a
// skyline, all a few draw calls.
//   outlook(group, { w: 7, d: 6 }, 'e', 'russia', { snow: true, floor: 6 });
// room: the room's size (the same w, d you gave room()); side: the wall the window is in;
// kinds: russia (flat blocks, birches and firs; opts.snow), mill (a brick mill yard, chimney),
//        suburb (an American street: lawns, houses, cars, oaks), campus (white office blocks, a car
//        park, a flag: Houston or the Cape; opts.pad adds the floodlit rocket far away), town (a small-town
//        main street), lawn (the White House south lawn and the Washington Monument), sea (a harbour)
// opts: floor (how high the room's floor is above the ground outside), night (windows lit), seed,
//       at (slide the view along the wall), dusk
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, FLAT } from '../kit.js';
import { canvasTex } from '../util.js';
import { rng, noise2 } from '../shapes.js';
import { grove } from '../trees.js';
import { surface } from '../surfaces.js';

// ---------- building fronts, drawn once per style ----------
const FRONT = {
  // a five-storey Soviet block of flats: pale panels, rows of windows, balconies, stair doors
  flats(c, w, h, r, lit) {
    c.fillStyle = lit ? '#000' : '#c9c2b0'; c.fillRect(0, 0, w, h);
    if (!lit) { for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '90,84,70' : '255,250,235'},0.05)`; c.fillRect(r() * w, r() * h, 20 + r() * 60, 4 + r() * 22); } c.fillStyle = '#8a8474'; c.fillRect(0, h * 0.93, w, h * 0.07); c.strokeStyle = 'rgba(70,64,54,0.35)'; c.lineWidth = 2; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h * 0.93); c.stroke(); } for (let f = 1; f < 5; f++) { c.beginPath(); c.moveTo(0, f * h * 0.186); c.lineTo(w, f * h * 0.186); c.stroke(); } }
    for (let f = 0; f < 5; f++) for (let i = 0; i < 12; i++) {
      const x = (i + 0.24) * w / 12, y = f * h * 0.186 + h * 0.045, ww = w / 12 * 0.52, hh = h * 0.105, on = r() < 0.45;
      if (lit) { if (on) { c.fillStyle = ['#e8b860', '#f0cc80', '#d8a04a', '#c8d0b0'][Math.floor(r() * 4)]; c.fillRect(x, y, ww, hh); } continue; }
      c.fillStyle = '#e8e4d8'; c.fillRect(x - 3, y - 3, ww + 6, hh + 6); c.fillStyle = ['#2c3a46', '#34424c', '#3e4a50'][Math.floor(r() * 3)]; c.fillRect(x, y, ww, hh);
      c.fillStyle = 'rgba(200,220,235,0.25)'; c.fillRect(x, y, ww, hh * 0.35); c.fillStyle = '#e8e4d8'; c.fillRect(x + ww * 0.62, y, 3, hh); c.fillRect(x, y + hh * 0.3, ww * 0.62, 3);
      if (r() < 0.3) { c.fillStyle = ['#b0563a', '#d8d0b8', '#6a8a9a'][Math.floor(r() * 3)]; c.fillRect(x, y, ww * 0.28, hh); }       // a curtain
      if (i % 3 === 1) { c.fillStyle = '#8a8676'; c.fillRect(x - 8, y + hh + 2, ww + 16, 14); c.fillStyle = '#6a6a5e'; for (let b = 0; b < 6; b++) c.fillRect(x - 8 + b * (ww + 16) / 5.4, y + hh * 0.55, 2, hh * 0.5); c.fillRect(x - 8, y + hh * 0.55, ww + 16, 3); }   // a balcony
    }
    if (!lit) for (const i of [1.5, 5.5, 9.5]) { c.fillStyle = '#5a4a3a'; c.fillRect(i * w / 12 + 8, h * 0.85, w / 12 - 30, h * 0.15); c.fillStyle = '#7a7466'; c.fillRect(i * w / 12 - 6, h * 0.83, w / 12 - 2, 8); }
  },
  // a red-brick mill wing: tall arched windows in rows, stone bands
  mill(c, w, h, r, lit) {
    c.fillStyle = lit ? '#000' : '#8a4a36'; c.fillRect(0, 0, w, h);
    if (!lit) { for (let y = 0; y < h; y += 7) { c.fillStyle = `rgba(40,20,14,${0.16 + r() * 0.1})`; c.fillRect(0, y, w, 1.4); for (let x = (y / 7 % 2) * 9; x < w; x += 18) { c.fillStyle = `rgba(${r() < 0.5 ? '60,24,16' : '190,110,80'},${r() * 0.18})`; c.fillRect(x, y + 1, 17, 5.5); } } for (const y of [0, 0.31, 0.63, 0.95]) { c.fillStyle = '#b8ac98'; c.fillRect(0, y * h, w, h * 0.022); } }
    for (let f = 0; f < 3; f++) for (let i = 0; i < 10; i++) {
      const x = (i + 0.22) * w / 10, y = f * h * 0.32 + h * 0.07, ww = w / 10 * 0.56, hh = h * 0.2;
      if (lit) { if (r() < 0.7) { c.fillStyle = '#d8a850'; c.fillRect(x, y, ww, hh); } continue; }
      c.fillStyle = '#b8ac98'; c.beginPath(); c.moveTo(x - 4, y + hh + 5); c.lineTo(x - 4, y + ww * 0.3); c.quadraticCurveTo(x + ww / 2, y - ww * 0.32, x + ww + 4, y + ww * 0.3); c.lineTo(x + ww + 4, y + hh + 5); c.fill();
      c.fillStyle = '#26323a'; c.beginPath(); c.moveTo(x, y + hh); c.lineTo(x, y + ww * 0.32); c.quadraticCurveTo(x + ww / 2, y - ww * 0.2, x + ww, y + ww * 0.32); c.lineTo(x + ww, y + hh); c.fill();
      c.fillStyle = 'rgba(190,210,225,0.22)'; c.fillRect(x, y + hh * 0.1, ww, hh * 0.3); c.fillStyle = '#d8d0c0'; for (let k = 1; k < 4; k++) c.fillRect(x + k * ww / 4 - 1, y, 2, hh); for (let k = 1; k < 5; k++) c.fillRect(x, y + k * hh / 5, ww, 2);
    }
  },
  // an American ranch house: clapboard, a porch door, picture windows, shutters
  house(c, w, h, r, lit, col = '#d8d4c4') {
    c.fillStyle = lit ? '#000' : col; c.fillRect(0, 0, w, h);
    if (!lit) { c.strokeStyle = 'rgba(0,0,0,0.13)'; c.lineWidth = 1.5; for (let y = 6; y < h; y += 11) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = '#8a8478'; c.fillRect(0, h * 0.9, w, h * 0.1); }
    const win = (x, ww) => { const y = h * 0.3, hh = h * 0.36; if (lit) { c.fillStyle = '#e8c070'; c.fillRect(x, y, ww, hh); return; } c.fillStyle = '#f4f2ea'; c.fillRect(x - 5, y - 5, ww + 10, hh + 10); c.fillStyle = '#34444e'; c.fillRect(x, y, ww, hh); c.fillStyle = 'rgba(210,225,235,0.3)'; c.fillRect(x, y, ww, hh * 0.4); c.fillStyle = '#f4f2ea'; c.fillRect(x + ww / 2 - 1.5, y, 3, hh); c.fillRect(x, y + hh / 2, ww, 3); c.fillStyle = '#3a4a3a'; c.fillRect(x - 5 - ww * 0.16, y - 3, ww * 0.16, hh + 6); c.fillRect(x + ww + 5, y - 3, ww * 0.16, hh + 6); };
    win(w * 0.08, w * 0.2); win(w * 0.68, w * 0.22);
    if (!lit) { c.fillStyle = '#f4f2ea'; c.fillRect(w * 0.42, h * 0.24, w * 0.14, h * 0.66); c.fillStyle = '#7a2a22'; c.fillRect(w * 0.435, h * 0.27, w * 0.11, h * 0.63); c.fillStyle = '#d8c070'; c.fillRect(w * 0.525, h * 0.6, 5, 5); c.fillStyle = '#9a9488'; c.fillRect(w * 0.38, h * 0.88, w * 0.22, h * 0.12); }
  },
  // a modern office block: white concrete with long dark window bands
  office(c, w, h, r, lit) {
    c.fillStyle = lit ? '#000' : '#e4e2da'; c.fillRect(0, 0, w, h);
    if (!lit) for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(120,116,104,${r() * 0.05})`; c.fillRect(r() * w, r() * h, 30 + r() * 80, 3 + r() * 14); }
    for (let f = 0; f < 3; f++) { const y = f * h * 0.32 + h * 0.08, hh = h * 0.14; for (let i = 0; i < 16; i++) { const x = i * w / 16 + 3; if (lit) { if (r() < 0.5) { c.fillStyle = '#e0d8b0'; c.fillRect(x, y, w / 16 - 6, hh); } continue; } c.fillStyle = ['#1e2c38', '#243440', '#2a3a46'][Math.floor(r() * 3)]; c.fillRect(x, y, w / 16 - 6, hh); c.fillStyle = 'rgba(170,200,225,0.3)'; c.fillRect(x, y, w / 16 - 6, hh * 0.45); if (r() < 0.25) { c.fillStyle = '#d8d4c4'; c.fillRect(x, y, w / 16 - 6, hh * (0.3 + r() * 0.5)); } } if (!lit) { c.fillStyle = '#b8b4a8'; c.fillRect(0, y + hh + 2, w, 4); } }
    if (!lit) { c.fillStyle = '#2a3238'; c.fillRect(w * 0.44, h * 0.84, w * 0.12, h * 0.16); c.fillStyle = '#c8c4b8'; c.fillRect(w * 0.42, h * 0.8, w * 0.16, 7); }
  },
  // a small-town shop row: brick above, awnings and shop windows below
  shops(c, w, h, r, lit) {
    const cols = ['#9a5a44', '#b8a488', '#7a4a3a', '#c8b89a', '#8a6a5a'];
    for (let i = 0; i < 5; i++) {
      const x = i * w / 5, ww = w / 5; c.fillStyle = lit ? '#000' : cols[i]; c.fillRect(x, 0, ww, h);
      if (!lit) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + ww - 3, 0, 3, h); c.fillStyle = '#e8e0cc'; c.fillRect(x, 0, ww, h * 0.05); }
      for (let k = 0; k < 3; k++) { const wx = x + ww * (0.12 + k * 0.29), wy = h * 0.14; if (lit) { if (r() < 0.4) { c.fillStyle = '#e0b060'; c.fillRect(wx, wy, ww * 0.18, h * 0.26); } continue; } c.fillStyle = '#e8e0cc'; c.fillRect(wx - 3, wy - 3, ww * 0.18 + 6, h * 0.26 + 6); c.fillStyle = '#2c3840'; c.fillRect(wx, wy, ww * 0.18, h * 0.26); c.fillStyle = '#e8e0cc'; c.fillRect(wx, wy + h * 0.13, ww * 0.18, 2); }
      if (lit) { c.fillStyle = '#d8b870'; c.fillRect(x + ww * 0.08, h * 0.66, ww * 0.84, h * 0.24); continue; }
      c.fillStyle = '#26323a'; c.fillRect(x + ww * 0.08, h * 0.64, ww * 0.84, h * 0.28); c.fillStyle = 'rgba(200,215,225,0.25)'; c.fillRect(x + ww * 0.08, h * 0.64, ww * 0.84, h * 0.09); c.fillStyle = '#4a3a2a'; c.fillRect(x + ww * 0.42, h * 0.66, ww * 0.16, h * 0.34);
      const aw = ['#a83a2a', '#2a5a3a', '#2a4a7a', '#c89a30', '#7a2a3a'][i]; for (let s = 0; s < 8; s++) { c.fillStyle = s % 2 ? '#f0ece0' : aw; c.fillRect(x + ww * 0.04 + s * ww * 0.115, h * 0.52, ww * 0.115, h * 0.1); }
      c.fillStyle = '#f0ece0'; c.fillRect(x + ww * 0.15, h * 0.44, ww * 0.7, h * 0.065); c.fillStyle = '#2a2a2a'; c.font = `bold ${Math.round(h * 0.05)}px Georgia, serif`; c.textAlign = 'center'; c.fillText(['DRUGS', 'DINER', 'HARDWARE', 'BARBER', 'BAKERY'][i], x + ww / 2, h * 0.49);
    }
  },
};
const TEX = new Map();
function front(style, night, col) {
  const k = `${style}|${night}|${col || ''}`; if (TEX.has(k)) return TEX.get(k);
  const [w, h] = style === 'house' ? [512, 256] : [1024, 512];
  const m = new THREE.MeshLambertMaterial({ map: canvasTex(w, h, (c) => FRONT[style](c, w, h, rng(7), false, col)) });
  if (night) {   // at night the front still reads (a dim copy of itself, as if by street light) and some windows are lit
    m.emissiveMap = canvasTex(w, h, (c) => { FRONT[style](c, w, h, rng(7), false, col); c.fillStyle = 'rgba(6,8,16,0.8)'; c.fillRect(0, 0, w, h);
      const o = document.createElement('canvas'); o.width = w; o.height = h; FRONT[style](o.getContext('2d'), w, h, rng(7), true); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; c.drawImage(o, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; });
    m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0.8; m.color.setScalar(0.35); }
  TEX.set(k, m); return m;
}

// far hills or a town's roofline, painted once and stood well back (the sky shows above it)
function horizon(kind, o) {
  return canvasTex(1024, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h); const r = rng(o.seed + 3);
    const ridge = (y0, amp, col, f) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, h * y0 - amp * (0.5 + 0.5 * Math.sin(x * f + y0 * 9)) - amp * 0.4 * Math.sin(x * f * 2.7 + 2)); c.lineTo(w, h); c.fill(); };
    const far = o.night ? '#161c26' : o.snow ? '#b4bec8' : kind === 'sea' ? '#8aa4bc' : '#8ea898', near = o.night ? '#10141a' : o.snow ? '#8e9aa0' : '#5e7e58';
    ridge(0.6, 26, far, 0.011); if (kind !== 'sea') ridge(0.78, 18, near, 0.019);
    if (kind === 'russia' || kind === 'mill' || kind === 'town' || kind === 'campus') for (let i = 0; i < 46; i++) { const x = r() * w, bw = 10 + r() * 26, bh = 12 + r() * (kind === 'campus' ? 20 : 34); c.fillStyle = o.night ? '#12161c' : ['#a8a498', '#9a968c', '#b4ac9c', '#8e8c86'][i % 4]; c.fillRect(x, h - 22 - bh, bw, bh + 22); c.fillStyle = o.night ? '#d8b060' : '#56626a'; for (let yy = h - 18 - bh; yy < h - 26; yy += 7) for (let xx = x + 2; xx < x + bw - 3; xx += 5) if (!o.night || r() < 0.3) c.fillRect(xx, yy, 2.4, 3.4); if (kind === 'mill' && i % 9 === 0) { c.fillStyle = '#7a4a3a'; c.fillRect(x + bw / 2, h - 70 - bh, 4, 60); } }
    c.fillStyle = near; c.fillRect(0, h - 24, w, 24);
  });
}

// One box building with a drawn front on its four walls (collected per material and merged)
function building(by, k, mat, x, z, w, h, d, yaw = 0, roof = 0x5a5a58, pitch = 0) {
  const m4 = new THREE.Matrix4(), list = by.get(mat) || by.set(mat, []).get(mat);
  for (let s = 0; s < 4; s++) { const ww = s % 2 ? d : w, g = new THREE.PlaneGeometry(ww, h); if (s % 2) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * Math.min(1, d / w)); } g.applyMatrix4(m4.makeRotationY(s * Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, h / 2, (s % 2 ? w : d) / 2))); g.applyMatrix4(m4.makeRotationY(yaw).setPosition(x, 0, z)); list.push(g); }
  if (pitch) { for (const sg of [-1, 1]) k.box(w + 0.8, 0.14, d * 0.62, roof, [x, h + pitch / 2, z + sg * d * 0.27], [sg * Math.atan2(pitch, d / 2), yaw, 0]); k.box(w - 0.05, pitch, 0.1, 0xd8d4c8, [x, h + pitch * 0.35, z]); }
  else { k.box(w + 0.5, 0.5, d + 0.5, roof, [x, h + 0.25, z], [0, yaw, 0]); }
}
const car = (k, x, y, z, yaw, col, long = 4.6) => { k.box(long, 0.62, 1.78, col, [x, y + 0.62, z], [0, yaw, 0]); const c = Math.cos(yaw), s = Math.sin(yaw); k.box(long * 0.48, 0.52, 1.62, col, [x - 0.2 * c, y + 1.18, z + 0.2 * s], [0, yaw, 0]); k.box(long * 0.5, 0.36, 1.66, 0x1e2c36, [x - 0.2 * c, y + 1.16, z + 0.2 * s], [0, yaw, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.33, 0.33, 0.2, 10, 0x161616, [x + a * long * 0.32 * c + b * 0.85 * s, y + 0.33, z - a * long * 0.32 * s + b * 0.85 * c], [Math.PI / 2, yaw, 0]); k.box(0.1, 0.14, 1.8, 0xd8d8d8, [x + long / 2 * c, y + 0.5, z - long / 2 * s], [0, yaw, 0]); k.box(0.1, 0.14, 1.8, 0xd8d8d8, [x - long / 2 * c, y + 0.5, z + long / 2 * s], [0, yaw, 0]); };
const CARS = { us: [0x7a2a2a, 0x2a4a6a, 0xd8d4c4, 0x3a5a4a, 0x1a1a1e, 0x8ab0c0, 0xc8a850], su: [0x2a2a2e, 0xb8b4a4, 0x4a6a7a, 0x6a2a26, 0x8a9a8a] };

// ---------- Winter (Meem, 2026-11-28: the white outside must clearly read as snow) ----------
// A snowfield with soft blue hollows, wind ripples and sparkle; a trodden path with footprints.
let _snowTex = null, _stepTex = null, _flake = null;
function snowField(out, Y) {
  if (!_snowTex) {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), rr = rng(77);
    g.fillStyle = '#e9eef4'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) { const x = rr() * 512, y = rr() * 512, w = 40 + rr() * 110, gr = g.createRadialGradient(x, y, 2, x, y, w); const blue = rr() < 0.55; gr.addColorStop(0, blue ? 'rgba(150,172,205,0.30)' : 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { g.save(); g.translate(x + ox, y + oy); g.scale(1.8, 0.6); g.translate(-x, -y); g.fillRect(x - w, y - w, w * 2, w * 2); g.restore(); } }
    g.strokeStyle = 'rgba(140,160,195,0.22)'; g.lineWidth = 1.2; for (let i = 0; i < 70; i++) { const x = rr() * 512, y = rr() * 512, L = 30 + rr() * 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y - 3 - rr() * 4, x + L, y); g.stroke(); }
    for (let i = 0; i < 500; i++) { g.fillStyle = rr() < 0.5 ? 'rgba(255,255,255,0.9)' : 'rgba(170,188,215,0.5)'; g.fillRect(rr() * 512, rr() * 512, 1.5, 1.5); }
    _snowTex = new THREE.CanvasTexture(c); _snowTex.colorSpace = THREE.SRGBColorSpace; _snowTex.wrapS = _snowTex.wrapT = THREE.RepeatWrapping; _snowTex.anisotropy = 8;
    const c2 = document.createElement('canvas'); c2.width = 64; c2.height = 512; const g2 = c2.getContext('2d');
    g2.fillStyle = '#d3dbe6'; g2.fillRect(0, 0, 64, 512); g2.fillStyle = '#e4eaf1'; g2.fillRect(0, 0, 7, 512); g2.fillRect(57, 0, 7, 512);
    for (let i = 0; i < 26; i++) for (const sx of [0, 1]) { const x = 20 + sx * 22 + (rr() - 0.5) * 6, y = i * 20 + sx * 10 + rr() * 4; g2.fillStyle = 'rgba(96,116,150,0.6)'; g2.beginPath(); g2.ellipse(x, y, 3.2, 6, (rr() - 0.5) * 0.4, 0, 6.3); g2.fill(); g2.fillStyle = 'rgba(255,255,255,0.7)'; g2.fillRect(x - 3, y + 6, 6, 1.5); }
    _stepTex = new THREE.CanvasTexture(c2); _stepTex.colorSpace = THREE.SRGBColorSpace; _stepTex.wrapT = THREE.RepeatWrapping; _stepTex.anisotropy = 8;
  }
  // a gently rolling field (drifts you can see against the light), not a flat sheet
  const N = noise2(91), geo = new THREE.PlaneGeometry(420, 300, 84, 60); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i) - 150.6; const street = Math.abs(z + 26) < 6 ? 0 : 1; P.setXYZ(i, x, (N(x / 7, z / 5) - 0.35) * 0.5 * street * Math.min(1, Math.max(0, (-z - 2.5) / 4)) * Math.min(1, Math.max(0, (Math.abs(x - 6) - 1.2) / 2.5)), z); uv.setXY(i, x / 9, z / 9); }
  geo.computeVertexNormals();
  const f = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: _snowTex })); f.position.y = Y; f.userData.noGroundTex = true; out.add(f);
  const st = _stepTex.clone(); st.repeat.set(1, 6); st.needsUpdate = true;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 22), new THREE.MeshLambertMaterial({ map: st })); path.rotation.x = -Math.PI / 2; path.position.set(6, Y + 0.055, -11.5); path.userData.noGroundTex = true; out.add(path);
}
// Snow that makes the trees and fences belong: a drift round every trunk, banks along the fence and the kerb,
// caps on posts and parked cars, and flakes coming down past the window.
function winter(out, k, r, Y, trunks) {
  const S = 0xf2f5f9, SH = 0xcdd8e6;
  for (const t of trunks) { k.ball(1, 1, S, [t.x, Y + 0.12, t.z], [0, r() * 6, 0], [1.5 + r() * 0.9, 0.34, 1.3 + r() * 0.8]); k.ball(1, 0, SH, [t.x + 1.6, Y + 0.05, t.z - 0.5], null, [2.6, 0.12, 1.1]); }   // the drift, and the tree's long blue shadow on the snow
  for (let i = 0; i < 46; i++) { const x = -90 + r() * 180, z = -3.5 - r() * 15; if (Math.abs(x - 6) < 1.6) continue; k.ball(1, 1, i % 4 ? S : 0xe4eaf2, [x, Y + 0.05, z], [0, r() * 6, 0], [1.6 + r() * 2.6, 0.22 + r() * 0.25, 1.0 + r() * 1.4]); }
  for (let i = 0; i < 30; i++) k.ball(1, 1, S, [-44 + i * 3 + r(), Y + 0.1, -18.2 + (r() - 0.5) * 0.5], null, [1.9, 0.3 + r() * 0.2, 0.8]);                                    // banked against the fence
  k.box(88, 0.06, 0.12, S, [0, Y + 1.06, -18]); for (let i = 0; i < 22; i++) k.box(0.14, 0.07, 0.14, S, [-44 + i * 4, Y + 1.13, -18]);                                      // snow on the rail and post tops
  for (let i = 0; i < 40; i++) k.ball(1, 0, 0xdfe5ec, [-130 + i * 6.6 + r() * 2, Y + 0.1, -21.6 + (i % 2) * -8.9], null, [2.4 + r() * 1.5, 0.35 + r() * 0.3, 0.8]);          // ploughed banks along both kerbs
  for (const dx of [-0.75, 0.75]) for (const z of [-25, -28.5]) k.box(400, 0.02, 0.35, 0xb9c4d2, [0, Y + 0.06, z + dx * 0.9]);                                           // tyre tracks in the street
  // falling snow: flakes in a box outside the window, drifting down and sideways for ever
  if (!_flake) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); _flake = new THREE.CanvasTexture(c); }
  const n = 2200, pos = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = -30 + r() * 60; pos[i * 3 + 1] = r() * 26; pos[i * 3 + 2] = -0.6 - Math.pow(r(), 1.6) * 44; ph[i] = r() * 100; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, map: { value: _flake }, y0: { value: Y } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float ph; uniform float t, y0; varying float vA; void main(){ vec3 p = position; p.y = y0 + mod(p.y - t * (1.1 + fract(ph) * 0.9), 26.0); p.x += sin(t * 0.7 + ph) * 0.5 + t * 0.25 - 60.0 * floor((p.x + t * 0.25 + 30.0) / 60.0); p.z += cos(t * 0.5 + ph * 1.3) * 0.3; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(34.0 / -mv.z, 1.5, 9.0); vA = 0.9; }',
    fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, texture2D(map, gl_PointCoord).a * vA); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.onBeforeRender = () => { mat.uniforms.t.value = performance.now() / 1000; }; out.add(pts);
}

export function outlook(g, room, side, kind = 'russia', opts = {}) {
  const o = { at: 0, floor: 0, seed: 1, snow: false, night: false, dusk: false, ...opts };
  const out = new THREE.Group(), r = rng(o.seed * 13 + 5), Y = -o.floor, k = new Kit(), by = new Map(), trees = [], firs = [];
  // out's own space: the window wall is z = 0, the world runs off to −z, x along the wall
  const half = (side === 'n' || side === 's' ? room.d : room.w) / 2 + 0.25;
  out.rotation.y = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }[side];
  out.position.set(side === 'e' ? half : side === 'w' ? -half : o.at, 0, side === 's' ? half : side === 'n' ? -half : o.at);
  const snow = o.snow, dark = o.night ? 0.35 : o.dusk ? 0.7 : 1;
  const mat = (kindS, col, rep) => { const m = surface(kindS, col, { rep }); return m || new THREE.MeshLambertMaterial({ color: col }); };
  const ground = (kindS, col, w, d, x, z, y = 0, rep = 1) => { const geo = new THREE.PlaneGeometry(w, d); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * d / 2); const m = new THREE.Mesh(geo, kindS ? mat(kindS, col, rep) : new THREE.MeshLambertMaterial({ color: col })); m.rotation.x = -Math.PI / 2; m.position.set(x, Y + y, z); out.add(m); return m; };
  const lampPost = (x, z, h = 6) => { k.cyl(0.07, 0.1, h, 6, 0x4a4e4a, [x, Y + h / 2, z]); k.box(0.9, 0.08, 0.08, 0x4a4e4a, [x + 0.4, Y + h, z]); const b = k.box(0.4, 0.12, 0.22, o.night ? 0xfff0c0 : 0xd8d8d0, [x + 0.8, Y + h - 0.08, z]); return b; };

  if (kind === 'russia') {
    if (snow) snowField(out, Y); else ground('grass', '#3e6a2c', 420, 300, 0, -150.6, 0, 0.5);
    ground(snow ? null : 'asphalt', snow ? 0xcfd4d8 : '#6a6a68', 420, 7, 0, -26, 0.03, 0.5);                  // the street
    ground(null, snow ? 0xd8dce0 : 0x9a968c, 2.2, 22, 6, -11.5, 0.04);                                         // a path to it
    for (let i = 0; i < 5; i++) building(by, k, front('flats', o.night), -150 + i * 74 + r() * 8, -52 - (i % 2) * 22, 60, 15.5, 12, 0, snow ? 0xe8ecf0 : 0x5e5a56);
    for (let i = 0; i < 4; i++) building(by, k, front('flats', o.night), -120 + i * 80, -118 - r() * 14, 60, 15.5, 12, 0, snow ? 0xe8ecf0 : 0x5e5a56);
    for (let i = 0; i < 9; i++) lampPost(-128 + i * 32, -21.5);
    for (let i = 0; i < 5; i++) car(k, -70 + i * 31 + r() * 9, Y + 0.03, -27.6 + (i % 2) * 3, 0, CARS.su[i % 5], 4.4);
    for (let i = 0; i < 22; i++) k.box(0.08, 1.1, 0.08, 0x5a4a38, [-44 + i * 4, Y + 0.55, -18]); k.box(88, 0.07, 0.05, 0x5a4a38, [0, Y + 1.0, -18]); k.box(88, 0.07, 0.05, 0x5a4a38, [0, Y + 0.55, -18]);
    for (let i = 0; i < 16; i++) { const x = -90 + r() * 180, z = -5 - r() * 12 - (Math.abs(x - 6) < 3 ? 6 : 0); if (z > -4 - Math.abs(x) * 0.02 && Math.abs(x) < 4) continue; (i % 3 ? trees : firs).push({ x, y: Y, z: z - 2, s: 0.8 + r() * 0.4, yaw: r() * 6 }); }
    for (let i = 0; i < 14; i++) (i % 2 ? trees : firs).push({ x: -150 + r() * 300, y: Y, z: -34 - r() * 12, s: 0.8 + r() * 0.5, yaw: r() * 6 });
    if (trees.length) out.add(snow ? grove('bareTree', trees, { seed: o.seed + 3, detail: 'mid', variants: 4, height: 10, snow: true }).group : grove('birch', trees, { seed: o.seed + 3, detail: 'mid', variants: 4, height: 10, autumn: false }).group);
    if (snow) winter(out, k, r, Y, [...trees, ...firs]);
    if (firs.length) out.add(grove('conifer', firs, { seed: o.seed + 5, detail: 'mid', variants: 3, height: 11, snow }).group);
  } else if (kind === 'mill') {
    ground('cobbles', '#7a746a', 300, 200, 0, -100.6, 0, 0.6);
    building(by, k, front('mill', o.night), -8, -44, 86, 16, 16, 0, 0x4a4442);
    building(by, k, front('mill', o.night), 62, -30, 16, 16, 60, 0, 0x4a4442);
    building(by, k, front('mill', o.night), -96, -78, 70, 12, 18, 0.2, 0x4a4442);
    // the chimney, the water tank on the roof, a gate with its lodge, bales on a cart
    k.cyl(1.5, 2.6, 46, 14, 0x8a4a38, [-34, Y + 23, -58]); k.cyl(1.75, 1.75, 1.2, 14, 0x6a3a2c, [-34, Y + 45.6, -58]); k.cyl(1.9, 1.9, 0.8, 14, 0xb8ac98, [-34, Y + 30, -58]);
    k.cyl(2.6, 2.6, 4, 12, 0x4a4a48, [22, Y + 20, -44]); for (let i = 0; i < 4; i++) k.cyl(0.12, 0.12, 2.4, 5, 0x3a3a38, [22 + Math.cos(i * 1.57 + 0.8) * 2, Y + 17, -44 + Math.sin(i * 1.57 + 0.8) * 2]);
    for (let i = 0; i < 30; i++) k.box(2.9, 2.6, 0.35, 0x8a4a38, [-100 + i * 3 + (i > 16 ? 9 : 0), Y + 1.3, -19]); k.box(1, 3.4, 1, 0x7a4232, [-50.9, Y + 1.7, -19]); k.box(1, 3.4, 1, 0x7a4232, [-42.6, Y + 1.7, -19]);
    k.box(3.2, 0.2, 1.7, 0x6a4a2a, [12, Y + 0.9, -12]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.45, 0.45, 0.1, 10, 0x3a2a1a, [12 + a * 1.1, Y + 0.45, -12 + b * 0.9], [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) k.box(0.9, 0.6, 0.7, [0xe8e0d0, 0xd8d0c0, 0xc8c0b0][i % 3], [11 + (i % 3) * 1.0, Y + 1.3 + Math.floor(i / 3) * 0.62, -12]);
    for (let i = 0; i < 4; i++) lampPost(-60 + i * 40, -14);
    for (let i = 0; i < 12; i++) trees.push({ x: -130 + i * 24 + r() * 6, y: Y, z: -23 - r() * 3, s: 0.85 + r() * 0.3, yaw: r() * 6 });
    out.add(grove('poplar', trees, { seed: o.seed + 2, detail: 'mid', variants: 3, height: 15 }).group);
  } else if (kind === 'suburb' || kind === 'town') {
    ground('grass', snow ? '#e4e8ec' : '#5c8a40', 420, 300, 0, -150.6, 0, 0.5);
    const RZ = kind === 'town' ? -16 : -19;
    ground('asphalt', '#5a5a5a', 420, 8, 0, RZ, 0.03, 0.5); ground(null, 0xb8b4a8, 420, 1.6, 0, RZ + 5.4, 0.04); ground(null, 0xb8b4a8, 420, 1.6, 0, RZ - 5.4, 0.04);
    for (let x = -120; x <= 120; x += 7) k.box(2.6, 0.02, 0.14, 0xe8e0a0, [x, Y + 0.06, RZ]);
    if (kind === 'town') { for (let i = 0; i < 4; i++) building(by, k, front('shops', o.night), -114 + i * 76, RZ - 14, 72, 9, 14, 0, 0x4a4644); k.cyl(0.5, 0.6, 30, 8, 0xd8d8d0, [40, Y + 15, -70]); k.add(new THREE.SphereGeometry(5, 12, 8), 0xd8dcd8, [40, Y + 31, -70], null, [1, 0.7, 1]); }
    else for (let i = 0; i < 7; i++) { const x = -105 + i * 35 + r() * 4, col = ['#d8d4c4', '#c8d0c0', '#e0d0b0', '#b8c4cc', '#e4dcc8', '#c4b8a4', '#d0d8d8'][i]; building(by, k, front('house', o.night, col), x, RZ - 22 - r() * 3, 15, 3.1, 9, 0, [0x5a4a44, 0x4a4a4e, 0x6a4a3a][i % 3], 2.2); ground(null, 0xa8a49a, 3.2, 12, x + 5, RZ - 11, 0.04); car(k, x + 5, Y + 0.04, RZ - 13, Math.PI / 2, CARS.us[i % 7], 5); k.cyl(0.04, 0.04, 1.1, 5, 0x5a5a5a, [x - 4, Y + 0.55, RZ - 6.6]); k.box(0.22, 0.2, 0.46, 0x2a3a5a, [x - 4, Y + 1.18, RZ - 6.6]); }
    for (let i = 0; i < 5; i++) car(k, -78 + i * 37 + r() * 12, Y + 0.03, RZ + (i % 2 ? 2.4 : -2.4), i % 2 ? 0 : Math.PI, CARS.us[(i + 3) % 7], 5);
    for (let i = 0; i < 7; i++) { const x = -112 + i * 37; k.cyl(0.11, 0.14, 8, 6, 0x5a4634, [x, Y + 4, RZ + 6.6]); k.box(1.6, 0.1, 0.1, 0x5a4634, [x, Y + 7.5, RZ + 6.6]); }
    k.box(240, 0.03, 0.03, 0x1a1a1a, [0, Y + 7.6, RZ + 6.6]);
    for (let i = 0; i < 18; i++) { const x = -130 + r() * 260, front2 = i < 6, z = front2 ? -4 - r() * 6 : RZ - 36 - r() * 26; if (front2 && Math.abs(x) < 6) continue; trees.push({ x, y: Y, z, s: 0.8 + r() * 0.5, yaw: r() * 6 }); }
    out.add(grove(snow ? 'bareTree' : 'deciduousTree', trees, { seed: o.seed + 4, detail: 'mid', variants: 4, height: 12 }).group);
    for (let i = 0; i < 12; i++) k.add(new THREE.SphereGeometry(0.7, 8, 6), snow ? 0xdce0e4 : 0x3e6a34, [-60 + i * 11 + r() * 4, Y + 0.45, -2.2 - r() * 0.6], null, [1.4, 0.8, 1]);   // the hedge under the window
  } else if (kind === 'campus') {
    ground('grass', '#5c8a40', 420, 300, 0, -150.6, 0, 0.5);
    ground('asphalt', '#5e5e5c', 150, 36, 0, -34, 0.03, 0.5); ground(null, 0xc4c0b4, 3, 16, 10, -8, 0.04);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 16; i++) { if (r() < 0.25) continue; car(k, -66 + i * 8.8, Y + 0.03, -24 - row * 10, Math.PI / 2, CARS.us[Math.floor(r() * 7)], 5); }
    for (let row = 0; row < 3; row++) for (let i = 0; i <= 16; i++) k.box(0.12, 0.02, 5.4, 0xe8e4d8, [-70.4 + i * 8.8, Y + 0.06, -24 - row * 10]);
    building(by, k, front('office', o.night), -52, -78, 70, 14, 22, 0, 0x8a8880); building(by, k, front('office', o.night), 46, -92, 80, 14, 22, 0.12, 0x8a8880); building(by, k, front('office', o.night), -130, -110, 60, 14, 22, -0.3, 0x8a8880); building(by, k, front('office', o.night), 4, -150, 90, 20, 24, 0, 0x8a8880);
    k.cyl(0.07, 0.1, 12, 6, 0xd8d8d8, [-8, Y + 6, -12]); k.box(2.0, 1.2, 0.04, 0xb82a2a, [-6.95, Y + 11.3, -12]); k.box(0.8, 0.65, 0.05, 0x2a3a7a, [-7.55, Y + 11.57, -12]);
    for (let i = 0; i < 5; i++) lampPost(-64 + i * 32, -15, 8);
    if (o.pad) {   // far off across the flats, the rocket standing in its floodlights
      const lit = new THREE.MeshBasicMaterial({ color: 0xfff4dc, fog: false }), px = o.pad === true ? 60 : o.pad;
      const rk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 5, 110, 10), lit); rk.position.set(px, Y + 62, -1400); out.add(rk);
      const tw = new THREE.Mesh(new THREE.BoxGeometry(10, 120, 10), new THREE.MeshBasicMaterial({ color: 0xc86a4a, fog: false })); tw.position.set(px - 16, Y + 60, -1404); out.add(tw);
      for (let i = 0; i < 6; i++) { const bm = new THREE.Mesh(new THREE.ConeGeometry(26, 520, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.07, depthWrite: false, fog: false, side: THREE.DoubleSide })); bm.position.set(px + (i - 2.5) * 12, Y + 250, -1400); bm.rotation.z = (i - 2.5) * 0.13; out.add(bm); }
    }
    for (let i = 0; i < 14; i++) trees.push({ x: -120 + r() * 240, y: Y, z: i < 5 ? -5 - r() * 5 : -56 - r() * 10, s: 0.8 + r() * 0.4, yaw: r() * 6 });
    out.add(grove(o.palms ? 'palm' : 'deciduousTree', trees.filter((t) => Math.abs(t.x) > 5 || t.z < -20), { seed: o.seed + 6, detail: 'mid', variants: 4, height: o.palms ? 9 : 11 }).group);
  } else if (kind === 'lawn') {
    // the White House south lawn: clipped hedges and roses under the windows, a fountain, old elms, the
    // Washington Monument beyond (floodlit at night)
    ground('grass', '#4e8438', 500, 400, 0, -200.6, 0, 0.5);
    for (const sx of [-1, 1]) { k.box(26, 0.9, 1.0, 0x2e5a2c, [sx * 16, Y + 0.45, -3.2]); for (let i = 0; i < 14; i++) k.add(new THREE.SphereGeometry(0.28, 6, 5), [0xd84a5a, 0xf0e8e0, 0xe8b0b8][i % 3], [sx * (4 + i * 1.8), Y + 1.0, -3.2 + (i % 2) * 0.3]); }
    for (let i = 0; i < 9; i++) k.add(new THREE.SphereGeometry(0.75, 8, 6), 0x2e5a2c, [-16 + i * 4, Y + 0.6, -7.5], null, [1, 0.9, 1]);
    ground(null, 0xc8c0a8, 3, 60, 0, -38, 0.04); k.cyl(7, 7, 0.5, 24, 0xd8d4c8, [0, Y + 0.25, -74]); k.cyl(6.4, 6.4, 0.1, 24, o.night ? 0x1a2a3a : 0x5a8aa8, [0, Y + 0.52, -74]); k.cyl(0.25, 0.5, 2.2, 8, 0xd8d4c8, [0, Y + 1.4, -74]);
    { const mon = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 8.4, 152, 4, 1), new THREE.MeshLambertMaterial({ color: 0xe8e4d8, emissive: o.night ? 0xb8b4a0 : 0x000000 })); mon.rotation.y = Math.PI / 4; mon.position.set(8, Y + 76, -640); out.add(mon); const tip = new THREE.Mesh(new THREE.ConeGeometry(4.6, 17, 4), mon.material); tip.rotation.y = Math.PI / 4; tip.position.set(8, Y + 160, -640); out.add(tip); }
    for (let i = 0; i < 26; i++) { const sx = i % 2 ? 1 : -1, x = sx * (24 + r() * 90), z = -14 - r() * 150; trees.push({ x, y: Y, z, s: 0.9 + r() * 0.6, yaw: r() * 6 }); }
    out.add(grove('deciduousTree', trees, { seed: o.seed + 8, detail: 'mid', variants: 4, height: 16 }).group);
    for (let i = 0; i < 40; i++) k.box(0.06, 2.2, 0.06, 0x1a1a1a, [-120 + i * 6, Y + 1.1, -190]); k.box(240, 0.06, 0.06, 0x1a1a1a, [0, Y + 2.1, -190]);
  } else if (kind === 'sea') {
    ground('concrete', '#a8a49a', 300, 16, 0, -8.6, 0, 0.5);
    const sea = ground(null, o.night ? 0x1a2a3a : 0x3a6a8a, 2000, 1400, 0, -716, -1.4); sea.material = new THREE.MeshPhongMaterial({ color: o.night ? 0x14222e : 0x3a6f92, shininess: 60, specular: 0x8aa0b0 });
    for (let i = 0; i < 14; i++) { k.cyl(0.22, 0.26, 1.0, 8, 0x2a2a2a, [-78 + i * 12, Y + 0.5, -15.6]); }
    for (let i = 0; i < 3; i++) { const x = -60 + i * 55 + r() * 10, z = -60 - i * 38, L = 34 + i * 8; k.box(L, 3.6, 6.5, [0x4a5258, 0x2a2e36, 0x6a2a22][i], [x, Y + 0.4, z]); k.box(L * 0.3, 4.4, 5, 0xe4e0d4, [x - L * 0.2, Y + 4.4, z]); k.cyl(0.9, 1.1, 4.4, 10, [0xb83a2a, 0xd8c060, 0x2a2a2a][i], [x - L * 0.2, Y + 8.6, z]); k.cyl(0.08, 0.1, 9, 5, 0x5a4a3a, [x + L * 0.25, Y + 6.5, z]); }
    for (let i = 0; i < 3; i++) lampPost(-48 + i * 48, -3.4);
  }
  // the far edge of the world: hills or roofs, well back, so the ground never just stops
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(900, 70), new THREE.MeshBasicMaterial({ map: horizon(kind, o), transparent: true, alphaTest: 0.5, fog: false })); hz.material.color.setScalar(dark); hz.position.set(0, Y + 27, kind === 'sea' ? -900 : -300); out.add(hz);
  for (const sx of [-1, 1]) { const w = hz.clone(); w.position.set(sx * 380, Y + 27, -120); w.rotation.y = -sx * Math.PI / 2.4; out.add(w); }
  for (const [m, list] of by) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.name = 'outlook_fronts'; out.add(mesh); }
  out.add(k.mesh(FLAT)); out.name = 'outlook_' + kind;
  g.add(out);
  return out;
}

// Rows of drawn building fronts for a street scene you stand in (not through a window): each item
// { style: flats | mill | house | office | shops, x, z, w, h, d, yaw, roof, pitch }. One mesh per style.
export function streetFronts(g, list, { night = false } = {}) {
  const by = new Map(), k = new Kit(), out = new THREE.Group(); out.name = 'street_fronts';
  for (const b of list) building(by, k, front(b.style, night, b.col), b.x, b.z, b.w, b.h, b.d, b.yaw || 0, b.roof ?? 0x4a4644, b.pitch || 0);
  for (const [m, geos] of by) out.add(new THREE.Mesh(mergeGeometries(geos), m));
  out.add(k.mesh(FLAT)); g.add(out); return out;
}
