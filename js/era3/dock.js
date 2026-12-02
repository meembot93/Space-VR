// Columbia and Eagle docked: ONE place that knows how the two models join, so no chapter can leave a gap
// between them again (v119: three chapters each stacked them by the models' bounding boxes; but the top of
// the lander's box is its aerial, 46 cm above the docking ring, and the ring is 15 cm off the model's middle,
// so every "docked" pair hung apart, joined at best by the tip of the probe).
//
// How they really join: the Command Module's docking ring (the flat top of its tunnel) sits ON the rim of
// the lander's drogue, and the probe goes inside the lander's tunnel, out of sight. Both spots are measured
// from the models themselves (dockPoints), so a re-export of either model keeps them joined.
//
//   const S = dockedStack(M, env);            the pair, Columbia's heat shield at the group's origin, nose +y,
//                                             Eagle upside down on the nose. { group, csm, lm, ring, nose, smBottom, top }
//   const lm = eagle(M, env);                 a whole Eagle (descent stage + ascent stage), origin under its feet
//   seatLM(lm, M, { scale, flip });           put that Eagle on the nose of a Columbia that stands at the origin
//                                             of the same parent, nose +y (what dockedStack and a13's docked() do)
//   csmOnLM(M, lm)                            where Columbia's origin goes when it comes nose-DOWN onto an Eagle
//                                             that stands upright in the same parent (the docking in chapter 24)
//   dockMount(M, csm)                         an Object3D on a Columbia's nose: give a free-flying Eagle's drogue
//                                             this world position and turn, and it is docked (chapter 25's undocking)
// M needs apollo_csm, lm_ascent and lm_descent (loadAll in the chapter).
import * as THREE from 'three';
import { copy } from './craft.js';

export const LM_DECK = 2.62;     // the ascent stage stands this high on the descent stage (tools/blender/lm.py: TOP)
const SINK = 0.03;               // the ring goes this far into the drogue's dished rim: no hairline of daylight, nothing poking through
// (from tools/blender/apollo_csm.py and lm.py, used only if a model is missing)
const PLAN = { ring: 2.866, probe: 3.446, drogueY: 3.15, drogueZ: -0.15 };

// every vertex of a loaded model (its full-detail meshes), in the model's own space
function eachVertex(T, fn) {
  if (!T?.scene) return false;
  const v = new THREE.Vector3(); T.scene.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(T.scene.matrixWorld).invert(), m = new THREE.Matrix4();
  T.scene.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes.position || /_far$/.test(o.name)) return;
    const p = o.geometry.attributes.position; m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i).applyMatrix4(m));
  });
  return true;
}
const measured = new WeakMap();
// ring: height of the CM's docking ring above its heat shield; probe: the probe's tip; drogue: the middle of
// the rim of Eagle's drogue, in a whole Eagle's own space (eagle() below)
export function dockPoints(M) {
  const key = M.apollo_csm || M.lm_ascent || M; if (measured.has(key)) return measured.get(key);
  let ring = -Infinity, probe = -Infinity, dy = -Infinity;
  // Columbia: the tunnel's top is the highest thing between 30 and 50 cm from the axis (the probe and its arms are inside that)
  const a = eachVertex(M.apollo_csm, (v) => { const r = Math.hypot(v.x, v.z); if (r > 0.3 && r < 0.5 && v.y > ring) ring = v.y; if (r < 0.2 && v.y > probe) probe = v.y; });
  // Eagle: the drogue's rim is the highest thing within 52 cm of the tunnel's axis (the aerials and dishes stand further out)
  const b = eachVertex(M.lm_ascent, (v) => { if (Math.hypot(v.x, v.z - PLAN.drogueZ) < 0.52 && v.y > dy) dy = v.y; });
  let sz = 0, sn = 0;
  if (b) eachVertex(M.lm_ascent, (v) => { if (Math.hypot(v.x, v.z - PLAN.drogueZ) < 0.56 && v.y > dy - 0.005) { sz += v.z; sn++; } });
  const ok = (x, plan) => (Number.isFinite(x) && Math.abs(x - plan) < 0.4 ? x : plan);   // (a wild reading means the model changed shape: fall back, and say so)
  const P = { ring: ok(a ? ring : NaN, PLAN.ring), probe: ok(a ? probe : NaN, PLAN.probe), drogue: new THREE.Vector3(0, LM_DECK + ok(b ? dy : NaN, PLAN.drogueY), ok(sn ? sz / sn : NaN, PLAN.drogueZ)) };
  if ((a && P.ring !== ring) || (b && P.drogue.y !== LM_DECK + dy)) console.warn('dock.js: could not measure the docking ring, using the drawing', ring, dy);
  measured.set(key, P); return P;
}

// Eagle whole: descent stage with the ascent stage on its deck, legs out. Origin under its feet, +y up.
// userData.drogue: the middle of its docking drogue's rim; userData.top: the same height (older chapters read it).
export function eagle(M, env = null, k = 1.0) {
  const lm = new THREE.Group(); lm.add(copy(M.lm_descent, env, k));
  const as = copy(M.lm_ascent, env, k); as.position.y = LM_DECK; lm.add(as);
  const P = dockPoints(M); lm.userData.drogue = P.drogue.clone(); lm.userData.top = P.drogue.y; lm.userData.ascent = as;
  return lm;
}

// Seat an Eagle on the nose of a Columbia standing at the origin of the same parent, nose +y.
// flip: 'x' or 'z', the axis Eagle is turned over about (which way its front ends up facing).
export function seatLM(lm, M, { scale = 1, flip = 'x' } = {}) {
  const P = dockPoints(M), d = lm.userData.drogue || P.drogue;
  lm.scale.setScalar(scale); lm.rotation.set(flip === 'x' ? Math.PI : 0, 0, flip === 'x' ? 0 : Math.PI);
  lm.position.set(0, P.ring - SINK + d.y * scale, (flip === 'x' ? 1 : -1) * d.z * scale);
  return lm;
}

// Columbia nose-down onto an upright Eagle (same parent, shared axis y): the place for Columbia's origin
export function csmOnLM(M, lm, out = new THREE.Vector3()) {
  const P = dockPoints(M), d = lm.userData.drogue || P.drogue, s = lm.scale.y;
  return out.set(lm.position.x, lm.position.y + d.y * s + P.ring - SINK, lm.position.z + d.z * s);
}

// A marker on Columbia's nose (add it to the CSM model or its group): an Eagle whose drogue is at this
// marker's world position, turned the marker's way, is docked.  `eagleFromDrogue(lm)` shifts an Eagle so
// its drogue is its parent's origin (put it in a pivot group and move the pivot).
export function dockMount(M, csm) {
  const P = dockPoints(M), o = new THREE.Object3D(); o.position.set(0, P.ring - SINK, 0); o.rotation.x = Math.PI; csm.add(o); return o;
}
export function eagleFromDrogue(lm) { const d = lm.userData.drogue; lm.position.set(-d.x * lm.scale.x, -d.y * lm.scale.y, -d.z * lm.scale.z); return lm; }

// The docked pair. opts: lmScale (1 = true size), flip ('x' | 'z'), envK / lmEnvK (how strongly the metal mirrors the sky)
export function dockedStack(M, env = null, { lmScale = 1, flip = 'x', envK = 1.1, lmEnvK = 1.0 } = {}) {
  const P = dockPoints(M), group = new THREE.Group();
  const csm = copy(M.apollo_csm, env, envK); group.add(csm);
  const lm = seatLM(eagle(M, env, lmEnvK), M, { scale: lmScale, flip }); group.add(lm);
  const smBottom = M.apollo_csm ? M.apollo_csm.box.min.y : -10;
  return { group, csm, lm, ring: P.ring, nose: P.probe, smBottom, top: lm.position.y + 0.35 * lmScale };
}
