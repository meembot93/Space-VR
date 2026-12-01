// Era 3: what you see through an open boarding hatch. Each craft has its own real inside, built in 3D
// behind a hole cut in the hull (the Apollo and Gemini white rooms have theirs in whiteroom.js):
//
//   const I = vostokInside(g, { HX, HY, skins: [skinMesh, ...], rocket });   // the ball: padded lining, ejection seat, panel
//   const I = mercuryInside(g, { BASE, HR, HH, TILT, capsule });              // the cone: contour couch, panel overhead
//   I.seat(P)      puts a person who has climbed in into the couch (and I.unseat(P) takes them out again)
//   I.settle(P, k) blends them from where the climb left them (k 0) into the couch (k 1)
import * as THREE from 'three';
import { Kit } from '../kit.js';
import { canvasTex } from '../util.js';
import { rng } from '../shapes.js';
import { cut } from './travellers.js';
import { panelMesh, MERCURY_OUTLINE } from './cabin.js';
import { sit } from './folk.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lit = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05, emissive: 0x6a6456, emissiveIntensity: 0.35, ...o });
const _q = new THREE.Quaternion(), _e = new THREE.Euler();

// (the seated hip height is measured on the model's own skeleton while it stands upright: do that before it lies down)
const _h1 = new THREE.Vector3(), _h2 = new THREE.Vector3();
export function hip(P) {
  if (P._hip != null || !P.rig?.bones.Hips || !P.inner) return;
  // (the turn is put back exactly as it was written, x y z and order: read back from a quaternion, a turn of more than a
  // quarter circle comes out as "half a turn about x and z", and anything that then sets only y stands them on their head)
  const r = P.g.rotation.clone(); P.g.quaternion.identity(); P.inner.position.y = 0; P.g.updateWorldMatrix(true, true);
  P._hip = P.rig.bones.Hips.getWorldPosition(_h1).y - P.g.getWorldPosition(_h2).y; P.g.rotation.copy(r);
}
// Feet first through a hatch (never head first): the hips ride the path the chapter gives (hipX, hipY, z), the body
// leans back as it goes (e 0 standing .. 1 on their back), knees tucking so the legs lead through the opening.
// yaw: the way they face (toward the hatch). Follow it with I.settle() into the couch.
export function feetFirst(P, e, hipX, hipY, z = 0, yaw = -Math.PI / 2, lean = 1.4, tuck = 0.62) {
  hip(P);
  const ph = -lean * e, k = tuck * e, hl = (P._hip ?? 0.95) + (0.57 - (P._hip ?? 0.95)) * k;
  P.sitting = e > 0.01; P.sitK = k; P.seatH = hl; if (!P.sitting && P.inner) P.inner.position.y = 0;
  P.g.rotation.set(ph, yaw, 0, 'YXZ');   // (all three: nothing left over from the walk)
  P.g.position.set(hipX - hl * Math.sin(ph) * Math.sin(yaw), hipY - hl * Math.cos(ph), z - hl * Math.sin(ph) * Math.cos(yaw));
}
function seating(I, pos, euler, size = 1) {
  const sc = (P, k) => { if (P.size0 == null) P.size0 = P.g.scale.x; P.g.scale.setScalar(P.size0 * (1 + (size - 1) * k)); };
  const q1 = new THREE.Quaternion().setFromEuler(euler);
  I.seat = (P) => { hip(P); sit(P, true); P.sitK = 1; P.seatH = undefined; P.pose = 'idle'; P.look = null; P.g.visible = true; P.g.position.copy(pos); P.g.rotation.copy(euler); P.from = null; sc(P, 1); };
  I.unseat = (P) => { sit(P, false); P.sitK = undefined; P.seatH = undefined; P.from = null; if (P.inner) P.inner.position.y = 0; sc(P, 0); };
  I.settle = (P, k) => {
    if (!P.from) P.from = { p: P.g.position.clone(), q: P.g.quaternion.clone(), sitK: P.sitting ? P.sitK ?? 1 : null, seatH: P.seatH };
    const e = k * k * (3 - 2 * k);
    if (P.from.sitK != null && k < 1) { P.sitK = P.from.sitK + (1 - P.from.sitK) * e; P.seatH = (P.from.seatH ?? 0.57) + (0.57 - (P.from.seatH ?? 0.57)) * e; }
    if (k >= 1) { I.seat(P); return; }
    if (e > 0.45 && !P.sitting) { hip(P); sit(P, true); P.pose = 'idle'; }
    P.g.position.lerpVectors(P.from.p, pos, e); _q.copy(P.from.q).slerp(q1, e); P.g.rotation.setFromQuaternion(_q, euler.order); sc(P, e);
  };
  return I;
}

// ---------- Vostok / Voskhod / Soyuz on the pad: the hatch in the nose cover, the ball behind it ----------
// g: the tower scene's group. HX, HY: the hatch's middle on the hull (the hatch looks along +x).
export function vostokInside(g, { HX, HY, skins = [], rocket = null, skinY = 0 }) {
  const I = { group: new THREE.Group() }, R = 1.1, C = V(HX - 1.2, HY - 0.1, 0);
  g.add(I.group);
  // the holes: through the painted nose cover, and a ball's worth of the rocket's own nose where the cabin is
  for (const s of skins) cut(s, { holes: [{ at: V(HX - 0.015, HY - skinY, 0), r: 0.455 }] });
  if (rocket) { rocket.updateMatrixWorld(true); cut(rocket, { holes: [{ at: rocket.worldToLocal(g.localToWorld(C.clone())), r: R + 0.12 }] }); }
  // the hatch ring you climb through: a short steel throat with its bolt flange
  { const pts = [[0.45, -0.32], [0.45, 0.03], [0.53, 0.03], [0.53, -0.02]].map(([r, y]) => new THREE.Vector2(r, y));
    const ring = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ color: 0x8a8e90, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide }));
    ring.rotation.z = -Math.PI / 2; ring.position.set(HX, HY, 0); I.group.add(ring); }
  // the ball: cream padded lining in quilted panels, straps, cable runs, stencils
  const liningT = canvasTex(1024, 512, (c, w, h) => { const r = rng(5); c.fillStyle = '#b9b29a'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const gl = c.createRadialGradient(x + 32, y + 28, 4, x + 32, y + 32, 46); gl.addColorStop(0, 'rgba(255,250,230,0.5)'); gl.addColorStop(1, 'rgba(60,54,40,0.35)'); c.fillStyle = gl; c.fillRect(x, y, 64, 64); c.fillStyle = '#5a5444'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(50,46,36,0.6)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = 0; i < 7; i++) { c.strokeStyle = ['#2a2c2a', '#6a2a20', '#3a4a5a'][i % 3]; c.lineWidth = 5 + r() * 5; c.beginPath(); const y0 = h * (0.2 + r() * 0.6); c.moveTo(0, y0); c.bezierCurveTo(w * 0.3, y0 + 40, w * 0.6, y0 - 50, w, y0); c.stroke(); }
    c.fillStyle = '#3a3c38'; c.font = 'bold 20px sans-serif'; for (let i = 0; i < 9; i++) c.fillText(['КИСЛОРОД', 'НЕ ТРОГАТЬ', 'НАЗ', 'ВОДА', 'ПИЩА'][i % 5], r() * w * 0.9, 40 + r() * (h - 60)); });
  liningT.wrapS = THREE.RepeatWrapping; liningT.repeat.x = -1;   // (seen from the inside: keep the stencils the right way round)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), new THREE.MeshStandardMaterial({ map: liningT, side: THREE.BackSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: liningT, emissiveIntensity: 0.4 }));
  ball.position.copy(C); I.group.add(ball);
  // the ejection seat (side on to the hatch), the instrument board with its little globe on the far wall,
  // a porthole, the food locker, the radio, the cabin lamp
  const k = new Kit(), sy = C.y - 0.62;
  k.box(0.56, 0.1, 0.52, 0x4a5048, [C.x, sy, 0.1]); k.box(0.6, 0.16, 0.6, 0x5a5e5c, [C.x, sy - 0.13, 0.08]);
  k.box(0.56, 0.95, 0.1, 0x4a5048, [C.x, sy + 0.44, -0.24], [-0.16, 0, 0]); k.box(0.34, 0.24, 0.12, 0x3a3c3a, [C.x, sy + 1.0, -0.33], [-0.16, 0, 0]);
  for (const sx of [-1, 1]) { k.box(0.06, 0.2, 0.5, 0x6a6e6c, [C.x + sx * 0.3, sy + 0.14, 0.1]); k.box(0.05, 0.9, 0.06, 0x8a8e8c, [C.x + sx * 0.3, sy + 0.4, -0.3], [-0.16, 0, 0]); }
  k.cyl(0.05, 0.05, 0.5, 8, 0xc8c8c0, [C.x, sy - 0.3, -0.3], [0.3, 0, 0]);                                    // the seat's rocket tube
  k.box(0.1, 0.5, 0.78, 0x4f5c5c, [C.x - 0.86, C.y + 0.08, 0.1]);                                                // the board's case
  k.box(0.3, 0.3, 0.4, 0x6a6e60, [C.x - 0.7, C.y - 0.6, 0.55]); k.box(0.24, 0.2, 0.3, 0x3a3c3a, [C.x - 0.72, C.y - 0.36, -0.62]);
  k.cyl(0.17, 0.17, 0.05, 20, 0x8a8e90, [C.x - 0.62, C.y + 0.72, 0.42], [0, 0, 1.0]);                             // porthole rim
  k.cyl(0.05, 0.05, 0.04, 10, 0x2a2a2a, [C.x - 0.2, C.y + 1.0, 0.0]);
  for (let i = 0; i < 5; i++) k.cyl(0.018, 0.018, 0.9, 6, [0x2a2c2a, 0x6a2a20, 0x8a8a80][i % 3], [C.x - 0.55 - i * 0.03, C.y + 0.55, -0.45 + i * 0.05], [1.2, 0, 0.5]);
  I.group.add(k.mesh(lit()));
  { const Pn = panelMesh(0.52, 0.406, { seed: 21, base: '#5a6a6a', russian: true, dense: 0.6, gauges: 3, photo: 'vostok2.webp', relief: 'vostok', frame: false, special: [{ name: 'globe', u: 0.26, v: 0.717, s: 0.2, kind: 'globe' }, { name: 'timer', u: 0.62, v: 0.9, s: 0.06, kind: 'timer', text: '00:00' }] });   // (the cabin's own panel, in real 3D: js/era3/cabin.js)
    Pn.group.position.set(C.x - 0.8, C.y + 0.08, 0.1); Pn.group.rotation.y = Math.PI / 2; Pn.mesh.material.emissiveIntensity = 0.7; I.group.add(Pn.group);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ color: 0xbfd8f0 })); glass.position.set(C.x - 0.6, C.y + 0.74, 0.41); glass.rotation.set(0, Math.PI / 2, 0); glass.rotateX(-1.0 * 0 + 0.5); I.group.add(glass);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); lamp.position.set(C.x - 0.2, C.y + 0.975, 0); lamp.rotation.x = Math.PI / 2; I.group.add(lamp); }
  I.C = C;
  return seating(I, V(C.x, sy - 0.42, -0.12), new THREE.Euler(-0.14, 0, 0, 'YXZ'));
}

// ---------- Mercury on the pad: the hatch in the side of the cone ----------
// The capsule stands on its heat shield (at y = BASE); the hatch is at height HH, HR out from the axis, leaning
// TILT with the cone. Inside: the astronaut lies on his back in the contour couch, knees up, the panel over him.
export function mercuryInside(g, { BASE, HR, HH, TILT, capsule }) {
  const I = { group: new THREE.Group() }; g.add(I.group);
  if (capsule) { capsule.updateMatrixWorld(true); const at = (dy) => capsule.worldToLocal(g.localToWorld(V(HR - Math.sin(TILT) * dy - 0.02, HH + Math.cos(TILT) * dy, 0)));
    cut(capsule, { holes: [{ at: at(0.11), r: 0.31 }, { at: at(-0.11), r: 0.31 }, { at: capsule.worldToLocal(g.localToWorld(V(0, BASE + 0.62, 0))), r: 0.5 }] }); }
  const rad = (y) => 0.95 - 0.36 * (y - BASE) - 0.05;
  // the cabin wall from the inside: grey-green painted metal, stringers, wire bundles, labels
  const wallT = canvasTex(1024, 512, (c, w, h) => { const r = rng(8); c.fillStyle = '#6f786c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '30,34,30' : '200,205,190'},${0.03 + r() * 0.05})`; c.fillRect(r() * w, r() * h, 6 + r() * 60, 4 + r() * 30); }
    c.strokeStyle = 'rgba(40,44,40,0.7)'; c.lineWidth = 4; for (let x = 0; x <= w; x += 85) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (const y of [0.3, 0.62]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
    c.fillStyle = 'rgba(30,32,30,0.8)'; for (let x = 0; x <= w; x += 85) for (let y = 10; y < h; y += 26) { c.beginPath(); c.arc(x + 8, y, 2.2, 0, 7); c.fill(); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = ['#1e201e', '#a8a290', '#7a3020'][i % 3]; c.lineWidth = 6; c.beginPath(); const y0 = h * (0.15 + r() * 0.7); c.moveTo(0, y0); c.bezierCurveTo(w * 0.3, y0 + 30, w * 0.7, y0 - 30, w, y0); c.stroke(); }
    for (let i = 0; i < 10; i++) { const x = r() * w * 0.9, y = r() * h * 0.85; c.fillStyle = '#2c2e30'; c.fillRect(x, y, 70, 44); c.fillStyle = '#d8d4c0'; c.font = 'bold 13px sans-serif'; c.fillText(['O2 EMER', 'FUSE', 'CABIN', 'SUIT FAN', 'RESCUE'][i % 5], x + 5, y + 16); for (let j = 0; j < 4; j++) { c.fillStyle = ['#c8c8c0', '#e0a030'][j % 2]; c.fillRect(x + 6 + j * 15, y + 24, 8, 12); } } });
  wallT.wrapS = THREE.RepeatWrapping; wallT.repeat.x = -1;
  const pts = [[0.02, BASE + 0.1], [rad(BASE + 0.1), BASE + 0.1], [rad(BASE + 1.55), BASE + 1.55], [0.02, BASE + 1.6]].map(([r, y]) => new THREE.Vector2(r, y));
  const wall = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ map: wallT, side: THREE.BackSide, roughness: 0.85, emissive: 0xffffff, emissiveMap: wallT, emissiveIntensity: 0.4 }));
  I.group.add(wall); I.wall = wall;
  // the hatch frame on the hull
  const fk = new Kit(), fr = new THREE.Group(); fr.rotation.order = 'YXZ'; fr.rotation.y = Math.PI / 2; fr.rotation.x = -TILT; fr.position.set(HR + 0.005, HH, 0);
  for (const s of [-1, 1]) { fk.box(0.05, 0.76, 0.05, 0x4a4e52, [s * 0.32, 0, -0.01]); fk.box(0.69, 0.05, 0.05, 0x4a4e52, [0, s * 0.37, -0.01]); }
  fr.add(fk.mesh(lit({ emissive: 0x000000, metalness: 0.6, roughness: 0.45 }))); I.group.add(fr);
  // the contour couch (he lies on his back, head away from the lift side, knees up), the hand controller,
  // the survival pack, the periscope housing and the panel over his chest
  // (the couch lies with its head end under the hatch: he comes in feet first and slides straight down onto his back,
  // with no turn on the way, and his helmet and chest stay in sight through the opening)
  const fitG = new THREE.Group(); fitG.rotation.y = -Math.PI / 2; I.group.add(fitG);
  const k = new Kit(), y0 = BASE + 0.2;
  k.box(0.5, 0.1, 0.86, 0xb9b4a4, [0, y0, -0.3]); k.box(0.3, 0.12, 0.26, 0xa8a290, [0, y0 + 0.03, -0.72]);            // back and head rest
  for (const s of [-1, 1]) k.box(0.07, 0.2, 0.8, 0x9a9684, [s * 0.27, y0 + 0.08, -0.3]);
  k.box(0.5, 0.44, 0.1, 0xb9b4a4, [0, y0 + 0.24, 0.16]); k.box(0.5, 0.1, 0.36, 0xb9b4a4, [0, y0 + 0.47, 0.36]);        // under the thighs and calves
  k.box(0.5, 0.2, 0.06, 0x8a8674, [0, y0 + 0.5, 0.55]);                                                              // the foot rest
  k.box(0.06, 0.16, 0.06, 0x2a2a2a, [0.34, y0 + 0.3, -0.05]); k.box(0.3, 0.22, 0.3, 0xc86a20, [-0.5, y0 + 0.08, 0.3]);
  k.cyl(0.11, 0.11, 0.3, 14, 0x3a3c3e, [0, y0 + 0.98, -0.2]);
  k.box(0.16, 0.5, 0.2, 0x4a4e4c, [-0.45, y0 + 0.5, -0.4], [0, 0, -0.34]); k.box(0.12, 0.3, 0.3, 0x3a3c3a, [-0.3, y0 + 0.75, 0.3], [0, 0, -0.34]);
  fitG.add(k.mesh(lit()));
  { const Pn = panelMesh(0.70, 0.473, { seed: 12, base: '#2c2e30', dense: 0.8, gauges: 4, photo: 'mercury2.webp', relief: 'mercury', frame: false, depth: 0.14, skirtCol: '#6c716d', outline: MERCURY_OUTLINE, special: [{ name: 'periscope', u: 0.459, v: 0.32, s: 0.13, kind: 'screen' }, { name: 'abort', u: 0.144, v: 0.868, s: 0.06, kind: 'light', text: 'ABORT' }, { name: 'timer', u: 0.545, v: 0.75, s: 0.1, kind: 'timer', text: '00:00:00' }] }); Pn.group.scale.setScalar(0.74);   // (the cabin's own panel, in real 3D)
    Pn.group.position.set(-0.1, y0 + 0.86, -0.2); Pn.group.rotation.order = 'YXZ'; Pn.group.rotation.y = Math.PI / 2; Pn.group.rotation.x = 0.75; Pn.mesh.material.emissiveIntensity = 0.7; fitG.add(Pn.group); }
  return seating(I, V(-0.6, y0 + 0.06, 0), new THREE.Euler(-Math.PI / 2 + 0.18, -Math.PI / 2, 0, 'YXZ'), 0.88);   // (a tight fit: the real couch was moulded to each man)
}
