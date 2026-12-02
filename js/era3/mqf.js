// Era 3: the Mobile Quarantine Facility, Apollo 11's silver trailer on USS Hornet (tools/blender/mqf.py →
// models/sets/mqf.glb): polished riveted aluminium, rounded shoulders and domed ends, the picture window cut right
// through the near (+x) wall with the room behind it modelled (the crew stand inside), door, steps, roof units, the
// flag, the name and the HORNET + 3 sign, on its pallet, chained down. Origin: its middle at deck level, length along z.
//   const T = quarantineTrailer({ env: envMap('day') }); T.position.set(0, 0, -9); g.add(T);
//   T.userData.window = { z0, z1, y0, y1, x }   the opening;  T.userData.floor: the room's floor height
// (`?noset`, or the model missing: the old code-built one from js/era3/sets.js)
import * as THREE from 'three';
import { setPieces } from './cabinset.js';
import { quarantineTrailer as oldTrailer } from './sets.js';

const piece = new URLSearchParams(location.search).has('noset') ? () => null : await setPieces('mqf');

export function quarantineTrailer({ env = null } = {}) {
  const metal = piece('mqf_metal'), paint = piece('mqf_paint');
  if (!metal || !paint) { const T = oldTrailer({ env }); T.userData.floor = 0.24; return T; }
  const out = new THREE.Group(); out.name = 'quarantine_trailer';
  metal.material = new THREE.MeshStandardMaterial({ map: metal.material.map, color: 0xffffff, metalness: 0.82, roughness: 0.34, envMap: env, envMapIntensity: 1.0 });
  paint.material = new THREE.MeshStandardMaterial({ map: paint.material.map, color: 0xf0f0f0, metalness: 0.0, roughness: 0.85 });
  out.add(metal, paint);
  out.userData.window = { z0: 1.8, z1: 3.2, y0: 1.55, y1: 2.25, x: 1.3 }; out.userData.floor = 0.28;
  return out;
}
