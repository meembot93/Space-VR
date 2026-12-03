// Apollo 13's props, modelled and baked in Blender (tools/blender/a13_props.py -> models/sets/a13.glb):
//   on Smylie's table: box, lioh (Odyssey's SQUARE canister, origin its centre), fp_cover, bag_flat, hose_coil,
//                      tape_roll, sock, mug, ashtray, papers
//   the mailbox's parts, each modelled where it sits on the finished thing (put them all at one point and it is
//   built; the canister `lioh` is the first part): mb_card, mb_bag, mb_hose, mb_tape
//   in the cabins: cuecard (the problem list's clipboard), lm_can (Aquarius's ROUND canister), gauge (the CO2
//                  gauge's case and bezel), notepad
//   const m = a13prop('lioh', { x, y, z, yaw, lit }); if (m) group.add(m);
// lit: 0..1, how much of its own colour it shows with no light on it (things you must be able to read in a dark cabin).
// Anything named *bag* is see-through plastic.
import * as THREE from 'three';
import { loadGLB } from '../models.js';

const SET = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/a13.glb').catch(() => null);
const PIECE = new Map(), MATS = new Map();
let MAP = null;
if (SET) { SET.scene.updateMatrixWorld(true); SET.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); PIECE.set(o.name, g); MAP = MAP || o.material.map; } }); }

function mat(bag, lit) {
  const key = (bag ? 'b' : 'm') + lit.toFixed(2); if (MATS.has(key)) return MATS.get(key);
  const m = new THREE.MeshLambertMaterial({ map: MAP, color: lit ? 0xb0b0b0 : 0xffffff, emissive: 0xffffff, emissiveMap: MAP, emissiveIntensity: lit });
  if (bag) { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; m.side = THREE.DoubleSide; m.emissiveIntensity = lit + 0.15; }
  MATS.set(key, m); return m;
}
export const hasA13 = (name) => PIECE.has(name);
export function a13prop(name, { x = 0, y = 0, z = 0, yaw = 0, scale = 1, lit = 0 } = {}) {
  const g = PIECE.get(name); if (!g) return null;
  const m = new THREE.Mesh(g, mat(/bag/.test(name), lit)); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(scale); m.name = 'a13_' + name;
  if (/bag/.test(name)) m.renderOrder = 3;
  return m;
}
