// Era 3 props modelled and baked in Blender (tools/blender/props3.py → models/sets/props3.glb):
//   memorial34 (the Apollo 1 memorial at Launch Complex 34: faces +z, the stone's face on z = 0, on the ground),
//   hhmu (Ed White's gas gun: points along -z, origin in the grip).
//   const m = prop3('memorial34', { z: -7 }); if (m) group.add(m);
import * as THREE from 'three';
import { loadGLB } from '../models.js';

const SET = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/props3.glb').catch(() => null);
const PIECE = new Map();
if (SET) { SET.scene.updateMatrixWorld(true); SET.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); PIECE.set(o.name, { g, mat: new THREE.MeshLambertMaterial({ map: o.material.map }) }); } }); }

export function prop3(name, { x = 0, y = 0, z = 0, yaw = 0, scale = 1 } = {}) {
  const P = PIECE.get(name); if (!P) return null;
  const m = new THREE.Mesh(P.g, P.mat); m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(scale); m.name = 'prop_' + name;
  return m;
}
