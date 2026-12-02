// Era 3, Apollo 11 part 7 (n 28): Leaving the Moon. 21 July 1969.
//
// 1. Back inside Eagle: the suits grey with dust ("like spent gunpowder"). A broken-off switch on the
//    floor: the one that arms the engine. Buzz pushes a felt-tip pen into the hole. It works.
// 2. Liftoff from the Moon, seen from out on the ground: the top half rises on its pale flame; the
//    blast blows the flag over.
// 3. Michael Collins, alone in Columbia behind the Moon (the music starts). "Not lonely. Just alone."
//    You ARE Collins here: his couch, his suited body and hands, and nobody in the other two couches.
// 4. Far off, the Soviet robot Luna 15 comes down too fast and hits a mountain: a flash in the dark.
// 5. Eagle's top half (the real ascent stage, craft/lm_ascent) rising to meet Columbia, the Earth just over the Moon's
//    edge behind it: Collins's photograph of everyone alive (the real one, AS11-44-6642, flashes up). Then she turns her
//    roof to Columbia's nose and docks: drogue onto probe, no gap.
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo } from '../era3/base.js';
import { person, sit, wear } from '../era3/folk.js';
import { picture } from '../era3/sets.js';
import { loadAll, copy } from '../era3/craft.js';
import { cabin, dressCabin } from '../era3/cabin.js';
import { envMap, flameMesh, cabinRumble, clank, click, beep, roar } from '../era3/fx.js';
import { earthSpace, moonGround, spaceSun } from '../era3/worlds.js';
import { holdProp } from '../people.js';
import { glowSprite, rumble, skyLevel } from '../wow/fx.js';
import { canvasTex, damp, lerp } from '../util.js';
import { rng } from '../shapes.js';

const M = await loadAll(['craft/apollo_csm', 'craft/lm_ascent', 'craft/lm_descent', 'craft/flag_1969', 'craft/laser_reflector', 'craft/seismometer', 'props/helmet_apollo']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0);
const LM_DECK = 2.62, LM_Y = 0.35;
const LM_PORT = { y: 3.15, z: -0.15, csm: 2.81 };   // the LM's drogue rim (its own frame) and the CSM collar it sits on
const SUN = V(1, 0.3, 0.2).normalize();
const FLAG = V(-3.5, 0, 9.5);

// the Moon seen from orbit: a cratered plain on a small sphere (as in Apollo 11 part 4)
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

export default class A11Leaving extends Chapter3 {
  constructor(G) {
    super(G, 28);
    G.renderer.localClippingEnabled = true;
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { pen: 0, lift: 0, luna: 0, rise: 0, dock: 0 });
    this.buildCabin(); this.buildSite(); this.buildAlone(); this.buildLuna(); this.buildMeet();
  }

  // ---------- 1. Inside Eagle: dust, the broken switch, the pen ----------
  buildCabin() {
    const g = new THREE.Group();
    const C = this.C = cabin('lm'); g.add(C.group);
    dressCabin(C, { stick: 'commander' });
    // the crew, helmets off, suits streaked grey with dust: each at his own station, facing the windows and turned a
    // little toward the other (Neil left, his hand on his armrest; Buzz right)
    this.neil = C.stand(person(C.group, 'armstrong', C.crew[0].pos.clone(), Math.PI), 0, { turn: 0.4 }); this.buzz = C.stand(person(C.group, 'aldrin', C.crew[1].pos.clone(), Math.PI), 1, { turn: 0.15 });
    this.people.push(this.neil, this.buzz);
    const dust = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const r = rng(3); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(90,88,82,${0.15 + r() * 0.35})`; c.fillRect(r() * w, h * 0.45 + r() * h * 0.55, 1 + r() * 4, 1 + r() * 3); } });
    for (const P of [this.neil, this.buzz]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.95, 12, 1, true), new THREE.MeshLambertMaterial({ map: dust, transparent: true, depthWrite: false })); m.position.y = 0.48; P.g.add(m); }
    // the broken switch on the floor (glowing for you to spot), and the circuit breaker's empty hole
    const sk = new Kit(); sk.box(0.02, 0.012, 0.045, 0x1a1a1a, [0, 0.006, 0]); sk.cyl(0.004, 0.004, 0.02, 6, 0xd8d8d0, [0, 0.016, 0.02], [Math.PI / 2, 0, 0]);
    this.switchM = sk.mesh(FLAT); this.switchM.position.set(0.28, 0.01, -0.35); this.switchM.rotation.y = 0.6; C.group.add(this.switchM);
    this.swGlow = glowSprite(0xffe0a0, 0.18, 0); this.swGlow.position.set(0.28, 0.06, -0.35); C.group.add(this.swGlow);
    // (the hole is in the breaker panel on Buzz's side wall, where it really was: one breaker in the top row, well forward so you can see past him to it)
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(0.013, 12), new THREE.MeshBasicMaterial({ color: 0x000000 })); this.hole.position.set(1.07, 1.485, -0.619); this.hole.rotation.set(0, -Math.PI / 2, 0); C.group.add(this.hole);
    // the felt-tip pen in Buzz's hand
    const pk = new Kit(); pk.cyl(0.006, 0.006, 0.13, 8, 0x1a1a1a, [0, 0.065, 0]); pk.cyl(0.0065, 0.0065, 0.035, 8, 0xe8e8e0, [0, 0.11, 0]); this.pen = pk.mesh(FLAT);
    holdProp(this.buzz, this.pen, 'Right', [0, 0.06, 0.03]);
    // ... and where that hand goes to push it in (his arm reaches for the breaker: IK, eased on when he does it)
    this.penAt = new THREE.Object3D(); this.penAt.position.set(0.975, 1.47, -0.6); C.group.add(this.penAt);
    this.buzz.ik.RightHand = { to: this.penAt, k: 0, ease: 3 };
    // outside the windows: the grey ground, still
    const MG = this.MGc = moonGround({ size: 500, seed: 19, flatten: [[0, 0, 8]], rocks: 600 }); MG.group.position.y = 1.6 - 3.6 - MG.height(0, 0); g.add(MG.group);
    this.addScene('cabin', { group: g, bounds: 0.15, amb: 0, fogFar: 9000, airless: true,
      enter: () => { C.lights(true, 0.8); this.G.sky.set(90, -60); },
      update: (dt, t) => {
        const s = this.s;
        this.key.position.copy(SUN).multiplyScalar(80); this.key.target.position.set(0, -2, -20); this.key.intensity = 2.4;
        this.swGlow.material.opacity = s.pen === 1 ? 0.5 + 0.3 * Math.sin(t * 5) : 0;
        this.buzz.look = s.pen ? C.group.localToWorld(this.hole.position.clone()) : C.group.localToWorld(V(0.3, 0.05, -0.35));
        this.buzz.pose = 'idle'; this.buzz.ik.RightHand.k = s.pen === 2 ? 1 : 0;
        this.neil.look = s.pen ? C.group.localToWorld(s.pen === 2 ? this.hole.position.clone() : V(0.3, 0.05, -0.35)) : null;
      } });
  }

  // ---------- 2. Liftoff from the Moon ----------
  buildSite() {
    const g = new THREE.Group();
    const MG = this.MG = moonGround({ size: 700, seed: 19, craters: [[60, -4, 12, 3.5], [-28, 30, 6, 1.2]], flatten: [[0, 0, 8], [2, 10, 7]], rocks: 1100, clear: [[0, 8, 16, 0.12]] });
    g.add(MG.group); const H = this.H = MG.height;
    const env = envMap('moon');
    const desc = copy(M.lm_descent, env, 1.0); desc.position.set(0, H(0, 0) + LM_Y, 0); g.add(desc);
    const asc = this.asc = new THREE.Group(); asc.add(copy(M.lm_ascent, env, 1.0)); asc.position.set(0, H(0, 0) + LM_Y + LM_DECK, 0); g.add(asc);
    this.ascY0 = asc.position.y;
    this.aps = flameMesh(6, 1.2, 'hyper'); this.aps.position.y = -0.2; this.aps.rotation.x = Math.PI; asc.add(this.aps); this.aps.userData.set(0, 0);
    // the flag (it blows over), the experiments left behind, footprints everywhere
    this.flag = new THREE.Group(); const f = copy(M.flag_1969, env, 1.0); this.flag.add(f); this.flag.position.copy(FLAG).setY(H(FLAG.x, FLAG.z)); this.flag.rotation.y = 0.6; g.add(this.flag);
    const seis = copy(M.seismometer, env, 1.0); seis.position.set(5.5, H(5.5, 12.5), 12.5); seis.rotation.y = 0.3; g.add(seis);
    const lr = copy(M.laser_reflector, env, 1.0); lr.position.set(3.0, H(3, 13), 13); g.add(lr);
    // sparks of foil and dust thrown out by the blast
    this.debris = Array.from({ length: 40 }, () => { const s = glowSprite(0xffe8b0, 0.25, 0); g.add(s); return { s, v: V(), life: 0 }; });
    const SP = this.SPs = earthSpace(this.G, { earthR: 36, cities: false }); SP.earth.position.copy(V(-0.41, 0.57, -0.71).normalize().multiplyScalar(1300)); SP.sunDir.copy(SUN);
    this.addScene('site', { group: g, bounds: 4, height: (x, z) => H(x, z), space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        const s = this.s; this.G.sky.set(90, -60); skyLevel(this.G, 0.35, 0.3);
        SP.atmoU.sun.value.copy(SUN); SP.earth.rotation.y += dt * 0.01;
        this.key.position.copy(SUN).multiplyScalar(80); this.key.target.position.set(0, 2, 4); this.key.intensity = 3.0; this.bounce.position.set(-60, -45, -10); this.bounce.target.position.set(0, 2, 4); this.bounce.intensity = 0.9;
        this.liftT = s.lift ? (this.liftT || 0) + dt * this.F : 0;
        const k = this.liftT;
        // straight up off the descent stage (which stays behind, gold and silver, on its legs), then she pitches over
        // face down, windows leading, and heads off for orbit as the real one did
        const po = ease((k - 5) / 5), pt = Math.max(0, k - 5);
        asc.position.set(0, this.ascY0 + (k > 0.3 ? 0.5 * 1.6 * (k - 0.3) ** 2 : 0), 0.5 * 1.1 * pt * pt * po); asc.rotation.set(0.85 * po, 0, 0);
        this.aps.userData.set(s.lift ? 0.9 + 0.1 * Math.sin(t * 30) : 0, t);
        this.flameLight.position.copy(asc.position).add(V(0, -1, 0)); this.flameLight.intensity = s.lift ? 14 : 0; this.flameLight.distance = 25; this.flameLight.color.setHex(0xffd8a0);
        // the flag goes over a moment after the blast reaches it
        if (k > 0.6) { this.flag.rotation.x = damp(this.flag.rotation.x, -1.45, 2.5, dt); }
        for (const d of this.debris) {
          d.life -= dt; if (d.life <= 0 && s.lift && k < 4) { d.life = 0.6 + Math.random() * 0.8; const a = Math.random() * 6.28; d.s.position.set(0, H(0, 0) + LM_DECK, 0); d.v.set(Math.cos(a) * (6 + Math.random() * 10), Math.random() * 3, Math.sin(a) * (6 + Math.random() * 10)); }
          d.s.position.addScaledVector(d.v, dt); d.s.material.opacity = d.life > 0 ? 0.9 * clamp01(d.life) : 0;
        }
      } });
  }

  // ---------- 3. Collins, alone ----------
  buildAlone() {
    const g = new THREE.Group();
    // You are Collins, in his own couch on the left (where he flew her from), in his suit, his hands your hands (see
    // ownHands in js/era3/cabin.js). The other two couches are empty: nobody else is aboard, wherever you look.
    const C = this.Ca = cabin('apollo', { seat: 'left', body: 'collins' }); g.add(C.group);
    dressCabin(C);
    this.winA = C.dirOf('rdvL');
    this.addScene('alone', { group: g, bounds: 0.2, indoors: true, airless: true, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true, 0.5); this.G.sky.set(200, -70); },
      update: (dt, t) => {
        this.key.position.set(-4, 3, 2); this.key.target.position.set(0, 1.4, 0); this.key.intensity = 0.25;
      } });
  }

  // ---------- 4. Luna 15 ----------
  buildLuna() {
    const g = new THREE.Group();
    const moon = this.moonL = orbitGround(83, 3000, 260); g.add(moon);
    // the probe: a ball of tanks on four legs with a long antenna, falling at a slant
    const k = new Kit();
    for (const [x, z] of [[-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) k.ball(0.38, 1, 0xb8b8b0, [x, 0.6, z]);
    k.cyl(0.45, 0.55, 0.5, 12, 0x6a6a64, [0, 1.2, 0]); k.ball(0.32, 1, 0x9aa098, [0, 1.65, 0]); k.cyl(0.02, 0.02, 1.8, 4, 0xd8d8d0, [0.3, 2.3, 0], [0, 0, -0.3]);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(0.03, 0.03, 1.1, 4, 0x5a5a54, [x * 0.55, 0.25, z * 0.55], [z * 0.5, 0, -x * 0.5]);
    this.luna = new THREE.Group(); this.luna.add(k.mesh(FLAT)); g.add(this.luna);
    this.lunaJet = glowSprite(0xffd090, 3, 0.9); this.lunaJet.position.set(0, -0.2, 0); this.luna.add(this.lunaJet);
    this.lunaFlash = glowSprite(0xfff0d0, 60, 0); g.add(this.lunaFlash);
    this.lunaLabel = null;
    this.sunL = spaceSun(60); g.add(this.sunL);
    this.addScene('luna', { group: g, bounds: 0.4, amb: 0, fogFar: 9000, airless: true,
      enter: () => { this.G.sky.set(200, -60); },
      update: (dt, t) => {
        const s = this.s, sd = V(-0.9, 0.2, 0.4).normalize();
        this.sunL.position.copy(sd).multiplyScalar(1400); this.key.position.copy(sd).multiplyScalar(60); this.key.target.position.set(0, -200, -400); this.key.intensity = 2.2;
        moon.userData.slide(dt * this.F, 6);
        // falling from up and to the right toward a mountain 600 m ahead
        this.lT = s.luna ? (this.lT || 0) + dt * this.F : 0;
        const k = clamp01(this.lT / 6), hit = V(-60, -255, -620);
        this.luna.position.copy(V(120, -40, -500)).lerp(hit, k); this.luna.rotation.set(0.4 + k, 0.3, 0.6); this.luna.scale.setScalar(10); this.lunaJet.material.opacity = 0.6 + 0.4 * Math.sin(t * 20);
        this.luna.visible = s.luna && k < 1;
        this.lunaFlash.position.copy(hit).add(V(0, 8, 0)); this.lunaFlash.material.opacity = k >= 1 ? Math.max(0, 1 - (this.lT - 6) * 0.4) : 0;
        if (k >= 1 && !this.boomed) { this.boomed = true; rumble(this.G, 2, 0.25); }
      } });
  }

  // ---------- 5. Eagle comes up to meet Columbia ----------
  buildMeet() {
    const g = new THREE.Group();
    const moon = this.moonM = orbitGround(91); g.add(moon);
    const csm = this.csmM = copy(M.apollo_csm, envMap('moon'), 1.1); csm.rotation.set(0, 0.4, -Math.PI / 2 - 0.15); csm.position.set(-4.5, 0.6, -5); g.add(csm);
    // Eagle's ascent stage: the real model (origin its underside, +y its roof and docking tunnel, +z its face and windows)
    const asc = this.ascM = new THREE.Group(); asc.add(copy(M.lm_ascent, envMap('moon'), 1.0)); g.add(asc);
    // Docked: the rim of her drogue (the model's y = 3.15, on the tunnel's axis at z = -0.15: tools/blender/lm.py) sits on
    // the shoulder of Columbia's docking collar (y = 2.81 up the CSM's own axis: tools/blender/apollo_csm.py), roof to nose
    // and the probe inside the tunnel, so there is no gap. Worked out from the two models' own frames.
    csm.updateMatrix();
    // (rolled about that axis so that her face, the windows and hatch, is turned as nearly toward you as it can be)
    this.dockP = V(0, 0, 0); this.dockQ = new THREE.Quaternion();
    { const M4 = (f, ...a) => new THREE.Matrix4()[f](...a), q = new THREE.Quaternion(), p = V(0, 0, 0), sc = V(1, 1, 1), f = V(0, 0, 0); let best = -9;
      for (let i = 0; i < 72; i++) { M4('copy', csm.matrix).multiply(M4('makeTranslation', 0, LM_PORT.csm, 0)).multiply(M4('makeRotationX', Math.PI)).multiply(M4('makeRotationY', i * Math.PI / 36)).multiply(M4('makeTranslation', 0, -LM_PORT.y, -LM_PORT.z)).decompose(p, q, sc);
        const d = f.set(0, 0, 1).applyQuaternion(q).dot(V(0, 1.6, 0).sub(p).normalize()); if (d > best) { best = d; this.dockP.copy(p); this.dockQ.copy(q); } } }
    this.noseDir = V(0, 1, 0).applyQuaternion(csm.quaternion);
    // where she is for the photograph: 15 m off, below you against the grey Moon, face and roof toward you, the Earth
    // just over the horizon above her (as in the real picture)
    this.photoP = V(0.06, -0.66, -1).normalize().multiplyScalar(15).add(EYE); this.photoQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, -0.2, 0.06));
    this.riseP = V(16, -52, -85); this.riseQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, -0.9, 0.0));
    const SP = this.SPm = earthSpace(this.G, { earthR: 42, cities: false });
    this.sunM = spaceSun(60); g.add(this.sunM);
    this.camFlash = glowSprite(0xffffff, 8, 0); g.add(this.camFlash);
    // The photograph itself, flashed up for a few seconds when Collins takes it (as the Earthrise print is in Apollo 8):
    // NASA photograph AS11-44-6642, Michael Collins, 21 July 1969, public domain: textures/photos/as11_44_6642.jpg.
    // If that file is not there, no card is shown at all.
    this.card = picture(1.5, 1.5, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); }, { frame: 0xf0ece4, basic: true, px: 64 }); this.card.visible = false; this.root.add(this.card);
    new THREE.TextureLoader().load('textures/photos/as11_44_6642.jpg', (tx) => { tx.colorSpace = THREE.SRGBColorSpace; const pic = this.card.children[1]; pic.material.map = tx; pic.material.needsUpdate = true; this.realPhoto = true;
      const a = tx.image.width / tx.image.height; this.card.children[0].scale.x = pic.scale.x = Math.min(1.3, Math.max(0.7, a)); }, undefined, () => {});
    const _p = V(0, 0, 0);
    this.addScene('meet', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      exit: () => this.showCard(false),
      update: (dt, t) => {
        const s = this.s, sd = V(0.7, 0.35, 0.6).normalize();
        SP.sunDir.copy(sd); SP.atmoU.sun.value.copy(sd); SP.earth.rotation.y += dt * 0.01;
        // the Earth just over the Moon's edge ahead (the edge lies 20 degrees below level from this high), Eagle rising in front of it
        SP.earth.position.copy(V(0.12, -0.2, -1).normalize().multiplyScalar(1300));
        this.sunM.position.copy(sd).multiplyScalar(1400); this.key.position.copy(sd).multiplyScalar(60); this.key.target.position.set(0, -2, -12); this.key.intensity = 2.4;
        moon.userData.slide(dt * this.F, 5);
        // 1. up from the Moon to where the picture is taken;  2. round, roof toward Columbia's nose, and in along her axis
        this.mK = clamp01((this.mK || 0) + (s.rise ? dt * this.F / 6.5 : 0));
        this.dK = clamp01((this.dK || 0) + (s.dock ? dt * this.F / 14 : 0));
        const a = 1 - (1 - this.mK) ** 2.4;   // (fast from far below, slowing as she arrives)
        asc.position.lerpVectors(this.riseP, this.photoP, a); asc.quaternion.slerpQuaternions(this.riseQ, this.photoQ, ease(this.mK));
        if (this.dK > 0) {
          const turn = ease(this.dK / 0.62), slide = ease((this.dK - 0.55) / 0.45);
          _p.copy(this.dockP).addScaledVector(this.noseDir, 3.2 * (1 - slide));   // (waiting 3.2 m off the probe, then in)
          asc.position.lerp(_p, turn); asc.quaternion.slerp(this.dockQ, turn);
          if (this.dK >= 1 && !this.docked) { this.docked = true; clank(this.G, null, 0.3); this.shake(0.004, 0.5); }
        }
        this.camFlash.position.copy(csm.position).add(V(1.5, 0.6, 0)); this.camFlash.material.opacity = this.snapT != null && (this.snapT += dt) < 0.25 ? 1 - this.snapT * 4 : 0;
        if (this.card.visible) { this.cardK = Math.min(1, (this.cardK || 0) + dt * 1.6); this.card.scale.setScalar(0.2 + 0.8 * ease(this.cardK)); }
      } });
  }
  // the real photograph, in front of you (only if its file is there)
  showCard(on) {
    const c = this.card; if (!c) return; c.visible = !!on && !!this.realPhoto; if (!c.visible) return;
    const cam = this.G.camera.getWorldPosition(new THREE.Vector3()), d = this.G.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    c.position.copy(cam).addScaledVector(d, 1.6).add(V(0, -0.1, 0)); c.lookAt(cam.x, c.position.y, cam.z); c.scale.setScalar(0.2); this.cardK = 0;
  }
  dispose() { this.card?.parent?.remove(this.card); super.dispose(); }

  beds() { return [
    { kind: 'vent', at: V(0, 1.6, 0), vol: 0.05, ref: 3, on: (ch) => ch.cur === 'cabin' || ch.cur === 'alone' },
  ]; }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    Object.assign(s, { pen: 0, lift: 0, luna: 0, rise: 0, dock: 0 }); this.mK = 0; this.dK = 0; this.docked = false; this.lT = 0; this.boomed = false; this.snapT = null; this.showCard(false);
    // 1. Inside Eagle
    await this.go(D, 'cabin', 0, 0.1, { x: 0, z: 0 });
    s.guide = [0, 2.2, -0.45];
    await D.say('ch28_01');
    s.pen = 1;
    this.guideTo(this.C.group.localToWorld(this.switchM.position.clone()), 0.4, 0.3);
    await D.say('ch28_02');
    s.pen = 2; this.guideTo(this.C.group.localToWorld(this.hole.position.clone()), 0.2, -0.4);
    await D.say('ch28_03');
    click(G, null, 0.3); beep(G, null, 0.08, 1100, 0.2);
    // 2. Liftoff, from out on the ground
    s.lift = 0; this.liftT = 0; this.flag.rotation.x = 0;
    await this.go(D, 'site', yawTo(330), 0.8, { x: 9, z: 18 });
    s.guide = [10.5, 2.4, 16.8];
    const l4 = D.sayAsync('ch28_04');
    await D.cue('Liftoff'); s.lift = 1; roar(G, null, 5, 0.3, 0.4); this.shake(0.006, 1.2);
    await l4;
    await D.wait(fast ? 0.5 : 4);
    // 3. Collins, alone (the music begins here)
    await this.go(D, 'alone', 0, 1.2, { x: 0, z: 0 });
    s.guide = [0.2, 2.2, -0.9];
    await D.say('ch28_05');
    await D.say('ch28_06');
    // 4. Luna 15
    await this.go(D, 'luna', 0, 0.8, { x: 0, z: 0 });
    s.guide = [-2.5, 2.6, -6]; s.luna = 1; this.lT = 0;
    await D.say('ch28_07');
    await D.until(() => this.lT > 7 || fast, 6);
    // 5. Eagle rises to meet Columbia, the Earth behind
    await this.go(D, 'meet', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.5, -1.8, -6]; s.rise = 1;
    const l8 = D.sayAsync('ch28_08');
    await D.cue('photograph'); await D.until(() => this.mK > 0.9 || fast, 6);
    this.snapT = 0; click(G, null, 0.25);
    // the real photograph, for a few seconds (nothing at all if the file is not there)
    await D.wait(fast ? 0.1 : 0.35); this.showCard(true);
    await l8;
    if (this.card.visible) await D.wait(fast ? 0.5 : 2.5);
    this.showCard(false);
    // she comes round and docks: roof to nose
    s.guide = [-0.5, 1.4, -6.5]; s.dock = 1;
    await D.until(() => this.docked || fast, 16);
    await D.wait(fast ? 0.5 : 3.5);
  }
}
