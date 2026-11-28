// Era 3: the white room at the top of the launch tower, where every American crew boards.
// The pad leader (Guenter Wendt) and a closeout technician wait by the open hatch; the crew, suited and
// helmeted, step up one at a time and climb in through it; then the hatch is swung shut and locked.
//
//   const W = whiteRoom(chapter, { name: 'white', crew: ['borman', 'lovell', 'anders'], craft: 'apollo' | 'gemini',
//                                  place: { lat, year, sunLon }, sunAz, sign: 'WHITE ROOM  ·  LEVEL 320', update(dt) });
//   await W.play(D)            everyone boards in turn, then the hatch shuts (hands-free)
//   W.st.board = n             or drive it yourself: the first n of the crew go in;  W.st.hatch = 1 shuts the hatch
//   W.wendt, W.tech, W.crew    the people, for a chapter's own business (Apollo 11's key to the Moon)
// Stand the player at W.YOU, facing W.YAW (compass degrees).
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { person, makeFolk, wear, folkReset } from './folk.js';
import { loadAll, copy } from './craft.js';
import { envMap, clank } from './fx.js';
import { room, surfMat, quad } from './sets.js';
import { outlook } from './outlook.js';
import { wallArt, hang } from './dressing.js';
import { canvasTex, lerp, damp } from '../util.js';

const M = await loadAll(['craft/apollo_couch', 'props/helmet_apollo', 'props/helmet_gemini']);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const HOMES = [[-0.2, 0.5], [0.3, -0.2], [0.95, -0.65]];

export function whiteRoom(ch, { name = 'white', crew = [], craft = 'apollo', place, sunAz = 100, sign = 'WHITE ROOM  ·  LEVEL 320', update = null } = {}) {
  const gem = craft === 'gemini';
  folkReset();
  const white = () => surfMat('plaster', '#f4f4f0');
  const R = room(3.4, 3.2, 2.5, { floor: surfMat('tiles', '#e8e8e4'), wall: { n: white(), s: white(), e: white(), w: white() }, ceil: surfMat('plaster', '#f8f8f4'),
    windows: [{ side: 'e', at: 0.2, y: 1.2, w: 0.7, h: 0.5 }] });
  const g = R.group, k = new Kit();
  // the hatch side (south): the spacecraft's skin fills the wall (Apollo: the silver Command Module; Gemini: black shingles)
  const skin = new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (c, w, h) => {
    if (gem) { c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 12; x < w; x += 24) { c.fillStyle = `rgba(255,255,255,${0.03 + ((x * 7 + y * 3) % 5) * 0.012})`; c.fillRect(x, y, 22, 14); } c.fillStyle = '#e8e4d8'; c.font = 'bold 22px sans-serif'; c.fillText('UNITED STATES', w * 0.36, h * 0.12); }
    else { c.fillStyle = '#c8ccd0'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 24) { c.fillStyle = x % 48 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'; c.fillRect(x, 0, 12, h); } } }), metalness: gem ? 0.1 : 0.3, roughness: gem ? 0.7 : 0.45 });
  const wallS = g.children.find((o) => o.isMesh && Math.abs(o.position.z - 1.6) < 0.01 && Math.abs(o.position.x) < 0.01);
  if (wallS) g.remove(wallS);
  // one hatch for Apollo (hinged at the side); two for Gemini, side by side (hinged at the top)
  const hatches = gem ? [{ x: -0.5, w: 0.62 }, { x: 0.5, w: 0.62 }] : [{ x: 0, w: 1.0 }];
  const Y0 = 0.5, HH = 0.9, YC = Y0 + HH / 2;
  { // the skin, with real openings
    const sh = new THREE.Shape(); sh.moveTo(-1.7, 0); sh.lineTo(1.7, 0); sh.lineTo(1.7, 2.5); sh.lineTo(-1.7, 2.5); sh.lineTo(-1.7, 0);
    for (const h of hatches) { const p = new THREE.Path(); p.moveTo(h.x - h.w / 2, Y0); p.lineTo(h.x - h.w / 2, Y0 + HH); p.lineTo(h.x + h.w / 2, Y0 + HH); p.lineTo(h.x + h.w / 2, Y0); p.lineTo(h.x - h.w / 2, Y0); sh.holes.push(p); }
    const geo = new THREE.ShapeGeometry(sh); const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - (pos.getX(i) + 1.7) / 3.4, pos.getY(i) / 2.5);
    const hull = new THREE.Mesh(geo, skin); hull.material.side = THREE.DoubleSide; hull.position.set(0, 0, 1.6); g.add(hull); }
  const hk = new Kit(), hinges = [];
  for (const h of hatches) {
    const w2 = h.w / 2;
    hk.box(h.w + 0.1, 0.08, 0.1, 0x8a8e92, [h.x, Y0 + HH + 0.04, 1.58]); hk.box(h.w + 0.1, 0.08, 0.1, 0x8a8e92, [h.x, Y0 - 0.04, 1.58]); for (const s of [-1, 1]) hk.box(0.08, HH + 0.1, 0.1, 0x8a8e92, [h.x + s * (w2 + 0.04), YC, 1.58]);
    // inside: the dim cabin, a couch, a lit panel
    for (const s of [-1, 1]) hk.box(0.04, HH + 0.4, 1.7, 0x3a4038, [h.x + s * (w2 + 0.22), YC, 2.45]); hk.box(h.w + 0.5, 0.04, 1.7, 0x343a32, [h.x, Y0 - 0.2, 2.45]); hk.box(h.w + 0.5, 0.04, 1.7, 0x3a4038, [h.x, Y0 + HH + 0.2, 2.45]);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(h.w + 0.5, HH + 0.4), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, hh) => { c.fillStyle = '#10140f'; c.fillRect(0, 0, w, hh); c.fillStyle = '#3a3a30'; c.fillRect(w * 0.1, hh * 0.08, w * 0.8, hh * 0.3); for (let i = 0; i < 60; i++) { c.fillStyle = ['#d8c070', '#70d880', '#e86a4a', '#c8ccd0'][i % 4]; c.globalAlpha = 0.25 + (i % 3) * 0.25; c.fillRect(w * 0.13 + (i % 12) * w * 0.062, hh * (0.11 + Math.floor(i / 12) * 0.052), 6, 5); } c.globalAlpha = 1; }) })); back.position.set(h.x, YC, 3.28); back.rotation.y = Math.PI; g.add(back);
    const couch = copy(M.apollo_couch, envMap('room'), 0.7); couch.scale.setScalar(gem ? 0.55 : 0.8); couch.position.set(h.x, Y0 + 0.05, 2.5); couch.rotation.y = Math.PI; g.add(couch);
    // the hatch door
    const hinge = new THREE.Group(), dk = new Kit();
    if (gem) { hinge.position.set(h.x, Y0 + HH + 0.04, 1.52); dk.box(h.w + 0.06, HH + 0.06, 0.08, 0x1e1e20, [0, -(HH + 0.06) / 2, 0]); dk.box(0.2, 0.14, 0.02, 0x1a2a3a, [0, -0.25, -0.05]); dk.box(0.16, 0.05, 0.05, 0x8a8e92, [0, -HH + 0.12, -0.06]); hinge.rotation.x = 2.85; hinge.userData = { axis: 'x', open: 2.85 }; }
    else { hinge.position.set(h.x - w2 - 0.05, 0, 1.52); dk.box(h.w + 0.06, HH + 0.08, 0.1, 0xb8bcc0, [w2 + 0.03, YC, 0]); dk.box(0.2, 0.06, 0.05, 0x3a3a3a, [h.w * 0.8, YC, -0.07]); dk.box(0.28, 0.2, 0.02, 0x1a2a3a, [w2, YC + 0.27, -0.06]); hinge.rotation.y = 1.7; hinge.userData = { axis: 'y', open: 1.7 }; }
    hinge.add(dk.mesh(FLAT)); g.add(hinge); hinges.push(hinge);
    hk.box(h.w + 0.3, 0.14, 0.4, 0x8a8e88, [h.x, 0.07, 1.36]);       // the step up to the sill
    for (const s of [-1, 1]) hk.cyl(0.018, 0.018, 0.5, 6, 0xd8c040, [h.x + s * (w2 - 0.08), Y0 + HH + 0.2, 1.5], [0, 0, Math.PI / 2]);   // the grab bar over the hatch
  }
  g.add(hk.mesh(FLAT));
  // the room (v99): a working clean room, not a white box. Lit ceiling panels and filter grilles with their duct;
  // the soft boot seal round the hatch and the yellow-and-black sill; cable trays and suit-air hoses running to
  // the spacecraft; a portable ventilator; a tool board with every tool outlined; lockers over the bench with
  // helmet bags and overshoes on it; handrails, a fire bottle, the intercom, the phone. (Nothing stands at W.YOU
  // or on the crew's spots.)
  k.box(1.4, 0.45, 0.4, 0xc8c8c0, [0.6, 0.225, -1.35]); k.box(1.44, 0.04, 0.44, 0x9a9e9a, [0.6, 0.47, -1.35]);
  for (const [x, col] of [[0.15, 0xe8e4d8], [0.6, 0xd8d4c4], [1.02, 0xe8e4d8]]) { k.box(0.3, 0.26, 0.28, col, [x, 0.62, -1.36], [0, (x - 0.6) * 0.4, 0]); k.box(0.2, 0.02, 0.03, 0x4a4a48, [x, 0.76, -1.36]); }   // helmet bags
  for (const x of [0.2, 0.42]) k.box(0.13, 0.1, 0.3, 0xf0f0ec, [x, 0.05, -1.0]);                                                             // overshoes on the floor
  for (let i = 0; i < 3; i++) { k.box(0.46, 0.6, 0.3, 0xdfe2de, [0.12 + i * 0.48, 2.05, -1.43]); k.box(0.42, 0.56, 0.02, 0xeceeea, [0.12 + i * 0.48, 2.05, -1.27]); k.box(0.03, 0.1, 0.03, 0x8a8e92, [0.28 + i * 0.48, 2.0, -1.25]); k.box(0.2, 0.06, 0.01, 0x1a2a5a, [0.12 + i * 0.48, 2.25, -1.255]); }
  k.box(0.2, 0.3, 0.12, 0x2a2a2a, [1.62, 1.4, -0.6]); k.box(0.06, 0.2, 0.06, 0x1a1a1a, [1.58, 1.4, -0.6]); k.box(0.22, 0.26, 0.1, 0x8a8e88, [1.63, 1.42, -1.05]); for (let i = 0; i < 3; i++) k.cyl(0.02, 0.02, 0.02, 6, [0xb02a20, 0x2a8a3a, 0xd8b030][i], [1.57, 1.5 - i * 0.07, -1.05], [0, 0, Math.PI / 2]);
  // ceiling: four light panels, two filter grilles, the supply duct along the north side
  for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.7], [0.8, 0.7]]) { k.box(0.9, 0.03, 0.5, 0x9a9e9a, [x, 2.485, z]); }
  for (const x of [-0.8, 0.8]) { k.box(0.5, 0.03, 0.5, 0xc8ccc8, [x, 2.48, 0.05]); for (let i = 0; i < 6; i++) k.box(0.46, 0.012, 0.02, 0x6a6e6a, [x, 2.462, -0.15 + i * 0.08]); }
  k.box(3.3, 0.26, 0.3, 0xd4d8d4, [0, 2.3, -1.44]); for (let i = 0; i < 6; i++) k.box(0.02, 0.27, 0.31, 0xa8aca8, [-1.5 + i * 0.6, 2.3, -1.44]);
  // the boot seal: a soft grey collar pressed to the spacecraft round each hatch, with its strap; the hazard sill
  for (const h of hatches) { const w2 = h.w / 2 + 0.16;
    for (const s of [-1, 1]) k.box(0.12, HH + 0.5, 0.16, 0x8e9288, [h.x + s * w2, YC + 0.03, 1.5]); k.box(h.w + 0.44, 0.12, 0.16, 0x8e9288, [h.x, Y0 + HH + 0.3, 1.5]); k.box(h.w + 0.44, 0.1, 0.16, 0x8e9288, [h.x, Y0 - 0.17, 1.5]);
    for (let i = 0; i < 7; i++) k.box((h.w + 0.3) / 7 + 0.002, 0.015, 0.1, i % 2 ? 0x1a1a1a : 0xe0b820, [h.x - (h.w + 0.3) / 2 + (i + 0.5) * (h.w + 0.3) / 7, 0.145, 1.2]); }
  // cable trays and two ribbed suit-air hoses from the ventilator to the hatch; a coil hung on the wall
  k.box(0.14, 0.04, 2.6, 0x9a9e9a, [1.6, 2.2, 0.2]); for (let i = 0; i < 4; i++) k.box(0.02, 0.03, 2.6, [0x1a1a1a, 0xb02a20, 0x2a4a8a, 0xd8d4c8][i], [1.56 + i * 0.03, 2.24, 0.2]);
  k.box(0.42, 0.62, 0.36, 0xd8dcd8, [1.42, 0.38, 1.0]); k.box(0.3, 0.2, 0.02, 0x2a2e2a, [1.2, 0.5, 1.0], [0, Math.PI / 2, 0]); for (const dz of [-0.14, 0.14]) k.cyl(0.05, 0.05, 0.04, 8, 0x2a2a2a, [1.42, 0.035, 1.0 + dz], [0, 0, Math.PI / 2]); k.cyl(0.012, 0.012, 0.5, 5, 0x8a8e92, [1.6, 0.9, 0.86]); k.box(0.3, 0.02, 0.02, 0x8a8e92, [1.45, 1.14, 0.86]);
  for (const [sx, col] of [[0, 0x3a6a9a], [1, 0xb02a20]]) { const hx = hatches[hatches.length - 1].x + hatches[hatches.length - 1].w / 2 - 0.1 - sx * 0.12; for (let i = 0; i < 12; i++) { const t = i / 11, x = 1.3 + (hx - 1.3) * t, y = 0.72 - Math.sin(t * Math.PI) * 0.5 + t * (Y0 + 0.1 - 0.72), z = 1.0 + sx * 0.08 + t * 0.42; k.ball(0.036, 1, i % 2 ? col : 0xd8d8d4, [x, Math.max(0.05, y), z]); } }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.ball(0.03, 0, 0x2a2a2a, [1.66, 1.75 + Math.sin(a) * 0.16, 1.15 + Math.cos(a) * 0.16]); } k.box(0.05, 0.05, 0.05, 0x8a8e92, [1.66, 1.93, 1.15]);
  // the tool board (west wall, past your shoulder), a fire bottle, handrails either side of the hatch
  k.box(0.03, 0.7, 0.9, 0xe4e0d0, [-1.68, 1.45, -0.3]); for (const [dz, dy, w, h] of [[-0.3, 0.2, 0.05, 0.22], [-0.15, 0.2, 0.05, 0.26], [0, 0.22, 0.12, 0.05], [0.2, 0.2, 0.05, 0.2], [0.33, 0.2, 0.08, 0.16], [-0.25, -0.15, 0.16, 0.05], [0.05, -0.15, 0.05, 0.2], [0.25, -0.17, 0.14, 0.14]]) { k.box(0.012, h + 0.03, w + 0.03, 0x1a1a1a, [-1.66, 1.45 + dy, -0.3 + dz]); k.box(0.02, h, w, [0x9a9e9e, 0xb02a20, 0x8a8e92][Math.round((dz + 1) * 7) % 3], [-1.655, 1.45 + dy, -0.3 + dz]); }
  k.cyl(0.07, 0.07, 0.42, 10, 0xb02a20, [-1.6, 0.55, 1.25]); k.cyl(0.025, 0.045, 0.1, 8, 0x2a2a2a, [-1.6, 0.81, 1.25]); k.box(0.02, 0.2, 0.2, 0xe8e8e4, [-1.69, 1.0, 1.25]);
  for (const sx of [-1, 1]) { k.cyl(0.02, 0.02, 0.8, 6, 0xd8c040, [sx * 1.5, 1.05, 1.42], [0, 0, 0]); for (const y of [0.68, 1.42]) k.box(0.04, 0.04, 0.14, 0x8a8e92, [sx * 1.5, y, 1.5]); }
  { const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.44), new THREE.MeshBasicMaterial({ color: 0xfffcf0 })); for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.7], [0.8, 0.7]]) { const m = lm.clone(); m.rotation.x = Math.PI / 2; m.position.set(x, 2.468, z); g.add(m); } }
  g.add(k.mesh(FLAT));
  outlook(g, { w: 3.4, d: 3.2 }, 'e', 'sea', { floor: 30, at: 0.2, seed: 6 });
  { const RM = { w: 3.4, d: 3.2 };
    hang(g, wallArt('sign', { w: 1.2, h: 0.26, text: sign, bg: '#1a2a5a', fg: '#f0ece0' }), RM, 'n', 0.5, 2.1); hang(g, wallArt('notice', { w: 0.6, h: 0.5, seed: 7 }), RM, 'n', 0.6, 1.5); hang(g, wallArt('sign', { w: 0.8, h: 0.22, text: 'CLOSEOUT CREW ONLY', bg: '#e8e8e4', fg: '#b02018' }), RM, 'w', 0.6, 2.0);
    hang(g, wallArt('status', { w: 0.8, h: 0.6, seed: 9, text: 'HATCH CHECKLIST' }), RM, 'w', -0.5, 1.5); hang(g, wallArt('clock', { w: 0.3, seed: 8 }), RM, 'e', -1.0, 2.0); }
  // the pad leader, his technician, and the crew
  const W = { group: g, st: { board: 0, hatch: 0 }, YOU: { x: -1.25, z: -1.1 }, YAW: 120, hinges };
  W.wendt = person(g, 'wendt', V(0.85, 0, 0.45), -Math.PI / 2 - 0.3); W.wendt.look = V(-0.3, 1.7, 0.4);
  W.tech = makeFolk({ kind: 'coverall', coat: 0xf4f4f0, hat: 'cap', seed: 2261 }); W.tech.g.position.set(-1.3, 0, 0.75); W.tech.g.rotation.y = 0.9; g.add(W.tech.g); W.tech.look = V(0, 1.4, 1.5);
  W.crew = crew.map((m, i) => { const [x, z] = HOMES[i]; const P = person(g, m, V(x, 0, z), i ? 0.3 : Math.PI / 2 + 0.2); wear(P, copy(gem ? M.helmet_gemini : M.helmet_apollo), { lift: -0.05, size: 1 }); P.look = V(0.85, 1.7, 0.45); P.home = V(x, 0, z); P.hx = hatches[Math.min(i, hatches.length - 1)].x; P.k = 0; return P; });
  ch.people.push(W.wendt, W.tech, ...W.crew);
  W.reset = () => { W.st.board = 0; W.st.hatch = 0; W.crew.forEach((P, i) => { P.k = 0; P.g.visible = true; P.g.position.copy(P.home); P.g.rotation.set(0, i ? 0.3 : Math.PI / 2 + 0.2, 0); P.pose = 'idle'; P.look = V(0.85, 1.7, 0.45); }); hinges.forEach((h) => { h.rotation[h.userData.axis] = h.userData.open; }); };
  W.update = (dt) => {
    const F = ch.F || 1;
    W.crew.forEach((P, i) => {
      if (W.st.board <= i) return;
      // to the step, a hand on the bar, then head and shoulders in and the legs after
      P.k = Math.min(1, P.k + dt * F / 6); P.look = null;
      const foot = V(P.hx, 0.14, 1.0);
      if (P.k < 0.35) { const u = ease(P.k / 0.35); P.g.position.lerpVectors(P.home, foot, u); P.g.position.y = 0.14 * ease((u - 0.7) / 0.3); P.g.rotation.order = 'YXZ'; P.g.rotation.set(0, damp(P.g.rotation.y, Math.atan2(foot.x - P.home.x, foot.z - P.home.z) * (1 - u), 6, dt), 0); P.pose = 'walk'; }
      else { const c = (P.k - 0.35) / 0.65, ph = 1.3 * ease(c / 0.45), hz = lerp(1.0, 3.0, ease(c)), hy = lerp(1.09, YC + 0.08, ease(c / 0.4));
        P.pose = 'hold'; P.g.rotation.order = 'YXZ'; P.g.rotation.set(ph, 0, 0); P.g.position.set(P.hx, hy - Math.cos(ph) * 0.95, hz - Math.sin(ph) * 0.95); P.g.visible = c < 0.9; }
    });
    hinges.forEach((h) => { h.rotation[h.userData.axis] = damp(h.rotation[h.userData.axis], W.st.hatch ? 0 : h.userData.open, 1.6, dt); });
    W.tech.pose = W.st.hatch ? 'work' : 'idle'; if (W.st.board && !W.st.hatch) W.wendt.look = V(0, 1.1, 1.5);
    update?.(dt);
  };
  W.play = async (D) => {
    for (let i = 0; i < W.crew.length; i++) { W.st.board = i + 1; await D.until(() => W.crew[i].k > (i === W.crew.length - 1 ? 0.97 : 0.7)); }
    await D.wait(ch.fast ? 0.2 : 0.8);
    W.st.hatch = 1; await D.wait(ch.fast ? 0.2 : 1.4); clank(ch.G, V(0, 1, 1.5), 0.4);
    await D.wait(ch.fast ? 0.3 : 1.6);
  };
  ch.addScene(name, { group: g, bounds: 0.4, indoors: true, place, amb: 0.1, fogFar: 300,
    sky: () => { ch.G.sky.set(sunAz, 6); ch.lamp.position.set(0, 2.3, 0); ch.lamp.intensity = 2.4; ch.lamp.distance = 6; ch.lamp.color.setHex(0xf8f8ff); ch.lamp2.position.set(0, 1.2, 2.6); ch.lamp2.intensity = 0.4; ch.lamp2.distance = 2.5; ch.lamp2.color.setHex(0xd8f0d0); },
    update: (dt) => W.update(dt) });
  return W;
}
