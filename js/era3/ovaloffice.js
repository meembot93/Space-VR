// Era 3: the Oval Office late on 20 July 1969, when President Nixon telephoned the Moon (Apollo 11 part 6, scene
// 'oval'). The whole room is a Blender model with its lamp light baked in (tools/blender/ovaloffice.py →
// models/sets/ovaloffice.glb): the curved walls, doors, bookcase niches, fireplace, the ceiling's seal, the rug, gold
// drapes and flags, the Wilson desk and everything on it, sofas, a television camera and its lights. Six pictures,
// six draw calls, shown unlit; lamps get a soft glow.
//   const g = ovalOffice();        the whole room (a Group; empty if the model is missing). The room's own space:
//                                  the three bow windows at -z, the fireplace at +z, the middle of the rug at 0, 0
//   OVAL.spot                      where the visitor stands and what they look at
//   OVAL.seat                      the President's chair: where his hips go and which way he faces
//   OVAL.hand, OVAL.ear, .grip...  his left hand's place on the blotter; where the handset lies along his cheek, from his head
//   ovalHandset()                  the green telephone's handset (grip along y, ear and mouth pieces toward +z)
//   phoneCord(from)                the cord from the telephone on the desk to the handset: cord.update(point in the room)
// The numbers match tools/blender/ovaloffice.py.
import * as THREE from 'three';
import { loadGLB } from '../models.js';
import { glowSprite } from '../wow/fx.js';

const SET = await loadGLB('sets/ovaloffice.glb').catch(() => null);

export const OVAL = {
  room: { w: 8.8, d: 10.9, h: 5.6 },
  spot: { x: -1.4, z: -1.8, look: [0, -4.2] },
  seat: { x: -0.012, z: -4.23, yaw: 0.15, hips: 0.53 },       // (hips 8 cm back from the middle of the seat; his own short legs reach the floor from 0.53)
  hand: [0.25, 0.815, -3.9],
  // from his head bone, in his head's own frame (x his left, y up, z forward; metres): his right ear and the corner of his
  // mouth, the middle of the handset's grip between them, and the wrist of the hand that holds it
  ear: [-0.125, 0.09, 0.0], mouth: [-0.05, -0.01, 0.12], grip: [-0.128, 0.04, 0.06], wrist: [-0.155, -0.01, 0.07],      // (the wrist outside and just below the middle of the grip: the hand lies up over it, clear of his face)
  phone: [-0.517, 0.805, -3.572],                              // where the cord leaves the telephone
  tv: { x: 0.95, z: -1.6, yaw: -2.2 },                         // a clear patch of rug for the television set he watches
  key: [-2.6, 2.4, -2.45], fill: [2.7, 2.4, -1.8],             // the two television lights (for lighting the people)
  // lamp glows: [x, y, z, size, colour]
  glows: [[1.192, 2.52, 5.076, 0.28], [0.968, 2.52, 5.15, 0.28], [-0.968, 2.52, 5.15, 0.28], [-1.192, 2.52, 5.076, 0.28], [0.82, 1.08, -2.94, 0.3],
    [-1.75, 1.23, 0.98, 0.8], [1.75, 1.23, 0.98, 0.8], [-2.594, 2.423, -2.449, 1.3, 0xfff2dc], [2.706, 2.432, -1.821, 1.3, 0xfff2dc]],
};

export function ovalOffice() {
  const g = new THREE.Group(); g.name = 'ovaloffice';
  if (!SET) return g;
  SET.scene.updateMatrixWorld(true);
  SET.scene.traverse((o) => {
    if (!o.isMesh || o.name === 'handset') return;
    const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    const map = o.material.map; if (map) map.anisotropy = 8;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: o.name === 'soft' ? THREE.DoubleSide : THREE.FrontSide }));   // (cloth is one sheet thick)
    m.name = 'oval_' + o.name; m.matrixAutoUpdate = false; g.add(m);
  });
  for (const [x, y, z, size, col] of OVAL.glows) { const s = glowSprite(col || 0xffd9a0, size, 0.7); s.position.set(x, y, z); g.add(s); }
  return g;
}

let handsetGeo = null;
export function ovalHandset() {
  const o = SET && SET.scene.getObjectByName('handset');
  if (!o) return new THREE.Group();
  if (!handsetGeo) { o.updateMatrixWorld(true); handsetGeo = o.geometry.clone(); handsetGeo.applyMatrix4(o.matrixWorld); handsetGeo.translate(0, -1.0, -300); }
  const m = new THREE.Mesh(handsetGeo, new THREE.MeshBasicMaterial({ map: o.material.map })); m.name = 'handset'; return m;
}

// The telephone's cord: a thin tube that sags from the telephone to wherever the handset is, redrawn only when it moves.
export function phoneCord(from = OVAL.phone, { n = 36, sides = 5, r = 0.0055, color = 0x3d5230 } = {}) {
  const pos = new Float32Array((n + 1) * sides * 3), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color })); mesh.name = 'phone_cord'; mesh.frustumCulled = false;
  const A = new THREE.Vector3(...from), last = new THREE.Vector3(1e9, 0, 0), p = new THREE.Vector3(), q = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const at = (k, B, out) => {                       // a hanging curve with the curl of a coiled cord
    out.lerpVectors(A, B, k); const sag = 0.16 * 4 * k * (1 - k); out.y -= sag * (0.4 + 0.6 * (1 - k));
    out.y += Math.sin(k * 150) * 0.004 * Math.sin(Math.PI * k); out.x += Math.cos(k * 150) * 0.004 * Math.sin(Math.PI * k); return out;
  };
  return { mesh, update(B) {
    if (B.distanceToSquared(last) < 1e-5) return; last.copy(B);
    for (let i = 0; i <= n; i++) {
      at(i / n, B, p); at(Math.min(1, i / n + 0.01), B, q); t.subVectors(q, at(Math.max(0, i / n - 0.01), B, v)).normalize();
      u.crossVectors(t, up).normalize(); v.crossVectors(u, t);
      for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r, o = (i * sides + j) * 3; pos[o] = p.x + u.x * c + v.x * s; pos[o + 1] = p.y + u.y * c + v.y * s; pos[o + 2] = p.z + u.z * c + v.z * s; }
    }
    geo.attributes.position.needsUpdate = true;
  } };
}
