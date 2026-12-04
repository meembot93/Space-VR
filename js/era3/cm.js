// Era 3: the Apollo Command Module coming home (tools/blender/apollo_cm.py → models/sets/apollo_cm.glb): the charred
// capsule with its closed heat shield, and the whole descent under its parachutes, for every Apollo return.
//
//   const cm = commandModule();                      the capsule alone (LOD: a light copy when it is small in the sky)
//   const R = descentRig();  scene.add(R.group);     the capsule hanging under its parachutes; put R.group where the
//                                                    capsule's middle is, and each frame call
//   R.set(t, dt, { drogue: 0..1, mains: 0..1, down: seconds since it hit the water (0: still in the air) })
//     drogue: the two small ribbon drogues streaming, then filling;  mains: the three ringsails, reefed (a third
//     open) then full;  down: the mains fall away onto the sea, the capsule rights itself and its three uprighting
//     bags fill;  R.collar(true) puts the swimmers' flotation collar round it (tools/blender/recovery.py).
//   const F = fireball(G);                           the capsule coming through the air seen from outside (a scene of its own):
//     this.addScene('fireball', { group: F.group, space: F.space, bounds: 0.4, amb: 0, fogFar: 9000, update: (dt, t) => F.update(dt, t, this) });
//   const W = windowFire();  C.group.add(W.mesh);    the same fire from inside: plasma streaming past every cabin window
//     W.set(t, glow 0..1, heat 0..1 (orange .. white))
//   const b = cmBase();                              the heat shield as it is in space, before the fire (tools/blender/a13_home.py):
//     it closes the Command Module of the CSM model once the Service Module is gone (the model is one hollow shell: cut at
//     the joint it showed an open bottom). Put it at the model's origin (the joint), in the model's parent.
// The capsule's origin is the middle of its widest ring (the heat shield bulges 0.5 m below, the top is 2.9 m up).
import * as THREE from 'three';
import { setPieces } from './cabinset.js';
import { earthSpace } from './worlds.js';
import { glowSprite, glowPoints } from '../wow/fx.js';

const piece = await setPieces('apollo_cm'), recPiece = await setPieces('recovery'), homePiece = await setPieces('a13_home');
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const TOP = 2.9;
let cloth = null;

// any piece of the set by name (cm_new: the capsule brand new with its side hatch's opening cut through; cm_door: its hatch)
export const cmPiece = (name) => piece(name);

// R: the radius of the capsule's widest ring in the model it closes (the CSM model's is 2.0 m)
export function cmBase(R = 2.0) {
  const m = homePiece('cm_base'); if (!m) return null;
  const g = new THREE.Group(); g.name = 'cm_base';
  if (m.material && !m.material.userData.cmb) { m.material.roughness = 0.8; m.material.metalness = 0.05; m.material.color.setHex(0xffffff); m.material.userData.cmb = true; }
  m.rotation.x = Math.PI; m.scale.setScalar(R / 1.956); g.add(m);
  return g;
}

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
  const bags = piece('cm_bags'), collar = recPiece('collar') || piece('cm_collar');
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

// ---------- Re-entry ----------
// The capsule coming home through the air, seen from outside (first built for Apollo 8, ch21): heat shield first, the
// sheath of fire wrapped round it and streaming back, sparks flying past you, the Earth turning below.
// update(dt, t, ch) uses the chapter's key light and flame light.
export function fireball(G, { earthR = 400 } = {}) {
  const g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cm = commandModule(); cm.position.set(0.4, 1.2, -6); cm.rotation.set(0.25, 0.5, -Math.PI / 2 + 0.35); g.add(cm);
  // the sheath of fire wrapped round it and streaming back
  const wake = [0, 1, 2, 3, 4].map((i) => { const p = glowSprite([0xfff0c0, 0xffb050, 0xff7a20, 0xe04a10, 0xa02a08][i], 1, 0); p.scale.set((5 + i * 2.2) * 2.6, 4.2 + i * 1.3, 1); p.material.rotation = 0.19; p.position.set(1.2 + i * 4.4, 1.4 + i * 0.85, -6.3 + i * 0.25); g.add(p); return p; });
  // the glow round the heat shield, the trail of fire, the sparks streaming back past you
  const plasma = [glowSprite(0xff7a20, 9, 0), glowSprite(0xffd090, 4, 0)]; for (const p of plasma) { p.position.set(-1.6, 0.5, -6.3); g.add(p); }
  const trail = glowPoints(160, { sizeScale: 60 }); g.add(trail);
  const trailP = Array.from({ length: 160 }, () => ({ p: V(0, -99, 0), v: V(), life: 0 }));
  const SP = earthSpace(G, { earthR }); SP.earth.position.set(0, -460, -120); SP.earth.rotation.set(0.3, 4.2, 0.1); SP.sunDir.set(0.2, -0.4, -1).normalize();
  return { group: g, space: SP, cm, wake, plasma, trail,
    update(dt, t, ch) {
      SP.earth.rotation.x += dt * 0.03; SP.atmoU.sun.value.copy(SP.sunDir);
      ch.key.position.set(0.6, -3, -8); ch.key.target.position.copy(cm.position); ch.key.intensity = 1.5;
      ch.flameLight.position.set(-1.2, 1.2, -5.2); ch.flameLight.intensity = 30 * (0.8 + 0.2 * Math.sin(t * 25)); ch.flameLight.distance = 14;
      plasma[0].material.opacity = 0.75 + 0.25 * Math.sin(t * 19); plasma[1].material.opacity = 0.9;
      wake.forEach((p, i) => { p.material.opacity = (0.95 - i * 0.13) * (0.8 + 0.2 * Math.sin(t * (23 - i * 3) + i)); });
      cm.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.06; cm.rotation.x = 0.25 + Math.sin(t * 1.1) * 0.04;
      cm.position.x = 0.4 + Math.sin(t * 13) * 0.01;
      const U = trail.userData;
      trailP.forEach((p, i) => {
        p.life -= dt;
        if (p.life <= 0) { p.life = 0.5 + Math.random() * 1.2; const a = Math.random() * 6.28, rr = 1.6 + Math.random() * 0.6; p.p.set(-1.5, 0.6 + Math.sin(a) * rr, -6.2 + Math.cos(a) * rr); p.v.set(8 + Math.random() * 12, 1 + Math.random() * 2, (Math.random() - 0.5) * 2); }
        p.p.addScaledVector(p.v, dt); const k = clamp01(p.life);
        U.pos.set([p.p.x, p.p.y, p.p.z], i * 3); U.col.set([k, k * 0.5, k * 0.12], i * 3); U.size[i] = 0.5 + k * 1.1;
      });
      U.commit();
    } };
}

// The fire seen from inside: a shell of streaming plasma round the cabin, so every window is full of it (glow 0: the
// stars again). It draws before the window glass and behind the walls. Centre it on your eyes: mesh.position (0, 1.6, 0).
export function windowFire(R = 7) {
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 0 }, heat: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, k, heat; varying vec3 vP;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ return n2(p) * 0.55 + n2(p * 2.13 + 7.1) * 0.3 + n2(p * 4.7 + 3.3) * 0.15; }
      void main(){ vec3 d = normalize(vP); float a = atan(d.x, d.y);
        // tongues of flame racing forward past the glass (the heat shield is behind your back), flickering
        float u = d.z * 2.2 + t * 3.4; float f = fbm(vec2(a * 2.2, u)) * 0.65 + fbm(vec2(a * 6.0 + 2.0, u * 2.6)) * 0.45;
        float lick = smoothstep(0.3, 0.85, f) * (0.85 + 0.15 * sin(t * 31.0 + a * 3.0));
        vec3 lo = mix(vec3(0.6, 0.09, 0.01), vec3(1.0, 0.7, 0.46), heat), hi = mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.98, 0.93), heat);
        gl_FragColor = vec4(mix(lo, hi, lick) * (0.85 + 0.5 * heat), k); }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 16), mat); mesh.position.set(0, 1.6, 0); mesh.renderOrder = -5; mesh.frustumCulled = false; mesh.name = 'window_fire';
  return { mesh, set(t, glow, heat = 0) { mat.uniforms.t.value = t; mat.uniforms.k.value = glow; mat.uniforms.heat.value = heat; mesh.visible = glow > 0.003; } };
}
