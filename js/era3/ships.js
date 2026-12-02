// Navy ship pieces modelled and baked in Blender (tools/blender/ships.py → models/sets/ships.glb):
//   carrier_island (USS Hornet's island: its deck side is −x, long axis z), deckhouse (a recovery ship's
//   superstructure, its front faces +z), (the old low sea_king piece is still in the file but no longer used: the helicopter is js/era3/recovery.js).
//   const m = shipPiece('carrier_island', { x: 13, z: -26 }); if (m) group.add(m);
import * as THREE from 'three';
import { loadGLB } from '../models.js';

const SET = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/ships.glb').catch(() => null);
const PIECE = new Map();
if (SET) { SET.scene.updateMatrixWorld(true); SET.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); PIECE.set(o.name, { g, mat: new THREE.MeshLambertMaterial({ map: o.material.map }) }); } }); }

export function shipPiece(name, { x = 0, y = 0, z = 0, yaw = 0, scale = 1 } = {}) {
  const P = PIECE.get(name); if (!P) return null;
  const m = new THREE.Mesh(P.g, P.mat); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(scale); m.name = 'ship_' + name;
  return m;
}
