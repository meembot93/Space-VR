// Spacecraft cabin interiors modelled and baked in Blender (tools/blender/cabins.py → models/sets/cabins.glb).
// Each piece is the whole room in the cabin's own frame (long axis z, forward −z, origin on the axis), so
// js/era3/cabin.js uses it in place of its painted wall:  const m = cabinPiece('mercury'); (null: not built yet)
import * as THREE from 'three';
import { loadGLB } from '../models.js';

const SET = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/cabins.glb').catch(() => null);
const PIECE = new Map();
if (SET) {
  SET.scene.updateMatrixWorld(true);
  SET.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    const map = o.material.map; if (map) map.anisotropy = 8;
    PIECE.set(o.name, { g, mat: new THREE.MeshStandardMaterial({ map, color: 0xd4d4d4, roughness: 0.78, metalness: 0.1 }) });
  });
}

export function cabinPiece(name) {
  const P = PIECE.get(name); if (!P) return null;
  const m = new THREE.Mesh(P.g, P.mat); m.name = 'cabin_' + name; return m;
}
