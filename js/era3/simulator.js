// Era 3: the Command Module Simulator in Building 5 at Houston (Apollo 13: chapters 30 and 35). A Blender set
// (tools/blender/simulator.py -> models/sets/simulator.glb): a Command Module cabin stood on a braced steel deck, buried
// in the big faceted white boxes that threw stars, Earth and Moon into its windows, with a carpeted stair of ten
// risers up to a railed entry platform. Behind the open hatch stands the REAL cabin (js/era3/cabin.js), lit, every couch
// in place, exactly as in the white room; the hull, hatch, step and grab bar are the white room's own, so people board
// the same way (swingAboard in js/era3/whiteroom.js).
//
//   const S = cmSimulator(g);                 adds it to a hall's group `g` (the hall floor at y 0)
//   S.frame                                    the white room's frame (platform floor y 0, hatch toward +z): boarders are
//                                              children of it while they swing in (S.frame.attach(P.g))
//   S.rim, S.C                                 the hatch's rim and the cabin, for swingAboard(P, k, { frame: S.frame, C: S.C, rim: S.rim })
//   S.tread(n)                                 hall point at the middle of stair tread n (0 the floor at the foot .. 10 the platform)
//   S.railY(z)                                 the stair handrail's height at hall z;  S.RAIL_X its two rails' x
//   S.climb(P, s)                              puts a person on the stair, s steps up (0 .. 11), feet planted on the
//                                              treads, a hand on the rail;  S.offStair(P) lets go
//   S.toHall(v) / S.HEAD / S.STAND             frame point -> hall point; the stair's head; the step before the hatch
import * as THREE from 'three';
import { cabin, dressCabin } from './cabin.js';
import { setPieces } from './cabinset.js';
import { hatchGeo, hatchDoor, standAt } from './whiteroom.js';

const piece = await setPieces('simulator');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// (the same numbers as tools/blender/simulator.py)
const AT = V(0.35, 1.9, -0.3), RISE = 0.19, RUN = 0.27, NRISE = 10, STAIR_X = 1.25, STAIR_W = 1.0, PLAT_Z0 = -0.4;

export function cmSimulator(g) {
  const frame = new THREE.Group(); frame.name = 'cm_simulator'; frame.position.copy(AT); frame.rotation.y = Math.PI; g.add(frame);
  for (const n of ['trainer', 'gantry']) { const m = piece(n); if (m) frame.add(m); }
  const geo = hatchGeo('apollo'), c = geo.c, rim = geo.rims[0];
  // the real cabin behind the hatch, on its tail, lights on
  const C = cabin('apollo', { open: true, all: true, couchUp: 0.95 });
  C.group.quaternion.setFromAxisAngle(V(1, 0, 0), -Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)); C.group.position.set(0, c.ty, c.tz);
  frame.add(C.group); dressCabin(C).catch(() => {}); C.lights(true, 0.8);
  const door = hatchDoor('apollo', 0); frame.add(door);
  const toHall = (v) => V(AT.x - v.x, AT.y + v.y, AT.z - v.z);
  const S = { frame, C, geo, rim, door, toHall, AT };
  // the stair, in the hall's own coordinates: you climb toward -z
  const sx = AT.x - STAIR_X;
  S.STAIR_X = sx; S.RAIL_X = [sx - STAIR_W / 2 - 0.04, sx + STAIR_W / 2 + 0.04];
  const tz = (n) => AT.z - (PLAT_Z0 - (NRISE - n) * RUN) - 0.14, ty = (n) => clamp(n, 0, NRISE) * RISE;
  S.tread = (n, x = sx) => V(x, ty(n), tz(n));
  S.FOOT = V(sx, 0, tz(0) + 0.1); S.HEAD = V(sx, AT.y, tz(NRISE + 1));
  S.STAND = toHall(standAt(rim)); S.PLAT_Y = AT.y;
  const rz0 = AT.z - (PLAT_Z0 - (NRISE - 1) * RUN + 0.03), rz1 = AT.z - (PLAT_Z0 + 0.03);
  S.railY = (z) => RISE + 0.92 + (AT.y + 1.05 - RISE - 0.92) * clamp((rz0 - z) / (rz0 - rz1), 0, 1);
  // A person on the stair, s steps up (0: both feet on the floor at its foot .. 11: both on the platform). One foot is
  // planted on its tread while the other swings up two; the body rises as the planted leg straightens; the right hand
  // slides up the rail. Feet and hand are put there by IK.
  const _l = V(0, 0, 0), _r = V(0, 0, 0), _h = V(0, 0, 0);
  S.climb = (P, s, x = sx + 0.14) => {
    s = clamp(s, 0, NRISE + 1);
    const m = Math.min(NRISE, Math.floor(s)), f = s - m, e = ease(f);
    // (the ankle's height over the sole: the hip joint's height less the two leg bones, so a lifted foot does not count)
    if (P._ank == null) { const B = P.rig?.bones; P._ank = 0.09;
      if (B?.LeftUpLeg && B.LeftLeg && B.LeftFoot) { const a = B.LeftUpLeg.getWorldPosition(new THREE.Vector3()), b = B.LeftLeg.getWorldPosition(new THREE.Vector3()), c2 = B.LeftFoot.getWorldPosition(new THREE.Vector3());
        P._ank = clamp(a.y - P.g.getWorldPosition(_l).y - (P.inner?.position.y || 0) - a.distanceTo(b) - b.distanceTo(c2), 0.05, 0.16); } }
    // the planted foot stands on tread m; the other goes from tread m - 1 to m + 1, lifting clear of the nosing
    const plant = S.tread(m, x), a = S.tread(m - 1, x), b = S.tread(m + 1, x);
    const sw = a.clone().lerp(b, e); sw.y = a.y + (b.y - a.y) * ease(f * 1.5) + Math.sin(Math.PI * f) * 0.07;
    const odd = m % 2 === 1, L = odd ? sw : plant, Rt = odd ? plant : sw;
    // (they face -z: their left is toward -x)
    _l.copy(L); _l.x -= 0.09; _l.y += P._ank; _r.copy(Rt); _r.x += 0.09; _r.y += P._ank;
    P.g.rotation.set(0, Math.PI, 0);
    P.g.position.set(x, ty(m - 1) + (ty(m) - ty(m - 1)) * e - 0.03 * clamp(s, 0, 1) * clamp(NRISE + 1 - s, 0, 1), (tz(m - 1) + tz(m)) / 2 + ((tz(m) + tz(m + 1)) / 2 - (tz(m - 1) + tz(m)) / 2) * f);
    P.pose = 'walk'; P.stride = s * Math.PI; P._st = P.stride; P.sitting = false;
    const hz = clamp(P.g.position.z - 0.3, rz1, rz0);
    _h.set(S.RAIL_X[1] - 0.01, S.railY(hz) + 0.04, hz);
    const ik = P.ikStair || (P.ikStair = { LeftFoot: { to: new THREE.Vector3(), ease: 12 }, RightFoot: { to: new THREE.Vector3(), ease: 12 }, RightHand: { to: new THREE.Vector3(), ease: 6 } });
    P.ik = ik; ik.LeftFoot.k = ik.RightFoot.k = 1; ik.RightHand.k = s > 0.6 && s < NRISE + 0.4 ? 1 : 0;
    g.localToWorld(ik.LeftFoot.to.copy(_l)); g.localToWorld(ik.RightFoot.to.copy(_r)); if (ik.RightHand.k) g.localToWorld(ik.RightHand.to.copy(_h));
  };
  S.offStair = (P) => { if (P.ik && P.ik === P.ikStair) for (const key in P.ik) { P.ik[key].k = 0; P.ik[key].ease = 10; } };
  return S;
}
