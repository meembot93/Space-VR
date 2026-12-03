// Era 3's last place: Wernher von Braun's back garden near Washington on a July night in 1975 (ch35 scene 'garden').
// A Blender set with its night lighting baked in (tools/blender/garden.py -> models/sets/garden.glb), shown unlit:
// the lawn with its pools of light, the brick house's garden front (lit windows, open garden doors), the flagstone
// terrace (table, radio, model Saturn V, string of bulbs), the garden armchairs, rug, lantern, telescope, wagon,
// bench and bird bath round you, hedges, picket fence, lamp posts and shed. Five pictures, five draw calls.
//   const g = gardenSet();     GARDEN.chairs[i] = { x, z, yaw }  (von Braun's, Maria's), GARDEN.rug, GARDEN.scope
// You stand at the origin looking north (-z); the house is behind you. The numbers match tools/blender/garden.py.
import * as THREE from 'three';
import { loadGLB } from '../models.js';
import { glowSprite } from '../wow/fx.js';

const SET = await loadGLB('sets/garden.glb').catch(() => null);

export const GARDEN = {
  chairs: [{ x: -1.5, z: -2.4, yaw: 2.498 }, { x: 1.5, z: -2.5, yaw: -2.498 }], seat: 0.5,
  side: { x: -0.05, z: -2.75 }, rug: { x: 0.3, z: -4.1 }, scope: { x: -3.0, z: -3.3 },
  // lamps that get a soft glow: [x, y, z, size, colour]
  lamps: [[7.9, 2.5, -11.2, 1.5, 0xffe2b0], [-10.8, 2.5, -3.5, 1.5, 0xffe2b0], [-0.03, 0.63, -2.77, 0.5, 0xffb060], [-1.55, 2.12, 12.78, 0.9, 0xffe2b0], [1.55, 2.12, 12.78, 0.9, 0xffe2b0]],
};

const GAIN = { lawn: 2.8, near: 2.3, edge: 2.6, house: 1.25, terrace: 1.5 };

export function gardenSet() {
  const g = new THREE.Group(); g.name = 'garden';
  if (!SET) return g;
  SET.scene.updateMatrixWorld(true);
  SET.scene.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    const map = o.material.map; if (map) map.anisotropy = 8;
    // (the night bake is kept dark so the windows and lamps do not clip; each picture is lifted to the brightness the headset wants)
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide })); m.material.color.setScalar(GAIN[o.name] || 1.5); m.name = 'garden_' + o.name; m.matrixAutoUpdate = false; g.add(m);
  });
  for (const [x, y, z, size, col] of GARDEN.lamps) { const s = glowSprite(col, size, 0.8); s.position.set(x, y, z); g.add(s); }
  return g;
}
