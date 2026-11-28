// Things for a room's bare walls, so no wall in Era 3 is a blank slab: period wall pieces drawn on a
// canvas (one small draw call each, frame included) and a few standing pieces built into your Kit.
//   const A = wallArt('blackboard', { w: 4, h: 1.3 });  hang(group, A, { w: 12, d: 9 }, 's', 0, 1.9);
// kinds: blackboard (orbit sums), worldmap (tracking map with an orbit track), graph (plotted curves),
//        notice (cork board of pinned papers), clock, calendar, poster (a rocket cutaway), racks
//        (an equipment rack's front: tape reels, meters, lamps), sign (opts.text), photo (a framed
//        black-and-white launch photo), status (a go / no-go board)
import * as THREE from 'three';
import { canvasTex } from '../util.js';
import { rng } from '../shapes.js';

const frame = (c, w, h, col, t = 0.035) => { c.fillStyle = col; c.fillRect(0, 0, w, h); return Math.round(Math.min(w, h) * t) + 3; };
const DRAW = {
  blackboard(c, w, h, r) {
    const m = frame(c, w, h, '#6a4a2c'); c.fillStyle = '#243a30'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    c.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 40; i++) c.fillRect(m + r() * (w - 2 * m - 80), m + r() * (h - 2 * m - 10), 40 + r() * 120, 4 + r() * 10);
    c.strokeStyle = c.fillStyle = 'rgba(240,240,230,0.85)'; c.lineWidth = 2; c.font = `${Math.round(h * 0.085)}px Georgia, serif`;
    const L = ['r = a(1 − e²) / (1 + e cos θ)', 'v² = GM (2/r − 1/a)', 'T = 2π √(a³ / GM)', 'Δv = vₑ ln (m₀ / m₁)', 'φ = 28.5°   i = 32.5°', 'tan λ = cos i · tan u', 'h(p) = 161 km   h(a) = 261 km', 't(retro) = 04:32:40'];
    L.forEach((s, i) => c.fillText(s, m + w * 0.03 + (i % 2) * w * 0.42, m + h * 0.16 + Math.floor(i / 2) * h * 0.16));
    c.beginPath(); c.ellipse(w * 0.82, h * 0.72, w * 0.1, h * 0.16, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(w * 0.82, h * 0.72, h * 0.07, 0, 7); c.stroke();
    c.fillStyle = '#e8e4d8'; c.fillRect(w * 0.1, h - m - 5, w * 0.8, 5); c.fillRect(w * 0.2, h - m - 12, 26, 8); c.fillRect(w * 0.6, h - m - 11, 40, 7);
  },
  worldmap(c, w, h, r) {
    const m = frame(c, w, h, '#3a3a3a'); c.fillStyle = '#b8ccd4'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    const X = (lon) => m + (lon + 180) / 360 * (w - 2 * m), Y = (lat) => m + (90 - lat) / 180 * (h - 2 * m);
    c.fillStyle = '#c8bc94'; const land = [[-100, 45, 34, 22], [-60, -15, 18, 28], [20, 5, 22, 32], [15, 50, 18, 12], [90, 45, 48, 24], [135, -25, 16, 11], [-42, 72, 12, 8], [78, 20, 10, 10], [-155, 62, 12, 6]];
    for (const [lo, la, a, b] of land) { c.beginPath(); c.ellipse(X(lo), Y(la), a / 360 * w, b / 180 * h, 0, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(40,50,60,0.25)'; c.lineWidth = 1; for (let lo = -150; lo <= 150; lo += 30) { c.beginPath(); c.moveTo(X(lo), m); c.lineTo(X(lo), h - m); c.stroke(); } for (let la = -60; la <= 60; la += 30) { c.beginPath(); c.moveTo(m, Y(la)); c.lineTo(w - m, Y(la)); c.stroke(); }
    for (let k = 0; k < 3; k++) { c.strokeStyle = ['#b02a20', '#2a4a9a', '#2a7a3a'][k]; c.lineWidth = 2; c.beginPath(); for (let lo = -180; lo <= 180; lo += 4) { const y = Y(32.5 * Math.sin((lo + k * 24 + 80) * Math.PI / 180)); lo === -180 ? c.moveTo(X(lo), y) : c.lineTo(X(lo), y); } c.stroke(); }
    c.fillStyle = '#b02a20'; for (const [lo, la] of [[-80.6, 28.5], [-64.7, 32.3], [-15.6, 27.9], [8.5, 12], [39.2, -6.2], [115.9, -31.9], [136.9, -31.3], [-171.7, -2.8], [-159.7, 22], [-120.6, 34.6], [-110.9, 27.9], [-106.4, 32.4], [-97, 27.7]]) { c.beginPath(); c.arc(X(lo), Y(la), 4, 0, 7); c.fill(); }
    c.fillStyle = '#1a1a1a'; c.font = `bold ${Math.round(h * 0.06)}px sans-serif`; c.fillText('WORLDWIDE TRACKING NETWORK', m + 10, m + h * 0.08);
  },
  graph(c, w, h, r) {
    const m = frame(c, w, h, '#4a3a2a'); c.fillStyle = '#eef0e4'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    c.strokeStyle = 'rgba(60,120,90,0.35)'; c.lineWidth = 1; for (let x = m; x < w - m; x += 12) { c.beginPath(); c.moveTo(x, m); c.lineTo(x, h - m); c.stroke(); } for (let y = m; y < h - m; y += 12) { c.beginPath(); c.moveTo(m, y); c.lineTo(w - m, y); c.stroke(); }
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(m + 24, m + 12); c.lineTo(m + 24, h - m - 20); c.lineTo(w - m - 10, h - m - 20); c.stroke();
    const a = 0.4 + r() * 0.5, b = r() * 3;
    for (let k = 0; k < 2; k++) { c.strokeStyle = k ? '#2a4a9a' : '#b02a20'; c.beginPath(); for (let x = m + 24; x < w - m - 10; x += 3) { const u = (x - m - 24) / (w - 2 * m - 34), y = h - m - 20 - (h - 2 * m - 40) * (k ? u * u * a + 0.1 : 0.5 + 0.4 * Math.sin(u * 5 + b) * (1 - u * 0.3)); x === m + 24 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = '#1a1a1a'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(m + 40 + i * (w - 2 * m - 60) / 7, h - m - 30 - r() * (h - 2 * m - 60), 3, 0, 7); c.fill(); }
  },
  notice(c, w, h, r) {
    const m = frame(c, w, h, '#5a4028'); c.fillStyle = '#b08a58'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${30 + r() * 30},0.35)`; c.fillRect(m + r() * (w - 2 * m), m + r() * (h - 2 * m), 2, 2); }
    for (let i = 0; i < 9; i++) {
      const pw = w * (0.14 + r() * 0.12), ph = pw * (1.1 + r() * 0.4), x = m + 6 + r() * (w - 2 * m - pw - 12), y = m + 6 + r() * (h - 2 * m - ph - 12);
      c.save(); c.translate(x + pw / 2, y + ph / 2); c.rotate((r() - 0.5) * 0.14); c.fillStyle = ['#f4f0e4', '#eee6c8', '#e4ecf0', '#f0dcc8'][(r() * 4) | 0]; c.fillRect(-pw / 2, -ph / 2, pw, ph);
      c.fillStyle = 'rgba(30,30,40,0.55)'; for (let l = 0; l < 8; l++) c.fillRect(-pw / 2 + 5, -ph / 2 + 8 + l * (ph - 14) / 8, (pw - 10) * (0.5 + r() * 0.5), 2);
      c.fillStyle = ['#b02a20', '#2a4a9a', '#d8a020'][(r() * 3) | 0]; c.beginPath(); c.arc(0, -ph / 2 + 4, 3, 0, 7); c.fill(); c.restore();
    }
  },
  clock(c, w, h, r) {
    c.clearRect(0, 0, w, h); const R = w / 2; c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(R, R, R - 1, 0, 7); c.fill(); c.fillStyle = '#f4f0e4'; c.beginPath(); c.arc(R, R, R * 0.88, 0, 7); c.fill();
    c.fillStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.fillRect(R + Math.sin(a) * R * 0.74 - 2, R - Math.cos(a) * R * 0.74 - 2, 4, 4); }
    c.strokeStyle = '#1a1a1a'; c.lineCap = 'round'; const hh = 2 + r() * 8, mm = r() * 60;
    c.lineWidth = 5; c.beginPath(); c.moveTo(R, R); c.lineTo(R + Math.sin(hh * Math.PI / 6) * R * 0.45, R - Math.cos(hh * Math.PI / 6) * R * 0.45); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(R, R); c.lineTo(R + Math.sin(mm * Math.PI / 30) * R * 0.68, R - Math.cos(mm * Math.PI / 30) * R * 0.68); c.stroke();
  },
  calendar(c, w, h, r, o) {
    frame(c, w, h, '#e8e4d8', 0); c.fillStyle = '#9a2a20'; c.fillRect(0, 0, w, h * 0.22); c.fillStyle = '#f4f0e4'; c.font = `bold ${Math.round(h * 0.13)}px sans-serif`; c.textAlign = 'center'; c.fillText(o.text || 'FEBRUARY 1962', w / 2, h * 0.16);
    c.fillStyle = '#1a1a1a'; c.font = `${Math.round(h * 0.075)}px sans-serif`; for (let d = 1; d <= 28; d++) { const i = d + 3; c.fillText(String(d), (i % 7 + 0.5) * w / 7, h * 0.36 + Math.floor(i / 7) * h * 0.13); }
    c.strokeStyle = '#b02a20'; c.lineWidth = 3; c.beginPath(); c.arc((23 % 7 + 0.5) * w / 7, h * 0.33 + Math.floor(23 / 7) * h * 0.13, h * 0.055, 0, 7); c.stroke(); c.textAlign = 'left';
  },
  poster(c, w, h, r) {
    const m = frame(c, w, h, '#2a2a2a'); c.fillStyle = '#e8e2d0'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    const cx = w / 2, top = h * 0.14, bot = h * 0.86, bw = w * 0.11;
    c.fillStyle = '#d8dce0'; c.fillRect(cx - bw, top + h * 0.12, bw * 2, bot - top - h * 0.12); c.fillStyle = '#2a2a2e'; c.beginPath(); c.moveTo(cx - bw * 0.8, top + h * 0.12); c.lineTo(cx - bw * 0.3, top + h * 0.03); c.lineTo(cx + bw * 0.3, top + h * 0.03); c.lineTo(cx + bw * 0.8, top + h * 0.12); c.fill();
    c.fillStyle = '#b02a20'; c.fillRect(cx - 2, top - h * 0.05, 4, h * 0.08);
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.5; for (const u of [0.3, 0.45, 0.62, 0.8]) { const y = top + (bot - top) * u; c.beginPath(); c.moveTo(cx - bw, y); c.lineTo(cx + bw, y); c.stroke(); c.beginPath(); c.moveTo(cx + bw, y - 8); c.lineTo(w - m - w * 0.28, y - 8); c.stroke(); c.fillStyle = 'rgba(30,30,40,0.6)'; c.fillRect(w - m - w * 0.27, y - 11, w * 0.2, 2.5); c.fillRect(w - m - w * 0.27, y - 5, w * 0.14, 2.5); }
    c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(cx - bw, bot); c.lineTo(cx - bw * 1.6, bot + h * 0.05); c.lineTo(cx + bw * 1.6, bot + h * 0.05); c.lineTo(cx + bw, bot); c.fill();
    c.font = `bold ${Math.round(w * 0.085)}px sans-serif`; c.textAlign = 'center'; c.fillText('MERCURY–ATLAS', cx, m + h * 0.07); c.textAlign = 'left';
  },
  racks(c, w, h, r) {
    c.fillStyle = '#5c665c'; c.fillRect(0, 0, w, h); const n = Math.max(1, Math.round(w / h * 3.2)), cw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * cw; c.strokeStyle = '#2e342e'; c.lineWidth = 3; c.strokeRect(x + 2, 2, cw - 4, h - 4);
      let y = 8; while (y < h - 30) {
        const kind = (r() * 4) | 0, ph = h * (kind === 0 ? 0.24 : 0.12 + r() * 0.06); if (y + ph > h - 8) break;
        c.fillStyle = '#3c443c'; c.fillRect(x + 7, y, cw - 14, ph - 5);
        if (kind === 0) { for (const s of [0.3, 0.7]) { c.fillStyle = '#8a7a5a'; c.beginPath(); c.arc(x + cw * s, y + ph * 0.42, Math.min(cw * 0.17, ph * 0.36), 0, 7); c.fill(); c.fillStyle = '#d8d4c8'; c.beginPath(); c.arc(x + cw * s, y + ph * 0.42, Math.min(cw * 0.17, ph * 0.36) * 0.35, 0, 7); c.fill(); } }
        else if (kind === 1) { for (let j = 0; j < 3; j++) { c.fillStyle = '#e8e4d0'; c.beginPath(); c.arc(x + cw * (0.25 + j * 0.25), y + ph * 0.45, ph * 0.3, 0, 7); c.fill(); c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.5; const a = -1 + r() * 2; c.beginPath(); c.moveTo(x + cw * (0.25 + j * 0.25), y + ph * 0.6); c.lineTo(x + cw * (0.25 + j * 0.25) + Math.sin(a) * ph * 0.26, y + ph * 0.6 - Math.cos(a) * ph * 0.26); c.stroke(); } }
        else { for (let j = 0; j < 8; j++) for (let q = 0; q < 2; q++) { c.fillStyle = r() < 0.5 ? ['#ffb040', '#40d060', '#ff5040'][(r() * 3) | 0] : '#2a2e2a'; c.fillRect(x + 12 + j * (cw - 24) / 8, y + 6 + q * (ph - 16) / 2, 5, 5); } }
        y += ph;
      }
    }
  },
  sign(c, w, h, r, o) {
    const m = frame(c, w, h, o.frame || '#d8d8d8'); c.fillStyle = o.bg || '#1a4a3a'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    c.fillStyle = o.fg || '#f4ecd0'; c.textAlign = 'center'; c.textBaseline = 'middle'; const lines = String(o.text || '').split('\n'), fs = Math.min((h - 2 * m) / lines.length * 0.72, (w - 2 * m) / Math.max(...lines.map((s) => s.length)) * 1.5);
    c.font = `bold ${Math.round(fs)}px Georgia, serif`; lines.forEach((s, i) => c.fillText(s, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15)); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  },
  photo(c, w, h, r) {
    const m = frame(c, w, h, '#1e1e1e', 0.05); c.fillStyle = '#f0ece0'; c.fillRect(m, m, w - 2 * m, h - 2 * m); const p = m + Math.round(w * 0.05);
    const gr = c.createLinearGradient(0, p, 0, h - p); gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(0.7, '#b8b8b8'); gr.addColorStop(1, '#3a3a3a'); c.fillStyle = gr; c.fillRect(p, p, w - 2 * p, h - 2 * p);
    const x = w * (0.35 + r() * 0.3); c.fillStyle = '#e8e8e8'; c.fillRect(x - w * 0.02, h * 0.25, w * 0.04, h * 0.45); c.fillStyle = '#2a2a2a'; c.beginPath(); c.moveTo(x - w * 0.02, h * 0.25); c.lineTo(x, h * 0.17); c.lineTo(x + w * 0.02, h * 0.25); c.fill();
    c.fillStyle = 'rgba(250,250,250,0.85)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * w * 0.3, h * 0.72 + r() * h * 0.08, w * (0.03 + r() * 0.05), 0, 7); c.fill(); }
  },
  status(c, w, h, r, o) {
    const m = frame(c, w, h, '#2a2a2a'); c.fillStyle = '#1c2420'; c.fillRect(m, m, w - 2 * m, h - 2 * m);
    const rows = o.rows || ['RANGE SAFETY', 'PROPELLANTS', 'GUIDANCE', 'TELEMETRY', 'CAPSULE', 'RECOVERY', 'WEATHER'], rh = (h - 2 * m - h * 0.16) / rows.length;
    c.fillStyle = '#d8d4c0'; c.font = `bold ${Math.round(h * 0.09)}px sans-serif`; c.fillText(o.text || 'LAUNCH STATUS', m + 10, m + h * 0.11);
    c.font = `${Math.round(rh * 0.5)}px sans-serif`; rows.forEach((s, i) => { const y = m + h * 0.16 + i * rh; c.fillStyle = '#d8d4c0'; c.fillText(s, m + 10, y + rh * 0.65); c.fillStyle = r() < 0.85 ? '#40d060' : '#ffb040'; c.fillRect(w - m - w * 0.22, y + rh * 0.2, w * 0.18, rh * 0.6); c.fillStyle = '#0a140c'; c.fillText('GO', w - m - w * 0.17, y + rh * 0.67); });
  },
};

export function wallArt(kind, o = {}) {
  const { w = 1.2, h = 0.8, seed = 1, px = 384, lit = false } = o, r = rng(seed * 13 + kind.length);
  const round = kind === 'clock';
  const map = canvasTex(round ? 192 : px, round ? 192 : Math.max(32, Math.round(px * h / w)), (c, W, H) => DRAW[kind](c, W, H, r, o));
  const mat = new THREE[lit || kind === 'racks' ? 'MeshBasicMaterial' : 'MeshLambertMaterial']({ map, transparent: round, alphaTest: round ? 0.5 : 0 });
  if (lit || kind === 'racks') mat.color.setScalar(o.glow ?? 0.8);
  const m = new THREE.Mesh(round ? new THREE.CircleGeometry(w / 2, 24) : new THREE.PlaneGeometry(w, h), mat);
  m.userData.size = [w, round ? w : h];
  return m;
}

// Hang a wall piece (or anything facing +z) on a wall of a room w (x) by d (z) centred on the group:
// side 'n' (z = -d/2), 's', 'e' (x = +w/2), 'w'; at: metres along from the middle; y: its centre height.
export function hang(g, m, room, side, at, y, off = 0.085) {
  const { w, d } = room;
  if (side === 'n') { m.position.set(at, y, -d / 2 + off); m.rotation.y = 0; }
  else if (side === 's') { m.position.set(-at, y, d / 2 - off); m.rotation.y = Math.PI; }
  else if (side === 'e') { m.position.set(w / 2 - off, y, at); m.rotation.y = -Math.PI / 2; }
  else { m.position.set(-w / 2 + off, y, -at); m.rotation.y = Math.PI / 2; }
  g.add(m); return m;
}

// Standing pieces, into Kit k, backs to a wall. (x, z): centre; yaw: which way they face.
export function filingCabinets(k, x, z, yaw, n = 3, { col = 0x6a7468, h = 1.32 } = {}) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * 0.48, px = x + c * o, pz = z - s * o;
    k.box(0.46, h, 0.62, col, [px, h / 2, pz], [0, yaw, 0]);
    for (let j = 0; j < 4; j++) { const y = 0.06 + (j + 0.5) * (h - 0.1) / 4; k.box(0.42, (h - 0.1) / 4 - 0.03, 0.02, col, [px + s * 0.315, y, pz + c * 0.315], [0, yaw, 0], undefined, 1.12); k.box(0.14, 0.025, 0.03, 0xc8c8c0, [px + s * 0.335, y + 0.05, pz + c * 0.335], [0, yaw, 0]); k.box(0.1, 0.06, 0.012, 0xe8e4d4, [px + s * 0.328, y - 0.06, pz + c * 0.328], [0, yaw, 0]); }
  }
}
export function coatRack(k, x, z, { coats = [0x5a5040, 0x2a3a4a], hat = true } = {}) {
  k.cyl(0.025, 0.03, 1.75, 6, 0x3a2a1c, [x, 0.875, z]); k.cyl(0.26, 0.28, 0.04, 10, 0x3a2a1c, [x, 0.02, z]);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; k.cyl(0.012, 0.012, 0.2, 5, 0x3a2a1c, [x + Math.cos(a) * 0.08, 1.68, z + Math.sin(a) * 0.08], [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9]); }
  coats.forEach((col, i) => { const a = i * Math.PI / 2 + 0.4; k.cyl(0.07, 0.17, 0.95, 8, col, [x + Math.cos(a) * 0.17, 1.15, z + Math.sin(a) * 0.17], 0, [1, 1, 0.55]); });
  if (hat) { k.cyl(0.15, 0.15, 0.015, 12, 0x4a4238, [x, 1.76, z]); k.cyl(0.085, 0.095, 0.1, 10, 0x4a4238, [x, 1.81, z]); }
}
export function waterCooler(k, x, z) {
  k.box(0.34, 0.95, 0.34, 0xd8dcd8, [x, 0.475, z]); k.cyl(0.13, 0.15, 0.42, 12, 0x9ac8e0, [x, 1.17, z]); k.cyl(0.05, 0.13, 0.08, 10, 0x9ac8e0, [x, 1.42, z]);
  k.box(0.1, 0.05, 0.06, 0x8a8a8a, [x, 0.8, z + 0.19]);
}
export function extinguisher(k, x, y, z) { k.cyl(0.075, 0.075, 0.42, 10, 0xb02a20, [x, y, z]); k.cyl(0.03, 0.05, 0.08, 8, 0x2a2a2a, [x, y + 0.25, z]); k.box(0.16, 0.5, 0.02, 0xe8e4d8, [x, y, z]); }
// A bank of equipment racks along a wall: cabinets (into k) with lit fronts (returned as a mesh to add)
export function rackBank(k, x, z, yaw, n = 5, { h = 2.0, seed = 3 } = {}) {
  const W = n * 0.6, c = Math.cos(yaw), s = Math.sin(yaw);
  k.box(W, h, 0.6, 0x4c564c, [x, h / 2 + 0.06, z], [0, yaw, 0]); k.box(W + 0.04, 0.06, 0.64, 0x2a2e2a, [x, 0.03, z], [0, yaw, 0]);
  const f = wallArt('racks', { w: W - 0.04, h: h - 0.06, seed, px: 512 }); f.position.set(x + s * 0.305, h / 2 + 0.06, z + c * 0.305); f.rotation.y = yaw; return f;
}
