// Era 3: the white room at the top of the launch tower, where every American crew boards.
// The room, the spacecraft's flank and its hatch doors are Blender models (tools/blender/whiteroom.py); behind the
// open hatch stands the REAL cabin (js/era3/cabin.js, its hatches open), on its tail as it is on the pad. The crew,
// suited and helmeted, step up one at a time. Apollo: each takes the grab bar over the hatch in both hands, hangs
// from it, lifts his knees and swings his legs and then his hips in through the opening, lets himself down and
// slides on his back into his own couch (Gemini's hatches lie open on top: there they hold the rim and sit in).
// They stay lying in their seats, in plain sight through the hatch. Then the closeout technician swings it shut.
// The same hull, hatch and swing serve the simulator in Building 5 (js/era3/simulator.js): hatchGeo, hatchDoor,
// swingAboard.
//
//   const W = whiteRoom(chapter, { name: 'white', crew: ['borman', 'lovell', 'anders'], craft: 'apollo' | 'gemini',
//                                  place: { lat, year, sunLon }, sunAz, sign: 'WHITE ROOM  ·  LEVEL 320', update(dt) });
//   await W.play(D)            everyone boards in turn, then the hatch shuts (hands-free)
//   W.st.board = n             or drive it yourself: the first n of the crew go in;  W.st.hatch = 1 shuts the hatch
//   aboard: [['aldrin', 0], ['collins', 2]] seats crew who are already in (couch 0 left, 1 middle, 2 right); seats: [1] the couches `crew` take
//   W.wendt, W.tech, W.crew    the people, for a chapter's own business (Apollo 11's key to the Moon)
// Stand the player at W.YOU, facing W.YAW (compass degrees).
import * as THREE from 'three';
import { person, wear, folkReset, sit } from './folk.js';
import { loadAll, copy } from './craft.js';
import { clank } from './fx.js';
import { outlook } from './outlook.js';
import { wallArt, hang } from './dressing.js';
import { lerp, damp } from '../util.js';
import { cabin, dressCabin } from './cabin.js';
import { hip as hipHeight } from './hatchview.js';
import { setPieces } from './cabinset.js';

const M = await loadAll(['props/helmet_apollo', 'props/helmet_gemini']);
const piece = await setPieces('whiteroom');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const seg = (k, a, b) => clamp01((k - a) / (b - a));
const EYE = 1.6;
// where each cabin stands behind the room's south side (the same numbers as tools/blender/whiteroom.py):
// cabin (x, y, z) → room (−x, −z + ty, tz − y)
const CRAFT = {
  apollo: { prof: [[1.95, 0.9], [1.95, 0.6], [1.6, -0.2], [1.0, -1.25], [0.55, -1.95], [0.42, -2.05]], ty: 0.92, tz: 5.3, th: 0.09, hatches: [[0, -0.2, 0.8, 0.9]], door: [0.86, 0.96], open: 1.95, order: [0, 2, 1], seats: [0, 1, 2] },
  gemini: { prof: [[1.15, 0.75], [1.15, 0.5], [0.95, -0.2], [0.62, -0.95], [0.42, -1.3]], ty: 0.6, tz: 4.4, th: 0.06, hatches: [[-27, -0.5, 0.62, 1.2], [27, -0.5, 0.62, 1.2]], door: [0.66, 1.24], open: 1.75, order: [0, 1], seats: [0, 1] },
};
const HOMES = [[-0.2, 0.5], [0.3, -0.2], [0.95, -0.65]];

// The hull's own geometry (the same as Blender's), in the white room's frame: R(z) its radius and slope, at(a, z, lift) a
// point on the outer skin, and for each hatch its rim: middle, axes, where hands take hold of the rim either side at
// chest height, the sill, the top, and (Apollo) the grab bar overhead (tools/blender/whiteroom.py BAR_UP, BAR_OUT).
const GEO = {};
export function hatchGeo(craft) {
  if (GEO[craft]) return GEO[craft];
  const c = CRAFT[craft], gem = craft === 'gemini';
  const R = (z) => { const P = c.prof; for (let i = 0; i < P.length - 1; i++) { const [r0, z0] = P[i], [r1, z1] = P[i + 1]; if ((z0 - z) * (z1 - z) <= 0 && z0 !== z1) return [r0 + (r1 - r0) * (z - z0) / (z1 - z0), (r1 - r0) / (z1 - z0)]; } return [P[0][0], 0]; };
  const at = (a, z, lift = 0) => { const [r, k] = R(z), ar = a * Math.PI / 180, q = Math.hypot(1, k); return V(-((r + c.th) * Math.sin(ar) + Math.sin(ar) / q * lift), -(z - k / q * lift) + c.ty, c.tz - (EYE + (r + c.th) * Math.cos(ar) + Math.cos(ar) / q * lift)); };
  const rims = c.hatches.map(([ha, hz, w, h]) => {
    const cen = at(ha, hz), Y = at(ha, hz - 0.02).sub(at(ha, hz + 0.02)).normalize(), Z = at(ha, hz, 0.1).sub(cen).normalize(), X = new THREE.Vector3().crossVectors(Y, Z).normalize();
    Z.crossVectors(X, Y);
    const [r0, k0] = R(hz), q0 = Math.hypot(1, k0), top = at(ha, hz - h / 2 / q0);
    return { cen, X, Y, Z, w, h, left: at(ha + (w / 2 + 0.03) / r0 * 57.3, hz - 0.12, 0.04), right: at(ha - (w / 2 + 0.03) / r0 * 57.3, hz - 0.12, 0.04), sill: at(ha, hz + h / 2 / q0), top,
      bar: gem ? null : V(cen.x, top.y + 0.5, top.z - 0.45) };
  });
  return (GEO[craft] = { c, gem, R, at, rims });
}
// A hatch door on its hinge (a pivot to add to the white room's frame): pivot.userData.set(k) swings it, 1 open .. 0 shut;
// userData.grip is where a hand holds it.
export function hatchDoor(craft, i = 0) {
  const { c, gem, rims } = hatchGeo(craft), { cen, X, Y, Z } = rims[i];
  // Apollo: hinged on the east side; Gemini: each on its outboard edge
  const s = gem ? Math.sign(X.x * cen.x) || 1 : Math.sign(X.x) || 1;
  const pivot = new THREE.Group(), qb = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  pivot.position.copy(cen).addScaledVector(X, s * c.door[0] / 2).addScaledVector(Z, 0.05);
  const door = piece(craft + '_hatch'); if (door) { door.position.set(-s * c.door[0] / 2, 0, 0); pivot.add(door); }
  const grip = new THREE.Object3D(); grip.position.set(-s * c.door[0] * 0.8, -c.door[1] * 0.18, 0.1); pivot.add(grip);
  pivot.userData = { qb, s, open: c.open, k: 1, grip, set(k) { pivot.userData.k = k; pivot.quaternion.copy(qb).multiply(_q.setFromAxisAngle(_y, s * c.open * k)); } };
  pivot.userData.set(1);
  return pivot;
}
// Where a boarder stands on the step before the hatch (frame coordinates), facing it.
export const STEP_Y = 0.22;
export function standAt(rim, out = new THREE.Vector3()) { return rim.bar ? out.set(rim.cen.x, STEP_Y, rim.bar.z - 0.36) : out.set(rim.cen.x, STEP_Y, rim.sill.z - 0.55); }
// (shoulder height, measured like the hips': on the model's own skeleton while it stands upright)
const _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3();
function shoulderHeight(P) {
  if (P._sh != null || !P.rig?.bones.LeftArm || !P.inner) return;
  const r = P.g.rotation.clone(), iy = P.inner.position.y; P.g.quaternion.identity(); P.inner.position.y = 0; P.g.updateWorldMatrix(true, true);
  P._sh = P.rig.bones.LeftArm.getWorldPosition(_s1).y - P.g.getWorldPosition(_s2).y; P.g.rotation.copy(r); P.inner.position.y = iy;
}
export function measure(P) { hipHeight(P); shoulderHeight(P); }
// From the step into the couch. P stands at standAt(rim) facing the hatch (+z of `frame`, the group P.g is a child of);
// k runs 0.24 (standing there) .. 1 (lying in the couch `P.spot` of cabin C). They are driven by the hips.
//  Apollo (rim.bar): both hands up onto the bar; the weight goes onto the arms, the knees come up, and the body swings
//  under the bar like a pendulum, leaning back, legs then hips going in through the opening; then the hands come down
//  to the rim, they let themselves down the couch on their back, and across into their own couch.
//  Gemini: hold the rim, sit back on the sill, legs in, slide down.
const _hip = V(0, 0, 0), _b = V(0, 0, 0), _st = V(0, 0, 0);
export function swingAboard(P, k, { frame, C, rim = P.rim }) {
  P.pose = 'idle'; P.look = null;
  const hs = (P._hip ?? 0.95), stand = standAt(rim, _st);
  const fin = _b.copy(P.spot.pos).add(_hip.set(0, 0.57, 0)); C.group.localToWorld(fin); frame.worldToLocal(fin);
  const slide = ease(seg(k, 0.52, 0.8)), across = ease(seg(k, 0.8, 0.97)), rest = seg(k, 0.93, 1);
  const hipC = V(rim.cen.x, fin.y + 0.04, fin.z);
  let pitch, hip, hold, holdRim;
  if (rim.bar) {
    const sh = P._sh ?? hs + 0.47, T = sh - hs, bar = rim.bar, sw = ease(seg(k, 0.31, 0.52));
    // the shoulders hang from the bar: behind it as they reach up, under it as the legs go in
    const dy = bar.y - (stand.y + sh), dz = bar.z - stand.z, L0 = Math.hypot(dy, dz), ph0 = Math.atan2(dz, dy);
    const L = lerp(L0, Math.min(L0, 0.56), sw), ph = lerp(ph0, -0.12, sw), th = 1.0 * sw;
    const sy = bar.y - L * Math.cos(ph), sz = bar.z - L * Math.sin(ph);
    hip = V(rim.cen.x, sy - T * Math.cos(th), sz + T * Math.sin(th)).lerp(hipC, slide);
    pitch = -(th + (Math.PI / 2 - 1.0) * ease(seg(slide, 0, 0.5)));
    // knees up to clear the sill, legs out straight as they go through, knees up again in the couch
    const tuck = 0.85 * ease(seg(k, 0.31, 0.4));
    P.sitK = lerp(lerp(tuck, 0.3, ease(seg(k, 0.41, 0.52))), 1, ease(seg(slide, 0.3, 1)));
    P.sitting = k > 0.31;
    hold = k > 0.255 && k < 0.6 ? 1 : 0; holdRim = k >= 0.6 && k < 0.72 ? 1 : 0;
  } else {
    const swing = ease(seg(k, 0.3, 0.52));
    // (sat back on the sill, leaning, legs inside; then lying right back as they slide in under the rim)
    pitch = -Math.PI / 2 * (0.55 * swing + 0.45 * ease(seg(slide, 0, 0.35))); P.sitK = ease(seg(k, 0.3, 0.46)); P.sitting = true;
    // the hips' path: over the step → level with the opening, just outside → down the middle couch → their own couch
    hip = stand.clone().add(V(0, hs, 0)).lerp(V(rim.cen.x, rim.sill.y + 0.2, rim.sill.z - 0.2), swing).lerp(hipC, slide);
    hold = 0; holdRim = seg(k, 0.25, 0.3) * (1 - seg(k, 0.6, 0.7)) > 0.5 ? 1 : 0;
  }
  hip.y += Math.sin(slide * Math.PI) * 0.04;
  hip.lerp(fin, across); hip.y += Math.sin(across * Math.PI) * 0.22;
  const hl = lerp(hs, 0.57, P.sitK); P.seatH = hl; if (!P.sitting && P.inner) P.inner.position.y = 0;
  P.g.rotation.order = 'YXZ'; P.g.rotation.set(pitch, 0, 0);
  P.g.position.set(hip.x, hip.y - hl * Math.cos(pitch), hip.z - hl * Math.sin(pitch));
  // hands: on the bar while they swing in, on the rim as they let themselves down, then free, then onto their own armrests
  if (rest > 0 && P.spot.rests) { P.ik = P.ikRest || (P.ikRest = { LeftHand: { to: P.spot.rests[0], k: 1, ease: 3 }, RightHand: { to: P.spot.rests[1], k: 1, ease: 3 } }); return; }
  const ik = P.ik = P.ikRim || (P.ikRim = { LeftHand: { to: new THREE.Vector3(), pole: null }, RightHand: { to: new THREE.Vector3(), pole: null } });
  for (const key in ik) {
    const left = key === 'LeftHand', T = ik[key]; T.k = hold || holdRim; T.ease = hold ? 7 : 5;
    // (a hand that has let go keeps its last target while it eases off)
    if (hold) { T.to.set(rim.bar.x + (left ? 0.23 : -0.23), rim.bar.y - 0.035, rim.bar.z - 0.03); frame.localToWorld(T.to); T.pole = [left ? 0.5 : -0.5, -0.5, 0.7]; }
    else if (holdRim || !rim.bar) { T.to.copy(left ? rim.left : rim.right); frame.localToWorld(T.to); T.pole = null; }
  }
}

export function whiteRoom(ch, { name = 'white', crew = [], craft = 'apollo', place, sunAz = 100, sign = 'WHITE ROOM  ·  LEVEL 320', update = null, aboard = [], seats = null } = {}) {
  const gem = craft === 'gemini', c = CRAFT[craft];
  folkReset();
  const g = new THREE.Group();
  for (const n of ['room', craft + '_bay']) { const m = piece(n); if (m) g.add(m); }
  const { R, at, rims } = hatchGeo(craft);
  // the real cabin behind the hatch, stood on its tail, its lights on, every couch waiting
  const C = cabin(craft, { open: true, all: true, couchUp: gem ? 0 : 0.95 });
  C.group.quaternion.setFromAxisAngle(V(1, 0, 0), -Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)); C.group.position.set(0, c.ty, c.tz);
  g.add(C.group); dressCabin(C).catch(() => {}); C.lights(true, gem ? 1.3 : 0.55);   // (soft: seen from the bright white room, a strong cabin light washes the inside out to a white blank)
  // the hatch doors, each on its hinge line along the hull
  const hinges = rims.map((_, i) => { const h = hatchDoor(craft, i); g.add(h); return h; });
  // the view out of the east window, the signs
  outlook(g, { w: 3.4, d: 3.2 }, 'e', 'sea', { floor: 30, at: 0.2, seed: 6 });
  { const RM = { w: 3.4, d: 3.2 };
    hang(g, wallArt('sign', { w: 1.2, h: 0.26, text: sign, bg: '#1a2a5a', fg: '#f0ece0' }), RM, 'n', -0.6, 2.05); hang(g, wallArt('notice', { w: 0.5, h: 0.42, seed: 7 }), RM, 'n', -0.7, 1.45); hang(g, wallArt('sign', { w: 0.8, h: 0.22, text: 'CLOSEOUT CREW ONLY', bg: '#e8e8e4', fg: '#b02018' }), RM, 'w', 0.6, 2.05);
    hang(g, wallArt('status', { w: 0.7, h: 0.5, seed: 9, text: 'HATCH CHECKLIST' }), RM, 'w', 0.75, 1.45); hang(g, wallArt('clock', { w: 0.3, seed: 8 }), RM, 'e', -1.0, 2.0); }
  // the pad leader, his technician, and the crew
  const W = { group: g, st: { board: 0, hatch: 0 }, YOU: { x: -1.25, z: -1.1 }, YAW: 120, hinges, cabin: C };
  W.wendt = person(g, 'wendt', V(1.0, 0, 0.35), -Math.PI / 2 - 0.3); W.wendt.look = V(-0.3, 1.7, 0.4);
  const techHome = V(-1.15, 0, 0.9);
  W.tech = person(g, 'pad_worker', techHome.clone(), 1.0); W.tech.look = V(0, 1.4, 1.5);
  const helmet = gem ? M.helmet_gemini : M.helmet_apollo;
  W.crew = crew.map((m, i) => { const [x, z] = HOMES[Math.max(0, c.order.filter((j) => j < crew.length).indexOf(i))]; const P = person(g, m, V(x, 0, z), i ? 0.3 : Math.PI / 2 + 0.2); wear(P, copy(helmet), { lift: -0.05, size: 1 }); P.look = V(0.85, 1.7, 0.45); P.home = V(x, 0, z); P.yaw0 = P.g.rotation.y;
    P.rim = rims[Math.min(gem ? i : 0, rims.length - 1)]; P.spot = C.crew[(seats || c.seats)[i] ?? i]; P.k = 0; return P; });
  // crew who boarded before you came up: already strapped into their couches (aboard: [[model, couch], ...])
  // (laid in exactly as a boarder ends up: on their back, hips on the couch, head toward the hatch wall, hands on the armrests)
  W.aboard = aboard.map(([m, i]) => { const P = person(g, m, V(0, 0, 0), 0); wear(P, copy(helmet), { lift: -0.05, size: 1 }); P.spot = C.crew[i]; return P; });
  const layIn = (P) => { if (P._hip == null) { if (!P.rig) return; hipHeight(P); }   // (their hip height, measured once while still upright)
    const fin = P.spot.pos.clone().add(V(0, 0.57, 0)); C.group.localToWorld(fin); g.worldToLocal(fin);
    P.pose = 'idle'; P.look = null; P.sitting = true; P.sitK = 1; P.seatH = 0.57; P.g.rotation.order = 'YXZ'; P.g.rotation.set(-Math.PI / 2, 0, 0); P.g.position.set(fin.x, fin.y, fin.z + 0.57);
    if (P.spot.rests && !P.ik) P.ik = { LeftHand: { to: P.spot.rests[0], k: 1, ease: 3 }, RightHand: { to: P.spot.rests[1], k: 1, ease: 3 } }; };
  ch.people.push(...W.aboard);
  ch.people.push(W.wendt, W.tech, ...W.crew);
  // the order they board in (Apollo: the commander to the far couch, then the other side, the middle one last)
  const order = c.order.filter((i) => i < W.crew.length);
  W.reset = () => { W.st.board = 0; W.st.hatch = 0; W.crew.forEach((P) => { P.k = 0; sit(P, false); P.sitK = 0; P.seatH = null; P.ik = null; if (P.inner) P.inner.position.y = 0; P.g.visible = true; P.g.position.copy(P.home); P.g.rotation.set(0, P.yaw0, 0); P.pose = 'idle'; P.look = V(0.85, 1.7, 0.45); });
    hinges.forEach((h) => h.userData.set(1)); W.tech.g.position.copy(techHome); W.tech.g.rotation.y = 1.0; W.tech.ik = null; W.tech.pose = 'idle'; };
  const _a = V(0, 0, 0);
  W.update = (dt) => {
    const F = ch.F || 1;
    g.updateMatrixWorld(true);
    W.aboard.forEach(layIn);
    order.forEach((ci, n) => {
      const P = W.crew[ci]; if (W.st.board <= n || !P.spot) return;
      P.k = Math.min(1, P.k + dt * F / 11); P.look = null;
      const rim = P.rim, stepY = STEP_Y, stand = standAt(rim, _a);
      const k = P.k;
      if (k < 0.24) {           // walk to the step and up onto it
        // (their hip and shoulder height, measured while they still stand upright)
        measure(P);
        const u = ease(k / 0.24); P.g.position.lerpVectors(P.home, stand, u); P.g.position.y = stepY * ease((u - 0.7) / 0.3);
        P.g.rotation.order = 'YXZ'; P.g.rotation.set(0, damp(P.g.rotation.y, u > 0.85 ? 0 : Math.atan2(stand.x - P.home.x, stand.z - P.home.z), 6, dt), 0); P.pose = u < 0.97 ? 'walk' : 'idle';
        return;
      }
      swingAboard(P, k, { frame: g, C });
    });
    // the technician steps up and swings the hatch shut, a hand on it all the way
    const shut = W.st.hatch ? 1 : 0; let moving = false;
    hinges.forEach((h) => { const k = damp(h.userData.k, shut ? 0 : 1, 1.1, dt); moving = moving || Math.abs(k - h.userData.k) > 0.0004; h.userData.set(k); });
    const T = W.tech, h0 = hinges[hinges.length - 1], post = _a.set(rims[rims.length - 1].cen.x - (gem ? -0.5 : 0.25), 0.22, rims[0].sill.z - 0.62);
    if (shut) { const d = T.g.position.distanceTo(post); if (d > 0.05) { T.g.position.lerp(post, Math.min(1, dt * 1.6 / Math.max(d, 0.05))); T.g.rotation.y = damp(T.g.rotation.y, Math.atan2(post.x - T.g.position.x, post.z - T.g.position.z), 5, dt); T.pose = 'walk'; }
      else { T.pose = 'idle'; T.g.rotation.y = damp(T.g.rotation.y, 0.25, 5, dt); h0.userData.grip.getWorldPosition(_b); const reach = _b.distanceTo(T.g.getWorldPosition(_hip).add(V(0, 1.3, 0))) < 0.8; T.ik = T.ik || { RightHand: { to: h0.userData.grip, k: 0, ease: 5 } }; T.ik.RightHand.k = reach ? 1 : 0; T.sitting = false; } }
    if (T.ik && T.rig && !T.sitting) { /* (standing people's IK runs in the pose code) */ }
    if (W.st.board && !W.st.hatch) W.wendt.look = V(0, 1.1, 1.5);
    update?.(dt);
  };
  W.play = async (D) => {
    for (let n = 0; n < order.length; n++) { W.st.board = n + 1; await D.until(() => W.crew[order[n]].k > (n === order.length - 1 ? 0.99 : 0.82), ch.fast ? 3 : 16); }
    await D.wait(ch.fast ? 0.2 : 1.2);
    W.st.hatch = 1; await D.until(() => hinges[0].userData.k < 0.04, ch.fast ? 2 : 6); clank(ch.G, V(0, 1, 1.9), 0.4);
    await D.wait(ch.fast ? 0.3 : 1.6);
  };
  ch.addScene(name, { group: g, bounds: 0.4, indoors: true, place, amb: 0.1, fogFar: 300,
    sky: () => { ch.G.sky.set(sunAz, 6); ch.lamp.position.set(0, 2.3, 0); ch.lamp.intensity = 2.4; ch.lamp.distance = 6; ch.lamp.color.setHex(0xf8f8ff); ch.lamp2.position.set(0, 1.5, gem ? 1.9 : 1.2); ch.lamp2.intensity = gem ? 0.9 : 0.35; ch.lamp2.distance = 3; ch.lamp2.color.setHex(0xfff4e8); },
    update: (dt) => W.update(dt) });
  return W;
}
const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);
