// Era 3: the recovery forces at a splashdown, modelled and baked in Blender (tools/blender/recovery.py →
// models/sets/recovery.glb). One helicopter, raft and net for every return (Apollo 8, 11, 13).
//
//   const H = seaKing();  scene.add(H.group);        Sikorsky SH-3D Sea King "Helicopter 66": nose toward −z, wheels on y 0
//   H.set(t, dt, { rotor: 0..1 })                    rotor 0: stopped, blades drooping (on deck); 1: turning (a blurred disc)
//   H.hoist(out)                                     where the hoist's cable leaves its arm (world), over the open door
//   const W = hoistLine(H);  scene.add(W.group);     the cable and the Billy Pugh net:  W.set(t, drop)  drop: metres of cable out
//     W.net is the net (its floor is its origin: seat someone on it), W.floor(out): the floor's middle (world)
//   const R = raft();                                a seven-man rubber raft: origin its middle on the waterline, long axis z
//   afloat(obj, sea, x, z, { yaw, sink, len, wid })  rides the swell of a js/era3/worlds.js sea: height and tilt (call each frame)
//   rotorWash(G, sea)  →  { group, set(t, dt, x, z, k) }   the downwash on the water (sea.userData.wash) and its blown spray
// The flotation collar is put on by js/era3/cm.js (descentRig().collar(true)).
import * as THREE from 'three';
import { setPieces } from './cabinset.js';
import { glowPoints } from '../wow/fx.js';
import { canvasTex } from '../util.js';

const piece = await setPieces('recovery');
export const recoveryPiece = (name) => piece(name);
// (Blender x, y, z → game x, z, −y)
export const SK = { mast: new THREE.Vector3(0, 4.25, -2.2), tail: new THREE.Vector3(-0.46, 4.36, 9.74), hoist: new THREE.Vector3(1.66, 2.56, -0.12), R: 9.45, tailR: 1.6 };
export const NET_TOP = 1.96, RAFT = { floor: -0.15, tube: 0.38, half: 0.625, len: 3.5 };

let glassM = null, discT = null, tailT = null;
// the turning rotor as the eye sees it: five broad smears in a faint disc, the yellow tips a thin ring
function discTex(tips) {
  return canvasTex(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2);
    const g = c.createRadialGradient(0, 0, 10, 0, 0, w / 2); g.addColorStop(0, 'rgba(40,44,44,0)'); g.addColorStop(0.15, 'rgba(40,44,44,0.10)'); g.addColorStop(0.93, 'rgba(40,44,44,0.16)');
    g.addColorStop(0.962, tips ? 'rgba(226,178,28,0.2)' : 'rgba(190,40,30,0.22)'); g.addColorStop(0.985, tips ? 'rgba(226,178,28,0.2)' : 'rgba(190,40,30,0.22)'); g.addColorStop(1, 'rgba(40,44,44,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, w / 2, 0, 6.3); c.fill();
    for (let b = 0; b < 5; b++) for (let i = 0; i < 26; i++) { const a = b * Math.PI * 2 / 5 + (i - 13) * 0.016; c.fillStyle = `rgba(34,38,38,${0.07 * (1 - Math.abs(i - 13) / 14)})`; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w / 2 * 0.94, a - 0.03, a + 0.03); c.closePath(); c.fill(); }
  });
}
function disc(R, cone, tex) {
  const geo = new THREE.CircleGeometry(R, 56); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.hypot(p.getX(i), p.getZ(i)) * cone);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true })); m.renderOrder = 3;
  return m;
}

export function seaKing({ lod = true } = {}) {
  const group = new THREE.Group(); group.name = 'sea_king';
  const body = piece('sea_king'), far = piece('sea_king_far'), glass = piece('sk_glass'), hub = piece('sk_hub'), blades = piece('sk_blades'), tail = piece('sk_tail');
  if (!body) return { group, set() {}, hoist: (out) => group.getWorldPosition(out), ok: false };
  if (!glassM) glassM = new THREE.MeshStandardMaterial({ color: 0x2a3a40, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide });
  if (!discT) { discT = discTex(true); tailT = discTex(false); }
  // (seen from below against a bright sky its shaded belly would go black: the sea's own light fills it in)
  for (const m of [body.material, far?.material]) if (m && !m.userData.fill) { m.userData.fill = true; m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; m.roughness = 0.6; }
  const near = new THREE.Group(); near.add(body); glass.material = glassM; glass.renderOrder = 2; near.add(glass);
  const head = new THREE.Group(); head.position.copy(SK.mast); head.add(hub, blades); near.add(head);
  const tailG = new THREE.Group(); tailG.position.copy(SK.tail); tailG.add(tail); near.add(tailG);
  if (lod && far) { const L = new THREE.LOD(); L.addLevel(near, 0); L.addLevel(far, 75); group.add(L); } else group.add(near);
  // the blurred discs are drawn at every distance (they are what you see of a far helicopter)
  const d1 = disc(SK.R, 0.05, discT); d1.position.copy(SK.mast); d1.position.y += 0.2; group.add(d1);
  const d2 = disc(SK.tailR, 0, tailT); d2.rotation.z = Math.PI / 2; d2.position.copy(SK.tail); d2.position.x -= 0.08; group.add(d2);
  const H = { group, ok: true, head, blades, tail: tailG, discs: [d1, d2], spin: 0,
    set(t, dt, { rotor = 1 } = {}) {
      H.spin += dt * rotor * 21;                                  // (about 200 turns a minute)
      const fast = rotor > 0.35;
      blades.visible = !fast; tail.visible = !fast; d1.visible = d2.visible = fast;
      d1.material.opacity = d2.material.opacity = Math.min(1, rotor * 1.2);
      head.rotation.y = fast ? H.spin : H.spin * 0.25; tailG.rotation.x = H.spin * 0.9;
      // (the smears drift slowly round, as a film camera catches them)
      d1.rotation.y = t * 2.3; d2.rotation.x = t * 3.1;
    },
    hoist(out = new THREE.Vector3()) { group.updateWorldMatrix(true, false); return out.copy(SK.hoist).applyMatrix4(group.matrixWorld); } };
  H.set(0, 0, { rotor: 0 });
  return H;
}

// The hoist's cable with the Billy Pugh net on its hook. Lives in the same parent as the helicopter (world axes).
export function hoistLine(H) {
  const group = new THREE.Group(), net = piece('net') || new THREE.Group(), hold = new THREE.Group();
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 5), new THREE.MeshBasicMaterial({ color: 0x3a3c3e }));
  const hook = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshLambertMaterial({ color: 0xb02a20 }));
  hold.add(net); group.add(cable, hook, hold);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();
  const W = { group, net: hold, sway: new THREE.Vector3(),
    set(t, drop, { yaw = 0, sway = 1 } = {}) {
      H.hoist(a); group.parent?.worldToLocal(a);
      // the net trails a little in the downwash and swings on the long cable
      const k = Math.min(1, drop / 10) * sway; W.sway.set(Math.sin(t * 0.9) * 0.22 * k, 0, Math.cos(t * 0.7 + 1) * 0.18 * k);
      b.copy(a).add(W.sway); b.y = a.y - drop;
      d.subVectors(a, b); const L = d.length();
      cable.position.copy(a).add(b).multiplyScalar(0.5); cable.scale.set(1, L, 1); cable.quaternion.setFromUnitVectors(UP, d.normalize());
      hook.position.copy(b); hook.position.y += 0.03;
      hold.position.copy(b); hold.position.y -= NET_TOP; hold.rotation.set(0, yaw + Math.sin(t * 0.5) * 0.25 * k, 0);
    },
    floor(out = new THREE.Vector3()) { return hold.getWorldPosition(out); } };
  return W;
}

export function raft() { const m = piece('raft') || new THREE.Group(); const g = new THREE.Group(); g.add(m); g.name = 'raft'; return g; }

// Something afloat on a js/era3/worlds.js sea: its height and its tilt follow the swell under it.
export function afloat(obj, sea, x, z, { yaw = 0, sink = 0, len = 3, wid = 1.6, k = 0.8 } = {}) {
  const h = sea.userData.height, c = Math.cos(yaw), s = Math.sin(yaw), l = len / 2, w = wid / 2;
  // (the object's own z axis lies along (s, c) in the world, its x axis along (c, −s))
  const hf = h(x - s * l, z - c * l), hb = h(x + s * l, z + c * l), hr = h(x + c * w, z - s * w), hl = h(x - c * w, z + s * w);
  obj.position.set(x, (hf + hb + hr + hl) / 4 - sink, z);
  obj.rotation.set(Math.atan2(hb - hf, len) * -k, yaw, Math.atan2(hr - hl, wid) * k, 'YXZ');
}

// The downwash of a hovering helicopter on the water: the sea's own wash pattern, and spray blown out low over it.
export function rotorWash(sea, n = 110) {
  const pts = glowPoints(n, { sizeScale: 420 }), U = pts.userData, P = Array.from({ length: n }, () => ({ a: 0, r: 99, y: 0, v: 0, life: 0 }));
  const group = new THREE.Group(); group.add(pts);
  return { group,
    set(t, dt, x, z, k = 1, R = 13) {
      sea.userData.wash?.(x, z, k > 0.02 ? R : 0, k);
      pts.visible = k > 0.02; if (!pts.visible) return;
      const y0 = sea.userData.height(x, z);
      P.forEach((p, i) => {
        p.life -= dt;
        if (p.life <= 0) { p.life = 0.7 + Math.random() * 1.3; p.a = Math.random() * 6.283; p.r = R * (0.3 + Math.random() * 0.25); p.v = 5 + Math.random() * 6; p.y = 0.15 + Math.random() * 0.4; p.vy = 0.4 + Math.random() * 1.6; }
        p.r += p.v * dt; p.y += p.vy * dt; p.vy -= 1.6 * dt; const f = Math.min(1, p.life) * k * 0.2;
        U.pos.set([x + Math.cos(p.a) * p.r, y0 + Math.max(0.05, p.y), z + Math.sin(p.a) * p.r], i * 3); U.col.set([f, f, f * 1.04], i * 3); U.size[i] = 0.5 + (1 - Math.min(1, p.life)) * 1.4;
      });
      U.commit();
    } };
}
