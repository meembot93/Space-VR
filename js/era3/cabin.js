// Inside the spacecraft. Every cabin is built round your eyes at (0, 1.6, 0), looking -z: you sit
// in the couch, the instrument panel close in front, the windows showing the real world outside
// (the pad, the sky turning black, the Earth: the chapter puts those in the same scene).
//
//   const C = cabin('apollo', { crew: [left, right] });  scene.add(C.group);
//   C.lights(on), C.panel (touchable spots: C.spot('abort'), ...), C.windows[i].dir (world look direction)
//
// The shells are lathed and painted (canvas textures) with window holes cut by alpha, so one
// mesh is the whole wall; panels are painted with dials, toggles and warning lights, and the
// toggle levers stand out in 3D (one instanced mesh) so they look real up close.
import * as THREE from 'three';
import { canvasTex } from '../util.js';
import { rng } from '../shapes.js';
import { loadE3, copy } from './craft.js';
import { Kit, FLAT } from '../kit.js';
import { cabinPiece, panelRelief, couchPiece, setPieces } from './cabinset.js';
import { makePerson, VIEW } from '../people.js';
import { sit, animate } from './folk.js';

const EYE = 1.6;
// a sitter's own origin (their feet when standing) for their eyes to come level with yours, hips on the seat pad
const SIT_Y = 0.36, SIT_Z = 0.03;

// ---------- Painted panels ----------
// Paints a panel into g (w×h px): blocks of dials, rows of toggles with labels, lit warning
// lights. Returns the toggle positions in 0..1 (u, v) for 3D levers, and named spots.
const WORDS = ['FUEL', 'OXID', 'CABIN', 'PRESS', 'O2 FLOW', 'H2O', 'BUS A', 'BUS B', 'SCE', 'SPS', 'RCS', 'GIMBAL', 'PITCH', 'YAW', 'ROLL', 'CMC', 'ABORT', 'TAPE', 'S BAND', 'VHF', 'LIGHTS', 'SUIT', 'ECS', 'DOCK', 'PYRO', 'SEQ', 'LOGIC', 'TEMP', 'AMPS', 'VOLTS', 'MAIN', 'BATT', 'GLY', 'ARM', 'SAFE', 'LES', 'CSM', 'ORDEAL', 'EDS', 'ELS', 'FDAI', 'RATE', 'ATT', 'MODE', 'UP TLM', 'SIG CND'];
const RU = ['ТОПЛИВО', 'ДАВЛ', 'КАБИНА', 'О2', 'ВЛАЖН', 'ТЕМП', 'СВЯЗЬ', 'СПУСК', 'ВКЛ', 'ВЫКЛ', 'РУЧН', 'АВТО', 'ОРИЕНТ', 'ТДУ'];
export function paintPanel(g, w, h, { seed = 1, base = '#3a3c3e', ink = '#e8e8e0', russian = false, dense = 1, lit = 0.12, gauges = 6, special = [] } = {}) {
  const r = rng(seed), words = russian ? RU : WORDS;
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // brushed metal grain + panel seams
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.025})`; g.fillRect(0, r() * h, w, 1); }
  const toggles = [], spots = {};
  // split into rectangular sub-panels
  const cols = 3 + Math.round(r() * 2 * dense), rows = 2 + Math.round(r() * dense);
  const cw = w / cols, rh = h / rows;
  let gaugeLeft = gauges;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const x0 = cx * cw + 6, y0 = cy * rh + 6, pw = cw - 12, ph = rh - 12;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0 + 2, y0 + 3, pw, ph);
    g.fillStyle = shade(base, -6 + r() * 10); g.fillRect(x0, y0, pw, ph);
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1.5; g.strokeRect(x0 + 0.5, y0 + 0.5, pw - 1, ph - 1);
    // screws at the corners
    for (const [sx, sy] of [[5, 5], [pw - 5, 5], [5, ph - 5], [pw - 5, ph - 5]]) { g.fillStyle = '#8a8c8e'; g.beginPath(); g.arc(x0 + sx, y0 + sy, 2.2, 0, 7); g.fill(); }
    // a title strip
    g.fillStyle = ink; g.font = `bold ${Math.max(8, rh * 0.07) | 0}px sans-serif`; g.textAlign = 'center';
    g.fillText(words[(r() * words.length) | 0], x0 + pw / 2, y0 + rh * 0.09);
    const kind = r();
    if (gaugeLeft > 0 && kind < 0.35) {
      gaugeLeft--;
      const n = pw > ph ? 2 : 1; for (let i = 0; i < n; i++) dial(g, x0 + pw * (i + 0.5) / n, y0 + ph * 0.55, Math.min(pw / n, ph) * 0.36, r, ink, words[(r() * words.length) | 0]);
    } else if (kind < 0.5) {
      // tape meters: vertical strips with a moving marker
      const n = 3 + (r() * 3 | 0);
      for (let i = 0; i < n; i++) {
        const tx = x0 + pw * (i + 0.6) / (n + 0.2), ty = y0 + ph * 0.18, th = ph * 0.7;
        g.fillStyle = '#111'; g.fillRect(tx - 6, ty, 12, th); g.fillStyle = '#ddd'; for (let k = 0; k < 10; k++) g.fillRect(tx - 6, ty + th * k / 10, 4, 1);
        g.fillStyle = '#f0c040'; g.fillRect(tx - 6, ty + th * (0.2 + r() * 0.6), 12, 3);
      }
    } else {
      // rows of toggles, each with a label, some with red guards, and a few lit lights
      const tr = Math.max(1, Math.round(ph / 60)), tc = Math.max(2, Math.round(pw / 34));
      for (let j = 0; j < tr; j++) for (let i = 0; i < tc; i++) {
        const tx = x0 + pw * (i + 0.5) / tc, ty = y0 + ph * (0.3 + 0.62 * (j + 0.5) / tr);
        g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(tx, ty, 5.5, 0, 7); g.fill();
        g.fillStyle = '#9a9c9e'; g.beginPath(); g.arc(tx, ty, 3.5, 0, 7); g.fill();
        if (r() < 0.12) { g.strokeStyle = '#c02818'; g.lineWidth = 2.5; g.strokeRect(tx - 9, ty - 11, 18, 22); }
        g.fillStyle = ink; g.font = `${Math.max(7, rh * 0.05) | 0}px sans-serif`; g.fillText(words[(r() * words.length) | 0], tx, ty - 10);
        toggles.push([tx / w, 1 - ty / h, r() < 0.5 ? 1 : -1]);
      }
      if (r() < 0.6) for (let i = 0; i < 4; i++) {
        const lx = x0 + 10 + i * 18, ly = y0 + ph - 14, on = r() < lit * 3;
        g.fillStyle = on ? (r() < 0.5 ? '#ff5030' : '#ffc030') : '#3a2a20'; g.fillRect(lx, ly, 14, 8);
      }
    }
  }
  // the named special parts (a big red abort handle, an event timer, a globe…): [{ name, u, v, s, kind }]
  for (const sp of special) {
    const x = sp.u * w, y = (1 - sp.v) * h, s = sp.s * h;
    if (sp.kind === 'timer') { g.fillStyle = '#080808'; g.fillRect(x - s, y - s * 0.3, s * 2, s * 0.6); g.fillStyle = '#ff7a30'; g.font = `bold ${s * 0.42 | 0}px monospace`; g.textAlign = 'center'; g.fillText(sp.text || '00:00', x, y + s * 0.15); }
    else if (sp.kind === 'light') { g.fillStyle = sp.col || '#ff3020'; g.fillRect(x - s, y - s * 0.4, s * 2, s * 0.8); g.fillStyle = '#200'; g.font = `bold ${s * 0.35 | 0}px sans-serif`; g.textAlign = 'center'; g.fillText(sp.text || '', x, y + s * 0.12); }
    else if (sp.kind === 'globe') { const gr = g.createRadialGradient(x - s * 0.3, y - s * 0.3, s * 0.1, x, y, s); gr.addColorStop(0, '#9ac8e8'); gr.addColorStop(1, '#1a3a5a'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = '#ccc'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(x, y, s * Math.abs(k) / 2.5, s, 0, 0, 7); g.stroke(); } }
    else if (sp.kind === 'fdai') { const gr = g.createLinearGradient(0, y - s, 0, y + s); gr.addColorStop(0, '#e8e8e8'); gr.addColorStop(0.5, '#e8e8e8'); gr.addColorStop(0.5, '#202020'); gr.addColorStop(1, '#202020'); g.fillStyle = '#111'; g.fillRect(x - s * 1.2, y - s * 1.2, s * 2.4, s * 2.4); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = '#f0a020'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - s * 0.5, y); g.lineTo(x + s * 0.5, y); g.stroke(); }
    else if (sp.kind === 'screen') { g.fillStyle = '#0a140c'; g.fillRect(x - s, y - s * 0.75, s * 2, s * 1.5); g.strokeStyle = '#555'; g.lineWidth = 4; g.strokeRect(x - s, y - s * 0.75, s * 2, s * 1.5); }
    spots[sp.name] = [sp.u, sp.v];
  }
  return { toggles, spots };
}
function dial(g, x, y, R, r, ink, word) {
  g.fillStyle = '#0c0c0c'; g.beginPath(); g.arc(x, y, R * 1.12, 0, 7); g.fill();
  g.fillStyle = '#181a1a'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  g.strokeStyle = ink; g.lineWidth = 1.2;
  for (let i = 0; i <= 20; i++) { const a = Math.PI * (0.75 + 1.5 * i / 20), l = i % 5 ? 0.12 : 0.22; g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92); g.lineTo(x + Math.cos(a) * R * (0.92 - l), y + Math.sin(a) * R * (0.92 - l)); g.stroke(); }
  g.strokeStyle = '#c03020'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, R * 0.85, Math.PI * 1.95, Math.PI * 2.25); g.stroke();
  const a = Math.PI * (0.75 + 1.5 * (0.2 + r() * 0.6));
  g.strokeStyle = '#f4f0e0'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); g.stroke();
  g.fillStyle = '#555'; g.beginPath(); g.arc(x, y, R * 0.1, 0, 7); g.fill();
  g.fillStyle = ink; g.font = `${Math.max(7, R * 0.22) | 0}px sans-serif`; g.textAlign = 'center'; g.fillText(word, x, y + R * 0.55);
  // glass glint
  g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.ellipse(x - R * 0.3, y - R * 0.4, R * 0.5, R * 0.25, -0.5, 0, 7); g.fill();
}
function shade(hex, d) { const n = parseInt(hex.slice(1), 16); const c = (s) => Math.max(0, Math.min(255, ((n >> s) & 255) + d)); return `rgb(${c(16)},${c(8)},${c(0)})`; }

// riveted console metal (the sides of a console: rolled edge, seams, rivets, cover plates, breakers); tiles
function consoleMetal(base, seed) {
  const r = rng(seed);
  const st = canvasTex(512, 512, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 3, 1); }
    const rivet = (x, y) => { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(x + 1, y + 1.5, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.28)'; g.beginPath(); g.arc(x - 0.5, y - 0.5, 2.3, 0, 7); g.fill(); };
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, 512, 10); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 10, 512, 4);
    for (let x = 16; x < 512; x += 32) { rivet(x, 26); rivet(x, 492); }
    for (const x of [0, 256]) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, 0, 3, 512); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x + 3, 0, 2, 512); for (let y = 48; y < 480; y += 36) { rivet(x + 16, y); rivet(x + 244, y); } }
    for (const x of [40, 296]) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 3, 84, 170, 90); g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x, 80, 170, 90); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(x, 80, 170, 90); for (const [bx, by] of [[8, 8], [162, 8], [8, 82], [162, 82]]) rivet(x + bx, 80 + by);
      for (let k = 0; k < 6; k++) { g.fillStyle = '#141414'; g.beginPath(); g.arc(x + 18 + k * 27, 250, 8, 0, 7); g.fill(); g.fillStyle = '#8f9193'; g.beginPath(); g.arc(x + 18 + k * 27, 249, 4.5, 0, 7); g.fill(); } }
  });
  st.wrapS = st.wrapT = THREE.RepeatWrapping; st.anisotropy = 8; return st;
}
// A flat (or curved) panel with painted face and 3D toggle levers. w, h metres; curve: radius of
// the arc it bends round (0 = flat). Returns { mesh, group, spots: { name: local Vector3 } }
export function panelMesh(w, h, opts = {}) {
  const PX = opts.photo ? 1536 : 1024, PY = Math.round(PX * h / w);
  let info;
  const tex = canvasTex(PX, PY, (g) => { info = paintPanel(g, PX, PY, opts); });
  tex.anisotropy = 8;
  const curve = opts.curve || 0;
  // outline: [[u, v], ...] round the face (flat panels): the face is cut to that shape and is the front of a
  // solid console body `depth` metres deep (riveted sides), so it reads as a built-in console, not a card
  let geo;
  if (opts.outline) {
    const sh = new THREE.Shape(opts.outline.map(([u, v]) => new THREE.Vector2((u - 0.5) * w, (v - 0.5) * h)));
    geo = new THREE.ShapeGeometry(sh); const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  } else geo = new THREE.PlaneGeometry(w, h, curve ? 24 : 1, 1);
  const bend = (x) => (curve ? [Math.sin(x / curve) * curve, curve - Math.cos(x / curve) * curve] : [x, 0]);
  if (curve) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const [bx, bz] = bend(p.getX(i)); p.setX(i, bx); p.setZ(i, bz); } geo.computeVertexNormals(); }
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.25, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.06 }));
  group.add(mesh);
  // opts.relief: the Blender-built face with real depth (same picture; bezels, knobs, levers stand out of it)
  const rel = opts.relief && panelRelief(opts.relief);
  if (rel) {
    // (a panel with solid hardware keeps its plain face under it: the hardware and its shadows carry the depth, and
    // the Blender face of the wide curved Apollo console did not sit on the console: it hung in front of it, hid
    // every solid part and filled the view, which is the "huge flat picture" of v116)
    if (!rel.hw) { mesh.geometry = rel.face; mesh.material.vertexColors = true; }
    // (Gemini, Apollo: the switch levers, their guards, the knobs and the dial bezels are solid parts in their own
    // colours, chrome and black, lit by the cabin's lamp)
    if (rel.hw) { const hm = new THREE.Mesh(rel.hw, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.36, envMapIntensity: 1.1 })); group.add(hm); group.userData.hw = hm; }
    if (rel.shadow) { const sm = new THREE.Mesh(rel.shadow, new THREE.MeshBasicMaterial({ color: 0x000000, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); sm.renderOrder = 1; group.add(sm); }
    if (rel.glass) { const gl = new THREE.Mesh(rel.glass, new THREE.MeshStandardMaterial({ color: 0xe8f0f4, transparent: true, opacity: 0.07, roughness: 0.08, metalness: 0, depthWrite: false })); gl.renderOrder = 2; group.add(gl); }
  }
  // a back box so it has depth
  const back = new THREE.Mesh(new THREE.BoxGeometry(w * 1.01, h * 1.01, 0.08), new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.8 }));
  back.position.z = -0.045 + (curve ? bend(0)[1] : 0); if (!curve && !opts.outline) group.add(back);
  if (opts.outline) {
    const D = opts.depth || 0.3, O = opts.outline, pos = [], uv = [], idx = []; let run = 0;
    for (let i = 0; i <= O.length; i++) { const [u, v] = O[i % O.length], [pu, pv] = O[(i + O.length - 1) % O.length]; if (i) run += Math.hypot((u - pu) * w, (v - pv) * h); const x = (u - 0.5) * w, y = (v - 0.5) * h; pos.push(x, y, 0, x * 1.04, y * 1.04, -D); uv.push(run / 0.5, 0, run / 0.5, D / 0.5); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals();
    group.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: consoleMetal(opts.skirtCol || opts.base || '#3a3c3e', (opts.seed || 1) + 900), roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })));
  }
  // the levers
  const T = info.toggles.slice(0, 260);
  if (T.length) {
    const lg = new THREE.CylinderGeometry(0.0022, 0.0028, 0.02, 5); lg.translate(0, 0.01, 0); lg.rotateX(Math.PI / 2);
    const lev = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: 0xd0d2d4, metalness: 0.8, roughness: 0.3 }), T.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1);
    T.forEach(([u, v, up], i) => { const x = (u - 0.5) * w, y = (v - 0.5) * h, [bx, bz] = bend(x); m.compose(new THREE.Vector3(bx, y, bz + 0.002), q.setFromEuler(e.set(up * 0.45, curve ? x / curve * -1 : 0, 0, 'YXZ')), s); lev.setMatrixAt(i, m); });
    group.add(lev);
  }
  // a real photo of the real panel (textures/panels/, credits in textures/panels/CREDITS.md). It is not pasted
  // on as a picture: the photo is cut to the panel's real outline and painted INTO the panel's own face, set in
  // a housing of the cabin's own metal (bevelled edge, bolts, a shadow where the instruments stand proud), so the
  // cabin's light falls on photo and housing alike. `frame: false` (Apollo) keeps the cut-out outline as the
  // panel's own edge instead. The painted face stays if the photo can't load, or with ?nophoto.
  if (opts.photo && !(typeof location !== 'undefined' && /[?&]nophoto/.test(location.search))) {
    const img = new Image();
    img.onload = () => {
      const g = tex.image.getContext('2d'), W = PX, H = PY;
      if (opts.frame === false) { g.clearRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H); mesh.material.alphaTest = 0.5; back.visible = false; }
      else {
        const base = opts.base || '#3a3c3e', r = rng((opts.seed || 1) + 400);
        g.fillStyle = base; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.035})`; g.fillRect(0, r() * H, W, 1); }
        const e = Math.round(W * 0.012);   // the housing's bevelled edge: light from above
        g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, W, e); g.fillRect(0, 0, e, H);
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, H - e, W, e); g.fillRect(W - e, 0, e, H);
        const m = Math.round(W * 0.03);
        for (const [x, y] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m], [W / 2, m * 0.8], [W / 2, H - m * 0.8]]) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(x + 1, y + 2, W * 0.007, 0, 7); g.fill(); g.fillStyle = '#9a9c9e'; g.beginPath(); g.arc(x, y, W * 0.006, 0, 7); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - W * 0.004, y); g.lineTo(x + W * 0.004, y); g.stroke(); }
        // the instruments stand a little proud of the housing: a soft shadow under their outline, then the photo
        const ix = W * 0.04, iy = H * 0.045;
        g.save(); g.shadowColor = 'rgba(0,0,0,0.75)'; g.shadowBlur = W * 0.018; g.shadowOffsetY = W * 0.006; g.drawImage(img, ix, iy, W - ix * 2, H - iy * 2); g.restore();
        g.drawImage(img, ix, iy, W - ix * 2, H - iy * 2);
      }
      // instruments the picture leaves an empty well for (opts.repaint: kinds) are painted back in
      if (opts.repaint) for (const sp of opts.special || []) if (opts.repaint.includes(sp.kind)) {
        const x = sp.u * W, y = (1 - sp.v) * H, s = sp.s * H;
        if (sp.kind === 'fdai') { const gr = g.createLinearGradient(0, y - s, 0, y + s); gr.addColorStop(0, '#dcdad0'); gr.addColorStop(0.5, '#dcdad0'); gr.addColorStop(0.5, '#1c1c1c'); gr.addColorStop(1, '#1c1c1c'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.strokeStyle = '#3a3c3e'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#f0a020'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - s * 0.55, y); g.lineTo(x - s * 0.15, y); g.moveTo(x + s * 0.15, y); g.lineTo(x + s * 0.55, y); g.stroke(); }
        else if (sp.kind === 'globe') { const gr = g.createRadialGradient(x - s * 0.3, y - s * 0.3, s * 0.1, x, y, s); gr.addColorStop(0, '#6aa8d8'); gr.addColorStop(1, '#12304e'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = '#4a7a3a'; for (const [dx, dy, rx, ry] of [[-0.3, -0.2, 0.3, 0.4], [0.35, 0.1, 0.28, 0.5], [-0.1, 0.55, 0.2, 0.2]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0.4, 0, 7); g.fill(); } g.strokeStyle = '#b8a060'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke(); }
      }
      tex.needsUpdate = true;
      for (const c of group.children) if (c.isInstancedMesh) c.visible = false;   // the photo has its own switches
    };
    img.src = `textures/panels/${opts.photo}`;
  }
  const spots = {};
  for (const [k, [u, v]] of Object.entries(info.spots)) { const x = (u - 0.5) * w, [bx, bz] = bend(x); spots[k] = new THREE.Vector3(bx, (v - 0.5) * h, bz + 0.01); }
  // a place on the panel's face: u, v 0..1 across and up; returns { pos, ry } (ry: the face's turn there)
  const at = (u, v, lift = 0.01) => { const x = (u - 0.5) * w, [bx, bz] = bend(x); return { pos: new THREE.Vector3(bx, (v - 0.5) * h, bz + lift), ry: curve ? -x / curve : 0 }; };
  // The attitude ball ("8-ball"): a real ball turning in its housing behind a glass, not a painted disc
  if (rel?.hw) for (const sp of opts.special || []) if (sp.kind === 'fdai') {
    const r = sp.s * w * 0.4, R = r / 0.835, A = at(sp.u, sp.v, 0), B = new THREE.Group(); B.position.copy(A.pos); B.rotation.y = A.ry; group.add(B);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshStandardMaterial({ map: ballTex(), roughness: 0.55, metalness: 0.05 })); ball.position.z = -R * 0.55; B.add(ball);
    const t0 = Math.random() * 20; ball.onBeforeRender = () => { const t = performance.now() / 1000 + t0; ball.rotation.set(Math.sin(t * 0.21) * 0.18 + (ball.userData.pitch || 0), Math.sin(t * 0.13) * 0.3 + (ball.userData.yaw || 0), Math.sin(t * 0.17) * 0.12 + (ball.userData.roll || 0)); };
    const dark = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.45, metalness: 0.5 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, r * 0.11, 10, 44), dark); ring.position.z = r * 0.1; B.add(ring);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.28, R * 0.42, 36, 1, true), dark); cup.rotation.x = Math.PI / 2; cup.position.z = R * 0.0; B.add(cup);
    const lip = new THREE.Mesh(new THREE.RingGeometry(r * 1.0, r * 1.2, 36), dark); lip.position.z = R * 0.21; B.add(lip);
    const or = new THREE.MeshBasicMaterial({ color: 0xf0a020, toneMapped: false });
    for (const sx of [-1, 1]) { const wg = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, r * 0.05, r * 0.02), or); wg.position.set(sx * r * 0.42, 0, R * 0.47); B.add(wg); }
    const dot = new THREE.Mesh(new THREE.BoxGeometry(r * 0.07, r * 0.07, r * 0.02), or); dot.position.z = R * 0.47; B.add(dot);
    const gl = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 36), new THREE.MeshStandardMaterial({ color: 0xe8f0f4, transparent: true, opacity: 0.1, roughness: 0.05, depthWrite: false })); gl.position.z = R * 0.5; gl.renderOrder = 2; B.add(gl);
    (group.userData.balls ||= []).push(ball);
  }
  // The console the panel is part of. A panel on its own is a card hanging in the cabin; the real ones are the
  // face of a console that runs out to the hull: side consoles sweeping back from its edges, an apron below, a
  // glare shield above. skirt: { side: [out, back], bottom: [out, back], top: [out, back] } in metres (out = away
  // from the panel's middle, back = away from you); each band ends beyond the hull, so the hull closes it.
  if (opts.skirt) {
    const K = opts.skirt, N = 16, ring = [];   // ring: [point on the panel's edge, way out, way back]
    const edge = (x, y, dx, dy, o) => { const [bx, bz] = bend(x); ring.push([new THREE.Vector3(bx, y, bz), new THREE.Vector3(dx * o[0], dy * o[0], -o[1])]); };
    const S0 = K.side || [0.4, 0.3], B0 = K.bottom || S0, T0 = K.top;
    for (let i = 0; i <= 4; i++) edge(-w / 2, h / 2 - h * i / 4, -1, 0, S0);
    for (let i = 0; i <= N; i++) edge(-w / 2 + w * i / N, -h / 2, 0, -1, B0);
    for (let i = 0; i <= 4; i++) edge(w / 2, -h / 2 + h * i / 4, 1, 0, S0);
    if (T0) for (let i = 0; i <= N; i++) edge(w / 2 - w * i / N, h / 2, 0, 1, T0);
    if (T0) ring.push(ring[0]);
    const pos = [], uv = [], idx = []; let run = 0;
    ring.forEach(([p, d], i) => { if (i) run += p.distanceTo(ring[i - 1][0]) + (p.distanceTo(ring[i - 1][0]) < 1e-6 ? 0.12 : 0); const q = p.clone().add(d); pos.push(p.x, p.y, p.z - 0.004, q.x, q.y, q.z); uv.push(run / 0.5, 0, run / 0.5, 1); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals();
    const st = consoleMetal(opts.skirtCol || opts.base || '#3a3c3e', (opts.seed || 1) + 900);
    const sk = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: st, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide }));
    group.add(sk);
    // a cut-out console (frame: false) gets the same metal behind it, so its notches show structure, not the far wall
    if (opts.frame === false) { const bk = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: st, roughness: 0.75, metalness: 0.15, side: THREE.DoubleSide })); bk.position.z = -0.012; group.add(bk); }
  }
  return { group, mesh, spots, tex, at };
}

// A row of real push buttons along the bottom of a panel: square lit caps that dip and light when
// pressed (again: off). Returns [{ mesh, on, press() }]; call pushUpdate(buttons, dt) each frame.
const CAPS = [0xffb030, 0x40d060, 0xf0f0e8, 0xff4030, 0x50a0ff, 0xffb030, 0x40d060];
function pushButtons(P, n, u0, u1, v) {
  const out = [], geo = new THREE.BoxGeometry(0.026, 0.026, 0.009), bezel = new THREE.BoxGeometry(P.at(u0, v).pos.distanceTo(P.at(u0 + (u1 - u0) / (n - 1), v).pos) + 0.004, 0.04, 0.008),   // (the bezels join into one dark strip)
    bm = new THREE.MeshStandardMaterial({ color: 0x1c1e20, roughness: 0.6, metalness: 0.4 });
  for (let i = 0; i < n; i++) {
    const { pos, ry } = P.at(u0 + (u1 - u0) * i / (n - 1), v, 0.004), col = CAPS[i % CAPS.length];
    const holder = new THREE.Group(); holder.position.copy(pos); holder.rotation.y = ry; P.group.add(holder);
    holder.add(new THREE.Mesh(bezel, bm));
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.22).lerp(new THREE.Color(0x3a3a38), 0.5), roughness: 0.5, emissive: col, emissiveIntensity: 0.03 })); m.position.z = 0.008; holder.add(m);
    const B = { mesh: m, on: false, down: 0, press() { B.down = 1; B.on = !B.on; } }; out.push(B);
  }
  return out;
}
function pushUpdate(buttons, dt) { for (const B of buttons) { B.down = Math.max(0, B.down - dt * 3); B.mesh.position.z = 0.008 - Math.min(1, B.down * 2) * 0.005 - (B.on ? 0.002 : 0); B.mesh.material.emissiveIntensity = B.on ? 0.9 : 0.03; } }

// ---------- Shells ----------
// A lathed wall round the z axis (profile [radius, z] from back to front), painted: padding,
// rivets, cable runs, stowage bags; holes where the windows are (alpha). wins: [{ ang (deg round
// from up, clockwise seen from behind), z, w, h (metres), round }]
function shell(profile, wins, { col = '#c8c6c0', seed = 3, quilt = true, russian = false, cables = true, lockers = 26 } = {}) {
  const pts = profile.map(([r, z]) => new THREE.Vector2(r, z));
  const geo = new THREE.LatheGeometry(pts, 64); geo.rotateX(Math.PI / 2);   // the lathe's axis (y) becomes z
  // the lathe's texture v steps evenly per profile point; u = 0.5 - angle/360 (0 = down)
  const NP = pts.length;
  const W = 2048, H = 1024, r = rng(seed);
  const circ = (rad) => 2 * Math.PI * rad;
  // The wall is painted twice: its colours, and its relief (ribs, rivets, boxes and padding stand out, seams sit
  // in), which the cabin's light then picks out. A ball (Vostok, Soyuz) is lined with quilted padding; a capsule
  // shows its metal skin: stringers and ring frames with rivet rows, equipment boxes, cable bundles in clamps.
  // (No lettering on the wall: the wall's texture stretches with the hull's shape and words came out giant.)
  const hgt = document.createElement('canvas'); hgt.width = W / 2; hgt.height = H / 2;
  const hg = hgt.getContext('2d'); hg.scale(0.5, 0.5); hg.fillStyle = '#808080'; hg.fillRect(0, 0, W, H);
  const lift = (v) => `rgb(${v},${v},${v})`;
  const tex = canvasTex(W, H, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    // worn paint: soft lighter and darker patches, fine grain
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, R = 40 + r() * 160, gr = g.createRadialGradient(x, y, 0, x, y, R), c = r() < 0.5 ? '255,255,255' : '0,0,0'; gr.addColorStop(0, `rgba(${c},${0.03 + r() * 0.05})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.fillRect(r() * W, r() * H, 2, 2); }
    if (!cables) {
      // quilted padding: diamonds with a stitched seam, each pad swelling a little
      const D = 128;
      for (let y = 0; y < H + D; y += D) for (let x = 0; x < W + D; x += D) { const ox = (Math.round(y / D) % 2) * D / 2, cx = x + ox, gr = hg.createRadialGradient(cx, y, 0, cx, y, D * 0.62); gr.addColorStop(0, lift(168)); gr.addColorStop(1, lift(104)); hg.fillStyle = gr; hg.beginPath(); hg.moveTo(cx, y - D / 2); hg.lineTo(cx + D / 2, y); hg.lineTo(cx, y + D / 2); hg.lineTo(cx - D / 2, y); hg.fill();
        const g2 = g.createRadialGradient(cx - 8, y - 10, 0, cx, y, D * 0.6); g2.addColorStop(0, 'rgba(255,255,255,0.07)'); g2.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = g2; g.fillRect(cx - D / 2, y - D / 2, D, D); }
      hg.strokeStyle = lift(70); hg.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 6; for (let k = -H; k < W + H; k += D) for (const c of [g, hg]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + H, H); c.stroke(); c.beginPath(); c.moveTo(k + H, 0); c.lineTo(k, H); c.stroke(); }
      g.strokeStyle = 'rgba(60,54,44,0.5)'; g.lineWidth = 2; g.setLineDash([9, 7]);
      for (let k = -H; k < W + H; k += D) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.stroke(); g.beginPath(); g.moveTo(k + H, 0); g.lineTo(k, H); g.stroke(); }
      g.setLineDash([]);
    } else {
      // the metal skin: stringers run fore and aft, ring frames go round, rivets both sides of each
      const rib = (x, y, w, h) => { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + 2, y + 4, w, h); g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x, y, w, Math.max(2, h * 0.2)); g.fillRect(x, y, Math.max(2, w * 0.2), h); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, y + h - 2, w, 2); g.fillRect(x + w - 2, y, 2, h); hg.fillStyle = lift(200); hg.fillRect(x, y, w, h); };
      const rivet = (x, y) => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x + 1, y + 1.5, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(x - 0.5, y - 0.5, 2.2, 0, 7); g.fill(); hg.fillStyle = lift(235); hg.beginPath(); hg.arc(x, y, 3, 0, 7); hg.fill(); };
      const NS = 16, NF = Math.max(4, NP + 1);
      for (let i = 0; i < NS; i++) { const x = (i + 0.5) * W / NS - 7; rib(x, 0, 14, H); for (let y = 12; y < H; y += 26) { rivet(x - 8, y); rivet(x + 22, y); } }
      for (let j = 1; j < NF; j++) { const y = j * H / NF - 8; rib(0, y, W, 16); for (let x = 10; x < W; x += 24) { rivet(x, y - 8); rivet(x, y + 24); } }
      // skin panel seams between the ribs
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5; hg.strokeStyle = lift(96); hg.lineWidth = 2;
      for (let i = 0; i < NS; i += 2) { const x = i * W / NS; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x, H); hg.stroke(); }
    }
    // equipment boxes bolted to the wall: a cast shadow, a lit top edge, bolts, a small blank placard
    for (let i = 0; i < lockers; i++) {
      const w = 70 + r() * 150, h = 44 + r() * 80, x = r() * (W - w), y = r() * (H - h), dark = r() < 0.55;
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 5, y + 8, w, h);
      const gr = g.createLinearGradient(0, y, 0, y + h); if (dark) { gr.addColorStop(0, '#5c6064'); gr.addColorStop(1, '#3a3d40'); } else { gr.addColorStop(0, '#d2cdbd'); gr.addColorStop(1, '#a8a394'); }
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y, w, 3); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + h - 3, w, 3);
      hg.fillStyle = lift(225); hg.fillRect(x, y, w, h);
      for (const [bx, by] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) { g.fillStyle = '#1c1c1c'; g.beginPath(); g.arc(x + bx, y + by, 3, 0, 7); g.fill(); g.fillStyle = '#a8aaac'; g.beginPath(); g.arc(x + bx - 0.5, y + by - 0.5, 2, 0, 7); g.fill(); }
      if (r() < 0.6) { g.fillStyle = dark ? '#c8c2a8' : '#2c2e30'; g.fillRect(x + w * 0.2, y + h * 0.22, w * 0.42, Math.min(12, h * 0.2)); }
      if (r() < 0.4) { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x + w * 0.78, y + h * 0.62, Math.min(9, h * 0.18), 0, 7); g.fill(); g.fillStyle = '#8a8c8e'; g.beginPath(); g.arc(x + w * 0.78, y + h * 0.62, Math.min(5, h * 0.1), 0, 7); g.fill(); }
    }
    // cable bundles held in clamps
    if (cables) for (let i = 0; i < 5; i++) {
      const y = r() * H, a = (r() - 0.5) * 80, b2 = (r() - 0.5) * 80, c = (r() - 0.5) * 30, n = 2 + (r() * 2 | 0);
      const path = (ctx, dy) => { ctx.beginPath(); ctx.moveTo(0, y + dy); ctx.bezierCurveTo(W * 0.3, y + a + dy, W * 0.6, y + b2 + dy, W, y + c + dy); ctx.stroke(); };
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = n * 3.5 + 2; path(g, 4);
      for (let k = 0; k < n; k++) { const v = 34 + r() * 40; g.strokeStyle = `rgb(${v},${v},${v + 4})`; g.lineWidth = 3; path(g, (k - (n - 1) / 2) * 3.5); g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 0.8; path(g, (k - (n - 1) / 2) * 3.5 - 1); }
      hg.strokeStyle = lift(215); hg.lineWidth = n * 3.5; path(hg, 0);
    }
    // scuffs and scratches from use
    for (let i = 0; i < 220; i++) { const x = r() * W, y = r() * H, a = r() * 6.3, l = 6 + r() * 30; g.strokeStyle = `rgba(${r() < 0.6 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.1})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    // the window holes (alpha 0) with a dark frame round each
    for (const wn of wins) {
      const z = wn.z; let i = 1; while (i < profile.length - 1 && !((profile[i - 1][1] - z) * (profile[i][1] - z) <= 0)) i++;
      const t = (z - profile[i - 1][1]) / ((profile[i][1] - profile[i - 1][1]) || 1), rad = profile[i - 1][0] + (profile[i][0] - profile[i - 1][0]) * t;
      const v = (i - 1 + t) / (NP - 1), seg = pts[i].distanceTo(pts[i - 1]);
      wn.rad = rad;
      if (wn.cut) continue;   // (cut as a true circle in the wall itself, below)
      const u = (((0.5 - wn.ang / 360) % 1) + 1) % 1, pw = wn.w / circ(rad) * W, ph = wn.h / seg * H / (NP - 1);
      for (const du of [-1, 0, 1]) {
        const cx = (u + du) * W, cy = (1 - v) * H;
        // a pressed metal window frame: dark gasket inside, a lit outer edge, a ring of rivets
        g.fillStyle = 'rgba(0,0,0,0.4)'; shape(g, cx + 3, cy + 6, pw * 1.42, ph * 1.42, wn.round); g.fill();
        g.fillStyle = '#7c8084'; shape(g, cx, cy, pw * 1.4, ph * 1.4, wn.round); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 3; shape(g, cx, cy - 1, pw * 1.38, ph * 1.38, wn.round); g.stroke();
        hg.fillStyle = lift(235); shape(hg, cx, cy, pw * 1.4, ph * 1.4, wn.round); hg.fill();
        { const n = Math.max(14, Math.round((pw + ph) / 22)); for (let k = 0; k < n; k++) { const a = k / n * 6.2832; let ex = Math.cos(a), ey = Math.sin(a); if (!wn.round) { const m = Math.max(Math.abs(ex), Math.abs(ey)); ex /= m; ey /= m; } const rx2 = cx + ex * pw * 0.625, ry2 = cy + ey * ph * 0.625; g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.arc(rx2 + 1, ry2 + 1.5, 3.6, 0, 7); g.fill(); g.fillStyle = '#c4c8cc'; g.beginPath(); g.arc(rx2 - 0.5, ry2 - 0.5, 2.6, 0, 7); g.fill(); } }
        g.fillStyle = '#1c1d1f'; shape(g, cx, cy, pw * 1.14, ph * 1.14, wn.round); g.fill();
        g.globalCompositeOperation = 'destination-out'; shape(g, cx, cy, pw, ph, wn.round); g.fill(); g.globalCompositeOperation = 'source-over';
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(hgt); bump.wrapS = THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: cables ? 0.72 : 0.95, metalness: cables ? 0.12 : 0, bumpMap: bump, bumpScale: 1.6 });
  // round windows marked `cut` are cut out of the wall itself, so they stay true circles anywhere on a ball
  const cuts = wins.filter((w) => w.cut).map((w) => { const p = winDir(w); return new THREE.Vector4(p.x, p.y, p.z, w.w / 2); });
  if (cuts.length) {
    while (cuts.length < 4) cuts.push(new THREE.Vector4(0, 0, 0, 0));
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uWin = { value: cuts };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWallPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWallPos = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWallPos; uniform vec4 uWin[4];')
        .replace('#include <map_fragment>', 'float wd = 9.0; for (int i = 0; i < 4; i++) { if (uWin[i].w > 0.0) wd = min(wd, distance(vWallPos, uWin[i].xyz) / uWin[i].w); }\nif (wd < 1.0) discard;\n#include <map_fragment>\nif (wd < 1.22) diffuseColor.rgb = vec3(0.1, 0.11, 0.11);');
    };
    mat.customProgramCacheKey = () => 'wallcut';
  }
  const m = new THREE.Mesh(geo, mat);
  return m;
}
function shape(g, cx, cy, w, h, round) {
  g.beginPath();
  if (round) g.ellipse(cx, cy, w / 2, h / 2, 0, 0, 7);
  else { const rr = Math.min(w, h) * 0.18; g.roundRect(cx - w / 2, cy - h / 2, w, h, rr); }
}
// The look direction (cabin space) through a window
function winDir(wn) { const a = wn.ang * Math.PI / 180; return new THREE.Vector3(Math.sin(a), Math.cos(a), 0).multiplyScalar(wn.rad).add(new THREE.Vector3(0, 0, wn.z)); }

// glass in a window: faint tint and reflections (so you feel it's there)
function glass(wn, axisY) {
  const g = new THREE.Mesh(wn.round ? new THREE.CircleGeometry(0.5, 24) : new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x88aacc, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }));
  g.scale.set(wn.w * 1.05, wn.h * 1.05, 1);
  const p = winDir(wn); g.position.copy(p).multiplyScalar(0.985); g.position.y += axisY;
  if (wn.cut) { const c = new THREE.Vector3(0, 0, wn.cz ?? 0), v = p.clone().sub(c), R = v.length(); g.position.copy(c).addScaledVector(v, Math.sqrt(Math.max(0.01, R * R - wn.w * wn.w * 0.3025)) / R - 0.012); g.position.y += axisY; g.lookAt(new THREE.Vector3(0, axisY, wn.cz ?? 0)); return g; }   // (set in by the ball's curve, so the rim stands proud of the wall)   // on a ball: square to its middle
  g.lookAt(new THREE.Vector3(0, axisY, wn.z)); return g;
}

// a metal rim with bolts round a window (set on its glass)
const RIM = new THREE.MeshStandardMaterial({ color: 0x70787a, roughness: 0.5, metalness: 0.7 });
function windowRim(gl, wn) {
  const g = new THREE.Group(); g.position.copy(gl.position); g.quaternion.copy(gl.quaternion);
  const r = wn.w / 2 * 1.1; g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.026, 8, 48), RIM));
  const n = Math.round(r * 40); for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), RIM); b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.022); g.add(b); }
  // two brass clamps low on a big window's rim
  if (wn.w > 0.6) for (const a of [-2.0, -1.14]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), BRASS); c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.03); c.rotation.z = a + Math.PI / 2; g.add(c); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), RIM); b.rotation.x = Math.PI / 2; b.position.copy(c.position); b.position.z = 0.05; g.add(b); }
  return g;
}
const BRASS = new THREE.MeshStandardMaterial({ color: 0x9a8448, roughness: 0.45, metalness: 0.7 });
// What Vostok has round you: the glare shield under the big window, the hand controller, the radio,
// the TV camera that watches the pilot, lamps, cable runs, and the code keypad on the panel.
// Returns { keys: [{ n, mesh, press() }], keyLamp, update(dt) }.
function vostokFittings(inner, P) {
  const k = new Kit(), dark = 0x2a3030, grey = 0x6a7474;
  // the hood the panel sits in: a cast shroud up both sides and over the top, deep enough to shade the dials,
  // with a rolled lip, and a back plate that closes it to the panel
  { const w = 0.52, h = 0.406, rx = 0.435, top = h / 2 + 0.035, bot = -h / 2 - 0.03, cr = 0.12, line = [[-rx, bot]];
    for (let i = 0; i <= 8; i++) { const a = Math.PI - (Math.PI / 2) * i / 8; line.push([-rx + cr + Math.cos(a) * cr, top - cr + Math.sin(a) * cr]); }
    for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 - (Math.PI / 2) * i / 8; line.push([rx - cr + Math.cos(a) * cr, top - cr + Math.sin(a) * cr]); }
    line.push([rx, bot]);
    const pos = [], idx = [], lip = [];
    line.forEach(([x, y], i) => { const ox = x * 1.07, oy = y * 1.06 + 0.005; pos.push(x, y, -0.03, ox, oy, 0.11); lip.push(new THREE.Vector3(ox, oy, 0.11)); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
    const hm = new THREE.MeshStandardMaterial({ color: 0x3e4644, roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide });
    P.group.add(new THREE.Mesh(hg, hm));
    P.group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lip), 60, 0.014, 6), new THREE.MeshStandardMaterial({ color: 0x596260, roughness: 0.7, metalness: 0.2 })));
    const bp = new THREE.Mesh(new THREE.BoxGeometry(rx * 2, top - bot, 0.02), new THREE.MeshStandardMaterial({ color: 0x3c4443, roughness: 0.9 })); bp.position.set(0, (top + bot) / 2, -0.035); P.group.add(bp); }
  // the hand controller by your right hand: a black grip on a stalk
  k.cyl(0.05, 0.06, 0.04, 12, grey, [0.36, EYE - 0.57, -0.3]); k.cyl(0.012, 0.012, 0.13, 8, 0x9a9c9e, [0.36, EYE - 0.5, -0.3]); k.cyl(0.022, 0.018, 0.1, 10, 0x1a1a1a, [0.36, EYE - 0.4, -0.3]); k.ball(0.014, 1, 0xc02818, [0.36, EYE - 0.345, -0.3]);
  // the radio set at your left: a grey box with a dial, knobs and a speaker grille
  k.box(0.26, 0.2, 0.12, grey, [-0.6, EYE - 0.52, -0.5], [0, 0.95, 0]); k.box(0.12, 0.08, 0.005, 0x1a1a1a, [-0.548, EYE - 0.49, -0.455], [0, 0.95, 0]);
  for (let i = 0; i < 3; i++) k.cyl(0.016, 0.016, 0.03, 10, 0x1a1a1a, [-0.565 + i * 0.035, EYE - 0.58, -0.475 - i * 0.05], [0, 0.95, Math.PI / 2]);
  // the TV camera that watches the pilot, up on the right
  k.box(0.1, 0.1, 0.18, 0x4a5252, [0.5, EYE + 0.42, -0.5], [0.5, -0.7, 0]); k.cyl(0.035, 0.04, 0.06, 12, 0x1a1a1a, [0.455, EYE + 0.365, -0.425], [0.5 + Math.PI / 2, -0.7, 0]);
  // two little lamps, and bundled cables running round the wall
  for (const sx of [-1, 1]) { k.cyl(0.035, 0.05, 0.05, 10, 0xd8d0b0, [sx * 0.42, EYE + 0.52, -0.3]); k.box(0.02, 0.1, 0.02, grey, [sx * 0.42, EYE + 0.6, -0.3]); }
  for (const [a0, a1, zz, col] of [[2.2, 3.6, 0.3, 0x3a3e44], [-0.6, 0.9, 0.42, 0x4a4238], [3.7, 5.4, 0.36, 0x2a2e30], [3.3, 4.0, -0.62, 0x4a4238]]) { const pts = []; for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10, rr = Math.sqrt(Math.max(0.01, 1.11 * 1.11 - (zz - 0.25) * (zz - 0.25))); pts.push([Math.sin(a) * rr, EYE - 0.1 + Math.cos(a) * rr, zz + Math.sin(i) * 0.02]); } k.tube(pts, 0.014, col, 5); }
  // a ship's clock up on the left, the food locker and a strapped bag on the right, hand-holds
  k.cyl(0.07, 0.07, 0.04, 20, 0x2a2e30, [-0.5, EYE + 0.34, -0.62], [1.1, 0.6, 0]); k.cyl(0.058, 0.058, 0.045, 20, 0xe8e4d4, [-0.5, EYE + 0.34, -0.62], [1.1, 0.6, 0]);
  k.box(0.3, 0.2, 0.14, 0x8a9a8a, [0.74, EYE - 0.35, -0.2], [0, -1.1, 0]); k.box(0.31, 0.03, 0.15, 0x5a665a, [0.74, EYE - 0.3, -0.2], [0, -1.1, 0]); k.box(0.31, 0.03, 0.15, 0x5a665a, [0.74, EYE - 0.4, -0.2], [0, -1.1, 0]);
  k.box(0.24, 0.3, 0.1, 0xb8b09a, [-0.82, EYE - 0.3, 0.3], [0, 1.4, 0.1]); for (const dy of [-0.08, 0.08]) k.box(0.25, 0.025, 0.11, 0x4a4a42, [-0.82, EYE - 0.3 + dy, 0.3], [0, 1.4, 0.1]);
  for (const [x, y, z] of [[-0.3, EYE + 0.78, -0.35], [0.3, EYE + 0.78, -0.35]]) k.tube([[x - 0.07, y, z], [x - 0.07, y - 0.05, z], [x + 0.07, y - 0.05, z], [x + 0.07, y, z]], 0.01, 0xc8c8c0, 5);
  inner.add(k.mesh(FLAT));
  // the code keypad on the panel's right: six square keys, numbered, that push in
  const keys = [], plate = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.155, 0.012), new THREE.MeshStandardMaterial({ color: 0x23282a, roughness: 0.7 })); plate.position.set(0.3, -0.045, 0.008); P.group.add(plate);
  for (let i = 0; i < 6; i++) {
    const n = i + 1, tex = canvasTex(64, 64, (g) => { g.fillStyle = '#d8d4c4'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#6a665a'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 60); g.fillStyle = '#1a1a1a'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.fillText(String(n), 32, 48); });
    const side = new THREE.MeshStandardMaterial({ color: 0x9a968a, roughness: 0.6 }), top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0xffc060, emissiveMap: tex, emissiveIntensity: 0 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.022), [side, side, side, side, top, side]);
    m.position.set(0.3 + ((i % 3) - 1) * 0.062, -0.012 - Math.floor(i / 3) * 0.066, 0.025); P.group.add(m);
    const K = { n, mesh: m, down: 0, lit: false, press() { K.down = 1; K.lit = true; } }; keys.push(K);
  }
  const keyLamp = panelLamp(0.15, 0.036, { text: 'РУЧНОЕ УПР.', col: '#3a1a10', font: 'bold 30px sans-serif' }); keyLamp.position.set(0.3, 0.052, 0.012); P.group.add(keyLamp);
  const update = (dt) => { for (const K of keys) { K.down = Math.max(0, K.down - dt * 3); K.mesh.position.z = 0.025 - Math.min(1, K.down * 2) * 0.012; K.mesh.material[4].emissiveIntensity = K.lit ? 0.5 : 0; } };
  return { keys, keyLamp, update };
}

// the bulkhead behind your couch: quilted padding, a round access hatch, strapped bags and a pipe run
let _bulk = null;
function bulkheadTex() {
  return _bulk || (_bulk = canvasTex(1024, 1024, (g, W, H) => {
    const r = rng(41); g.fillStyle = '#77756e'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3; for (let x = 0; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(W, x); g.stroke(); }
    for (let x = 32; x < W; x += 64) for (let y = 32; y < H; y += 64) { g.fillStyle = 'rgba(40,40,36,0.5)'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.fillStyle = '#5c5e5c'; g.beginPath(); g.arc(W / 2, H / 2, 170, 0, 7); g.fill(); g.strokeStyle = '#2c2e2e'; g.lineWidth = 10; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = '#9a9c98'; g.beginPath(); g.arc(W / 2 + Math.cos(a) * 150, H / 2 + Math.sin(a) * 150, 7, 0, 7); g.fill(); }
    g.fillStyle = '#2c2e2e'; g.fillRect(W / 2 - 60, H / 2 - 8, 120, 16);
    for (const [x, y, w, h] of [[150, 250, 190, 130], [690, 300, 180, 150], [220, 640, 170, 120], [660, 660, 200, 110]]) { g.fillStyle = r() < 0.5 ? '#bdb8a6' : '#8c8e84'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.fillStyle = '#3c3c36'; g.fillRect(x, y + h * 0.3, w, 10); g.fillRect(x, y + h * 0.7, w, 10); }
    g.strokeStyle = '#4a4238'; g.lineWidth = 12; g.beginPath(); g.arc(W / 2, H / 2, 420, 0.4, 2.6); g.stroke(); g.strokeStyle = '#33383c'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, H / 2, 440, 3.4, 5.9); g.stroke();
  }));
}

// the Mercury dashboard's outline (u, v round the face of textures/panels/mercury2.webp)
export const MERCURY_OUTLINE = [[0.000, 0.806], [0.013, 0.881], [0.061, 0.932], [0.328, 0.985], [0.347, 1.000], [0.589, 1.000], [0.608, 0.981], [0.844, 0.951], [0.926, 0.872], [0.997, 0.744], [1.000, 0.175], [0.975, 0.072], [0.952, 0.043], [0.761, 0.032], [0.725, 0.000], [0.265, 0.000], [0.237, 0.032], [0.042, 0.040], [0.005, 0.100]];

// ---------- The cabins ----------
// kind: 'vostok' | 'mercury' | 'gemini' | 'apollo' | 'lm' | 'soyuz'
// opts: { russian, seat: 'left'|'center'|'right' (Apollo) }
// Returns { group, windows: [{ dir (world, after the group is placed) }], panel, spots, crew: [seat
// spots for other people {pos, yaw}], light (PointLight), lights(on), setTimer(text), warn(name, on) }
export function cabin(kind, opts = {}) {
  const group = new THREE.Group(), inner = new THREE.Group(); group.add(inner); group.userData.cabin = true;
  let wins = [], profile, axisY = EYE, P, crew = [], extra = [], tilt = 0, lockers = 26, legDrop = 0, seats = null;
  const panelCol = { vostok: '#5a6a6a', mercury: '#2c2e30', gemini: '#2c2e30', apollo: '#38393a', lm: '#3a3b3c', soyuz: '#5a6a6a' }[kind];
  if (kind === 'vostok') {
    // a ball 2.3 m across; the Vzor porthole low in front (it shows the Earth sliding by), a
    // round side window, the panel in front of you, the globe instrument that shows where you are
    const R = 1.15; profile = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; profile.push([Math.max(0.02, Math.sin(a) * R), 0.25 - Math.cos(a) * R]); }
    // (the real ship's portholes were small; this one is big, so you can see the Earth from your seat)
    wins = [{ ang: 0, z: 0.25 - R * Math.cos(Math.PI / 6), w: 0.86, h: 0.86, round: true, cut: true, name: 'front' }, { ang: 180, z: -0.75, w: 0.36, h: 0.36, round: true, cut: true, name: 'vzor' }, { ang: 262, z: -0.2, w: 0.5, h: 0.5, round: true, cut: true, name: 'side' }, { ang: 100, z: -0.15, w: 0.34, h: 0.34, round: true, cut: true, name: 'right' }];
    for (const w of wins) w.cz = 0.25;
    axisY = EYE - 0.1; tilt = -0.227; lockers = 9; legDrop = 0.14;
    P = panelMesh(0.52, 0.406, { seed: 21, base: panelCol, russian: true, dense: 0.6, gauges: 3, photo: 'vostok2.webp', relief: 'vostok', frame: false, special: [{ name: 'globe', u: 0.26, v: 0.717, s: 0.2, kind: 'globe' }, { name: 'timer', u: 0.62, v: 0.9, s: 0.06, kind: 'timer', text: '00:00' }] });
    P.group.position.set(0, EYE - 0.465, -0.6); P.group.rotation.x = -0.73;
  } else if (kind === 'mercury') {
    // a cone you wear: panel 55 cm away, the trapezoid window above it, the periscope screen
    profile = [[0.95, 0.75], [0.95, 0.55], [0.75, -0.1], [0.5, -0.8], [0.38, -1.1], [0.01, -1.12]];
    // (the real windows were small and high; these are big and low enough to see out of from your seat)
    wins = [{ ang: 0, z: -0.84, w: 0.5, h: 0.5, round: false, name: 'front' }, { ang: 270, z: -0.2, w: 0.34, h: 0.34, round: true, name: 'side' }];
    P = panelMesh(0.70, 0.473, { seed: 12, base: panelCol, dense: 0.8, gauges: 4, photo: 'mercury2.webp', relief: 'mercury', frame: false, depth: 0.14, skirtCol: '#6c716d', outline: MERCURY_OUTLINE, special: [{ name: 'periscope', u: 0.459, v: 0.32, s: 0.13, kind: 'screen' }, { name: 'abort', u: 0.144, v: 0.868, s: 0.06, kind: 'light', text: 'ABORT' }, { name: 'timer', u: 0.545, v: 0.75, s: 0.1, kind: 'timer', text: '00:00:00' }] });
    P.group.position.set(0, EYE - 0.185, -0.53); P.group.rotation.x = -0.1;   // (set in the collar of the instrument bulkhead, tools/blender/cabins.py)
  } else if (kind === 'gemini') {
    // two seats side by side, a window over each, the big centre panel between you
    profile = [[1.15, 0.75], [1.15, 0.5], [0.95, -0.2], [0.62, -0.95], [0.42, -1.3], [0.01, -1.32]];
    wins = [{ ang: -27, z: -0.98, w: 0.42, h: 0.5, round: false, name: 'left' }, { ang: 27, z: -0.98, w: 0.42, h: 0.5, round: false, name: 'right' }];
    group.position.x = 0; inner.position.x = opts.all ? 0 : 0.36;   // you're in the left seat: the cabin's middle is 36 cm to your right
    if (opts.open) wins = [{ ang: -27, z: -0.5, w: 0.62, h: 1.2, round: false, name: 'left', open: true }, { ang: 27, z: -0.5, w: 0.62, h: 1.2, round: false, name: 'right', open: true }];
    P = panelMesh(1.15, 0.42, { seed: 33, base: panelCol, dense: 1, gauges: 6, curve: 1.0, photo: 'gemini2.webp', relief: 'gemini', frame: false, repaint: ['fdai'], skirtCol: '#6c716d', skirt: { side: [0.5, 0.3], bottom: [0.5, 0.3], top: [0.07, 0.4] }, special: [{ name: 'fdai', u: 0.264, v: 0.5, s: 0.105, kind: 'fdai' }, { name: 'timer', u: 0.57, v: 1.05, s: 0.08, kind: 'timer', text: '000:00:00' }, { name: 'fdai2', u: 0.836, v: 0.504, s: 0.105, kind: 'fdai' }] });
    P.group.position.set(0, EYE - 0.14, -0.58); P.group.rotation.x = -0.3;
    seats = [-0.36, 0.36];
  } else if (kind === 'apollo') {
    // the Command Module: a cone 3.9 m across at the base; three couches; the Main Display Console
    // arching over you; two triangular rendezvous windows looking forward, two side windows, and
    // the round hatch window above the middle couch
    profile = [[1.95, 0.9], [1.95, 0.6], [1.6, -0.2], [1.0, -1.25], [0.55, -1.95], [0.42, -2.05], [0.01, -2.06]];
    const seat = opts.all ? 'center' : opts.seat || 'left', off = { left: 0.68, center: 0, right: -0.68 }[seat];
    inner.position.x = off;
    wins = [{ ang: -32, z: -1.3, w: 0.54, h: 0.58, round: false, name: 'rdvL' }, { ang: 32, z: -1.3, w: 0.54, h: 0.58, round: false, name: 'rdvR' }, { ang: 0, z: -0.25, w: 0.46, h: 0.46, round: true, name: 'hatch' }, { ang: -88, z: -0.05, w: 0.46, h: 0.46, round: true, name: 'sideL' }, { ang: 88, z: -0.05, w: 0.46, h: 0.46, round: true, name: 'sideR' }];
    if (opts.open) wins[2] = { ang: 0, z: -0.2, w: 0.8, h: 0.9, round: false, name: 'hatch', open: true };
    P = panelMesh(2.0, 0.95, { seed: 44, base: panelCol, dense: 1.6, gauges: 8, curve: 1.3, photo: 'apollo2.webp', relief: 'apollo', frame: false, skirtCol: '#6c716d', skirt: { side: [0.8, 0.45], bottom: [0.7, 0.4] }, special: [{ name: 'fdai', u: 0.196, v: 0.474, s: 0.1, kind: 'fdai' }, { name: 'fdai2', u: 0.348, v: 0.642, s: 0.074, kind: 'fdai' }, { name: 'timer', u: 0.5, v: 0.803, s: 0.06, kind: 'timer', text: '000:00:00' }, { name: 'master', u: 0.42, v: 0.86, s: 0.035, kind: 'light', text: 'MASTER ALARM', col: '#5a1810' }, { name: 'abort', u: 0.08, v: 0.4, s: 0.04, kind: 'light', text: 'ABORT', col: '#5a1810' }, { name: 'dsky', u: 0.333, v: 0.37, s: 0.07, kind: 'screen' }] });
    P.group.position.set(0, EYE - 0.07, -0.83); P.group.rotation.x = -0.42;
    // the pedestal the console stands on: a riveted column from under its middle down to the floor
    { const pm = new THREE.MeshStandardMaterial({ map: consoleMetal('#6c716d', 944), roughness: 0.75, metalness: 0.15 }); const ped = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.0, 0.34), pm); ped.position.set(0, EYE - 1.06, -1.0); inner.add(ped);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.46), pm); foot.position.set(0, EYE - 0.57, -0.98); foot.rotation.x = -0.42; inner.add(foot); }
    seats = [-0.68, 0, 0.68];
  } else if (kind === 'lm') {
    // the Lunar Module's cabin: a small flat-fronted room you stand in (no seats), the commander on
    // the left and the pilot on the right; two triangle windows in the front wall look forward and
    // down, the main panel between and below them, more panels down the side walls
    P = panelMesh(0.72, 0.46, { seed: 55, base: panelCol, dense: 0.7, gauges: 4, photo: 'lm.jpg', relief: 'lm', special: [{ name: 'master', u: 0.5, v: 0.9, s: 0.06, kind: 'light', text: 'MASTER ALARM', col: '#5a1810' }, { name: 'timer', u: 0.2, v: 0.88, s: 0.1, kind: 'timer', text: '102:45:40' }, { name: 'dsky', u: 0.5, v: 0.38, s: 0.16, kind: 'screen' }] });
    P.group.position.set(0, 0.86, -0.72); P.group.rotation.x = -0.5;
    // (yaw PI = facing the windows: a figure's own front is its +z. Each man's inside hand has an armrest: `rest`)
    for (const sx of [-1, 1]) { const rest = new THREE.Object3D(); rest.position.set(sx * 0.42, 1.115, -0.36); group.add(rest); crew.push({ pos: new THREE.Vector3(sx * 0.66, 0, -0.22), yaw: Math.PI, stand: true, rest, hand: sx < 0 ? 'RightHand' : 'LeftHand' }); }
    const L = lmRoom(panelCol); extra.push(L);
    wins = L.wins;
  } else if (kind === 'soyuz') {
    // the Soyuz orbital module: a ball with a round hatch ahead (the docking module beyond)
    const R = 1.1; profile = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; profile.push([Math.max(0.02, Math.sin(a) * R), 0.3 - Math.cos(a) * R]); }
    wins = [{ ang: 0, z: -0.8, w: 0.75, h: 0.75, round: true, name: 'hatch' }, { ang: 120, z: 0, w: 0.22, h: 0.22, round: true, name: 'side' }];
    P = panelMesh(0.6, 0.3, { seed: 66, base: panelCol, russian: true, dense: 0.6, gauges: 2 });
    P.group.position.set(-0.6, EYE - 0.3, -0.35); P.group.rotation.y = 1.0;
  }
  const ball = kind === 'vostok' || kind === 'soyuz';
  // the room itself: the Blender-built interior where there is one (tools/blender/cabins.py), else the painted wall
  const built = kind === 'lm' ? null : cabinPiece(opts.open ? kind + '_open' : kind);
  const S = kind === 'lm' ? extra[0].group : built || shell(profile, wins, { lockers, cables: !ball, col: ball ? '#b0a999' : kind === 'apollo' ? '#a3a39c' : '#93948f', seed: kind.length * 7, russian: opts.russian || kind === 'vostok' || kind === 'soyuz' });
  // (a Blender-built wall skips shell(), which is where each window learnt the wall's radius at its place: without
  // it window directions, glass and everything chapters hang on C.dirOf() came out NaN)
  if (profile) for (const wn of wins) if (wn.rad == null && wn.z != null) { let i = 1; while (i < profile.length - 1 && !((profile[i - 1][1] - wn.z) * (profile[i][1] - wn.z) <= 0)) i++; const t = (wn.z - profile[i - 1][1]) / ((profile[i][1] - profile[i - 1][1]) || 1); wn.rad = profile[i - 1][0] + (profile[i][0] - profile[i - 1][0]) * t; }
  // the wall and its windows turn together about the cabin's middle (tilt), so a window can sit where you look
  const wall = new THREE.Group(); inner.add(wall);
  if (tilt) { const cy = axisY, cz = kind === 'vostok' ? 0.25 : 0; wall.rotation.x = tilt; wall.position.set(0, cy - (cy * Math.cos(tilt) - cz * Math.sin(tilt)), cz - (cy * Math.sin(tilt) + cz * Math.cos(tilt))); }
  if (kind !== 'lm') { S.position.y = axisY; for (const wn of wins) { if (wn.open) continue; const gl = glass(wn, axisY); wall.add(gl); if (kind === 'vostok') wall.add(windowRim(gl, wn)); } }
  wall.add(S);
  inner.add(P.group);
  // the floor of the cabin (the couch's base and the bulkhead behind your feet) — a dark disc
  if (kind !== 'lm' && !built) { const back = new THREE.Mesh(new THREE.CircleGeometry(profile[0][0] * 0.99, 40), new THREE.MeshStandardMaterial({ map: bulkheadTex(), roughness: 0.9, side: THREE.DoubleSide }));
    back.position.set(0, axisY, profile[0][1] - 0.01); inner.add(back); }
  // The seats (tools/blender/couches.py): one for you and one for each of the crew, every one a real couch with its
  // frame, pads, armrests and straps. A seat is built round its sitter's eyes, so it goes where the eyes are.
  const suit = opts.suit ?? (kind === 'vostok' ? 0xd86a2a : 0xe8e6e0);
  // (couchUp: on the pad, seen through the hatch, the couches lie right across the middle of the cabin, the heads just
  // inside the hatch as they really were; in flight you sit low with the whole cabin in front of you)
  const up = opts.couchUp || 0;
  const couch = new THREE.Group(); couch.position.y = up; inner.add(couch);
  const seatName = { apollo: 'apollo_couch', gemini: 'gemini_seat', mercury: 'mercury_couch', vostok: 'vostok_seat' }[kind];
  if (seatName && !seats) seats = [0];
  const mine = opts.all ? 99 : -inner.position.x, rests = [];   // (all: nobody's seat is yours, every one is listed in crew)
  let body = null, myStick = null;   // (myStick: the hand controller at your own right hand, if your couch has one)
  if (seatName && couchPiece(seatName)) {
    for (const x of seats) {
      const m = couchPiece(seatName); m.position.set(x, EYE, 0); couch.add(m);
      // where a sitter's wrists rest (the armrests' front ends), for the hands' IK
      const R = [-1, 1].map((sx) => { const o = new THREE.Object3D(); o.position.set(x + sx * (kind === 'apollo' ? 0.335 : 0.3), EYE - (kind === 'apollo' ? 0.445 : 0.43), -0.2); couch.add(o); return o; });
      rests.push(R);
      if (Math.abs(x - mine) > 0.1) crew.push({ pos: new THREE.Vector3(x + inner.position.x, SIT_Y + up, SIT_Z), yaw: Math.PI, rests: R });
      if (kind === 'apollo') { const c = couchPiece(x > 0.1 ? 'apollo_rhc' : x < -0.1 ? 'apollo_thc' : 'apollo_rhc'); c.position.set(x + (x < -0.1 ? -0.335 : 0.335), EYE - 0.478, -0.25); couch.add(c);
        // the left couch flies the ship: the translation handle at its left hand AND a rotation stick at its right
        const c2 = x < -0.1 ? couchPiece('apollo_rhc') : null; if (c2) { c2.position.set(x + 0.335, EYE - 0.478, -0.25); couch.add(c2); }
        if (Math.abs(x - mine) < 0.1) myStick = c2 || (x >= -0.1 ? c : null); }
    }
    if (kind === 'apollo') { const f = couchPiece('apollo_frame'); f.position.set(0, EYE, 0); couch.add(f); }
    // you: a suited body in your own couch (no head: you are looking out of it), hands on the armrests
    const who = opts.body ?? { apollo: 'borman', gemini: 'stafford', mercury: 'glenn', vostok: 'gagarin' }[kind];
    if (who && opts.body !== false && !opts.all) {
      body = makePerson({ model: who, seed: 5, pick: null }); body.g.position.set(mine, SIT_Y - 0.05, SIT_Z + 0.05); body.g.rotation.y = Math.PI; couch.add(body.g); sit(body);
      const R = rests[seats.findIndex((x) => Math.abs(x - mine) < 0.1)]; if (R) body.ik = { LeftHand: { to: R[0] }, RightHand: { to: R[1] } };
      body.own = true;
    }
  }
  // Your own body's hands are YOUR hands: each arm reaches for your controller while it is tracked (and goes back to
  // its armrest or control when it is not). The player's loose gloves are hidden meanwhile (js/player.js).
  const ownHands = (B) => {
    const pl = VIEW.player; if (!pl || !B.ik || pl.G?.mode !== 'vr' || !B.g.visible) return;
    B.ikRest = B.ikRest || {}; let any = false;
    for (const side of ['Left', 'Right']) {
      const h = pl.hands.find((x) => x.src && x.side === side.toLowerCase()), key = side + 'Hand', cur = B.ik[key];
      if (h) { any = true; if (!h.wrist) { h.wrist = new THREE.Object3D(); h.wrist.position.set(0, 0.01, 0.07); h.grip.add(h.wrist); h.ikT = { to: h.wrist, ease: 14, own: true }; }
        if (cur !== h.ikT) { if (!cur?.own) B.ikRest[key] = cur; B.ik[key] = h.ikT; } }
      else if (cur?.own) B.ik[key] = B.ikRest[key];
    }
    if (any) pl.ownBodyT = performance.now();
  };
  // ceiling light, warm-white
  const light = new THREE.PointLight(0xfff0dc, 0.0, 3.5, 1.6); light.position.set(-inner.position.x, axisY + 0.5, -0.2); group.add(light);
  // a little red/amber glow from the lit lights on the panel
  const glow = new THREE.PointLight(built ? 0xfff0e0 : 0xffa060, 0.0, 1.2, 2);   // (a built cabin and its panel share one neutral light, so they read as one piece) glow.position.copy(P.group.position).add(new THREE.Vector3(0, 0, 0.25)); inner.add(glow);

  const fit = kind === 'vostok' ? vostokFittings(inner, P) : {};
  // buttons you can really press (Adults): Vostok's keypad, or a row of lit push buttons on the panel
  const row = { mercury: [5, 0.307, 0.684, 0.109], gemini: [5, 0.08, 0.42, 0.06], apollo: [6, 0.5 - (inner.position.x / 2.3) - 0.12, 0.5 - (inner.position.x / 2.3) + 0.12, 0.06], lm: [5, 0.26, 0.74, 0.07] }[kind];
  const buttons = kind === 'vostok' ? fit.keys.map((K) => ({ mesh: K.mesh, press: () => K.press() })) : row ? pushButtons(P, ...row) : [];
  let bodyT = 0;
  const C = { handController: myStick,
    body, rests, open: !!opts.open,
    // Float up out of your couch to a window (weightless): the whole cabin turns and slides round you until that window
    // is `dist` in front of your eyes, a little above level. floatTo(null) puts you back in the couch. Returns the
    // direction you now look through it (in the frame the cabin's group sits in).
    floatTo(name, dist = 0.42, lift = 0.1) {
      group.position.set(0, 0, 0); group.quaternion.identity(); if (body) body.g.visible = !name;
      if (!name) return null;
      const w = (C.windows.find((x) => x.name === name) || C.windows[0]).local.clone().add(inner.position), E = new THREE.Vector3(0, EYE, 0);
      const t = new THREE.Vector3(0, lift, -1).normalize(), q = new THREE.Quaternion().setFromUnitVectors(w.clone().normalize(), t);
      group.quaternion.copy(q); group.position.copy(E).addScaledVector(t, dist).sub(E.clone().add(w).applyQuaternion(q));
      return t;
    },
    // settle one of the crew into seat i (see C.crew): sat down, facing the panel, hands on the armrests
    seat(P, i = 0) { const sp = crew[i]; if (!sp) return P; P.g.position.copy(sp.pos); P.g.rotation.y = sp.yaw; sit(P); if (sp.rests) P.ik = { LeftHand: { to: sp.rests[0] }, RightHand: { to: sp.rests[1] } }; return P; },
    // stand one of the crew at his station in the Lunar Module (0: the commander, left; 1: the pilot, right): feet on the
    // floor, FACING THE WINDOWS (turn: a little toward the middle, + is inward), his inside hand on his armrest (hold: false
    // leaves both arms to his pose)
    stand(P, i = 0, { turn = 0, hold = true } = {}) { const sp = crew[i]; if (!sp || !sp.stand) return P; P.g.position.copy(sp.pos); P.g.rotation.set(0, sp.yaw + (sp.pos.x < 0 ? -turn : turn), 0); sit(P, false); if (hold) P.ik = { ...(P.ik || {}), [sp.hand]: { to: sp.rest } }; return P; },
    ...fit, buttons, tick(dt) { fit.update?.(dt); if (body) { ownHands(body); bodyT += dt; animate(body, bodyT, dt); const B = body.rig?.bones; if (B && !body._cut) { const n = B.Neck || B.Head; if (n) { n.scale.setScalar(0.001); body._cut = true; } } } if (kind !== 'vostok') pushUpdate(buttons, dt); }, group, inner, kind, panel: P.group, spots: P.spots, crew, light, glow, shell: S, wins,
    windows: wins.map((wn) => ({ name: wn.name, local: wn.local ? wn.local.clone() : winDir(wn).add(new THREE.Vector3(0, axisY, 0)).applyQuaternion(wall.quaternion).add(wall.position).sub(new THREE.Vector3(0, EYE, 0)) })),
    // look direction through a window, in world space (after the group's been placed)
    dirOf(name) { const w = C.windows.find((x) => x.name === name) || C.windows[0]; group.updateMatrixWorld(true); const p = w.local.clone().add(inner.position).add(new THREE.Vector3(0, EYE, 0)).applyMatrix4(group.matrixWorld); const e = new THREE.Vector3(0, EYE, 0).applyMatrix4(group.matrixWorld); return p.sub(e).normalize(); },
    // a world point on the panel (for touch spots)
    spot(name) { const v = P.spots[name]; if (!v) return null; return P.group.localToWorld(v.clone()); },
    lights(on, k = 1) { light.intensity = on ? 1.6 * k : 0; glow.intensity = on ? 0.4 * k : 0; },
    // the panel's event timer, master alarm etc. as 3D labels over the paint
    overlay(name, mesh) { const v = P.spots[name]; if (!v) return; mesh.position.copy(v).add(new THREE.Vector3(0, 0, 0.004)); P.group.add(mesh); },
  };
  C.lights(true); group.userData.C = C;
  return C;
}

// The LM's cabin room (see cabin('lm')): you stand at x = 0, z = 0. Front wall at z = -0.8 with the
// two triangle windows (vertical inner edge, flat top, sloping outer edge), walls quilted grey-beige,
// side panels, a floor of grey grating, the round overhead hatch window. Returns { group, wins }.
const LM_W = 1.15, LM_F = -0.8, LM_B = 0.75, LM_H = 2.3;
const lmSet = await setPieces('lmcabin');
function lmRoom(panelCol) {
  const g = new THREE.Group();
  // the real thing, modelled and baked in Blender (tools/blender/lm_cabin.py): walls, ribs, breaker panels, hatches,
  // the telescope, the engine cover, backpacks and stowage. Only the window glass is made here.
  const built = lmSet('lm_cabin');
  if (built) {
    built.material.roughness = 0.8; built.material.metalness = 0.05; built.material.side = THREE.DoubleSide; g.add(built);
    const wins = [];
    for (const sx of [-1, 1]) {
      const t = [[sx * 0.08, 1.9], [sx * 0.9, 1.9], [sx * 0.08, 1.06]];
      const gs = new THREE.Shape(); gs.moveTo(...t[0]); gs.lineTo(...t[1]); gs.lineTo(...t[2]); gs.closePath();
      const gl = new THREE.Mesh(new THREE.ShapeGeometry(gs), new THREE.MeshBasicMaterial({ color: 0x88aacc, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide })); gl.position.z = LM_F - 0.02; g.add(gl);
      const c = new THREE.Vector3((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, LM_F);
      wins.push({ name: sx < 0 ? 'left' : 'right', local: c.sub(new THREE.Vector3(0, EYE, 0)), round: false });
    }
    return { group: g, wins };
  }
  const quilt = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#a8a49a'; c.fillRect(0, 0, w, h); const r = rng(5);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const v = 150 + r() * 22 | 0; c.fillStyle = `rgb(${v},${v - 4},${v - 12})`; c.fillRect(x + 2, y + 2, 60, 60); c.strokeStyle = 'rgba(60,58,50,0.5)'; c.strokeRect(x + 2, y + 2, 60, 60); c.fillStyle = 'rgba(70,66,60,0.6)'; c.beginPath(); c.arc(x + 32, y + 32, 2, 0, 7); c.fill(); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(40,40,40,0.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 40 + i * 90); c.lineTo(w, 40 + i * 90 + r() * 10); c.stroke(); } });
  quilt.wrapS = quilt.wrapT = THREE.RepeatWrapping;
  const wallM = new THREE.MeshStandardMaterial({ map: quilt, roughness: 0.85, side: THREE.DoubleSide });
  const frameM = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.6, metalness: 0.4 });
  // the front wall with its two triangle holes
  const tri = (sx) => [[sx * 0.08, 1.9], [sx * 0.9, 1.9], [sx * 0.08, 1.06]];
  const sh = new THREE.Shape(); sh.moveTo(-LM_W, 0); sh.lineTo(LM_W, 0); sh.lineTo(LM_W, LM_H); sh.lineTo(-LM_W, LM_H); sh.closePath();
  const wins = [];
  for (const sx of [-1, 1]) {
    const t = tri(sx), hole = new THREE.Path(); hole.moveTo(...t[0]); hole.lineTo(...t[1]); hole.lineTo(...t[2]); hole.closePath(); sh.holes.push(hole);
    // a dark frame round the hole, and faint glass
    const fs = new THREE.Shape(); fs.moveTo(t[0][0] + sx * -0.04, t[0][1] + 0.04); fs.lineTo(t[1][0] + sx * 0.07, t[1][1] + 0.04); fs.lineTo(t[2][0] - sx * 0.04, t[2][1] - 0.08); fs.closePath();
    const fh = new THREE.Path(); fh.moveTo(...t[0]); fh.lineTo(...t[1]); fh.lineTo(...t[2]); fh.closePath(); fs.holes.push(fh);
    const fr = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.05, bevelEnabled: false }), frameM); fr.position.z = LM_F + 0.005; g.add(fr);
    const gs = new THREE.Shape(); gs.moveTo(...t[0]); gs.lineTo(...t[1]); gs.lineTo(...t[2]); gs.closePath();
    const gl = new THREE.Mesh(new THREE.ShapeGeometry(gs), new THREE.MeshBasicMaterial({ color: 0x88aacc, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide })); gl.position.z = LM_F - 0.02; g.add(gl);
    const c = new THREE.Vector3((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, LM_F);
    wins.push({ name: sx < 0 ? 'left' : 'right', local: c.sub(new THREE.Vector3(0, EYE, 0)), round: false });
  }
  const front = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), wallM); front.position.z = LM_F - 0.04; g.add(front);
  { const uv = front.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * 1.4); }
  // side walls, back wall, ceiling (with the round overhead window), floor grating
  const k = new Kit();
  const side = new THREE.BoxGeometry(0.04, LM_H, LM_B - LM_F);
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(side, wallM); m.position.set(sx * LM_W, LM_H / 2, (LM_F + LM_B) / 2); g.add(m); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(LM_W * 2, LM_H, 0.04), wallM); back.position.set(0, LM_H / 2, LM_B); g.add(back);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(LM_W * 2, 0.04, LM_B - LM_F), wallM); ceil.position.set(0, LM_H, (LM_F + LM_B) / 2); g.add(ceil);
  const grate = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#4a4a48'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a2a2a'; for (let y = 4; y < h; y += 16) for (let x = 4; x < w; x += 16) c.fillRect(x, y, 10, 10); });
  grate.wrapS = grate.wrapT = THREE.RepeatWrapping; grate.repeat.set(4, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(LM_W * 2, LM_B - LM_F), new THREE.MeshStandardMaterial({ map: grate, roughness: 0.8, metalness: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.005, (LM_F + LM_B) / 2); g.add(floor);
  // the overhead window ring, the hatch below the panel, handholds and the crew's restraint cords
  k.cyl(0.2, 0.2, 0.05, 24, 0x2a2a2c, [0, LM_H - 0.02, -0.3]); k.cyl(0.16, 0.16, 0.06, 24, 0x0a0e18, [0, LM_H - 0.02, -0.3]);
  k.box(0.8, 0.8, 0.04, 0x8a8880, [0, 0.42, LM_F + 0.03]); k.cyl(0.36, 0.36, 0.05, 24, 0x6a6a66, [0, 0.42, LM_F + 0.05], [Math.PI / 2, 0, 0]);
  for (const sx of [-1, 1]) {
    k.box(0.04, 0.04, 0.5, 0x2a2a2c, [sx * 0.42, 1.05, -0.5]);                 // armrests the crew lean on
    k.cyl(0.008, 0.008, 1.3, 5, 0x2a2a2a, [sx * 0.66, 0.65, -0.05], [0.25, 0, sx * 0.25]);   // restraint cords
    k.box(0.06, 0.3, 0.04, 0x3a3a3c, [sx * (LM_W - 0.05), 1.45, -0.55]);
  }
  g.add(k.mesh(FLAT));
  // panels on the side walls, and a strip of breakers overhead on the right
  for (const sx of [-1, 1]) {
    const SP = panelMesh(0.75, 0.62, { seed: 70 + sx, base: panelCol, dense: 0.8, gauges: 3 }); SP.group.position.set(sx * (LM_W - 0.03), 1.25, -0.4); SP.group.rotation.y = -sx * Math.PI / 2; g.add(SP.group);
  }
  const BP = panelMesh(0.6, 0.25, { seed: 77, base: panelCol, dense: 0.8, gauges: 0 }); BP.group.position.set(0.8, 1.95, -0.65); BP.group.rotation.set(0.3, -0.5, 0); g.add(BP.group);
  return { group: g, wins };
}

// A small glowing text/lamp that sits on a panel (timer digits, the master alarm): set(text, col, on)
// the attitude ball's skin: pale sky half over a black ground half, pitch lines every 10 degrees, numbered
let _ballTex = null;
function ballTex() {
  return _ballTex ||= canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#d8d6ca'; c.fillRect(0, 0, w, h / 2); c.fillStyle = '#141414'; c.fillRect(0, h / 2, w, h / 2);
    c.fillStyle = '#b02a20'; c.fillRect(0, h / 2 - 2, w, 4);
    c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = -80; d <= 80; d += 10) { if (!d) continue; const y = h / 2 - d / 180 * h; c.fillStyle = d > 0 ? '#1a1a1a' : '#e8e6da';
      for (let x = 0; x < w; x += w / 12) { c.fillRect(x + 22, y - 1, w / 12 - 44, 2); c.fillText(String(Math.abs(d)), x + 10, y); } }
    for (let x = 0; x < w; x += w / 12) { c.fillStyle = '#1a1a1a'; c.fillRect(x - 1, 20, 2, h / 2 - 20); c.fillStyle = '#e8e6da'; c.fillRect(x - 1, h / 2, 2, h / 2 - 20); }
  });
}
export function panelLamp(w = 0.12, h = 0.04, { text = '', col = '#ff3020', font = 'bold 44px sans-serif', mono = false } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
  let last = '';
  m.userData.set = (t = text, cc = col, on = true) => {
    const key = t + cc + on; if (key === last) return; last = key;
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = on ? cc : '#1a0c08'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = on ? '#ffffff' : '#555'; g.font = mono ? `bold ${c.height * 0.7 | 0}px monospace` : font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, c.width / 2, c.height / 2 + 2);
    tex.needsUpdate = true;
  };
  m.userData.set(text, col, false);
  return m;
}

// The real props in the cabin (Meem's models): a DSKY, a hand controller, helmets. Loads them
// and places them by the named spots if the cabin has them.
export async function dressCabin(C, { stick = 'middle' } = {}) {
  if (C.kind === 'gemini' && !C.open && couchPiece('apollo_rhc')) {
    // Gemini's attitude hand controller: on its bracket on the centre console between the seats, leaning toward the
    // pilots, its base let into the console's top; your right hand rests on its grip
    C.group.updateMatrixWorld(true); const x = C.inner.position.x + 0.0, z = -0.2;
    const from = C.group.localToWorld(new THREE.Vector3(x, EYE - 0.12, z)), hit = C.shell ? new THREE.Raycaster(from, new THREE.Vector3(0, -1, 0), 0, 1.2).intersectObject(C.shell, true)[0] : null;
    const y = hit ? C.group.worldToLocal(hit.point.clone()).y : EYE - 0.52;
    const h = couchPiece('apollo_rhc'); h.scale.setScalar(1.45); h.position.set(x, y - 0.012, z); h.rotation.set(0.2, 0, 0); C.group.add(h); C.handController = h;
    const grip = new THREE.Object3D(); grip.position.set(0.0, 0.09, 0.09); h.add(grip);
    if (C.body && C.body.ik) C.body.ik.RightHand = { to: grip };
  }
  if (C.kind === 'apollo' || C.kind === 'lm' || C.kind === 'gemini') {
    const [dsky, hc] = await Promise.all([loadE3('props/dsky'), loadE3('props/hand_controller')]);
    if (dsky && C.spots.dsky) { const d = copy(dsky); fit(d, dsky, 0.2); d.position.copy(C.spots.dsky); d.rotation.x = -Math.PI / 2 * 0; C.panel.add(d); }
    if (hc && C.kind === 'lm') { const h = copy(hc); fit(h, hc, 0.2);   // (Apollo's are on the couches' armrests, Gemini's on its centre console: below)
      // stick 'middle': on the centre console's top by YOUR right hand (Apollo 13, where you steer); 'commander': on the
      // front of the commander's armrest, at his right hand (Apollo 11, where Neil flies). It stands on whatever is under
      // it there, found by looking straight down. C.handController is its pivot (lean that); C.stickGrip is where the
      // wrist of the hand that holds it goes, and leans with it.
      const x = stick === 'commander' ? -0.42 : 0.32, z = stick === 'commander' ? -0.56 : -0.46;
      C.group.updateMatrixWorld(true); const from = C.group.localToWorld(new THREE.Vector3(x, EYE - 0.15, z)), hit = C.shell ? new THREE.Raycaster(from, new THREE.Vector3(0, -1, 0), 0, 1.2).intersectObject(C.shell, true)[0] : null;
      const piv = new THREE.Group(); piv.position.set(x, hit ? C.group.worldToLocal(hit.point.clone()).y : stick === 'commander' ? 1.07 : EYE - 0.62, z); C.group.add(piv);
      h.rotation.y = Math.PI * 1.25; /* the model's trigger side sits 45 degrees off its own axes: this turn points it straight ahead */ piv.add(h); C.handController = piv;
      C.stickGrip = new THREE.Object3D(); C.stickGrip.position.set(0.01, 0.15, 0.055); piv.add(C.stickGrip); }
  }
}
function fit(o, M, size) { const s = size / Math.max(M.size.x, M.size.y, M.size.z); o.scale.setScalar(s); }
