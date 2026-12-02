// Era 3, Apollo 11 part 8 (n 29): Homecoming. 21-24 July 1969.
//
// 1. Behind the Moon one last time, the engine fires for home. "Time to open up the LRL doors, Charlie."
// 2. Reentry: from your couch the windows glow orange, then blazing white, then black; then the same fall seen from
//    outside, the capsule heat shield first in its sheath of fire (the view built for Apollo 8: js/era3/cm.js).
// 3. Three red-and-white parachutes bloom against the blue Pacific sky (the music starts and plays
//    to the end). Splashdown, 24 July. Then the recovery: the flotation collar on, the swimmers' rafts, Helicopter 66
//    hovering over them and the first of the crew going up in the rescue net (js/era3/recovery.js).
// 4. On USS Hornet: the crew wave through the window of the sealed trailer; the President greets them.
// 5. Huntsville, Alabama: the crowd lifts Wernher von Braun onto their shoulders.
import * as THREE from 'three';
import { streetFronts } from '../era3/outlook.js';
import { grove } from '../trees.js';
import { shipPiece } from '../era3/ships.js';
import { seaKing, hoistLine, raft, afloat, rotorWash, RAFT } from '../era3/recovery.js';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo } from '../era3/base.js';
import { person, sit, wear, Crowd } from '../era3/folk.js';
import { loadAll, copy } from '../era3/craft.js';
import { cabin, dressCabin } from '../era3/cabin.js';
import { descentRig, fireball, windowFire } from '../era3/cm.js';
import { envMap, flameMesh, cabinRumble, clank, beep, wave } from '../era3/fx.js';
import { moonGround, spaceSun, sea, groundPlane } from '../era3/worlds.js';
import { picture } from '../era3/sets.js';
import { quarantineTrailer } from '../era3/mqf.js';
import { glowSprite, glowPoints, rumble, whoosh } from '../wow/fx.js';
import { canvasTex, damp, lerp } from '../util.js';
import { rng } from '../shapes.js';

const M = await loadAll(['craft/apollo_csm', 'props/helmet_apollo']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c1 = new THREE.Color(), _c2 = new THREE.Color();

// the Moon's far side from orbit, dark (as in parts 4 and 7)
function orbitGround(seed, R = 3000, H = 190) {
  const r = rng(seed), craters = [];
  for (let i = 0; i < 90; i++) { const rad = 15 + Math.pow(r(), 2.2) * 190; craters.push([(r() - 0.5) * 2900, (r() - 0.5) * 2900, rad, rad * (0.16 + r() * 0.08)]); }
  const MG = moonGround({ size: 3000, seg: 230, seed, craters, rocks: 0 });
  const p = MG.ground.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * 1.6 - (x * x + z * z) / (2 * R)); }
  MG.ground.geometry.computeVertexNormals(); MG.ground.frustumCulled = false;
  const pivot = new THREE.Group(); pivot.position.y = 1.6 - H - R; MG.group.position.y = R; pivot.add(MG.group); pivot.rotation.x = -500 / R;
  pivot.userData.slide = (dt, speed = 14) => { pivot.rotation.x = Math.min(pivot.rotation.x + dt * speed / R, 0); };
  return pivot;
}
// Keep only the Command Module of the CSM model (cut away the Service Module below it)
function cmOnly(o) {
  const plane = new THREE.Plane(V(0, 1, 0), 0);
  o.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.clippingPlanes = [plane]; } });
  return () => { o.updateWorldMatrix(true, false); const up = V(0, 1, 0).transformDirection(o.matrixWorld), p = o.getWorldPosition(_a); plane.setFromNormalAndCoplanarPoint(up, p.addScaledVector(up, -0.02)); };
}
// a parachute: a shallow dome of red and white panels, with its lines down to a point
function chute(R = 4) {
  const g = new THREE.Group();
  const tex = canvasTex(512, 128, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f4f0e8' : '#d83020'; c.fillRect(i * w / 16, 0, w / 16 + 1, h); } c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, h * 0.85, w, h * 0.15); });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 }));
  dome.scale.y = 0.6; g.add(dome);
  const lines = []; const rim = R * Math.sin(Math.PI * 0.42), ry = R * Math.cos(Math.PI * 0.42) * 0.6;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; lines.push(Math.cos(a) * rim, ry, Math.sin(a) * rim, 0, -R * 2.6, 0); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xd8d4c8, transparent: true, opacity: 0.6 })));
  return g;
}

export default class A11Home extends Chapter3 {
  constructor(G) {
    super(G, 29);
    G.renderer.localClippingEnabled = true;
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { tei: 0, heat: 0, chutes: 0, splash: 0, lift: 0, rec: 0 });
    this.buildTEI(); this.buildReentry(); this.buildFireball(); this.buildSea(); this.buildHornet(); this.buildHuntsville();
    Object.assign(G.narration.radio, { ch29_02: 'nasa', ch29_07: 'tv' });
  }

  // ---------- 1. The burn for home, behind the Moon ----------
  buildTEI() {
    const g = new THREE.Group();
    const moon = this.moonT = orbitGround(57); g.add(moon);
    const csm = this.csmT = new THREE.Group(); const o = copy(M.apollo_csm, envMap('space'), 1.1); csm.add(o); csm.rotation.set(0, 0.5, -Math.PI / 2 - 0.1); csm.position.set(1.5, 0.8, -12); g.add(csm);
    const ex = new THREE.Box3().setFromObject(o);
    this.sps = flameMesh(8, 1.6, 'hyper'); this.sps.position.y = ex.min.y; o.add(this.sps); this.sps.userData.set(0, 0);
    this.addScene('tei', { group: g, bounds: 0.4, amb: 0, fogFar: 9000, airless: true,
      enter: () => { this.G.sky.set(200, -70); },
      update: (dt, t) => {
        const s = this.s;
        moon.userData.slide(dt * this.F, 10);
        this.key.position.set(-30, 10, 20); this.key.target.position.copy(csm.position); this.key.intensity = 0.25;   // only starlight and earthshine
        this.sps.userData.set(s.tei ? 0.9 + 0.1 * Math.sin(t * 31) : 0, t);
        this.flameLight.position.copy(csm.position).add(V(-10, 0, 3)); this.flameLight.intensity = s.tei ? 10 : 0; this.flameLight.distance = 40; this.flameLight.color.setHex(0xffc890);
        this.teiK = s.tei ? (this.teiK || 0) + dt * this.F : this.teiK || 0;
        csm.position.x = 1.5 + this.teiK * this.teiK * 0.03;
      } });
  }

  // ---------- 2. Reentry ----------
  buildReentry() {
    const g = new THREE.Group();
    const C = this.Cr = cabin('apollo', { seat: 'center' }); g.add(C.group);
    dressCabin(C);
    this.neilR = C.seat(person(C.group, 'armstrong', C.crew[0].pos.clone(), Math.PI), 0);
    this.mikeR = C.seat(person(C.group, 'collins', C.crew[1].pos.clone(), Math.PI), 1);
    for (const P of [this.neilR, this.mikeR]) wear(P, copy(M.helmet_apollo), { lift: -0.05, size: 1 });
    this.people.push(this.neilR, this.mikeR);
    // the fire outside every window: plasma streaming past the glass (js/era3/cm.js)
    const WF = this.winFire = windowFire(); g.add(WF.mesh);
    this.addScene('reentry', { group: g, bounds: 0.2, indoors: true, airless: true, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true, 0.6); this.G.sky.set(200, -70); },
      update: (dt, t) => {
        const s = this.s;
        // ten seconds: orange by 1.5 s, blazing white from 3 to 5.5 s, dying away to black from 8 s (the narration's own pace)
        this.hK = s.heat ? (this.hK || 0) + dt * this.F / 10 : 0;
        const k = this.hK, glow = k < 0.15 ? k / 0.15 : k < 0.8 ? 1 : Math.max(0, 1 - (k - 0.8) / 0.15), white = ease((k - 0.3) / 0.25) * (1 - 0.7 * ease((k - 0.7) / 0.2));
        const col = _c1.setHex(0xff6a20).lerp(_c2.setHex(0xfff4e0), white);
        WF.set(t, s.heat ? glow : 0, white);
        this.lamp.position.set(0, 2.2, -1.0); this.lamp.color.copy(col); this.lamp.intensity = glow * (3.5 + 2.5 * white); this.lamp.distance = 4;
        if (s.heat && glow > 0.3) C.group.position.set((Math.random() - 0.5) * 0.006 * glow, (Math.random() - 0.5) * 0.006 * glow, 0); else C.group.position.set(0, 0, 0);
        if (s.heat && (this.rT = (this.rT || 0) - dt) <= 0) { this.rT = 3; cabinRumble(this.G, 4, 0.18 * glow + 0.02); }
      },
      exit: () => { this.lamp.color.setHex(0xffe8c8); } });
  }

  // ---------- 2b. The same fall from outside (the Apollo 8 view, js/era3/cm.js) ----------
  buildFireball() {
    const F = this.FB = fireball(this.G);
    this.addScene('fireball', { group: F.group, bounds: 0.4, space: F.space, amb: 0, fogFar: 9000, update: (dt, t) => F.update(dt, t, this) });
  }

  // ---------- 3. Parachutes, splashdown, and the recovery ----------
  buildSea() {
    const g = new THREE.Group();
    const S = this.seaM = sea({ size: 6000, col: 0x1a4a7a, sky: 0x8ab8e8, sun: V(0.4, 0.7, -0.4) }); S.position.y = -0.3; g.add(S);
    // the capsule under its three parachutes (js/era3/cm.js); afloat, its hatch is turned toward you
    const rig = this.rig = descentRig({ wind: 0 }), cm = this.cmS = rig.group; g.add(cm);   // (wind 0: the parachutes are carried off behind it, away from you)
    const YAW = -2.62, CX = -3, CZ = -16, hx = -Math.sin(YAW), hz = -Math.cos(YAW);      // (hx, hz): the way the hatch faces
    this.splash = glowSprite(0xffffff, 14, 0); g.add(this.splash);
    // ---- the recovery (js/era3/recovery.js): Helicopter 66 with its hoist and rescue net, the downwash, two rafts
    const H = this.heli = seaKing(); g.add(H.group);
    const W = this.hoist = hoistLine(H); g.add(W.group); W.group.visible = false;
    const wash = this.wash = rotorWash(S); g.add(wash.group);
    const r1 = this.raft1 = raft(), r2 = this.raft2 = raft(); g.add(r1, r2); r1.visible = r2.visible = false;
    const R1 = { x: CX + hx * 3.42, z: CZ + hz * 3.42, yaw: Math.atan2(hz, -hx) }, R2 = { x: CX + 6.3, z: CZ - 1.4, yaw: 0.5 };
    const PICK = this.pick = V(R1.x + hx * 1.75, 0, R1.z + hz * 1.75);                 // where the net comes down, beside the crew's raft
    const HYAW = -1.92, HOVER = 10.6;                                                   // the helicopter's heading in the hover (its open door toward you), its wheels' height
    const hov = V(1.66, 0, -0.12).applyAxisAngle(V(0, 1, 0), HYAW), HP = V(PICK.x - hov.x, HOVER, PICK.z - hov.z);
    // the swimmers: one sitting on the collar by the hatch, one in each raft (each his own build and suit shade)
    const seatOn = (P, h) => { sit(P); P.seatH = h; return P; };
    this.swim = [seatOn(person(rig.cm, 'frogman', V(1.64, 0.44, -1.38), 2.27), 0.5), seatOn(person(r1, 'frogman', V(0.6, RAFT.floor, -1.05), -Math.PI / 2), RAFT.tube - RAFT.floor),
      seatOn(person(r2, 'frogman', V(0.6, RAFT.floor, 0.35), -Math.PI / 2), RAFT.tube - RAFT.floor)];
    // the crew, in their grey-green isolation garments, hoods up: two waiting on the raft's thwart, the first going up in the net
    this.crewS = [seatOn(person(W.net, 'armstrong_casual', V(-0.14, 0.03, 0), Math.PI / 2), 0.36), seatOn(person(r1, 'aldrin_casual', V(-0.3, RAFT.floor, 0.05), Math.PI), 0.46), seatOn(person(r1, 'collins_casual', V(0.28, RAFT.floor, 0.05), Math.PI), 0.46)];
    this.people.push(...this.swim, ...this.crewS);
    for (const P of [...this.swim, ...this.crewS]) P.g.visible = false;
    this.addScene('sea', { group: g, bounds: 0.6, place: { lat: 13.3, year: 1969, sunLon: 121 }, amb: 0.5, fogFar: 4000, mist: 0.05,
      height: () => 0.6,
      sky: () => { this.G.sky.set(80, 42); this.key.position.set(40, 70, -30); this.key.target.position.set(0, 0, -30); this.key.intensity = 2.6; },
      update: (dt, t) => {
        const s = this.s, sea_ = S.userData;
        sea_.update?.(t);
        // descending: from 58 m up, far ahead of you, down a long slant to the water (so the whole fall is in view)
        this.dK = s.chutes ? clamp01((this.dK || 0) + dt * this.F / 26) : 0;
        const down = this.dK >= 1, bx = lerp(-13, CX, this.dK), bz = lerp(-64, CZ, this.dK);
        if (!down) { cm.position.set(bx, lerp(58, 0.2, this.dK), bz); cm.rotation.set(0, YAW, 0); }
        else afloat(cm, S, CX, CZ, { yaw: YAW, sink: 0.32, len: 3.4, wid: 3.4, k: 0.55 });            // afloat: it rides the swell
        if (down && !this.splashed) { this.splashed = true; this.spT = 0; wave(this.G, cm.position, 0.5); sea_.splash?.(CX, CZ, 1.25); }
        if (this.spT != null) this.spT += dt;
        const spT = this.spT || 0, rec = !!s.rec && down;
        if (rec) this.recT = (this.recT || 0) + dt; else this.recT = 0;
        rig.set(t, dt, { drogue: s.chutes ? 1 : 0, mains: s.chutes ? clamp01((this.dK - 0.08) * 3) : 0, down: down ? (rec ? 20 : spT || 0.01) : 0 });
        rig.collar(rec);
        this.splash.position.copy(cm.position).add(_a.set(0, 1.5, 0)); this.splash.material.opacity = down ? Math.max(0, 0.7 - spT * 0.6) : 0; this.splash.scale.setScalar(8 + spT * 6);
        // foam round the capsule, and its green dye marker spreading down the swell
        sea_.wake?.(CX, CZ, down ? (rec ? 3.9 : 3.0) : 0, 0.75); sea_.dye?.(CX - 3.5, CZ - 5, down ? Math.min(11, 3 + (rec ? 30 : spT) * 0.5) : 0, 0.7 * clamp01(spT / 5));
        // the swimmers and the crew, each his own build and suit shade; the rafts on the swell
        this.swim.forEach((P, i) => { if (!P.own && P.rig) { P.own = true; P.g.scale.multiplyScalar([1, 0.94, 1.05][i]); const tint = new THREE.Color([0xffffff, 0xffd2b0, 0xb8c8e8][i]); P.g.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.multiply(tint); } }); } });
        this.crewS.forEach((P) => { if (!P.own && P.rig) { P.own = true; const tint = new THREE.Color(0x8f9a86); P.g.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.multiply(tint); } }); } });
        r1.visible = r2.visible = W.group.visible = rec; for (const P of [...this.swim, ...this.crewS]) P.g.visible = rec;
        if (rec) {
          afloat(r1, S, R1.x, R1.z, { yaw: R1.yaw, sink: 0, len: 3.0, wid: 1.5 }); afloat(r2, S, R2.x, R2.z, { yaw: R2.yaw, sink: 0, len: 3.0, wid: 1.5 });
          const [fa, fb, fc] = this.swim; fa.pose = 'wave'; fb.pose = 'idle'; fc.pose = 'idle';
          W.floor(_b); _b.y += 1.2; for (const P of [fa, fb, fc, this.crewS[1], this.crewS[2]]) P.look = _b;
        }
        // Helicopter 66: standing off in a wide circle while the capsule comes down, then in the hover over the raft
        const T = this.recT;
        if (!rec) { const a = t * 0.11 + 0.6; H.group.position.set(CX + 10 + Math.cos(a) * 85, 34 + Math.sin(t * 0.3) * 1.5, CZ - 70 + Math.sin(a) * 34); H.group.rotation.set(0.06, -a, -0.1, 'YXZ'); wash.set(t, dt, 0, 0, 0); }
        else {
          H.group.position.set(HP.x + Math.sin(t * 0.43) * 0.25, HP.y + Math.sin(t * 0.6) * 0.18, HP.z + Math.cos(t * 0.37) * 0.22);
          H.group.rotation.set(Math.sin(t * 0.5) * 0.012 - 0.02, HYAW + Math.sin(t * 0.31) * 0.03, Math.sin(t * 0.41) * 0.015, 'YXZ');
          wash.set(t, dt, HP.x, HP.z, 0.8, 12);
          // the net: clear of the water with the first man aboard, then up to the door (about a metre a second)
          const drop = lerp(HOVER + 2.56 - 1.96 - 1.1, 0.4, ease(clamp01((T - 2.5) / 11)));
          W.set(t, drop, { yaw: -1.37, sway: 1 - 0.8 * ease(clamp01((T - 9) / 4)) });
        }
        H.set(t, dt, { rotor: 1 });
      } });
  }

  // ---------- 4. USS Hornet: the sealed trailer and the President ----------
  buildHornet() {
    const g = new THREE.Group();
    const S = this.seaH = sea({ size: 6000, col: 0x1a4a7a, sky: 0x8ab8e8, sun: V(0.4, 0.7, -0.4) }); S.position.y = -18; g.add(S);
    // the flight deck: grey steel, painted lines, the island to one side
    const deckTex = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5a5e60'; c.fillRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 3000; i++) { const v = 80 + r() * 30 | 0; c.fillStyle = `rgba(${v},${v + 3},${v + 5},0.3)`; c.fillRect(r() * w, r() * h, 3, 1); } c.fillStyle = 'rgba(30,30,30,0.4)'; for (let y = 0; y < h; y += 32) c.fillRect(0, y, w, 1); c.fillStyle = '#e8e4d0'; c.fillRect(w * 0.48, 0, 6, h); });
    deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(4, 16);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(32, 1, 120), new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.85 })); deck.position.set(0, -0.5, -20); g.add(deck);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(28, 17, 116), new THREE.MeshStandardMaterial({ color: 0x6a7074, roughness: 0.8 })); hull.position.set(0, -9.5, -20); g.add(hull);
    const k = new Kit();
    { const isl = shipPiece('carrier_island', { x: 12.6, z: -26 });   // the island: bridges, funnel, tripod mast, the big 12 (Blender set)
      if (isl) g.add(isl); else { k.box(5, 12, 20, 0x7a8084, [13, 6, -26]); k.box(3, 4, 8, 0x7a8084, [13, 14, -26]); k.cyl(0.2, 0.2, 10, 6, 0x5a5e60, [13, 21, -26]); }
      for (const [x, z, yaw] of [[-8.5, -44, 0.5], [-7.5, -62, 0.35], [5, 26, -2.6]]) { const h = seaKing(); h.group.position.set(x, 0, z); h.group.rotation.y = yaw; g.add(h.group); } }   // Sea Kings spotted on deck, rotors stopped
    // a working flight deck: catwalks and whip aerials along the edges, arrestor wires, yellow deck tractors,
    // the crash crane, chocks and tie-down chains, fire carts, the deck-edge elevator, the bow's big 12
    for (const sx of [-1, 1]) { k.box(1.6, 0.1, 118, 0x4a4e52, [sx * 16.8, -0.9, -20]); for (let i = 0; i < 40; i++) { k.cyl(0.025, 0.025, 1.0, 4, 0x8a8e92, [sx * 17.55, -0.4, -78 + i * 3]); } k.box(0.04, 0.04, 118, 0x8a8e92, [sx * 17.55, 0.08, -20]); if (sx < 0) for (let i = 0; i < 9; i++) k.cyl(0.02, 0.04, 6.5, 4, 0x8a8e92, [sx * 17.2, 2.2, -70 + i * 12], [0, 0, sx * -0.5]); }
    for (let i = 0; i < 4; i++) { k.box(31, 0.03, 0.05, 0x1a1a1a, [0, 0.02, 18 + i * 5]); }
    for (const [x, z, yaw] of [[-11, -14, 0.4], [9, 8, 2.2], [-10, 14, 1.2]]) { k.box(1.5, 0.7, 2.6, 0xd8b030, [x, 0.55, z], [0, yaw, 0]); k.box(1.3, 0.5, 0.9, 0xd8b030, [x - Math.sin(yaw) * 0.6, 1.1, z - Math.cos(yaw) * 0.6], [0, yaw, 0]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.3, 0.3, 0.25, 8, 0x1a1a1a, [x + a * 0.75 * Math.cos(yaw) + b * 0.8 * Math.sin(yaw), 0.3, z - a * 0.75 * Math.sin(yaw) + b * 0.8 * Math.cos(yaw)], [0, yaw, Math.PI / 2]); }
    k.box(3, 1.6, 5, 0xd8b030, [10, 1.2, -46]); k.box(2, 1.6, 2, 0xd8b030, [10, 2.8, -47.2]); k.box(0.5, 0.5, 9, 0xd8b030, [10, 5.2, -43], [-0.45, 0, 0]); for (const a of [-1, 1]) for (const b of [-1.6, 1.6]) k.cyl(0.6, 0.6, 0.5, 10, 0x1a1a1a, [10 + a * 1.5, 0.6, -46 + b], [0, 0, Math.PI / 2]);
    for (const [x, z] of [[-13, -30], [11.5, -8], [-12, 2]]) { k.box(1.1, 0.9, 0.7, 0xb02a20, [x, 0.6, z]); k.cyl(0.25, 0.25, 0.7, 8, 0xb02a20, [x, 1.2, z], [0, 0, Math.PI / 2]); for (const o of [-0.4, 0.4]) k.cyl(0.18, 0.18, 0.1, 8, 0x1a1a1a, [x + o, 0.18, z + 0.36], [Math.PI / 2, 0, 0]); }
    k.box(14, 0.06, 16, 0x52565a, [-16.5, 0.0, -34]); for (const [dx, dz, w, d] of [[0, -8, 14, 0.25], [0, 8, 14, 0.25], [7, 0, 0.25, 16]]) k.box(w, 0.02, d, 0xd8b030, [-16.5 + dx, 0.04, -34 + dz]);
    { const num = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, map: canvasTex(256, 340, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#e8e8e0'; c.font = 'bold 300px sans-serif'; c.textAlign = 'center'; c.fillText('12', w / 2, h * 0.84); }) })); num.rotation.x = -Math.PI / 2; num.position.set(0, 0.03, -66); g.add(num); }
    // the ship's company manning the rail in their whites
    { const spots = []; for (let i = 0; i < 70; i++) spots.push({ x: -14.6 + (i % 2) * 0.5, y: 0, z: -52 + i * 1.05, yaw: Math.PI / 2 + (i % 3 - 1) * 0.06 }); for (let i = 0; i < 26; i++) spots.push({ x: 9.2, y: 0, z: 2 + i * 1.05, yaw: -Math.PI / 2 - 0.3 });
      this.railCrew = new Crowd(spots, { seed: 2941, near: 16, who: ['sailor_us'] }); g.add(this.railCrew.group); }
    k.box(0.2, 1.0, 120, 0x9a9e9a, [-16, 0.5, -20]);
    // a bunting-hung platform for the President, a band's music stands, a red carpet to the trailer
    k.box(4, 0.3, 3, 0x6a3a2a, [-4.6, 0.15, -1.2]); k.box(1.7, 0.04, 8, 0xa02020, [3.0, 0.02, -4.2]);
    for (let i = 0; i < 6; i++) k.cyl(0.015, 0.015, 1.1, 4, 0x2a2a2a, [-9 + i * 0.7, 0.55, 3]);
    g.add(k.mesh(FLAT));
    const bunting = picture(4.2, 0.6, (c, w, h) => { const cols = ['#b22234', '#f4f0e8', '#3c3b6e']; for (let i = 0; i < 9; i++) { c.fillStyle = cols[i % 3]; c.beginPath(); c.moveTo(i * w / 9, 0); c.lineTo((i + 1) * w / 9, 0); c.quadraticCurveTo((i + 0.5) * w / 9, h * 1.6, i * w / 9, 0); c.fill(); } }, { frame: 0x6a3a2a, px: 512 });
    bunting.position.set(-4.6, 0.6, 0.35); g.add(bunting);
    // the Mobile Quarantine Facility: a silver trailer with a rounded back and a window in it
    // (hollow, so you can see the crew through the window: walls, roof and floor as separate panels)
    // (the trailer itself is a Blender model: js/era3/mqf.js; the window's measures below match it)
    const W = 1.3, WZ0 = 1.8, WZ1 = 3.2, WY0 = 1.55, WY1 = 2.25;
    const mqf = quarantineTrailer({ env: envMap('day') }); mqf.position.set(0, 0, -9); g.add(mqf);
    const inside = new THREE.PointLight(0xfff0d8, 1.2, 4, 1.5); inside.position.set(0.3, 2.3, -6.5); g.add(inside);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(WZ1 - WZ0, WY1 - WY0), new THREE.MeshBasicMaterial({ color: 0x9ab8d0, transparent: true, opacity: 0.12, depthWrite: false })); glass.position.set(W + 0.01, (WY0 + WY1) / 2, -9 + (WZ0 + WZ1) / 2); glass.rotation.y = Math.PI / 2; g.add(glass);
    // the President's microphones on their stand, and brass posts with a rope along the red carpet
    { const pk = new Kit(); pk.cyl(0.14, 0.16, 0.03, 12, 0x2a2a2c, [2.05, 0.015, -6.45]); pk.cyl(0.014, 0.014, 1.38, 6, 0x9a9ea2, [2.05, 0.7, -6.45]); for (const dz of [-0.05, 0.05]) { pk.cyl(0.022, 0.022, 0.14, 8, 0x3a3a3e, [2.02, 1.42, -6.45 + dz], [0, 0, 0.9]); pk.ball(0.03, 1, 0x6a6e72, [1.96, 1.47, -6.45 + dz]); }
      for (const sx of [4.0]) { for (const z of [-7.6, -5.4, -3.2, -1.0]) { pk.cyl(0.025, 0.025, 0.95, 8, 0xc8a850, [sx, 0.475, z]); pk.cyl(0.13, 0.15, 0.03, 12, 0xc8a850, [sx, 0.015, z]); pk.ball(0.04, 1, 0xc8a850, [sx, 0.97, z]); } for (const z of [-6.5, -4.3, -2.1]) pk.tube([[sx, 0.9, z - 1.1], [sx, 0.72, z], [sx, 0.9, z + 1.1]], 0.018, 0x7a1a1a, 5); }
      g.add(pk.mesh(FLAT)); }
    // the crew at the window (in their flight suits), the President outside it
    this.crewW = [['armstrong_casual', 2.5], ['aldrin_casual', 3.0], ['collins_casual', 2.0]].map(([w, z], i) => { const P = person(g, w, V(0.55 - i * 0.12, mqf.userData.floor ?? 0.28, -9 + z), Math.PI / 2); P.pose = i === 1 ? 'idle' : 'wave'; return P; });
    this.nixon = person(g, 'nixon', V(2.6, 0, -6.3), -Math.PI / 2 + 0.2); this.nixon.look = V(1.3, 1.9, -6.5);
    this.navy = [['navy_officer', 4.6, -4.0, -1.2], ['sailor_us', 5.3, -5.4, -1.6], ['sailor_us', 6.4, -6.6, -1.4], ['sailor_us', 6.6, -11.4, -1.9], ['navy_officer', 5.6, -12.6, -2.2]].map(([w, x, z, yaw]) => person(g, w, V(x, 0, z), yaw));
    this.people.push(...this.crewW, this.nixon, ...this.navy);
    this.addScene('hornet', { group: g, bounds: 3, place: { lat: 13.3, year: 1969, sunLon: 121 }, amb: 0.5, fogFar: 4000, mist: 0.04,
      sky: () => { this.G.sky.set(100, 35); this.key.position.set(40, 70, -10); this.key.target.position.set(0, 0, -8); this.key.intensity = 2.6; },
      update: (dt, t) => {
        this.seaH.userData.update?.(t); this.railCrew?.update(t, dt, 'idle');
        this.nixon.pose = this.s.nixon ? 'talk' : 'wave';
        for (const P of this.navy) P.look = this.nixon.g.position.clone().add(V(0, 1.6, 0));
      } });
  }

  // ---------- 5. Huntsville: von Braun on their shoulders ----------
  buildHuntsville() {
    const g = new THREE.Group();
    g.add(groundPlane({ size: 400, seg: 40, color: (x, z, c) => c.setHex(Math.abs(x) < 20 && z < 24 ? 0x3a3a3c : 0x4a4a46) }));
    // the courthouse square at night: shop fronts with lit windows on three sides, the columned county
    // courthouse with its clock cupola at the head of the street, parked cars, oaks, strings of lights
    const k = new Kit(), r = rng(5);
    streetFronts(g, [
      { style: 'shops', x: -27, z: -10, w: 62, h: 9.5, d: 12, yaw: Math.PI / 2 }, { style: 'shops', x: 27, z: -10, w: 62, h: 10.5, d: 12, yaw: -Math.PI / 2 },
      { style: 'shops', x: -34, z: 30, w: 50, h: 9, d: 12, yaw: Math.PI }, { style: 'shops', x: 34, z: 30, w: 50, h: 11, d: 12, yaw: Math.PI },
      { style: 'office', x: -62, z: -52, w: 40, h: 16, d: 14, yaw: 0 }, { style: 'office', x: 60, z: -56, w: 44, h: 20, d: 14, yaw: 0 } ], { night: true });
    { const CZ = -40, ST = 0xd8d2c0;                      // the courthouse
      k.box(30, 1.2, 16, 0xb8b2a2, [0, 0.6, CZ]); for (let i = 0; i < 5; i++) k.box(14 - i * 0.0, 0.24, 0.5, 0xc8c2b0, [0, 0.12 + i * 0.24, CZ + 8.2 + (4 - i) * 0.5]);
      k.box(28, 9, 14, ST, [0, 5.7, CZ]); k.box(29, 0.8, 15, 0xc8c2b0, [0, 10.6, CZ]); k.box(16, 0.7, 4.4, 0xc8c2b0, [0, 10.55, CZ + 8.6]);
      for (let i = 0; i < 6; i++) { const x = -6.5 + i * 2.6; k.cyl(0.42, 0.5, 8.6, 12, 0xe8e2d2, [x, 5.5, CZ + 9.4]); k.box(1.2, 0.3, 1.2, 0xe8e2d2, [x, 1.35, CZ + 9.4]); k.box(1.1, 0.3, 1.1, 0xe8e2d2, [x, 10.0, CZ + 9.4]); }
      for (const sg of [-1, 1]) k.box(8.6, 0.5, 4.6, 0xd0cab8, [sg * 4.0, 12.0, CZ + 8.6], [0, 0, sg * 0.36]); k.box(15.4, 2.6, 0.4, ST, [0, 11.4, CZ + 6.6]);
      for (let fy = 0; fy < 2; fy++) for (let i = 0; i < 8; i++) { const x = -12.2 + i * 3.5; if (Math.abs(x) < 7 && fy === 0) continue; k.box(1.3, 2.6, 0.1, 0xf8d890, [x, 3.4 + fy * 4.0, CZ + 7.03]); k.box(1.6, 0.2, 0.2, 0xe8e2d2, [x, 2.0 + fy * 4.0, CZ + 7.08]); k.box(0.08, 2.6, 0.12, 0x5a5448, [x, 3.4 + fy * 4.0, CZ + 7.06]); }
      k.box(2.4, 4.2, 0.1, 0x3a2a1a, [0, 3.3, CZ + 7.03]); k.box(2.0, 1.0, 0.12, 0xf8d890, [0, 6.0, CZ + 7.03]);
      k.box(6, 3, 6, ST, [0, 12.5, CZ]); k.cyl(2.6, 2.8, 3.4, 8, 0xe8e2d2, [0, 15.7, CZ]); k.add(new THREE.SphereGeometry(2.7, 12, 6, 0, 6.3, 0, 1.6), 0x5a8a7a, [0, 17.4, CZ]); k.cyl(0.08, 0.08, 4, 5, 0xc8a040, [0, 21.8, CZ]);
      k.cyl(1.0, 1.0, 0.1, 16, 0xfff4d0, [0, 15.7, CZ + 2.62], [Math.PI / 2, 0, 0]); k.box(0.06, 0.8, 0.04, 0x1a1a1a, [0, 16.05, CZ + 2.7]); k.box(0.5, 0.06, 0.04, 0x1a1a1a, [0.22, 15.7, CZ + 2.7]);
      k.box(1.5, 0.95, 0.04, 0xb22234, [0.8, 23.3, CZ]); k.box(0.6, 0.5, 0.05, 0x3c3b6e, [0.35, 23.52, CZ]); }
    // the lawn round the courthouse, kerbs, parked cars nose-in, a soldier's monument, benches
    k.box(44, 0.12, 30, 0x3e5a34, [0, 0.06, -40]); for (const sx of [-1, 1]) { k.box(0.3, 0.2, 60, 0x9a968c, [sx * 20.2, 0.1, -6]); k.box(0.3, 0.2, 60, 0x9a968c, [sx * 8.2, 0.1, 6]); }
    for (let i = 0; i < 22; i++) { const sx = i % 2 ? 1 : -1, z = -34 + Math.floor(i / 2) * 5.4, col = [0x7a2a2a, 0x2a4a6a, 0xd8d4c4, 0x3a5a4a, 0x1a1a1e, 0x8ab0c0, 0xc8a850][i % 7]; if (r() < 0.2) continue; k.box(4.6, 0.7, 1.8, col, [sx * 17.4, 0.62, z]); k.box(2.3, 0.55, 1.6, col, [sx * 17.2, 1.2, z]); k.box(2.34, 0.36, 1.64, 0x1e2c36, [sx * 17.2, 1.2, z]); for (const a of [-1.5, 1.5]) for (const b of [-0.85, 0.85]) k.cyl(0.33, 0.33, 0.2, 8, 0x141414, [sx * 17.4 + a, 0.33, z + b], [Math.PI / 2, 0, 0]); }
    k.box(1.6, 1.8, 1.6, 0xb8b2a2, [-13, 0.9, -22]); k.box(1.1, 0.4, 1.1, 0xc8c2b0, [-13, 2.0, -22]); k.cyl(0.25, 0.3, 1.9, 8, 0x5a6a5a, [-13, 3.1, -22]); k.ball(0.22, 1, 0x5a6a5a, [-13, 4.2, -22]);
    for (const [x, z, yaw] of [[11, -21, 0], [-11, -27, 0], [13, -29, Math.PI / 2]]) { k.box(1.8, 0.08, 0.5, 0x5a3a22, [x, 0.5, z], [0, yaw, 0]); k.box(1.8, 0.5, 0.06, 0x5a3a22, [x - Math.sin(yaw) * 0.25, 0.85, z - Math.cos(yaw) * 0.25], [0, yaw, 0]); }
    // strings of bulbs across the street and bunting on the lamp posts
    for (const z of [-18, -11, -3, 4]) { for (let i = 0; i <= 28; i++) { const u = i / 28, x = -7 + u * 14, y = 4.9 - Math.sin(u * Math.PI) * 0.7; k.ball(0.07, 0, [0xfff0c0, 0xff8a70, 0x9ac8ff, 0xfff0c0][i % 4], [x, y, z]); } }
    { const oaks = []; for (const [x, z] of [[-17, -30], [17, -31], [-15, -48], [15, -49], [-19, -38], [19, -42], [-24, 12], [24, 14]]) oaks.push({ x, y: 0, z, s: 0.9 + r() * 0.3, yaw: r() * 6 }); g.add(grove('deciduousTree', oaks, { seed: 31, detail: 'mid', variants: 3, height: 11 }).group); }
    for (const x of [-7, 7]) for (const z of [-16, -6, 4]) { k.cyl(0.08, 0.1, 4.2, 6, 0x2a2a2a, [x, 2.1, z]); k.ball(0.25, 1, 0xfff0c0, [x, 4.3, z]); }
    g.add(k.mesh(FLAT));
    this.lampGlow = [[-7, -16], [7, -16], [-7, -6], [7, -6], [-7, 4], [7, 4]].map(([x, z]) => { const s = glowSprite(0xffe0a0, 2.2, 0.7); s.position.set(x, 4.3, z); g.add(s); return s; });
    const banner = picture(9, 1.4, (c, w, h) => { c.fillStyle = '#f4f0e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#b22234'; let fs = h * 0.5; c.font = `bold ${fs | 0}px sans-serif`; while (c.measureText('WELCOME HOME APOLLO 11').width > w * 0.9) { fs -= 2; c.font = `bold ${fs | 0}px sans-serif`; } c.textAlign = 'center'; c.fillText('WELCOME HOME APOLLO 11', w / 2, h * 0.5 + fs * 0.36); }, { frame: 0x3c3b6e, px: 1024 });
    banner.position.set(0, 6.2, -14); g.add(banner);
    // the crowd round him, cheering; von Braun up on two men's shoulders
    this.vb = person(g, 'von_braun', V(0, 0.95, -9), 0.15);
    const crowdW = ['man_suit', 'woman_dress', 'man_casual', 'reporter', 'woman_office', 'eng_white_shirt', 'eng_blue_shirt', 'man_suit', 'woman_summer', 'boy', 'man_casual', 'eng_black', 'woman_older', 'girl'];
    this.crowd = crowdW.map((w, i) => { const a = i / crowdW.length * Math.PI * 2 + 0.3, d = i < 2 ? 0.35 : 1.6 + (i % 3) * 0.9; const P = person(g, w, V(Math.cos(a) * d, 0, -9 + Math.sin(a) * d), 0); P.g.lookAt(0, 0, -9); P.look = V(0, 2.6, -9); return P; });
    this.people.push(this.vb, ...this.crowd);
    this.flashes = Array.from({ length: 5 }, () => { const s = glowSprite(0xffffff, 1.2, 0); g.add(s); return s; });
    this.addScene('huntsville', { group: g, bounds: 3, place: { lat: 34.7, year: 1969, sunLon: 121 }, amb: 0.3, fogFar: 600,
      sky: () => { this.G.sky.set(300, -22); this.lamp.position.set(0, 5, -5); this.lamp.intensity = 2.5; this.lamp.distance = 16; this.lamp2.position.set(-7, 4, -6); this.lamp2.intensity = 1.5; this.lamp2.distance = 12; },
      update: (dt, t) => {
        const s = this.s;
        this.vb.g.position.y = 0.95 + (s.lift ? Math.abs(Math.sin(t * 2.2)) * 0.12 : 0); this.vb.pose = s.lift ? 'cheer' : 'wave';
        this.crowd.forEach((P, i) => { P.pose = i < 2 ? 'carry' : (Math.sin(t * 0.7 + i) > -0.3 ? 'cheer' : 'idle'); });
        this.flashes.forEach((f, i) => { const on = Math.sin(t * 3.1 + i * 2.7) > 0.985; if (on) f.position.copy(this.crowd[(i * 3 + 2) % this.crowd.length].g.position).add(V(0, 1.8, 0)); f.material.opacity = on ? 1 : f.material.opacity * 0.8; });
      } });
  }

  beds() { return [
    { kind: 'vent', at: V(0, 1.6, 0), vol: 0.05, ref: 3, on: (ch) => ch.cur === 'reentry' },
    { kind: 'surf', at: V(0, 0, -20), vol: 0.22, ref: 20, wide: true, on: (ch) => ch.cur === 'sea' || ch.cur === 'hornet' },
  ]; }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    Object.assign(s, { tei: 0, heat: 0, chutes: 0, lift: 0, nixon: 0, rec: 0 }); this.teiK = 0; this.hK = 0; this.dK = 0; this.splashed = false; this.spT = null; this.recT = 0;
    // 1. Behind the Moon, the burn for home
    await this.go(D, 'tei', 0, 0.1, { x: 0, z: 0 });
    s.guide = [-3, 2.6, -7];
    s.tei = 1; cabinRumble(G, 6, 0.15);
    await D.say('ch29_01');
    s.tei = 0;
    await D.say('ch29_02');
    await D.say('ch29_03');
    // 2. Reentry: from your couch, the windows on fire...
    await this.go(D, 'reentry', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.3, 2.2, -0.9];
    s.heat = 1; whoosh(G, 10, 0.3);
    await D.say('ch29_04');
    await D.until(() => this.hK >= 0.97 || fast, 6);
    // ...then the same fall from outside: the capsule in its sheath of fire, high over the Pacific
    await this.go(D, 'fireball', 0, 0.6, { x: 0, z: 0 });
    s.heat = 0; s.guide = [-3, 2.2, -3]; whoosh(G, 8, 0.25); rumble(G, 8, 0.25);
    await D.wait(fast ? 0.6 : 7);
    // 3. Parachutes (the music begins here, and plays to the end)
    await this.go(D, 'sea', yawTo(350), 0.8, { x: 0, z: 0 });
    s.guide = [-2, 3, -4];
    s.chutes = 1;
    this.guideTo(V(-3, 30, -16), 2, 5);
    await D.say('ch29_05');
    await D.until(() => this.dK >= 1 || fast, 20);
    s.guide = [2.5, 2.6, -5];
    await D.wait(fast ? 0.5 : 5);
    // the recovery, a little later and nearer: the collar on, the swimmers' rafts, Helicopter 66 lifting the first man out
    await G.ui.fadeOut(0.8); D.check();
    s.rec = 1; this.recT = 0; G.world.center = { x: 1.6, z: -6.4 }; G.events.emit('placePlayers', { x: 1.6, z: -6.4, yaw: yawTo(352) });
    s.guide = [5.2, 2.2, -10.5]; rumble(G, 14, 0.12);
    await G.ui.fadeIn(1.1); D.check();
    this.guideTo(V(this.pick.x, 9, this.pick.z), 4, 8);
    await D.until(() => this.recT > 15 || fast, 18);
    // 4. On Hornet
    await this.go(D, 'hornet', yawTo(232), 0.8, { x: 4.7, z: -9.3 });
    s.guide = [2.0, 3.1, -9.6];
    await D.say('ch29_06');
    s.nixon = 1;
    await D.say('ch29_07');
    s.nixon = 0;
    // 5. Huntsville
    await this.go(D, 'huntsville', 0, 0.8, { x: 0.5, z: -3.0 });
    s.guide = [-1.6, 2.6, -4.6];
    s.lift = 1;
    await D.say('ch29_08');
    await D.wait(fast ? 0.5 : 6);
  }
}
