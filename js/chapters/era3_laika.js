// Era 3, Chapter 1 (n 15): First Travellers, 1957 to 1961.
//
// 1. A walled training yard in Moscow, autumn 1957: birches dropping yellow leaves, kennels, the
//    institute behind. Laika sits by the little cabin she trains in; Oleg Gazenko praises her.
//    Korolev strides in through the gate: four weeks to build Sputnik 2.
// 2. Doctor Yazdovsky's flat, the evening before: lamplight, a rug, his two children playing with
//    Laika. (Adults: pat her and she wriggles happily.)
// 3. Baikonur at dawn, 3 November 1957: the R-7 lifts off with its first passenger, seen from a
//    kilometre away. Then quiet: Sputnik 2 above the Earth at sunrise while Astra says, gently,
//    what happened (Kids and Adults each have their own line: no suffering on screen).
// 4. Von Braun's office in Huntsville, Alabama: "Ninety days, they gave us."
// 5. Cape Canaveral, night of 31 January 1958: the Juno I in its searchlights, the tub of little
//    rockets on top spinning up; liftoff; Explorer 1 in orbit and the radiation belts it found,
//    glowing round the Earth.
// 6. The press room in Washington, after midnight: Pickering, Van Allen and von Braun lift a
//    full-size Explorer over their heads in the flashbulbs. (Adults: lift it up with them.)
// 7. August 1960: Belka and Strelka circle the Earth for a day. Wow: their capsule drifts down
//    under a striped parachute into the sunrise over the steppe (music), and out they come.
// 8. January 1961, the Atlantic: Ham the chimpanzee on the deck of the recovery ship beside his
//    Mercury capsule. (Adults: hand him an apple.) "Next, a person." The journal page.
import * as THREE from 'three';
import { shipPiece } from '../era3/ships.js';
import { Kit, FLAT, segs } from '../kit.js';
import { Chapter3, D2R, yawTo, bearing, label, Journal } from '../era3/base.js';
import { person, makeFolk, animal, sit, Crowd, rows } from '../era3/folk.js';
import { loadAll, loadE3, copy, scaled, Rocket } from '../era3/craft.js';
import { Puffs, envMap, setEnv, roar, flashPop, applause, wave, siren, beep, click, clank, hiss } from '../era3/fx.js';
import { dogShip, hamCapsule, orbitPath, countClock, aimTwo, VOSTOK } from '../era3/travellers.js';
import { chute as redChute } from '../era3/a13.js';
import { capeDressing } from '../era3/places.js';
import { walkToward } from '../people.js';
import { earthSpace, groundPlane, sea } from '../era3/worlds.js';
import { room, surfMat, quad, desk, chair, armchair, sofa, table, shelf, rug, lampStand, deskLamp, curtains, picture, wall, floodTower, birch, shadeHex, rot, lattice } from '../era3/sets.js';
import { glowSprite, glowPoints, textSprite, shimmer, whoosh, awe } from '../wow/fx.js';
import { loadProps } from '../props.js';
import { texSolid } from '../surfaces.js';
import { vbOffice } from '../era3/places.js';
import { INK } from '../era2/common.js';
import { canvasTex, clamp, lerp, damp } from '../util.js';
import { rng, noise2 } from '../shapes.js';
import { grove } from '../trees.js';
import { holdProp } from '../people.js';
import { wallArt, hang } from '../era3/dressing.js';
const LIFT_Y = 2.5;   // the Explorer held over three heads on the press-room stage

const M = await loadAll(['../r7', 'craft/sputnik2', 'craft/juno1', 'craft/explorer1', 'craft/vostok', 'craft/mercury', 'craft/mercury_redstone']);
const R7 = scaled(M.r7, 30.5);
const PROPS = await loadProps(['samovar', 'soviet_truck', 'film_camera_tripod', 'bookcase', 'tiled_stove']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const _c = new THREE.Vector3(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), WIN_N = new THREE.Vector3(0, Math.sin(Math.atan(0.535 / 1.75)), Math.cos(Math.atan(0.535 / 1.75)));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const R7_AT = V(0, 0, -280);     // the R-7 on its pad, from where you watch at dawn
const JUNO_AT = V(-10, 0, -78);  // the Juno I at Launch Complex 26, from the blockhouse
const CHUTE0 = V(40, 420, -140); // where Belka and Strelka's capsule comes into view
const LAND = V(14, 0, -42);      // and where it lands
const CLOSE = V(13.4, 0, -37.9); // where you stand to watch the hatch come off
const HAM_AT = V(0, 0, -58);     // Ham's Mercury-Redstone on its pad
const MAST = V(-7, 0, -8), REACH = 4.7, CRADLE = V(-3.8, 0, -4.6), HAM_SEAT = V(-1.5, 0.7, -2.3);   // on the recovery ship
const SEA_ANG = Math.atan2(-4.5, 1.35), DECK_ANG = Math.atan2(CRADLE.x - MAST.x, CRADLE.z - MAST.z), HATCH_YAW = -0.83, HAM_YAW = Math.atan2(0.4 - HAM_SEAT.x, -HAM_SEAT.z);
const SPLASH0 = V(-52, 70, -34), SPLASH = V(-40, -5.3, -24);   // where Ham's capsule comes down in the sea
const YUP = V(0, 1, 0), YDOWN = V(0, -1, 0), ZF = V(0, 0, 1);

export default class Laika extends Chapter3 {
  constructor(G) {
    super(G, 15);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    this.s.chute = 0; this.s.rec = 0; this.s.sea = 0; this.s.orb = null; this.s.lift = 0; this.s.pat = 0; this.s.apple = 0; this.s.belts = 0; this.s.gate = 0;
    this.buildYard(); this.buildHome(); this.buildPad(); this.buildOrbit(); this.buildOffice();
    this.buildCape(); this.buildBelts(); this.buildPress(); this.buildField(); this.buildHamPad(); this.buildShip();
    this.journal = new Journal(this, drawJournal);
  }

  // ---------- 1. The training yard, Moscow ----------
  buildYard() {
    const g = new THREE.Group(), k = new Kit();
    // packed earth and tired grass, wet in places, yellow leaves everywhere
    const N = noise2(15), N2 = noise2(16);
    g.add(groundPlane({ size: 400, seg: 90, h: (x, z) => (Math.abs(x) < 10 && z > -11 && z < 7 ? 0 : (N(x / 30, z / 30) - 0.5) * 0.6), color: (x, z, c) => { const m = N2(x / 3, z / 3); c.setRGB(0.36 + m * 0.1, 0.32 + m * 0.08, 0.2); if (Math.abs(x) < 9 && z > -10 && z < 6) c.lerp(new THREE.Color(0x5a4a38), 0.6 * N(x / 4, z / 4)); } }));
    // the walls of the yard: brick, with a gate on the east side
    for (const [a, b] of [[[-9, 6], [9, 6]], [[-9, -10], [-9, 6]], [[9, 6], [9, -2.6]], [[9, -5.4], [9, -10]]]) g.add(wall(a, b, 2.6, { kind: 'brick' }));
    // the gate: two iron leaves standing open
    for (const s of [-1, 1]) { const z0 = -4 + s * 1.4; for (let i = 0; i < 9; i++) k.box(0.03, 2.1, 0.03, 0x2a2c2e, [9 + s * 0 + 0.1 + i * 0.15 * 0.7, 1.05, z0 - s * (i * 0.15 * 0.7)], [0, 0, 0]); k.box(1.0, 0.05, 0.04, 0x2a2c2e, [9.45, 2.05, z0 - s * 0.45], [0, -s * Math.PI / 4, 0]); k.box(0.3, 2.9, 0.3, 0x7a3a2a, [9, 1.45, -4 + s * 1.55]); }
    // the institute: three floors of ochre stucco with white window frames, behind the north wall
    const fac = canvasTex(1024, 512, (c, w, h) => {
      c.fillStyle = '#c8a46a'; c.fillRect(0, 0, w, h); const r = rng(4);
      for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(80,60,30,${r() * 0.05})`; c.fillRect(r() * w, r() * h, 4, 4); }
      c.fillStyle = '#e8e0cc'; c.fillRect(0, h - 40, w, 10); c.fillRect(0, h * 0.34, w, 8); c.fillRect(0, h * 0.67, w, 8); c.fillRect(0, 0, w, 24);
      for (let f = 0; f < 3; f++) for (let i = 0; i < 12; i++) { const x = 30 + i * 82, y = 40 + f * 158; c.fillStyle = '#f0ece0'; c.fillRect(x - 6, y - 6, 52, 102); c.fillStyle = r() < 0.2 ? '#d8c090' : '#3a4a58'; c.fillRect(x, y, 40, 90); c.fillStyle = '#f0ece0'; c.fillRect(x + 18, y, 4, 90); c.fillRect(x, y + 30, 40, 4); }
    });
    const inst = new THREE.Mesh(new THREE.BoxGeometry(40, 13, 12), [new THREE.MeshLambertMaterial({ color: 0xc8a46a }), new THREE.MeshLambertMaterial({ color: 0xc8a46a }), new THREE.MeshLambertMaterial({ color: 0x6a5a4a }), new THREE.MeshLambertMaterial({ color: 0xc8a46a }), new THREE.MeshLambertMaterial({ map: fac }), new THREE.MeshLambertMaterial({ color: 0xc8a46a })]);
    inst.position.set(0, 6.5, -17); g.add(inst);
    k.box(41, 0.6, 13, 0x6a6a68, [0, 13.2, -17]);   // a tin roof edge
    // kennels along the west wall: little wooden houses with pitched roofs and name boards
    for (let i = 0; i < 5; i++) {
      const z = -8 + i * 2.6, x = -7.8;
      k.box(1.1, 0.9, 1.2, 0x8a6a42, [x, 0.45, z]); k.box(0.9, 0.06, 1.4, 0x5a3a22, [x - 0.28, 1.0, z], [0, 0, 0.55]); k.box(0.9, 0.06, 1.4, 0x5a3a22, [x + 0.28, 1.0, z], [0, 0, -0.55]);
      k.box(0.02, 0.5, 0.42, 0x1a1410, [x + 0.56, 0.32, z]); k.box(0.02, 0.12, 0.4, 0xd8d0b8, [x + 0.57, 0.8, z]);
      k.cyl(0.14, 0.12, 0.08, 10, 0x8a8e92, [x + 0.9, 0.04, z + 0.3]);   // a water bowl
    }
    // the training table, with the little pressurised cabin she trains in (its round door open)
    k.box(1.6, 0.05, 0.9, 0x6a5a48, [0, 0.8, -2.4]); for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(0.06, 0.78, 0.06, 0x3a3a3a, [sx * 0.72, 0.39, -2.4 + sz * 0.38]);
    k.add(new THREE.CylinderGeometry(0.32, 0.32, 0.8, segs(20), 1, true), 0xb8bcc0, [0.35, 1.16, -2.4], [0, 0, Math.PI / 2]);
    k.add(new THREE.CircleGeometry(0.32, segs(20)), 0x9a9ea2, [-0.05, 1.16, -2.4], [0, -Math.PI / 2, 0]);
    k.add(new THREE.TorusGeometry(0.32, 0.025, 4, segs(20)), 0x6a6e72, [0.75, 1.16, -2.4], [0, Math.PI / 2, 0]);
    k.add(new THREE.CircleGeometry(0.3, segs(20)), 0x8a8e92, [0.95, 1.16, -2.15], [0, Math.PI / 2 + 0.9, 0]);   // the door, swung open
    k.box(0.5, 0.18, 0.3, 0x5a5e62, [0.35, 0.92, -2.4]);                                                         // the tray she sits on inside
    k.cyl(0.05, 0.05, 0.2, 8, 0x2a2a2a, [0.2, 1.48, -2.4]);
    // a clipboard and a stopwatch on the table, a stool, a bucket
    k.box(0.24, 0.01, 0.32, 0xc8b890, [-0.5, 0.83, -2.2]); k.cyl(0.03, 0.03, 0.015, 10, 0xd8d8d0, [-0.3, 0.83, -2.05]);
    k.cyl(0.18, 0.18, 0.04, 12, 0x5a3a22, [1.3, 0.5, -2.8]); for (let i = 0; i < 3; i++) { const a = i * 2.1; k.cyl(0.02, 0.02, 0.5, 4, 0x3a2a1a, [1.3 + Math.cos(a) * 0.12, 0.25, -2.8 + Math.sin(a) * 0.12]); }
    k.cyl(0.14, 0.11, 0.3, 10, 0x6a7a7a, [-1.2, 0.15, -3.0]);
    // birches round about, yellow with autumn
    const r = rng(41);
    { const spots = [[6.5, 3.8, 1.0], [-5.5, -8.6, 0.9]].map(([x, z, sc]) => ({ x, y: 0, z, s: sc, yaw: r() * 6 }));
      for (let i = 0; i < 14; i++) { let x, z; do { x = (r() - 0.5) * 60; z = -8 + (r() - 0.5) * 40; } while (Math.abs(x) < 11 && z > -12 && z < 8); spots.push({ x, y: 0, z, s: 0.8 + r() * 0.5, yaw: r() * 6 }); }
      g.add(grove('birch', spots, { seed: 41, detail: 'mid', variants: 5, height: 10, autumn: true, bare: 0.15, shadows: true }).group); }
    g.add(k.mesh(FLAT));
    // puddles that reflect the grey sky
    const pud = new THREE.MeshStandardMaterial({ color: 0x6a7480, roughness: 0.08, metalness: 0.6, envMap: envMap('day'), envMapIntensity: 0.5 });
    for (const [x, z, s] of [[2.6, 1.5, 1.2], [-3.4, -0.6, 0.8], [5.5, -6, 1.6]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(s, 16).rotateX(-Math.PI / 2), pud); p.position.set(x, 0.012, z); p.scale.z = 0.6; g.add(p); }
    // fallen leaves (one instanced mesh) and leaves drifting down
    const lg = new THREE.PlaneGeometry(0.07, 0.05).rotateX(-Math.PI / 2);
    const leaves = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 900);
    const c = new THREE.Color();
    for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 18, z = -10 + r() * 16; _m.compose(V(x, 0.006 + r() * 0.004, z), _q.setFromEuler(_e.set(0, r() * 6, 0)), V(1, 1, 1)); leaves.setMatrixAt(i, _m); leaves.setColorAt(i, c.setHSL(0.1 + r() * 0.04, 0.7, 0.35 + r() * 0.2)); }
    g.add(leaves);
    this.falling = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.05), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xd8a030 }), 60);
    this.fallSeeds = Array.from({ length: 60 }, () => ({ x: (r() - 0.5) * 16, z: -9 + r() * 14, y: r() * 9, sp: 0.4 + r() * 0.5, ph: r() * 6 }));
    g.add(this.falling);
    // the people
    this.laika = animal(g, 'laika', V(-0.45, 0.82, -2.45), 0.5);
    this.gazenko = person(g, 'gazenko', V(0.9, 0, -3.25), -0.35);
    this.korolev = person(g, 'korolev', V(13, 0, -4), -Math.PI / 2);
    // a lab assistant with a clipboard by the kennels
    this.assistant = makeFolk({ kind: 'labcoat', seed: 23, girl: true, coat: 0xe8e8e2, hair: 0x3a2a1a, height: 1.62 }); this.assistant.g.position.set(-6.2, 0, -3.5); this.assistant.g.rotation.y = Math.PI / 2 + 0.4; this.assistant.pose = 'write'; g.add(this.assistant.g);
    this.people.push(this.laika, this.gazenko, this.korolev, this.assistant);
    this.addScene('yard', { group: g, bounds: 3, place: { lat: 55.7, year: 1957, sunLon: 218 }, amb: 0.4, fogFar: 700, mist: 0.12,
      sky: () => { this.G.sky.set(200, 11); this.dim(0.75, 1.1); },
      update: (dt, t) => this.yardUpdate(dt, t) });
  }
  yardUpdate(dt, t) {
    const s = this.s;
    // leaves drifting down, rocking as they fall
    this.fallSeeds.forEach((f, i) => {
      f.y -= f.sp * dt; if (f.y < 0.02) { f.y = 8 + Math.random() * 3; }
      const x = f.x + Math.sin(t * 0.8 + f.ph) * 0.6, z = f.z + Math.cos(t * 0.6 + f.ph) * 0.4;
      _m.compose(_a.set(x, f.y, z), _q.setFromEuler(_e.set(Math.sin(t * 3 + f.ph) * 0.9, t + f.ph, Math.cos(t * 2.3 + f.ph) * 0.7)), _b.set(1, 1, 1)); this.falling.setMatrixAt(i, _m);
    });
    this.falling.instanceMatrix.needsUpdate = true;
    // Korolev comes in through the gate and over to the table
    const K = this.korolev;
    if (s.gate === 1) { K.pose = 'walk'; const d = _a.set(2.3 - K.g.position.x, 0, -1.6 - K.g.position.z); const L = d.length(); if (L > 0.1) { K.g.position.addScaledVector(d.normalize(), Math.min(L, 1.25 * dt)); K.g.rotation.y = Math.atan2(d.x, d.z); } else { s.gate = 2; K.pose = 'idle'; } }
    if (s.gate >= 2) K.g.rotation.y = damp(K.g.rotation.y, -2.3, 3, dt);
    K.look = s.gate ? V(0, 1.5, 0) : null;
    this.gazenko.look = s.gaz ? this.laika.g.getWorldPosition(new THREE.Vector3()) : V(0, 1.6, 0);
    this.laika.mode = s.gaz === 2 ? 'wag' : 'idle';
  }

  // ---------- 2. Yazdovsky's flat, the evening before ----------
  buildHome() {
    const R = room(5.2, 4.4, 2.9, { floor: surfMat('parquet'), wall: surfMat('wallpaper', '#b8a878'), windows: [{ side: 'w', at: -0.6, y: 0.85, w: 1.3, h: 1.5 }], doors: [{ side: 's', at: 1.8, w: 0.9, h: 2.1 }], skirt: 0x4a3020 });
    const g = R.group, k = new Kit();
    rug(k, 0, -0.5, 0, { w: 2.6, d: 1.8, col: 0x7a2420, border: 0xc89a50 });
    sofa(k, -0.2, -1.85, 0, { col: 0x4a5a42, w: 1.9 });
    armchair(k, 1.85, -0.9, -1.25, { col: 0x6a3a2a });
    // the door to the hall, shut: panelled wood, a brass handle
    k.box(0.9, 2.1, 0.06, 0x5a3a22, [-1.8, 1.05, 2.2]); for (const y of [0.55, 1.5]) k.box(0.62, y < 1 ? 0.7 : 0.85, 0.02, 0x4a2e1a, [-1.8, y, 2.16]); k.cyl(0.02, 0.02, 0.1, 8, 0xc8a040, [-1.48, 1.02, 2.14], [Math.PI / 2, 0, 0]);
    table(k, 1.6, 1.3, 0.2, { w: 1.0, d: 0.7, cloth: 0xe8dcc8 });
    for (const [x, z, y] of [[1.15, 1.6, 0.1], [2.1, 1.1, -2.9]]) chair(k, x, z, y, {});
    shelf(k, -2.3, 1.2, Math.PI / 2, { w: 1.1, h: 1.9, seed: 7 });
    const lp = lampStand(k, -2.1, -1.7, { h: 1.55, shade: 0xe8b870 });
    curtains(k, R.windows[0], { col: 0x8a5a3a });
    // a clock and a picture on the wall, a radio set on a side table
    k.box(0.5, 0.6, 0.3, 0x5a3a22, [-2.35, 0.3, -0.2]);
    g.add(k.mesh(FLAT));
    const clock = picture(0.32, 0.32, (c, w, h) => { c.fillStyle = '#f0e8d0'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.46, 0, 7); c.fill(); c.strokeStyle = '#2a2a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h * 0.2); c.moveTo(w / 2, h / 2); c.lineTo(w * 0.72, h * 0.55); c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; c.fillRect(w / 2 + Math.cos(a) * w * 0.4 - 2, h / 2 + Math.sin(a) * h * 0.4 - 2, 4, 4); } }, { frame: 0x5a3a22 });
    clock.position.set(0.6, 2.1, -2.18); g.add(clock);
    const pic = picture(0.7, 0.5, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ab8d0'); gr.addColorStop(0.6, '#e8d8b0'); gr.addColorStop(0.62, '#6a8a4a'); gr.addColorStop(1, '#4a6a3a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#e8e4dc'; for (let i = 0; i < 6; i++) c.fillRect(30 + i * 36, h * 0.3, 5, h * 0.35); c.fillStyle = '#c8a030'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(32 + i * 36, h * 0.3, 16, 0, 7); c.fill(); } });
    pic.position.set(-0.4, 1.75, -2.18); g.add(pic);
    if (PROPS.has('samovar')) { const P = PROPS.fresh(); P.add('samovar', 1.55, 0.77, 1.35, 0.4, { h: 0.45 }); g.add(P.build()); }
    // outside the window: Moscow at dusk, rows of flats with lit windows, the sky going violet
    const out = new THREE.Group(); g.add(out);
    const fac = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#3a3a42'; c.fillRect(0, 0, w, h); const r = rng(8); for (let y = 0; y < 10; y++) for (let x = 0; x < 12; x++) { c.fillStyle = r() < 0.45 ? `rgb(255,${190 + r() * 40 | 0},${110 + r() * 40 | 0})` : '#1a1c22'; c.fillRect(10 + x * 41, 14 + y * 49, 22, 30); } });
    const facM = new THREE.MeshBasicMaterial({ map: fac, color: 0xb8b0a8 });
    for (const [x, z, w, h] of [[-26, -8, 20, 24], [-34, 14, 26, 30], [-22, 30, 16, 20], [-48, -20, 30, 36]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(6, h, w), facM); b.position.set(x, h / 2 - 6, z); out.add(b); }
    this.addScene('home', { group: g, bounds: 1.2, indoors: true, place: { lat: 55.7, year: 1957, sunLon: 220 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(235, -6); this.dim(0.15, 0.3); this.lamp.position.copy(lp); this.lamp.intensity = 2.2; this.lamp.distance = 9; this.lamp2.position.set(0.6, 2.6, 0); this.lamp2.intensity = 0.9; this.lamp2.distance = 8; },
      update: (dt, t) => this.homeUpdate(dt, t) });
    this.dog2 = animal(g, 'laika', V(0.1, 0, -0.5), Math.PI * 0.85);
    this.yaz = person(g, 'doctor_man', V(1.82, 0, -0.88), -1.25); sit(this.yaz);   // (the doctor, as a doctor: Meem read the uniformed Yazdovsky model as "the wrong character")   // in the armchair, turned to the children
    this.kid1 = makeFolk({ kind: 'kid', seed: 31, coat: 0x3a5a8a, height: 1.22, hair: 0x6a4a2a }); this.kid1.g.position.set(-0.75, 0, -0.85); this.kid1.g.rotation.y = 0.9; g.add(this.kid1.g);
    this.kid2 = makeFolk({ kind: 'dress', girl: true, seed: 33, coat: 0xb83a3a, height: 1.1, hair: 0xb88a4a }); this.kid2.g.position.set(0.85, 0, 0.0); this.kid2.g.rotation.y = -2.1; g.add(this.kid2.g);
    this.people.push(this.dog2, this.yaz, this.kid1, this.kid2);
    this.patIt = this.touchable('pat', () => this.dog2.g.getWorldPosition(_a).setY(0.4), { hint: 'Reach down and pat Laika (TRIGGER)', deskHint: 'Click Laika to pat her', r: 0.45 });
  }
  homeUpdate(dt, t) {
    const s = this.s, D = this.dog2;
    // Laika plays between the two children; a pat makes her wriggle
    if (s.pat === 2) { D.mode = 'wag'; D.to = null; }
    else if (!D.to && Math.sin(t * 1.1) > 0.6) D.to = (D.g.position.x < 0 ? V(0.45, 0, -0.45) : V(-0.35, 0, -0.7));
    else if (!D.to) D.mode = Math.sin(t * 1.3) > 0 ? 'wag' : 'idle';
    for (const K of [this.kid1, this.kid2]) { K.look = D.g.getWorldPosition(new THREE.Vector3()).setY(0.3); K.pose = Math.sin(t * 0.7 + K.phase) > 0.5 ? 'beckon' : 'idle'; }
    this.yaz.look = D.g.getWorldPosition(new THREE.Vector3());
  }

  // ---------- 3. Baikonur at dawn ----------
  buildPad() {
    const g = new THREE.Group(), k = new Kit();
    const N = noise2(51);
    g.add(groundPlane({ size: 6000, seg: 150, h: (x, z) => (N(x / 300, z / 300) - 0.5) * 6 * clamp01((Math.hypot(x, z - R7_AT.z) - 200) / 400) * clamp01((Math.hypot(x, z) - 40) / 200), color: (x, z, c) => { const m = N(x / 40, z / 40); c.setRGB(0.55 + m * 0.12, 0.48 + m * 0.1, 0.34); } }));
    // the pad: a concrete apron over the flame pit, the four arms that hold the rocket
    k.box(80, 0.4, 60, 0x9a968c, [R7_AT.x, 0.2, R7_AT.z]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; k.box(0.8, 9, 0.8, 0x6a6e66, [R7_AT.x + Math.cos(a) * 4.2, 4.5, R7_AT.z + Math.sin(a) * 4.2], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]); }
    // the service tower, already lowered, lying off to one side; buildings; floodlight towers
    k.box(4, 3, 50, 0x7a3a2a, [R7_AT.x + 30, 1.5, R7_AT.z + 10]);
    for (const [x, z, w, d, h] of [[-120, -600, 30, 14, 6], [140, -700, 20, 20, 9], [-60, -400, 12, 8, 4], [90, -350, 16, 10, 5]]) k.box(w, h, d, 0x9a9488, [x, h / 2, z]);
    for (const [x, z] of [[-60, -780], [60, -780], [0, -880]]) floodTower(k, R7_AT.x + x * 0.8, z, Math.atan2(R7_AT.x - x, R7_AT.z - z), 24);
    // your viewing spot: the observation post, a kilometre-style stand-off from the pad. A concrete terrace behind
    // a sandbag wall; a half-buried command bunker with a viewing slit and roof periscopes; a timber camera tower;
    // the tracking instruments the engineers watch through; a crew tent and stores behind.
    const c = new Kit(), R = rng(151);
    c.box(15, 0.16, 9, 0xa29e94, [0, 0.02, 1.2]);                                   // the terrace
    for (let i = -3; i <= 3; i++) k.box(0.03, 0.012, 9, 0x6e6a62, [i * 2.14, 0.105, 1.2]);   // its slab joints
    for (let j = -1; j <= 2; j++) k.box(15, 0.012, 0.03, 0x6e6a62, [0, 0.105, j * 2.25 - 0.4]);
    // the sandbag wall along the front (low enough to see over from a chair), with a gap to walk out by
    for (let row = 0; row < 3; row++) for (let i = 0; i < 23; i++) {
      const x = -7.2 + i * 0.64 + (row % 2) * 0.32; if (x > 5.0 && x < 6.3) continue;
      k.ball(0.3, 1, shadeHex(0x9a8a62, 0.88 + R() * 0.24), [x, 0.2 + row * 0.2, -3.25 + (R() - 0.5) * 0.06], [0, (R() - 0.5) * 0.3, 0], [1.08, 0.36, 0.62]);
    }
    // the command bunker, left: thick concrete, earth banked against it, a slit that looks at the pad
    const BX = -10.2, BZ = 0.6;
    c.box(5.6, 2.5, 6.4, 0xa09c92, [BX, 1.25, BZ]); c.box(6.2, 0.34, 7.0, 0x8e8a80, [BX, 2.62, BZ]);
    k.box(4.0, 0.34, 0.2, 0x0c0c0e, [BX, 1.62, BZ - 3.16]); c.box(4.6, 0.16, 0.7, 0x8e8a80, [BX, 1.9, BZ - 3.4]); c.box(4.6, 0.14, 0.5, 0x8e8a80, [BX, 1.36, BZ - 3.35]);
    k.box(0.1, 1.95, 0.95, 0x3e4a42, [BX + 2.83, 1.08, BZ + 1.2]); k.box(0.14, 2.1, 1.15, 0x77736a, [BX + 2.8, 1.1, BZ + 1.2]);   // the steel door and its frame
    k.cyl(0.03, 0.03, 0.3, 6, 0x1a1a1a, [BX + 2.9, 1.1, BZ + 0.86]); for (const y of [0.5, 1.7]) k.box(0.05, 0.08, 0.3, 0x2a2e2a, [BX + 2.9, y, BZ + 1.62]);
    k.box(0.06, 0.34, 0.5, 0xd8d0b0, [BX + 2.84, 1.75, BZ - 0.2]); k.box(0.07, 0.07, 0.5, 0xa02a20, [BX + 2.85, 1.75, BZ - 0.2]);     // a notice
    k.cyl(0.09, 0.09, 0.12, 10, 0xc02a1a, [BX + 2.88, 2.3, BZ + 1.2], [0, 0, Math.PI / 2]);                                        // the red launch lamp over the door
    for (const [dx, dz, lean] of [[-3.6, 0, 0.5], [0, 3.9, 0.5]]) k.box(dx ? 2.6 : 6.6, 2.4, dz ? 2.6 : 7.2, 0x8a7a58, [BX + dx, 0.2, BZ + dz], dx ? [0, 0, -lean] : [-lean, 0, 0]);   // earth banked up the back and the far side
    for (const px of [-1.2, 1.0]) {   // two roof periscopes, heads turned to the pad
      k.cyl(0.07, 0.09, 1.5, 8, 0x4a524a, [BX + px, 3.5, BZ - 1.8]); k.box(0.22, 0.2, 0.3, 0x3a423a, [BX + px, 4.3, BZ - 1.86]); k.box(0.16, 0.12, 0.02, 0x8ab0c8, [BX + px, 4.3, BZ - 2.02]);
    }
    k.cyl(0.012, 0.02, 4.6, 5, 0x2a2a2a, [BX + 2.2, 5.1, BZ + 2.4]); k.cyl(0.12, 0.12, 0.4, 8, 0x4a4a48, [BX + 2.2, 2.95, BZ + 2.4]);        // the radio whip
    k.cyl(0.05, 0.06, 4.4, 6, 0x5a4a34, [BX + 3.4, 2.2, BZ - 2.9]); for (const yaw of [0.5, -1.2]) k.cyl(0.24, 0.06, 0.42, 10, 0x8a8e88, [BX + 3.4 + Math.sin(yaw) * 0.2, 4.2, BZ - 2.9 - Math.cos(yaw) * 0.2], [Math.PI / 2, 0, -yaw]);   // loudspeakers for the count
    // the stereo rangefinder on its tripod, and the tracking camera on a pedestal, both laid on the rocket
    const tripod = (x, z, h) => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.cyl(0.018, 0.024, h * 1.08, 5, 0x5a4a30, [x + Math.cos(a) * 0.24, h / 2, z + Math.sin(a) * 0.24], [Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42]); } k.cyl(0.06, 0.06, 0.08, 8, 0x2a2e2a, [x, h, z]); };
    tripod(-2.2, -2.3, 1.12);
    k.cyl(0.05, 0.05, 0.9, 8, 0x4a5246, [-2.2, 1.22, -2.3], [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) { k.cyl(0.06, 0.045, 0.3, 8, 0x3e463c, [-2.2 + sx * 0.42, 1.22, -2.44], [Math.PI / 2, 0, 0]); k.cyl(0.02, 0.025, 0.12, 6, 0x1a1a1a, [-2.2 + sx * 0.05, 1.2, -2.2], [Math.PI / 2, 0, 0]); }
    k.cyl(0.2, 0.26, 0.95, 10, 0x6a6e66, [2.6, 0.55, -2.3]); k.cyl(0.3, 0.3, 0.07, 12, 0x3a3e3a, [2.6, 1.05, -2.3]);
    k.box(0.44, 0.38, 0.6, 0x4a5248, [2.6, 1.34, -2.3], [0.09, 0, 0]); k.cyl(0.11, 0.13, 0.5, 10, 0x2a2e2a, [2.6, 1.4, -2.82], [Math.PI / 2 + 0.09, 0, 0]);
    for (const sx of [-1, 1]) k.cyl(0.15, 0.15, 0.06, 10, 0x30342f, [2.6 + sx * 0.25, 1.62, -2.2], [0, 0, Math.PI / 2]);   // its film magazines
    k.cyl(0.012, 0.012, 0.3, 5, 0x1a1a1a, [2.86, 1.3, -2.0], [Math.PI / 2, 0, 0]);
    // the field table: radio set, telephone, logbook, a flask; cables back to the bunker; ammunition-style crates
    k.box(1.5, 0.05, 0.75, 0x6a5234, [4.6, 0.78, -0.2]); for (const [dx, dz] of [[-0.68, -0.3], [0.68, -0.3], [-0.68, 0.3], [0.68, 0.3]]) k.box(0.05, 0.76, 0.05, 0x5a4428, [4.6 + dx, 0.39, -0.2 + dz]);
    k.box(0.5, 0.3, 0.3, 0x3e4a3a, [4.25, 0.96, -0.3]); for (let i = 0; i < 3; i++) k.cyl(0.03, 0.03, 0.02, 8, 0x1a1a1a, [4.1 + i * 0.14, 1.0, -0.14], [Math.PI / 2, 0, 0]); k.box(0.2, 0.08, 0.01, 0xd8d0a8, [4.25, 0.9, -0.145]);
    k.cyl(0.008, 0.012, 1.3, 4, 0x1a1a1a, [4.45, 1.75, -0.4]);
    k.box(0.22, 0.09, 0.16, 0x1a1a1a, [4.95, 0.85, -0.25]); k.box(0.24, 0.05, 0.06, 0x1a1a1a, [4.95, 0.92, -0.25]); k.box(0.3, 0.02, 0.22, 0xe8e0c8, [5.05, 0.815, 0.02], [0, 0.3, 0]);
    k.cyl(0.04, 0.04, 0.24, 8, 0x8a8e88, [4.5, 0.93, 0.05]);
    for (const [x1, z1, x2, z2] of [[-7.3, 1.6, -2.2, -2.1], [-7.3, 1.9, 2.6, -1.9], [-7.3, 2.2, 4.2, 0.3]]) { const L = Math.hypot(x2 - x1, z2 - z1); k.box(0.035, 0.03, L, 0x1a1a1a, [(x1 + x2) / 2, 0.115, (z1 + z2) / 2], [0, Math.atan2(x2 - x1, z2 - z1), 0]); }
    for (const [x, z, yaw, n] of [[6.6, 1.4, 0.2, 2], [6.9, 2.6, -0.3, 1], [-5.6, -2.2, 0.1, 1]]) for (let i = 0; i < n; i++) { k.box(0.95, 0.36, 0.5, 0x56603e, [x, 0.3 + i * 0.37, z], [0, yaw + i * 0.15, 0]); k.box(0.97, 0.03, 0.52, 0x3a4228, [x, 0.3 + i * 0.37, z], [0, yaw + i * 0.15, 0]); }
    k.cyl(0.5, 0.5, 0.42, 12, 0x5a4a30, [6.5, 0.33, 3.9]); for (const y of [0.13, 0.53]) k.cyl(0.62, 0.62, 0.04, 14, 0x4a3c26, [6.5, y, 3.9]);   // a cable drum on its side
    // the timber camera tower, right: four legs, cross braces, a railed deck with a long-lens camera, a ladder
    const TX = 11.5, TZ = -5.5, TH = 6.2;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.2, TH + 0.2, 0.2, 0x6a5234, [TX + sx * 1.35, TH / 2, TZ + sz * 1.35], [sz * -0.045, 0, sx * 0.045]);
    for (let lv = 0; lv < 3; lv++) for (let side = 0; side < 4; side++) {
      const y = 1.05 + lv * 2, a = side * Math.PI / 2, ox = Math.sin(a) * 1.38, oz = Math.cos(a) * 1.38;
      k.box(2.9, 0.1, 0.1, 0x5a4428, [TX + ox, y + 1, TZ + oz], [0, a, 0]); k.box(3.5, 0.09, 0.09, 0x5a4428, [TX + ox, y, TZ + oz], [0, a, (lv + side) % 2 ? 0.6 : -0.6]);
    }
    k.box(3.5, 0.14, 3.5, 0x7a6240, [TX, TH + 0.1, TZ]);
    for (let side = 0; side < 4; side++) { const a = side * Math.PI / 2, ox = Math.sin(a) * 1.7, oz = Math.cos(a) * 1.7; for (const y of [0.55, 1.05]) k.box(3.5, 0.07, 0.07, 0x5a4428, [TX + ox, TH + 0.17 + y, TZ + oz], [0, a, 0]); k.box(0.09, 1.1, 0.09, 0x5a4428, [TX + ox + Math.cos(a) * 1.7, TH + 0.72, TZ + oz - Math.sin(a) * 1.7]); }
    for (const sx of [-1, 1]) k.box(0.07, TH + 1.2, 0.07, 0x5a4428, [TX + sx * 0.25, TH / 2 + 0.5, TZ + 1.95], [0.07, 0, 0]); for (let i = 0; i < 17; i++) k.box(0.5, 0.045, 0.045, 0x5a4428, [TX, 0.4 + i * 0.38, TZ + 2.18 - i * 0.027]);
    k.cyl(0.07, 0.09, 1.1, 8, 0x3a3e3a, [TX - 0.5, TH + 0.72, TZ - 0.9]); k.box(0.34, 0.3, 0.5, 0x2a2e2a, [TX - 0.5, TH + 1.42, TZ - 0.9]); k.cyl(0.09, 0.12, 0.7, 10, 0x1a1a1a, [TX - 0.5, TH + 1.46, TZ - 1.45], [Math.PI / 2 + 0.05, 0, 0]);
    k.box(3.6, 0.1, 3.6, 0x4a4a48, [TX, TH + 2.5, TZ], [0.06, 0, 0]); for (const [sx, sz] of [[-1, 1], [1, 1]]) k.box(0.08, 2.4, 0.08, 0x5a4428, [TX + sx * 1.65, TH + 1.3, TZ + sz * 1.65]);   // a lean-to roof at the back, open to the pad
    // the track in from the pad road, with its line of telegraph poles running away toward the rocket
    k.box(5.5, 0.05, 330, 0x7a6a4e, [17.5, 0.04, -140]); k.box(26, 0.05, 5.5, 0x7a6a4e, [7.5, 0.04, 8.6]);
    for (const sx of [-1, 1]) k.box(0.5, 0.03, 330, 0x665840, [17.5 + sx * 0.95, 0.075, -140]);
    for (let i = 0; i < 9; i++) { const z = 4 - i * 34; k.cyl(0.09, 0.12, 7.4, 6, 0x4a3c28, [21.5, 3.7, z]); k.box(1.7, 0.1, 0.1, 0x4a3c28, [21.5, 7.0, z]); if (i) for (const dx of [-0.75, 0.75]) k.box(0.02, 0.02, 34, 0x1a1a1a, [21.5 + dx, 6.9, z + 17]); }
    k.box(0.02, 0.02, 31, 0x1a1a1a, [6.4, 5.5, 3.4], [0, 1.42, -0.1]);   // the line dropping to the bunker
    // fuel and water drums, and a stack of sleepers, by where the lorry stands
    for (const [x, z, col] of [[14.2, 12.2, 0x4a5a3a], [15.0, 12.5, 0x4a5a3a], [14.6, 13.0, 0x7a2a22], [13.4, 12.6, 0x55605a]]) { k.cyl(0.29, 0.29, 0.88, 12, col, [x, 0.5, z]); for (const y of [0.3, 0.7]) k.cyl(0.305, 0.305, 0.03, 12, shadeHex(col, 0.75), [x, y, z]); }
    for (let i = 0; i < 6; i++) k.box(2.4, 0.16, 0.24, 0x4a3a28, [3.2 + (i % 3) * 0.27, 0.16 + Math.floor(i / 3) * 0.17, 12.6], [0, 1.57, 0]);
    // a canvas crew tent with a stove pipe behind the post, and the dry steppe's tufts, scrub and stones all round
    for (const sx of [-1, 1]) { k.box(2.5, 0.05, 4.6, 0x7a7452, [-2.5 + sx * 0.92, 1.25, 11.5], [0, 0, sx * -0.86]); k.box(0.06, 0.9, 4.6, 0x6e6848, [-2.5 + sx * 1.86, 0.45, 11.5]); }
    k.box(0.08, 0.08, 4.9, 0x4a3c28, [-2.5, 2.06, 11.5]); k.box(3.5, 1.9, 0.05, 0x6e6848, [-2.5, 0.5, 13.78]); k.box(1.0, 1.7, 0.04, 0x2a2820, [-2.5, 0.85, 9.2]);
    k.cyl(0.06, 0.06, 1.4, 6, 0x2a2a2a, [-1.6, 2.2, 12.6]); for (const [dx, dz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) k.cyl(0.02, 0.02, 0.4, 4, 0x4a3c28, [-2.5 + dx, 0.15, 11.5 + dz]);
    for (let i = 0; i < 1300; i++) {
      const a = R() * 6.283, d = 5 + Math.pow(R(), 0.8) * 250, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if ((Math.abs(x) < 8.2 && z > -3.6 && z < 6) || Math.abs(x - 17.5) < 3.2 || (z > 5.6 && z < 11.6 && x > -5.5 && x < 20.5) || Math.hypot(x - R7_AT.x, z - R7_AT.z) < 55 || (x < -6.5 && x > -15 && z > -3.5 && z < 6.5)) continue;
      const s2 = 0.14 + R() * 0.3 + (d > 60 ? 0.3 : 0);
      k.add(new THREE.IcosahedronGeometry(s2, 0), [0x8a7c48, 0x7a7242, 0x94864e, 0x6a6a44, 0xa08e58][i % 5], [x, s2 * 0.2, z], [0, R() * 6, 0], [1 + R(), 0.5 + R() * 0.6, 1 + R()]);
    }
    for (let i = 0; i < 120; i++) { const a = R() * 6.283, d = 9 + R() * 200; k.add(new THREE.IcosahedronGeometry(0.12 + R() * 0.25, 0), 0x8a8474, [Math.cos(a) * d, 0.05, Math.sin(a) * d], [R(), R(), R()], [1.3, 0.6, 1]); }
    g.add(k.mesh(FLAT));
    { const m = c.mesh(FLAT); texSolid(m, 'concrete'); g.add(m); }
    // the fuel tanker is where a tanker belongs: out on the track, driving back from the pad
    if (PROPS.has('soviet_truck')) { const P = PROPS.fresh(); P.add('soviet_truck', 17.2, 0.06, -72, 0.03, {}); g.add(P.build()); }
    this.watchers = [];
    for (const [x, z, y, look] of [[-2.3, -1.45, 0.05, { kind: 'greatcoat', hat: 'ushanka', coat: 0x3a3a3c }], [2.75, -1.35, -0.05, { kind: 'jacket', hat: 'cap', coat: 0x4a4a3a }], [4.5, 0.75, -0.15, { kind: 'coverall', hat: 'none', coat: 0x3a4a5a }]]) {
      const P = makeFolk({ ...look, seed: 60 + this.watchers.length }); P.g.position.set(x, 0.1, z); P.g.rotation.y = Math.PI + y; g.add(P.g); P.look = R7_AT.clone().setY(15); this.watchers.push(P); this.people.push(P);
    }
    this.puffs = new Puffs(1400); g.add(this.puffs.mesh);
    this.r7 = new Rocket(g, { parts: [{ M: R7, y: 0 }], engines: [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].map(([x, z]) => ({ x, z, y: 0.2, len: 9, width: 1.3, kind: 'kero' })), size: 1, hold: 2.6, accel: 9, az: 50, tilt: 40, tiltAt: 1400, env: envMap('dawn'), trench: 0, glowEnd: 60, trailEnd: 50 });
    this.r7.place(R7_AT.x, 0.4, R7_AT.z);
    this.addScene('pad', { group: g, bounds: 3, place: { lat: 45.9, year: 1957, sunLon: 221 }, amb: 0.5, fogFar: 4200, mist: 0.02,
      sky: (dt, t) => { this.G.sky.set(118, -3 + (this.padT || 0) * 0.06); this.key.position.copy(R7_AT).add(V(-70, 50, 90)); this.key.target.position.copy(R7_AT); this.key.color.setHex(0xfff0d8); this.key.intensity = this.r7.T > 5 ? 0 : 1.3; },
      update: (dt, t) => { this.padT = (this.padT || 0) + dt; this.r7.update(dt, t, this.F); this.puffs.update(this.G, dt * this.F, [3, 0, 1], this.r7.flash || 0); for (const P of this.watchers) P.pose = this.r7.rising ? 'gasp' : 'idle'; if (this.r7.light === null) this.r7.light = this.flameLight; } });
  }

  // ---------- Orbit: Sputnik 2 (and later Belka and Strelka's ship) above the Earth ----------
  buildOrbit() {
    const SP = earthSpace(this.G, { earthR: 400 }); SP.earth.position.set(0, -470, -180); SP.face(44, 34);   // over the Black Sea: sea, green land and cloud (it used to hang over bare desert at sunset and read as Mars)
    SP.sunDir.set(-0.6, 0.5, 0.5).normalize();   // the Sun well up and behind you: full daylight below (at 7 degrees, ahead, the whole ball went sunset-brown)
    this.orbitSP = SP;
    const g = new THREE.Group(), env = envMap('space');
    this.sp2 = copy(M.sputnik2, env, 1.2); this.sp2.position.set(2.2, 0.6, -10); this.sp2.rotation.z = 0.5; g.add(this.sp2);
    // Belka and Strelka's ship, with the two of them at its round window; Ham's capsule, with Ham at his
    this.ks = dogShip(M.vostok, env, { at: 'port' }); this.ks.g.visible = false; g.add(this.ks.g);
    this.hamCap = hamCapsule(M.mercury, env); this.hamCap.g.visible = false; g.add(this.hamCap.g);
    // the paths they fly: round the Earth, and right past you
    this.pathD = orbitPath(SP.earth.position, V(0.1, 1.42, -2.05), V(0.62, 0, 0.78)); this.pathH = orbitPath(SP.earth.position, V(0, 1.4, -1.45), V(-0.62, 0, 0.78));
    this.lineD = this.pathD.line(); this.lineH = this.pathH.line(0xffd8a0); g.add(this.lineD, this.lineH);
    this.sunGlow = glowSprite(0xfff4e0, 60, 0.9); this.sunGlow.position.set(-150, 107, 107); g.add(this.sunGlow);
    this.addScene('orbit', { group: g, bounds: 0.6, space: SP, amb: 0, fogFar: 9000, update: (dt, t) => this.orbitUpdate(dt, t) });
  }
  orbitUpdate(dt, t) {
    const s = this.s, SP = this.orbitSP, G = this.G;
    this.sp2.rotation.y += dt * 0.05; SP.earth.rotation.y += dt * (s.orb ? 0.011 : 0.004);
    this.key.position.set(-80, 20, -60); this.key.intensity = 2.6;
    this.sp2.visible = !s.orb; this.ks.g.visible = s.orb === 'dogs'; this.hamCap.g.visible = s.orb === 'ham';
    this.lineD.visible = s.orb === 'dogs'; this.lineH.visible = s.orb === 'ham';
    if (!s.orb) return;
    this.lamp2.position.set(0.6, 2.0, 0.4); this.lamp2.intensity = 1.6; this.lamp2.distance = 9; this.lamp2.color.setHex(0xcfe0ff);   // earthshine on the side toward you
    // it comes round the curve of the Earth along its orbit, then draws up beside you, window first
    this.orbT = (this.orbT || 0) + dt * this.F;
    const x = clamp01(this.orbT / (s.orb === 'dogs' ? 13 : 11)), a = -0.24 * Math.pow(1 - x, 1.9), near = ease(clamp01((x - 0.5) / 0.5));
    const eye = G.camera.getWorldPosition(_a).sub(this.root.position), sway = Math.sin(t * 0.45) * 0.035;
    if (s.orb === 'dogs') {
      const S = this.ks, P = this.pathD.at(a, S.g.position); P.y += sway * near;
      const far = _q.setFromUnitVectors(YUP, this.pathD.dir(a, _b));
      const to = _b.copy(eye).sub(P).normalize();
      aimTwo(_q2, VOSTOK.PORT, to, _c.set(0, 1, 0).applyQuaternion(S.seat.quaternion), YUP);   // window to you, the dogs the right way up
      S.g.quaternion.copy(far).slerp(_q2, near);
      this.lamp.position.copy(P).addScaledVector(to, 0.72); this.lamp.intensity = 0.4 + near * 1.3; this.lamp.distance = 3; this.lamp.color.setHex(0xfff0d8);
      for (const A of S.dogs) A.mode = Math.sin(t * 0.6 + A.phase) > -0.3 ? 'wag' : 'idle';
    } else {
      const S = this.hamCap, P = this.pathH.at(a, _c); P.y += sway * near;
      const far = _q.setFromUnitVectors(YDOWN, this.pathH.dir(a, _b));
      const to = _b.copy(eye).sub(P).normalize();
      aimTwo(_q2, WIN_N, to, YUP, YUP); _q2.multiply(_q3.setFromAxisAngle(YUP, Math.sin(t * 0.3) * 0.12));
      S.g.quaternion.copy(far).slerp(_q2, near);
      S.g.position.copy(P).sub(_b.copy(S.window).applyQuaternion(S.g.quaternion));   // his window comes to you
      S.g.localToWorld(this.lamp.position.set(0, 1.25, 0.42)).sub(this.root.position); this.lamp.intensity = 0.3 + near * 1.1; this.lamp.distance = 2.4; this.lamp.color.setHex(0xfff0d8);
      S.blink(t); S.ham.mode = Math.sin(t * 0.8) > 0 ? 'wag' : 'idle';
    }
  }

  // ---------- 4. Von Braun's office, Huntsville ----------
  buildOffice() { vbOffice(this, 'office', { year: 1958 }); }

  // ---------- 5. Cape Canaveral, the night of 31 January 1958 ----------
  buildCape() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(61);
    // sand and scrub, the sea to the east, a road, the blockhouse you stand beside
    g.add(groundPlane({ size: 4000, seg: 140, h: (x, z) => (x > 600 ? -2 : (N(x / 60, z / 60) - 0.5) * 0.8 * clamp01((Math.hypot(x, z) - 20) / 60)), color: (x, z, c) => { const m = N(x / 8, z / 8); if (x > 560) c.setRGB(0.72, 0.66, 0.52); else c.setRGB(0.3 + m * 0.12, 0.32 + m * 0.1, 0.2); } }));
    const S = sea({ size: 8000, col: 0x0a1a28, sky: 0x1a2438, sun: V(-0.2, -0.3, -0.8) }); S.position.set(4600, -1.2, 0); g.add(S); this.capeSea = S;
    k.box(70, 0.3, 50, 0xa8a49c, [JUNO_AT.x, 0.15, JUNO_AT.z]);
    k.box(9, 3.2, 7, 0xb8b4a8, [4, 1.6, 6]); k.box(9.6, 0.4, 7.6, 0x8a8680, [4, 3.4, 6]);   // the blockhouse
    for (let i = 0; i < 3; i++) k.box(0.5, 0.25, 0.08, 0x1a2a3a, [1.0 + i * 2, 2.4, 2.48]);
    // the launch stand and the service tower, rolled back on its rails
    k.box(4.5, 1.2, 4.5, 0x6a6e70, [JUNO_AT.x, 0.6, JUNO_AT.z]);
    const tx = JUNO_AT.x + 34, tz = JUNO_AT.z - 4;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.4, 32, 0.4, 0xb84a2a, [tx + sx * 3.5, 16, tz + sz * 3.5]);
    for (let y = 2; y < 32; y += 3) { k.box(7.4, 0.25, 0.25, 0xb84a2a, [tx, y, tz - 3.5]); k.box(7.4, 0.25, 0.25, 0xb84a2a, [tx, y, tz + 3.5]); k.box(0.25, 0.25, 7.4, 0xb84a2a, [tx - 3.5, y, tz]); k.box(0.25, 0.25, 7.4, 0xb84a2a, [tx + 3.5, y, tz]); k.box(7, 0.08, 7, 0x6a3a2a, [tx, y, tz]); }
    for (const sz of [-1, 1]) k.box(80, 0.2, 0.3, 0x5a5a5a, [tx + 10, 0.2, tz + sz * 3.5]);
    for (const [x, z] of [[-60, -200], [10, -200], [-30, -330]]) floodTower(k, JUNO_AT.x + x * 0.5, JUNO_AT.z + (z + 260) * 0.5, Math.atan2(JUNO_AT.x - (JUNO_AT.x + x * 0.5), JUNO_AT.z - (JUNO_AT.z + (z + 260) * 0.5)), 18);
    g.add(k.mesh(FLAT));
    // palms and scrub round the blockhouse
    const r = rng(9);
    g.add(grove('palm', Array.from({ length: 9 }, () => ({ x: -40 + r() * 120, z: 30 + r() * 70, s: 0.8 + r() * 0.4 })), { seed: 3, detail: 'mid' }).group);
    g.add(grove('bush', Array.from({ length: 24 }, () => ({ x: -80 + r() * 160, z: 12 + r() * 60, s: 0.7 + r() * 0.6 })), { seed: 5 }).group);
    // ...and out in front, either side of the view to the pad (the ground between you and the rocket was a bare lawn)
    g.add(grove('palm', [[-26, -14], [-34, -30], [-48, -22], [22, -18], [31, -34], [44, -12], [-60, -48], [58, -44]].map(([x, z]) => ({ x, z, s: 0.8 + r() * 0.4 })), { seed: 4, detail: 'mid' }).group);
    g.add(grove('bush', Array.from({ length: 40 }, () => { const side = r() < 0.5 ? -1 : 1; return { x: side * (9 + r() * 60), z: -4 - r() * 50, s: 0.6 + r() * 0.7 }; }), { seed: 6 }).group);
    // the people at the blockhouse, looking at the rocket
    this.capeFolk = [];
    for (const [x, z, look] of [[-2.2, 0.8, { kind: 'shirt', coat: 0xe8e8e0, tie: 0x2a2a5a, hat: 'none' }], [2.0, 1.3, { kind: 'suit', coat: 0x4a4a4e, hat: 'fedora' }], [-0.6, 2.4, { kind: 'coverall', coat: 0x8a8a7a, hat: 'hardhat' }]]) { const P = makeFolk({ ...look, seed: 80 + x * 10 }); P.g.position.set(x, 0, z); P.g.rotation.y = Math.PI + bearing(JUNO_AT.x - x, JUNO_AT.z - z) * -D2R; g.add(P.g); P.look = JUNO_AT.clone().setY(15); this.capeFolk.push(P); this.people.push(P); }
    this.puffs2 = new Puffs(900); g.add(this.puffs2.mesh);
    const juno = { ...M.juno1 };
    this.juno = new Rocket(g, { parts: [{ M: juno, y: 1.2 }], engines: [{ x: 0, z: 0, y: 1.2, len: 7, width: 1.2, kind: 'kero' }], size: 0.7, hold: 1.0, accel: 11, az: 120, tilt: 30, tiltAt: 900, env: envMap('night'), trench: 200, glowEnd: 40, trailEnd: 40, lightI: 300 });
    this.juno.place(JUNO_AT.x, 0.3, JUNO_AT.z);
    // the tub: eleven little rockets in a ring near the top that spin up before launch
    const tub = new THREE.Group(), tk = new Kit();
    tk.add(new THREE.CylinderGeometry(0.5, 0.5, 1.5, segs(16), 1, true), 0x7a7e82, [0, 0, 0]);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28; tk.cyl(0.075, 0.075, 1.4, 6, 0xc8ccd0, [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4]); }
    for (let i = 0; i < 4; i++) tk.box(0.04, 1.5, 0.12, 0x1a1a1a, [Math.cos(i * 1.57) * 0.51, 0, Math.sin(i * 1.57) * 0.51], [0, -i * 1.57, 0]);
    tub.add(tk.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.35, envMap: envMap('night') })));
    this.tub = tub; tub.position.y = 1.2 + 16.7; this.juno.group.add(tub);
    this.addScene('cape', { group: g, bounds: 3, place: { lat: 28.5, year: 1958, sunLon: 311 }, amb: 0.4, fogFar: 4000, mist: 0.02,
      sky: () => { this.G.sky.set(250, -48); this.G.sky.setMoon(250, -20, 1, 0.02); this.key.position.set(JUNO_AT.x - 30, 40, JUNO_AT.z + 60); this.key.target.position.copy(JUNO_AT); this.key.color.setHex(0xe8f0ff); this.key.intensity = this.juno.T > 6 ? 0 : 1.6; this.lamp.position.set(4, 4.5, 3); this.lamp.intensity = 1.2; this.lamp.distance = 14; },
      update: (dt, t) => {
        this.tubSpin = damp(this.tubSpin || 0, this.s.spin ? 12 : 0, 0.5, dt); this.tub.rotation.y += this.tubSpin * dt;
        this.juno.update(dt, t, this.F); this.puffs2.update(this.G, dt * this.F, [1.5, 0, 0.5], this.juno.flash || 0);
        if (this.juno.light === null) this.juno.light = this.flameLight;
        this.capeSea.userData.update(t);
        for (const P of this.capeFolk) P.pose = this.juno.rising && this.juno.T < 14 ? 'cheer' : 'idle';
      },
      beds: [{ kind: 'surf', at: V(600, 0, -100), vol: 0.12, ref: 200, wide: true }] });
  }

  // ---------- Explorer 1 in orbit, and the belts it found ----------
  buildBelts() {
    const SP = earthSpace(this.G, { earthR: 150 }); SP.earth.position.set(0, -40, -900); SP.earth.rotation.set(0.25, 1.2, 0.41);
    SP.sunDir.set(-0.6, 0.3, 0.7).normalize();
    this.beltSP = SP;
    const g = new THREE.Group();
    this.exp = copy(M.explorer1, envMap('space'), 1.1); this.exp.position.set(-2.4, 1.0, -8); this.exp.rotation.set(0, 0, 1.3); g.add(this.exp);
    // the Van Allen belts: two glowing doughnuts of trapped particles round the Earth
    const beltMat = (col) => new THREE.ShaderMaterial({ uniforms: { amt: { value: 0 }, col: { value: new THREE.Color(col) }, t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vP = position; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float amt, t; uniform vec3 col; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float f = 1.0 - abs(dot(vN, vV)); float sh = 0.75 + 0.25 * sin(atan(vP.z, vP.x) * 9.0 + t * 1.5); gl_FragColor = vec4(col * pow(f, 1.6) * amt * sh, 1.0); }' });
    this.belts = [];
    for (const [rad, tube, col] of [[1.75, 0.42, 0x50a0ff], [3.6, 1.0, 0xb060ff]]) {
      const geo = new THREE.TorusGeometry(150 * rad, 150 * tube, 24, 96); geo.scale(1, 1, 0.62);
      const m = new THREE.Mesh(geo, beltMat(col)); m.rotation.x = Math.PI / 2; SP.earth.add(m); this.belts.push(m);
    }
    this.beltLabel = label('Van Allen belts', 26); this.beltLabel.position.set(300, 170, -760); this.beltLabel.material.opacity = 0; g.add(this.beltLabel);
    this.addScene('belts', { group: g, bounds: 0.6, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => { this.exp.rotation.y += dt * 4; this.exp.position.x += dt * 0.04; SP.earth.rotation.y += dt * 0.01; this.beltK = damp(this.beltK || 0, this.s.belts ? 1 : 0, 0.8, dt); for (const b of this.belts) { b.material.uniforms.amt.value = this.beltK * 0.6; b.material.uniforms.t.value = t; } this.beltLabel.material.opacity = this.beltK; this.key.position.set(-60, 30, 70); this.key.intensity = 2.4; } });
  }

  // ---------- 6. The press room in Washington, after midnight ----------
  buildPress() {
    const R = room(14, 11, 5.5, { floor: surfMat('parquet'), wall: { n: surfMat('panelwood', '#5a3a22'), s: surfMat('plaster', '#d8d0c0'), e: surfMat('plaster', '#d8d0c0'), w: surfMat('plaster', '#d8d0c0') }, ceil: surfMat('plaster', '#e8e4d8'), skirt: 0x3a2a1a });
    const g = R.group, k = new Kit();
    // a low stage at the front with a table and a curtain behind
    k.box(8, 0.35, 3.2, 0x5a3a22, [0, 0.175, -3.9]);
    for (let i = 0; i < 18; i++) k.box(0.45, 5.2, 0.12, i % 2 ? 0x5a1a1e : 0x6a2226, [-4 + i * 0.47, 2.6, -5.35]);
    table(k, 0, -4.6, 0, { w: 3.0, d: 0.8, cloth: 0x2a3a5a });
    for (let i = 0; i < 6; i++) k.cyl(0.02, 0.03, 0.25, 6, 0x2a2a2a, [-1.2 + i * 0.48, 0.91, -4.4]);   // microphones
    // rows of chairs for the reporters, and the reporters with their flash cameras
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) chair(k, -4 + i, 0.8 + r * 1.2, Math.PI, { seat: 0x3a3a4a });
    // chandeliers
    for (const x of [-3.5, 3.5]) { k.cyl(0.01, 0.01, 1.2, 4, 0x8a7a5a, [x, 4.9, -0.5]); k.cyl(0.5, 0.3, 0.3, 10, 0xd8c090, [x, 4.2, -0.5]); }
    g.add(k.mesh(FLAT));
    if (PROPS.has('film_camera_tripod')) { const P = PROPS.fresh(); P.add('film_camera_tripod', -5.3, 0, 0.3, Math.PI + Math.atan2(-3.70, -5.30), { h: 1.6 }); P.add('film_camera_tripod', 5.3, 0, 0.5, Math.PI + Math.atan2(-3.90, 5.30), { h: 1.6 });   /* (the lens is the model's -x side) */ g.add(P.build()); }
    // the three men and the satellite
    this.pickering = person(g, 'pickering', V(-1.1, 0.35, -3.35), 0.12);
    this.vanAllen = person(g, 'van_allen', V(0.05, 0.35, -3.5), 0);
    this.vb2 = person(g, 'von_braun', V(1.15, 0.35, -3.35), -0.12);
    this.people.push(this.pickering, this.vanAllen, this.vb2);
    this.expHeld = copy(M.explorer1, envMap('room'), 1); this.expHeld.rotation.z = Math.PI / 2; this.expHeld.position.set(0.05, 0.99, -2.75); g.add(this.expHeld);
    // the Explorer waits on a cradle at the front of the stage until the three men lift it
    { const ck = new Kit(); for (const x of [-0.55, 0.65]) { ck.box(0.08, 0.5, 0.5, 0x5a3a22, [x, 0.6, -2.75]); ck.box(0.1, 0.06, 0.6, 0x3a2a1a, [x, 0.38, -2.75]); ck.box(0.1, 0.05, 0.3, 0x2a2a2a, [x, 0.87, -2.75]); } g.add(ck.mesh(FLAT)); }
    // the reporters: six different people standing in the aisles, three with press cameras up to
    // the eye, two taking notes, one just watching (ONE of each person, never copies)
    this.reporters = [];
    const WHO = ['reporter', 'man_suit', 'woman_office', 'man_casual', 'eng_white_shirt', 'woman_dress'], SPOT = [[-3.3, -0.9], [-2.3, -1.9], [-4.3, -2.0], [3.4, -1.0], [2.4, -1.9], [4.3, -1.9]], JOB = ['camera', 'watch', 'camera', 'camera', 'watch', 'watch'];
    for (let i = 0; i < 6; i++) {
      const [x, z] = SPOT[i], P = person(g, WHO[i], V(x, 0, z), Math.atan2(-x, -3.4 - z), { pick: 0, seed: 100 + i });
      P.look = V(0, 2.0, -3.3); P.job = JOB[i]; P.pose = P.job === 'camera' ? 'gasp' : 'idle';
      if (P.job === 'camera') { const ck = new Kit(); ck.box(0.14, 0.11, 0.09, 0x1a1a1a, [0, 0, 0]); ck.cyl(0.035, 0.035, 0.07, 10, 0x2a2a2a, [0, 0, 0.08], [Math.PI / 2, 0, 0]); ck.cyl(0.07, 0.025, 0.05, 12, 0xd8d8d8, [0.11, 0.07, 0.02], [Math.PI / 2, 0, 0]); const w = new THREE.Group(); w.add(ck.mesh(FLAT)); holdProp(P, w, 'Right'); }
      this.reporters.push(P); this.people.push(P);
    }
    // four more of the press sitting in the front row (each a different person), and the walls dressed
    this.seated = [['woman_summer', -3], ['eng_blue_shirt', -2], ['woman_older', 2], ['eng_black', 3]].map(([who, x]) => { const P = person(g, who, V(x, 0, 0.8), Math.PI, { pick: 0 }); sit(P); P.look = V(0, 2.0, -3.3); this.people.push(P); return P; });
    { const RM = { w: 14, d: 11 };
      hang(g, wallArt('sign', { w: 4.2, h: 0.7, text: 'NATIONAL ACADEMY OF SCIENCES', bg: '#2a3a5a', px: 640 }), RM, 's', 0, 3.6);
      hang(g, wallArt('clock', { w: 0.6, seed: 11 }), RM, 's', 0, 2.6);
      for (const [sd, at, y, n] of [['e', -2.6, 2.3, 21], ['e', 0, 2.3, 22], ['e', 2.6, 2.3, 23], ['w', -2.6, 2.3, 24], ['w', 0, 2.3, 25], ['w', 2.6, 2.3, 26]]) hang(g, wallArt('photo', { w: 1.3, h: 1.0, seed: n }), RM, sd, at, y);
      for (const sd of ['e', 'w']) hang(g, wallArt('worldmap', { w: 2.4, h: 1.2 }), RM, sd, sd === 'e' ? -4.4 : 4.4, 1.9); }
    // the flashbulbs
    this.flashes = this.reporters.filter((P) => P.job === 'camera').map((P) => { const f = glowSprite(0xffffff, 0.6, 0); f.position.copy(P.g.position).add(V(0, 1.65, -0.35)); g.add(f); return f; });
    this.liftIt = this.touchable('lift', () => this.expHeld.getWorldPosition(_a), { hint: 'Lift it up high! Reach out and touch the satellite (TRIGGER)', deskHint: 'Click the satellite to lift it up high', r: 0.7 });
    this.addScene('press', { group: g, bounds: 4.5, indoors: true, place: { lat: 38.9, year: 1958, sunLon: 312 }, amb: 0.04, fogFar: 300,
      sky: () => { this.G.sky.set(0, -40); this.dim(0, 0.35); this.lamp.position.set(0, 4.5, -2); this.lamp.intensity = 4; this.lamp.distance = 16; this.lamp2.position.set(0, 3, 2); this.lamp2.intensity = 1.5; this.lamp2.distance = 14; },
      update: (dt, t) => this.pressUpdate(dt, t) });
  }
  pressUpdate(dt, t) {
    const s = this.s;
    this.liftK = damp(this.liftK || 0, s.lift ? 1 : 0, 2.2, dt);
    const e = ease(this.liftK);
    this.expHeld.position.set(0.05, lerp(0.99, LIFT_Y, e), lerp(-2.75, -3.38, Math.min(1, e * 2.5)));
    for (const P of [this.pickering, this.vanAllen, this.vb2]) { P.pose = this.liftK > 0.35 ? 'carry' : this.liftK > 0.03 ? 'hold' : 'idle'; P.look = this.liftK > 0.03 && this.liftK < 0.35 ? V(0, 1.0, -2.75) : V(0, 1.6, 0.5); }
    for (const P of [...this.reporters, ...this.seated]) if (P.job !== 'camera') P.pose = s.lift ? 'cheer' : 'idle';
    // flashbulbs pop, faster when it goes up
    this.flashes.forEach((f, i) => {
      f.userData.t = (f.userData.t ?? Math.random() * 3) - dt;
      if (f.userData.t <= 0 && this.cur === 'press') { f.userData.t = (s.lift ? 0.6 : 2.2) + Math.random() * (s.lift ? 1.2 : 3); f.material.opacity = 1; this.lamp2.intensity = 6; flashPop(this.G, f.getWorldPosition(_a), 0.1); }
      f.material.opacity = Math.max(0, f.material.opacity - dt * 6);
    });
    this.lamp2.intensity = damp(this.lamp2.intensity, 1.5, 10, dt);
  }

  // ---------- 7. The steppe at sunrise: Belka and Strelka come home ----------
  buildField() {
    const g = new THREE.Group(), N = noise2(71), N2 = noise2(72);
    g.add(groundPlane({ size: 5000, seg: 150, h: (x, z) => (N(x / 400, z / 400) - 0.5) * 30 * clamp01((Math.hypot(x, z) - 120) / 500), color: (x, z, c) => { const m = N2(x / 12, z / 12); c.setRGB(0.62 + m * 0.12, 0.52 + m * 0.1, 0.28 + m * 0.05); } }));
    // tall dry grass in clumps round you
    const gk = new Kit(), r = rng(73);
    for (let i = 0; i < 600; i++) { const a = r() * 6.28, d = 2 + Math.pow(r(), 0.6) * 60, x = Math.cos(a) * d, z = Math.sin(a) * d - 10; for (let j = 0; j < 3; j++) gk.box(0.015, 0.4 + r() * 0.4, 0.004, [0xc8a860, 0xb89850, 0xd8b870][j], [x + (r() - 0.5) * 0.2, 0.25, z + (r() - 0.5) * 0.2], [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5]); }
    // thicker grass and a scatter of steppe flowers where the capsule comes down
    for (let i = 0; i < 1500; i++) { const a = r() * 6.28, d = 1.6 + Math.pow(r(), 0.7) * 26, x = LAND.x + Math.cos(a) * d, z = LAND.z + Math.sin(a) * d; if (Math.hypot(x - CLOSE.x, z - CLOSE.z) < 0.7) continue; for (let j = 0; j < 3; j++) gk.box(0.016, 0.3 + r() * 0.45, 0.004, [0xc8a860, 0xb89850, 0xd8b870][j], [x + (r() - 0.5) * 0.2, 0.2, z + (r() - 0.5) * 0.2], [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5]); if (i % 9 === 0) gk.ball(0.03, 0, [0xe8d040, 0xf0f0e8, 0xc86a8a][i % 3], [x, 0.3 + r() * 0.15, z]); }
    g.add(gk.mesh(FLAT));
    // the capsule under its striped parachute
    this.capsule = new THREE.Group(); g.add(this.capsule);
    this.cap = dogShip(M.vostok, envMap('dawn'), { at: 'hatch', scorched: true }); this.capsule.add(this.cap.g);
    const chute = new THREE.Group(); this.capsule.add(chute); this.chute = chute;
    const canopyTex = canvasTex(512, 64, (c, w, h) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f0ece0' : '#e8642a'; c.fillRect(i * w / 16, 0, w / 16 + 1, h); } });
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), new THREE.MeshLambertMaterial({ map: canopyTex, side: THREE.DoubleSide })); canopy.scale.y = 0.6; canopy.position.y = 26; chute.add(canopy);
    const lk = new Kit(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; lk.tube([[Math.cos(a) * 6.3, 26 + 0.6 * 9 * Math.cos(Math.PI * 0.42) * 0.6, Math.sin(a) * 6.3], [0, 6, 0]], 0.02, 0xd8d0c0, 3); }
    lk.tube([[0, 6, 0], [0, 3.3, 0]], 0.03, 0xd8d0c0, 3); chute.add(lk.mesh(FLAT)); chute.position.y = -2.2;
    this.capsule.position.copy(CHUTE0); this.capsule.visible = false;
    // the recovery team and their truck, out in the grass
    if (PROPS.has('soviet_truck')) { const P = PROPS.fresh(); P.add('soviet_truck', -26, 0, -40, 0.8, {}); g.add(P.build()); }
    this.team = [];
    for (const [x, z, look] of [[-22, -36, { kind: 'jacket', hat: 'cap', coat: 0x5a5a4a }], [-20.5, -38, { kind: 'labcoat', coat: 0xe8e8e0 }], [-23, -34.5, { kind: 'uniform', hat: 'peaked', coat: 0x4a5a3a }]]) { const P = makeFolk({ ...look, seed: 130 + x }); P.g.position.set(x, 0, z); g.add(P.g); P.home = P.g.position.clone(); this.team.push(P); this.people.push(P); }
    // the two dogs (and, later, Strelka's puppies)
    this.belka = animal(g, 'belka', LAND.clone().add(V(-1.2, 0, 1.4)), 2.4); this.belka.g.visible = false;
    this.strelka = animal(g, 'laika', LAND.clone().add(V(-0.3, 0, 1.8)), 2.8, { tint: 0xfff4ec, scale: 0.92 }); this.strelka.g.visible = false;
    this.pups = [0, 1, 2].map((i) => { const P = animal(g, 'belka', LAND.clone().add(V(-1.8 + i * 0.45, 0, 2.6 + (i % 2) * 0.3)), 2.6 + i * 0.4, { scale: 0.42, tint: [0xfff8f0, 0xf0e0d0, 0xffffff][i] }); P.g.visible = false; return P; });
    this.people.push(this.belka, this.strelka, ...this.pups);
    this.puffs3 = new Puffs(200); g.add(this.puffs3.mesh);
    this.addScene('field', { group: g, bounds: 3, place: { lat: 51.5, year: 1960, sunLon: 147 }, amb: 0.6, fogFar: 3500, mist: 0.03,
      sky: () => { this.G.sky.set(68, -1.5 + (this.fieldT || 0) * 0.06 + (this.s.rec ? 5 : 0)); },
      update: (dt, t) => this.fieldUpdate(dt, t) });
  }
  fieldUpdate(dt, t) {
    const s = this.s, F = this.F; this.fieldT = (this.fieldT || 0) + dt * F;
    const f = _c.subVectors(CLOSE, LAND).normalize(), fx = f.x, fz = f.z;   // from the capsule toward you
    const spot = (along, side, out = V(0, 0, 0)) => out.set(LAND.x + fx * along + fz * side, 0, LAND.z + fz * along - fx * side);
    // the capsule drifts down, swaying under its canopy, and lands with a thump and a puff of dust
    if (s.chute === 1) {
      this.capsule.visible = true; this.chuteT = (this.chuteT || 0) + dt * F;
      const k = clamp01(this.chuteT / 22), p = CHUTE0.clone().lerp(LAND, k);
      p.y = lerp(CHUTE0.y, 1.0, ease(Math.min(1, k * 1.02)));
      this.capsule.position.copy(p); this.capsule.rotation.set(Math.cos(t * 0.5) * 0.05 * (1 - k), Math.atan2(fx, fz), Math.sin(t * 0.7) * 0.06 * (1 - k));
      if (k >= 1) { s.chute = 2; this.G.audio.boom?.(this.root.localToWorld(LAND.clone())); for (let i = 0; i < 30; i++) { const a = Math.random() * 6.28; this.puffs3.emit(LAND.x + Math.cos(a), 0.3, LAND.z + Math.sin(a), Math.cos(a) * 3, 0.6, Math.sin(a) * 3, 1, 4, 5, 0xc8b890, 0.5, 0.8); } }
    }
    if (s.chute >= 2) {
      // the canopy sags down onto the grass beside it
      this.sag = damp(this.sag || 0, 1, 0.7, dt); this.chute.rotation.z = -this.sag * 1.3; this.chute.position.set(this.sag * 7, -2.2 - this.sag * 2.4, 0); this.chute.scale.y = 1 - this.sag * 0.6;
    }
    // the recovery team runs over: one to the hatch, the doctor and the officer beside it
    const [opener, doctor, officer] = this.team, spots = [spot(1.75, -0.8), spot(2.5, 1.7), spot(2.2, -2.4)];
    const mouth = this.cap.mouth(_a, 0.5); this.capsule.parent.worldToLocal(mouth);
    if (s.rec >= 1) this.team.forEach((P, i) => {
      if (P.busy) return;
      if (!walkToward(P, spots[i].x, spots[i].z, dt, { speed: 3.0 })) return;
      P.there = true; P.look = s.rec >= 4 ? (i === 1 ? this.strelka : this.belka).g.position.clone().setY(0.3) : mouth.clone();
      const face = Math.atan2(mouth.x - P.g.position.x, mouth.z - P.g.position.z); P.g.rotation.y = damp(P.g.rotation.y, face, 5, dt);
      P.pose = i === 0 && s.rec === 2 ? 'work' : s.rec >= 4 && i !== 1 ? 'cheer' : 'idle';
    });
    // (Adults pull the hatch off themselves: a soft glow on it shows where to reach)
    if (!this.hatchGlow) { this.hatchGlow = glowSprite(0xfff0b0, 0.9, 0); this.capsule.parent.add(this.hatchGlow); this.hatchIt = this.touchable('hatch', () => this.cap.mouth(_b, 1.1), { hint: 'Reach out to the round hatch and pull it off (TRIGGER)', deskHint: 'Click the round hatch to pull it off', r: 0.55 }); }
    this.hatchGlow.position.copy(mouth); this.hatchGlow.material.opacity = s.want === 'hatch' ? 0.45 + 0.3 * Math.sin(t * 5) : 0;
    // the hatch comes off: there they are
    if (s.rec >= 3) { this.hatchK = Math.min(1, (this.hatchK || 0) + dt * 0.9); this.cap.open(ease(this.hatchK)); }
    for (const A of this.cap.dogs) A.mode = 'wag';
    this.lamp.position.copy(mouth); this.lamp.intensity = s.rec >= 3 && s.rec < 5 ? 1.2 : 0; this.lamp.distance = 2.5; this.lamp.color.setHex(0xffe8c8);
    // out they come, one after the other: a hop down, then off through the grass
    if (s.rec >= 4) {
      this.outT = (this.outT || 0) + dt * F;
      [[this.belka, this.cap.dogs[0], 0, [spot(3.2, 2.6), spot(4.6, -1.6), spot(CLOSE.distanceTo(LAND) - 1.25, 0.3)]], [this.strelka, this.cap.dogs[1], 1.3, [spot(3.0, 0.4), spot(2.9, 1.5)]]].forEach(([A, inside, t0, route]) => {
        if (this.outT < t0) return;
        if (!A.out) { A.out = 1; A.g.visible = true; inside.g.visible = false; A.from = mouth.clone(); A.land = spot(2.1, A === this.belka ? -0.2 : 0.3, V(0, 0, 0)); A.route = route; A.speed = 2.7; A.g.rotation.y = Math.atan2(fx, fz); }
        if (A.out === 1) { const k = clamp01((this.outT - t0) / 0.6); A.g.position.lerpVectors(A.from, A.land, k); A.g.position.y += Math.sin(k * Math.PI) * 0.3; A.mode = 'walk'; if (k >= 1) A.out = 2; }
        else if (A.out === 2 && !A.to) { if (A.route.length) A.to = A.route.shift(); else A.out = 3; }
        else if (A.out === 3 && !A.held) { A.mode = 'wag'; A.g.rotation.y = damp(A.g.rotation.y, Math.atan2(CLOSE.x - A.g.position.x, CLOSE.z - A.g.position.z) + (A === this.strelka ? 0.8 : 0), 4, dt); }
      });
      // the doctor scoops Strelka up
      const St = this.strelka;
      if (St.out === 3 && doctor.there) {
        St.held = Math.min(1, (St.held || 0) + dt * 0.9); doctor.busy = true; doctor.pose = 'hold'; doctor.look = St.g.position.clone();
        const fwd = _b.set(Math.sin(doctor.g.rotation.y), 0, Math.cos(doctor.g.rotation.y));
        doctor.g.rotation.y = damp(doctor.g.rotation.y, Math.atan2(CLOSE.x - doctor.g.position.x, CLOSE.z - doctor.g.position.z), 2, dt);
        _a.copy(doctor.g.position).addScaledVector(fwd, 0.34).setY(1.02); St.g.position.lerp(_a, Math.min(1, dt * 5 * St.held + 0.02)); St.g.rotation.y = doctor.g.rotation.y + 1.2; St.mode = 'wag';
      }
    }
    if (!this.belka.out) this.belka.g.visible = false; if (!this.strelka.out) this.strelka.g.visible = false;
    // (later) Strelka's puppies come tumbling through the grass to you
    this.pups.forEach((P, i) => {
      P.g.visible = !!s.pups; if (!s.pups) return;
      if (!P.out) { P.out = 1; P.speed = 1.6 + i * 0.3; P.g.position.copy(spot(6.5 + i, 6 + i * 0.8)); P.to = spot(CLOSE.distanceTo(LAND) - 1.3 - (i % 2) * 0.35, -0.5 + i * 0.75); }
      if (!P.to) P.mode = 'wag';
    });
    this.puffs3.update(this.G, dt, [1, 0, 0], 0);
  }

  // ---------- 8. Cape Canaveral, 31 January 1961: Ham's rocket ----------
  buildHamPad() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(171);
    g.add(groundPlane({ size: 4000, seg: 140, h: (x, z) => (x > 500 ? -2 : (N(x / 60, z / 60) - 0.5) * 0.7 * clamp01((Math.hypot(x, z) - 20) / 60)), color: (x, z, c) => { const m = N(x / 8, z / 8); if (x > 470) c.setRGB(0.78, 0.72, 0.56); else { c.setRGB(0.34 + m * 0.1, 0.4 + m * 0.1, 0.22); const sd = clamp01((N(x / 26 + 5, z / 26) - 0.56) * 9); c.r += (0.72 - c.r) * sd; c.g += (0.66 - c.g) * sd; c.b += (0.5 - c.b) * sd; } } }));
    const S = sea({ size: 8000, col: 0x1a4a6a, sky: 0x9ac0e0, sun: V(0.5, 0.5, 0.4) }); S.position.set(4500, -1.2, 0); g.add(S); this.hamSea = S;
    // the pad: a concrete apron, the launch stand, the red gantry rolled back, floodlight towers
    k.box(60, 0.3, 50, 0xb0aca4, [HAM_AT.x, 0.15, HAM_AT.z]); k.box(3.2, 1.0, 3.2, 0x6a6e70, [HAM_AT.x, 0.8, HAM_AT.z]);
    lattice(k, HAM_AT.x - 22, HAM_AT.z - 2, 6, 6, 26, { step: 3.2, floors: true });
    for (const sz of [-1, 1]) k.box(60, 0.2, 0.3, 0x5a5a5a, [HAM_AT.x - 10, 0.35, HAM_AT.z - 2 + sz * 3]);
    for (const [x, z] of [[-40, -40], [40, -40]]) floodTower(k, HAM_AT.x + x, HAM_AT.z + z, Math.atan2(-x, -z), 20);
    // the road you watch from, its fence, and the van that brought Ham out to the pad
    k.box(600, 0.06, 6, 0x4a4a48, [0, 0.03, 4]);
    for (let i = 0; i < 40; i++) k.box(0.1, 1.0, 0.1, 0x8a8478, [-60 + i * 3, 0.5, -0.5]);
    for (const y of [0.45, 0.9]) k.box(120, 0.04, 0.04, 0x9a948a, [0, y, -0.5]);
    k.box(2.0, 1.9, 4.6, 0xe8e8e0, [-9, 1.25, 4.4]); k.box(2.02, 0.5, 1.2, 0x2a3a4a, [-9, 1.75, 6.1]); k.box(2.04, 0.25, 4.62, 0x2a5a9a, [-9, 1.0, 4.4]); for (const [x, z] of [[-10, 3], [-8, 3], [-10, 5.9], [-8, 5.9]]) k.cyl(0.36, 0.36, 0.25, 12, 0x1a1a1a, [x, 0.36, z], [0, 0, Math.PI / 2]);
    g.add(k.mesh(FLAT));
    const r = rng(112);
    g.add(grove('palm', Array.from({ length: 12 }, () => ({ x: -60 + r() * 120, z: 10 + r() * 60, s: 0.8 + r() * 0.4 })), { seed: 14, detail: 'mid' }).group);
    g.add(grove('bush', Array.from({ length: 30 }, () => ({ x: -90 + r() * 180, z: 8 + r() * 70, s: 0.7 + r() * 0.6 })), { seed: 16 }).group);
    g.add(capeDressing({ at: HAM_AT, r: 48, seaX: 470, road: 4, seed: 15 }));
    this.clock = countClock(3.0); this.clock.g.position.set(-6.5, 0, -6); this.clock.g.rotation.y = 0.5; g.add(this.clock.g);
    this.hamFolk = [];
    for (const [x, z, look] of [[-2.4, 1.2, { kind: 'labcoat', coat: 0xe8e8e0 }], [2.2, 1.5, { kind: 'shirt', coat: 0xe8e8e0, tie: 0x2a2a5a, hat: 'none' }], [3.5, 2.3, { kind: 'jacket', coat: 0x5a4a3a, hat: 'fedora' }]]) { const P = makeFolk({ ...look, seed: 440 + this.hamFolk.length }); P.g.position.set(x, 0, z); P.g.rotation.y = Math.atan2(HAM_AT.x - x, HAM_AT.z - z); P.look = HAM_AT.clone().setY(18); g.add(P.g); this.hamFolk.push(P); this.people.push(P); }
    this.puffsH = new Puffs(1000); g.add(this.puffsH.mesh);
    this.redstone = new Rocket(g, { parts: [{ M: M.mercury_redstone, y: 1.17 }], engines: [{ x: 0, z: 0, y: 0.1, len: 6, width: 1.1, kind: 'kero' }], size: 0.6, hold: 1.0, accel: 7, az: 100, tilt: 25, tiltAt: 900, env: envMap('day'), trench: 0, glowEnd: 40, trailEnd: 35 });
    this.redstone.place(HAM_AT.x, 1.3, HAM_AT.z);
    this.addScene('hampad', { group: g, bounds: 2.5, place: { lat: 28.5, year: 1961, sunLon: 311 }, amb: 0.5, fogFar: 4500, mist: 0.02,
      sky: () => { this.G.sky.set(150, 38); },
      update: (dt, t) => { this.hamSea.userData.update?.(t); this.redstone.update(dt, t, this.F); this.puffsH.update(this.G, dt * this.F, [2, 0, 1], this.redstone.flash || 0); for (const P of this.hamFolk) { P.pose = this.redstone.rising ? 'gasp' : 'idle'; if (this.redstone.rising) P.look = this.redstone.group?.position.clone() || P.look; } if (this.redstone.light === null) this.redstone.light = this.flameLight; } });
  }

  // ---------- 8. The recovery ship, the Atlantic: Ham ----------
  buildShip() {
    const g = new THREE.Group(), k = new Kit();
    const S = sea({ size: 9000, col: 0x1a4a6a, sky: 0x8ab0d0, sun: V(0.4, 0.6, -0.7) }); S.position.y = -5; g.add(S); this.shipSea = S;
    // the deck: grey steel planking, railings, a deckhouse with portholes, a crane
    const deck = quad(18, 34, surfMat('deck', '#8a8e88'), 2); deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, -6); g.add(deck);
    k.box(18, 5, 34, 0x5a6068, [0, -2.55, -6]);
    for (const sx of [-1, 1]) { for (let i = 0; i < 18; i++) k.cyl(0.03, 0.03, 1.0, 4, 0x8a8e92, [sx * 8.9, 0.5, -22 + i * 2]); for (const y of [0.5, 1.0]) k.box(0.05, 0.05, 34, 0x8a8e92, [sx * 8.9, y, -6]); }
    { const dh = shipPiece('deckhouse', { z: -19 });      // the superstructure: bridge, portholes, funnel, mast (Blender set)
      if (dh) g.add(dh); else { k.box(12, 6, 7, 0x9a9ea0, [0, 3, -19]); k.box(8, 3, 5, 0x9a9ea0, [0, 7.5, -19.5]); for (let i = 0; i < 5; i++) k.cyl(0.25, 0.25, 0.1, 12, 0x2a3a4a, [-4 + i * 2, 4, -15.45], [Math.PI / 2, 0, 0]); } }
    // deck fittings: bollards, vents, hatches, a hose reel, life rafts on the rails, fire buckets
    for (const sx of [-1, 1]) { for (const z of [-13, -2, 8]) { k.cyl(0.16, 0.2, 0.5, 8, 0x3a3e42, [sx * 8.1, 0.25, z]); k.cyl(0.16, 0.2, 0.5, 8, 0x3a3e42, [sx * 8.1, 0.25, z + 0.7]); k.box(0.5, 0.08, 1.3, 0x3a3e42, [sx * 8.1, 0.04, z + 0.35]); } for (const z of [-9, 4]) k.cyl(0.32, 0.32, 1.1, 10, 0xe8e4d8, [sx * 8.75, 1.0, z], [Math.PI / 2, 0, 0]); k.cyl(0.4, 0.5, 0.3, 10, 0xa8acb0, [sx * 6.8, 1.3, -14.4]); k.cyl(0.2, 0.2, 1.2, 8, 0xa8acb0, [sx * 6.8, 0.6, -14.4]); }
    k.box(1.6, 0.14, 1.6, 0x4a4e52, [-4.6, 0.07, 6]); k.cyl(0.12, 0.12, 0.06, 8, 0x8a8e92, [-4.6, 0.17, 6]); k.cyl(0.45, 0.45, 0.3, 12, 0xb02a20, [7.6, 0.6, -15.2], [0, 0, Math.PI / 2]); for (let i = 0; i < 3; i++) k.cyl(0.14, 0.11, 0.3, 8, 0xb02a20, [-7.8 + i * 0.36, 0.15, -15.2]);
    // the crane: a yellow mast with a cab, and the cradle the capsule will sit in
    k.cyl(0.38, 0.5, 8, 10, 0xc8a040, [MAST.x, 4, MAST.z]); k.box(1.5, 1.3, 1.5, 0xb89030, [MAST.x, 1.2, MAST.z]); k.box(1.52, 0.5, 0.9, 0x2a3a4a, [MAST.x, 1.5, MAST.z + 0.31]); k.cyl(0.9, 0.9, 0.2, 14, 0x5a5e60, [MAST.x, 0.1, MAST.z]);
    k.cyl(1.0, 1.12, 0.3, 20, 0x3a3e42, [CRADLE.x, 0.15, CRADLE.z]); k.cyl(0.98, 0.98, 0.14, 20, 0x8a6a42, [CRADLE.x, 0.33, CRADLE.z]);
    k.box(0.9, 0.7, 0.7, 0x6a5a3a, [HAM_SEAT.x, 0.35, HAM_SEAT.z], [0, 0.5, 0]); k.box(0.94, 0.04, 0.74, 0x4a3e28, [HAM_SEAT.x, 0.68, HAM_SEAT.z], [0, 0.5, 0]);
    // crates, coiled ropes, a life ring
    for (const [x, z] of [[1.2, -2.0], [5, -8], [-6, -10]]) k.box(0.9, 0.7, 0.7, 0x6a5a3a, [x, 0.35, z]);
    for (const [x, z] of [[6.5, -2], [-7, 0]]) k.add(new THREE.TorusGeometry(0.35, 0.08, 4, 12), 0xc8b890, [x, 0.08, z], [Math.PI / 2, 0, 0]);
    k.add(new THREE.TorusGeometry(0.35, 0.09, 6, 14), 0xe8642a, [8.7, 1.2, -6], [0, Math.PI / 2, 0]);
    g.add(k.mesh(FLAT));
    // the crane's boom swings on the mast; its cable runs down to the hook
    this.boom = new THREE.Group(); this.boom.position.set(MAST.x, 8, MAST.z); g.add(this.boom);
    { const bk = new Kit(), L = Math.hypot(REACH, 3); bk.box(0.34, 0.34, L, 0xc8a040, [0, 1.5, REACH / 2], [-Math.atan2(3, REACH), 0, 0]); bk.box(0.5, 0.5, 1.4, 0x8a6a20, [0, -0.1, -0.6]); bk.cyl(0.14, 0.14, 0.4, 10, 0x3a3a3a, [0, 3, REACH], [0, 0, Math.PI / 2]); bk.tube([[0, 0.4, -1.1], [0, 3.1, REACH]], 0.02, 0x2a2a2a, 3); this.boom.add(bk.mesh(FLAT)); }
    this.boom.rotation.y = SEA_ANG;
    this.cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); g.add(this.cable);
    // Ham's capsule: down under its parachute, in the water, up on the hook, and onto the cradle
    this.hc = hamCapsule(M.mercury, envMap('day'), { k: 0.8 }); g.add(this.hc.g); this.hc.g.visible = false;
    { const sk = new Kit(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; sk.tube([[Math.cos(a) * 0.38, 2.0, Math.sin(a) * 0.38], [0, 3.6, 0]], 0.012, 0x2a2a2a, 3); } sk.add(new THREE.TorusGeometry(0.09, 0.02, 6, 12), 0x8a8a8a, [0, 3.66, 0]); this.hc.g.add(sk.mesh(FLAT)); this.sling = this.hc.g.children[this.hc.g.children.length - 1]; this.sling.visible = false; }
    this.seaChute = redChute(4.5); this.seaChute.visible = false; g.add(this.seaChute);
    this.drips = new Puffs(260, { floor: -6 }); g.add(this.drips.mesh);
    this.ham = this.hc.ham;
    this.sailors = [];
    for (const [x, z, y, look] of [[-2.6, -1.4, 0.6, { kind: 'sailor', hat: 'sailor', coat: 0xe8e8e0 }], [-0.6, -3.2, -0.8, { kind: 'uniform', hat: 'peaked', coat: 0x2a2a3a }], [2.6, -4.6, -1.6, { kind: 'sailor', hat: 'sailor', coat: 0x2a3a5a }], [-5.8, -2.0, 1.2, { kind: 'coverall', hat: 'hardhat', coat: 0x4a5a6a }]]) { const P = makeFolk({ ...look, seed: 150 + x * 3 }); P.g.position.set(x, 0, z); P.g.rotation.y = y; g.add(P.g); P.home = P.g.position.clone(); P.yaw0 = y; this.sailors.push(P); this.people.push(P); }
    this.people.push(this.ham);
    // the apple on the crate beside you
    const ak = new Kit(); ak.ball(0.045, 1, 0xc0281a, [0, 0, 0], 0, [1, 0.9, 1]); ak.cyl(0.004, 0.004, 0.03, 4, 0x4a3a1a, [0, 0.045, 0]); ak.box(0.03, 0.002, 0.015, 0x4a8a2a, [0.012, 0.05, 0], [0, 0, 0.5]);
    this.apple = ak.mesh(FLAT); this.appleHome = V(1.0, 0.75, -1.85); this.apple.position.copy(this.appleHome); g.add(this.apple);
    this.appleIt = this.touchable('apple', () => this.apple.getWorldPosition(_a), { hint: 'Pick up the apple and hand it to Ham (TRIGGER)', deskHint: 'Click the apple to give it to Ham', r: 0.3 });
    this.addScene('ship', { group: g, bounds: 1.5, place: { lat: 28, year: 1961, sunLon: 311 }, amb: 0.5, fogFar: 6000, mist: 0.02,
      sky: () => { this.G.sky.set(200, 34); },
      update: (dt, t) => this.shipUpdate(dt, t, g),
      beds: [{ kind: 'surf', at: V(10, -4, -6), vol: 0.25, ref: 8 }] });
  }
  shipUpdate(dt, t, g) {
    const s = this.s, F = this.F, G = this.G, C = this.hc, H = this.ham;
    this.shipSea.userData.update(t);
    g.rotation.z = Math.sin(t * 0.4) * 0.008; g.rotation.x = Math.sin(t * 0.31) * 0.006;   // a gentle roll (tiny: comfort)
    const tip = (ang, out) => out.set(MAST.x + Math.sin(ang) * REACH, 11, MAST.z + Math.cos(ang) * REACH);
    this.seaT = (this.seaT || 0) + dt * F; const T = this.seaT;
    let hook = null;
    if (s.sea === 1) {
      // down it comes under the red and white parachute, and into the sea
      C.g.visible = true; const k = clamp01(T / 9);
      C.g.position.lerpVectors(SPLASH0, SPLASH, k); C.g.rotation.set(Math.sin(t * 0.8) * 0.08 * (1 - k), 0.4, Math.cos(t * 0.6) * 0.08 * (1 - k));
      this.seaChute.visible = true; this.seaChute.position.copy(C.g.position).add(_a.set(0, 14.6, 0));
      if (k >= 1) { s.sea = 2; this.seaT = 0; wave(G, this.root.localToWorld(SPLASH.clone()), 0.5); for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, v = 2 + Math.random() * 5; this.drips.emit(SPLASH.x + Math.cos(a) * 0.8, -4.6, SPLASH.z + Math.sin(a) * 0.8, Math.cos(a) * v, 5 + Math.random() * 6, Math.sin(a) * v, 0.5, 2.2, 1.8, 0xe8f4ff, 0.7, 0.3); } }
    } else if (s.sea === 2) {
      // bobbing in the swell, the parachute settling onto the water
      C.g.position.copy(SPLASH).setY(SPLASH.y + Math.sin(t * 1.3) * 0.12); C.g.rotation.set(0.2 + Math.sin(t * 0.9) * 0.1, 0.4, Math.sin(t * 1.1) * 0.12);
      const k = clamp01(T / 4); this.seaChute.position.set(SPLASH.x + k * 7, lerp(SPLASH.y + 14.6, -4.9, ease(k)), SPLASH.z - k * 3); this.seaChute.scale.set(1 + k * 0.3, 1 - k * 0.85, 1 + k * 0.3);
    } else if (s.sea >= 3) {
      this.seaChute.visible = false; C.g.visible = true; this.sling.visible = s.sea < 5 || this.boom.rotation.y < DECK_ANG - 0.01;
      // alongside: the hook goes down, the capsule comes up streaming water, swings over the rail and onto its cradle
      const kLift = ease(clamp01((T - 2.5) / 5)), kSwing = ease(clamp01((T - 7) / 6)), kDown = ease(clamp01((T - 13) / 3.5));
      const ang = s.sea >= 5 ? DECK_ANG : lerp(SEA_ANG, DECK_ANG, kSwing); this.boom.rotation.y = ang;
      hook = tip(ang, _b);
      if (s.sea < 5) {
        const y = lerp(lerp(-5.35 + Math.sin(t * 1.3) * 0.1 * (1 - kLift), 3.2, kLift), 0.42, kDown), sw = (1 - kDown) * kLift;
        C.g.position.set(hook.x + Math.sin(t * 1.1) * 0.12 * sw, y, hook.z + Math.cos(t * 0.9) * 0.1 * sw);
        C.g.rotation.set((1 - kLift) * 0.2 + Math.sin(t * 1.1) * 0.03 * sw, lerp(0.4, HATCH_YAW, kSwing), Math.sin(t * 0.9) * 0.03 * sw);
        if (kLift > 0.02 && kDown < 0.9 && Math.random() < dt * 40) { const a = Math.random() * 6.28; this.drips.emit(C.g.position.x + Math.cos(a) * 0.85, y + 0.2, C.g.position.z + Math.sin(a) * 0.85, 0, -1, 0, 0.12, 0.2, 1.4, 0xd8ecff, 0.7, 0.05); }
        if (kLift > 0 && !this.liftSnd) { this.liftSnd = 1; clank(G, this.root.localToWorld(C.g.position.clone()), 0.4); }
        if (kDown >= 1) { s.sea = 5; this.seaT = 0; clank(G, this.root.localToWorld(CRADLE.clone()), 0.5); }
      }
    }
    // the cable, from the boom's tip to the sling (or hanging loose)
    { const top = hook || tip(this.boom.rotation.y, _b); const by = s.sea >= 3 && s.sea < 5 ? (T < 2.5 ? lerp(8, -1.6, ease(T / 2.5)) : C.g.position.y + 3.68) : 8.5; this.cable.position.set(top.x, (11 + by) / 2, top.z); this.cable.scale.y = Math.max(0.1, 11 - by); }
    // on the deck: a sailor undoes the hatch, lifts Ham out, and sits him on a crate
    const hand = this.sailors[0];
    if (s.sea === 5) {
      const door = _a.copy(CRADLE).add(_c.set(Math.cos(HATCH_YAW), 0, -Math.sin(HATCH_YAW)).multiplyScalar(1.5));
      if (walkToward(hand, door.x, door.z, dt, { speed: 1.4 })) {
        hand.g.rotation.y = damp(hand.g.rotation.y, Math.atan2(CRADLE.x - hand.g.position.x, CRADLE.z - hand.g.position.z), 6, dt); hand.pose = 'work';
        this.doorT = (this.doorT || 0) + dt * F; if (this.doorT > 1 && !this.doorSnd) { this.doorSnd = 1; clank(G, null, 0.3); }
        if (this.doorT > 2.4) { C.open(1); hiss(G, null, 0.15, 0.8); H.g.rotation.y = Math.PI / 2; s.sea = 6; this.seaT = 0; }
      }
    } else if (s.sea === 6) {
      // there he is, looking out; then out he comes into the sailor's arms
      hand.pose = T > 1.6 ? 'hold' : 'idle'; hand.look = H.g.getWorldPosition(V(0, 0, 0)).sub(this.root.position); H.mode = 'wag';
      if (T > 2.2) { g.attach(H.g); H.from = H.g.position.clone(); s.sea = 7; this.seaT = 0; }
    } else if (s.sea >= 7) {
      const fwd = _c.set(Math.sin(hand.g.rotation.y), 0, Math.cos(hand.g.rotation.y)), arms = _a.copy(hand.g.position).addScaledVector(fwd, 0.36).setY(0.92);
      if (s.sea === 7) { const k = ease(clamp01(T / 1.1)); H.g.position.lerpVectors(H.from, arms, k); H.g.position.y += Math.sin(k * Math.PI) * 0.25; H.g.rotation.y = hand.g.rotation.y + Math.PI * (1 - k) * 0.5; hand.pose = 'hold'; if (k >= 1) { s.sea = 8; this.seaT = 0; } }
      else if (s.sea === 8) {
        // carried across to the crate
        const by = _b.set(HAM_SEAT.x - 0.62, 0, HAM_SEAT.z - 0.5); const there = walkToward(hand, by.x, by.z, dt, { speed: 1.0 }); hand.pose = 'hold';
        H.g.position.copy(arms); H.g.rotation.y = hand.g.rotation.y; H.mode = 'idle';
        if (there) { hand.g.rotation.y = damp(hand.g.rotation.y, Math.atan2(HAM_SEAT.x - hand.g.position.x, HAM_SEAT.z - hand.g.position.z), 6, dt); this.setT = (this.setT || 0) + dt * F; if (this.setT > 0.8) { H.from = H.g.position.clone(); s.sea = 9; this.seaT = 0; } }
      } else if (s.sea === 9) {
        const k = ease(clamp01(T / 1.0)); H.g.position.lerpVectors(H.from, HAM_SEAT, k); H.g.rotation.y = damp(H.g.rotation.y, HAM_YAW, 4, dt); hand.pose = 'hold';
        if (k >= 1) { s.sea = 10; this.seaT = 0; }
      } else {
        H.g.position.copy(HAM_SEAT); H.g.rotation.y = damp(H.g.rotation.y, HAM_YAW, 4, dt);
        if (!walkToward(hand, -2.9, -1.2, dt, { speed: 1.0 })) hand.look = null; else { hand.g.rotation.y = damp(hand.g.rotation.y, Math.atan2(HAM_SEAT.x - hand.g.position.x, HAM_SEAT.z - hand.g.position.z), 5, dt); hand.pose = s.apple === 2 ? 'cheer' : 'idle'; }
      }
    }
    // everyone watches the capsule, then Ham
    const watch = (s.sea >= 6 ? H.g.getWorldPosition(V(0, 0, 0)).sub(this.root.position).setY(1.0) : C.g.position.clone().setY(Math.max(1, C.g.position.y + 1)));
    this.sailors.forEach((P, i) => { if (i === 0 && s.sea >= 5) { if (s.sea >= 10) P.look = watch; return; } P.look = watch; P.g.rotation.y = damp(P.g.rotation.y, Math.atan2(watch.x - P.g.position.x, watch.z - P.g.position.z), 2, dt); P.pose = s.apple === 2 && i !== 3 ? 'cheer' : s.sea === 1 && i === 1 ? 'point' : 'idle'; if (P.pose === 'point') P.pointAt = this.root.localToWorld(C.g.position.clone()); });
    // the apple: from your crate to his hands
    if (s.apple === 1) { this.appleK = Math.min(1, (this.appleK || 0) + dt * 0.9); const to = _a.copy(HAM_SEAT).add(_b.set(Math.sin(HAM_YAW) * 0.2, 0.5, Math.cos(HAM_YAW) * 0.2)); this.apple.position.lerpVectors(this.appleHome, to, ease(this.appleK)); this.apple.position.y += Math.sin(this.appleK * Math.PI) * 0.4; if (this.appleK >= 1) s.apple = 2; }
    if (s.sea >= 10) H.mode = s.apple === 2 ? 'eat' : (Math.sin(t * 0.7) > 0.2 ? 'wag' : 'idle');
    this.drips.update(G, dt, [0.3, 0, 0], 0);
  }

  // indoors and under grey skies: turn the Sun down (sun) and the sky's fill (fill)
  dim(sun, fill) { const S = this.G.sky; S.sunLight.intensity *= sun; S.hemi.intensity *= fill; }

  beds() { return [
    { kind: 'leaves', at: V(6, 6, -6), vol: 0.1, ref: 10, wide: true, on: (ch) => ch.cur === 'yard' },
    { kind: 'room', vol: 0.08, on: (ch) => ch.cur === 'home' || ch.cur === 'office' || ch.cur === 'press' },
    { kind: 'leaves', at: V(30, 2, -30), vol: 0.08, ref: 40, wide: true, on: (ch) => ch.cur === 'pad' || ch.cur === 'field' },
    { kind: 'surf', at: V(400, 0, -100), vol: 0.14, ref: 150, wide: true, on: (ch) => ch.cur === 'cape' },
    { kind: 'surf', at: V(10, -4, -6), vol: 0.3, ref: 8, on: (ch) => ch.cur === 'ship' },
  ]; }

  // ---------- The story ----------
  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    // 1. Moscow, autumn 1957
    await this.go(D, 'yard', 0, 0.1, { x: 0, z: 0.6 });
    s.guide = [-1.6, 1.9, -2.6];
    const l1 = D.sayAsync('ch15_01');
    await D.cue('a little stray dog'); s.gaz = 1; s.guide = [-1.2, 1.6, -2.4];
    await l1;
    await D.say('ch15_02');
    s.gaz = 2;
    await D.say('ch15_03');
    // Korolev comes in through the gate
    s.gate = 1; s.guide = [4, 2.4, -3];
    const l4 = D.sayAsync('ch15_04');
    await l4; await D.until(() => s.gate >= 2, fast ? 1 : 8);
    this.korolev.pose = 'talk';
    await D.say('ch15_05');
    this.korolev.pose = 'idle';
    // 2. The night before: Yazdovsky's flat
    await this.go(D, 'home', 0, 0.9, { x: 0, z: 1.1 });
    s.guide = [-1.0, 1.7, -1.4];
    await D.say('ch15_06');
    await this.ask(D, 'pat', { hint: this.patIt.hint, deskHint: this.patIt.deskHint, after: 1.2, timeout: 8 });
    s.pat = 2; await D.wait(fast ? 0.3 : 1.5);
    // 3. Baikonur, dawn on the 3rd of November
    await this.go(D, 'pad', 0, 1.0, { x: 0, z: 0 });
    s.guide = [-5, 3, -12];
    await D.say('ch15_07');
    await D.wait(fast ? 0.2 : 1);
    await this.countdown(D, 10, { voice: 'ru' });
    this.r7.ignite(G, { listener: V(0, 1.6, 0), puffs: this.puffs, roarVol: 2.2, secs: 30 });
    await D.until(() => this.r7.T > 22, fast ? 6 : 40);
    // quietly, Sputnik 2 above the Earth at sunrise
    await this.go(D, 'orbit', 0, 1.4, { x: 0, z: 0 });
    s.guide = [-1.6, 1.8, -4];
    await D.say(this.pick(D, 'ch15_08', 'ch15_09'));   // Laika does not come home: the lament begins (js/music.js)
    await D.wait(fast ? 0.3 : 6);
    // 4. Huntsville, Alabama (the lament ends with Laika's scene: it must not play on into von Braun's office)
    G.music?.stop?.(2.5);
    await this.go(D, 'office', 0, 1.0, { x: 0, z: 1.2 });
    s.guide = [-1.3, 2.0, -1.2];
    await D.say('ch15_10');
    s.vbTurn = 1;
    await D.wait(fast ? 0.2 : 1.2);
    await D.say('ch15_11');
    // 5. Cape Canaveral, 31 January 1958
    await this.go(D, 'cape', yawTo(bearing(JUNO_AT.x, JUNO_AT.z)), 1.0, { x: 0, z: 0 });
    s.guide = [9, 6, -50];
    const l12 = D.sayAsync('ch15_12');
    await D.cue('a tub'); s.spin = 1; s.guide = [-26, 20, -240];
    await l12;
    await D.wait(fast ? 0.2 : 1);
    await this.countdown(D, 10);
    this.juno.ignite(G, { listener: V(0, 1.6, 0), puffs: this.puffs2, roarVol: 1.8, secs: 26 });
    await D.until(() => this.juno.T > 16, fast ? 5 : 30);
    // Explorer 1 in orbit, and what it found
    await this.go(D, 'belts', 0, 1.2, { x: 0, z: 0 });
    s.guide = [1.6, 1.6, -3.5];
    const l13 = D.sayAsync('ch15_13');
    await D.cue('belts of invisible'); s.belts = 1; shimmer(G, 3, 0.12); s.guide = [6, 4, -40];
    await l13;
    await D.wait(fast ? 0.3 : 2);
    // 6. The press room
    await this.go(D, 'press', 0, 1.0, { x: 0, z: -0.4 });
    s.guide = [-2.4, 2.4, -2.6];
    await D.say('ch15_14');
    await this.ask(D, 'lift', { hint: this.liftIt.hint, deskHint: this.liftIt.deskHint, after: 1.0, timeout: 20 });
    s.lift = 1; applause(G, null, 4, 0.25);
    await D.wait(fast ? 0.4 : 4);
    // 7. Belka and Strelka: round the Earth, and home
    s.orb = 'dogs'; this.orbT = 0;
    await this.go(D, 'orbit', yawTo(318), 1.0, { x: 0, z: 0 });
    s.guide = [-3.4, 2.2, -4.2];
    await D.say('ch15_15');
    await D.until(() => this.orbT > 10.5, fast ? 1 : 6);
    s.guide = [1.5, 2.1, -2.6];
    await D.say('ch15_15b');
    await D.wait(fast ? 0.3 : 2.5);
    await this.go(D, 'field', yawTo(bearing(LAND.x, LAND.z) - 10), 1.2, { x: 0, z: 0 });
    s.chute = 1; s.guide = [4, 4, -18];
    await D.wait(fast ? 0.5 : 3);
    const l16 = D.sayAsync('ch15_16');   // the music comes in here (js/music.js)
    await l16;
    await D.until(() => s.chute >= 2, fast ? 4 : 30);
    await D.wait(fast ? 0.3 : 1.5);
    // up close: the team runs in, the hatch comes off, and out they come
    this.team.forEach((P, i) => { P.g.position.set(LAND.x - 13 - i * 1.6, 0, LAND.z + 3 + i * 1.4); });
    await this.go(D, 'field', yawTo(bearing(LAND.x - CLOSE.x, LAND.z - CLOSE.z)), 0.8, { x: CLOSE.x, z: CLOSE.z });
    s.rec = 1; s.guide = [LAND.x - 2.4, 2.3, LAND.z + 1];
    let l16b = D.kids ? D.sayAsync('ch15_16b') : null;
    await D.until(() => this.team[0].there, fast ? 2 : 9);
    s.rec = 2; for (let i = 0; i < 3; i++) { clank(G, this.root.localToWorld(LAND.clone().setY(1.2)), 0.3); await D.wait(fast ? 0.1 : 0.8); }
    if (!D.kids) {
      // Adults: step right up beside the opener and pull the hatch off yourself
      const f = _c.subVectors(CLOSE, LAND).normalize(), near = V(LAND.x + f.x * 2.55 + f.z * 0.7, 0, LAND.z + f.z * 2.55 - f.x * 0.7);
      await this.go(D, 'field', yawTo(bearing(LAND.x - near.x, LAND.z - near.z)), 0.5, { x: near.x, z: near.z });
      s.guide = [LAND.x - 2.4, 2.3, LAND.z + 1];
      await D.say('ch15_16c');
      await this.ask(D, 'hatch', { hint: this.hatchIt.hint, deskHint: this.hatchIt.deskHint, after: 1, timeout: 20 });
      clank(G, this.root.localToWorld(LAND.clone().setY(1.2)), 0.4);
      l16b = D.sayAsync('ch15_16b');
    }
    s.rec = 3; hiss(G, this.root.localToWorld(LAND.clone().setY(1.2)), 0.2, 1.0);
    await D.wait(fast ? 0.3 : 2.6);
    s.rec = 4; await l16b;
    await D.until(() => this.belka.out === 3, fast ? 2 : 10);
    s.rec = 5; await D.wait(fast ? 0.3 : 3);
    const l17 = D.sayAsync('ch15_17');
    await D.cue('puppies'); s.pups = true; shimmer(G, 2, 0.1);
    await l17;
    await D.wait(fast ? 0.3 : 3);
    // 8. Ham: the launch
    await this.go(D, 'hampad', yawTo(bearing(HAM_AT.x, HAM_AT.z) - 6), 1.0, { x: 0, z: 2.5 });
    s.guide = [5, 5, -30];
    this.clock.set('T-0:20');
    await D.say('ch15_18');
    await this.countdown(D, 10, { clock: this.clock });
    this.redstone.ignite(G, { listener: V(0, 1.6, 0), puffs: this.puffsH, roarVol: 1.8, secs: 24 });
    await D.until(() => this.redstone.T > 14, fast ? 4 : 26);
    // up above the Earth, at his little window
    s.orb = 'ham'; this.orbT = 0;
    await this.go(D, 'orbit', yawTo(42), 1.2, { x: 0, z: 0 });
    s.guide = [3.2, 2.2, -4];
    await D.until(() => this.orbT > 6.5, fast ? 1 : 8);
    s.guide = [-1.3, 2.1, -2.2];
    await D.say('ch15_18a');
    await D.wait(fast ? 0.3 : 3);
    // down into the Atlantic, and up onto the ship
    await this.go(D, 'ship', yawTo(bearing(SPLASH.x - 0.4, SPLASH.z)), 1.0, { x: 0.4, z: 0 });
    s.sea = 1; this.seaT = 0; s.guide = [-5, 3, -5];
    const l18b = D.sayAsync('ch15_18b');
    await D.until(() => s.sea >= 2, fast ? 3 : 14); await l18b;
    await D.wait(fast ? 0.3 : 2.5);
    await G.ui.fadeOut(0.6); D.check(); s.sea = 3; this.seaT = 0; G.events.emit('placePlayers', { x: 0.4, z: 0, yaw: yawTo(310) }); await G.ui.fadeIn(0.9); D.check();
    s.guide = [-2.4, 2.6, -5.6];
    const l18c = D.sayAsync('ch15_18c');
    await D.until(() => s.sea >= 10, fast ? 12 : 45); await l18c;
    s.guide = [-2.4, 2.0, -3.4];
    await D.say('ch15_18d');
    await this.ask(D, 'apple', { hint: this.appleIt.hint, deskHint: this.appleIt.deskHint, after: 1.0, timeout: 18 });
    s.apple = 1; await D.until(() => s.apple === 2, fast ? 1 : 4);
    await D.wait(fast ? 0.3 : 3);
    await D.say('ch15_19');
    await this.journal.present(D);
  }
}

function drawJournal(g, w, h) {
  g.fillStyle = INK; g.font = 'italic bold 44px Georgia, serif'; g.textAlign = 'left';
  g.fillText('The first travellers, 1957 to 1961', 40, 70);
  g.font = 'italic 26px Georgia, serif';
  // a little dog in a cabin
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(150, 220, 90, 60, 0, 0, 7); g.stroke();
  g.fillStyle = 'rgba(58,42,24,0.12)'; g.beginPath(); g.ellipse(150, 220, 70, 44, 0, 0, 7); g.fill();
  g.fillStyle = INK; g.beginPath(); g.ellipse(150, 232, 34, 18, 0, 0, 7); g.fill(); g.beginPath(); g.arc(186, 212, 15, 0, 7); g.fill(); g.beginPath(); g.moveTo(180, 198); g.lineTo(186, 184); g.lineTo(192, 198); g.fill();
  g.fillText('Laika, Sputnik 2', 70, 320); g.fillText('3 November 1957', 70, 352);
  // Explorer 1 and the belts
  g.strokeStyle = '#4a70b0'; g.lineWidth = 4; g.beginPath(); g.ellipse(520, 230, 150, 60, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(520, 230, 220, 100, 0, 0, 7); g.stroke();
  g.fillStyle = '#4a80c0'; g.beginPath(); g.arc(520, 230, 40, 0, 7); g.fill();
  g.fillStyle = INK; g.fillText('Explorer 1 finds the Van Allen belts', 360, 360);
  // the striped parachute
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f0ece0' : '#d8642a'; g.beginPath(); g.moveTo(830, 220); g.arc(830, 220, 80, Math.PI + i * Math.PI / 8, Math.PI + (i + 1) * Math.PI / 8); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 1.5; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(830 + Math.cos(Math.PI + i * Math.PI / 8) * 80, 220 + Math.sin(Math.PI + i * Math.PI / 8) * 80); g.lineTo(830, 320); g.stroke(); }
  g.fillStyle = INK; g.beginPath(); g.arc(830, 330, 14, 0, 7); g.fill();
  g.fillText('Belka and Strelka', 730, 390); g.fillText('home safe, 1960', 740, 422);
  g.fillText('Ham the chimpanzee, 1961: an apple', 60, 470); g.fillText('for his trouble', 60, 502);
  g.font = 'italic bold 30px Georgia, serif';
  g.fillText('They showed the way. Next: a person.', 40, h - 40);
}
