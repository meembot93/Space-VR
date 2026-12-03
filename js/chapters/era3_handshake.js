// Era 3, chapter 10 (n 35): The Handshake. December 1972 - July 1975.
//
// 1. Apollo 17, the last Moon landing: the rover comes bouncing in across the valley of Taurus-Littrow, round
//    Challenger, and parks beside it (wheel tracks, dust thrown from the wire wheels); Gene Cernan gets down, lopes
//    to the ladder and climbs it for the last time. "We leave as we came..."
// 2. The old rivals agree to meet. 15 July 1975: from Korolev's pad at Baikonur, the Soyuz lifts off
//    with Leonov and Kubasov; hours later in Florida the last Apollo, with Stafford, Brand and Deke
//    Slayton, who waited thirteen years. "Worth every day."
// 3. 17 July: the two ships dock above the Earth (the music starts and plays to the end). Inside the Docking
//    Module (a Blender set, js/era3/astp.js) the hatch swings up: beyond it is the Soyuz orbital module. Stafford
//    and Leonov clasp hands through the hatch (IK), Slayton beside you, Kubasov behind Leonov; the Earth in the
//    porthole. Gifts, flags, tree seeds; soup in tubes labelled vodka; Leonov sketching.
// 4. Night in a garden near Washington (a Blender set, js/era3/garden.js): Wernher von Braun and his family under
//    the stars; a bright moving star crosses the sky. From orbit, Leonov speaks to Korolev, and Korolev is there,
//    an echo beside von Braun's chair. Then everyone who carried the race stands round the lawn in a ring of light,
//    the ships of the era cross the sky in order, the Moon rises, Kennedy's own voice, and "Era 4" forms from stars.
// (The garden is an imagined moment that fits the facts; Astra doesn't claim he saw it.)
//
// THE FINALE'S MUSIC (for whoever makes the track): one warm orchestral piece, about 75 s, named in
// sounds/music/index.json under the key "ch35_finale" (e.g. "ch35_finale": "music_ch35_finale.mp3"). It starts as
// line ch35_17 starts (js/music.js MOMENTS.ch35). FINALE_CUE below gives its landmarks in seconds from its start;
// the story waits for them (the swell and the last chord) so the pictures land on the music. Until the file is
// there, the docking music simply plays on and nothing waits.
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo } from '../era3/base.js';
import { sovietTower, DECK } from '../era3/sovtower.js';
import { person, sit, wear, animal } from '../era3/folk.js';
import { loadAll, copy, Rocket } from '../era3/craft.js';
import { cabin, dressCabin } from '../era3/cabin.js';
import { Puffs, envMap, cabinRumble, clank, hiss, roar } from '../era3/fx.js';
import { earthSpace, spaceSun, moonGround, moonMassif, groundPlane, sea } from '../era3/worlds.js';
import { moonDust, moonWalker } from '../era3/moonwalkers.js';
import { astpSet, ASTP } from '../era3/astp.js';
import { gardenSet, GARDEN } from '../era3/garden.js';
import { picture, floodTower } from '../era3/sets.js';
import { capeDressing, kscDressing } from '../era3/places.js';
import { grove } from '../trees.js';
import { SAT_Y } from '../era3/saturn.js';
import { holdProp } from '../people.js';
import { Echo } from '../wow/echo.js';
import { label } from '../era2/common.js';
import { glowSprite, glowPoints, skyLevel, awe, shimmer } from '../wow/fx.js';
import { canvasTex, lerp } from '../util.js';
import { rng, noise2 } from '../shapes.js';

const M = await loadAll(['craft/lm_descent', 'craft/lm_ascent', 'craft/lunar_rover', 'craft/lrv_wheel', 'craft/flag_1969', 'craft/r7_vostok', 'craft/soyuz19',
  'craft/saturn_ib_s1', 'craft/saturn_s4b', 'craft/saturn_sla', 'craft/apollo_csm', 'craft/apollo_les', 'craft/launch_tower', 'props/helmet_apollo',
  'craft/docking_module', 'craft/sputnik2', 'craft/explorer1', 'craft/vostok', 'craft/mercury', 'craft/voskhod2', 'craft/gemini']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0);
const _white = new THREE.Color(1, 1, 1), _t = new THREE.Vector3(), _qy = new THREE.Quaternion(), _up = V(0, 1, 0);
// Challenger: the descent stage's top deck; its footpads stand on the dust (as Eagle's do, era3_a11_moonwalk.js)
const LM_DECK = 2.62, LM_Y = 0.02;
const PAD = V(0, LM_Y + 0.2, 4.3);
// up the ladder: 0 its top .. 1 its foot; nine rungs; the side rails (tools/blender/lm.py)
const ladAt = (f) => V(0, LM_Y + 2.47 - 1.88 * f, 2.23 + 2.15 * f);
const rung = (i) => ladAt((i + 0.5) / 9.3);
const railAt = (y, side) => V(side * 0.38, Math.min(y, LM_Y + 2.47), 2.25 + (LM_Y + 2.47 - Math.min(y, LM_Y + 2.47)) / 1.88 * 2.15);
// the rover (tools/blender/lrv.py): wheelbase, track, wheel radius; the commander's seat is on the left (+x)
const WB = 2.29, TRACK = 1.83, WR = 0.41;
// its way in: from the west, round Challenger's south side, to park between you and the ladder
const ROUTE = [[-50, -27], [-30, -13], [-17, 0], [-11, 7.6], [-6, 9.9], [0, 9.7]];
// tracks of the earlier drives, leaving east
const OLD_ROUTE = [[3.5, 7.4], [13, 4], [28, -5], [55, -26], [110, -44]];
// the finale's music: seconds from the start of the track (which starts with line ch35_17)
const FINALE_CUE = { key: 'ch35_finale', swell: 48, chord: 62, end: 74 };
// everyone who carried the race, in the order they entered the story: [model, name, glow]
const RED = 0xffb89a, BLUE = 0xa8ccff, GOLD = 0xfff0c0;
const RING = [['gazenko', 'Oleg Gazenko and Laika', RED], ['gagarin', 'Yuri Gagarin', RED], ['tereshkova', 'Valentina Tereshkova', RED], ['leonov', 'Alexei Leonov', RED],
  ['shepard', 'Alan Shepard', BLUE], ['glenn', 'John Glenn', BLUE], ['katherine_johnson', 'Katherine Johnson', GOLD], ['kennedy', 'John F. Kennedy', GOLD], ['ed_white', 'Ed White', BLUE],
  ['armstrong', 'Neil Armstrong', BLUE], ['aldrin', 'Buzz Aldrin', BLUE], ['collins', 'Michael Collins', BLUE], ['lovell', 'Jim Lovell', BLUE], ['haise', 'Fred Haise', BLUE], ['swigert', 'Jack Swigert', BLUE], ['kranz', 'Gene Kranz', GOLD]];
const RING_R = 7.4, RING_A0 = -120, RING_STEP = 16;
// the ships of the era, in order, as they cross the sky: [model, name, length in the sky, turn so its nose leads]
const SHIPS = [['sputnik2', 'Sputnik 2, 1957', 4.4], ['explorer1', 'Explorer 1, 1958', 4.2], ['vostok', 'Vostok, 1961', 5.4], ['mercury', 'Mercury, 1962', 4.6],
  ['voskhod2', 'Voskhod 2, 1965', 5.6], ['gemini', 'Gemini, 1965', 5.6], ['apollo', 'Apollo, 1969', 8.4], ['astp', 'Apollo and Soyuz, 1975', 11.5]];

// a flat mark on the ground (blast streaks, a dent's shadow): a see-through picture laid on the dust
function groundMark(size, draw, px = 256) {
  const tex = canvasTex(px, px, (c, w, h) => { c.clearRect(0, 0, w, h); draw(c, w, h); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
  m.renderOrder = 1; return m;
}
// wheel tracks along a path: two ribbons pressed with the wire wheels' chevrons, lying on the ground as drawn
function wheelTracks(pts, HM, alpha = 0.5) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), N = Math.max(40, Math.round(curve.getLength() / 0.35));
  const P = curve.getSpacedPoints(N), pos = [], uv = [], idx = [], W = 0.115;
  for (const side of [-1, 1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = tz / l, nz = -tx / l;
      for (const e of [-1, 1]) { const x = P[i].x + nx * (side * TRACK / 2 + e * W), z = P[i].z + nz * (side * TRACK / 2 + e * W); pos.push(x, HM(x, z) + 0.014, z); uv.push(e * 0.5 + 0.5, i * 0.35 / 0.46); }
    }
    for (let i = 0; i < N; i++) { const o = base + i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  // (index order: all of the left ribbon, then the right; show(k) draws both up to k of the way along)
  const order = []; for (let i = 0; i < N; i++) for (const s of [0, 1]) order.push(...idx.slice((s * N + i) * 6, (s * N + i) * 6 + 6));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(order);
  const tex = canvasTex(64, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,1)'; c.lineWidth = 9;
    for (let y = -h; y < h * 2; y += h / 4) { c.beginPath(); c.moveTo(0, y + 20); c.lineTo(w / 2, y); c.lineTo(w, y + 20); c.stroke(); }
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.25, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.globalAlpha = 0.7; c.fillRect(0, 0, w, h); });
  tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, opacity: alpha, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
  mesh.renderOrder = 1; mesh.frustumCulled = false; mesh.name = 'wheel_tracks';
  return { mesh, curve, length: curve.getLength(), show(k) { geo.setDrawRange(0, Math.floor(clamp01(k) * N) * 12); } };
}
// someone floating, knees drawn up: hips at `hip`, facing `yaw`, leaning forward by `lean`; feet tucked by IK
function floatAt(P, hip, yaw, lean, tuck = 0.4) {
  // (the lean is the body's own, inside the figure, so the IK still knows which way he faces)
  const g = P.g; g.rotation.set(0, yaw, 0); P.inner.rotation.x = lean; _qy.setFromAxisAngle(_up, yaw);
  const h = P.seatH || 0.57; g.position.copy(hip).sub(_t.set(0, h * Math.cos(lean), h * Math.sin(lean)).applyQuaternion(_qy));
  const F = (P._ft ||= [V(0, 0, 0), V(0, 0, 0)]);
  F[0].set(0.1, -tuck, 0.14).applyQuaternion(_qy).add(hip); F[1].set(-0.1, -tuck, 0.14).applyQuaternion(_qy).add(hip);
  P.ik ||= {}; P.ik.LeftFoot = { to: F[0], k: 1 }; P.ik.RightFoot = { to: F[1], k: 1 };
}
// two little things held in the hand: the soup tube Leonov labelled vodka, his sketch pad
function vodkaTube() {
  const tex = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#e8e8e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#c82020'; c.fillRect(0, h * 0.35, w, h * 0.3); c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.save(); c.translate(w / 2, h / 2); c.rotate(-Math.PI / 2); c.fillText('ВОДКА', 0, 5); c.restore(); });
  return new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 12), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.4, roughness: 0.4 }));
}
function sketchPad() {
  const tex = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.ellipse(w / 2, h * 0.4, 30, 38, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(w * 0.3, h * 0.9); c.quadraticCurveTo(w / 2, h * 0.6, w * 0.7, h * 0.9); c.stroke(); c.beginPath(); c.arc(w * 0.42, h * 0.37, 3, 0, 7); c.arc(w * 0.58, h * 0.37, 3, 0, 7); c.fill(); c.beginPath(); c.arc(w / 2, h * 0.47, 10, 0.3, 2.8); c.stroke(); });
  return new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.01), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
}
// "ERA 4" spelled in stars: points sampled from text drawn on a canvas
function starText(text, w = 60) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
  const d = x.getImageData(0, 0, 256, 64).data, pts = [], r = rng(5);
  for (let y = 0; y < 64; y += 3) for (let i = 0; i < 256; i += 3) if (d[(y * 256 + i) * 4] > 128 && r() < 0.85) pts.push([(i / 256 - 0.5) * w + (r() - 0.5) * 0.6, (0.5 - y / 64) * w * 0.25 + (r() - 0.5) * 0.6]);
  const P = glowPoints(pts.length, { sizeScale: 300, depthTest: false });
  P.userData.pts = pts; P.userData.ph = pts.map(() => r() * 6);
  return P;
}
// a ship of the era as it crosses the night sky: the real model, glowing softly, `len` long
function skyShip(obj, len) {
  const g = new THREE.Group(); g.add(obj);
  obj.traverse((o) => { if (!o.isMesh) return; const m = (o.material = o.material.clone()); if ('emissive' in m) { m.emissive = new THREE.Color(0xcfe0ff); m.emissiveMap = m.map || null; m.emissiveIntensity = 0.7; } m.transparent = true; m.fog = false; });
  obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
  obj.position.sub(c); g.scale.setScalar(len / Math.max(sz.x, sz.y, sz.z, 0.01));
  const mats = []; obj.traverse((o) => { if (o.isMesh) mats.push(o.material); });
  return { g, mats, tall: sz.y >= sz.x && sz.y >= sz.z };
}

export default class Handshake extends Chapter3 {
  constructor(G) {
    super(G, 35);
    G.renderer.localClippingEnabled = true;
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { rove: 0, climb: 0, soyuz: 0, apollo: 0, dock: 0, hatch: 0, shake: 0, gifts: 0, pass: 0, era: 0, korolev: 0, ring: 0, ships: 0, moonUp: 0, jfk: 0 });
    this.buildMoon(); this.T = sovietTower(this, M.r7_vostok, { name: 'tower', place: { lat: 45.9, year: 1975, sunLon: 113 }, sun: [250, 35], sets: { soyuz19: { crew: ['leonov', 'valeri_kubasov'], label: 'СОЮЗ' } } }); this.buildBaikonur(); this.buildKennedy(); this.buildCabin(); this.buildDock(); this.buildHatch(); this.buildGarden();
    Object.assign(G.narration.radio, { ch35_02: 'nasa', ch35_15: 'nasa' });
  }

  // ---------- 1. Taurus-Littrow, December 1972 ----------
  buildMoon() {
    const g = new THREE.Group();
    // a valley between great rounded mountains (the North and South Massifs)
    const MG = this.MG = moonGround({ size: 900, seed: 72, craters: [[-40, -60, 10, 2], [30, -30, 6, 1.2], [70, 40, 14, 2.5], [-80, 30, 8, 1.6]], flatten: [[0, 0, 6.5], [-1, 9.2, 5]], rocks: 1000, boulders: [[-20, -25, 1.2], [25, 18, 0.9], [-35, 40, 1.6]], clear: [[0, 0, 22, 0.15], [-22, -8, 9, 0.1]] });
    g.add(MG.group); const H = this.H = MG.height, HM = this.HM = MG.meshHeight || MG.height, Y0 = this.Y0 = H(0, 0);
    const env = envMap('moon');
    [[-300, -330, 260, 120], [260, -380, 240, 140], [420, 120, 200, 90], [-420, 180, 220, 100]].forEach(([x, z, r, h], i) => g.add(moonMassif({ x, z, r: r * 1.25, h: h * 1.15, seed: 17 + i * 5 })));
    // Challenger, standing on its four footpads in the dust
    const lm = this.lm17 = new THREE.Group(); lm.add(copy(M.lm_descent, env, 1.0)); const as = copy(M.lm_ascent, env, 1.0); as.position.y = LM_DECK; lm.add(as);
    lm.position.set(0, Y0 + LM_Y, 0); g.add(lm);
    // under the engine the blast swept the dust away in streaks; each footpad pressed a dish and pushed up a rim
    const scour = groundMark(9, (c, w, h) => { const r = rng(9); c.translate(w / 2, h / 2);
      const gr = c.createRadialGradient(0, 0, 4, 0, 0, w * 0.5); gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(0.3, 'rgba(0,0,0,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(-w / 2, -h / 2, w, h);
      for (let i = 0; i < 150; i++) { const a = r() * 6.283, r0 = w * (0.03 + r() * 0.1), r1 = r0 + w * (0.08 + r() * 0.26); c.strokeStyle = i % 3 ? `rgba(0,0,0,${0.05 + r() * 0.12})` : `rgba(255,250,240,${0.04 + r() * 0.08})`; c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } }, 512);
    scour.position.set(0, HM(0, 0) + 0.012, 0); g.add(scour);
    for (const [x, z] of [[0, 4.3], [0, -4.3], [4.3, 0], [-4.3, 0]]) {
      const d = groundMark(2.2, (c, w, h) => { c.translate(w / 2, h / 2); const gr = c.createRadialGradient(0, 0, w * 0.17, 0, 0, w * 0.34); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.32)'); gr.addColorStop(0.75, 'rgba(255,250,240,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(-w / 2, -h / 2, w, h); }, 128);
      d.position.set(x, HM(x, z) + 0.013, z); g.add(d);
    }
    const flag = copy(M.flag_1969, env, 1.0); flag.position.set(-6, HM(-6, 3), 3); flag.rotation.y = 0.8; g.add(flag);
    // the tracks: the drive in (they grow behind the wheels), and the earlier drives leaving east
    const TR = this.tracks = wheelTracks(ROUTE, HM); g.add(TR.mesh); TR.show(0);
    const old = wheelTracks(OLD_ROUTE, HM, 0.4); g.add(old.mesh); old.show(1);
    // bootprints of three days' work round the ladder, the flag and where the rover was loaded
    { const r = rng(35); for (let i = 0; i < 150; i++) { const c = [[0, 6.2, 1.8], [-5.2, 3.8, 1.6], [4.5, 6.4, 1.6], [-1.5, 8, 2.4]][i % 4], a = r() * 6.283, d = Math.sqrt(r()) * c[2], x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; if (Math.hypot(x, z - 4.3) < 0.6) continue; MG.prints?.add(x, z, r() * 6.283, i % 2 === 0); } this.oldPrints = MG.prints?.count || 0; }
    // the rover: body, four wire wheels that turn and steer
    const rv = this.rover = new THREE.Group(); rv.rotation.order = 'YXZ'; rv.add(copy(M.lunar_rover, env, 1.0)); g.add(rv);
    this.wheels = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
      const steer = new THREE.Group(); steer.position.set(sx * TRACK / 2, WR, sz * WB / 2); rv.add(steer);
      const flip = new THREE.Group(); flip.rotation.y = sx < 0 ? Math.PI : 0; steer.add(flip);
      const w = copy(M.lrv_wheel, env, 1.0); flip.add(w);
      return { steer, w, sx, sz };
    });
    // where Cernan sits and what he holds: the T-handle between the seats, the hand hold outboard, the footrest
    const mark = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); rv.add(o); return o; };
    this.rvSeat = mark(0.3, 0.2, -0.3); this.rvT = mark(0.03, 1.03, 0.02); this.rvHold = mark(0.57, 0.9, -0.2); this.rvFeet = [mark(0.4, 0.6, 0.5), mark(0.2, 0.6, 0.5)]; this.rvOut = mark(1.75, 0, -0.1);
    // Cernan: suit + helmet (the Apollo suit model)
    this.cernan = person(g, 'armstrong', V(0, 0, 0), 0); this.cernan.g.rotation.order = 'YXZ';
    wear(this.cernan, copy(M.helmet_apollo), { lift: -0.05, size: 1 }); this.people.push(this.cernan);
    this.dust = moonDust(); g.add(this.dust.mesh);
    this.wC = moonWalker(this.cernan, { height: HM, prints: MG.prints, dust: this.dust });
    MG.shade?.add(lm, rv, this.cernan.g, flag); MG.shade?.focus(0, 7, { half: 14, behind: 34, ahead: 12, tall: 8 });
    const SP = this.SPm = earthSpace(this.G, { earthR: 30 }); SP.earth.position.set(-200, 700, -900); SP.sunDir.set(0.8, 0.3, 0.25).normalize();
    const C = TR.curve, L = TR.length, pA = V(0, 0, 0), tA = V(0, 0, 0);
    this.addScene('moon', { group: g, height: H, bounds: 1.0, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        const s = this.s, F = this.F;
        SP.atmoU.sun.value.copy(SP.sunDir);
        this.key.position.copy(SP.sunDir).multiplyScalar(80); this.key.target.position.set(0, 0, 0); this.key.intensity = 2.8; this.bounce.position.set(-48, -40, -40); this.bounce.target.position.set(0, 0, 0); this.bounce.intensity = 0.9;
        // the drive: in from the west, round the lander, slowing to a stop beside it
        const k0 = this.rK || 0; this.rK = s.rove ? clamp01(k0 + dt * F / 17) : 0;
        const u = 1 - Math.pow(1 - this.rK, 1.7), d = u * L, v = (u - (1 - Math.pow(1 - k0, 1.7))) * L / Math.max(1e-4, dt * F), moving = s.rove && this.rK < 1;
        C.getPointAt(clamp01(d / L), pA); C.getTangentAt(clamp01(d / L), tA);
        const yaw = Math.atan2(tA.x, tA.z), fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx;
        // the ground under each wheel sets the pitch, the roll and how far each wheel hangs
        const hs = this.wheels.map((w) => HM(pA.x + lx * w.sx * TRACK / 2 + fx * w.sz * WB / 2, pA.z + lz * w.sx * TRACK / 2 + fz * w.sz * WB / 2));
        const hF = (hs[0] + hs[1]) / 2, hR = (hs[2] + hs[3]) / 2, hL = (hs[0] + hs[2]) / 2, hRt = (hs[1] + hs[3]) / 2, bob = moving ? Math.min(1, v / 4) : 0;
        rv.position.set(pA.x, (hF + hR) / 2 + 0.02 + Math.abs(Math.sin(t * 6.1)) * 0.035 * bob, pA.z);
        rv.rotation.set(Math.atan2(hR - hF, WB) + Math.sin(t * 4.3) * 0.025 * bob, yaw, Math.atan2(hL - hRt, TRACK) + Math.sin(t * 3.1) * 0.02 * bob);
        C.getTangentAt(clamp01((d + 1.2) / L), tA); let turn = Math.atan2(tA.x, tA.z) - yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        this.wheels.forEach((w, i) => { w.steer.rotation.y = Math.max(-0.4, Math.min(0.4, turn * 1.4)) * w.sz * (this.rK < 1 ? 1 : 0.35); w.w.rotation.x = (w.sx < 0 ? -1 : 1) * d / WR; w.steer.position.y = WR + Math.max(-0.1, Math.min(0.1, hs[i] - ((hF + hR) / 2 + (hF - hR) / 2 * w.sz + (hL - hRt) / 2 * w.sx))); });
        TR.show((d - WB / 2) / L);
        // dust thrown up and back from the wheels in flat arcs (no air: it drops straight back)
        if (moving && v > 0.6) for (const w of this.wheels) { if (Math.random() < 0.5 * F) continue; const x = pA.x + lx * w.sx * TRACK / 2 + fx * (w.sz * WB / 2 - 0.3), z = pA.z + lz * w.sx * TRACK / 2 + fz * (w.sz * WB / 2 - 0.3); this.dust.kick(x, HM(x, z) + 0.05, z, -fx + lx * w.sx * 0.25, -fz + lz * w.sx * 0.25, w.sz < 0 ? 5 : 2, 0.35 + v * 0.16); }
        MG.shade?.focus(lerp(pA.x, 0, 0.5), lerp(pA.z, 6, 0.5), { half: 14 + Math.hypot(pA.x, pA.z - 6) * 0.5, behind: 34, ahead: 14, tall: 8 });
        // Cernan: at the controls; then down from his seat, across to the ladder, and up it
        const P = this.cernan, W = this.wC; rv.updateMatrixWorld(true);
        if (!s.climb) {
          this.cT = 0; this.cPh = 0; sit(P, true); P.pose = 'hold'; P.inner.rotation.x = 0;
          this.rvSeat.getWorldPosition(P.g.position); P.g.rotation.copy(rv.rotation);
          P.ik = { RightHand: { to: this.rvT, k: 1 }, LeftHand: { to: this.rvHold, k: 1 }, LeftFoot: { to: this.rvFeet[0], k: 1 }, RightFoot: { to: this.rvFeet[1], k: 1 } };
          P.look = null;
        } else {
          this.cT += dt * F;
          if (this.cPh === 0) {
            // he swings his legs out and stands down beside the rover, between the wheels
            const k = ease(this.cT / 1.6); sit(P, k < 0.35); P.ik = {}; P.pose = 'idle';
            this.rvSeat.getWorldPosition(_t); this.rvOut.getWorldPosition(P.g.position); P.g.position.y = HM(P.g.position.x, P.g.position.z);
            P.g.position.lerpVectors(_t, P.g.position, k); P.g.position.y += Math.sin(k * Math.PI) * 0.12; P.g.rotation.set(0, yaw + k * 0.9, 0);
            if (this.cT >= 1.6) { this.cPh = 1; W.place(P.g.position.x, P.g.position.z, yaw + 0.9); this.dust.kick(P.g.position.x, P.g.position.y, P.g.position.z, lx, lz, 20, 0.5); W.goTo(0, 5.32, { gait: 'lope', face: Math.PI }); }
          } else if (this.cPh === 1) {
            if (!W.busy) { this.cPh = 2; this.cT = 0; W.off(); P.ik = {}; P._cl = null; }
          } else {
            // up: onto the footpad, a long pull up to the bottom rung, then rung by rung to the porch
            this.climb(P, 4 - Math.min(2, this.cT < 2.4 ? this.cT / 2.4 : 1 + (this.cT - 2.4) / 7), dt * F);
            if (this.cT > 9.6) P.look = _t.set(40, 60, 80).clone();
          }
        }
        W.update(dt * F); this.dust.update(dt * F);
      } });
  }
  // Cernan on the ladder (facing Challenger): c 4 standing on the Moon .. 3.5 on the footpad .. 3 on the bottom rung ..
  // 2 on the top rung. Boots on the rungs and gloves on the rails by IK (the same ladder as era3_a11_moonwalk.js).
  climb(P, c, dt) {
    const Y0 = this.Y0, g = P.g, C = (P._cl ||= { L: V(0, 0, 0), R: V(0, 0, 0), hl: V(0, 0, 0), hr: V(0, 0, 0), on: 0 });
    let lean, feet = 1, hands = 1, hy;
    if (c < 3) { const r = (c - 2) * 8, at = ladAt((r + 0.5) / 9.3), k = ease(r / 2.5); g.position.set(0, Y0 + at.y, at.z + 0.05); lean = lerp(0.45, 0.72, k); hy = lerp(0.62, 0.98, k); }
    else if (c < 3.5) { const k = ease((c - 3) * 2), r8 = rung(8); g.position.set(0, lerp(Y0 + r8.y, Y0 + PAD.y, k), lerp(r8.z + 0.05, PAD.z + 0.12, k)); lean = lerp(0.72, 0.3, k); hy = lerp(0.98, 1.25, k); feet = 1 - k; }
    else { const k = ease((c - 3.5) * 2), gy = this.HM(0, 5.32); g.position.set(0, lerp(Y0 + PAD.y, gy, k) + Math.sin(k * Math.PI) * 0.1, lerp(PAD.z + 0.12, 5.32, k)); lean = lerp(0.3, 0, k); hands = 1 - k; hy = 1.25; feet = 0; }
    g.rotation.set(0, Math.PI, 0); P.inner.rotation.x = lean; P.pose = 'idle'; sit(P, false);
    // which rung each boot is on: they take turns (facing Challenger, his left is -x)
    const r = clamp01(c - 2) * 8, li = Math.min(8, 2 * Math.round(r / 2)), ri = Math.min(7, Math.max(1, 2 * Math.round((r - 1) / 2) + 1));
    const fl = rung(li), fr = rung(ri), kk = Math.min(1, dt * 7), first = !C.on; C.on = 1;
    _t.set(-0.13, Y0 + fl.y + 0.1, fl.z + 0.05); first ? C.L.copy(_t) : C.L.lerp(_t, kk);
    _t.set(0.13, Y0 + fr.y + 0.1, fr.z + 0.05); first ? C.R.copy(_t) : C.R.lerp(_t, kk);
    const yh = g.position.y - Y0 + hy;
    _t.copy(railAt(yh + 0.07, -1)); _t.y += Y0; first ? C.hl.copy(_t) : C.hl.lerp(_t, kk);
    _t.copy(railAt(yh - 0.07, 1)); _t.y += Y0; first ? C.hr.copy(_t) : C.hr.lerp(_t, kk);
    P.ik = { LeftFoot: { to: C.L, k: feet, walker: false }, RightFoot: { to: C.R, k: feet, walker: false }, LeftHand: { to: C.hl, k: hands, walker: false }, RightHand: { to: C.hr, k: hands, walker: false } };
  }

  // ---------- 2. Baikonur: the Soyuz ----------
  buildBaikonur() {
    const g = new THREE.Group(), N = noise2(51), k = new Kit();
    g.add(groundPlane({ size: 5000, seg: 100, h: () => 0, color: (x, z, c) => { const m = N(x / 40, z / 40); c.setRGB(0.62 + m * 0.08, 0.56 + m * 0.07, 0.4 + m * 0.05); } }));
    const pad = V(25, 0, -160);
    k.box(60, 2, 60, 0x8a867a, [pad.x, 1, pad.z]); for (const sx of [-1, 1]) k.box(4, 48, 4, 0xa84a2a, [pad.x + sx * 9, 24, pad.z - 2], [0, 0, sx * 0.08]);
    k.box(30, 3, 4, 0x6a6a6a, [pad.x - 40, 1.5, pad.z + 20]);
    // Gagarin's Start as it really looks: the pad on its concrete shelf over the flame pit, four lightning masts,
    // floodlight towers, the railway the rocket came in on with the erector wagon parked on it, the assembly
    // hall and water tower far off, a row of power poles, trucks and a bus, and the dry steppe's tufts and scrub
    { const r = rng(57);
      k.box(90, 1.2, 70, 0x9a968a, [pad.x, 0.6, pad.z]); k.box(50, 0.5, 46, 0x3a3834, [pad.x + 4, 0.25, pad.z - 52]);
      for (const [x, z] of [[-34, -30], [34, -30], [-34, 30], [34, 30]]) { k.cyl(0.25, 0.9, 64, 6, 0x8a8e92, [pad.x + x, 32, pad.z + z]); k.cyl(0.03, 0.2, 10, 4, 0x8a8e92, [pad.x + x, 69, pad.z + z]); for (let y = 8; y < 60; y += 8) k.box(1.6 - y * 0.018, 0.12, 1.6 - y * 0.018, 0x6a6e72, [pad.x + x, y, pad.z + z]); }
      for (const [x, z] of [[-60, 10], [60, 10]]) floodTower(k, pad.x + x, pad.z + z, Math.atan2(-x, -10), 26);
      // the railway, from the pad out past you
      for (const o of [-0.76, 0.76]) k.box(0.1, 0.14, 420, 0x4a4a4c, [pad.x - 14 + o, 0.27, pad.z + 230]);
      for (let i = 0; i < 140; i++) { const z = pad.z + 22 + i * 3, x = pad.x - 14; k.box(2.6, 0.1, 0.3, 0x5a4a3a, [x, 0.17, z]); }
      k.box(4.2, 0.24, 420, 0x8a8068, [pad.x - 14, 0.0, pad.z + 230]);
      { const z = pad.z + 70, x = pad.x - 14; k.box(3.2, 1.2, 26, 0x4a5a4a, [x, 1.3, z], [0, 0, 0]); k.box(2.2, 2.4, 22, 0x6a7a62, [x, 3.2, z], [0.06, 0, 0]); for (const dz of [-10, -4, 4, 10]) for (const sx of [-0.8, 0.8]) k.cyl(0.45, 0.45, 0.2, 10, 0x1a1a1a, [x + sx, 0.75, z + dz], [0, 0, Math.PI / 2]); k.box(3, 3, 5, 0x3a6a4a, [x + 0.6, 2.4, z + 17], [0, 0, 0]); k.box(2.6, 1, 0.1, 0x1e2c36, [x + 0.8, 3.2, z + 19.55], [0, 0, 0]); }
      // far buildings
      k.box(120, 30, 60, 0xb8b4a4, [-420, 15, -520]); for (let i = 0; i < 6; i++) k.box(8, 22, 0.5, 0x5a6a72, [-470 + i * 20, 12, -489.6]); k.box(60, 10, 30, 0xa8a494, [-300, 5, -470]);
      k.cyl(3, 3, 6, 10, 0xc8c4b8, [330, 26, -420]); k.cyl(0.8, 1.2, 24, 6, 0x9a968a, [330, 12, -420]);
      for (const [x, z, w, d, h] of [[140, -40, 22, 10, 5], [170, -80, 14, 9, 4], [-110, 30, 18, 8, 4.5], [95, 60, 9, 6, 3.2]]) { k.box(w, h, d, 0xc4bca4, [x, h / 2, z]); k.box(w + 0.6, 0.3, d + 0.6, 0x6a6458, [x, h + 0.15, z]); for (let i = 0; i < Math.floor(w / 3.5); i++) k.box(1.2, 1.3, 0.06, 0x2a3a48, [x - w / 2 + 2 + i * 3.5, h * 0.55, z + d / 2 + 0.04]); k.box(1.1, 2.1, 0.06, 0x5a4a3a, [x + w / 2 - 1.2, 1.05, z + d / 2 + 0.05]); }
      for (let i = 0; i < 16; i++) { const x = -260 + i * 34, z = 46 + i * 2; k.cyl(0.12, 0.16, 9, 5, 0x5a4a3a, [x, 4.5, z]); k.box(2.4, 0.12, 0.12, 0x5a4a3a, [x, 8.4, z]); }
      for (const [x, z, yw, col] of [[14, 9, 0.4, 0x4a5a3a], [20, 5, 0.2, 0x4a5a3a], [-16, 12, -0.5, 0xd8d0b8]]) { k.box(2.4, 1.3, 6.2, col, [x, 1.5, z], [0, yw, 0]); k.box(2.3, 1.6, 2.0, col, [x + Math.sin(yw) * 2.1, 2.2, z + Math.cos(yw) * 2.1], [0, yw, 0]); k.box(2.1, 0.7, 0.08, 0x1e2c36, [x + Math.sin(yw) * 3.12, 2.5, z + Math.cos(yw) * 3.12], [0, yw, 0]); for (const o of [-2, 2]) for (const sx of [-1.1, 1.1]) k.cyl(0.5, 0.5, 0.32, 10, 0x141414, [x + Math.cos(yw) * sx + Math.sin(yw) * o, 0.5, z - Math.sin(yw) * sx + Math.cos(yw) * o], [0, yw, Math.PI / 2]); }
      // the steppe: dry grass tufts, low grey-green scrub, stones
      for (let i = 0; i < 1500; i++) { const a = r() * 6.283, d = 3 + Math.pow(r(), 0.8) * 240, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - pad.x, z - pad.z) < 50) continue; const s2 = 0.14 + r() * 0.3 + (d > 60 ? 0.3 : 0);
        k.add(new THREE.IcosahedronGeometry(s2, 1), [0x8a8448, 0x7a7a42, 0x9a9050, 0x6a7046, 0xa89a5c][i % 5], [x, s2 * 0.2, z], [0, r() * 6, 0], [1 + r(), 0.5 + r() * 0.6, 1 + r()]); }
      for (let i = 0; i < 120; i++) { const a = r() * 6.283, d = 6 + r() * 200; k.add(new THREE.IcosahedronGeometry(0.12 + r() * 0.25, 0), 0x8a8474, [Math.cos(a) * d, 0.05, Math.sin(a) * d], [r(), r(), r()], [1.3, 0.6, 1]); }
      for (let i = 0; i < 26; i++) { k.cyl(0.05, 0.05, 1.6, 4, 0x6a6a62, [-30 + i * 2.5, 0.8, -14]); } k.box(64, 0.04, 0.04, 0x8a8a84, [0, 1.5, -14]); k.box(64, 0.04, 0.04, 0x8a8a84, [0, 0.8, -14]); }
    g.add(k.mesh(FLAT));
    this.soyuzR = new Rocket(g, { parts: [{ M: M.r7_vostok, y: 1.3 }], engines: [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].map(([x, z]) => ({ x, z, y: -1.2, len: 10, width: 1.4, kind: 'kero' })), size: 1.1, hold: 2.6, accel: 9, az: 63, tilt: 40, tiltAt: 1400, env: envMap('day'), trench: 0, glowEnd: 60, trailEnd: 50 });
    this.soyuzR.place(pad.x, 2, pad.z);
    this.bkPuffs = new Puffs(600, { floor: 2 }); g.add(this.bkPuffs.mesh);
    this.bkFolk = [['soviet_engineer', -2, -1, Math.PI], ['soviet_woman', 1.2, -1.6, Math.PI + 0.2], ['soviet_worker', 3, -0.5, Math.PI - 0.2]].map(([w, x, z, yaw]) => person(g, w, V(x, 0, z), yaw));
    this.people.push(...this.bkFolk);
    this.addScene('baikonur', { group: g, bounds: 1.2, place: { lat: 45.9, year: 1975, sunLon: 113 }, amb: 0.6, fogFar: 5000, mist: 0.05,
      sky: () => { this.G.sky.set(230, 45); this.key.position.set(-200, 260, 160); this.key.target.position.set(0, 0, -300); this.key.intensity = 2.4; },
      update: (dt, t) => { this.soyuzR.update(dt, t, this.F); this.bkPuffs.update(this.G, dt * this.F, [3, 0], this.soyuzR.flash || 0);
        this.bkFolk.forEach((P, i) => { P.look = this.soyuzR.pos.clone(); P.pointAt.copy(P.look); P.pose = this.soyuzR.rising ? (i % 2 ? 'wave' : 'point') : 'idle'; }); } });
  }

  // ---------- 2. Florida: the last Apollo, on its Saturn IB ----------
  buildKennedy() {
    const g = new THREE.Group(), N = noise2(52), k = new Kit();
    g.add(groundPlane({ size: 5000, seg: 100, h: () => 0, color: (x, z, c) => { const m = N(x / 30, z / 30); c.setRGB(0.32 + m * 0.1, 0.4 + m * 0.08, 0.2); } }));
    const S = this.ksea = sea({ size: 9000, col: 0x2a5a7a, sky: 0xa8c8e8, sun: V(0.9, 0.5, 0) }); S.position.set(4800, -0.6, 0); g.add(S);
    const pad = V(-30, 0, -230);
    k.box(80, 6, 70, 0x9a968c, [pad.x, 3, pad.z]);
    // the "milkstool": a tall pedestal that lifted the smaller rocket so it lined up with the tower's arms
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) k.box(0.8, 39, 0.8, 0xd8d8d4, [pad.x + x, 6 + 19.5, pad.z + z], [0, 0, x * 0.006]);
    k.box(10, 1, 10, 0xd8d8d4, [pad.x, 6 + 39, pad.z]);
    // the Cape round it: palmetto scrub and palms, the press site where you stand (network huts, camera
    // stands, cars), the Vehicle Assembly Building on the skyline
    g.add(capeDressing({ at: { x: pad.x, z: pad.z }, r: 70, seaX: 3000, road: null, gear: true, seed: 35, keep: [{ x: 0, z: 4, r: 46 }] }));
    g.add(kscDressing({ pad: { x: pad.x, z: pad.z }, you: { x: 0, z: 2 }, seed: 36, site: true, scrub: false, basin: false, crawler: false, vab: { x: -760, z: -1300 } }).group);
    g.add(k.mesh(FLAT));
    const T = copy(M.launch_tower, envMap('day'), 0.9); T.position.set(pad.x, 6, pad.z); g.add(T);
    const S4 = 26.3, parts = [{ M: M.saturn_ib_s1, y: 0 }, { M: M.saturn_s4b, y: S4 }, { M: M.saturn_sla, y: S4 + SAT_Y.sla - SAT_Y.s4b }, { M: M.apollo_csm, y: S4 + SAT_Y.csm - SAT_Y.s4b }, { M: M.apollo_les, y: S4 + SAT_Y.les - SAT_Y.s4b }];
    const h1 = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4, r = i % 2 ? 2.6 : 1.4; return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: -1.8, len: 18, width: 1.8, kind: 'kero' }; });
    this.ibR = new Rocket(g, { parts, engines: h1, size: 1.4, hold: 3.0, accel: 6, az: 50, tilt: 35, tiltAt: 1800, env: envMap('day'), trench: 0, glowEnd: 80, trailEnd: 70, lightI: 500 });
    this.ibR.place(pad.x, 6 + 39.5 + 1.9, pad.z);
    this.kPuffs = new Puffs(700, { floor: 6 }); g.add(this.kPuffs.mesh);
    this.kFolk = [['reporter', -3, -0.8, Math.PI], ['man_suit', -1.2, -1.2, Math.PI + 0.15], ['woman_dress', 2.0, -0.9, Math.PI - 0.1]].map(([w, x, z, yaw]) => person(g, w, V(x, 0, z), yaw));
    this.people.push(...this.kFolk);
    this.addScene('kennedy', { group: g, bounds: 1.2, place: { lat: 28.6, year: 1975, sunLon: 113 }, amb: 0.5, fogFar: 4000,
      sky: () => { this.G.sky.set(270, 40); this.key.position.set(-250, 220, 0); this.key.target.position.set(0, 0, -300); this.key.intensity = 2.2; },
      update: (dt, t) => { S.userData.update?.(t); this.ibR.update(dt, t, this.F); this.kPuffs.update(this.G, dt * this.F, [2, 0], this.ibR.flash || 0);
        this.kFolk.forEach((P, i) => { P.look = this.ibR.pos.clone(); P.pointAt.copy(P.look); P.pose = this.ibR.rising ? (i % 2 ? 'wave' : 'point') : 'idle'; }); } });
  }

  // ---------- 2. Inside the last Apollo, climbing ----------
  buildCabin() {
    const g = new THREE.Group();
    const C = this.Cc = cabin('apollo', { seat: 'center' }); g.add(C.group);
    dressCabin(C);
    // (for the launch both wear the pressure suit and helmet: Slayton's own head on the suit, not his shirt and tie)
    this.staC = C.seat(person(C.group, 'stafford', C.crew[0].pos.clone(), Math.PI), 0);
    this.slaC = C.seat(person(C.group, 'slayton_suit', C.crew[1].pos.clone(), Math.PI), 1);
    for (const P of [this.staC, this.slaC]) wear(P, copy(M.helmet_apollo), { lift: -0.05, size: 1 });
    this.people.push(this.staC, this.slaC);
    this.addScene('cabin', { group: g, bounds: 0.2, indoors: true, airless: true, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true); this.G.sky.set(270, 40); },
      update: (dt, t) => {
        this.key.position.set(3, 6, -3); this.key.target.position.set(0, 1.4, 0); this.key.intensity = 1.6;
        this.slaC.pose = this.s.dekeTalk ? 'talk' : 'idle'; this.slaC.look = V(0, 1.6, 0);
        C.group.position.set((Math.random() - 0.5) * 0.004 * this.s.shakeC, (Math.random() - 0.5) * 0.004 * this.s.shakeC, 0);
      } });
  }

  // ---------- 3. The docking, outside ----------
  buildDock() {
    const g = new THREE.Group();
    const SP = this.SPd = earthSpace(this.G, { earthR: 1500 });
    SP.earth.position.set(0, -1500 - 220, -300); SP.face(46, 4);   // they met over Europe (not the white pole)
    SP.sunDir.set(0.5, 0.6, 0.4).normalize();
    this.sunD = spaceSun(50); SP.group.add(this.sunD);
    const env = envMap('space'), box = new THREE.Box3();
    // Apollo with the Docking Module on its nose (from the right), Soyuz (from the left); the joins are measured
    // from the models, so the module sits on the command module's nose and its far end meets the Soyuz's
    const ap = this.apD = new THREE.Group(); const csm = copy(M.apollo_csm, env, 1.1); ap.add(csm);
    ap.updateMatrixWorld(true); const nose = box.setFromObject(csm).max.y;
    const dm = copy(M.docking_module, env, 1.1); dm.position.y = nose - 0.12; ap.add(dm);
    ap.updateMatrixWorld(true); const tipA = box.setFromObject(ap).max.y;
    const sy = this.syD = new THREE.Group(); const so = copy(M.soyuz19, env, 1.0); so.rotation.x = Math.PI; sy.add(so);
    sy.updateMatrixWorld(true); const tipS = -box.setFromObject(sy).min.y;
    ap.rotation.z = Math.PI / 2; g.add(ap); sy.rotation.z = Math.PI / 2; g.add(sy);
    this.addScene('dock', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        const s = this.s;
        SP.earth.rotation.y += dt * 0.01; SP.atmoU.sun.value.copy(SP.sunDir); this.sunD.position.copy(SP.sunDir).multiplyScalar(1400).add(EYE);
        this.key.position.copy(SP.sunDir).multiplyScalar(80); this.key.target.position.set(0, 0, -24); this.key.intensity = 2.4;
        this.dK = s.dock ? clamp01((this.dK || 0) + dt * this.F / 14) : 0;
        const gap = lerp(12, 0, ease(this.dK));
        // the Docking Module's far end meets the Soyuz's nose at x = 0
        ap.position.set(gap / 2 + tipA, 0.8, -24); sy.position.set(-gap / 2 - tipS + 0.02, 0.8, -24);
      } });
  }

  // ---------- 3. Inside: the hatch ----------
  buildHatch() {
    const g = new THREE.Group();
    // the Docking Module you float in, and the Soyuz orbital module beyond its hatch (tools/blender/astp.py)
    const A = this.astp = astpSet(); g.add(A.group);
    // the Earth, turning past the orbital module's porthole
    const SP = this.SPh = earthSpace(this.G, { earthR: 1500 });
    const YOU = V(0, 1.6, 0.55), out = ASTP.port.clone().sub(YOU).normalize();
    SP.earth.position.copy(out).multiplyScalar(1500 + 240).add(YOU); SP.face(46, 4); SP.sunDir.copy(out).multiplyScalar(-1).add(V(0.5, 0.4, 0)).normalize();
    // the people, all floating with their knees drawn up, in their flight coveralls (no helmets in orbit):
    // Stafford on the left of the tunnel at the hatch, Slayton beside you on the right; beyond the hatch Leonov,
    // leaning in, and Kubasov behind him. Vance Brand stayed in the command module (the closed hatch behind you).
    this.sta = person(g, 'stafford_flight', V(-0.47, 0.8, -0.45), Math.PI); this.sla = person(g, 'slayton_flight', V(0.57, 0.8, -0.62), Math.PI);
    this.leo = person(g, 'leonov_flight', V(0.2, 0.8, -2.75), 0); this.kub = person(g, 'kubasov_flight', V(-0.36, 0.9, -3.2), 0);
    this.crewH = [this.sta, this.leo, this.kub, this.sla]; this.people.push(...this.crewH);
    for (const P of this.crewH) sit(P, true);
    this.tubeV = vodkaTube(); holdProp(this.leo, this.tubeV, 'Left', [0, 0.06, 0.04]);
    this.padS = sketchPad(); holdProp(this.kub, this.padS, 'Left', [0, 0.06, 0.05]);
    this.seeds = picture(0.1, 0.13, (c, w, h) => { c.fillStyle = '#e8dcb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a6a2a'; c.beginPath(); c.ellipse(w / 2, h * 0.45, w * 0.25, h * 0.2, 0, 0, 7); c.fill(); c.fillStyle = '#333'; c.font = `bold ${h * 0.12 | 0}px sans-serif`; c.textAlign = 'center'; c.fillText('SEEDS', w / 2, h * 0.85); }, { frame: 0xb8a888, px: 128 });
    holdProp(this.sta, this.seeds, 'Left', [0, 0.08, 0.04]);
    // where the two right hands meet: in the middle of the open hatch
    const CL = V(0, 1.56, ASTP.Z0 + 0.06), hS = V(0, 0, 0), hL = V(0, 0, 0), hip = V(0, 0, 0);
    this.addScene('hatch', { group: g, bounds: 0.25, indoors: true, airless: true, space: SP, amb: 0, fogFar: 9000,
      enter: () => { this.G.sky.set(200, -40); },
      update: (dt, t) => {
        const s = this.s;
        SP.earth.rotation.y += dt * 0.012; SP.atmoU.sun.value.copy(SP.sunDir);
        this.hK = s.hatch ? clamp01((this.hK || 0) + dt * this.F / 3.5) : 0; A.open(ease(this.hK));
        this.lamp.position.set(0.1, 2.15, -0.5); this.lamp.intensity = 2.4; this.lamp.distance = 5; this.lamp2.position.set(0, 2.3, -2.6); this.lamp2.color.setHex(0xf4f0dc); this.lamp2.intensity = 0.4 + 1.8 * ease(this.hK); this.lamp2.distance = 4.5;
        this.key.intensity = 0;
        // drifting a little; Stafford and Leonov come to the hatch as it opens and reach through it
        const near = ease(clamp01((this.hK - 0.5) / 0.5)), reach = this.rch = lerp(this.rch || 0, s.shake ? 1 : 0, Math.min(1, dt * this.F * 2.2));
        const bob = (a, b) => Math.sin(t * a + b) * 0.012;
        floatAt(this.sta, hip.set(-0.47 + bob(0.4, 1), 1.3 + bob(0.5, 0), lerp(-0.45, -0.8, near)), Math.PI - 0.12, lerp(0.4, 0.8, near));
        floatAt(this.leo, hip.set(0.2 + bob(0.45, 2), 1.3 + bob(0.42, 1), lerp(-2.75, -2.2, near)), -0.06, lerp(0.25, 0.55, near));
        floatAt(this.sla, hip.set(0.61 + bob(0.38, 3), 1.38 + bob(0.4, 2), -0.82), -Math.PI / 2 - 0.3, 0.12);
        floatAt(this.kub, hip.set(-0.36 + bob(0.36, 4), 1.5 + bob(0.38, 3), -3.2), 0.14, 0.3);
        const shakeY = s.shake ? Math.sin(t * 7.5) * 0.022 * clamp01(1.6 - (this.shT = (this.shT || 0) + dt * this.F) * 0.4) : (this.shT = 0);
        hS.copy(CL).add(_t.set(-0.012, shakeY, 0.03)); hL.copy(CL).add(_t.set(0.012, shakeY, -0.03));
        this.sta.ik.RightHand = { to: hS, k: reach }; this.leo.ik.RightHand = { to: hL, k: reach };
        this.sta.pose = s.staTalk ? 'talk' : 'idle'; this.leo.pose = s.leoTalk ? 'talk' : 'idle';
        this.sta.look = _t.set(0.3, 1.85, -1.85).clone(); this.leo.look = _t.set(-0.2, 1.7, 0.4).clone();
        this.kub.pose = s.gifts ? 'work' : 'idle'; this.kub.look = s.gifts ? V(-0.1, 1.5, -2.6) : V(-0.2, 1.9, -1.3);
        this.sla.pose = 'idle'; this.sla.look = s.hatch ? V(0.1, 1.7, -1.9) : V(0, 1.6, -1.5);
        this.tubeV.visible = this.padS.visible = this.seeds.visible = !!s.gifts;
      },
      exit: () => { this.lamp2.color.setHex(0xfff0dc); } });
  }

  // ---------- 4. The garden, near Washington ----------
  buildGarden() {
    const g = new THREE.Group(), N = noise2(61);
    // the land beyond the garden: dark fields and woods; the garden itself is the Blender set
    const far = groundPlane({ size: 600, seg: 80, h: (x, z) => (Math.hypot(x, z) > 40 ? N(x / 40, z / 40) * 3 : 0), color: (x, z, c) => { const m = N(x / 3, z / 3); c.setRGB(0.05 + m * 0.015, 0.085 + m * 0.02, 0.05); } }); far.position.y = -0.04; g.add(far);
    g.add(gardenSet());
    { const r = rng(64), sp = [];
      for (let i = 0; i < 11; i++) sp.push({ x: -30 + i * 6 + r() * 2.5, y: 0, z: -19 - r() * 9, s: 0.85 + r() * 0.4 });
      for (const [x, z] of [[-19, 2], [-21, 12], [20, 4], [22, 14], [-13, 24], [14, 25], [-26, -8], [27, -6], [-34, 6], [36, 10]]) sp.push({ x, y: 0, z, s: 0.9 + r() * 0.35 });
      g.add(grove('deciduousTree', sp, { seed: 64, detail: 'mid', variants: 4, height: 11 }).group); }
    // the family: Wernher von Braun and Maria in the garden armchairs, their son at the telescope, their daughter by her mother
    const [c0, c1] = GARDEN.chairs;
    this.wvb = person(g, 'von_braun', V(c0.x, 0.02, c0.z), c0.yaw); sit(this.wvb);
    this.maria = person(g, 'maria_von_braun', V(c1.x, 0.02, c1.z), c1.yaw); sit(this.maria);
    this.peter = person(g, 'boy', V(-3.1, 0, -2.3), Math.PI + 0.1);
    this.girl = person(g, 'girl', V(2.55, 0, -3.25), -2.9);
    this.fam = [this.wvb, this.maria, this.peter, this.girl]; this.people.push(...this.fam);
    // Korolev, an echo: he comes when Leonov speaks to him, and stands where von Braun can turn to him
    const KP = V(-1.6, 0, -5.0);
    this.korolev = new Echo(this.G, g, { model: 'korolev', tint: 0xffc890, pos: KP, face: Math.atan2(c0.x - KP.x, c0.z - KP.z), seed: 35 });
    this.korLab = label('Sergei Korolev', 0.17); this.korLab.position.set(KP.x, 2.12, KP.z); this.korLab.material.opacity = 0; g.add(this.korLab);
    this.wvbLab = label('Wernher von Braun', 0.14); this.wvbLab.position.set(c0.x, 1.62, c0.z); this.wvbLab.material.opacity = 0; g.add(this.wvbLab);
    // everyone who carried the race, in a ring of light round the lawn (open toward the house behind you)
    this.ringE = RING.map(([model, name, tint], i) => {
      const a = (RING_A0 + i * RING_STEP) * D2R, x = Math.sin(a) * RING_R, z = -Math.cos(a) * RING_R;
      const E = new Echo(this.G, g, { model, tint, pos: V(x, 0, z), face: Math.atan2(-x, -z), seed: 91 + i * 3 });
      E.lab = label(name, 0.17); E.lab.position.set(x, 2.14, z); E.lab.material.opacity = 0; E.lab.visible = false; g.add(E.lab); E.a = a;
      return E;
    });
    { const a = (RING_A0 - 5) * D2R; this.laika = animal(g, 'laika', V(Math.sin(a) * (RING_R - 0.45), 0, -Math.cos(a) * (RING_R - 0.45)), Math.atan2(-Math.sin(a), Math.cos(a))); this.laika.mode = 'sit'; this.laika.g.visible = false; }
    this.ringGlow = glowPoints(160 + RING.length, { sizeScale: 300 }); g.add(this.ringGlow);
    // the bright moving star: the two ships, joined, crossing from west to east
    this.passStar = glowSprite(0xfff8e8, 9, 0); g.add(this.passStar);
    // the ships of the era, crossing in the order they flew, each with its name
    const env = envMap('space');
    const build = (n) => { if (n === 'apollo') { const o = new THREE.Group(), c = copy(M.apollo_csm, env, 1); o.add(c); o.updateMatrixWorld(true); const top = new THREE.Box3().setFromObject(c).max.y; const l = copy(M.lm_ascent, env, 1); l.rotation.x = Math.PI; l.position.y = top + 1.9; o.add(l); return o; }
      if (n === 'astp') { const o = new THREE.Group(), c = copy(M.apollo_csm, env, 1); o.add(c); o.updateMatrixWorld(true); const b = new THREE.Box3(), top = b.setFromObject(c).max.y; const d = copy(M.docking_module, env, 1); d.position.y = top - 0.12; o.add(d); o.updateMatrixWorld(true); const tip = b.setFromObject(o).max.y;
        const so = copy(M.soyuz19, env, 1), sg = new THREE.Group(); so.rotation.x = Math.PI; sg.add(so); sg.updateMatrixWorld(true); sg.position.y = tip - b.setFromObject(sg).min.y; o.add(sg); return o; }
      return copy(M[n], env, 1); };
    this.ships = SHIPS.map(([n, name, len], i) => { const S = skyShip(build(n), len); S.g.visible = false; g.add(S.g); S.lab = label(name, 2.1, { color: '#dfe9ff', glowCol: 'rgba(140,180,255,0.7)' }); S.lab.material.opacity = 0; S.lab.visible = false; g.add(S.lab);
      S.glow = glowSprite(0xbfd4ff, len * 2.2, 0); g.add(S.glow); S.i = i; return S; });
    this.era = starText('ERA 4', 220); g.add(this.era); this.era.visible = false;
    const look = V(0, 0, 0), SD = 40;
    // where ship i is, k of the way along the great arc from the west (left) to its place in the arch
    const shipAt = (i, k, out) => { const az = lerp(-112, -52.5 + i * 15, k) * D2R, el = (17 + 21 * Math.cos(az * 0.9)) * D2R; return out.set(Math.sin(az) * Math.cos(el) * SD, Math.sin(el) * SD, -Math.cos(az) * Math.cos(el) * SD); };
    this.addScene('garden', { group: g, bounds: 1.5, place: { lat: 38.8, year: 1975, sunLon: 115 }, amb: 0.15, fogFar: 2500,
      sky: () => { this.G.sky.set(300, -28); skyLevel(this.G, 1, 1); this.G.sky.hideMoon?.(); },
      exit: () => { this.lamp.color.setHex(0xffe8c8); this.lamp2.color.setHex(0xfff0dc); this.lamp2.decay = 1.4; this.lamp2.distance = 12; this.G.skyFigures?.stopAll?.(); },
      update: (dt, t) => {
        const s = this.s, G = this.G, F = this.F;
        // the lantern between the chairs and the light from the house on the people
        this.lamp.position.set(GARDEN.side.x, 1.0, GARDEN.side.z + 0.9); this.lamp.color.setHex(0xffc890); this.lamp.intensity = 1.5; this.lamp.distance = 7;
        this.lamp2.position.set(0, 3.2, 5); this.lamp2.color.setHex(0xffd8a8); this.lamp2.intensity = 2.2 + 2.2 * (this.rgK || 0); this.lamp2.distance = 22; this.lamp2.decay = 1.0;
        this.key.position.set(60, 38, -80); this.key.target.position.set(0, 0, 0); this.key.intensity = 0.16 + 0.3 * (this.mK || 0);
        // the two ships passing over
        this.pK = s.pass ? (this.pK || 0) + dt * F / 60 : 0;
        const a = lerp(-1.25, 1.25, this.pK), el = 0.42 + Math.cos(a) * 0.5;
        this.passStar.position.set(Math.sin(a) * 400, Math.sin(el) * 400, -Math.cos(el) * 280 - 40);
        this.passStar.material.opacity = s.pass && this.pK < 1 ? 0.9 * clamp01(this.pK * 10) * clamp01((1 - this.pK) * 10) : 0;
        look.copy(s.pass && this.pK < 1 ? this.passStar.position : _t.set(0, 30, -60));
        // the Moon comes up in the north-east, big and warm
        this.mK = s.moonUp ? clamp01((this.mK || 0) + dt * F / 16) : 0;
        if (s.moonUp) G.sky.setMoon(52, lerp(-5, 15, ease(this.mK)), 2.6, 0.42); else G.sky.hideMoon?.();
        // the family
        const kor = this.korolev, kHead = _t.set(-1.6, 1.55, -5.0).clone();
        this.wvb.pointAt.copy(look); this.wvb.look = s.wvbTalk ? V(GARDEN.rug.x, 1.0, GARDEN.rug.z + 2.2) : s.duo ? kHead : look; this.wvb.pose = s.wvbTalk ? 'talk' : s.pass === 1 && this.pK < 0.25 && !s.korolev ? 'point' : 'idle';
        this.maria.look = s.ring ? V(-4, 1.5, -6) : look; this.maria.pose = 'idle';
        this.peter.look = look; this.peter.pose = s.pass && this.pK < 0.3 ? 'point' : 'idle'; this.peter.pointAt?.copy(look);
        this.girl.look = s.ships ? look : s.wvbTalk ? V(-1.5, 1.2, -2.4) : look; this.girl.pose = 'idle';
        // Korolev
        if (s.korolev && !kor.on) { kor.show(true); G.audio.chime?.(kor.P.g.position, 0.25); }
        if (!s.korolev && kor.on) kor.show(false);
        kor.P.look = s.duo ? V(-1.5, 1.15, -2.4) : look; kor.P.pose = s.duo === 2 ? 'talk' : 'idle'; kor.update(dt, t); this.lit(kor, 0.66);
        this.korLab.material.opacity = kor.k * 0.9; this.korLab.visible = kor.k > 0.02; this.wvbLab.material.opacity = kor.k * 0.9 * (s.ring ? 1 : 0); this.wvbLab.visible = this.wvbLab.material.opacity > 0.02;
        // the ring: they appear one by one, in the order of the story
        this.rgK = s.ring ? clamp01((this.rgK || 0) + dt * F / 9) : 0;
        this.ringE.forEach((E, i) => {
          if (s.ring && !E.on) { E.delay ??= 0.3 + i * 0.5; E.delay -= dt * F; if (E.delay <= 0) { E.show(true); if (i % 3 === 0) G.audio.chime?.(E.P.g.position, 0.2); } }
          if (!s.ring) { E.delay = undefined; if (E.on) E.show(false); }
          E.P.look = s.jfk === 2 ? V(0, 1.5, 0) : look; E.P.pose = E.P.model && s.jfk === 1 && RING[i][0] === 'kennedy' ? 'talk' : 'idle';
          E.update(dt, t);
          this.lit(E, 0.62 + 0.08 * Math.sin(t * 2.2 + i));
          E.lab.material.opacity = E.k * 0.9; E.lab.visible = E.k > 0.02;
        });
        this.laika.g.visible = this.ringE[0].k > 0.5;
        const RG = this.ringGlow.userData, n = this.ringE.length, span = (n - 1) * RING_STEP + 16;
        for (let j = 0; j < 160; j++) {
          const deg = RING_A0 - 8 + (j / 159) * span, aj = deg * D2R, E = this.ringE[Math.max(0, Math.min(n - 1, Math.round((deg - RING_A0) / RING_STEP)))];
          const v = E.k * (0.3 + 0.12 * Math.sin(t * 3 - j * 0.35));
          RG.pos.set([Math.sin(aj) * RING_R, 0.07, -Math.cos(aj) * RING_R], j * 3); RG.col.set([v * E.tint.r, v * E.tint.g, v * E.tint.b], j * 3); RG.size[j] = 0.42;
        }
        this.ringE.forEach((E, i) => { const p = E.P.g.position, v = E.k * 0.55; RG.pos.set([p.x, 0.1, p.z], (160 + i) * 3); RG.col.set([v * E.tint.r, v * E.tint.g, v * E.tint.b], (160 + i) * 3); RG.size[160 + i] = 2.2; });
        RG.commit();
        if (s.ring && !this.ringSound) { this.ringSound = true; if (G.audio.ctx) { awe(G, 16, 0.08, 98); shimmer(G, 4, 0.15); } }
        if (!s.ring) this.ringSound = false;
        // the ships: one after another up from the west along the great arc, each to its place, until they
        // stand in an arch across the northern sky in the order they flew
        this.shT = s.ships ? (this.shT || 0) + dt * F : 0;
        this.ships.forEach((S, i) => {
          const k = clamp01((this.shT - i * 2.6) / 9), on = !!s.ships && k > 0;
          S.g.visible = on; S.lab.visible = on; if (!on) { S.glow.material.opacity = 0; return; }
          shipAt(i, ease(k), S.g.position); shipAt(i, Math.min(1, ease(k) + 0.02), _t); S.g.lookAt(_t);
          if (S.tall) S.g.rotateX(Math.PI / 2);
          S.g.rotateY(t * 0.12 + i);
          const o = clamp01(k * 6); for (const m of S.mats) m.opacity = o;
          S.glow.position.copy(S.g.position); S.glow.material.opacity = 0.2 * o;
          S.lab.position.copy(S.g.position); S.lab.position.y -= i % 2 ? 6.4 : 4.4; S.lab.material.opacity = 0.9 * clamp01((k - 0.75) * 5);
        });
        // ERA 4, formed by stars gathering
        this.eK = s.era ? clamp01((this.eK || 0) + dt * F / 6) : 0;
        this.era.visible = this.eK > 0;
        if (this.era.visible) {
          const U = this.era.userData, r = rng(8);
          U.pts.forEach(([x, y], i) => { const k = ease(clamp01(this.eK * 1.6 - (i % 17) / 40)); const sx = (r() - 0.5) * 400, sy = 80 + r() * 200;
            U.pos.set([lerp(sx, x, k), lerp(sy, 345 + y, k), -300], i * 3); const tw = (0.7 + 0.3 * Math.sin(t * 3 + U.ph[i])) * k; U.col.set([tw, tw * 0.95, tw * 0.8], i * 3); U.size[i] = 5; });
          U.commit();
        }
      } });
  }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    Object.assign(s, { rove: 0, climb: 0, dock: 0, hatch: 0, shake: 0, gifts: 0, pass: 0, era: 0, shakeC: 0, dekeTalk: 0, staTalk: 0, leoTalk: 0, wvbTalk: 0, korolev: 0, ring: 0, ships: 0, moonUp: 0, jfk: 0, duo: 0 });
    this.rK = this.cK = this.dK = this.hK = this.pK = this.eK = this.cT = this.cPh = this.rch = this.shT = this.mK = this.rgK = 0;
    this.soyuzR.reset(); this.ibR.reset();
    this.wC.off(); this.cernan.ik = {}; this.cernan._cl = null; this.cernan.inner.rotation.x = 0;
    if (this.MG.prints && this.MG.prints.count > this.oldPrints) { this.MG.prints.clear(); }
    // 1. The last Moon landing
    await this.go(D, 'moon', yawTo(340), 0.1, { x: 6, z: 14 });
    s.guide = [7, 2.6, 11];
    s.rove = 1;
    await D.say('ch35_01');
    await D.until(() => this.rK >= 1, 8);
    s.climb = 1;
    await D.wait(fast ? 0.5 : 4);
    await D.say('ch35_02');
    await D.until(() => this.cPh === 2 && this.cT > 9.4, fast ? 2 : 14);
    await D.wait(fast ? 0.5 : 2);
    // 2. Two launches
    // 2a. Up the tower: Leonov and Kubasov climb aboard Soyuz 19
    this.T.use('soyuz19');
    await this.go(D, 'tower', yawTo(this.T.YAW), 0.8, this.T.YOU);
    s.guide = [3.4, DECK + 2.6, -1.4];
    const l3 = D.sayAsync('ch35_03');
    await this.T.play(D); await l3;
    await this.go(D, 'baikonur', yawTo(5), 0.8, { x: 0, z: 0 });
    s.guide = [-1.5, 2.6, -2];
    const l4 = D.sayAsync('ch35_04');
    await D.cue('lifts off'); await this.countdown(D, 3, { voice: 'ru' }); this.soyuzR.ignite(G, { listener: V(0, 1.6, 0), puffs: this.bkPuffs });
    await l4;
    await D.wait(fast ? 1 : 5);
    await this.go(D, 'kennedy', yawTo(355), 0.8, { x: 0, z: 0 });
    s.guide = [-1.5, 2.6, -2];
    const l5 = D.sayAsync('ch35_05');
    await D.cue('the very last Apollo'); await this.countdown(D, 3); this.ibR.ignite(G, { listener: V(0, 1.6, 0), puffs: this.kPuffs });
    await l5;
    await D.wait(fast ? 1 : 3);
    await this.go(D, 'cabin', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.3, 2.2, -1.0]; s.shakeC = 1; cabinRumble(G, 14, 0.25);
    await D.say('ch35_06');
    s.dekeTalk = 1; await D.say('ch35_07'); s.dekeTalk = 0; s.shakeC = 0.3;
    // 3. The docking (the music starts), the hatch, the handshake
    await this.go(D, 'dock', 0, 1.0, { x: 0, z: 0 });
    s.guide = [-2, 2.4, -10];
    s.dock = 1;
    await D.say('ch35_08');
    await D.until(() => this.dK >= 1, 10);
    clank(G, null, 0.3);
    await this.go(D, 'hatch', 0, 1.0, { x: 0, z: 0.55 });
    s.guide = [0.3, 2.1, -0.9];
    await D.wait(fast ? 0.3 : 1.5);
    hiss(G, null, 0.12, 1.5); s.hatch = 1;
    await D.until(() => this.hK >= 1, 6);
    // the handshake: held in the open hatch through all three lines
    s.shake = 1;
    await D.wait(fast ? 0.3 : 1.2);
    s.staTalk = 1; await D.say('ch35_09'); s.staTalk = 0;
    s.leoTalk = 1; await D.say('ch35_10'); s.leoTalk = 0;
    await D.say('ch35_11');
    s.shake = 0; s.gifts = 1;
    await D.say('ch35_12');
    await D.wait(fast ? 0.5 : 2);
    // 4. The garden
    await this.go(D, 'garden', 0, 1.2, { x: 0, z: 0 });
    s.guide = [0.9, 2.3, -1.6];
    await D.say('ch35_13');
    s.pass = 1;
    const l14 = D.sayAsync('ch35_14');
    this.guideTo(this.passStar.position.clone().setLength(16), 0, 1);
    await l14;
    // Leonov, from orbit, speaks to Korolev: and Korolev is there
    s.korolev = 1;
    await D.say('ch35_15');
    s.wvbTalk = 1; await D.say('ch35_16'); s.wvbTalk = 0;
    // the finale: the music (FINALE_CUE) starts with this line; the two chief designers turn to each other
    const t0 = G.t, hasCue = !!G.music?.files?.[FINALE_CUE.key], cueAt = (sec) => (fast || !hasCue ? Promise.resolve() : D.until(() => G.t - t0 >= sec, sec));
    s.duo = 1; s.ring = 1;
    const l17 = D.sayAsync('ch35_17');
    await D.cue('Their rockets'); s.ships = 1; s.duo = 2;
    await l17;
    s.moonUp = 1;
    await D.say('ch35_18');
    await D.say('ch35_19');
    // Kennedy's own voice, over everything at once
    s.jfk = 1; this.figure = this.playFigure();
    await D.say('ch35_20');
    s.jfk = 2;
    await cueAt(FINALE_CUE.swell);
    G.music?.swell?.(16);
    s.era = 1; this.guideTo(V(0, 16, -14), 0, 2);
    await cueAt(FINALE_CUE.chord);
    await D.wait(fast ? 1 : 8);
    await cueAt(FINALE_CUE.end);
  }
  // an echo here is the real person, softly lit from within in their own colours (not a flat ghost): the model's own
  // picture glows, warmed or cooled a little by the echo's tint
  lit(E, glow) {
    for (const m of E.mats) {
      m.opacity = Math.min(1, E.k * 1.05); if (!('emissiveIntensity' in m)) continue;
      if (m.map && m.emissiveMap !== m.map) { m.emissiveMap = m.map; m.emissive.copy(E.tint).lerp(_white, 0.55); m.needsUpdate = true; }
      m.emissiveIntensity = m.emissiveMap ? glow : 0.2;
    }
  }
  // a living constellation for the last moment: whichever of the great figures stands highest tonight
  playFigure() {
    const F = this.G.skyFigures; if (!F?.play) return null;
    try { const best = ['swan', 'hunter', 'lion', 'bear', 'scorpion', 'bull'].map((n) => [n, F.height?.(n) ?? -90]).sort((a, b) => b[1] - a[1])[0]; if (best && best[1] > 10) return F.play(best[0], { secs: 30 }); } catch (e) { /* no figure tonight */ }
    return null;
  }
}
