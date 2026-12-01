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

// (the same cabins with their hatches open, as the white room sees them: tools/blender/cabins.py open)
const SET2 = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/cabins_open.glb').catch(() => null);
if (SET2) { SET2.scene.updateMatrixWorld(true); SET2.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const map = o.material.map; if (map) map.anisotropy = 8;
  PIECE.set(o.name, { g, mat: new THREE.MeshStandardMaterial({ map, color: 0xd4d4d4, roughness: 0.78, metalness: 0.1 }) }); }); }

export function cabinPiece(name) {
  const P = PIECE.get(name); if (!P) return null;
  const m = new THREE.Mesh(P.g, P.mat); m.name = 'cabin_' + name; return m;
}

// Instrument panels with real depth (tools/blender/panels.py → models/sets/panels.glb): the panel's picture on
// raised bezels, sunk dials, knobs and switch levers. panelRelief('vostok') → { face, glass } geometries or null.
const PAN = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/panels.glb').catch(() => null);
const RELIEF = new Map();
if (PAN) PAN.scene.traverse((o) => { if (o.isMesh) RELIEF.set(o.name, o.geometry); });
export function panelRelief(name) { const face = RELIEF.get('panel_' + name) || null; return face || RELIEF.get('hw_' + name) ? { face, glass: RELIEF.get('glass_' + name) || null, hw: RELIEF.get('hw_' + name) || null, shadow: RELIEF.get('shadow_' + name) || null } : null; }

// Crew couches and seats (tools/blender/couches.py → models/sets/couches.glb). Each is built round the eyes of the
// person in it: put it where their eyes are. couchPiece('apollo_couch') → Mesh or null.
const CO = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/couches.glb').catch(() => null);
const COUCH = new Map();
if (CO) CO.scene.traverse((o) => { if (!o.isMesh) return; const map = o.material.map; if (map) map.anisotropy = 8; COUCH.set(o.name, { g: o.geometry, mat: COUCH.values().next().value?.mat || new THREE.MeshStandardMaterial({ map, color: 0xdcdcdc, roughness: 0.8, metalness: 0.12 }) }); });
export function couchPiece(name) { const P = COUCH.get(name); if (!P) return null; const m = new THREE.Mesh(P.g, P.mat); m.name = name; return m; }

// Any other baked set (tools/blender/*.py → models/sets/<file>.glb): setPieces('whiteroom') → (name) => Mesh | null
const SETS = new Map();
export async function setPieces(file) {
  if (!SETS.has(file)) {
    const M = new Map(), G = await loadGLB(`sets/${file}.glb`).catch(() => null), mats = new Map();
    if (G) G.scene.traverse((o) => { if (!o.isMesh) return; const map = o.material.map; if (map) map.anisotropy = 8;
      if (!mats.has(map)) mats.set(map, new THREE.MeshStandardMaterial({ map, color: 0xe0e0e0, roughness: 0.8, metalness: 0.08 }));
      M.set(o.name, { g: o.geometry, mat: mats.get(map) }); });
    SETS.set(file, M);
  }
  const M = SETS.get(file);
  return (name) => { const P = M.get(name); if (!P) return null; const m = new THREE.Mesh(P.g, P.mat); m.name = name; return m; };
}
