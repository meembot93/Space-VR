// Era 3: the forecourt of the Manned Spacecraft Operations Building before dawn on a launch morning, where the crew
// walk out to the transfer van (Apollo 11 part 1, scene 'van'). Everything here is a Blender model with its lighting
// baked in (tools/blender/msob.py → models/sets/msob.glb): the building's entrance and lobby, the white Clark-Cortez
// van with its door open, security cars, the car park, road, lamps, rope lines. Four pictures, four draw calls, shown
// unlit; the fence's wire panels get a see-through wire picture, and the lamps get a soft glow.
//   const g = msobSet();          the whole place (a Group; empty if the model is missing)
//   MSOB.pathY(x, z)              the height of the ground on the crew's way out: lobby floor, ramp, forecourt, van step
//   MSOB.door, MSOB.inside        the van's doorway and a spot inside it, out of sight
//   ventilator()                  the portable air conditioner each astronaut carries (a lit prop, origin at its handle)
// The numbers match tools/blender/msob.py.
import * as THREE from 'three';
import { loadGLB } from '../models.js';
import { canvasTex } from '../util.js';
import { glowSprite } from '../wow/fx.js';

const SET = await loadGLB('sets/msob.glb').catch(() => null);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const MSOB = {
  van: { x: -2.6, z: -5.2 }, floor: 0.42,
  door: { x: -1.45, z: -5.91 }, inside: { x: -2.45, z: -5.0 },
  sill: 0.16, ramp: [-13.4, -10.9],
  pathY(x, z) {
    if (x < -0.95 && z > -8) return MSOB.floor * smooth(-1.0, -1.5, x);          // up the van's step and in
    return MSOB.sill * (1 - Math.min(1, Math.max(0, (z - MSOB.ramp[0]) / (MSOB.ramp[1] - MSOB.ramp[0]))));
  },
  // lamp heads, for a glow: [x, y, z, size, colour]
  lamps: [[-13.13, 12.0, -2.64, 3.2, 0xdfeaff], [14.2, 12.0, 7.23, 3.2, 0xdfeaff], [3.34, 2.41, -11.45, 0.9, 0xffe2b0], [-3.4, 2.41, -11.48, 0.9, 0xffe2b0],
    [17.58, 7.7, -4, 1.6, 0xd0f0ff], [17.58, 7.7, 16, 1.6, 0xd0f0ff], [33.5, 7.7, 19.88, 1.6, 0xd0f0ff],
    ...[-62, -42, -22, 7, 18, 38, 58, 78].map((x) => [x, 7.7, 36.72, 1.6, 0xd0f0ff])],
};

let wire = null;
function wireMat() {
  if (!wire) {
    const t = canvasTex(64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#aab0b4'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke(); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(11, 11); t.anisotropy = 8;
    wire = new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  }
  return wire;
}

export function msobSet() {
  const g = new THREE.Group(); g.name = 'msob';
  if (!SET) return g;
  SET.scene.updateMatrixWorld(true);
  SET.scene.traverse((o) => {
    if (!o.isMesh || o.name === 'vent') return;
    const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    let mat;
    if (o.name === 'fence_mesh') mat = wireMat();
    else { const map = o.material.map; if (map) map.anisotropy = 8; mat = new THREE.MeshBasicMaterial({ map }); }
    const m = new THREE.Mesh(geo, mat); m.name = 'msob_' + o.name; m.matrixAutoUpdate = false; g.add(m);
  });
  for (const [x, y, z, size, col] of MSOB.lamps) { const s = glowSprite(col, size, 0.85); s.position.set(x, y, z); g.add(s); }
  return g;
}

let ventMat = null;
export function ventilator() {
  const o = SET && SET.scene.getObjectByName('vent');
  if (!o) return new THREE.Group();
  if (!ventMat) { ventMat = new THREE.MeshStandardMaterial({ map: o.material.map, roughness: 0.6, metalness: 0.1 }); }
  if (!o.userData.geo) { o.updateMatrixWorld(true); const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); geo.translate(0, -1.0, -300); o.userData.geo = geo; }
  const m = new THREE.Mesh(o.userData.geo, ventMat); m.name = 'ventilator'; return m;
}
