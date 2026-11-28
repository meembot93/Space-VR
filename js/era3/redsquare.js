// Red Square, Moscow: the Kremlin wall and its Saviour (Spasskaya) Tower, Lenin's Mausoleum and the
// stands, the Senate's dome behind the wall, GUM along the east side, St Basil's at the far end and
// the State Historical Museum behind you. The buildings are Blender-built (tools/blender/red_square.py,
// models/sets/red_square.glb: brick, stone and every onion dome's own colours baked in); this file
// places them, lays the cobbles and adds the city beyond. One mesh per texture (6 draw calls).
//   const RS = redSquare();  g.add(RS.group);  RS.free(x, z) -> may a person stand here?
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit, FLAT } from '../kit.js';
import { loadGLB } from '../models.js';
import { surfMat, quad, picture } from './sets.js';
import { surface } from '../surfaces.js';
import { rng } from '../shapes.js';
import { grove } from '../trees.js';

const SET = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/red_square.glb').catch(() => null);
const PIECE = new Map();
if (SET) { SET.scene.updateMatrixWorld(true); SET.scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); PIECE.set(o.name, { g, map: o.material.map }); } }); }

export const WALL_X = -32, GUM_X = 39, BASIL = { x: 5, z: -98 }, SPASS = { x: -34, z: -70 }, MAUS = { x: -19.5, z: -22 };

// opts: stands (the viewing stands by the wall), wall (skip the wall between z0 and z1: { skip: [z0, z1] })
export function redSquare({ stands = true, wallSkip = null } = {}) {
  const group = new THREE.Group(), by = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const put = (name, x, z, yaw = 0, s = 1, y = 0) => { const P = PIECE.get(name); if (!P) return; const g = P.g.clone(); g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(0, yaw, 0)), new THREE.Vector3(s, s, s))); if (!by.has(P.map)) by.set(P.map, []); by.get(P.map).push(g); };
  // the cobbles: the whole square and well beyond
  const cob = quad(520, 520, surface('cobbles', '#7c766c', { rep: 1.2 }) || surfMat('concrete', '#8f8a80'), 1); cob.rotation.x = -Math.PI / 2; cob.position.set(0, 0, -40); group.add(cob);
  if (PIECE.size) {
    // the Kremlin wall down the west side, broken by its towers
    for (let z = -150; z <= 110; z += 20) if (Math.abs(z - SPASS.z) > 9 && Math.abs(z - 50) > 9 && !(wallSkip && z > wallSkip[0] && z < wallSkip[1])) put('wall_seg', -34, z);
    put('spasskaya', SPASS.x, SPASS.z);
    put('spasskaya', -34, 50, 0, 0.86);                 // the Nikolskaya tower at the north end
    put('senate', -66, -16);
    put('mausoleum', MAUS.x, MAUS.z);
    if (stands) for (const z of [-2, 8, 18, 28, -46]) put('stand', -27.5, z);
    // GUM along the east side: bays, with its entrance towers in the middle and at the ends
    for (let z = -125; z <= 85; z += 10) put([-125, -25, -15, 85].includes(z) ? 'gum_tower' : 'gum_bay', GUM_X, z);
    put('basil', BASIL.x, BASIL.z, 0, 1.3);
    put('museum', 2, 96);
  }
  for (const [map, list] of by) { const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshLambertMaterial({ map })); m.name = 'red_square_set'; group.add(m); }
  // ЛЕНИН on the Mausoleum's black band
  const nm = picture(6.4, 0.5, (c, w, h) => { c.fillStyle = '#1e1c20'; c.fillRect(0, 0, w, h); c.fillStyle = '#9a2a26'; c.font = `bold ${Math.round(h * 0.9)}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Л Е Н И Н', w / 2, h * 0.54); }, { frame: 0x1e1c20, px: 512 });
  nm.position.set(MAUS.x + 11.62, 3.55, MAUS.z); nm.rotation.y = Math.PI / 2; group.add(nm);
  // the city beyond: blocks past GUM and across the river behind St Basil's, the embankment trees
  const k = new Kit(), r = rng(19);
  for (let i = 0; i < 46; i++) {
    const far = i < 26, x = far ? -160 + r() * 380 : 62 + r() * 120, z = far ? -210 - r() * 160 : -150 + r() * 260, w = 18 + r() * 26, d = 14 + r() * 20, h = 12 + r() * 20;
    const col = [0xc8b89a, 0xd0c4a8, 0xb8a890, 0xc0aa8a, 0xa89a88, 0xd8ccb4][i % 6];
    k.box(w, h, d, col, [x, h / 2, z]); k.box(w + 0.8, 0.8, d + 0.8, 0x6a6460, [x, h + 0.4, z]);
    for (let fl = 0; fl < Math.floor(h / 3.6); fl++) { k.box(w * 0.86, 1.5, 0.12, 0x2a323a, [x, 2.6 + fl * 3.6, z + d / 2 + 0.06]); k.box(0.12, 1.5, d * 0.86, 0x2a323a, [x - w / 2 - 0.06, 2.6 + fl * 3.6, z]); }
  }
  group.add(k.mesh(FLAT));
  const spots = []; for (let i = 0; i < 26; i++) { const a = r(); spots.push(a < 0.5 ? { x: -150 + r() * 320, y: 0, z: -168 - r() * 26, s: 0.8 + r() * 0.5, yaw: r() * 6 } : { x: -44 - r() * 14, y: 0, z: -130 + r() * 230, s: 0.9 + r() * 0.5, yaw: r() * 6 }); }
  group.add(grove('deciduousTree', spots.filter((s) => !(Math.abs(s.x + 66) < 24 && Math.abs(s.z + 16) < 38)), { seed: 21, detail: 'low', variants: 4, height: 13 }).group);
  // where the crowd may stand: the open cobbles (not the Mausoleum, the stands or the buildings' feet)
  const free = (x, z) => x > WALL_X + 3.5 && x < GUM_X - 2 && !(Math.abs(x - MAUS.x) < 15 && Math.abs(z - MAUS.z) < 17) && !(x < -22 && ((z > -9 && z < 35) || (z > -53 && z < -39))) && !(Math.abs(x - BASIL.x) < 34 && z < BASIL.z + 32) && z < 78;
  return { group, free, built: PIECE.size > 0 };
}
