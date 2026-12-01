// Era 3: the crew access arm of the Saturn V's tower as you walk along it, and the outside of the white room at its
// end (tools/blender/crew_arm.py → models/sets/crewarm.glb). The tower model's own arm is a few plain beams meant
// to be seen from the ground: here it is cut away and the real one put in its place.
//
//   crewArm(g, tower, ARM_Y)     g: the scene's group (the rocket at its origin); tower: the tower model's copy;
//                                ARM_Y: the walkway's floor. Returns an updater to call each frame.
import * as THREE from 'three';
import { setPieces } from './cabinset.js';

const piece = await setPieces('crewarm');
const BOX = { x: 2.3, y0: -3.4, y1: 3.7, z0: -12.35 };    // what is cut out of the tower model (round the arm, from the tower's face on)

export function crewArm(g, tower, ARM_Y) {
  const arm = piece('crew_arm');
  if (!arm) return () => {};
  arm.material.side = THREE.DoubleSide; arm.position.set(0, ARM_Y, 0); g.add(arm);
  // clipped where ALL five planes say so: inside the box
  const base = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), -BOX.x), new THREE.Plane(new THREE.Vector3(1, 0, 0), -BOX.x), new THREE.Plane(new THREE.Vector3(0, -1, 0), ARM_Y + BOX.y0),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -(ARM_Y + BOX.y1)), new THREE.Plane(new THREE.Vector3(0, 0, -1), BOX.z0)];
  const planes = base.map((p) => p.clone());
  tower.traverse((c) => { if (c.isMesh && c.material) { c.material = c.material.clone(); c.material.clippingPlanes = planes; c.material.clipIntersection = true; } });
  return (G) => { if (G) G.renderer.localClippingEnabled = true; g.updateWorldMatrix(true, false); planes.forEach((p, i) => p.copy(base[i]).applyMatrix4(g.matrixWorld)); };
}
