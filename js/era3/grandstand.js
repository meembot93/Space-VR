// Era 3: the press site's bleachers at Kennedy Space Center (chapters 20 and 30), a Blender set
// (tools/blender/grandstand.py -> models/sets/grandstand.glb). Real bleachers: every row has a seat board to sit ON and
// a foot board, lower and in front, for the feet; so the crowd is given places that put hips on the seats and feet on
// the boards (a seated Crowd's spot is the point under its feet: js/era3/folk.js).
//
//   const S = grandstand({ roof: true });        S.group: put it where the front row's feet are, the crowd looks toward -z
//   const C = new Crowd(S.spots({ seed, fill }), { sit: true, ... });  S.group.add(C.group);
//   (C.look is then in the stand's own coordinates: S.group.worldToLocal(point))
import * as THREE from 'three';
import { setPieces } from './cabinset.js';
import { rng } from '../shapes.js';

const piece = await setPieces('grandstand');
// (the same numbers as tools/blender/grandstand.py)
export const STAND = { ROWS: 5, RISE: 0.36, RUN: 0.75, SEAT_H: 0.44, SEAT_Z: 0.42, W: 14 };

export function grandstand({ roof = true } = {}) {
  const group = new THREE.Group(); group.name = 'grandstand';
  for (const n of roof ? ['bleacher', 'roof'] : ['bleacher']) { const m = piece(n); if (m) group.add(m); }
  // where people sit: hips on the seat board (its top is SEAT_H above the foot board), feet on the foot board
  const spots = ({ seed = 7, fill = 0.88, gap = 0.66, rows = STAND.ROWS, skip = null } = {}) => {
    const r = rng(seed), out = [];
    for (let j = 0; j < rows; j++) for (let x = -STAND.W / 2 + 0.45; x <= STAND.W / 2 - 0.45; x += gap) {
      if (r() > fill || (skip && skip(x, j))) continue;
      out.push({ x: x + (r() - 0.5) * 0.12, y: j * STAND.RISE, z: STAND.SEAT_Z + j * STAND.RUN + 0.02, yaw: Math.PI + (r() - 0.5) * 0.3 });
    }
    return out;
  };
  return { group, spots };
}
