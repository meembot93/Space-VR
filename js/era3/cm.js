// Era 3: the Apollo Command Module coming home (tools/blender/apollo_cm.py → models/sets/apollo_cm.glb): the charred
// capsule with its closed heat shield, and the whole descent under its parachutes, for every Apollo return.
//
//   const cm = commandModule();                      the capsule alone (LOD: a light copy when it is small in the sky)
//   const R = descentRig();  scene.add(R.group);     the capsule hanging under its parachutes; put R.group where the
//                                                    capsule's middle is, and each frame call
//   R.set(t, dt, { drogue: 0..1, mains: 0..1, down: seconds since it hit the water (0: still in the air) })
//     drogue: the two small ribbon drogues streaming, then filling;  mains: the three ringsails, reefed (a third
//     open) then full;  down: the mains fall away onto the sea, the capsule rights itself and its three uprighting
//     bags fill;  R.collar(true) puts the swimmers' flotation collar round it.
// The capsule's origin is the middle of its widest ring (the heat shield bulges 0.5 m below, the top is 2.9 m up).
import * as THREE from 'three';
import { setPieces } from './cabinset.js';

const piece = await setPieces('apollo_cm');
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const TOP = 2.9;
let cloth = null;

// any piece of the set by name (cm_new: the capsule brand new with its side hatch's opening cut through; cm_door: its hatch)
export const cmPiece = (name) => piece(name);

export function commandModule() {
  const g = new THREE.Group(), hi = piece('cm'), lo = piece('cm_far');
  if (!hi) return g;
  if (hi.material && !hi.material.userData.cm) { hi.material.roughness = 0.62; hi.material.metalness = 0.22; hi.material.color.setHex(0xffffff); hi.material.userData.cm = true; }
  const lod = new THREE.LOD(); lod.addLevel(hi, 0); if (lo) lod.addLevel(lo, 60); g.add(lod);
  return g;
}

function chuteMesh(name) {
  const m = piece(name); if (!m) return new THREE.Group();
  if (!cloth) { cloth = m.material.clone(); cloth.side = THREE.DoubleSide; cloth.roughness = 0.95; cloth.metalness = 0; cloth.color.setHex(0xffffff); cloth.emissive = new THREE.Color(0xffffff); cloth.emissiveMap = cloth.map; cloth.emissiveIntensity = 0.22; }
  m.material = cloth; m.frustumCulled = false; return m;
}

// One ringsail parachute on its own (Mercury's single main, say): canopy radius R, hanging from where its lines
// meet at the group's origin... the canopy's skirt is 1.8 R above that, its crown 2.5 R.
export function ringsail(R = 4) { const g = new THREE.Group(), c = chuteMesh('chute_main'); c.scale.setScalar(R / 1.06); g.add(c); return g; }

export function descentRig({ mainR = 5.6, drogueR = 1.25, wind = Math.PI } = {}) {   // wind: which way (yaw) the mains are carried off once it is down
  const group = new THREE.Group(), pivot = new THREE.Group(), cm = commandModule();
  pivot.position.y = TOP; cm.position.y = -TOP; pivot.add(cm); group.add(pivot);
  const bags = piece('cm_bags'), collar = piece('cm_collar');
  if (bags) { bags.visible = false; cm.add(bags); } if (collar) { collar.visible = false; cm.add(collar); }
  // the risers: from the capsule's top up to where the lines of each parachute meet
  const riserM = new THREE.MeshBasicMaterial({ color: 0xd9d4c4 });
  const mk = (name, R, n, spread, riser) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2 + 0.5, hold = new THREE.Group(), c = chuteMesh(name), line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), riserM);
    hold.position.y = TOP; hold.add(c); hold.add(line); group.add(hold); hold.visible = false;
    return { hold, c, line, a, R, spread, riser };
  });
  const mains = mk('chute_main', mainR, 3, 0.4, 4.5), drogues = mk('chute_drogue', drogueR, 2, 0.16, 7);
  const place = (C, open, t, i, lean = 0) => {
    const tilt = C.spread * (0.35 + 0.65 * open) + Math.sin(t * 0.7 + i * 2.1) * 0.03;
    C.hold.rotation.set(0, 0, 0); C.hold.rotateY(-C.a); C.hold.rotateX(tilt + lean); C.hold.rotateZ(Math.sin(t * 0.9 + i) * 0.03);
    C.line.scale.y = C.riser; C.line.position.y = C.riser / 2; C.c.position.y = C.riser;
    const w = lerp(0.12, 1, open) * C.R * (1 + Math.sin(t * 3.1 + i * 1.7) * 0.012), h = C.R * lerp(1.25, 1, open);
    C.c.scale.set(w, h, w);
  };
  const R = {
    group, cm, pivot, mains, drogues,
    collar(on) { if (collar) collar.visible = !!on; },
    set(t, dt, { drogue = 0, mains: mk_ = 0, down = 0 } = {}) {
      const air = down <= 0;
      // hanging: under the drogues it swings; under the mains it hangs steady, tipped 27 degrees on its harness
      const swing = air ? (mk_ > 0 ? 0.05 : 0.22 * (drogue > 0 ? 1 : 0.3)) : 0;
      pivot.rotation.set(Math.sin(t * 1.3) * swing, 0, (air ? 0.47 * ease(mk_ * 2) : 0) + Math.cos(t * 1.1) * swing);
      drogues.forEach((C, i) => { C.hold.visible = air && drogue > 0 && mk_ < 0.12; if (C.hold.visible) place(C, ease(drogue * 1.6 - 0.2), t, i); });
      const fall = ease(down / 5);
      mains.forEach((C, i) => {
        C.hold.visible = mk_ > 0 && down < 9; if (!C.hold.visible) return;
        // reefed for the first half (a third open, streaming), then they fill one after another
        const open = air ? lerp(0.0, 0.34, ease(mk_ * 5)) + 0.66 * ease((mk_ - 0.3 - i * 0.05) * 4) : 1;
        place(C, open, t, i);
        if (!air) {
          // cut loose at the splash: all three are carried off downwind, fold flat onto the water and sink
          C.hold.rotation.set(0, 0, 0); C.hold.rotateY(lerp(-C.a, wind + (i - 1) * 0.45, ease(fall * 2))); C.hold.rotateX(lerp(C.spread, 1.52, fall));
          C.c.scale.y *= lerp(1, 0.16, fall); C.hold.position.y = TOP - fall * 3.4 - ease((down - 5) / 4) * 3; C.c.position.y = C.riser * lerp(1, 1.6, fall);
        } else C.hold.position.y = TOP;
      });
      if (bags) { const k = ease((down - 3) / 4); bags.visible = k > 0; bags.scale.setScalar(Math.max(0.01, k)); }
    },
  };
  return R;
}
