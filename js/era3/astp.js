// Era 3: inside Apollo-Soyuz, 17 July 1975 (ch35 scene 'hatch'). A Blender set with its lighting baked in
// (tools/blender/astp.py -> models/sets/astp.glb), shown unlit:
//   dm     the Docking Module you float in: quilted walls, handrails, oxygen and nitrogen tanks, lockers, the furnace,
//          lights, cables, the TV camera, the round hatch rim at the Soyuz end
//   om     the Soyuz orbital module beyond the hatch: the green padded ball with its divan, sideboard, porthole
//          (a real hole: the Earth is seen through it), flags and the far hatch
//   door   the hatch between them, on its hinge (lit, because it swings)
//   const A = astpSet();  g.add(A.group);  A.open(k)   k 0 shut .. 1 swung up out of the way
// The numbers match tools/blender/astp.py.
import * as THREE from 'three';
import { loadGLB } from '../models.js';

const SET = await loadGLB('sets/astp.glb').catch(() => null);

export const ASTP = {
  // the tunnel's axis height, its inside radius, the hatch plane (z) and the hatch's clear radius, the Apollo end
  AY: 1.6, R: 0.8, Z0: -1.55, HR: 0.42, Z1: 1.7,
  // the orbital module: its middle and radius; the porthole
  om: new THREE.Vector3(0, 1.6, -2.95), omR: 1.1, port: new THREE.Vector3(-0.417, 2.134, -3.817),
};

export function astpSet() {
  const group = new THREE.Group(); group.name = 'astp';
  const hinge = new THREE.Group(); hinge.position.set(0, ASTP.AY + ASTP.HR + 0.04, ASTP.Z0 + 0.05); group.add(hinge);
  const A = { group, hinge, ok: !!SET, open(k) { hinge.rotation.x = -1.75 * k; } };
  if (!SET) return A;
  SET.scene.updateMatrixWorld(true);
  SET.scene.traverse((o) => {
    if (!o.isMesh) return;
    const map = o.material.map; if (map) map.anisotropy = 8;
    if (o.name === 'door') {
      const m = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide })); m.name = 'astp_door'; hinge.add(m);
    } else {
      const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide })); m.name = 'astp_' + o.name; m.matrixAutoUpdate = false; group.add(m);
    }
  });
  return A;
}
