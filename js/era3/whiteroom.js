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
  // the room: equipment racks, a bench, a phone; a window east to the sea
  k.box(0.5, 1.8, 0.4, 0xd8dcd8, [-1.45, 0.9, -1.1]); k.box(0.48, 0.3, 0.02, 0x2a2a2a, [-1.45, 1.3, -0.89]);
  k.box(1.4, 0.45, 0.4, 0xc8c8c0, [0.6, 0.225, -1.35]);
  k.box(0.2, 0.3, 0.12, 0x2a2a2a, [1.62, 1.4, -0.6]);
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
