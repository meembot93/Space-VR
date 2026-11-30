// Era 3, Chapter 4 (n 18): Seagull and the first spacewalk. Valentina Tereshkova (1963) and
// Alexei Leonov (1965).
//
// 1. The textile mill in Yaroslavl: rows of looms clattering, Valentina at hers. 2. A summer
//    afternoon, high over the fields: her parachute opens, the club's biplane droning away.
// 3. Inside Vostok 6: "Ya Chaika!", the blue band of the horizon through the porthole.
// 4. Korolev's office: the pressure, his health; "Next, a man will step outside."
// 5. Outside Voskhod 2 (the wow, music from "pushes off"): Leonov comes out of the airlock tube
//    and floats on his tether over the turning Earth; his suit balloons; Adults turn the valve
//    to let air out; he squeezes back in head first.
// 6. The snowy forest in the Urals: the capsule in the snow, the fire, two cold nights, wolves'
//    eyes and howls in the trees, stars through the pines. 7. Leonov's own drawing of the sunrise.
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo, bearing } from '../era3/base.js';
import { sovietTower, DECK } from '../era3/sovtower.js';
import { person, makeFolk, animal, sit, wear } from '../era3/folk.js';
import { loadAll, copy } from '../era3/craft.js';
import { cabin, panelLamp, panelMesh } from '../era3/cabin.js';
import { envMap, hiss, staticBurst, breath, heartbeat, howl, clank, bang, Puffs } from '../era3/fx.js';
import { earthSpace, groundPlane, spaceSun } from '../era3/worlds.js';
import { room, surfMat, quad, desk, chair, table, shelf, rug, picture } from '../era3/sets.js';
import { glowSprite, glowPoints, whoosh, rumble } from '../wow/fx.js';
import { canvasTex, lerp, damp } from '../util.js';
import { campfire } from '../era3/campfire.js';
import { walkToward } from '../people.js';
import { rng, noise2 } from '../shapes.js';
import { grove } from '../trees.js';
import { outlook } from '../era3/outlook.js';
import { wallArt, hang, coatRack, filingCabinets, extinguisher } from '../era3/dressing.js';

const M = await loadAll(['craft/voskhod2', 'craft/vostok', 'props/helmet_berkut', 'craft/r7_vostok', 'craft/an2', 'craft/an2_prop', 'craft/parachute', 'props/helmet_sk1']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Euler(), _q = new THREE.Quaternion();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const SKY_Y = 650;                  // how high you float over the fields while she jumps
const SHIP = V(1.2, 0.2, -6.5);     // Voskhod 2, out in space in front of you
const HATCH = V(0, 4.15, 3.5);      // the end of the airlock tube (in the ship's own space)
const FIRE = V(0, 0, -3.2);         // the campfire in the forest

export default class Voskhod extends Chapter3 {
  constructor(G) {
    super(G, 18);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { chute: 0, space: 0, korolev: 0, out: 0, puff: 0, valve: 0, back: 0, hatch: 0, turn: 0, wolves: 0, rescue: 0, drawing: 0 });
    this.buildMill(); this.buildJump();
    this.T = sovietTower(this, M.r7_vostok, { name: 'tower', place: { lat: 45.9, year: 1963, sunLon: 85 }, sun: [120, 30], sets: { vostok6: { crew: ['tereshkova'], label: 'ВОСТОК', helmet: M.helmet_sk1 }, voskhod2: { crew: ['belyayev', 'leonov'], label: 'ВОСХОД', helmet: M.helmet_berkut } } }); this.buildCabin(); this.buildOffice(); this.buildWalk(); this.buildForest(); this.buildLanding(); this.buildEasel();
    Object.assign(G.narration.radio, { ch18_04: 'ussr', ch18_06: 'ussr', ch18_12: 'ussr', ch18_15: 'ussr' });
  }
  dim(sun, hemi) { this.G.sky.sunLight.intensity *= sun; this.G.sky.hemi.intensity *= hemi; }

  // ---------- 1. The mill ----------
  buildMill() {
    const R = room(18, 12, 5.2, { floor: surfMat('concrete', '#8a847a'), wall: surfMat('brick', '#9a6a52'), ceil: surfMat('plaster', '#d8d4cc'), windows: [-6, -2, 2, 6].flatMap((at) => [{ side: 'e', at: at * 0.7, y: 1.4, w: 1.8, h: 2.8 }, { side: 'w', at: at * 0.7, y: 1.4, w: 1.8, h: 2.8 }]), skirt: 0x4a3a2a, frame: 0x6a7a6a });
    const g = R.group, k = new Kit();
    // rows of looms: an iron frame, the warp threads (a pale sheet), the cloth roll, the beam
    this.shuttles = [];
    const shK = new Kit(); shK.box(0.26, 0.05, 0.06, 0xc8a050, [0, 0, 0]);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) {
      const x = -6.4 + i * 3.2, z = -3.6 + r * 2.4;
      if (r === 3 && i === 2) continue;                 // the aisle where you stand
      for (const sx of [-1, 1]) { k.box(0.1, 1.2, 1.3, 0x3a4a44, [x + sx * 1.05, 0.6, z]); k.box(0.1, 0.3, 0.3, 0x3a4a44, [x + sx * 1.05, 1.3, z - 0.4]); }
      k.box(2.2, 0.1, 0.1, 0x3a4a44, [x, 1.15, z - 0.5]); k.box(2.2, 0.1, 0.1, 0x3a4a44, [x, 0.35, z + 0.5]);
      k.cyl(0.14, 0.14, 2.0, 10, 0x6a5a44, [x, 0.95, z + 0.55], [0, 0, Math.PI / 2]);      // the cloth roll
      k.cyl(0.16, 0.16, 2.0, 10, 0xd8d0c0, [x, 0.75, z - 0.6], [0, 0, Math.PI / 2]);      // the warp beam
      k.box(2.0, 0.02, 1.0, 0xe8e0d0, [x, 0.92, z], [0.12, 0, 0]);                         // the warp
      k.box(2.0, 0.24, 0.06, 0x2a3430, [x, 1.05, z - 0.1]);                                // the reed and its frame
      const sh = new THREE.Group(); sh.position.set(x, 0.98, z - 0.02); g.add(sh); this.shuttles.push({ g: sh, x, ph: (r * 5 + i) * 0.7 });
    }
    // drive shafts along the ceiling, with belts down to each row
    for (let r = 0; r < 4; r++) { k.cyl(0.05, 0.05, 17, 6, 0x4a4a48, [0, 4.4, -3.6 + r * 2.4], [0, 0, Math.PI / 2]); for (let i = 0; i < 5; i++) k.box(0.06, 3.2, 0.02, 0x2a2420, [-6.4 + i * 3.2 + 1.2, 2.75, -3.6 + r * 2.4 - 0.1]); }
    for (let i = 0; i < 4; i++) k.box(1.2, 0.08, 0.08, 0xe8d8a0, [-6 + i * 4, 4.9, 0]);
    g.add(k.mesh(FLAT));
    this.shMesh = new THREE.InstancedMesh(shK.geometry(), FLAT, this.shuttles.length); g.add(this.shMesh);
    outlook(g, { w: 18, d: 12 }, 'e', 'mill', { seed: 2 }); outlook(g, { w: 18, d: 12 }, 'w', 'mill', { seed: 5 });
    { const RM = { w: 18, d: 12 }, dk = new Kit();
      hang(g, wallArt('notice', { w: 2.2, h: 1.3, seed: 5 }), RM, 's', 3.4, 1.8);
      hang(g, wallArt('clock', { w: 0.7 }), RM, 's', 0, 3.6);
      hang(g, wallArt('graph', { w: 1.8, h: 1.2, seed: 9 }), RM, 's', -3.6, 1.9);
      hang(g, wallArt('sign', { w: 1.6, h: 1.0, seed: 12, text: 'СЛАВА ТРУДУ!', bg: '#a02020', fg: '#f0e0a0' }), RM, 's', -6.6, 2.1);
      hang(g, wallArt('notice', { w: 1.6, h: 1.1, seed: 15 }), RM, 'n', -6.8, 1.8); hang(g, wallArt('sign', { w: 1.5, h: 0.9, seed: 3, text: 'НЕ КУРИТЬ', bg: '#e8e4d8', fg: '#a02020' }), RM, 'n', 6.9, 2.0);
      extinguisher(dk, 6.2, 1.2, 5.86); extinguisher(dk, -8.86, 1.2, 0);
      // crates of bobbins and bolts of finished cloth along the back wall
      for (let i = 0; i < 5; i++) { const x = -7.6 + i * 1.3; dk.box(1.1, 0.7, 0.8, 0x7a5a3a, [x, 0.35, 5.3]); for (let b = 0; b < 8; b++) dk.cyl(0.07, 0.07, 0.22, 6, [0xe8e0d0, 0xc84a3a, 0x5a7aa0, 0xe8c050][(b + i) % 4], [x - 0.36 + (b % 4) * 0.24, 0.8, 5.12 + Math.floor(b / 4) * 0.34]); }
      for (let i = 0; i < 7; i++) dk.cyl(0.16, 0.16, 1.3, 10, [0x8a9ab0, 0xd8d0c0, 0xb86a5a, 0x6a8a6a][i % 4], [3.2 + (i % 4) * 0.36 + (i > 3 ? 0.18 : 0), 0.17 + (i > 3 ? 0.3 : 0), 5.2], [Math.PI / 2, 0, 0]);
      g.add(dk.mesh(FLAT)); }
    // the banner over the far wall
    const banner = quad(7, 0.7, new THREE.MeshLambertMaterial({ map: canvasTex(700, 70, (c, w, h) => { c.fillStyle = '#a02020'; c.fillRect(0, 0, w, h); c.fillStyle = '#f0e0a0'; c.font = 'bold 36px sans-serif'; c.textAlign = 'center'; c.fillText('КРАСНЫЙ ПЕРЕКОП — ЯРОСЛАВЛЬ', w / 2, 48); }) }));
    banner.position.set(0, 4.0, -5.97); g.add(banner);
    // the weavers, and Valentina at the loom nearest you
    this.weavers = [];
    const spots = [[-6.4, -3.6], [0, -3.6], [6.4, -3.6], [-3.2, -1.2], [3.2, -1.2], [-6.4, 1.2], [6.4, 1.2], [-3.2, 3.6]];
    spots.forEach(([x, z], i) => { const P = makeFolk({ kind: 'dress', hat: 'kerchief', hatCol: [0xe8e0d0, 0xc84a3a, 0x5a7aa0, 0xe8c050][i % 4], coat: [0x5a6a7a, 0x7a5a4a, 0x6a7a5a, 0x8a7a6a][i % 4], seed: 500 + i }); P.g.position.set(x + 0.4, 0, z + 1.05); P.g.rotation.y = Math.PI; P.pose = 'work'; g.add(P.g); this.weavers.push(P); });
    this.val = person(g, 'tereshkova', V(0.0 - 0.4, 0, 1.2 + 1.05), Math.PI); this.val.pose = 'work'; this.val.look = V(0, 0.95, 1.2);
    this.people.push(...this.weavers, this.val);
    this.addScene('mill', { group: g, bounds: 1.0, indoors: true, place: { lat: 57.6, year: 1960, sunLon: 60 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(150, 35); this.dim(0.8, 0.9); this.lamp.position.set(0, 4.6, 0); this.lamp.intensity = 2.0; this.lamp.distance = 16; },
      update: (dt, t) => {
        const m = new THREE.Matrix4(), q = new THREE.Quaternion();
        this.shuttles.forEach((S, i) => { const u = Math.sin(t * 3.2 + S.ph); this.shMesh.setMatrixAt(i, m.compose(_a.set(S.x + Math.sign(u) * Math.pow(Math.abs(u), 0.3) * 0.9, 0.98, S.g.position.z), q, V(1, 1, 1))); });
        this.shMesh.instanceMatrix.needsUpdate = true;
        if (Math.random() < dt * 9) clank(this.G, this.root.localToWorld(V((Math.random() - 0.5) * 14, 1, (Math.random() - 0.5) * 8)), 0.05);
      } });
  }

  // ---------- 2. The parachute jump ----------
  buildJump() {
    const g = new THREE.Group(), N = noise2(91), N2 = noise2(92);
    // the fields far below (and, once she is down, the meadow you stand in): patchwork strips, a river, birch woods
    g.add(groundPlane({ size: 9000, seg: 200, h: () => 0, dense: 2.2, color: (x, z, c) => { const strip = Math.floor((x * 0.7 + z * 0.3) / 140 + N(x / 900, z / 900) * 3); const m = N2(x / 60, z / 60); const river = Math.abs(z + 400 + Math.sin(x / 300) * 160) < 18; const near = Math.hypot(x, z) < 90; if (river) c.setRGB(0.25, 0.4, 0.5); else if (near) c.setRGB(0.36 + m * 0.08, 0.5 + m * 0.1, 0.22); else if (N(x / 260, z / 260) > 0.62) c.setRGB(0.2 + m * 0.05, 0.36 + m * 0.06, 0.16); else { const k = ((strip % 4) + 4) % 4; c.setRGB([0.5, 0.62, 0.42, 0.7][k] + m * 0.05, [0.62, 0.6, 0.55, 0.66][k] + m * 0.05, [0.26, 0.3, 0.22, 0.34][k]); } } }));
    // birches round the meadow where the club lands
    { const r = rng(77), spots = []; for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 26 + r() * 70; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(Math.atan2(x + 2, -(z + 9))) < 0.5 && d < 60) continue; spots.push({ x, z, s: 0.8 + r() * 0.5, yaw: r() * 6 }); }
      g.add(grove('birch', spots, { detail: 'low', variants: 4, height: 12 }).group); }
    // wisps of cloud that rush up past you while you fall
    this.wisps = []; { const r = rng(5); for (let i = 0; i < 16; i++) { const c = glowSprite(0xffffff, 14 + r() * 22, 0.22); c.material.blending = THREE.NormalBlending; c.userData.at = V((r() - 0.5) * 140, r() * 160 - 80, (r() - 0.5) * 140 - 20); if (Math.hypot(c.userData.at.x, c.userData.at.z) < 22) c.userData.at.x += 40; g.add(c); this.wisps.push(c); } }
    for (let i = 0; i < 8; i++) { const c = glowSprite(0xffffff, 120 + i * 20, 0.35); c.position.set(-500 + i * 160, 320 + (i % 3) * 40, -300 - (i % 4) * 200); c.material.blending = THREE.NormalBlending; g.add(c); }
    // the club's An-2 biplane, its jump door open on your side
    this.plane = new THREE.Group(); this.plane.add(copy(M.an2)); this.prop = copy(M.an2_prop); this.prop.position.set(0, 0.75, 3.0); this.plane.add(this.prop); this.plane.rotation.y = -Math.PI / 3; g.add(this.plane);
    this.planeAt = V(-6.92, 0.25, -6.18); this.doorAt = this.planeAt.clone().add(V(2.92, 0, -0.75));
    // Valentina, and her canopy (it stays packed until she pulls)
    this.val2 = person(g, 'tereshkova', V(0, 0, 0), 0.3); this.val2.g.rotation.order = 'YXZ';
    { const pk = new Kit(); pk.box(0.34, 0.44, 0.16, 0x5a6248, [0, 1.22, -0.17]); pk.box(0.3, 0.2, 0.12, 0x6a7254, [0, 1.0, 0.16]); for (const sx of [-1, 1]) pk.box(0.05, 0.5, 0.03, 0x3a3e30, [sx * 0.13, 1.25, 0.1], [0.1, 0, 0]); this.val2.g.add(pk.mesh(FLAT)); }
    this.valCan = copy(M.parachute); this.valCan.visible = false; g.add(this.valCan);
    // (two more of the club used to hang under canopies lower down; Meem took one for von Braun: she jumps alone now)
    this.others = [].map((p, i) => { const c = new THREE.Group(), can = copy(M.parachute); can.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.setHex(i ? 0xffd8c8 : 0xd8e4ff); } }); c.add(can); const P = makeFolk({ kind: 'coverall', coat: i ? 0x5a6a4a : 0x4a5a6a, seed: 520 + i }); P.pose = 'risers'; P.g.position.y = -1.4; c.add(P.g); this.people.push(P); c.userData.at = p; g.add(c); return c; });
    this.people.push(this.val2);
    this.addScene('jump', { group: g, bounds: 0.6, height: () => (this.jumpPh === 2 ? 0 : SKY_Y), place: { lat: 57.6, year: 1961, sunLon: 100 }, amb: 0.7, fogFar: 2300, mist: 0,   // haze closes the view before the camera's 2500 m limit: past that the fields were cut off and the sky showed through, shifting as you moved your head
     
      sky: () => { this.G.sky.set(210, 48); },
      update: (dt, t) => this.jumpUpdate(dt, t) });
  }
  // Her whole jump. In the sky (jumpPh 1) you fall beside her: out of the door at 1.6 s, falling flat until she
  // pulls at 7 s, the canopy open by 9. On the ground (jumpPh 2) she comes down in front of you and rolls.
  jumpUpdate(dt, t) {
    this.jumpT = (this.jumpT || 0) + dt * this.F;
    const T = this.jumpT, P = this.val2, can = this.valCan, G = this.G, sky = this.jumpPh !== 2;
    const yaw0 = Math.atan2(0.5, 0.87);      // out of the door, toward you
    const place = (sh, yaw, tip, roll = 0) => { P.g.rotation.set(tip, yaw, roll); _c.set(0, 1, 0).applyEuler(P.g.rotation); P.g.position.copy(sh).addScaledVector(_c, -1.4); };
    this.prop.rotation.z += dt * 38;
    if (sky) {
      const tau = Math.max(0, T - 1.6), open = clamp01((T - 7) / 2), fall = Math.min(48, tau * 12) * (1 - 0.9 * ease(open));
      // the plane holds beside you until she goes, then climbs away overhead as you both drop
      this.plane.position.copy(this.planeAt).add(_a.set(-0.87 * 5 * tau * tau, SKY_Y + 4.9 * Math.min(tau, 4) ** 2 + Math.max(0, tau - 4) * 39, 0.5 * 5 * tau * tau)); this.plane.rotation.z = Math.sin(T * 1.3) * 0.02;
      for (const c of this.wisps) { const a = c.userData.at; a.y += fall * dt * this.F; if (a.y > 90) a.y -= 170; c.position.set(a.x, SKY_Y + a.y, a.z); c.material.opacity = 0.22 * clamp01(tau) ; }
      this.others.forEach((c, i) => { const a = c.userData.at; c.position.set(a.x, SKY_Y + a.y + Math.min(tau, 6.5) * 4 - T * 0.4, a.z); c.rotation.y = T * 0.04 * (i ? -1 : 1); });
      if (T < 1.6) {            // crouched in the doorway, hands on the frame
        P.pose = 'hold'; P.look = G.camera.getWorldPosition(_b); P.g.rotation.set(0.25, yaw0, 0); P.g.position.copy(this.doorAt).setY(SKY_Y + 0.25 - 0.18);
      } else {
        const k = ease(tau / 1.3), o = ease(open);
        // out and over onto her front; then steady, falling flat; then swung upright under the canopy
        const far = lerp(lerp(8, 5.5, k), 8.5, o), sh = _a.set(-0.5 * far + Math.sin(T * 0.5) * 0.3, SKY_Y + lerp(1.55, 0.9, k) + Math.sin(T * 1.7) * 0.08 * (1 - o) + 1.6 * Math.sin(o * Math.PI) * (1 - o) + 0.5 * o, -0.87 * far);
        P.pose = open > 0.35 ? 'risers' : 'freefall'; P.look = open > 0.8 ? G.camera.getWorldPosition(_b) : null;
        place(sh, yaw0 + 0.5 * k - 0.3 * o, lerp(0.25, 1.35, k) * (1 - o) + Math.sin(T * 0.9) * 0.06 * o, Math.sin(T * 2.3) * 0.05 * (1 - o));
        can.visible = open > 0; can.position.copy(sh);
        // streaming up thin, then it fills with a snap and breathes
        const fill = ease(clamp01((T - 7.6) / 1.2)), br = 1 + Math.sin(T * 2.4) * 0.025 * fill + 0.12 * Math.sin(clamp01((T - 8.8) / 0.9) * Math.PI) * fill;
        can.scale.set(lerp(0.07, 1, fill) * br, lerp(0.25, 1, ease(clamp01((T - 7) / 0.9))) * (2 - br), lerp(0.07, 1, fill) * br);
        can.rotation.set((1 - o) * -0.5 + Math.sin(T * 0.9) * 0.04, 0, Math.sin(T * 0.7) * 0.04);
        if (!this.popped && T > 8.1) { this.popped = 1; whoosh(G, 1.2, 0.3); }
      }
    } else {
      // on the ground: the plane drones round overhead, the others are down among the birches, and here she comes
      const a = T * 0.16 + 2; this.plane.position.set(Math.cos(a) * 260, 240, Math.sin(a) * 260 - 120); this.plane.rotation.set(0, -a, -0.25);
      for (const c of this.wisps) c.material.opacity = 0;
      this.others.forEach((c, i) => { const yy = Math.max(1.4, 30 + i * 22 - T * 5); c.position.set(i ? 24 : -30, yy, i ? -38 : -30); const cn = c.children[0]; cn.scale.x = yy <= 1.41 ? Math.max(0.1, cn.scale.x - dt * 0.5) : 1; cn.rotation.z = yy <= 1.41 ? Math.min(1.5, cn.rotation.z + dt * 0.9) : 0; });
      const DOWN = 3.2, L = V(-2 + 0.5 * Math.max(0, T - DOWN), 0, -9), drift = Math.min(T, DOWN);
      const y = Math.max(0, (DOWN - T) * 4.6), on = T - DOWN;
      can.visible = true;
      if (on < 0) {             // under the canopy, knees together, looking at where she will land
        P.pose = 'risers'; P.look = null; place(_a.set(-2 - (DOWN - drift) * 1.3, y + 1.4, -9), 0.5, Math.sin(T * 1.2) * 0.05, Math.sin(T * 0.9) * 0.06);
        can.position.copy(_a); can.scale.setScalar(1).multiply(_b.set(1 + Math.sin(T * 2.4) * 0.02, 1, 1 + Math.sin(T * 2.4) * 0.02)); can.rotation.set(0, 0, Math.sin(T * 0.9) * 0.05 - 0.08);
      } else {
        if (!this.touched) { this.touched = 1; bang(G, this.root.localToWorld(V(-2, 0, -9)), 0.12); }
        // feet, then down onto her side and over (a parachutist's roll), then up on her feet, gathering the lines
        const dn = ease(on / 0.55), up = ease((on - 2.0) / 1.3), lie = dn * (1 - up);
        P.g.rotation.set(0, 0.5 + lie * 1.2, lie * 1.45); P.g.position.set(-2 + 0.9 * dn, 0.16 * lie, -9 + 0.2 * dn);
        P.pose = up >= 1 ? (on > 4.6 ? 'wave' : 'pull') : 'hold'; P.look = up >= 1 ? G.camera.getWorldPosition(_b) : null;
        if (up >= 1) P.g.rotation.y = damp(P.g.rotation.y, Math.atan2(-P.g.position.x, -P.g.position.z), 3, dt);
        // the canopy sails on past her, spills its air and settles on the grass
        const c = ease(on / 3.2); can.position.set(-2 + 0.9 * dn + 0.6 * c, 1.4 * (1 - lie) * (1 - c) + 0.25, -9); can.rotation.set(0, 0, -1.5 * ease(on / 2.2)); can.scale.set(1 - 0.9 * ease((on - 1.2) / 2.2), 1 - 0.3 * c, 1 - 0.1 * c);
      }
    }
  }

  // ---------- 3. Vostok 6 ----------
  buildCabin() {
    const g = new THREE.Group();
    const C = this.C = cabin('vostok', { russian: true }); g.add(C.group);
    C.group.updateMatrixWorld(true);
    this.clock = panelLamp(0.12, 0.04, { text: '00:00', col: '#200800', mono: true }); C.overlay('timer', this.clock);
    // the little globe, turning
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), new THREE.MeshStandardMaterial({ map: new THREE.TextureLoader().load(new URL('../../data/earth_day.jpg', import.meta.url).href), roughness: 0.6 }));
    gl.material.map.colorSpace = THREE.SRGBColorSpace; const sp = C.spots.globe; if (sp) { gl.position.copy(sp).add(V(0, 0, 0.035)); C.panel.add(gl); } this.globe = gl;
    // a seagull drawn on a card taped by the window (her call sign)
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.07), new THREE.MeshLambertMaterial({ map: canvasTex(120, 84, (c, w, h) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a3a5a'; c.lineWidth = 4; c.beginPath(); c.moveTo(16, 50); c.quadraticCurveTo(38, 22, 60, 46); c.quadraticCurveTo(82, 22, 104, 50); c.stroke(); c.fillStyle = '#2a3a5a'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText('ЧАЙКА', w / 2, 76); }) }));
    card.position.set(0.3, 0.125, 0.014); C.panel.add(card);
    // the Earth under the porthole, the horizon a blue band across it
    // the Earth ahead and below: it fills the lower half of the big window, daylight on it
    const SP = this.SP = earthSpace(this.G, { earthR: 400 });
    SP.earth.position.set(40, -306, -378); SP.face(48, 60);   // over the Urals and the steppe
    SP.sunDir.set(0.35, 0.5, 0.8).normalize();
    this.addScene('cabin', { group: g, bounds: 0.25, space: SP, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true); },
      update: (dt, t) => {
        SP.earth.rotation.y += dt * 0.012; SP.atmoU.sun.value.copy(SP.sunDir);
        this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 1.4;
        this.globe.rotation.y += dt * 0.12;
        this.vClock = (this.vClock || 0) + dt * 30 * this.F; const mm = Math.floor(this.vClock / 60) % 100, ss = Math.floor(this.vClock % 60); this.clock.userData.set(`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, '#200800', true);
      } });
  }

  // ---------- 4. Korolev's office ----------
  buildOffice() {
    const R = room(7, 6, 3.2, { floor: surfMat('parquet'), wall: { n: surfMat('panelwood', '#6a4a2a'), s: surfMat('wallpaper', '#c8c0a0'), e: surfMat('wallpaper', '#c8c0a0'), w: surfMat('wallpaper', '#c8c0a0') }, ceil: surfMat('plaster', '#ece8dc'), windows: [{ side: 'e', at: 0.2, y: 0.9, w: 1.6, h: 1.8 }], skirt: 0x3a2a1a });
    const g = R.group, k = new Kit();
    desk(k, 0, -1.7, 0, { w: 1.9, d: 0.9 }); chair(k, 0, -2.35, 0, { seat: 0x3a2a1e }); table(k, 0, 0.3, 0, { w: 0.8, d: 2.0, cloth: 0x3a5a3a }); for (const sz of [-0.5, 0.5]) for (const sx of [-0.6, 0.6]) chair(k, sx, 0.3 + sz, sx > 0 ? -Math.PI / 2 : Math.PI / 2, { seat: 0x3a3a3a });
    shelf(k, -3.2, -1.2, Math.PI / 2, { w: 1.8, h: 2.1 }); shelf(k, -3.2, 1.2, Math.PI / 2, { w: 1.8, h: 2.1, seed: 5 });
    for (let i = 0; i < 3; i++) { k.box(0.24, 0.1, 0.2, [0x1a1a1a, 0xe8e4dc, 0x8a2a20][i], [-0.75 + i * 0.27, 0.81, -1.95]); k.box(0.2, 0.04, 0.05, 0x1a1a1a, [-0.75 + i * 0.27, 0.89, -1.95]); }   // the telephones
    k.box(0.4, 0.02, 0.3, 0xf0ece0, [0.4, 0.77, -1.6]);
    g.add(k.mesh(FLAT));
    outlook(g, { w: 7, d: 6 }, 'e', 'russia', { snow: true, floor: 7, seed: 4, dusk: true });
    // frost creeping in from the corners of the panes, and snow lying on the sill outside
    { const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 288, (c, w, h) => {
        c.clearRect(0, 0, w, h); const rr = rng(8);
        for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h], [0, h / 2], [w, h / 2]]) for (let i = 0; i < 70; i++) { const a = rr() * 6.28, L = 20 + rr() * 60, x = cx + Math.cos(a) * L * rr(), y = cy + Math.sin(a) * L * rr(); c.strokeStyle = 'rgba(240,246,255,' + (0.12 + rr() * 0.2) + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) c.lineTo(x + (rr() - 0.5) * 7, y + (rr() - 0.5) * 7); c.stroke(); }
        for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) { const g2 = c.createRadialGradient(cx, cy, 4, cx, cy, 80); g2.addColorStop(0, 'rgba(236,243,252,0.75)'); g2.addColorStop(1, 'rgba(236,243,252,0)'); c.fillStyle = g2; c.fillRect(0, 0, w, h); }
        const gr = c.createLinearGradient(0, h, 0, h - 46); gr.addColorStop(0, 'rgba(238,244,252,0.85)'); gr.addColorStop(1, 'rgba(238,244,252,0)'); c.fillStyle = gr; c.fillRect(0, h - 46, w, 46);
      }) }));
      fr.position.set(3.47, 1.8, 0.2); fr.rotation.y = -Math.PI / 2; g.add(fr);
      const sk = new Kit(); sk.ball(1, 1, 0xf2f5f9, [3.72, 0.9, 0.2], null, [0.16, 0.07, 0.86]); g.add(sk.mesh(FLAT)); }
    { const RM = { w: 7, d: 6 }, dk = new Kit();
      hang(g, wallArt('worldmap', { w: 2.2, h: 1.2, seed: 4, text: 'СТАНЦИИ СЛЕЖЕНИЯ' }), RM, 's', 0.6, 1.85);
      hang(g, wallArt('clock', { w: 0.42 }), RM, 's', -1.3, 2.4);
      hang(g, wallArt('calendar', { w: 0.42, h: 0.6, seed: 2, text: 'ОКТЯБРЬ 1964' }), RM, 's', -1.3, 1.6);
      hang(g, wallArt('poster', { w: 0.9, h: 1.3, seed: 6, text: 'ВОСХОД' }), RM, 'e', -1.9, 1.8);
      hang(g, wallArt('graph', { w: 1.1, h: 0.8, seed: 3 }), RM, 'e', 2.0, 1.8);
      hang(g, wallArt('photo', { w: 0.7, h: 0.5, seed: 8 }), RM, 'w', -2.55, 1.9);
      coatRack(dk, 3.1, 2.55, { coats: [0x2a2a2e, 0x4a4438] }); filingCabinets(dk, 2.2, 2.68, Math.PI, 2, { col: 0x5a4a34 });
      rug(dk, 0, 0.3, 0, { w: 3.0, d: 3.6, col: 0x7a2a22 }); g.add(dk.mesh(FLAT)); }
    // little models of his rockets on the desk and the shelf
    const r7 = copy(M.r7_vostok, envMap('room'), 0.8); r7.scale.multiplyScalar(0.012); r7.position.set(0.75, 0.76, -1.85); g.add(r7);
    const vs = copy(M.vostok, envMap('room'), 0.8); vs.scale.multiplyScalar(0.06); vs.position.set(-3.1, 1.12, 1.4); vs.rotation.y = 1; g.add(vs);
    const vk = copy(M.voskhod2, envMap('room'), 0.8); vk.scale.multiplyScalar(0.06); vk.position.set(-0.75, 0.76, -1.65); vk.rotation.y = -0.6; g.add(vk); this.vkModel = vk;
    // Gagarin's photo, and a drawing of the Moon pinned up
    const ph = picture(0.5, 0.65, (c, w, h) => { c.fillStyle = '#8a8478'; c.fillRect(0, 0, w, h); c.fillStyle = '#d86a2a'; c.beginPath(); c.ellipse(w / 2, h * 0.9, w * 0.4, h * 0.3, 0, 0, 7); c.fill(); c.fillStyle = '#e8e4dc'; c.beginPath(); c.ellipse(w / 2, h * 0.45, w * 0.22, h * 0.2, 0, 0, 7); c.fill(); c.fillStyle = '#c8a888'; c.beginPath(); c.ellipse(w / 2, h * 0.47, w * 0.13, h * 0.13, 0, 0, 7); c.fill(); });
    ph.position.set(-0.9, 2.0, -2.98); g.add(ph);
    const mn = picture(0.8, 0.6, (c, w, h) => { c.fillStyle = '#f0ece0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2a2a'; c.lineWidth = 2; c.beginPath(); c.arc(w / 2, h / 2, h * 0.38, 0, 7); c.stroke(); c.setLineDash([4, 3]); c.beginPath(); c.moveTo(10, h - 10); c.quadraticCurveTo(w * 0.3, h * 0.1, w / 2, h * 0.3); c.stroke(); }, { frame: 0x8a7a5a });
    mn.position.set(0.9, 2.0, -2.98); g.add(mn);
    this.korolev = person(g, 'korolev', V(-1.4, 0, -0.9), 0.6); this.korolev.look = V(0, 1.6, 2);
    this.people.push(this.korolev);
    this.addScene('office', { group: g, bounds: 1.0, indoors: true, place: { lat: 55.9, year: 1964, sunLon: 290 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(200, 10); this.dim(0.5, 0.8); this.lamp.position.set(0.2, 1.3, -1.6); this.lamp.intensity = 1.6; this.lamp.distance = 6; this.lamp2.position.set(0, 3, 0.5); this.lamp2.intensity = 0.8; this.lamp2.distance = 8; },
      update: (dt, t) => {
        const K = this.korolev, s = this.s;
        if (s.korolev === 1) { const to = V(1.9, 0, -0.6), d = _a.subVectors(to, K.g.position).setY(0), L = d.length(); if (L > 0.1) { K.pose = 'walk'; K.g.position.addScaledVector(d.normalize(), Math.min(L, 0.5 * dt)); K.g.rotation.y = Math.atan2(d.x, d.z); } else { s.korolev = 2; } }
        if (s.korolev === 2) { K.pose = 'idle'; K.g.rotation.y = damp(K.g.rotation.y, Math.PI / 2, 1.5, dt); K.look = V(9, 2, 0.2); }
        if (s.korolev === 3) { K.pose = 'talk'; K.g.rotation.y = damp(K.g.rotation.y, -2.4, 2, dt); K.look = this.G.camera.getWorldPosition(_b); }
      } });
  }

  // ---------- 5. The first spacewalk ----------
  buildWalk() {
    const g = new THREE.Group();
    const ship = this.ship = new THREE.Group(); ship.position.copy(SHIP); ship.rotation.set(0, -2.2, 0.25); g.add(ship);
    const v = this.vosk = copy(M.voskhod2, envMap('space'), 1.1); ship.add(v);
    // the airlock's outer hatch: a lid swinging up on its hinge, with the hand wheel you turn on its inside face
    this.lid = new THREE.Group(); this.lid.position.copy(HATCH).add(V(0, 0.55, 0.02)); ship.add(this.lid);
    { const steel = new THREE.MeshStandardMaterial({ color: 0xb8b8b0, metalness: 0.4, roughness: 0.5, emissive: 0x2a2a28 }), dark = new THREE.MeshStandardMaterial({ color: 0x5a5e60, metalness: 0.5, roughness: 0.5, emissive: 0x161616 });
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 36), steel); lid.rotation.x = Math.PI / 2; lid.position.y = -0.55; this.lid.add(lid);   // wider than the tube's mouth and centred on it: shut, it seals (it was 0.5 across a 0.57 mouth: space showed round its edge)
      const lk = new Kit();
      lk.cyl(0.44, 0.44, 0.02, 28, 0x8f938c, [0, -0.5, -0.04], [Math.PI / 2, 0, 0]);                                  // the inner skin
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; lk.cyl(0.016, 0.016, 0.03, 6, 0x4a4e50, [Math.cos(a) * 0.4, -0.5 + Math.sin(a) * 0.4, -0.055], [Math.PI / 2, 0, 0]); }
      for (const a of [0.5, 2.6, 4.7]) { lk.box(0.05, 0.3, 0.03, 0x6a6e70, [Math.cos(a) * 0.25, -0.5 + Math.sin(a) * 0.25, -0.06], [0, 0, a - Math.PI / 2]); lk.box(0.07, 0.07, 0.05, 0x4a4e50, [Math.cos(a) * 0.4, -0.5 + Math.sin(a) * 0.4, -0.07]); }   // the three latches and their rods
      lk.box(0.16, 0.05, 0.012, 0xd8c040, [0.2, -0.78, -0.052]); lk.box(0.1, 0.03, 0.013, 0x2a2a2a, [0.2, -0.78, -0.053]);
      this.lid.add(lk.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3, emissive: 0x3a3a38 })));
      const wheel = this.lidWheel = new THREE.Group(); wheel.position.set(0, -0.5, -0.1); this.lid.add(wheel);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 24), new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.5, emissive: 0x3a0c08 })));
      for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), dark); sp.rotation.z = i * Math.PI / 3; wheel.add(sp); }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), dark); hub.rotation.x = Math.PI / 2; hub.position.z = 0.03; wheel.add(hub);
      this.lidSpot = glowSprite(0xffd080, 0.5, 0); this.lidSpot.position.set(0, -0.5, -0.14); this.lid.add(this.lidSpot); }
    this.hatchIt = this.touchable('hatch', () => this.lidWheel.getWorldPosition(_a), { hint: 'Open the hatch: point at the red wheel in front of you and pull the TRIGGER', deskHint: 'Click the red wheel to open the hatch', r: 0.3 });
    this.shutIt = this.touchable('shut', () => this.lidWheel.getWorldPosition(_a), { hint: 'Close the hatch behind you: point at the red wheel and pull the TRIGGER', deskHint: 'Click the red wheel to close the hatch', r: 0.45 });
    // the inside of the Volga airlock, where you begin: a soft tube held stiff by forty air-filled booms, laced
    // cloth between its ring frames, two lamps, the pressure board, the air bottles, the film camera, hand rails,
    // and behind you the round hatch back into the cabin with its little window lit from inside
    { const air = this.airlock = new THREE.Group(); air.position.copy(HATCH); ship.add(air);
      const wallT = canvasTex(1024, 512, (c, w, h) => { const r = rng(77);
        for (let i = 0; i < 20; i++) { const x0 = i * w / 20, gr = c.createLinearGradient(x0, 0, x0 + w / 20, 0); gr.addColorStop(0, '#4c4a3e'); gr.addColorStop(0.5, '#b4ae94'); gr.addColorStop(1, '#4c4a3e'); c.fillStyle = gr; c.fillRect(x0, 0, w / 20 + 1, h); }
        for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '40,38,30' : '230,225,200'},${0.03 + r() * 0.05})`; c.fillRect(r() * w, r() * h, 2 + r() * 10, 1 + r() * 3); }
        for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(30,28,22,0.55)'; c.fillRect(0, y, w, 5); c.fillStyle = 'rgba(240,235,210,0.25)'; c.fillRect(0, y + 5, w, 2); for (let x = 6; x < w; x += 26) { c.fillStyle = '#d8d2b8'; c.fillRect(x, y - 3, 10, 2); c.fillRect(x + 4, y + 6, 10, 2); } }
        c.fillStyle = 'rgba(40,40,36,0.85)'; c.font = 'bold 22px sans-serif'; for (let i = 0; i < 6; i++) c.fillText(['ВОЛГА', 'ДАВЛЕНИЕ 0,4', 'НЕ ТЯНУТЬ', 'ЛЕЕР'][i % 4], 30 + i * 170, 150 + (i % 3) * 128); });
      wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(-2, 1);
      const wg = new THREE.CylinderGeometry(0.6, 0.6, 2.5, 80, 10, true); { const P = wg.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), b = 1 - 0.05 * Math.abs(Math.sin(a * 20)); P.setX(i, P.getX(i) * b); P.setZ(i, P.getZ(i) * b); } wg.computeVertexNormals(); }
      const tube = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: wallT, side: THREE.BackSide, roughness: 0.95, emissive: 0xffffff, emissiveMap: wallT, emissiveIntensity: 0.55 })); tube.rotation.x = Math.PI / 2; tube.position.z = -1.25; air.add(tube);
      const endT = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#6a6e68'; c.fillRect(0, 0, w, h); const gr = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,240,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#3a3e3a'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h / 2, 170, 0, 7); c.stroke(); c.strokeStyle = '#9a9e98'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, h / 2, 182, 0, 7); c.stroke();
        for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; c.fillStyle = '#2e302e'; c.beginPath(); c.arc(w / 2 + Math.cos(a) * 205, h / 2 + Math.sin(a) * 205, 7, 0, 7); c.fill(); }
        c.fillStyle = '#ffd890'; c.beginPath(); c.arc(w / 2, h * 0.33, 34, 0, 7); c.fill(); c.strokeStyle = '#2e302e'; c.lineWidth = 8; c.stroke();
        c.fillStyle = '#d8d4c0'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('ВОСХОД-2', w / 2, h * 0.72); c.font = 'bold 20px sans-serif'; c.fillText('ЛЮК  ·  ЗАКРЫТО', w / 2, h * 0.79); });
      const end = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshStandardMaterial({ map: endT, roughness: 0.7, metalness: 0.2, emissive: 0xffffff, emissiveMap: endT, emissiveIntensity: 0.6 })); end.position.z = -2.5; air.add(end);
      const k = new Kit();
      for (const z of [-0.02, -0.85, -1.68, -2.48]) k.add(new THREE.TorusGeometry(0.575, 0.022, 8, 40), 0x9a9e98, [0, 0, z]);                         // ring frames
      k.add(new THREE.TorusGeometry(0.15, 0.016, 8, 24), 0x3a3e3a, [0, 0, -2.42]); for (let i = 0; i < 3; i++) k.cyl(0.01, 0.01, 0.3, 6, 0x3a3e3a, [0, 0, -2.42], [0, 0, i * Math.PI / 3]); k.cyl(0.03, 0.03, 0.08, 10, 0x3a3e3a, [0, 0, -2.46], [Math.PI / 2, 0, 0]);   // the inner hatch's wheel
      for (const sx of [-1, 1]) { k.cyl(0.014, 0.014, 2.0, 8, 0xd8d8d0, [sx * 0.5, -0.12, -1.2], [Math.PI / 2, 0, 0]); for (const z of [-0.3, -1.2, -2.1]) k.cyl(0.01, 0.01, 0.07, 6, 0xd8d8d0, [sx * 0.53, -0.12, z], [0, 0, Math.PI / 2]); }   // hand rails
      for (const [x, z] of [[-0.2, -0.5], [0.2, -1.5]]) { k.box(0.16, 0.035, 0.1, 0x3a3e3a, [x, 0.53, z]); k.box(0.13, 0.012, 0.07, 0xfff4d0, [x, 0.508, z]); }                                     // the two lamps
      k.box(0.04, 0.26, 0.4, 0x56625e, [-0.52, 0.18, -1.15]);                                                                                             // the pressure board's case
      for (const [y, col] of [[-0.36, 0xd8b030], [-0.44, 0x3a6ac0]]) { k.cyl(0.07, 0.07, 0.5, 12, col, [0.4, y + 0.02, -1.9], [Math.PI / 2, 0, 0]); k.add(new THREE.SphereGeometry(0.07, 10, 8), col, [0.4, y + 0.02, -1.65]); k.cyl(0.015, 0.015, 0.06, 6, 0x9a9e98, [0.4, y + 0.02, -1.6], [Math.PI / 2, 0, 0]); }   // air bottles
      k.box(0.08, 0.07, 0.12, 0x2a2c2e, [0.36, 0.36, -0.14], [0, -0.3, 0.75]); k.cyl(0.022, 0.026, 0.05, 12, 0x1a1a1a, [0.345, 0.345, -0.06], [Math.PI / 2 - 0.2, 0, 0.5]); k.cyl(0.018, 0.018, 0.008, 12, 0x5a7a9a, [0.342, 0.342, -0.033], [Math.PI / 2 - 0.2, 0, 0.5]);   // the film camera
      k.tube([[-0.5, 0.05, -1.35], [-0.45, -0.3, -1.6], [-0.3, -0.5, -2.0], [-0.2, -0.52, -2.45]], 0.018, 0x2a2c2e, 6); k.tube([[0.42, -0.3, -1.6], [0.3, -0.5, -1.2], [0.1, -0.56, -0.6], [0.3, -0.42, -0.08]], 0.014, 0xe8e0c0, 6);   // a hose, and your own tether's coil
      air.add(k.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.25, emissive: 0x55554e })));
      const Pn = panelMesh(0.36, 0.22, { seed: 61, base: '#56625e', russian: true, dense: 0.5, gauges: 3 }); Pn.group.position.set(-0.495, 0.18, -1.15); Pn.group.rotation.y = Math.PI / 2; Pn.mesh.material.emissiveIntensity = 0.7; air.add(Pn.group);
      for (const [x, z] of [[-0.2, -0.5], [0.2, -1.5]]) { const sp = glowSprite(0xfff0c8, 0.45, 0.55); sp.position.set(x, 0.48, z); air.add(sp); }
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 28), new THREE.MeshStandardMaterial({ color: 0xb8b8b0, metalness: 0.5, roughness: 0.45, emissive: 0x2a2a28 })); air.add(rim); }
    // the place on your tether where you take hold to haul yourself home (Adults)
    this.pullSpot = glowSprite(0xffd080, 0.3, 0); ship.add(this.pullSpot);
    this.pullIt = this.touchable('pull', () => this.pullSpot.getWorldPosition(_a), { hint: 'Pull yourself home: point at the glowing spot on your tether and pull the TRIGGER, three times', deskHint: 'Click the glowing spot on the tether, three times', r: 0.3 });
    // Leonov is you (his own figure stays out of sight); a tether back to the hatch
    this.leo = person(ship, 'leonov', HATCH.clone().add(V(0, -0.9, -0.6)), 0); this.leo.pose = 'idle';
    wear(this.leo, copy(M.helmet_berkut), { lift: -0.06, size: 1 }); this.people.push(this.leo);
    this.tether = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0, 1)]), 20, 0.02, 5), new THREE.MeshLambertMaterial({ color: 0xe8e0c0 })); ship.add(this.tether);
    // the valve (Adults turn it): a little knob on his suit, glowing to show you where
    this.valveSpot = glowSprite(0xffd080, 0.35, 0); ship.add(this.valveSpot);
    this.valveIt = this.touchable('valve', () => this.valveSpot.getWorldPosition(_a), { hint: 'Let some air out of your suit: touch the glowing valve on your chest (TRIGGER)', deskHint: 'Click the glowing valve', r: 0.3 });
    const SP = this.SP2 = earthSpace(this.G, { earthR: 400 }); SP.earth.position.set(-60, -520, -220); SP.face(42, 30);   // Leonov stepped out over the Black Sea
    SP.sunDir.set(0.7, 0.35, 0.5).normalize();
    this.sun2 = spaceSun(60); SP.group.add(this.sun2);
    this.addScene('walk', { group: g, bounds: 0.4, suit: 0xe8e8e4, suitRing: 0xb0b4b8, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => this.walkUpdate(dt, t) });
  }
  // You ARE Leonov. You start inside the soft airlock tube looking at the outer hatch; it swings open on the
  // Earth, and you float out of it on your tether, turning slowly until the whole ship is in front of you.
  // (You stay still: the ship is what moves round you, slowly, so it is easy on the stomach.)
  walkUpdate(dt, t) {
    const s = this.s, SP = this.SP2, ship = this.ship, g = ship.parent;
    SP.earth.rotation.y += dt * 0.01; SP.atmoU.sun.value.copy(SP.sunDir);
    this.sun2.position.copy(SP.sunDir).multiplyScalar(2600).add(V(0, 1.6, 0));
    this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 2.2;
    { const open = s.hatch ? -2.2 : 0, was = this.lid.rotation.x; this.lid.rotation.x = damp(was, open, 0.9, dt); this.lidWheel.rotation.z += (this.lid.rotation.x - was) * 3;
      this.lidSpot.material.opacity = damp(this.lidSpot.material.opacity, s.want === 'hatch' || s.want === 'shut' ? 0.7 + 0.25 * Math.sin(t * 5) : 0, 4, dt); }
    this.leo.g.visible = false;
    this.outK = Math.min(1, (this.outK || 0) + (s.out ? dt * this.F / 30 : 0)); if (!s.out) this.outK = 0;
    // coming home: hand over hand along the tether (each pull takes you a third of the way; Kids are hauled in)
    this.backK = Math.min(s.back ? Math.min(1, this.backGoal ?? 1) : 0, (this.backK || 0) + (s.back ? dt * this.F / 9 : 0)); if (!s.back) this.backK = 0;
    this.turnK = s.turn ? Math.min(1, (this.turnK || 0) + dt * this.F / 3.5) : 0;
    const o = this.outK, bk = ease(this.backK);
    // your eyes: where your head really is when the scene begins
    if (!this.eyeW || (!s.out && !s.back)) { this.eyeW ||= new THREE.Vector3(); this.G.camera.getWorldPosition(this.eyeW); }
    const E = _a.copy(HATCH).add(V(0, 0, -0.85)).lerp(_b.copy(HATCH).add(V(0.5, 0.7, 3.8)), ease(clamp01(o / 0.45)));
    E.x += Math.sin(t * 0.21) * 0.12 * o; E.y += Math.sin(t * 0.17) * 0.1 * o;
    const turn = 2.5 * ease(clamp01((o - 0.3) / 0.7));
    const q = this.walkQ || (this.walkQ = new THREE.Quaternion()); q.setFromEuler(_e.set(Math.sin(t * 0.13) * 0.06 * o, Math.PI + turn, Math.sin(t * 0.11) * 0.08 * o, 'YXZ'));
    if (bk > 0) { q.slerp(_q.identity(), bk); E.lerp(_b.copy(HATCH).add(V(0, 0, 0.9 - 1.7 * ease(clamp01((this.backK - 0.5) / 0.5)))), bk); }   // head first, back into the tube
    // ...and once inside, you curl round in the tube (as Leonov had to) to face the hatch and pull it shut
    if (this.turnK > 0) { const k = ease(this.turnK); q.slerp(_q.setFromEuler(_e.set(0, Math.PI, 0, 'YXZ')), k); E.lerp(_b.copy(HATCH).add(V(0, 0, -0.85)), k); }
    // inside the tube you see the airlock's own inside (the ship's model is only its outside)
    this.vosk.visible = E.z > HATCH.z + 0.02; this.airlock.visible = true;
    ship.quaternion.copy(q); ship.position.copy(this.eyeW).sub(E.applyQuaternion(q)); g.worldToLocal(ship.position);
    ship.updateMatrixWorld(true);
    // the tether: a slack curve from the hatch rim to your waist
    const w = ship.worldToLocal(_c.copy(this.eyeW).add(V(0.14, -0.55, -0.12))), h0 = HATCH.clone().add(V(0.32, -0.3, 0.05)), mid = h0.clone().lerp(w, 0.5).add(V(0.25, -0.35 - 0.12 * Math.sin(t * 0.4), 0.1));
    this.tether.geometry.dispose(); this.tether.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([h0, mid, w]), 24, 0.014, 6);
    this.tether.visible = (o > 0.12 || bk > 0) && this.turnK < 0.2;
    this.pullSpot.position.copy(ship.worldToLocal(_c.copy(this.eyeW).add(V(0.2, -0.42, -0.36))));
    this.pullSpot.material.opacity = damp(this.pullSpot.material.opacity, s.want === 'pull' ? 0.8 + 0.2 * Math.sin(t * 5) : 0, 4, dt);
    // the valve on your own chest (Adults turn it): it glows to show you where
    this.valveSpot.position.copy(ship.worldToLocal(_c.copy(this.eyeW).add(V(0.13, -0.33, -0.3))));
    this.valveSpot.material.opacity = damp(this.valveSpot.material.opacity, s.want === 'valve' ? 0.8 + 0.2 * Math.sin(t * 5) : 0, 4, dt);
  }

  // ---------- 5a. The landing: far off course, down through the trees into deep snow ----------
  buildLanding() {
    const g = new THREE.Group(), N = noise2(103), C = V(-1.6, 0.7, -6.4);
    g.add(groundPlane({ size: 3000, seg: 120, h: (x, z) => (N(x / 40, z / 40) - 0.5) * 2 * clamp01((Math.hypot(x, z) - 8) / 30), color: (x, z, c) => { const m = N(x / 4, z / 4); c.setRGB(0.9 + m * 0.06, 0.88 + m * 0.07, 0.9 + m * 0.07); } }));
    const r = rng(43), spots = [];
    for (let i = 0; i < 240; i++) { const a = r() * 6.28, d = 7 + r() * 80, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - C.x, z - C.z) > 5.5 && !(d < 13 && z < 3)) spots.push({ x, z, s: 0.7 + r() * 0.6, yaw: r() * 6 }); }
    g.add(grove('conifer', spots, { type: 'spruce', snow: true, detail: 'low', variants: 4, height: 13 }).group);
    // the ball of the cabin, scorched from re-entry, under its orange-and-white canopy
    const fall = this.fall = new THREE.Group(); g.add(fall);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 28), this.capMat); cap.rotation.set(0.15, 0.4, -0.12); fall.add(cap);
    const dir = this.outDir = V(0.62, 0, 0.78).normalize(), hp = V(dir.x, 0.16, dir.z).normalize();
    { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 28), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.6, metalness: 0.4 })); ring.position.copy(hp).multiplyScalar(1.13); ring.lookAt(hp.clone().multiplyScalar(3)); fall.add(ring);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0x0c0a08 })); hole.position.copy(hp).multiplyScalar(1.145); hole.lookAt(hp.clone().multiplyScalar(3)); fall.add(hole);
      const lid = this.landLid = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0x5a4e42, roughness: 0.8 })); lid.geometry.rotateX(Math.PI / 2); lid.position.copy(hp).multiplyScalar(1.19); lid.lookAt(hp.clone().multiplyScalar(3)); fall.add(lid); this.lidHome = lid.position.clone(); }
    const chuteTex = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f0e8d8' : '#e86a2a'; c.fillRect(i * w / 16, 0, w / 16 + 1, h); } });
    const can = this.canopy = new THREE.Group(); fall.add(can);
    { const geo = new THREE.SphereGeometry(7.5, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), rr = Math.hypot(p.getX(i), p.getZ(i)) / 7.5, sc = 1 - 0.07 * rr * Math.abs(Math.sin(a * 8)); p.setX(i, p.getX(i) * sc); p.setZ(i, p.getZ(i) * sc); p.setY(i, p.getY(i) - 0.35 * rr * Math.abs(Math.sin(a * 8))); } geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: chuteTex, side: THREE.DoubleSide })); m.position.y = 16.5 - 7.5; can.add(m);
      const lk = new Kit(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, top = V(Math.cos(a) * 6.85, 16.5 - 7.5 + 7.5 * Math.cos(Math.PI * 0.42), Math.sin(a) * 6.85), bot = V(0, 1.3, 0), mid = top.clone().add(bot).multiplyScalar(0.5), d = top.clone().sub(bot), L = d.length(); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 4), new THREE.MeshBasicMaterial({ color: 0xe8e0d0 })); cyl.position.copy(mid); cyl.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); can.add(cyl); } }
    this.landC = C;
    this.snowBurst = new Puffs(260); g.add(this.snowBurst.mesh);
    // the two men who climb out into the snow
    this.leo3 = person(g, 'leonov', V(0, -30, 0), 0); this.bel3 = person(g, 'belyayev', V(0, -30, 0), 0); this.people.push(this.leo3, this.bel3);
    this.addScene('landing', { group: g, bounds: 1.5, place: { lat: 59.6, year: 1965, sunLon: 358 }, amb: 0.5, fogFar: 320, mist: 0.04,
      sky: () => { this.G.sky.set(232, 7); this.key.position.set(-60, 30, 40); this.key.target.position.copy(C); this.key.intensity = 1.0; },
      update: (dt, t) => this.landingUpdate(dt, t) });
  }
  landingUpdate(dt, t) {
    const s = this.s, C = this.landC, f = this.fall, d = this.outDir;
    this.landT = (this.landT || 0) + dt * this.F;
    const T = this.landT, down = 7.5, y = T < down ? C.y + (down - T) * 9 : C.y, sway = T < down ? Math.sin(T * 1.1) * 0.12 : 0;
    f.position.set(C.x + sway * (y - C.y) * 0.3, y, C.z); f.rotation.z = sway;
    if (T >= down && !this.thumped) { this.thumped = 1; bang(this.G, this.root.localToWorld(C.clone()), 0.5); rumble(this.G, 1.4, 0.35); this.shake?.(0.02, 0.8);
      for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 5; this.snowBurst.emit(C.x + Math.cos(a) * 1.2, 0.2, C.z + Math.sin(a) * 1.2, Math.cos(a) * v, 2 + Math.random() * 4, Math.sin(a) * v, 0.5, 2.2 + Math.random() * 1.6, 1.4 + Math.random() * 1.2, 0xf4f6fa, 0.75, 1.6); } }
    this.snowBurst.update(this.G, dt * this.F, [0.3, 0.1]);
    // the canopy sinks into the treetops behind, the lines going slack
    const k = ease((T - down) / 5); this.canopy.position.set(-4.5 * k, -7.5 * k, -3.5 * k); this.canopy.rotation.z = 0.5 * k; this.canopy.scale.set(1, 1 - 0.6 * k, 1);
    // the hatch is blown off, and out they climb: Leonov first, then Belyayev
    if (s.land >= 1) { this.lidK = Math.min(1, (this.lidK || 0) + dt * this.F / 1.1); const e = ease(this.lidK); this.landLid.position.copy(this.lidHome).add(V(d.x * 1.9 * e + 0.5 * e, -0.85 * e * e + 0.5 * Math.sin(e * Math.PI), d.z * 1.9 * e - 0.4 * e)); this.landLid.rotation.x += dt * 6 * (1 - e); }
    const H = _a.copy(C).addScaledVector(d, 1.15).setY(C.y + 0.2);
    [this.leo3, this.bel3].forEach((P, i) => {
      const t0 = i * 4.2 + 1.2, c = s.land >= 1 ? clamp01(((this.outT = (this.outT || 0) + (i ? 0 : dt * this.F)) - t0) / 4) : 0, e = 1 - ease(clamp01(c / 0.6)), e2 = 1 - ease(clamp01(c / 0.7)), ph = 1.35 * e;
      P.g.visible = c > 0.02; if (!P.g.visible) return;
      if (c < 1) { P.pose = 'hold'; P.look = null; P.g.rotation.order = 'YXZ'; P.g.rotation.y = Math.atan2(-d.x, -d.z); P.g.rotation.x = ph;
        const out = lerp(0.95, -1.3, e2), hy = lerp(0.95, H.y, e); _b.copy(H).addScaledVector(d, out);
        P.g.position.set(_b.x + d.x * Math.sin(ph) * 0.95, hy - Math.cos(ph) * 0.95, _b.z + d.z * Math.sin(ph) * 0.95);
      } else { const to = i ? V(C.x + 3.3, 0, C.z + 2.2) : V(C.x + 1.6, 0, C.z + 3.6); P.g.rotation.x = 0; P.g.position.y = 0; if (walkToward(P, to.x, to.z, dt * this.F, { speed: 0.7, stop: 0.15 })) { P.pose = i ? 'point' : 'idle'; P.look = i ? V(40, 12, -30) : V(0, 1.4, 0); if (i) s.land = 2; } }
    });
  }

  // ---------- 6. The snowy forest ----------
  buildForest() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(101);
    g.add(groundPlane({ size: 3000, seg: 120, h: (x, z) => (N(x / 40, z / 40) - 0.5) * 2 * clamp01((Math.hypot(x, z) - 8) / 30), color: (x, z, c) => { const m = N(x / 4, z / 4); c.setRGB(0.86 + m * 0.08, 0.88 + m * 0.08, 0.92 + m * 0.06); } }));
    const r = rng(41), spots = [];
    for (let i = 0; i < 220; i++) { const a = r() * 6.28, d = 7 + r() * 70; spots.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.7 + r() * 0.6, yaw: r() * 6 }); }
    // (a clear lane through the trees, ahead and to the right, for the rescuers to ski in along)
    const lane = (p) => { const ax = 17, az = -30, bx = 2.6, bz = -4.6, t = clamp01(((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)); return Math.hypot(p.x - (ax + (bx - ax) * t), p.z - (az + (bz - az) * t)); };
    for (let i = spots.length - 1; i >= 0; i--) if (lane(spots[i]) < 3.4) spots.splice(i, 1);
    g.add(grove('conifer', spots, { type: 'spruce', snow: true, detail: 'low', variants: 4, height: 13 }).group);
    // the capsule in the snow, its scorched skin, the parachute draped over the branches
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 28), new THREE.MeshStandardMaterial({ roughness: 0.88, map: canvasTex(1024, 512, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a6258'); gr.addColorStop(0.45, '#4a3c30'); gr.addColorStop(1, '#1e1814'); c.fillStyle = gr; c.fillRect(0, 0, w, h); const rr = rng(2);
      c.strokeStyle = 'rgba(20,14,10,0.35)'; c.lineWidth = 1; for (let y = 0; y < h; y += 9) for (let x = (y / 9 % 2) * 8; x < w; x += 16) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.stroke(); }                     // the heat shield's honeycomb
      for (let i = 0; i < 260; i++) { const x = rr() * w, y = h * (0.3 + rr() * 0.7), L = 30 + rr() * 160; const sg = c.createLinearGradient(0, y, 0, y - L); sg.addColorStop(0, `rgba(12,8,6,${0.25 + rr() * 0.4})`); sg.addColorStop(1, 'rgba(12,8,6,0)'); c.fillStyle = sg; c.fillRect(x, y - L, 3 + rr() * 14, L); }   // scorch streaks
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${150 + rr() * 60},${120 + rr() * 50},${90 + rr() * 40},${rr() * 0.25})`; c.fillRect(rr() * w, rr() * h * 0.6, 2 + rr() * 9, 1 + rr() * 4); }
      for (const y of [0.22, 0.5, 0.74]) { c.fillStyle = 'rgba(20,16,12,0.7)'; c.fillRect(0, h * y, w, 4); c.fillStyle = 'rgba(170,160,140,0.6)'; for (let x = 6; x < w; x += 18) { c.beginPath(); c.arc(x, h * y + 9, 2.2, 0, 7); c.fill(); } }
      c.fillStyle = 'rgba(210,200,180,0.75)'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.fillText('СССР', w * 0.62, h * 0.4); c.fillText('СССР', w * 0.12, h * 0.4); }) }));
    cap.position.set(-3.6, 0.7, -6.4); cap.rotation.set(0.15, 0.4, -0.12); g.add(cap); this.capMat = cap.material;
    { const ck = new Kit(), C = V(-3.6, 0.7, -6.4), dir = V(0.55, 0.17, 0.82).normalize(), at = (d, r = 1.15) => C.clone().addScaledVector(d, r);
      const ring = (d, rad, col, depth = 0.06) => { const m = new THREE.Mesh(new THREE.TorusGeometry(rad, depth, 8, 28), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, metalness: 0.4 })); m.position.copy(at(d, 1.13)); m.lookAt(at(d, 3)); g.add(m); return m; };
      ring(dir, 0.44, 0x8a8478);                                                                                  // the hatch's bolted ring
      { const o = new THREE.Object3D(); o.position.copy(at(dir, 1.13)); o.lookAt(at(dir, 3)); o.updateMatrixWorld(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, p = V(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0.06).applyMatrix4(o.matrixWorld); ck.ball(0.03, 0, 0x3a3632, [p.x, p.y, p.z]); } }
      for (const d of [V(-0.5, 0.45, 0.74), V(0.95, 0.3, 0.05)]) { d.normalize(); ring(d, 0.2, 0x9a9488, 0.035); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.19, 18), new THREE.MeshStandardMaterial({ color: 0x1a2a34, roughness: 0.15, metalness: 0.6 })); gl.position.copy(at(d, 1.135)); gl.lookAt(at(d, 3)); g.add(gl); }   // portholes
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 24), new THREE.MeshStandardMaterial({ color: 0x5a4e42, roughness: 0.8 })); lid.position.set(-2.35, 0.12, -5.0); lid.rotation.set(0.25, 0, 0.12); g.add(lid);     // the hatch cover, lying in the snow where they dropped it
      ck.cyl(0.02, 0.012, 1.3, 5, 0x9a9488, [-3.9, 2.1, -6.6], [0.3, 0, 0.25]); ck.cyl(0.02, 0.012, 1.1, 5, 0x9a9488, [-3.2, 2.05, -6.9], [-0.35, 0, -0.3]);                      // bent aerials
      for (let i = 0; i < 9; i++) { const a = i * 0.7; ck.ball(0.5 + (i % 3) * 0.18, 1, 0xe4e8ee, [C.x + Math.cos(a) * 1.25, -0.12, C.z + Math.sin(a) * 1.25], 0, [1.3, 0.45, 1.3]); }    // snow banked up round it
      for (let i = 0; i < 7; i++) ck.cyl(0.008, 0.008, 6.2, 3, 0xd8d0c0, [-5.3 + (i - 3) * 0.12, 3.0, -7.7 - (i - 3) * 0.1], [0.5, 0, 0.62 + (i - 3) * 0.03]);                           // the shroud lines up to the canopy in the trees
      ck.box(0.5, 0.3, 0.35, 0xd86a20, [-2.2, 0.15, -6.1], [0, 0.6, 0.1]); ck.box(0.3, 0.1, 0.22, 0x5a5e52, [-2.5, 0.05, -5.6], [0, 1.1, 0]);                                        // the survival kit, opened
      g.add(ck.mesh(FLAT)); }
    const hatch = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c, w, h) => { const gl = c.createRadialGradient(w / 2, h * 0.6, 3, w / 2, h / 2, w / 2); gl.addColorStop(0, '#3a3024'); gl.addColorStop(1, '#070504'); c.fillStyle = gl; c.fillRect(0, 0, w, h); c.fillStyle = '#4a4034'; c.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.3); c.fillStyle = '#c8a040'; for (let i = 0; i < 4; i++) c.fillRect(w * 0.34 + i * 10, h * 0.36, 5, 5); }) })); hatch.position.copy(V(-3.6, 0.7, -6.4).addScaledVector(V(0.55, 0.17, 0.82).normalize(), 1.125)); hatch.lookAt(V(-3.6, 0.7, -6.4).addScaledVector(V(0.55, 0.17, 0.82).normalize(), 3)); g.add(hatch);
    const chuteTex = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#f0e8d8' : '#e86a2a'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); } });
    const drape = new THREE.Mesh(new THREE.PlaneGeometry(9, 6, 12, 8), new THREE.MeshLambertMaterial({ map: chuteTex, side: THREE.DoubleSide })); { const P = drape.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 0.9) * 0.6 + Math.cos(P.getY(i) * 1.3) * 0.5); } drape.geometry.computeVertexNormals(); drape.position.set(-7, 4.5, -9); drape.rotation.set(-0.8, 0.5, 0.2); g.add(drape);
    // the fire: the same campfire as Chapter 1 (stones, logs, embers, flames, sparks), and two logs to sit on
    k.cyl(0.18, 0.18, 1.6, 7, 0x4a3a2a, [FIRE.x - 1.1, 0.18, FIRE.z - 0.6], [0, 0.5, Math.PI / 2]);
    k.cyl(0.18, 0.18, 1.6, 7, 0x4a3a2a, [FIRE.x + 1.1, 0.18, FIRE.z - 0.5], [0, -0.4, Math.PI / 2]);
    g.add(k.mesh(FLAT));
    this.fire = campfire(g, FIRE.clone().setY(0.02), { size: 0.85 });
    // Leonov and Belyayev, sitting by the fire wrapped in the parachute's cloth
    this.leo2 = person(g, 'leonov', V(FIRE.x - 1.1, 0.0, FIRE.z - 0.75), 0.5); sit(this.leo2); this.leo2.look = FIRE.clone().setY(0.4);
    this.bel = person(g, 'belyayev', V(FIRE.x + 1.1, 0.0, FIRE.z - 0.7), -0.4); sit(this.bel); this.bel.look = FIRE.clone().setY(0.4);
    this.people.push(this.leo2, this.bel);
    // the wolves: a pair of eyes here and there between the trees, and one wolf you can just make out
    this.eyes = glowPoints(12, { sizeScale: 26 }); g.add(this.eyes);
    this.eyeSpots = [V(-14, 0.6, -18), V(-11, 0.6, -20), V(12, 0.55, -16), V(16, 0.6, -22), V(4, 0.6, -26), V(-20, 0.6, -10)];
    { const U = this.eyes.userData; this.eyeSpots.forEach((p, i) => { for (const s of [-1, 1]) { const j = i * 2 + (s > 0); U.pos.set([p.x + s * 0.08, p.y, p.z], j * 3); U.size[j] = 1.8; } }); U.commit(); }
    this.wolf = animal(g, 'wolf', V(9, 0, -14), -2.5, { scale: 1.0 }); this.wolf.mode = 'idle';
    this.people.push(this.wolf);
    // the rescuers: two men on skis coming out of the trees with lanterns (s.rescue)
    this.skiers = [['soviet_worker', V(16.4, 0, -29), V(2.4, 0, -4.9)], ['soviet_officer', V(18, 0, -31.5), V(3.5, 0, -6.2)]].map(([w, from, to]) => {
      const P = person(g, w, from, -1.6); P.g.visible = false; P.from = from; P.to = to;
      const sk = new Kit(); for (const sx of [-1, 1]) { sk.box(0.09, 0.02, 1.9, 0x8a5a2a, [sx * 0.13, 0.02, 0.15]); sk.box(0.09, 0.02, 0.2, 0x8a5a2a, [sx * 0.13, 0.06, 1.17], [-0.5, 0, 0]); }
      P.g.add(sk.mesh(FLAT));
      P.lantern = glowSprite(0xffc070, 1.1, 0); g.add(P.lantern);
      return P; });
    this.people.push(...this.skiers);
    this.addScene('forest', { group: g, bounds: 1.5, place: { lat: 59.6, year: 1965, sunLon: 358 }, amb: 0.25, fogFar: 260,
      sky: () => { this.G.sky.set(340, -30); this.G.sky.setMoon(120, 30, 1, 0.3); this.lamp.position.copy(FIRE).setY(1.0); this.lamp.color.setHex(0xff9a50); this.lamp.intensity = 3.0; this.lamp.distance = 16; },
      exit: () => { this.lamp.color.setHex(0xfff0dc); this.lamp2.intensity = 0; this.lamp2.color.setHex(0xfff0dc); },
      update: (dt, t) => {
        this.fire.update(dt, t); this.lamp.intensity = 2.2 + this.fire.flicker * 1.4;
        const E = this.eyes.userData, on = this.s.wolves ? 1 : 0;
        this.eyeSpots.forEach((p, i) => { const blink = Math.sin(t * 0.7 + i * 2.1) > -0.85 ? 1 : 0, k = on * blink * (0.5 + 0.5 * Math.sin(t * 0.3 + i)); for (const s of [0, 1]) E.col.set([k * 0.9, k * 0.8, k * 0.3], (i * 2 + s) * 3); });
        E.commit();
        this.wolf.g.visible = !!this.s.wolves && !this.s.rescue;
        // the rescue: the skiers come in to the fire; the two cosmonauts stand up and wave them in
        if (this.s.rescue) {
          let there = true;
          this.skiers.forEach((P) => { P.g.visible = true; P.pose = 'walk'; const done = walkToward(P, P.to.x, P.to.z, dt * this.F, { speed: 2.2, stop: 0.2 }); if (done) { P.pose = 'wave'; P.look = FIRE.clone().setY(1.5); P.g.rotation.y = Math.atan2(FIRE.x - P.g.position.x, FIRE.z - P.g.position.z); } else there = false;
            P.lantern.position.copy(P.g.position).add(V(0.3, 1.0, 0)); P.lantern.material.opacity = 0.75 + Math.sin(t * 9) * 0.05; });
          { const L = this.skiers[0].lantern.position; this.lamp2.position.copy(L); this.lamp2.color.setHex(0xffc070); this.lamp2.intensity = 2.2; this.lamp2.distance = 9; }
          if (this.s.rescue === 1) { this.s.rescue = 2; for (const P of [this.leo2, this.bel]) { sit(P, false); P.g.position.y = 0; P.g.position.z -= 0.6; P.pose = 'wave'; P.look = V(10, 1.6, -17); P.g.rotation.y = Math.atan2(10 - P.g.position.x, -17 - P.g.position.z); } }
          if (there && this.s.rescue === 2) { this.s.rescue = 3; for (const P of [this.leo2, this.bel]) P.pose = 'cheer'; }
        }
        if (this.s.wolves && Math.random() < dt * 0.08) howl(this.G, this.root.localToWorld(V((Math.random() - 0.5) * 60, 2, -30 - Math.random() * 20)), 0.08, 380 + Math.random() * 80);
      } });
  }

  // ---------- 7. Leonov's drawing ----------
  buildEasel() {
    const R = room(5, 5, 3, { floor: surfMat('boards', '#8a6a48'), wall: surfMat('wallpaper', '#d8d0b8'), ceil: surfMat('plaster', '#ece8dc'), windows: [{ side: 'w', at: 0, y: 0.9, w: 1.4, h: 1.6 }], skirt: 0x4a3a2a });
    const g = R.group, k = new Kit();
    for (const [x, z] of [[-0.35, 0.2], [0.35, 0.2], [0, -0.25]]) k.cyl(0.02, 0.025, 1.9, 5, 0x6a4a2a, [x, 0.9, z - 1.0], [z < 0 ? -0.2 : 0.1, 0, x * 0.3]);
    k.box(0.9, 0.04, 0.08, 0x6a4a2a, [0, 0.82, -0.75]);
    table(k, 1.4, -1.2, 0, { w: 0.9, d: 0.6 }); for (let i = 0; i < 12; i++) k.cyl(0.006, 0.006, 0.17, 5, [0xc83a2a, 0xe8a030, 0x3a6ac8, 0x2a8a4a, 0x1a1a1a, 0xe8d040][i % 6], [1.2 + (i % 6) * 0.06, 0.765, -1.25 + Math.floor(i / 6) * 0.1], [0, 0, Math.PI / 2]);
    chair(k, 0.6, -0.4, Math.PI * 0.85, {});
    g.add(k.mesh(FLAT));
    outlook(g, { w: 5, d: 5 }, 'w', 'russia', { floor: 9, seed: 9 });
    { const RM = { w: 5, d: 5 }, dk = new Kit();
      // Leonov's own paintings on the walls, a bookshelf, a rug, a jar of brushes
      [['n', -1.7, 1.9, 0.7, 0.5, '#c06030'], ['n', 1.75, 2.05, 0.6, 0.45, '#3060c0'], ['e', -1.3, 1.7, 0.9, 0.65, null], ['s', 1.2, 1.7, 1.0, 0.7, '#8040a0'], ['s', -0.9, 1.85, 0.6, 0.45, '#30a080'], ['w', 1.75, 1.7, 0.5, 0.65, '#c0a030']].forEach(([side, at, y, w, h, hue]) => {
        const P = picture(w, h, (c, W, H) => { drawSunrise(c, W, H, 1); if (hue) { c.globalCompositeOperation = 'hue'; c.fillStyle = hue; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; } }, { frame: 0x6a4a2a, px: 256 }); hang(g, P, RM, side, at, y, 0.1); });
      shelf(dk, 2.3, 1.3, -Math.PI / 2, { w: 1.4, h: 1.9, seed: 11 }); rug(dk, 0, 0.2, 0, { w: 2.6, d: 2.0, col: 0x3a4a6a });
      dk.cyl(0.05, 0.045, 0.14, 8, 0x8ab0c0, [1.75, 0.82, -1.05]); for (let i = 0; i < 6; i++) dk.cyl(0.005, 0.005, 0.26, 4, 0x8a6a3a, [1.75 + Math.cos(i) * 0.02, 0.93, -1.05 + Math.sin(i) * 0.02], [Math.cos(i) * 0.2, 0, Math.sin(i) * 0.2]);
      for (let i = 0; i < 3; i++) dk.box(0.7 - i * 0.1, 0.9 - i * 0.12, 0.03, [0xe8e4d8, 0xd8d0c0, 0xc8c0a8][i], [-2.2 + i * 0.06, 0.48 - i * 0.05, 1.8 - i * 0.12], [0, Math.PI / 2, 0.14]);   // canvases stacked against the wall
      g.add(dk.mesh(FLAT)); }
    // Leonov himself, at home in his jumper, sitting at the easel with a pencil
    this.leoHome = person(g, 'leonov_home', V(0.6, 0.3, -0.4), Math.PI * 0.85); sit(this.leoHome); this.leoHome.pose = 'work'; this.leoHome.look = V(0, 1.25, -0.82); this.people.push(this.leoHome);
    this.drawTex = canvasTex(1024, 768, (c, w, h) => drawSunrise(c, w, h, 0));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.72), new THREE.MeshLambertMaterial({ map: this.drawTex })); pic.position.set(0, 1.25, -0.82); pic.rotation.x = -0.12; g.add(pic);
    this.addScene('easel', { group: g, bounds: 0.8, indoors: true, place: { lat: 55.8, year: 1966, sunLon: 120 }, amb: 0.05, fogFar: 200,
      sky: () => { this.G.sky.set(260, 20); this.dim(0.9, 0.9); this.lamp.position.set(0, 2.6, 0); this.lamp.intensity = 1.2; this.lamp.distance = 7; },
      update: (dt, t) => {
        if (this.s.drawing) { this.drawK = Math.min(1, (this.drawK || 0) + dt * 0.12 * this.F); this.drawAcc = (this.drawAcc || 0) + dt; if (this.drawAcc > 0.15) { this.drawAcc = 0; drawSunrise(this.drawTex.image.getContext('2d'), 1024, 768, this.drawK); this.drawTex.needsUpdate = true; } }
      } });
  }

  beds() { return [
    { kind: 'room', vol: 0.12, on: (ch) => ch.cur === 'mill' },
    { kind: 'leaves', at: V(0, 600, 0), vol: 0.1, ref: 40, wide: true, on: (ch) => ch.cur === 'jump' },
    { kind: 'vent', at: V(0, 1.6, 0), vol: 0.06, ref: 3, on: (ch) => ch.cur === 'cabin' },
    { kind: 'room', vol: 0.07, on: (ch) => ch.cur === 'office' || ch.cur === 'easel' },
    { kind: 'fire', at: FIRE, vol: 0.2, ref: 3, on: (ch) => ch.cur === 'forest' },
    { kind: 'leaves', at: V(0, 4, -20), vol: 0.06, ref: 30, wide: true, on: (ch) => ch.cur === 'forest' },
  ]; }

  // ---------- The story ----------
  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    // 1. The mill, then the jump
    await this.go(D, 'mill', yawTo(282), 0.1, { x: 1.7, z: 2.6 });
    s.guide = [-1.6, 2.7, 4.2];
    const l1 = D.sayAsync('ch18_01');
    await D.cue('And on weekends');
    this.jumpT = 0; this.jumpPh = 1; this.popped = this.touched = 0;
    await this.go(D, 'jump', yawTo(330), 0.8, { x: 0, z: 0 });
    s.guide = [4.5, SKY_Y + 2.2, -5]; whoosh(G, 6, 0.22);
    await l1;
    const l2 = D.sayAsync('ch18_02');
    await D.until(() => this.jumpT > 13.5);
    // down in the meadow: she lands in front of you, rolls, and is up again
    this.jumpPh = 2; this.jumpT = 0;
    await this.go(D, 'jump', yawTo(348), 0.6, { x: 0, z: 0 });
    s.guide = [3.2, 1.9, -5];
    await l2;
    await D.until(() => this.jumpT > 8.5);
    // 2. Vostok 6: up the tower at Baikonur, a wave, in through the hatch, and it is bolted shut behind her
    this.T.use('vostok6');
    await this.go(D, 'tower', yawTo(this.T.YAW), 1.0, this.T.YOU);
    s.guide = [3.4, DECK + 2.6, -1.4];
    const l3 = D.sayAsync('ch18_03');
    await this.T.play(D); await l3;
    await this.go(D, 'cabin', 0, 1.0, { x: 0, z: 0 });
    s.guide = this.C.group.localToWorld(V(-1.0, 1.9, -1.4)).toArray(); this.vClock = 0;
    staticBurst(G, 0.3, 0.12);
    await D.say('ch18_04');
    await D.say('ch18_05');
    await D.say('ch18_06');
    await D.say('ch18_07');
    // 3. Korolev's office
    await this.go(D, 'office', 0, 1.0, { x: 0.5, z: 1.8 });
    s.guide = [-2.0, 2.2, 0.4]; s.korolev = 1;
    await D.say('ch18_08');
    s.korolev = 3;
    await D.say('ch18_09');
    // 3b. Voskhod 2: Belyayev and Leonov board
    this.T.use('voskhod2');
    await this.go(D, 'tower', yawTo(this.T.YAW), 1.0, this.T.YOU);
    s.guide = [3.4, DECK + 2.6, -1.4];
    await this.T.play(D);
    // 4. The spacewalk
    s.out = 0; s.puff = 0; s.valve = 0; s.back = 0; s.hatch = 0; s.turn = 0; this.outK = 0; this.backK = 0; this.turnK = 0; this.backGoal = 1;
    await this.go(D, 'walk', 0, 1.2, { x: 0, z: 0 });
    s.guide = [-3.5, 2.6, -4];
    await D.say('ch18_10');
    const l11 = D.sayAsync('ch18_11');   // the music begins here
    await D.cue('The outer hatch');
    await this.ask(D, 'hatch', { hint: this.hatchIt.hint, deskHint: this.hatchIt.deskHint, after: 0.2, timeout: 20 });   // Adults turn the wheel; for Kids it opens by itself
    s.hatch = 1; clank(G, this.root.localToWorld(SHIP.clone()), 0.15);
    await D.cue('pushes off'); await D.until(() => this.lid.rotation.x < -1.6, fast ? 0.5 : 4); s.out = 1;
    await l11;
    breath(G, 0.06, 3.6);
    heartbeat(G, 0.18);
    await D.say('ch18_12');
    await D.say('ch18_13');
    s.puff = 1;
    await D.say('ch18_14');
    breath(G, 0.08, 3.2);
    await D.say('ch18_15');
    if (!D.kids) {
      await D.say('ch18_16');
      await this.ask(D, 'valve', { hint: this.valveIt.hint, deskHint: this.valveIt.deskHint, after: 1, timeout: 18 });
    }
    s.valve = 1; hiss(G, null, 0.2, 2.5);
    const l17 = D.sayAsync('ch18_17');
    await D.wait(fast ? 0.5 : 3);
    // home along the tether: Adults haul themselves in, three pulls; Kids are drawn in
    this.backGoal = D.kids ? 1 : 0; s.back = 1;
    if (!D.kids) for (let i = 1; i <= 3; i++) { await this.ask(D, 'pull', { hint: i === 1 ? this.pullIt.hint : '', deskHint: i === 1 ? this.pullIt.deskHint : '', after: 1, timeout: 14 }); this.backGoal = i / 3; await D.until(() => this.backK >= this.backGoal - 0.02, fast ? 0.5 : 5); }
    this.backGoal = 1;
    await l17; await D.until(() => this.backK >= 1, fast ? 1 : 10);
    // round in the tube, and the hatch pulled shut behind you
    s.turn = 1; await D.until(() => this.turnK >= 1, fast ? 0.5 : 5);
    await this.ask(D, 'shut', { hint: this.shutIt.hint, deskHint: this.shutIt.deskHint, after: 0.6, timeout: 18 });
    s.hatch = 0; await D.until(() => this.lid.rotation.x > -0.08, fast ? 0.5 : 5); clank(G, null, 0.4); await D.wait(fast ? 0.2 : 1.2);
    // 5a. The landing, far off course: down through the trees, the hatch blown, the two men out in the snow
    this.landT = 0; this.thumped = 0; s.land = 0; this.lidK = 0; this.outT = 0;
    await this.go(D, 'landing', yawTo(bearing(this.landC.x, this.landC.z)), 1.2, { x: 0, z: 0 });
    s.guide = [3.4, 2.6, -3.5]; whoosh(G, 6, 0.12);
    await D.say('ch18_18');
    await D.until(() => this.thumped, fast ? 1 : 8);
    await D.wait(fast ? 0.2 : 1.6); bang(G, null, 0.3); s.land = 1;
    await D.until(() => s.land >= 2, fast ? 2 : 16);
    await D.wait(fast ? 0.2 : 2);
    // 5. Night in the snowy forest
    await this.go(D, 'forest', 0, 1.2, { x: 0, z: 0 });
    s.guide = [3, 2.4, -2.5];
    s.wolves = 1; howl(G, this.root.localToWorld(V(-20, 2, -30)), 0.1);
    const l19 = D.sayAsync('ch18_19');
    await D.cue('until rescuers'); s.rescue = 1; s.guide = [-3, 2.4, -3.5];
    await l19;
    await D.until(() => s.rescue === 3, fast ? 2 : 16);
    await D.wait(fast ? 0.3 : 2.5);
    // 6. The drawing
    await this.go(D, 'easel', 0, 1.0, { x: -0.3, z: 0.9 });
    s.guide = [-1.6, 2.0, -0.6]; s.drawing = 1;
    await D.say('ch18_20');
    await D.until(() => (this.drawK || 0) >= 1, fast ? 1 : 6);
    await D.wait(fast ? 0.3 : 2.5);
  }

  dispose() { this.SP?.dispose(); this.SP2?.dispose(); super.dispose(); }
}

// Leonov's drawing of the sunrise from orbit, in coloured pencil: it fills in as he draws (k 0..1)
function drawSunrise(c, w, h, k) {
  c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h);
  const r = rng(8);
  const strokes = (n, col, fn) => { c.strokeStyle = col; c.lineWidth = 3; c.globalAlpha = 0.5; for (let i = 0; i < n; i++) { const [x0, y0, x1, y1] = fn(r()); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.globalAlpha = 1; };
  // the black sky (hatched), the curve of the Earth, the bands of the dawn, the Sun's star
  const cy = h * 1.55, R = h * 1.1;
  if (k > 0) strokes(Math.floor(900 * clamp01(k * 2.2)), '#1a1a2a', (u) => { const x = u * w, y = r() * h * 0.6; return [x, y, x + 30, y - 18]; });
  if (k > 0.25) { for (let b = 0; b < 5; b++) { const kk = clamp01((k - 0.25 - b * 0.06) * 4); if (kk <= 0) continue; c.strokeStyle = ['#c83a2a', '#e86a2a', '#e8b030', '#5ab0d8', '#2a6ac8'][b]; c.lineWidth = 16; c.globalAlpha = 0.6; c.beginPath(); c.arc(w / 2, cy, R + 40 - b * 14, Math.PI * 1.18, Math.PI * (1.18 + 0.64 * kk)); c.stroke(); c.globalAlpha = 1; } }
  if (k > 0.55) { c.globalAlpha = clamp01((k - 0.55) * 3); c.fillStyle = '#2a5a9a'; c.beginPath(); c.arc(w / 2, cy, R - 30, 0, 7); c.fill(); c.fillStyle = 'rgba(240,240,240,0.5)'; for (let i = 0; i < 18; i++) { c.beginPath(); c.ellipse(w * (0.1 + r() * 0.8), h * (0.72 + r() * 0.25), 50 + r() * 60, 10, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
  if (k > 0.75) { const a = clamp01((k - 0.75) * 4); c.globalAlpha = a; const sx = w * 0.62, sy = h * 0.47; c.fillStyle = '#fff8d0'; c.beginPath(); c.arc(sx, sy, 22, 0, 7); c.fill(); c.strokeStyle = '#e8c040'; c.lineWidth = 4; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.28; c.beginPath(); c.moveTo(sx + Math.cos(an) * 30, sy + Math.sin(an) * 30); c.lineTo(sx + Math.cos(an) * (60 + (i % 2) * 40), sy + Math.sin(an) * (60 + (i % 2) * 40)); c.stroke(); } c.globalAlpha = 1; }
  if (k >= 1) { c.fillStyle = '#3a3a5a'; c.font = 'italic 28px Georgia, serif'; c.fillText('А. Леонов', w - 200, h - 30); }
}
