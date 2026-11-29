// Era 3, Chapter 2 (n 16): "Let's go!" Yuri Gagarin, the first person in space, 12 April 1961.
//
// 1. Night at Baikonur: through the lit window of the little wooden cottage by the pad, Gagarin
//    and Titov asleep. Outside, under the stars, Korolev walks, too worried to sleep; far off, the
//    rocket stands in its floodlights.
// 2. Morning, the medical room: doctors fit the sensors, both men in their orange suits.
// 3. The top of the service tower: the bus far below, Gagarin turns and waves, and climbs into
//    Vostok.
// 4. Inside Vostok: the hatch light, the 32 bolts undone and done up again (clanks round you),
//    "how about some music?", the sealed envelope (Adults open it), "Cedar, this is Dawn", the
//    countdown, "Poyekhali!" The rocket shakes and roars round you (windows still covered).
// 5. Wow: the nose cover blows away and the Earth's curve fills the windows (music, to the end).
//    Siberia, the Pacific, night and city lights and stars, the first sunrise from space; the
//    little globe on the panel turning.
// 6. Outside: retrofire over Africa, the equipment section won't let go (Adults: it tumbles,
//    seen from a distance), then the ball glowing as it falls into the air.
// 7. A farm near Saratov: Gagarin floats down on his own parachute; Anna and Rita stare at the
//    orange figure: "I'm a friend, comrades, a friend!"
// 8. Red Square: the crowds. 9. Huntsville: von Braun hears the news. The journal page.
import * as THREE from 'three';
import { Kit, FLAT, segs } from '../kit.js';
import { Chapter3, D2R, yawTo, bearing, label, Journal } from '../era3/base.js';
import { person, makeFolk, animal, sit, wear, Crowd, rows } from '../era3/folk.js';
import { loadAll, copy, Rocket } from '../era3/craft.js';
import { cabin, panelLamp } from '../era3/cabin.js';
import { Puffs, envMap, roar, cabinRumble, clank, bang, hiss, staticBurst, breath, beep, click } from '../era3/fx.js';
import { earthSpace, groundPlane, spaceSun } from '../era3/worlds.js';
import { room, surfMat, quad, desk, chair, table, shelf, rug, picture, wall, floodTower, lattice, bus, bed, curtains, shadeHex, rot } from '../era3/sets.js';
import { wallArt, hang, coatRack } from '../era3/dressing.js';
import { vbOffice, baikonurDressing } from '../era3/places.js';
import { redSquare, SPASS } from '../era3/redsquare.js';
import { glowSprite, glowPoints, shimmer, whoosh, awe, rumble } from '../wow/fx.js';
import { loadProps } from '../props.js';
import { holdProp, walkToward } from '../people.js';
import { INK } from '../era2/common.js';
import { canvasTex, clamp, lerp, damp } from '../util.js';
import { rng, noise2 } from '../shapes.js';
import { grove } from '../trees.js';

const M = await loadAll(['craft/r7_vostok', 'craft/vostok', 'props/helmet_sk1']);
const PROPS = await loadProps(['house_log', 'tiled_stove', 'soviet_truck']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const ROCKET_FAR = V(520, 0, -900);   // the rocket from the cottage
const _snowCol = new THREE.Color(0xe8ecf0);
const DECK = 31.2;                    // the top platform of the service tower, by Vostok's hatch
const LAND = V(10, 0, -34);           // where Gagarin comes down in the farm field
const R7_AT = V(0, 0, -78);          // the rocket, seen from outside as it lifts off
const MEET = V(0.9, 0, -5.8);         // where he stops to talk to Anna and Rita

export default class Gagarin extends Chapter3 {
  constructor(G) {
    super(G, 16);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { korolev: 0, peek: 0, wave: 0, fairing: 0, count: null, unlocked: 0, orbitT: 0, bolts: 0, envelope: 0, chute: 0, walk: 0, tumble: 0, glow: 0 });
    this.buildNight(); this.buildBedroom(); this.buildPrep(); this.buildTower(); this.buildCabin(); this.buildLiftoff(); this.buildOutside(); this.buildFarm(); this.buildSquare();
    vbOffice(this, 'office', { year: 1961, sunLon: 22, boardLine: 'Mercury-Redstone: 23 days' });
    this.journal = new Journal(this, drawJournal);
    // the radio voices
    Object.assign(G.narration.radio, { ch16_07: 'ussr', ch16_09: 'ussr', ch16_10: 'ussr', ch16_14: 'ussr' });
  }

  // ---------- 1. The cottage at night ----------
  buildNight() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(5);
    g.add(groundPlane({ size: 5000, seg: 120, h: (x, z) => (N(x / 300, z / 300) - 0.5) * 8 * clamp01((Math.hypot(x, z) - 60) / 300), color: (x, z, c) => { const m = N(x / 20, z / 20); c.setRGB(0.42 + m * 0.1, 0.4 + m * 0.08, 0.3); } }));
    // the cottage: a one-storey wooden house, a porch, a lit window on this side
    const cx = 0, cz = -7, W = 7, Dp = 5, H = 2.8;
    const planks = surfMat('boards', '#7a5a3a');
    const R = room(W, Dp, H, { floor: surfMat('boards'), wall: planks, ceil: surfMat('plaster', '#d8d0c0'), windows: [{ side: 's', at: 1.0, y: 0.9, w: 1.1, h: 1.1 }], doors: [{ side: 's', at: -2.2, w: 0.9, h: 2.0 }], skirt: 0x3a2a1a, frame: 0xe8e0c8, outside: surfMat('boards', '#6a4a2e') });
    R.group.position.set(cx, 0, cz); g.add(R.group);
    // the roof (a gable) and the outside walls' planks
    const roofG = new THREE.ConeGeometry(Math.hypot(W, Dp) / 2 + 0.6, 1.6, 4, 1); roofG.rotateY(Math.PI / 4); roofG.scale(W / Math.hypot(W, Dp) * 1.15, 1, Dp / Math.hypot(W, Dp) * 1.3);
    const roof = new THREE.Mesh(roofG, new THREE.MeshLambertMaterial({ color: 0x5a4a3e })); roof.position.set(cx, H + 0.8, cz); g.add(roof);
    // seen from outside: the curtains are drawn (lamplight behind them) and the door is shut
    { const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { for (let x = 0; x < 64; x++) { const f = 0.72 + 0.28 * Math.sin(x * 0.9) ** 2; c.fillStyle = `rgb(${Math.round(232 * f)},${Math.round(170 * f)},${Math.round(92 * f)})`; c.fillRect(x, 0, 1, 64); } }) })); cur.position.set(cx - 1.0, 1.45, cz + Dp / 2 - 0.1); g.add(cur); }
    k.box(0.9, 2.0, 0.06, 0x4a3422, [cx + 2.2, 1.0, cz + Dp / 2 - 0.02]); for (const y of [0.55, 1.5]) k.box(0.7, 0.62, 0.02, 0x5a4028, [cx + 2.2, y, cz + Dp / 2 + 0.02]); k.box(0.04, 0.12, 0.05, 0xb0a060, [cx + 1.88, 1.0, cz + Dp / 2 + 0.05]);
    // the porch: steps and a little roof on posts
    k.box(2.0, 0.2, 1.4, 0x6a4a2a, [cx + 2.2, 0.1, cz + Dp / 2 + 0.7]); for (const sx of [-1, 1]) k.box(0.1, 2.4, 0.1, 0x5a3a22, [cx + 2.2 + sx * 0.9, 1.2, cz + Dp / 2 + 1.3]);
    k.box(2.2, 0.08, 1.6, 0x4a3a2e, [cx + 2.2, 2.4, cz + Dp / 2 + 0.75], [-0.2, 0, 0]);
    k.box(1.4, 0.06, 0.4, 0x6a4a2a, [cx - 2.5, 0.45, cz + Dp / 2 + 0.5]); for (const sx of [-0.6, 0.6]) k.box(0.06, 0.45, 0.3, 0x4a3a2a, [cx - 2.5 + sx, 0.22, cz + Dp / 2 + 0.5]);   // a bench
    // a path of boards toward the pad, a lamp post
    for (let i = 0; i < 14; i++) k.box(1.0, 0.04, 0.4, 0x6a5a42, [cx + 2.2 + i * 0.9, 0.02, cz + Dp / 2 + 2.0 + i * 0.4], [0, -0.42, 0]);
    k.cyl(0.05, 0.06, 3.6, 6, 0x3a3a3a, [6, 1.8, -1]); k.box(0.4, 0.2, 0.3, 0x2a2a2a, [6, 3.6, -1]);
    // far off: the rocket's floodlights
    for (const [x, z] of [[-60, 40], [60, 40], [0, -70]]) floodTower(k, ROCKET_FAR.x + x, ROCKET_FAR.z + z, Math.atan2(-x, -z), 24);
    lattice(k, ROCKET_FAR.x + 9, ROCKET_FAR.z, 5, 5, 34, { step: 3.4 });
    g.add(k.mesh(FLAT));
    this.lampGlow = glowSprite(0xffd8a0, 1.4, 0.8); this.lampGlow.position.set(6, 3.5, -1); g.add(this.lampGlow);
    this.winGlow = glowSprite(0xffc890, 2.2, 0.35); this.winGlow.position.set(cx - 1.0, 1.45, cz + Dp / 2 + 0.3); g.add(this.winGlow);
    // the rocket, far off in its lights
    this.rocketFar = copy(M.r7_vostok, envMap('night'), 0.8); this.rocketFar.position.copy(ROCKET_FAR).setY(1.3); g.add(this.rocketFar);
    for (const [x, z] of [[-60, 40], [60, 40], [0, -70]]) { const s = glowSprite(0xfff4d8, 14, 0.9); s.position.set(ROCKET_FAR.x + x, 25, ROCKET_FAR.z + z); g.add(s); }
    // the rest of the little settlement: the neighbours' houses, birches, a fence, poles to the pad
    if (PROPS.has('house_log')) { const P = PROPS.fresh(); P.add('house_log', -15, 0, -15, 0.3, { h: 5.5 }); P.add('house_log', 16, 0, -22, -0.4, { h: 5.5 }); P.add('house_log', -30, 0, 6, 1.4, { h: 5.5 }); if (PROPS.has('soviet_truck')) P.add('soviet_truck', 12.5, 0, -6.5, 0.5); g.add(P.build()); }
    { const r = rng(77), sp = []; for (const [x, z] of [[-5.5, -8], [-7, -3.5], [5.5, -10.5], [-10, -11], [9, -13], [-4.5, 5], [-12, 2], [19, -8], [-21, -9], [8, 7.5], [-8, -19], [3, -16]]) sp.push({ x, y: 0, z, s: 0.8 + r() * 0.35, yaw: r() * 6 }); g.add(grove('birch', sp, { seed: 62, detail: 'mid', variants: 4, height: 9 }).group); }
    { const fk = new Kit(); for (let i = 0; i < 22; i++) { const x = -9 + i * 1.0; fk.box(0.09, 1.0, 0.09, 0x5a4630, [x, 0.5, 4.2]); if (i < 21) for (const y of [0.35, 0.8]) fk.box(1.0, 0.09, 0.03, 0x6a5238, [x + 0.5, y, 4.2]); }
      for (let i = 0; i < 9; i++) { const x = 14 + i * 34, z = 2 - i * 60; fk.cyl(0.09, 0.12, 7.5, 6, 0x3a2e22, [x, 3.75, z]); fk.box(1.5, 0.1, 0.1, 0x3a2e22, [x, 7.1, z], [0, 0.5, 0]); }
      g.add(fk.mesh(FLAT)); }
    // (v95) the yard and the lane: the steppe's tufts, a rutted lane past the gate, the kitchen garden, a well, a
    // woodpile and chopping block, a washing line, a water butt, an outhouse, a haystack, a handcart, more
    // cottages down the lane with lamplight in their windows
    { const vk = new Kit(), r = rng(163);
      vk.box(5.2, 0.05, 150, 0x5a4e3c, [-2, 0.03, 10.5], [0, Math.PI / 2 + 0.06, 0]); for (const o of [-0.8, 0.8]) vk.box(0.45, 0.03, 150, 0x463c2e, [-2, 0.06, 10.5 + o], [0, Math.PI / 2 + 0.06, 0]);
      for (let i = 0; i < 9; i++) vk.ball(1, 1, 0x2e3a4a, [-40 + i * 11 + r() * 5, 0.045, 10.5 + (r() - 0.5) * 2.4 + (40 - i * 11) * 0.06], null, [0.9 + r() * 1.2, 0.02, 0.5 + r() * 0.5]);   // puddles
      for (let i = 0; i < 900; i++) { const a = r() * 6.283, d = 6 + Math.pow(r(), 0.8) * 200, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(z - 10.5 + x * 0.06) < 3.4 || (Math.abs(x) < 5 && z < -3.5 && z > -10.5) || (x > -15 && x < -8.5 && z > -4 && z < 3)) continue; const s2 = 0.16 + r() * 0.3 + (d > 60 ? 0.3 : 0); vk.add(new THREE.IcosahedronGeometry(s2, 0), [0x5e5a38, 0x545232, 0x66603c, 0x4c4e34][i % 4], [x, s2 * 0.2, z], [0, r() * 6, 0], [1 + r(), 0.5 + r() * 0.6, 1 + r()]); }
      // kitchen garden: dug rows, cabbages, a scarecrow of sticks; its low wattle fence
      for (let i = 0; i < 6; i++) { vk.box(5.6, 0.16, 0.5, 0x3a2e22, [-11.8, 0.08, -3.2 + i * 1.1]); for (let j = 0; j < 7; j++) if (r() < 0.8) vk.ball(0.16, 1, 0x4a6a3a, [-14.3 + j * 0.8, 0.26, -3.2 + i * 1.1], null, [1, 0.8, 1]); }
      for (let i = 0; i < 15; i++) { vk.box(0.06, 0.7, 0.06, 0x4a3a26, [-15.2 + i * 0.5, 0.35, -4.1]); vk.box(0.06, 0.7, 0.06, 0x4a3a26, [-15.2 + i * 0.5, 0.35, 3.1]); } for (const z of [-4.1, 3.1]) for (const y of [0.25, 0.55]) vk.box(7.2, 0.05, 0.04, 0x5a4630, [-11.7, y, z]);
      // the well with its roof and windlass; the woodpile; chopping block with the axe in it
      vk.cyl(0.62, 0.62, 0.8, 10, 0x6a5a48, [-5.6, 0.4, 0.9]); vk.cyl(0.5, 0.5, 0.82, 10, 0x14181c, [-5.6, 0.41, 0.9]); for (const sx of [-0.6, 0.6]) vk.box(0.09, 2.0, 0.09, 0x4a3a26, [-5.6 + sx, 1.0, 0.9]); vk.cyl(0.07, 0.07, 1.3, 6, 0x5a4630, [-5.6, 1.5, 0.9], [0, 0, Math.PI / 2]); for (const sz of [-1, 1]) vk.box(1.7, 0.05, 0.75, 0x3a3028, [-5.6, 2.15, 0.9 + sz * 0.3], [sz * 0.7, 0, 0]); vk.cyl(0.14, 0.12, 0.26, 8, 0x6a6a66, [-4.8, 0.13, 1.4]);
      for (let row = 0; row < 5; row++) for (let i = 0; i < 12 - row; i++) vk.cyl(0.09, 0.09, 0.5, 6, [0x6a5238, 0x7a6244, 0x5a4630][(i + row) % 3], [5.0 + i * 0.19 + row * 0.095, 0.1 + row * 0.165, -4.2], [Math.PI / 2, 0, 0]);
      vk.cyl(0.26, 0.3, 0.5, 9, 0x5a4630, [6.6, 0.25, -2.7]); vk.box(0.04, 0.6, 0.04, 0x4a3a26, [6.6, 0.75, -2.7], [0, 0, 0.5]); vk.box(0.16, 0.1, 0.03, 0x8a8e90, [6.48, 0.54, -2.7], [0, 0, 0.5]);
      // washing line between two posts, with shirts and a sheet; a water butt under the eaves; the outhouse
      for (const x of [-9.5, -5.0]) vk.box(0.08, 2.0, 0.08, 0x4a3a26, [x, 1.0, -8.6]); vk.box(4.5, 0.015, 0.015, 0xb8b0a0, [-7.25, 1.9, -8.6]); for (const [x, w, col] of [[-8.9, 0.5, 0xd8d4c8], [-8.2, 0.5, 0x9ab0c0], [-7.1, 1.3, 0xe4e0d4], [-5.8, 0.45, 0xc8b8a0]]) vk.box(w, 0.75, 0.02, col, [x, 1.5, -8.6], [0.06, 0, 0]);
      vk.cyl(0.36, 0.32, 0.9, 10, 0x5a4630, [-3.9, 0.45, -4.2]); for (const y of [0.2, 0.7]) vk.cyl(0.375, 0.375, 0.04, 10, 0x3a3a38, [-3.9, y, -4.2]);
      vk.box(1.1, 2.1, 1.1, 0x5e4a34, [9.6, 1.05, -11.2]); vk.box(1.3, 0.06, 1.4, 0x3a3028, [9.6, 2.2, -11.2], [0.2, 0, 0]); vk.box(0.7, 1.7, 0.04, 0x4a3a26, [9.6, 0.95, -10.63]);
      // a haystack on its pole, a handcart, a sawhorse; the yard gate standing open on the lane
      vk.ball(1, 2, 0x7a6a3a, [12.5, 0.9, 1.5], null, [1.9, 1.9, 1.9]); vk.cyl(0.05, 0.05, 3.6, 5, 0x4a3a26, [12.5, 1.9, 1.5]);
      vk.box(1.5, 0.3, 0.9, 0x5a4630, [-1.2, 0.62, 6.6], [0.08, 0.4, 0]); for (const sx of [-1, 1]) vk.cyl(0.36, 0.36, 0.05, 12, 0x3a2e22, [-1.2 + sx * 0.5 * Math.cos(0.4), 0.36, 6.6 - sx * 0.5 * Math.sin(0.4) + sx * 0.0], [0, 0.4, Math.PI / 2]);
      vk.box(1.3, 1.0, 0.06, 0x5a4630, [3.6, 0.5, 4.75], [0, 1.0, 0]);
      // more cottages along the lane: dark shapes with one or two lit windows each, chimneys, fences
      for (const [x, z, yaw, lit] of [[-24, 22, 0.1, 1], [-46, 21, -0.08, 0], [20, 20, 0.06, 1], [44, 19, 0.0, 1], [-70, 24, 0.12, 1], [68, 17, -0.1, 0]]) {
        const c = Math.cos(yaw), s2 = Math.sin(yaw), at = (lx, y, lz) => [x + lx * c + lz * s2, y, z - lx * s2 + lz * c];
        vk.box(7.5, 2.7, 5.2, 0x4e3c28, at(0, 1.35, 0), [0, yaw, 0]); for (const sz of [-1, 1]) vk.box(8.1, 0.12, 3.5, 0x3a322c, at(0, 3.5, sz * 1.42), [sz * 0.62, yaw, 0]); vk.box(0.6, 1.6, 0.6, 0x6a4a3a, at(1.6, 4.3, 0.4), [0, yaw, 0]);
        for (const lx of [-2.1, 0.2]) { vk.box(1.15, 1.15, 0.08, 0xe8e0c8, at(lx, 1.5, -2.62), [0, yaw, 0]); vk.box(0.95, 0.95, 0.1, lit && lx < 0 ? 0xf0b868 : 0x1e2630, at(lx, 1.5, -2.63), [0, yaw, 0]); }
        vk.box(0.9, 1.9, 0.08, 0x3a2a1c, at(2.5, 0.95, -2.62), [0, yaw, 0]);
        for (let i = 0; i < 12; i++) vk.box(0.08, 0.95, 0.08, 0x4a3a26, at(-5.5 + i, 0.47, -5.6), [0, yaw, 0]); for (const y of [0.35, 0.8]) vk.box(11, 0.07, 0.03, 0x5a4630, at(0, y, -5.6), [0, yaw, 0]);
        if (lit) { const gl = glowSprite(0xffc890, 1.8, 0.35); gl.position.set(...at(-2.1, 1.5, -2.9)); g.add(gl); }
      }
      g.add(vk.mesh(FLAT)); }
    this.nightG = g;
    this.korolev = person(g, 'korolev', V(2.2, 0.2, cz + Dp / 2 + 0.7), 0);
    this.people.push(this.korolev);
    this.addScene('night', { group: g, bounds: 2.5, place: { lat: 45.9, year: 1961, sunLon: 22 }, amb: 0.35, fogFar: 3500,
      sky: () => { this.G.sky.set(330, -32); this.G.sky.setMoon(250, 22, 1, 0.12); this.lamp2.position.set(cx + 2.2, 2.2, cz + Dp / 2 + 1.0); this.lamp2.intensity = 1.2; this.lamp2.distance = 7; this.lamp.position.set(6, 3.3, -1); this.lamp.intensity = 1.0; this.lamp.distance = 10; },
      update: (dt, t) => {
        const K = this.korolev, s = this.s;
        if (s.korolev === 1) { const to = V(1.6, 0, 1.2), d = _a.subVectors(to, K.g.position).setY(0), L = d.length(); K.g.position.y = Math.max(0, K.g.position.y - 0.25 * dt); if (L > 0.1) { K.pose = 'walk'; K.g.position.addScaledVector(d.normalize(), Math.min(L, 0.7 * dt)); K.g.rotation.y = Math.atan2(d.x, d.z); } else { s.korolev = 2; K.pose = 'idle'; } }
        if (s.korolev >= 2) { K.g.rotation.y = damp(K.g.rotation.y, Math.atan2(ROCKET_FAR.x - K.g.position.x, ROCKET_FAR.z - K.g.position.z), 1.5, dt); K.look = ROCKET_FAR.clone().setY(30); }
        if (s.korolev === 3) K.pose = 'talk';
      } });
  }

  // ---------- 1a. Inside the cottage: the two pilots asleep ----------
  buildBedroom() {
    const g = new THREE.Group(), k = new Kit(), W = 5.0, Dp = 4.4, H = 2.55, r = rng(161);
    const R = room(W, Dp, H, { floor: surfMat('boards', '#8a6a48'), wall: surfMat('plaster', '#b8b89c'), ceil: surfMat('plaster', '#d0c8b4'), windows: [{ side: 'n', at: -0.82, y: 1.0, w: 1.0, h: 1.05 }], doors: [{ side: 'e', at: -1.15, w: 0.9, h: 2.0 }], skirt: 0x4a3422, frame: 0xe0d8c0 });
    g.add(R.group);
    // wood panelling to chair-rail height, as in the real cottage
    { const pm = surfMat('boards', '#6a4c30'); for (const [w, x, z, yaw] of [[W, 0, Dp / 2 - 0.02, Math.PI], [Dp, -W / 2 + 0.02, 0, Math.PI / 2], [1.2, -1.95, -Dp / 2 + 0.02, 0], [2.6, 1.2, -Dp / 2 + 0.02, 0], [2.6, W / 2 - 0.02, 0.9, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.95), pm); m.position.set(x, 0.475, z); m.rotation.y = yaw; g.add(m); } }
    // the hall beyond the door: a lit wall, the door standing open into the room
    k.box(0.06, 2.3, 2.4, 0xd8c8a0, [W / 2 + 1.35, 1.15, -1.15]); k.box(1.4, 0.05, 2.4, 0x6a5238, [W / 2 + 0.7, 0.0, -1.15]); k.box(1.4, 0.05, 2.4, 0xc8c0a8, [W / 2 + 0.7, 2.3, -1.15]);
    for (const sz of [-1, 1]) k.box(1.4, 2.3, 0.06, 0xcfc09a, [W / 2 + 0.7, 1.15, -1.15 + sz * 1.2]);
    k.box(0.05, 1.98, 0.88, 0x5a4028, [W / 2 - 0.42, 0.99, -1.62], [0, -1.25, 0]);   // the door leaf, swung in
    // the two iron beds, heads to the window wall
    const MT = 0.56;   // the top of the mattress
    const blanketTex = (col, stripe) => canvasTex(128, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(${r() < 0.5 ? '255,255,240' : '0,0,0'},${0.03 + r() * 0.05})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1); } c.fillStyle = stripe; for (const y of [196, 210, 224]) c.fillRect(0, y, w, 6); c.fillStyle = '#ece6d6'; c.fillRect(0, 0, w, 20); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 20, w, 2); });
    const ironBed = (x, z) => {
      const fr = 0x2e3230;
      for (const sx of [-1, 1]) { k.cyl(0.02, 0.02, 1.05, 6, fr, [x + sx * 0.45, 0.525, z - 1.0]); k.cyl(0.02, 0.02, 0.78, 6, fr, [x + sx * 0.45, 0.39, z + 1.0]); k.box(0.03, 0.05, 2.0, fr, [x + sx * 0.45, 0.36, z]); k.cyl(0.03, 0.03, 0.03, 6, 0xb09a50, [x + sx * 0.45, 1.06, z - 1.0]); }
      for (const [zz, hh] of [[-1.0, 1.0], [1.0, 0.74]]) { k.box(0.9, 0.025, 0.025, fr, [x, hh, z + zz]); k.box(0.9, 0.025, 0.025, fr, [x, 0.45, z + zz]); for (let i = -2; i <= 2; i++) k.cyl(0.008, 0.008, hh - 0.45, 5, fr, [x + i * 0.15, (hh + 0.45) / 2, z + zz]); }
      k.box(0.88, 0.06, 1.96, 0x4a4438, [x, 0.36, z]);                // the springs' frame
      k.box(0.86, 0.15, 1.92, 0xddd6c4, [x, MT - 0.075, z]);          // the mattress in its sheet
    };
    // a pillow with the dent of a head in it
    const pillow = (x, z) => {
      const geo = new THREE.SphereGeometry(1, 22, 12), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { let X = p.getX(i) * 0.31, Y = p.getY(i), Z = p.getZ(i) * 0.2; const sq = Math.sign(Y) * Math.pow(Math.abs(Y), 0.6) * 0.07; Y = sq + (Y > 0 ? -0.05 * Math.exp(-(X * X + Z * Z) / 0.011) : 0); p.setXYZ(i, X, Y, Z); }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xefe9da })); m.position.set(x, MT + 0.045, z - 0.74); g.add(m);
    };
    // a wool blanket lying over the sleeper: it follows the chest, the legs and the feet, and hangs over the bed's sides
    const blanket = (x, z, tex) => {
      const NX = 22, NZ = 30, geo = new THREE.PlaneGeometry(1, 1, NX, NZ), p = geo.attributes.position;
      const sm = (a, b, v) => { v = clamp01((v - a) / (b - a)); return v * v * (3 - 2 * v); };
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) * 2, v = 0.5 - p.getY(i);                  // u -1..1 across, v 0 (chest) .. 1 (foot)
        const lz = -0.6 + v * 1.57, ax = Math.abs(u) * 0.6;            // metres along the bed, and out from its middle
        const half = lerp(0.34, 0.17, sm(0.1, 0.55, lz));               // how wide the body is here
        const top = 0.115 + 0.04 * (0.85 - lz) + lerp(0.15, 0.085, sm(-0.4, 0.45, lz)) + 0.13 * Math.exp(-((lz - 0.8) ** 2) / 0.012) + 0.1 * Math.exp(-((lz + 0.02) ** 2) / 0.05) + 0.03;
        let y = MT + 0.02 + (top - 0.02) * (1 - sm(half * 0.55, half + 0.14, ax)) + 0.006 * Math.sin(lz * 23 + u * 5) * (1 - v * 0.5);
        let X = u * 0.6;
        if (ax > 0.445) { y = MT + 0.02 - (ax - 0.445) * 2.4 - 0.02 * Math.sin(lz * 9 + x); X = Math.sign(u) * (0.445 + (ax - 0.445) * 0.22 + 0.012); }   // over the side
        if (v > 0.97) y = Math.min(y, MT + 0.03);                      // tucked in at the foot
        p.setXYZ(i, X, y, lz);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); m.position.set(x, 0, z); g.add(m); return m;
    };
    const BX = [-1.72, 0.08], BZ = -1.15;
    for (const x of BX) { ironBed(x, BZ); pillow(x, BZ); }
    this.blankets = [blanket(BX[0], BZ, blanketTex('#5c6650', '#3e4636')), blanket(BX[1], BZ, blanketTex('#6a5a4a', '#463a30'))];
    // Gagarin and Titov asleep on their backs: heads on the pillows, the blankets up to their chests
    const sleeper = (model, x) => { const piv = new THREE.Group(); piv.position.set(x, MT + 0.115, BZ + 0.85); g.add(piv); const P = person(piv, model, V(0, 0, 0), 0); P.g.rotation.x = -Math.PI / 2 + 0.04; P.asleep = true; return P; };
    this.yuri0 = sleeper('gagarin', BX[0]); this.gherman0 = sleeper('titov', BX[1]);
    // between the beds: a little table, a lamp turned low, an alarm clock, a glass of water
    k.box(0.5, 0.04, 0.42, 0x5a3e26, [-0.82, 0.6, -1.9]); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.04, 0.6, 0.04, 0x4a3220, [-0.82 + sx * 0.21, 0.3, -1.9 + sz * 0.17]); k.box(0.46, 0.03, 0.38, 0x4a3220, [-0.82, 0.22, -1.9]);
    k.cyl(0.05, 0.07, 0.02, 10, 0x6a5a30, [-0.94, 0.63, -1.95]); k.cyl(0.012, 0.012, 0.2, 6, 0x6a5a30, [-0.94, 0.73, -1.95]);
    k.cyl(0.045, 0.05, 0.09, 12, 0x8a8a84, [-0.68, 0.665, -1.84], [Math.PI / 2, 0, 0]); k.cyl(0.03, 0.033, 0.1, 10, 0xc8d8dc, [-0.7, 0.67, -2.0]);
    { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.14, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xe0a85a, side: THREE.DoubleSide })); sh.position.set(-0.94, 0.88, -1.95); g.add(sh); this.bedGlow = glowSprite(0xffc070, 0.7, 0.4); this.bedGlow.position.set(-0.94, 0.86, -1.95); g.add(this.bedGlow); }
    // a chair by each bed with tomorrow's clothes folded on it, boots under it
    const clothesChair = (x, z, yaw) => {
      chair(k, x, z, yaw, {});
      const P = (lx, ly, lz) => rot(x, z, yaw, lx, ly, lz), ry = [0, yaw, 0];
      k.box(0.34, 0.05, 0.3, 0x56603c, P(0, 0.49, 0), ry); k.box(0.32, 0.04, 0.28, 0x4c5636, P(0.01, 0.535, 0.01), ry); k.box(0.3, 0.03, 0.24, 0xd8d4c8, P(-0.01, 0.57, 0), ry);   // tunic, breeches, shirt
      k.cyl(0.13, 0.13, 0.035, 14, 0x4c5636, P(0, 0.61, 0)); k.cyl(0.1, 0.11, 0.05, 14, 0x56603c, P(0, 0.64, 0.01)); k.box(0.16, 0.012, 0.07, 0x1a1a1a, P(0, 0.615, 0.13), ry);   // the cap with its peak
      for (const sx of [-0.09, 0.09]) { k.cyl(0.05, 0.055, 0.36, 8, 0x16140f, P(sx, 0.18, 0.42)); k.box(0.09, 0.07, 0.2, 0x16140f, P(sx, 0.035, 0.5), ry); }
    };
    clothesChair(-2.12, 0.35, 0.5); clothesChair(0.75, 0.3, -0.5);
    rug(k, -0.82, -0.6, 0, { w: 1.1, d: 1.9, col: 0x7a3428 });
    // a table by the east wall: the alarm set, a carafe, papers, the flight plan
    table(k, 1.75, 1.2, Math.PI / 2, { w: 1.0, d: 0.6 }); chair(k, 1.2, 1.2, Math.PI / 2, {});
    k.cyl(0.05, 0.065, 0.2, 10, 0xb8c8cc, [1.85, 0.87, 0.95]); k.cyl(0.03, 0.03, 0.09, 8, 0xc8d8dc, [1.7, 0.81, 1.05]); k.box(0.3, 0.012, 0.22, 0xe8e2d0, [1.72, 0.77, 1.4], [0, 0.3, 0]); k.box(0.26, 0.02, 0.2, 0x7a2a22, [1.82, 0.78, 1.55], [0, -0.2, 0]);
    if (PROPS.has('tiled_stove')) { const P = PROPS.fresh(); P.add('tiled_stove', -2.05, 0, 1.75, Math.PI / 2, { h: 2.1 }); g.add(P.build()); }
    coatRack(k, 2.15, -0.2, { coats: [0x5a5a4a, 0x4a4e42] });
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.075, 1.5, 0.035, shadeHex(0xb8a070, 0.85 + (i % 2) * 0.18), [-0.82 + sx * (0.56 + i * 0.068), 1.5, -Dp / 2 + 0.1 + (i % 2) * 0.03]);
    k.cyl(0.012, 0.012, 1.7, 6, 0x6a5a30, [-0.82, 2.27, -Dp / 2 + 0.11], [0, 0, Math.PI / 2]);
    g.add(k.mesh(FLAT));
    hang(g, wallArt('clock', { w: 0.34 }), { w: W, d: Dp }, 'n', 1.0, 1.85); hang(g, wallArt('calendar', { w: 0.4, h: 0.55, seed: 5 }), { w: W, d: Dp }, 'w', 0.2, 1.6); hang(g, wallArt('photo', { w: 0.42, h: 0.54, seed: 9 }), { w: W, d: Dp }, 'n', 1.75, 1.55);
    // out of the window: the night steppe, and the rocket standing in its floodlights
    { const out = new THREE.Group(), ok = new Kit(), at = V(-62, 0, -200);
      const gr = new THREE.Mesh(new THREE.PlaneGeometry(1600, 900), new THREE.MeshBasicMaterial({ color: 0x1c1d1a })); gr.rotation.x = -Math.PI / 2; gr.position.set(0, -0.35, -Dp / 2 - 451); out.add(gr);
      for (const [x, z] of [[-42, 30], [42, 30], [0, -50]]) { floodTower(ok, at.x + x, at.z + z, Math.atan2(-x, -z), 24); const sp = glowSprite(0xfff4d8, 9, 0.9); sp.position.set(at.x + x, 25, at.z + z); out.add(sp); }
      lattice(ok, at.x + 9, at.z, 5, 5, 34, { step: 3.4 }); out.add(ok.mesh(FLAT));
      const rk = copy(M.r7_vostok, envMap('day'), 1.0); rk.position.copy(at).setY(1.3); out.add(rk);
      { const pool = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: 0x5a5646 })); pool.rotation.x = -Math.PI / 2; pool.position.set(at.x, -0.3, at.z); out.add(pool); }
      const halo = glowSprite(0xdfe8ff, 70, 0.22); halo.position.set(at.x, 20, at.z); out.add(halo);
      g.add(out); }
    this.bedroomG = g;
    this.people.push(this.yuri0, this.gherman0);
    this.DOOR = V(W / 2 - 0.25, 0, -1.15);
    this.addScene('bedroom', { group: g, bounds: 0.9, indoors: true, place: { lat: 45.9, year: 1961, sunLon: 22 }, amb: 0.02, fogFar: 3000,
      sky: () => { this.G.sky.set(330, -32); this.G.sky.setMoon(340, 16, 1, 0.12); this.lamp2.position.set(-0.94, 1.0, -1.8); this.lamp2.intensity = 0.75; this.lamp2.distance = 5.5; this.lamp.position.set(W / 2 + 0.6, 1.9, -1.15); this.lamp.intensity = 1.5; this.lamp.distance = 6; },
      update: (dt, t) => {
        const K = this.korolev, s = this.s;
        this.blankets[0].scale.y = 1 + 0.012 * Math.sin(t * 1.25); this.blankets[1].scale.y = 1 + 0.012 * Math.sin(t * 1.1 + 2);
        this.bedGlow.material.opacity = 0.36 + 0.04 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
        if (K.g.parent !== g) return;
        K.look = s.peek === 2 ? null : V(-0.8, 0.8, -1.4);
        if (s.peek === 2) { if (walkToward(K, W / 2 + 1.0, -1.15, dt, { speed: 0.55, stop: 0.12 })) s.peek = 3; }
        else K.pose = 'idle';
      } });
  }

  // ---------- 2. The medical room, morning ----------
  buildPrep() {
    const R = room(6, 5, 3, { floor: surfMat('lino', '#9a9a90'), wall: surfMat('tiles', '#e8ece8'), ceil: surfMat('plaster', '#f0f0ec'), windows: [{ side: 'e', at: -0.6, y: 1.0, w: 1.4, h: 1.4 }], skirt: 0x6a6a6a, frame: 0xf0f0f0 });
    const g = R.group, k = new Kit();
    chair(k, -0.7, -1.4, 0, { seat: 0x3a3a3a, col: 0xc8c8c8 }); chair(k, 1.3, -1.6, -0.4, { seat: 0x3a3a3a, col: 0xc8c8c8 });
    table(k, -1.9, -1.7, 0, { w: 1.2, d: 0.6, col: 0xd8d8d0 });
    // the instruments: a cabinet with dials, the heart trace on a little screen, cables to the chair
    k.box(0.7, 1.4, 0.45, 0xc8ccc8, [-2.4, 0.7, -2.1]); for (let i = 0; i < 6; i++) k.cyl(0.05, 0.05, 0.02, 10, 0x2a2a2a, [-2.6 + (i % 3) * 0.2, 1.1 + Math.floor(i / 3) * 0.18, -1.87], [Math.PI / 2, 0, 0]);
    k.tube([[-2.2, 0.9, -1.9], [-1.6, 0.3, -1.6], [-0.9, 0.7, -1.4]], 0.01, 0x2a2a2a);
    k.box(0.4, 1.9, 0.35, 0xe8e8e4, [2.6, 0.95, -2.2]);   // a locker
    k.box(1.6, 0.04, 0.5, 0xd8d8d0, [2.4, 0.9, 1.6]);     // a bench along the wall with the white helmets
    g.add(k.mesh(FLAT));
    this.heart = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), new THREE.MeshBasicMaterial({ toneMapped: false })); this.heart.position.set(-2.4, 1.45, -1.87); g.add(this.heart);
    this.hc = document.createElement('canvas'); this.hc.width = 128; this.hc.height = 64; this.heart.material.map = new THREE.CanvasTexture(this.hc);
    for (const [x, z] of [[1.9, 1.6], [2.8, 1.6]]) { const h = copy(M.helmet_sk1); h.scale.setScalar(0.33 / Math.max(M.helmet_sk1?.size.y || 0.33, 0.01)); h.position.set(x, 0.92, z); h.rotation.y = Math.PI; g.add(h); }
    this.yuri1 = person(g, 'gagarin', V(-0.7, 0, -1.4), 0); sit(this.yuri1);
    this.gherman1 = person(g, 'titov', V(1.3, 0, -1.6), -0.4); sit(this.gherman1);
    this.doc1 = makeFolk({ kind: 'labcoat', seed: 201, coat: 0xf0f0ea, hat: 'none', glasses: true, height: 1.72 }); this.doc1.g.position.set(-1.3, 0, -0.85); this.doc1.g.rotation.y = 2.3; this.doc1.pose = 'work'; g.add(this.doc1.g);
    this.doc2 = makeFolk({ kind: 'labcoat', seed: 202, girl: true, coat: 0xf0f0ea, hair: 0x5a3a22, height: 1.64 }); this.doc2.g.position.set(1.9, 0, -0.9); this.doc2.g.rotation.y = -2.6; this.doc2.pose = 'write'; g.add(this.doc2.g);
    { const cb = new Kit(); cb.box(0.23, 0.32, 0.015, 0x8a6a42, [0, 0, 0]); cb.box(0.2, 0.27, 0.004, 0xf4f0e4, [0, -0.01, 0.01]); cb.box(0.06, 0.03, 0.02, 0xa8a8a8, [0, 0.15, 0.01]); const o = cb.mesh(FLAT); const w = new THREE.Group(); o.rotation.x = -1.2; w.add(o); holdProp(this.doc2, w, 'Left'); }
    this.people.push(this.yuri1, this.gherman1, this.doc1, this.doc2);
    this.addScene('prep', { group: g, bounds: 1.2, indoors: true, place: { lat: 45.9, year: 1961, sunLon: 22 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(95, 14); this.G.sky.sunLight.intensity *= 0.4; this.lamp.position.set(0, 2.8, -0.5); this.lamp.intensity = 2.0; this.lamp.distance = 9; },
      update: (dt, t) => {
        this.doc1.look = V(-0.7, 1.15, -1.4); this.yuri1.look = V(0, 1.5, 1); this.gherman1.look = V(-0.7, 1.2, -1.4); this.doc2.look = V(1.3, 1.2, -1.6);
        const c = this.hc.getContext('2d'); c.fillStyle = '#081208'; c.fillRect(0, 0, 128, 64); c.strokeStyle = '#60ff80'; c.lineWidth = 2; c.beginPath();
        for (let x = 0; x < 128; x++) { const ph = (x / 128 * 3 + t * 1.2) % 1, y = 32 - (ph > 0.3 && ph < 0.34 ? 22 : ph > 0.34 && ph < 0.37 ? -10 : Math.sin(ph * 20) * 2); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); this.heart.material.map.needsUpdate = true;
      } });
  }

  // ---------- 3. The top of the service tower ----------
  buildTower() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(7);
    g.add(groundPlane({ size: 5000, seg: 120, h: (x, z) => (N(x / 300, z / 300) - 0.5) * 8 * clamp01((Math.hypot(x, z) - 150) / 400), color: (x, z, c) => { const m = N(x / 30, z / 30); c.setRGB(0.6 + m * 0.1, 0.55 + m * 0.08, 0.4); } }));
    k.box(70, 0.5, 70, 0xa09c92, [0, 0.25, 0]);
    // the rocket stands at the middle; the tower beside it with its platforms, and a walkway to the hatch
    lattice(k, 7, 0, 5, 5, DECK + 3, { step: 3.12, floors: true });
    k.box(6.2, 0.12, 3.2, 0x5a5a58, [4.0, DECK, 0]);                  // the walkway to the hatch
    for (const sz of [-1.55, 1.55]) { k.box(6.2, 0.05, 0.05, 0xc8c8c0, [4.0, DECK + 1.05, sz]); for (let i = 0; i < 6; i++) k.box(0.05, 1.05, 0.05, 0xc8c8c0, [1.4 + i * 1.1, DECK + 0.52, sz]); }
    k.box(1.6, 2.4, 1.6, 0x6a6e70, [7, DECK + 1.2, 0]);               // the lift cage
    // the bus at the bottom, people waving
    bus(k, 12, 22, -0.4, { col: 0x3a6a9a });
    // everything round the pad, so the view from the top deck is a working launch site and not bare steppe
    g.add(baikonurDressing({ rail: -Math.PI / 2, seed: 16 }));
    g.add(k.mesh(FLAT));
    this.rocket = copy(M.r7_vostok, envMap('day'), 0.9); this.rocket.position.y = 1.8; g.add(this.rocket);
    // the hatch, opened in the nose cover beside the walkway
    // up close the nose cover is real metal: riveted panels, seams, СССР and ВОСТОК stencilled on it, the round
    // hatch with its bolted ring open on the lit cabin, the cable mast's plugs, a red REMOVE-BEFORE-FLIGHT cover
    { const skinT = canvasTex(2048, 1024, (c, w, h) => { c.fillStyle = '#e4e6e2'; c.fillRect(0, 0, w, h); const rr = rng(61);
        for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rr() < 0.5 ? '120,124,120' : '255,255,255'},${0.03 + rr() * 0.05})`; c.fillRect(rr() * w, rr() * h, 4 + rr() * 40, 30 + rr() * 200); }
        c.strokeStyle = 'rgba(70,74,72,0.7)'; c.lineWidth = 3; for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); } for (const y of [0.18, 0.5, 0.82]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
        c.fillStyle = 'rgba(60,64,62,0.8)'; for (let i = 0; i <= 12; i++) for (let y = 8; y < h; y += 22) { c.beginPath(); c.arc(i * w / 12 + 9, y, 2.4, 0, 7); c.fill(); c.beginPath(); c.arc(i * w / 12 - 9, y, 2.4, 0, 7); c.fill(); } for (const y of [0.18, 0.5, 0.82]) for (let x = 6; x < w; x += 22) { c.beginPath(); c.arc(x, h * y + 9, 2.4, 0, 7); c.fill(); }
        c.fillStyle = '#b0241c'; c.font = 'bold 150px Georgia, serif'; c.textAlign = 'center'; for (const u of [0.25, 0.75]) c.fillText('СССР', w * u, h * 0.42); c.font = 'bold 84px Georgia, serif'; for (const u of [0.25, 0.75]) c.fillText('ВОСТОК', w * u, h * 0.7);
        c.fillStyle = '#2a2a2a'; c.font = 'bold 22px sans-serif'; for (let i = 0; i < 12; i++) c.fillText(['ЛЮК', 'НЕ БРАТЬСЯ', 'ЗАПРАВКА', 'КОНТРОЛЬ'][i % 4] + ' ' + (i + 3), (i + 0.5) * w / 12, h * 0.9); });
      skinT.wrapS = THREE.RepeatWrapping; skinT.offset.x = 0.5;
      const skin = new THREE.Mesh(new THREE.CylinderGeometry(1.345, 1.345, 5.4, 40, 1, true), new THREE.MeshStandardMaterial({ map: skinT, roughness: 0.55, metalness: 0.15 })); skin.position.set(0, DECK + 1.2, 0); g.add(skin);
      const hk = new Kit(), HX = 1.36, HY = DECK + 1.05;
      hk.cyl(0.52, 0.52, 0.07, 28, 0x8a8e90, [HX, HY, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; hk.cyl(0.022, 0.022, 0.05, 6, 0x4a4e50, [HX + 0.04, HY + Math.cos(a) * 0.47, Math.sin(a) * 0.47], [0, 0, Math.PI / 2]); }
// the hatch cover on its hinge arm: shut to begin with, the pad technician swings it open for him
      { const ck = new Kit(); ck.cyl(0.5, 0.5, 0.06, 28, 0xc8ccc8, [0.05, 0, 0.55], [0, 0, Math.PI / 2]); ck.cyl(0.42, 0.42, 0.03, 24, 0x9a9e9c, [0.0, 0, 0.55], [0, 0, Math.PI / 2]); ck.cyl(0.1, 0.1, 0.05, 12, 0x6a6e70, [0.1, 0, 0.55], [0, 0, Math.PI / 2]); ck.box(0.03, 0.03, 0.34, 0x4a4e50, [0.13, 0, 0.55]);
        for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; ck.cyl(0.02, 0.02, 0.03, 6, 0x4a4e50, [0.09, Math.cos(a) * 0.46, 0.55 + Math.sin(a) * 0.46], [0, 0, Math.PI / 2]); }
        ck.box(0.05, 0.07, 0.5, 0x6a6e70, [0.1, 0, 0.2]); ck.cyl(0.035, 0.035, 0.3, 8, 0x4a4e50, [0.06, 0, 0]);
        this.hatchCover = new THREE.Group(); this.hatchCover.add(ck.mesh(FLAT)); this.hatchCover.position.set(HX + 0.02, HY, -0.55); g.add(this.hatchCover); }
      hk.box(0.62, 0.3, 1.0, 0x6a6e70, [1.72, DECK + 0.15, 0]); hk.box(0.3, 0.15, 1.0, 0x6a6e70, [2.16, DECK + 0.075, 0]);     // the steps up to the hatch
      for (const [dy, dz] of [[1.9, 0.7], [1.9, -0.7], [-1.2, 0.9]]) { hk.box(0.14, 0.3, 0.22, 0x5a5e60, [HX + 0.02, HY + dy, dz]); hk.cyl(0.035, 0.035, 2.4, 6, 0x1a1a1a, [HX + 1.2, HY + dy - 0.2, dz], [0, 0, Math.PI / 2 - 0.15]); }
      hk.box(0.05, 0.34, 0.5, 0xc02018, [HX, HY - 1.7, 0.2]); hk.box(0.02, 0.6, 0.06, 0xc02018, [HX + 0.04, HY - 2.1, 0.2]);
      g.add(hk.mesh(FLAT)); }
    const hatch = new THREE.Mesh(new THREE.CircleGeometry(0.45, 28), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#0c0e0c'; c.fillRect(0, 0, w, h); const gl = c.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.5, w * 0.5); gl.addColorStop(0, '#5a5a48'); gl.addColorStop(1, '#0c0e0c'); c.fillStyle = gl; c.fillRect(0, 0, w, h); c.fillStyle = '#3a3e34'; c.fillRect(w * 0.28, h * 0.5, w * 0.44, h * 0.4); c.fillStyle = '#6a5a3a'; c.fillRect(w * 0.33, h * 0.42, w * 0.34, h * 0.12); c.fillStyle = '#1a1c1a'; c.fillRect(w * 0.12, h * 0.2, w * 0.3, h * 0.2); for (let i = 0; i < 10; i++) { c.fillStyle = ['#e8c040', '#40d060', '#e04030'][i % 3]; c.fillRect(w * 0.15 + (i % 5) * w * 0.05, h * 0.24 + Math.floor(i / 5) * h * 0.08, 6, 6); } }) })); hatch.position.set(1.4, DECK + 1.05, 0); hatch.rotation.y = Math.PI / 2; g.add(hatch);
    this.crowd = new Crowd(rows({ x0: 4, x1: 16, z0: 14, rows: 3, yaw: Math.PI, seed: 3 }), { seed: 9, who: ['soviet_citizen', 'soviet_worker', 'soviet_babushka', 'soviet_officer', 'soviet_citizen', 'woman_older'] }); g.add(this.crowd.group); this.crowd.look = V(2, DECK, 0);
    this.yuri2 = person(g, 'gagarin', V(7.2, DECK, 0.3), -Math.PI / 2);
    this.tech = makeFolk({ kind: 'coverall', hat: 'cap', coat: 0x3a4a5a, seed: 210 }); this.tech.g.position.set(2.62, DECK, -1.25); this.tech.g.rotation.y = Math.atan2(1.6 - 2.62, -0.7 + 1.25); g.add(this.tech.g);
    this.people.push(this.yuri2, this.tech);
    this.addScene('tower', { group: g, bounds: 1.2, height: () => DECK, place: { lat: 45.9, year: 1961, sunLon: 22 }, amb: 0.7, fogFar: 5000, mist: 0.02,
      sky: () => { this.G.sky.set(110, 18); },
      update: (dt, t) => {
        const s = this.s, Y = this.yuri2;
        this.crowd.update(t, dt, s.wave >= 2 ? 'wave' : 'idle');
const HY = DECK + 1.05;
        // the technician swings the hatch cover open as Gagarin comes along the walkway, and shut again behind him
        const open = s.wave >= 1 && s.wave < 5;
        this.hatchOpen = clamp((this.hatchOpen || 0) + (open ? dt / 2.6 : -dt / 1.8), 0, 1); this.hatchCover.rotation.y = ease(this.hatchOpen) * 2.0;
        const busy = (open && this.hatchOpen < 1) || (s.wave >= 5 && s.wave < 7);
        this.tech.pose = busy ? 'work' : 'idle';
        if (s.wave === 5 && this.hatchOpen <= 0) s.wave = 6;
        if (s.wave === 1) { if (walkToward(Y, 3.1, 0.2, dt, { speed: 1.0, stop: 0.1 })) s.wave = 2; }
        if (s.wave === 2) { Y.pose = 'wave'; Y.g.rotation.y = damp(Y.g.rotation.y, 0.6, 3, dt); Y.look = V(12, 0, 22); }
        if (s.wave === 3) { Y.look = null; if (this.hatchOpen >= 1 && walkToward(Y, 2.2, 0, dt, { speed: 0.8, stop: 0.08 })) { s.wave = 4; this.climbT = 0; } else if (this.hatchOpen < 1) Y.pose = 'idle'; }
        if (s.wave === 4) {
          // up the two steps, hands on the rim, then head and shoulders in through the round hatch and the legs after
          const c = this.climbT = Math.min(1, this.climbT + dt / (this.fast ? 0.4 : 4.2)), up = ease(c / 0.3), e = ease((c - 0.3) / 0.45), e2 = ease((c - 0.42) / 0.58), ph = 1.42 * e;
          Y.pose = c < 0.25 ? 'walk' : 'hold'; Y.g.rotation.order = 'YXZ'; Y.g.rotation.y = -Math.PI / 2; Y.g.rotation.x = ph;
          const hx = lerp(lerp(2.2, 1.85, up), 0.35, e2), hy = lerp(DECK + 0.3 * up + 0.95, HY - 0.02, e);
          Y.g.position.set(hx + Math.sin(ph) * 0.95, hy - Math.cos(ph) * 0.95, 0);
          if (c >= 1) { Y.g.visible = false; s.wave = 5; }
        }
        this.tech.look = busy ? null : Y.g.getWorldPosition(_b).setY(DECK + 1.6);
      } });
  }

  // ---------- 4-5. Inside Vostok ----------
  buildCabin() {
    const g = new THREE.Group();
    const C = this.C = cabin('vostok', { russian: true }); g.add(C.group);
    // the nose cover round the ship: the windows see only its dark inside until it blows away
    this.fairing = new THREE.Mesh(new THREE.SphereGeometry(1.75, 24, 16), new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.8, side: THREE.BackSide })); this.fairing.position.y = 1.5; g.add(this.fairing);
    // the little globe at the left of the panel (it turns as he goes round)
    const gmap = new THREE.TextureLoader().load(new URL('../../data/earth_day.jpg', import.meta.url).href); gmap.colorSpace = THREE.SRGBColorSpace;
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), new THREE.MeshStandardMaterial({ map: gmap, roughness: 0.6, emissive: 0xffffff, emissiveMap: gmap, emissiveIntensity: 0.25 }));
    const sp = C.spots.globe; if (sp) { gl.position.copy(sp).add(V(0, 0, 0.035)); C.panel.add(gl); } this.globe = gl;
    this.timer = panelLamp(0.14, 0.046, { text: '00:00', col: '#200800', mono: true }); C.overlay('timer', this.timer);
    // the sealed envelope with the code, clipped to the panel above the keypad: a flap that opens, a sheet that comes out
    const paperTex = (draw) => { const t = canvasTex(256, 160, draw); t.anisotropy = 8; return t; };
    const E = this.env = new THREE.Group(); E.position.set(0.3, 0.125, 0.016); C.panel.add(E);
    E.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.006), new THREE.MeshLambertMaterial({ map: paperTex((c, w, h) => { c.fillStyle = '#e4d8b8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a08a5a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h); c.lineTo(w / 2, h * 0.45); c.lineTo(w, h); c.stroke(); c.fillStyle = '#5a4a2a'; c.font = 'bold 20px serif'; c.textAlign = 'center'; c.fillText('СЕКРЕТНО', w / 2, h * 0.85); }) })));
    const flap = this.flap = new THREE.Group(); flap.position.set(0, 0.05, 0.004); E.add(flap);
    { const sh = new THREE.Shape(); sh.moveTo(-0.08, 0); sh.lineTo(0.08, 0); sh.lineTo(0, -0.058); sh.closePath(); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({ color: 0xd8caa4, side: THREE.DoubleSide })); flap.add(f); const seal = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), new THREE.MeshLambertMaterial({ color: 0xa01c1c })); seal.position.set(0, -0.046, 0.001); flap.add(seal); }
    const sheet = this.sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.0875), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false, map: paperTex((c, w, h) => { c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8ae90'; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#6a2018'; c.font = 'bold 20px serif'; c.textAlign = 'center'; c.fillText('КОД  ·  CODE', w / 2, 36); c.fillStyle = '#1a1a1a'; c.font = 'bold 84px "Courier New", monospace'; c.fillText('1 2 5', w / 2, 118); c.fillStyle = '#6a665a'; c.font = '14px serif'; c.fillText('ручное управление', w / 2, 146); }) }));
    sheet.visible = false; C.inner.add(sheet);
    C.group.updateMatrixWorld(true);
    this.sheetFrom = C.inner.worldToLocal(E.localToWorld(V(0, 0, -0.001))); this.sheetUp = C.inner.worldToLocal(E.localToWorld(V(0, 0.11, 0.004)));
    this.sheetRead = V(0.02, 1.6 - 0.07, -0.4); this.sheetRest = V(0.2, 1.6 - 0.235, -0.705);
    this.sheetQ0 = C.panel.quaternion.clone(); this.sheetQ1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0)); this.sheetQ2 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, -0.25, 0));
    this.envIt = this.touchable('envelope', () => E.getWorldPosition(_a), { hint: 'Open the sealed envelope above the keypad (TRIGGER)', deskHint: 'Click the envelope to open it', r: 0.1 });
    this.keyIt = {}; for (const K of C.keys) this.keyIt[K.n] = this.touchable('key' + K.n, () => K.mesh.getWorldPosition(_a), { hint: `Press ${K.n} on the keypad (TRIGGER)`, deskHint: `Click key ${K.n}`, r: 0.03, grab: false });
    // the Earth, ahead and below: it fills the lower half of the big window, its edge curving against the black
    this.SP = earthSpace(this.G, { earthR: 400 }); this.SP.earth.position.set(-50, -306, -378); this.SP.face(-8, -42);   // coming up on South America (Brazil's green coast; further south it was mostly white cloud and ice)
    this.SP.sunDir.set(-0.3, 0.5, 0.8).normalize();
    this.addScene('cabin', { group: g, bounds: 0.25, space: null, cabin: true, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true); },
      exit: () => { this.SP.exit(); },
      sky: () => { if (!this.s.fairing) { this.G.sky.set(110, 25); this.G.sky.sunLight.intensity = 0; this.G.sky.hemi.intensity = 0.1; } },
      update: (dt, t) => this.cabinUpdate(dt, t) });
  }
  cabinUpdate(dt, t) {
    const s = this.s, C = this.C, SP = this.SP;
    // the nose cover goes: space all round
    if (s.fairing && this.fairing.visible) { this.fairing.visible = false; SP.enter(null); }
    if (!s.fairing && SP.on) SP.exit();
    if (SP.on) {
      s.orbitT += dt * this.F;
      SP.update(dt);
      SP.earth.rotation.y += dt * 0.012 * (s.fast ? 6 : 1);
      // day turns to night and back: the Sun swings round behind the Earth
      const a = s.dayPhase ?? 0; SP.sunDir.set(Math.sin(a) * 0.6, 0.35 * Math.cos(a), Math.cos(a)).normalize();
      SP.atmoU.sun.value.copy(SP.sunDir);
      this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 1.8 * clamp01(Math.cos(a) + 0.3);
    }
    this.globe.rotation.y += dt * (SP.on ? 0.12 : 0) * this.F;
    // the panel's clock: the countdown, then the minutes from launch
    if (s.count != null) this.timer.userData.set('-00:' + String(s.count).padStart(2, '0'), '#200800', true);
    else if (this.launchClock != null) { const mins = Math.floor(this.launchClock / 60), secs = Math.floor(this.launchClock % 60); this.launchClock += dt * (SP.on ? 40 : 1) * this.F; this.timer.userData.set(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, '#200800', true); }
    // the envelope: the flap lifts, the sheet slides out and comes up to your eyes, then stands on the glare shield
    if (s.envelope >= 2) {
      const T = this.envT = (this.envT || 0) + dt * this.F, sh = this.sheet; sh.visible = T > 0.5;
      this.flap.rotation.x = -ease(T / 0.6) * 2.7;
      const a = ease((T - 0.6) / 0.7), b = ease((T - 1.4) / 0.9), c = s.envelope >= 3 ? (this.restK = Math.min(1, (this.restK || 0) + dt * 1.2)) : 0;
      sh.position.lerpVectors(this.sheetFrom, this.sheetUp, a).lerp(this.sheetRead, b).lerp(this.sheetRest, ease(c));
      sh.quaternion.copy(this.sheetQ0).slerp(this.sheetQ1, b).slerp(this.sheetQ2, ease(c)); sh.scale.setScalar(1 + b * 0.9 - ease(c) * 0.6);
    }
    C.update(dt); C.keyLamp.userData.set('РУЧНОЕ УПР.', s.unlocked ? '#1a8a3a' : '#3a1a10', !!s.unlocked);
    // launch: the cabin shakes, the lights flicker
    C.lights(true, s.shaking ? 0.8 + 0.2 * Math.sin(t * 31) : 1);
  }

  // ---------- Liftoff, from outside ----------
  buildLiftoff() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(51);
    g.add(groundPlane({ size: 6000, seg: 150, h: (x, z) => (N(x / 300, z / 300) - 0.5) * 6 * clamp01((Math.hypot(x, z - R7_AT.z) - 120) / 400) * clamp01((Math.hypot(x, z) - 30) / 150), color: (x, z, c) => { const m = N(x / 40, z / 40), g2 = N(x / 7, z / 7); c.setRGB(0.56 + m * 0.12, 0.5 + m * 0.1, 0.34 + g2 * 0.05); if (g2 > 0.62) c.lerp(new THREE.Color(0x7a8a4a), 0.5); } }));
    // the pad: a concrete table over the great flame pit, the rails the rocket came in on, floodlight masts
    k.box(70, 0.5, 56, 0x9a968c, [R7_AT.x, 0.25, R7_AT.z]); k.box(26, 6, 30, 0x4a4844, [R7_AT.x, -2.4, R7_AT.z + 40], [0.2, 0, 0]);
    for (const sx of [-0.75, 0.75]) k.box(0.12, 0.14, 300, 0x4a4642, [R7_AT.x + sx, 0.57, R7_AT.z - 180]);
    for (let i = 0; i < 40; i++) k.box(2.6, 0.1, 0.24, 0x5a4a38, [R7_AT.x, 0.52, R7_AT.z - 40 - i * 7]);
    for (const [x, z] of [[-48, -30], [48, -30], [-48, 36], [48, 36]]) floodTower(k, R7_AT.x + x, R7_AT.z + z, Math.atan2(-x, -z), 26);
    lattice(k, R7_AT.x + 30, R7_AT.z - 14, 5, 5, 30, { step: 3.1, floors: true, col: 0x5a6a5a });
    for (const [x, z, w, d, h] of [[-150, -420, 40, 16, 7], [170, -520, 26, 22, 10], [-80, -300, 14, 9, 4.5], [120, -260, 18, 11, 5], [-260, -380, 30, 12, 6]]) { k.box(w, h, d, 0x9a9488, [x, h / 2, z]); k.box(w + 0.6, 0.4, d + 0.6, 0x5a5650, [x, h + 0.2, z]); }
    // the bank you watch from: a rail, a truck, cable drums, a field telephone on a post
    for (let i = 0; i < 8; i++) k.box(0.06, 0.95, 0.06, 0x4a4a48, [-5.6 + i * 1.6, 0.48, -2.0]); k.box(11.4, 0.06, 0.06, 0x4a4a48, [0, 0.95, -2.0]);
    for (const [x, z] of [[-6.5, -5], [-7.9, -6.4]]) { k.cyl(0.6, 0.6, 0.5, 14, 0x6a5a3a, [x, 0.6, z], [0, 0.4, Math.PI / 2]); k.cyl(0.25, 0.25, 0.56, 10, 0x2a2a2a, [x, 0.6, z], [0, 0.4, Math.PI / 2]); }
    // dry steppe grass and the first spring flowers all round you
    { const r = rng(77); for (let i = 0; i < 1600; i++) { const a = r() * 6.28, d = 2.5 + Math.pow(r(), 0.7) * 45, x = Math.cos(a) * d, z = Math.sin(a) * d - 12; for (let j = 0; j < 3; j++) k.box(0.016, 0.25 + r() * 0.4, 0.004, [0xb8a860, 0xa89850, 0x8a9a50][j], [x + (r() - 0.5) * 0.2, 0.18, z + (r() - 0.5) * 0.2], [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5]); if (i % 8 === 0) k.ball(0.03, 0, [0xd03030, 0xe8d040][i % 2], [x, 0.28 + r() * 0.1, z]); } }
    g.add(k.mesh(FLAT));
    // the four arms that hold the rocket, which fall back like a flower opening as it goes
    this.arms = []; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, A = new THREE.Group(); A.position.set(R7_AT.x + Math.cos(a) * 7, 0.5, R7_AT.z + Math.sin(a) * 7); A.rotation.y = -a; const ak = new Kit(); lattice(ak, -1.2, -1.2, 2.4, 2.4, 20, { step: 2.5, col: 0x6a7a6a }); const m = ak.mesh(FLAT); const tip = new THREE.Group(); tip.add(m); A.add(tip); g.add(A); this.arms.push(tip); }
    this.watchers = [];
    for (const [x, z, look] of [[-2.8, -0.6, { kind: 'greatcoat', hat: 'ushanka', coat: 0x3a3a3c }], [2.8, -0.4, { kind: 'uniform', hat: 'peaked', coat: 0x4a5a3a }], [4.1, 0.5, { kind: 'coverall', hat: 'cap', coat: 0x3a4a5a }]]) { const P = makeFolk({ ...look, seed: 260 + this.watchers.length }); P.g.position.set(x, 0, z); P.g.rotation.y = Math.atan2(R7_AT.x - x, R7_AT.z - z); P.look = R7_AT.clone().setY(18); g.add(P.g); this.watchers.push(P); this.people.push(P); }
    this.puffsL = new Puffs(1400); g.add(this.puffsL.mesh);
    this.r7 = new Rocket(g, { parts: [{ M: M.r7_vostok, y: 1.3 }], engines: [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].map(([x, z]) => ({ x, z, y: -1.2, len: 10, width: 1.4, kind: 'kero' })), size: 1, hold: 2.6, accel: 8, az: 60, tilt: 35, tiltAt: 1400, env: envMap('day'), trench: 0, glowEnd: 60, trailEnd: 50 });
    this.r7.place(R7_AT.x, 0.8, R7_AT.z);
    this.addScene('liftoff', { group: g, bounds: 2.5, place: { lat: 45.9, year: 1961, sunLon: 22 }, amb: 0.6, fogFar: 5000, mist: 0.02,
      sky: () => { this.G.sky.set(118, 22); },
      update: (dt, t) => {
        this.r7.update(dt, t, this.F); this.puffsL.update(this.G, dt * this.F, [3, 0, 1], this.r7.flash || 0);
        const open = ease(((this.r7.T || 0) - 2.2) / 2.5); for (const A of this.arms) A.rotation.z = 0.16 - open * 0.75;
        for (const P of this.watchers) { P.pose = this.r7.rising ? 'gasp' : 'idle'; }
        if (this.r7.light === null) this.r7.light = this.flameLight;
      } });
  }

  // ---------- 6. Outside: retrofire, the tumble, the fall into the air ----------
  buildOutside() {
    const g = new THREE.Group();
    const SP = this.SP2 = earthSpace(this.G, { earthR: 400 }); SP.earth.position.set(0, -430, -200); SP.earth.rotation.set(0.4, 3.6, 0);
    SP.sunDir.set(-0.5, 0.4, 0.6).normalize();
    this.ship = new THREE.Group(); this.ship.position.set(0, 1.2, -14); g.add(this.ship);
    const v = copy(M.vostok, envMap('space'), 1.1); v.position.y = -2.7; this.ship.add(v); this.vostokOut = v;
    this.retro = glowSprite(0xffb060, 3, 0); this.retro.position.set(0, -3.2, 0); this.ship.add(this.retro);
    this.heat = glowSprite(0xff7a30, 7, 0); this.heat.position.set(0, 0.4, 0); this.ship.add(this.heat);
    this.puffs = new Puffs(400, { floor: null }); g.add(this.puffs.mesh);
    this.addScene('outside', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        const s = this.s;
        this.key.position.set(-40, 30, 40); this.key.intensity = 2.4;
        this.retro.material.opacity = s.retro ? 0.8 + 0.2 * Math.sin(t * 30) : 0;
        if (s.tumble) { this.ship.rotation.x += dt * 0.35; this.ship.rotation.z += dt * 0.22; }
        else { this.ship.rotation.x = damp(this.ship.rotation.x, 0, 1, dt); this.ship.rotation.z = damp(this.ship.rotation.z, 0, 1, dt); }
        this.heat.material.opacity = damp(this.heat.material.opacity, s.glow ? 0.95 : 0, 1.2, dt);
        if (s.glow) { this.ship.position.y -= dt * 0.8; for (let i = 0; i < 3; i++) this.puffs.emit(this.ship.position.x + (Math.random() - 0.5), this.ship.position.y + 1.2, this.ship.position.z + (Math.random() - 0.5), (Math.random() - 0.5), 1.8 + Math.random(), (Math.random() - 0.5), 0.8, 3, 2, 0xff8a40, 0.7, 0.2, 1.5); }
        this.puffs.update(this.G, dt, [0, 0], 0);
      } });
  }

  // ---------- 7. The farm near Saratov ----------
  buildFarm() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(31), N2 = noise2(32);
    // ploughed spring fields in stripes, last snow in the hollows, green coming through
    g.add(groundPlane({ size: 5000, seg: 150, h: (x, z) => (N(x / 400, z / 400) - 0.5) * 24 * clamp01((Math.hypot(x, z) - 100) / 500), color: (x, z, c) => { const m = N2(x / 140, z / 140), gr = clamp01((x + z * 0.4 - 30) / 160 + 0.5); c.setRGB(lerp(0.34 + m * 0.05, 0.36 + m * 0.08, gr), lerp(0.27 + m * 0.04, 0.42 + m * 0.1, gr), lerp(0.18, 0.24, gr)); const sn = clamp01((N(x / 260, z / 260) - 0.62) * 5); if (Math.hypot(x, z) > 60) c.lerp(_snowCol, sn * 0.7); } }));
    // a village beyond: log houses and a few birches
    if (PROPS.has('house_log')) { const P = PROPS.fresh(); const r = rng(4); for (let i = 0; i < 7; i++) P.add('house_log', -140 + i * 26 + r() * 8, 0, -230 - r() * 30, r() * 0.4 - 0.2, { h: 6 }); g.add(P.build()); }
    const r = rng(6);
    g.add(grove('bareTree', Array.from({ length: 16 }, () => ({ x: -200 + r() * 400, z: -200 - r() * 80, s: 0.8 + r() * 0.5 })), { seed: 2 }).group);
    // the collective farm all round, not just ahead: birch windbreaks between the fields, last year's
    // haystacks, a tractor with its plough stopped mid-furrow, telegraph poles along the cart track, a well,
    // more fence lines, a barn and sheds to the south
    { const rb = rng(61), sp = [];
      for (let i = 0; i < 26; i++) sp.push({ x: 70 + rb() * 6, y: 0, z: -120 + i * 9 + rb() * 3, s: 0.8 + rb() * 0.4 });
      for (let i = 0; i < 26; i++) sp.push({ x: -120 + i * 9 + rb() * 3, y: 0, z: 85 + rb() * 6, s: 0.8 + rb() * 0.4 });
      for (let i = 0; i < 18; i++) sp.push({ x: -95 - rb() * 6, y: 0, z: -60 + i * 9 + rb() * 3, s: 0.8 + rb() * 0.4 });
      for (const [x, z] of [[14, 9], [17, 12], [-12, 16], [26, -4], [-22, 6]]) sp.push({ x, y: 0, z, s: 0.9 + rb() * 0.3 });
      g.add(grove('birch', sp, { seed: 61, detail: 'mid', variants: 5, height: 11, bare: 0.5 }).group);
      for (const [x, z, s2] of [[18, 20, 1], [24, 26, 1.2], [-18, 24, 0.9], [44, -6, 1.1], [-36, -2, 1], [36, 40, 1.3], [-48, 34, 1.1]]) { k.add(new THREE.SphereGeometry(2.2 * s2, 10, 6, 0, 6.283, 0, 1.75), 0xb89a4a, [x, 0.7 * s2, z], [0, x, 0], [1, 1.25, 1]); k.add(new THREE.ConeGeometry(1.4 * s2, 1.6 * s2, 9), 0xa88c40, [x, 3.3 * s2, z]); k.cyl(0.04, 0.04, 1.2, 4, 0x5a4a3a, [x, 4.3 * s2, z]); }
      { const x = 11, z = 14, yw = 0.5;   // the tractor and plough
        k.box(1.2, 0.9, 2.6, 0x3a6a4a, [x, 1.25, z], [0, yw, 0]); k.box(1.25, 1.2, 1.2, 0x2e5a3e, [x - Math.sin(yw) * 0.9, 2.1, z - Math.cos(yw) * 0.9], [0, yw, 0]); k.box(1.1, 0.6, 0.06, 0x1e2c36, [x - Math.sin(yw) * 0.28, 2.3, z - Math.cos(yw) * 0.28], [0, yw, 0]);
        k.cyl(0.06, 0.06, 1.0, 6, 0x2a2a2a, [x + Math.sin(yw) * 0.9 + 0.3, 2.2, z + Math.cos(yw) * 0.9]);
        for (const [o, sx, rr] of [[-0.8, -0.85, 0.75], [-0.8, 0.85, 0.75], [1.0, -0.7, 0.42], [1.0, 0.7, 0.42]]) k.cyl(rr, rr, 0.35, 12, 0x1a1a1a, [x + Math.cos(yw) * sx + Math.sin(yw) * o, rr, z - Math.sin(yw) * sx + Math.cos(yw) * o], [0, yw, Math.PI / 2]);
        k.box(2.2, 0.12, 0.12, 0x5a5e62, [x - Math.sin(yw) * 2.6, 0.6, z - Math.cos(yw) * 2.6], [0, yw, 0]); for (let i = 0; i < 4; i++) k.box(0.06, 0.6, 0.5, 0x7a7e82, [x - Math.sin(yw) * 2.8 + Math.cos(yw) * (i - 1.5) * 0.55, 0.3, z - Math.cos(yw) * 2.8 - Math.sin(yw) * (i - 1.5) * 0.55], [0.4, yw, 0]);
        k.box(0.1, 0.1, 1.6, 0x5a5e62, [x - Math.sin(yw) * 1.8, 0.7, z - Math.cos(yw) * 1.8], [0, yw, 0]); }
      for (let i = 0; i < 14; i++) { const x = 34, z = -150 + i * 26; k.cyl(0.1, 0.14, 7.5, 5, 0x5a4a3a, [x, 3.75, z]); k.box(1.8, 0.1, 0.1, 0x5a4a3a, [x, 7, z]); for (const o of [-0.7, 0.7]) k.cyl(0.04, 0.04, 0.12, 4, 0xe8e8e0, [x + o, 7.1, z]); }
      k.cyl(0.7, 0.7, 0.9, 10, 0x8a8478, [-9, 0.45, 8]); for (const o of [-0.7, 0.7]) k.box(0.1, 1.6, 0.1, 0x5a4a3a, [-9 + o, 1.2, 8]); k.box(1.9, 0.08, 0.9, 0x6a5a42, [-9, 2.1, 8], [0, 0, 0.3]); k.cyl(0.07, 0.07, 1.4, 6, 0x5a4a3a, [-9, 1.6, 8], [0, 0, Math.PI / 2]);
      for (let i = 0; i < 40; i++) { k.box(0.08, 1.1, 0.08, 0x5a4a3a, [-44, 0.55, -12 + i * 2.2]); k.box(0.08, 1.1, 0.08, 0x5a4a3a, [-44 + i * 2.2, 0.55, 42]); } for (const y of [0.5, 0.95]) { k.box(0.05, 0.05, 88, 0x6a5a42, [-44, y, 31]); k.box(88, 0.05, 0.05, 0x6a5a42, [-1, y, 42]); }
      for (const [x, z, w, d, h, yw] of [[-30, 62, 16, 8, 4.5, 0.1], [-8, 66, 7, 5, 3, -0.2], [12, 64, 9, 6, 3.4, 0.15]]) { k.box(w, h, d, 0x6a4e34, [x, h / 2, z], [0, yw, 0]); for (const s2 of [-1, 1]) k.box(w + 0.6, 0.14, d * 0.62, 0x4a3e34, [x - Math.sin(yw) * s2 * d * 0.26, h + d * 0.2, z - Math.cos(yw) * s2 * d * 0.26], [s2 * -0.62, yw, 0]); k.box(1.6, 2.2, 0.08, 0x3a2a1e, [x - Math.sin(yw) * d / 2 * 1.01, 1.1, z - Math.cos(yw) * d / 2 * 1.01], [0, yw, 0]); } }
    // a fence and a cart track
    // (with a gate standing open where the track goes through: his way to the two of them)
    for (let i = 0; i < 31; i++) if (i !== 15) k.box(0.08, 1.1, 0.08, 0x5a4a3a, [-30 + i * 2.2, 0.55, -12]);
    for (const y of [0.5, 0.95]) { k.box(30.8, 0.05, 0.05, 0x6a5a42, [-14.6, y, -12]); k.box(30.8, 0.05, 0.05, 0x6a5a42, [20.6, y, -12]); }
    for (const y of [0.35, 0.65, 0.95]) k.box(2.3, 0.06, 0.04, 0x6a5a42, [0.8 - 0.75, y, -12 + 0.85], [0, 0.85, 0]); for (const u of [0.15, 2.2]) k.box(0.06, 0.9, 0.05, 0x5a4a3a, [0.8 - u * 0.66, 0.6, -12 + u * 0.75]);
    g.add(k.mesh(FLAT));
    // Anna and Rita, and their calf
    this.anna = person(g, 'takhtarova', V(-2.3, 0, -5.4), 0.6);
    this.rita = person(g, 'takhtarova_rita', V(-1.5, 0, -4.7), 0.6);
    this.calf = animal(g, 'animal_cow', V(-4.6, 0, -6.8), 1.2, { scale: 0.6 });
    // Gagarin under his own parachute, coming down
    this.yuri3 = person(g, 'gagarin', LAND.clone().setY(260), -2.6);
    this.helmet = wear(this.yuri3, copy(M.helmet_sk1), { lift: -0.05, size: 1 });
    const chute = new THREE.Group(); g.add(chute); this.pchute = chute;
    const tex = canvasTex(256, 32, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#f0e8d8' : '#e86a2a'; c.fillRect(i * w / 12, 0, w / 12 + 1, h); } });
    const can = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 8, 0, Math.PI * 2, 0, Math.PI * 0.4), new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); can.scale.y = 0.55; can.position.y = 9; chute.add(can);
    const lk = new Kit(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; lk.tube([[Math.cos(a) * 3.8, 9 + 4 * Math.cos(Math.PI * 0.4) * 0.55, Math.sin(a) * 3.8], [0, 1.7, 0]], 0.015, 0xd8d0c0, 3); }
    chute.add(lk.mesh(FLAT));
    this.people.push(this.anna, this.rita, this.calf, this.yuri3);
    this.addScene('farm', { group: g, bounds: 2.5, place: { lat: 51.3, year: 1961, sunLon: 22 }, amb: 0.5, fogFar: 3000, mist: 0.04,
      sky: () => { this.G.sky.set(165, 38); },
      update: (dt, t) => {
        const s = this.s, Y = this.yuri3;
        if (s.chute === 1) {
          this.farmT = (this.farmT || 0) + dt * this.F; const k = clamp01(this.farmT / 26);
          Y.g.position.y = lerp(260, 0, ease(Math.min(1, k * 1.05))); Y.pose = 'hold'; Y.g.rotation.z = Math.sin(t * 0.8) * 0.06 * (1 - k);
          if (k >= 1) { s.chute = 2; this.G.audio.boom?.(this.root.localToWorld(LAND.clone())); }
        }
        chute.visible = s.chute >= 1; chute.position.copy(s.chute >= 2 ? LAND : Y.g.position);   // once down, the chute stays where it fell
        if (s.chute >= 2) { this.sagF = damp(this.sagF || 0, 1, 0.8, dt); chute.rotation.z = this.sagF * 1.35; chute.position.x += this.sagF * 4.5; chute.position.y -= this.sagF * 2.5; chute.scale.y = 1 - this.sagF * 0.5; }
        // he walks up through the gate (real steps: js/people.js walkToward), and they turn to face each other
        if (s.walk === 1) { Y.g.rotation.z = 0; const via = Y.g.position.z < -12.6 ? V(2.9, 0, -12) : MEET; if (walkToward(Y, via.x, via.z, dt, { speed: 1.25, stop: via === MEET ? 0.15 : 0.5 }) && via === MEET) s.walk = 2; }
        const face = (P, at, k = 3) => { P.g.rotation.y = damp(P.g.rotation.y, Math.atan2(at.x - P.g.position.x, at.z - P.g.position.z), k, dt); };
        if (s.walk === 2) { Y.pose = s.friend ? 'wave' : 'idle'; Y.look = this.rita.g.position.clone().setY(1.2); face(Y, this.rita.g.position); }
        const yAt = Y.g.position; this.anna.look = _b.copy(yAt).setY(yAt.y + 1.6).clone(); this.rita.look = this.anna.look;
        if (s.chute >= 1) { face(this.anna, yAt, 2); face(this.rita, yAt, 2); }
        this.anna.pose = s.walk === 2 && !s.friend ? 'gasp' : 'idle'; this.rita.pose = s.friend ? 'wave' : 'idle';
        this.calf.mode = 'eat';
      } });
  }

  // ---------- 8. Red Square ----------
  buildSquare() {
    const g = new THREE.Group(), k = new Kit();
    // the square itself: the Kremlin wall and the Saviour Tower, the Mausoleum, GUM, St Basil's (js/era3/redsquare.js)
    const RS = redSquare(); g.add(RS.group);
    // red banners with Gagarin's name, flags
    g.add(k.mesh(FLAT));
    for (const [x, z, ry] of [[38.2, -5, -Math.PI / 2], [38.2, 35, -Math.PI / 2], [-31.6, -40, Math.PI / 2]]) {
      const b = picture(8, 4, (c, w, h) => { c.fillStyle = '#c0281e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe080'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.fillText('СЛАВА', w / 2, h * 0.42); c.fillText('ГАГАРИНУ!', w / 2, h * 0.75); }, { frame: 0x8a1a14 });
      b.position.set(x, 11, z); b.rotation.y = ry; g.add(b);
    }
    // the crowd: thousands filling the square, cheering, waving
    const spots = [];
    const r = rng(3);
    for (let i = 0; i < 900; i++) { const x = -28 + r() * 62, z = -90 + r() * 110; if (Math.hypot(x, z) < 3.5 || !RS.free(x, z)) continue; spots.push({ x, y: 0, z, yaw: Math.PI + (r() - 0.5) * 1.6 }); }
    this.crowd2 = new Crowd(spots, { seed: 13, who: ['soviet_citizen', 'soviet_worker', 'soviet_babushka', 'soviet_officer', 'soviet_citizen', 'woman_older'] }); g.add(this.crowd2.group); this.crowd2.look = V(SPASS.x, 20, SPASS.z);
    // flags waving above the crowd (little red rectangles on sticks)
    const fk = new Kit(); for (let i = 0; i < 60; i++) { const x = -20 + r() * 50, z = -70 + r() * 80; fk.cyl(0.015, 0.015, 1.2, 4, 0x6a4a2a, [x, 2.2, z]); fk.box(0.5, 0.32, 0.01, 0xd02a1e, [x + 0.25, 2.65, z], [0, r() * 3, 0]); }
    g.add(fk.mesh(FLAT));
    this.addScene('square', { group: g, bounds: 2.5, place: { lat: 55.75, year: 1961, sunLon: 24 }, amb: 0.4, fogFar: 1500,
      sky: () => { this.G.sky.set(200, 40); },
      update: (dt, t) => { this.crowd2.update(t, dt, 'cheer'); } });
  }

  beds() { return [
    { kind: 'leaves', at: V(30, 2, -30), vol: 0.07, ref: 40, wide: true, on: (ch) => ch.cur === 'night' || ch.cur === 'tower' || ch.cur === 'farm' },
    { kind: 'room', vol: 0.08, on: (ch) => ch.cur === 'prep' || ch.cur === 'office' },
    { kind: 'vent', at: V(0, 1.6, 0), vol: 0.06, ref: 3, on: (ch) => ch.cur === 'cabin' },
  ]; }

  // ---------- The story ----------
  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    // 1. Night, the cottage: inside, the two pilots asleep, and Korolev looking in on them from the door
    { const K = this.korolev; this.bedroomG.add(K.g); K.g.position.copy(this.DOOR); K.g.rotation.y = -Math.PI / 2 - 0.25; K.pose = 'idle'; s.peek = 1; }
    await this.go(D, 'bedroom', 0, 0.1, { x: 0.35, z: 1.55 });
    s.guide = [1.3, 2.0, -1.3];
    await D.say('ch16_01');
    const l2 = D.sayAsync('ch16_02');
    await D.cue('fly tomorrow'); s.peek = 2;                      // he turns away, back down the hall
    await D.cue('outside');
    // ...and outside, under the stars: he comes down off the porch and stands looking at the rocket
    { const K = this.korolev; this.nightG.add(K.g); K.g.position.set(2.2, 0.2, -3.8); K.g.rotation.y = 0; K.look = null; }
    await this.go(D, 'night', 0, 0.6, { x: -0.6, z: -0.6 });
    s.korolev = 1; s.guide = [3.5, 2.4, -0.6];
    await l2;
    await D.until(() => s.korolev >= 2, fast ? 1 : 12);
    s.korolev = 3; await D.say('ch16_03'); s.korolev = 2;
    // 2. Morning: the doctors, the orange suits
    await this.go(D, 'prep', 0, 1.0, { x: 0, z: 1.2 });
    s.guide = [-1.6, 2.0, -0.4];
    await D.say('ch16_04');
    // 3. The top of the tower
    await this.go(D, 'tower', yawTo(270), 1.0, { x: 4.6, z: 1.0 });
    s.wave = 1; s.guide = [3.4, DECK + 2.6, -1.4];
    const l5 = D.sayAsync('ch16_05');
    await D.cue('Then he climbs'); s.wave = 3;
    await l5; await D.until(() => s.wave >= 6, fast ? 2 : 14);
    for (let i = 0; i < 4; i++) { clank(G, null, 0.3); await D.wait(fast ? 0.05 : 0.45); }      // the first of the bolts go on
    s.wave = 7;
    // 4. Inside Vostok
    await this.go(D, 'cabin', 0, 1.0, { x: 0, z: 0 });
    s.guide = this.C.group.localToWorld(V(-1.2, 1.6, -1.6)).toArray();
    const l6 = D.sayAsync('ch16_06');
    await D.cue('undo'); this.boltTimer = setInterval(() => clank(G, this.root.localToWorld(V(0.6 + Math.random() * 0.4, 1.8, 0.8)), 0.18), fast ? 80 : 320);
    await l6;
    await D.say('ch16_07');
    if (!D.kids) {
      // the sealed envelope: open it, read the code, and key it in
      await D.say('ch16_08');
      await this.ask(D, 'envelope', { hint: this.envIt.hint, deskHint: this.envIt.deskHint, after: 1, timeout: 18 });
      s.envelope = 2; click(G, null, 0.25);
      await D.wait(fast ? 0.4 : 3.2);
      const l8b = D.sayAsync('ch16_08b');
      for (const n of [1, 2, 5]) { await this.ask(D, 'key' + n, { hint: this.keyIt[n].hint, deskHint: this.keyIt[n].deskHint, after: 1.2, timeout: 14 }); this.C.keys[n - 1].press(); click(G, null, 0.3); beep(G, null, 0.07, 700 + n * 60, 0.1); await D.wait(fast ? 0.1 : 0.5); }
      s.unlocked = 1; s.envelope = 3; G.audio.chime?.(null, 0.25);
      await l8b; await D.wait(fast ? 0.3 : 1.5);
    }
    clearInterval(this.boltTimer);
    await D.say('ch16_09');
    // the count: ten seconds on the panel's clock
    await this.countdown(D, 10, { voice: 'ru', each: (n) => { s.count = n; if (n === 3) { cabinRumble(G, 8, 0.35); s.rumble = 0.002; } } });
    s.count = null; G.ui.showHint(''); this.launchClock = 0; s.shaking = 1; s.rumble = 0.005; this.shake(0.01, 2);
    staticBurst(G, 0.3, 0.12);
    await D.say('ch16_10');
    // from outside: the arms fall back, and up it goes
    s.rumble = 0;
    await this.go(D, 'liftoff', yawTo(bearing(R7_AT.x, R7_AT.z)), 0.5, { x: 0, z: 0 });
    s.guide = [-7, 5, -30];
    this.r7.ignite(G, { listener: V(0, 1.6, 0), puffs: this.puffsL, roarVol: 2.2, secs: 26 });
    const l11 = D.sayAsync('ch16_11');
    await D.until(() => this.r7.T > 12, fast ? 5 : 22); await l11;
    // and back inside: the shaking and the roar, a little shake under you (comfort: a centimetre)
    await this.go(D, 'cabin', 0, 0.5, { x: 0, z: 0 });
    s.guide = this.C.group.localToWorld(V(-1.2, 1.6, -1.6)).toArray();
    cabinRumble(G, 34, 0.8); s.rumble = 0.006; this.shake(0.012, 3);
    await D.say('ch16_12');
    await D.wait(fast ? 0.5 : 4);
    s.rumble = 0.003;
    // 5. The nose cover blows away: the Earth
    const l13 = D.sayAsync('ch16_13');   // the music begins here, to the end (js/music.js)
    await D.cue('the nose cover'); bang(G, null, 0.5); s.fairing = 1; s.rumble = 0; s.shaking = 0; whoosh(G, 2, 0.25); this.shake(0.006, 0.6);
    s.guide = this.C.group.localToWorld(V(-2.2, 2.6, -3.2)).toArray();
    await l13;
    await D.say('ch16_14');
    // round the world: Siberia, the Pacific, night, sunrise
    const l15 = D.sayAsync('ch16_15');
    s.fast = 1;
    await D.cue('Then night'); this.toPhase = Math.PI;
    await D.cue('And then'); this.toPhase = 2 * Math.PI;
    await l15;
    await D.say('ch16_16');
    s.fast = 0;
    // 6. Outside: retrofire and the fall
    await this.go(D, 'outside', 0, 1.0, { x: 0, z: 0 });
    s.guide = [-3, 2.2, -10];
    s.retro = 1;
    const l17 = D.sayAsync(this.pick(D, 'ch16_17', 'ch16_18'));
    await D.wait(fast ? 0.3 : 3); s.retro = 0;
    if (!D.kids) s.tumble = 1;
    await l17;
    s.tumble = 0; s.glow = 1; rumble(G, 4, 0.25);
    await D.wait(fast ? 0.3 : 4);
    // 7. The farm field
    await this.go(D, 'farm', yawTo(bearing(LAND.x, LAND.z) - 8), 1.2, { x: 0, z: 0 });
    s.chute = 1; s.guide = [-2.6, 2.4, -6];
    await D.say('ch16_19');
    await D.until(() => s.chute >= 2, fast ? 3 : 30);
    s.walk = 1;
    const l20 = D.sayAsync('ch16_20');
    await D.until(() => s.walk === 2, fast ? 3 : 40);
    await l20;
    s.friend = 1;
    await D.say('ch16_21');
    await D.wait(fast ? 0.3 : 1.5);
    // 8. Red Square
    await this.go(D, 'square', yawTo(250), 1.0, { x: 0, z: 0 });
    s.guide = [-4, 4, -8];
    await D.say('ch16_22');
    // 9. Huntsville
    await this.go(D, 'office', 0, 1.0, { x: 0, z: 1.2 });
    s.guide = [-1.3, 2.0, -1.2];
    await D.say('ch16_23');
    s.vbTurn = 1; await D.wait(fast ? 0.2 : 1);
    await D.say('ch16_24');
    await this.journal.present(D);
  }

  update(dt, t) {
    // the day turning round the Earth, eased toward where the story wants it
    if (this.toPhase != null) this.s.dayPhase = damp(this.s.dayPhase || 0, this.toPhase, 0.25 * this.F, dt);
    super.update(dt, t);
  }
  dispose() { clearInterval(this.boltTimer); this.SP?.dispose(); super.dispose(); }
}

function drawJournal(g, w, h) {
  g.fillStyle = INK; g.font = 'italic bold 44px Georgia, serif'; g.textAlign = 'left';
  g.fillText('Vostok 1, 12 April 1961', 40, 70);
  g.font = 'italic 26px Georgia, serif';
  // the Earth and one loop round it
  g.fillStyle = '#4a80c0'; g.beginPath(); g.arc(250, 330, 120, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.ellipse(250, 330, 190, 150, -0.4, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = INK; g.fillText('once round: 108 minutes', 120, 520);
  // the Vostok ball
  g.fillStyle = '#c8c4bc'; g.beginPath(); g.arc(680, 220, 70, 0, 7); g.fill(); g.strokeStyle = INK; g.stroke();
  g.fillStyle = '#2a3a4a'; g.beginPath(); g.arc(660, 200, 16, 0, 7); g.fill();
  g.fillStyle = INK; g.fillText('Vostok: a ball 2.3 m across', 560, 330);
  g.font = 'bold 54px Georgia, serif'; g.fillText('Поехали!', 600, 430);
  g.font = 'italic 26px Georgia, serif'; g.fillText('"Let\'s go!"', 640, 470);
  g.font = 'italic bold 30px Georgia, serif';
  g.fillText('Yuri Gagarin: the first person in space.', 40, h - 40);
}
