// Era 3, Apollo 11 part 6 (n 27): The moonwalk. 20-21 July 1969.
//
// 1. The hatch opens; Neil backs out feet first onto the porch and down to the top of the ladder, pulls the
//    ring, and the equipment tray drops with the TV camera on it.
// 2. A living room on Earth: a family watching the grey, ghostly picture of the ladder ("I'm at the
//    foot of the ladder..."). Then you ARE him, on the ladder: down the last rungs, "One small step...".
//    Walter Cronkite in his studio. Your feet on the Moon: his bootprint at your toes (ribs, shadows, a
//    ring around it), his trail of prints leading off, and the small blue Earth above
//    (the music starts here and plays to the end).
// 3. Buzz comes down the ladder in front of you while Neil photographs him. "Magnificent desolation."
//    He hops and lopes across the plain (Adults hop with him: hold the left stick back for a slow Moon jump).
// 4. The flag: both of them work the pole into the ground. The plaque, close enough to read. The phone
//    call: the Oval Office (ch27_15), then back to the two of them side by side by the flag (ch27_15b).
// 5. The experiments: the seismometer, the solar wind sheet, the laser mirror (Adults fire the
//    laser from Earth and count to two and a half). The little packet for the fallen, both sides.
// 6. Neil lopes alone to Little West crater, 60 m east: you watch him go, meet him at the rim of the bowl,
//    and see him photograph it with Eagle, the flag and Buzz small behind him. (Adults collect rocks with the scoop.)
// The ground is js/era3/moonsurf.js (prints, shadows of people and things); the walking is js/era3/moonwalkers.js.
import * as THREE from 'three';
import { outlook } from '../era3/outlook.js';
import { wallArt, hang, dressHome } from '../era3/dressing.js';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo, tvSet } from '../era3/base.js';
import { person, sit, wear } from '../era3/folk.js';
import { loadAll, copy } from '../era3/craft.js';
import { envMap, click, beep, clank } from '../era3/fx.js';
import { earthSpace, moonGround } from '../era3/worlds.js';
import { room, surfMat, desk, chair, sofa, armchair, rug, lampStand, curtains, picture, shelf } from '../era3/sets.js';
import { holdProp, walkToward } from '../people.js';
import { glowSprite, skyLevel } from '../wow/fx.js';
import { canvasTex, damp, lerp } from '../util.js';
import { rng } from '../shapes.js';
import { moonDust, moonWalker } from '../era3/moonwalkers.js';
import { spaceSun } from '../era3/worlds.js';

const M = await loadAll(['craft/lm_ascent', 'craft/lm_descent', 'craft/flag_1969', 'craft/laser_reflector', 'craft/seismometer', 'props/helmet_apollo', 'props/hasselblad']);
const MW = await loadAll(['craft/plss', 'craft/tv_camera', 'craft/swc', 'craft/moon_packet', 'craft/moon_scoop', 'craft/moon_tongs', 'craft/rock_box', 'craft/lm_plaque', 'craft/lm_hatch', 'craft/mesa']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _t = new THREE.Vector3(), _r = new THREE.Vector3();
const LM_DECK = 2.62, LM_Y = 0.02;          // the descent stage's top deck; its footpads stand on the dust (the engine bell's lip is down in it)
// the site (Eagle at the middle, its ladder and hatch facing +z, i.e. south; the Sun low in the east: shadows run west, -x)
const PAD = V(0, LM_Y + 0.2, 4.3);            // the top of the footpad under the ladder
const ladAt = (f) => V(0, LM_Y + 2.47 - 1.88 * f, 2.23 + 2.15 * f);       // down the ladder: 0 its top .. 1 its foot (tools/blender/lm.py)
const rung = (i) => ladAt((i + 0.5) / 9.3);                                  // nine rungs; the last is 0.55 m above the pad
// a side rail at height y (side -1 / +1): the ladder's own rail, or the porch's handrail above it
const railAt = (y, side) => (y <= LM_Y + 2.47 ? V(side * 0.38, y, 2.25 + (LM_Y + 2.47 - y) / 1.88 * 2.15) : V(side * 0.5, Math.min(y, LM_Y + 3.2), 2.15 + (Math.min(y, LM_Y + 3.2) - LM_Y - 2.57) / 0.65 * 0.8));
const HERO = V(-0.55, 0, 6.0);                 // the bootprint you are shown
const FLAG = V(-5.0, 0, 8.2), TVCAM = V(-9.5, 0, 13.5), SEIS = V(5.5, 0, 12.5), LRRR = V(3.0, 0, 13.4), SWC = V(-1.2, 0, 13.4), PACKET = V(1.2, 0, 7.4);
const LITTLE_WEST = V(60, 0, -4), LW_R = 15, RIM = V(60 - 15.6, 0, -2.5);   // Little West crater: 30 m across, 4 m deep; where Neil stops on its rim
const SUN = V(1, 0.24, 0.18).normalize();     // from the east, 13 degrees up
const EARTH_DIR = V(-0.41, 0.57, -0.71).normalize();   // above Eagle, as you face it from the south

// HOOKS FOR REAL MISSION AUDIO (the lead wires these: each id is tried as a clip in sounds/narration/ and skipped
// when there is no such clip, see hook() below):
//   a11_eva_porch     "Okay, Houston, I'm on the porch."                    (as Neil comes out, during ch27_01)
//   a11_eva_tv        "We're getting a picture on the TV."  (Houston)       (when the tray drops and the camera sees the ladder)
//   a11_eva_buzz_down Buzz backing out: "...making sure not to lock it on my way out."   (before ch27_07)
//   a11_eva_flag      the flag going in                                      (during ch27_12)
//   a11_eva_crater    Neil at Little West (no voice was recorded there: his camera's shutter is all there is)

// the plaque's words (the plate itself is models/era3/craft/lm_plaque.glb)
function plaqueTex() {
  return canvasTex(1024, 683, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d9dbdc'); g.addColorStop(0.5, '#eceeee'); g.addColorStop(1, '#cfd1d2'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2a2a2c'; c.fillStyle = '#1c1c1e';
    for (const x of [0.3, 0.7]) { c.lineWidth = 3; c.beginPath(); c.arc(w * x, h * 0.25, h * 0.17, 0, 7); c.stroke(); c.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(w * x, h * 0.25, h * 0.17 * i / 4, h * 0.17, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(w * x, h * 0.25, h * 0.17, h * 0.17 * i / 4, 0, 0, 7); c.stroke(); } }
    c.textAlign = 'center'; c.font = `bold ${h * 0.062 | 0}px Georgia, serif`;
    c.fillText('HERE MEN FROM THE PLANET EARTH', w / 2, h * 0.535); c.fillText('FIRST SET FOOT UPON THE MOON', w / 2, h * 0.615);
    c.font = `bold ${h * 0.05 | 0}px Georgia, serif`; c.fillText('JULY 1969, A. D.', w / 2, h * 0.69);
    c.font = `bold ${h * 0.062 | 0}px Georgia, serif`; c.fillText('WE CAME IN PEACE FOR ALL MANKIND', w / 2, h * 0.775);
    c.font = `italic ${h * 0.034 | 0}px Georgia, serif`; ['Neil A. Armstrong', 'Michael Collins', 'Edwin E. Aldrin, Jr.'].forEach((n, i) => c.fillText(n, w * (0.2 + i * 0.3), h * 0.855));
    c.fillText('Richard Nixon', w / 2, h * 0.935); c.font = `${h * 0.022 | 0}px Georgia, serif`; [0, 1, 2].forEach((i) => c.fillText('ASTRONAUT', w * (0.2 + i * 0.3), h * 0.885)); c.fillText('PRESIDENT, UNITED STATES OF AMERICA', w / 2, h * 0.966);
  });
}
// the TV picture from the Moon: grey, ghostly, upside-down-ish (the first seconds were), noisy
function drawGhost(c, w, h, t, k) {
  c.fillStyle = '#3a3a3a'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#9a9a9a'; c.fillRect(0, h * 0.72, w, h);                               // the bright ground
  c.fillStyle = '#d8d8d8'; c.fillRect(w * 0.3, 0, w * 0.05, h * 0.75);                  // the leg
  c.strokeStyle = '#b8b8b8'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(w * 0.4, h * (0.08 + i * 0.12)); c.lineTo(w * 0.52, h * (0.08 + i * 0.12)); c.stroke(); }   // the ladder rungs
  c.beginPath(); c.moveTo(w * 0.4, 0); c.lineTo(w * 0.4, h * 0.72); c.moveTo(w * 0.52, 0); c.lineTo(w * 0.52, h * 0.72); c.stroke();
  // the white figure coming down: k 0 (top) .. 1 (on the ground)
  const y = lerp(h * 0.08, h * 0.42, k); c.fillStyle = 'rgba(245,245,245,0.92)';
  c.beginPath(); c.ellipse(w * 0.47, y, w * 0.07, h * 0.08, 0, 0, 7); c.fill(); c.fillRect(w * 0.41, y + h * 0.05, w * 0.12, h * 0.2); c.fillRect(w * 0.42, y + h * 0.24, w * 0.04, h * 0.1); c.fillRect(w * 0.48, y + h * 0.24, w * 0.04, h * 0.1);
  // snow and rolling bars
  const r = Math.random; for (let i = 0; i < 500; i++) { const v = r() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},0.25)`; c.fillRect(r() * w, r() * h, 2, 1); }
  const bar = (t * 40) % (h + 40) - 20; c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, bar, w, 18);
}

export default class A11Moonwalk extends Chapter3 {
  constructor(G) {
    super(G, 27);
    this.start = { pos: V(1.7, 0, 7.4), yaw: yawTo(346) };
    Object.assign(this.s, { hatch: 0, cam: 0, down: 0, step: 0, buzz: 0, hop: 0, flag: 0, exp: 0, laser: 0, packet: 0, jog: 0, scoop: 0 });
    this.buildSite(); this.buildHome(); this.buildStudio(); this.buildOval();
    Object.assign(G.narration.radio, { ch27_03: 'tv', ch27_04: 'tv', ch27_07: 'nasa', ch27_08: 'nasa', ch27_09: 'nasa', ch27_13: 'nasa', ch27_15: 'tv' });
  }

  // ---------- Tranquility Base ----------
  buildSite() {
    const g = new THREE.Group();
    // boulders thrown out of Little West: on its floor, its walls and round its rim
    const lwB = []; { const r = rng(5);
      for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = LW_R * (0.1 + r() * 0.78); lwB.push([LITTLE_WEST.x + Math.cos(a) * d, LITTLE_WEST.z + Math.sin(a) * d, 0.4 + r() * r() * 1.3]); }
      for (let i = 0; i < 7; i++) { const a = 0.6 + r() * 5.0, d = LW_R * (1.12 + r() * 0.6); lwB.push([LITTLE_WEST.x + Math.cos(a) * d, LITTLE_WEST.z + Math.sin(a) * d, 0.3 + r() * 0.6]); } }
    const MG = this.MG = moonGround({ size: 700, seed: 19, sun: SUN,
      craters: [[LITTLE_WEST.x, LITTLE_WEST.z, LW_R, 4.0], [-28, 30, 6, 1.2], [22, 40, 4, 0.8], [-40, -25, 9, 1.8], [-17, 3, 3.2, 0.7], [13.5, 20, 2.4, 0.55], [25, -10, 3.5, 0.8], [-9, 17, 1.8, 0.4]],
      flatten: [[0, 0, 6.5]], rocks: 1100,
      clear: [[0, 8, 16, 0.14], [22, 2, 26, 0.3], [RIM.x, RIM.z, 9, 0.14]],
      boulders: [[-12, 18, 0.9], [14, -9, 0.7], [30, 25, 1.1], [-9.5, 3.2, 0.5], [9.5, 16.5, 0.42], [-7, 13.5, 0.3], ...lwB],
      near: [18, 4], nearSize: 136, nearRes: 1536,
      detail: [[0, 8, 19, 0.2], [LITTLE_WEST.x - 4, LITTLE_WEST.z, 27, 0.45]],
      fine: 190, fineClear: [[0, 2, 7.5, 0], [0, 8, 10, 0.85], [RIM.x, RIM.z, 3, 0], [47.6, -1.5, 2, 0], [40.4, 6.5, 2, 0]] });
    g.add(MG.group);
    const H = this.H = MG.height, HM = this.HM = MG.meshHeight || MG.height;
    // Eagle
    const env = envMap('moon');
    const lm = this.lm = new THREE.Group(); lm.add(copy(M.lm_descent, env, 1.0)); const as = copy(M.lm_ascent, env, 1.0); as.position.y = LM_DECK; lm.add(as);
    lm.position.set(0, H(0, 0) + LM_Y, 0); g.add(lm);
    const Y0 = this.Y0 = H(0, 0);
    // the forward hatch standing open, the equipment tray that drops when the ring is pulled (the TV camera rides on it), the plaque
    this.hatch = copy(MW.lm_hatch, env, 0.6); this.hatch.position.set(0, Y0 + LM_Y + LM_DECK + 1.25, 1.43); this.hatch.visible = false; g.add(this.hatch);
    this.mesa = copy(MW.mesa, env, 1.0); this.mesa.position.set(-1.05, Y0 + LM_Y + 1.3, 2.24); this.mesa.rotation.set(-1.62, 0, 0); g.add(this.mesa);
    { const pl = this.plaque = new THREE.Group(); pl.add(copy(MW.lm_plaque, env, 1.0));
      const words = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.20), new THREE.MeshStandardMaterial({ map: plaqueTex(), roughness: 0.5, metalness: 0.25 })); words.material.map.anisotropy = 8; words.position.z = 0.0045; pl.add(words);
      const at = ladAt(0.72); pl.position.set(0, Y0 + at.y + 0.075, at.z + 0.065); pl.rotation.set(-0.853, 0, 0); g.add(pl); }
    // the TV camera on its tripod, where Neil carried it for the wide view of the whole site
    this.tvCam = copy(MW.tv_camera, env, 1.0); this.tvCam.position.set(TVCAM.x, HM(TVCAM.x, TVCAM.z), TVCAM.z); this.tvCam.rotation.set(0, Math.atan2(FLAG.x + 2 - TVCAM.x, FLAG.z - 1 - TVCAM.z), 0); this.tvCam.visible = false; g.add(this.tvCam);
    // Neil and Buzz in their suits, helmets and backpacks; Neil with the camera on his chest
    this.neil = person(g, 'armstrong', V(0, Y0 + 3.5, 0.9), Math.PI); this.buzz = person(g, 'aldrin', V(0, Y0 + 3.5, 0.9), Math.PI);
    for (const P of [this.neil, this.buzz]) { wear(P, copy(M.helmet_apollo, env, 1.2), { lift: -0.05, size: 1 }); const pk = copy(MW.plss, env, 0.5); pk.position.set(0, 1.2, -0.115); P.inner.add(pk); }
    { const cam = copy(M.hasselblad, env, 1.0); cam.position.set(0, 1.1, 0.2); this.neil.inner.add(cam); }
    this.buzz.g.visible = false; this.neil.g.visible = false;
    this.people.push(this.neil, this.buzz);
    // how they move: planted boots, slow arcs, prints and kicked dust (js/era3/moonwalkers.js)
    this.dust = moonDust(); g.add(this.dust.mesh);
    this.wN = moonWalker(this.neil, { height: HM, prints: MG.prints, dust: this.dust }); this.wB = moonWalker(this.buzz, { height: HM, prints: MG.prints, dust: this.dust });
    // the one bootprint you are shown (real depth), and a soft ring that draws your eye to it
    this.hero = MG.heroPrint ? MG.heroPrint(HERO.x, HERO.z, -Math.PI / 2 - 0.3, true) : new THREE.Group(); this.hero.visible = false;
    this.printGlow = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.3, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    this.printGlow.position.set(HERO.x, HM(HERO.x, HERO.z) + 0.035, HERO.z); this.printGlow.renderOrder = 5; g.add(this.printGlow);
    // the flag (hidden until planted), the seismometer, the laser mirror, the solar wind sheet, the packet
    this.flag = copy(M.flag_1969, env, 1.0); this.flag.position.copy(FLAG).setY(HM(FLAG.x, FLAG.z)); this.flag.rotation.set(0, 1.1, 0); this.flag.visible = false; g.add(this.flag);
    this.seis = copy(M.seismometer, env, 1.0); this.seis.position.copy(SEIS).setY(HM(SEIS.x, SEIS.z)); this.seis.rotation.set(0, 0.3, 0); this.seis.visible = false; g.add(this.seis);
    this.lrrr = copy(M.laser_reflector, env, 1.0); this.lrrr.position.copy(LRRR).setY(HM(LRRR.x, LRRR.z)); this.lrrr.rotation.set(0, -0.2, 0); this.lrrr.visible = false; g.add(this.lrrr);
    this.swc = copy(MW.swc, env, 1.0); this.swc.position.copy(SWC).setY(HM(SWC.x, SWC.z)); this.swc.rotation.set(0, Math.PI / 2, 0); this.swc.visible = false; g.add(this.swc);   // (its foil faces the Sun)
    this.packet = copy(MW.moon_packet, env, 1.5); this.packet.position.copy(PACKET).setY(HM(PACKET.x, PACKET.z)); this.packet.rotation.set(0, 2.4, 0); this.packet.visible = false; g.add(this.packet);
    // the laser from Earth: a thin green beam, and the pulse's dot travelling up and back
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x40ff60, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    g.add(this.beam); this.pulse = glowSprite(0x60ff80, 1.2, 0); g.add(this.pulse);
    this.lrrrIt = this.touchable('laser', this.lrrr, { hint: 'Point at the mirror and pull the trigger to fire the laser from Earth', deskHint: 'Click the laser mirror on the ground', r: 0.5, grab: false });
    this.hopIt = this.touchable('hop', () => this.buzz.g.getWorldPosition(new THREE.Vector3()).add(V(0, 1.2, 0)), { hint: 'Pull your left stick back and hold it, for a slow Moon jump', deskHint: 'Click Buzz to hop with him', r: 0.6, grab: false });
    // the scoop, the tongs and the rock box, on the rim of Little West (Adults pick the scoop up)
    const SC = V(46.6, 0, -0.3);
    this.scoop = copy(MW.moon_scoop, env, 1.0); this.scoop.position.set(SC.x, HM(SC.x, SC.z) + 0.42, SC.z); this.scoop.rotation.set(1.25, 0.6, 0); g.add(this.scoop);
    { const tg = copy(MW.moon_tongs, env, 1.0); tg.position.set(SC.x + 0.45, HM(SC.x + 0.45, SC.z + 0.3) + 0.03, SC.z + 0.3); tg.rotation.set(0, 1.1, 0); g.add(tg);
      const bx = copy(MW.rock_box, env, 1.0); bx.position.set(SC.x + 0.2, HM(SC.x + 0.2, SC.z - 0.7), SC.z - 0.7); bx.rotation.set(0, -0.5, 0); g.add(bx); this.rockBox = bx; this.tongs = tg; MG.shade?.add(tg, bx); }
    this.scoopIt = this.touchable('scoop', this.scoop, { hint: 'Grab the scoop by your feet and pick up a Moon rock', deskHint: 'Click the scoop on the ground', r: 0.35 });
    this.scoopGlow = glowSprite(0xffe0a0, 0.5, 0); this.scoopGlow.position.copy(this.scoop.position).add(V(0, 0.1, 0)); g.add(this.scoopGlow);
    // the Sun, low in the east, and the Earth, small and blue, high in the black sky
    { const sn = spaceSun(230); sn.position.copy(SUN).multiplyScalar(2000); g.add(sn); }
    const SP = this.SP = earthSpace(this.G, { earthR: 36, cities: false }); SP.earth.position.copy(EARTH_DIR).multiplyScalar(1300); SP.sunDir.copy(SUN);
    this.earthGlow = glowSprite(0x9ac8ff, 120, 0.0); this.earthGlow.position.copy(SP.earth.position); g.add(this.earthGlow);
    // shadows: Eagle's long one, the flag's, everybody's, and your own (a shape only the Sun sees, standing where you stand)
    // (a suited figure in round shapes: helmet, shoulders, backpack, arms a little out from the sides, legs, boots)
    { const me = this.me = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x000000 });
      const part = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); m.layers.set(5); me.add(m); };
      const ball = new THREE.SphereGeometry(1, 20, 14), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
      part(ball, 0, 1.6, 0, 0.175, 0.185, 0.185);                                                    // helmet
      part(cap(0.2, 0.34), 0, 1.17, 0, 1.2, 1, 0.9); part(ball, 0, 1.38, 0, 0.3, 0.12, 0.19);        // body, shoulders
      part(cap(0.15, 0.36), 0, 1.24, -0.25, 1.35, 1, 0.75);                                          // backpack
      for (const sd of [-1, 1]) {
        part(cap(0.068, 0.26), sd * 0.335, 1.2, 0.02, 1, 1, 1, sd * 0.2); part(cap(0.062, 0.24), sd * 0.4, 0.9, 0.08, 1, 1, 1, sd * 0.1, -0.3); part(ball, sd * 0.42, 0.73, 0.14, 0.065, 0.085, 0.075);   // arm, forearm, glove
        part(cap(0.095, 0.3), sd * 0.115, 0.7, 0, 1, 1, 1, sd * 0.04); part(cap(0.082, 0.3), sd * 0.13, 0.3, 0, 1, 1, 1); part(ball, sd * 0.135, 0.07, 0.05, 0.085, 0.07, 0.15);                          // thigh, shin, boot
      }
      me.name = 'own_shadow'; g.add(me); }
    MG.shade?.add(lm, this.neil.g, this.buzz.g, this.flag, this.seis, this.lrrr, this.swc, this.tvCam, this.mesa, this.plaque, this.me);
    MG.shade?.focus(0, 7, { half: 14, behind: 34, ahead: 12, tall: 8 });
    this.addScene('site', { group: g, bounds: 14, suit: 0xeeeeea, suitRing: 0x3a5aa0, height: (x, z) => H(x, z) + (this.jumpY || 0), space: SP, amb: 0, fogFar: 9000,
      place: { lat: 0.7, year: 1969, sunLon: 118 },
      exit: () => { skyLevel(this.G, 1, 1); },
      update: (dt, t) => this.updateSite(dt, t) });
  }
  // a clip of the real radio traffic, if the lead has wired one in under this id (see the list at the top)
  hook(id) { try { return !!this.G.narration.blip?.(id, 'nasa'); } catch (e) { return false; } }
  // Someone on the porch and the ladder (facing Eagle, coming out feet first). c: 0 lying in the hatch .. 1 legs out over the
  // porch .. 2 standing on the top rung, hands on the rails .. 3 on the bottom rung .. 3.5 down on the footpad .. 4 stepped
  // back onto the Moon. Boots on the rungs and gloves on the rails by IK.
  climb(P, c, dt) {
    const Y0 = this.Y0, g = P.g, C = (P._cl ||= { L: V(0, 0, 0), R: V(0, 0, 0), hl: V(0, 0, 0), hr: V(0, 0, 0), on: 0 });
    let lean, feet = 0, hands = 0, hy = 1.0;
    if (c < 1) { g.position.set(0, Y0 + LM_Y + 3.5, lerp(0.9, 2.45, ease(c))); lean = 1.4; }
    else if (c < 2) { const k = ease(c - 1), r0 = rung(0); g.position.set(0, lerp(Y0 + LM_Y + 3.5, Y0 + r0.y, k), lerp(2.45, r0.z + 0.05, k)); lean = lerp(1.4, 0.45, k); hands = clamp01((c - 1.5) * 2); feet = clamp01((c - 1.6) * 2.5); hy = 0.62; }
    else if (c < 3) { const r = (c - 2) * 8, at = ladAt((r + 0.5) / 9.3), k = ease(r / 2.5); g.position.set(0, Y0 + at.y, at.z + 0.05); lean = lerp(0.45, 0.72, k); hy = lerp(0.62, 0.98, k); feet = hands = 1; }
    else if (c < 3.5) { const k = ease((c - 3) * 2), r8 = rung(8); g.position.set(0, lerp(Y0 + r8.y, Y0 + PAD.y, k), lerp(r8.z + 0.05, PAD.z + 0.12, k)); lean = lerp(0.72, 0.3, k); hands = 1; hy = lerp(0.98, 1.25, k); }
    else { const k = ease((c - 3.5) * 2), gy = this.HM(0, 5.3); g.position.set(0, lerp(Y0 + PAD.y, gy, k) + Math.sin(k * Math.PI) * 0.1, lerp(PAD.z + 0.12, 5.3, k)); lean = lerp(0.3, 0, k); hands = 1 - k; hy = 1.25; }
    g.rotation.set(0, Math.PI, 0); P.inner.rotation.x = lean; P.pose = c < 1.5 ? 'hold' : 'idle';
    // which rung each boot is on: they take turns (facing Eagle, his left is -x)
    const r = clamp01((c - 2)) * 8, li = Math.min(8, 2 * Math.round(r / 2)), ri = Math.min(7, Math.max(1, 2 * Math.round((r - 1) / 2) + 1));
    const fl = rung(li), fr = rung(ri), kk = Math.min(1, dt * 7), first = !C.on; C.on = 1;
    _t.set(-0.13, Y0 + fl.y + 0.1, fl.z + 0.05); first ? C.L.copy(_t) : C.L.lerp(_t, kk);
    _t.set(0.13, Y0 + fr.y + 0.1, fr.z + 0.05); first ? C.R.copy(_t) : C.R.lerp(_t, kk);
    const yh = g.position.y - Y0 + hy;
    _t.copy(railAt(yh + 0.07, -1)); _t.y += Y0; first ? C.hl.copy(_t) : C.hl.lerp(_t, kk);
    _t.copy(railAt(yh - 0.07, 1)); _t.y += Y0; first ? C.hr.copy(_t) : C.hr.lerp(_t, kk);
    P.ik ||= {};
    P.ik.LeftFoot = { ...(P.ik.LeftFoot || {}), to: C.L, k: feet, walker: false }; P.ik.RightFoot = { ...(P.ik.RightFoot || {}), to: C.R, k: feet, walker: false };
    if (!P._ring) P.ik.LeftHand = { ...(P.ik.LeftHand || {}), to: C.hl, k: hands, walker: false };
    P.ik.RightHand = { ...(P.ik.RightHand || {}), to: C.hr, k: hands, walker: false };
  }
  // hand someone over from the ladder to their own feet on the ground
  offLadder(P, W) { delete P.ik.LeftFoot; delete P.ik.RightFoot; delete P.ik.LeftHand; delete P.ik.RightHand; P._cl = null; P.inner.rotation.x = 0; W.place(P.g.position.x, P.g.position.z, Math.PI); }
  // how fast each part of the way down goes (seconds for one unit of c)
  climbRate(c) { return c < 1 ? 1 / 4.2 : c < 2 ? 1 / 2.6 : c < 3 ? 1 / 8.5 : 1 / 2.4; }
  // both gloves up to the camera on his chest
  aimCamera(P, on) {
    if (!on) { if (P.ik?.LeftHand?.cam) delete P.ik.LeftHand; if (P.ik?.RightHand?.cam) delete P.ik.RightHand; return; }
    P.ik ||= {}; const mk = (sx) => ({ to: () => P.inner.localToWorld(_t.set(sx * 0.12, 1.1, 0.3)), k: 1, cam: true });
    P.ik.LeftHand = mk(1); P.ik.RightHand = mk(-1);
  }
  updateSite(dt, t) {
    const s = this.s, H = this.H, HM = this.HM, G = this.G, SP = this.SP, Y0 = this.Y0, F = this.F, MG = this.MG;
    this.G.sky.set(90, -60); skyLevel(this.G, 0.18, 0.05);
    SP.sunDir.copy(SUN); SP.atmoU.sun.value.copy(SUN); SP.earth.rotation.y += dt * 0.01; SP.earth.position.copy(EARTH_DIR).multiplyScalar(1300);
    this.key.position.copy(SUN).multiplyScalar(80); this.key.target.position.set(0, 0, 6); this.key.intensity = 3.0;
    this.bounce.position.set(-60, -45, -10); this.bounce.target.position.set(0, 0, 6); this.bounce.intensity = 0.9;   // the bright ground lights the shadow side: nobody is a black cut-out
    // your own shadow stands where you stand
    { G.camera.getWorldPosition(_t); this.me.position.set(_t.x, _t.y - 1.62, _t.z); this.me.rotation.set(0, Math.atan2(-(G.camera.matrixWorld.elements[8]), -(G.camera.matrixWorld.elements[10])), 0); }
    this.hatch.visible = s.hatch > 0;
    // the tray drops when the ring is pulled; later the camera is out on its tripod
    this.mesa.rotation.x = damp(this.mesa.rotation.x, s.cam ? 0.1 : -1.62, 1.6, dt * F);
    this.tvCam.visible = s.flag > 0;
    // Neil: out of the hatch feet first, down onto the top rung, a hand out for the ring
    const N = this.neil, B = this.buzz;
    if (!s.step) {
      const to = s.down ? 3.5 : s.hatch ? 2 : 0;
      if ((this.nC || 0) < to) this.nC = Math.min(to, (this.nC || 0) + dt * F * this.climbRate(this.nC || 0));
      N.g.visible = s.hatch > 0 && !s.fpv;
      if (N.g.visible) {
        // reaching to his left for the ring, and the pull
        N._ring = this.nC >= 1.95 && !s.down;
        this.climb(N, this.nC || 0, dt * F);
        if (N._ring) { this.ringK = damp(this.ringK || 0, s.cam ? 0.25 : 1, 3, dt * F); const rk = this.ringK; N.ik.LeftHand = { ...(N.ik.LeftHand || {}), to: _r.set(-0.5 - 0.22 * rk, Y0 + LM_Y + 3.05 + (s.cam ? 0.2 : 0), 2.25), k: 1 }; }
      }
    }
    // first person: you are Neil on the last rungs. Down to the footpad, then the step back onto the Moon
    if (s.fpv) {
      this.fpvT = (this.fpvT || 0) + dt * F;
      let fy = lerp(rung(4).y, rung(8).y, ease(this.fpvT / 6)), fz = 2.25 + (LM_Y + 2.47 - fy) / 1.88 * 2.15 + 0.28;
      if (s.fpv === 2) {
        const off = clamp01(((this.stepT = (this.stepT || 0) + dt * F)) / 2.4), a = ease(clamp01(off / 0.4)), b = ease(clamp01((off - 0.45) / 0.55));
        fy = lerp(rung(8).y, PAD.y, a); fz = lerp(fz, PAD.z + 0.2, a);                                        // the last drop, onto the footpad
        fy = lerp(fy, H(0, 5.35) - Y0, b) + Math.sin(b * Math.PI) * 0.1; fz = lerp(fz, 5.35, b);                // and the step back, off the pad
        if (off >= 0.86 && !this.stepped) { this.stepped = true; MG.prints?.add(-0.12, 5.32, Math.PI, true); MG.prints?.add(0.13, 5.5, Math.PI + 0.1, false); this.dust.kick(-0.12, HM(-0.12, 5.32), 5.32, 0, 1, 30, 0.7); }
      }
      this.jumpY = Y0 + fy - H(0, fz);
      if (Math.abs(fz - (this.fpvZ || 0)) > 0.004) { this.fpvZ = fz; G.events.emit('placePlayers', { x: 0, z: fz, yaw: 0 }); }
      N.g.visible = false;
    }
    // Buzz: out and down the ladder, then onto his own feet
    if (s.buzz === 1) {
      B.g.visible = true; this.bC = Math.min(4, (this.bC || 0.7) + dt * F * this.climbRate(this.bC || 0.7));
      this.climb(B, this.bC, dt * F);
      if (this.bC >= 4) { s.buzz = 2; this.offLadder(B, this.wB); MG.prints?.add(-0.12, 5.3, Math.PI, true); MG.prints?.add(0.12, 5.34, Math.PI, false); }
    }
    this.wN.update(dt * F); this.wB.update(dt * F); this.dust.update(dt * F);
    // Buzz trying out ways to move: the two-footed kangaroo hop out across the plain, the long loping run back
    if (s.hop) { this.lkB ||= V(0, 0, 0); this.lkB.copy(B.g.position); this.lkB.y += 1.6; N.look = this.lkB; }
    if (s.hop && !this.wB.busy) { this.hopN = (this.hopN || 0) + 1; if (this.hopN % 2) this.wB.goTo(-9.0, 9.6, { gait: 'hop' }); else this.wB.goTo(-1.8, 8.4, { gait: 'lope' }); }
    // your own Moon jump (Adults: left stick held back)
    if (s.want === 'hop') {
      let back = false; for (const h of G.player.hands || []) { const ax = h.gp?.axes || []; const sy = ax.length >= 4 ? ax[3] : ax[1] || 0; if (h.side === 'left' && sy > 0.6) back = true; }
      this.holdBack = back ? (this.holdBack || 0) + dt : 0; if (this.holdBack > 0.35) G.act({ type: 'touch', key: 'hop' });
    }
    if (this.jumpT != null) { this.jumpT += dt; const k = this.jumpT / 2.4; this.jumpY = k < 1 ? Math.sin(k * Math.PI) * 1.1 : 0; if (k >= 1) this.jumpT = null; }
    // the print you are shown: a ring of light round it for a few seconds
    this.printGlow.material.opacity = s.showPrint ? 0.5 + 0.3 * Math.sin(t * 4) : 0; this.printGlow.scale.setScalar(1 + 0.08 * Math.sin(t * 4));
    // the flag: held up, then worked into the ground with twists and shoves; it only goes in a hand's breadth
    this.flag.visible = s.flag > 0;
    if (s.flag === 1) { this.fK = clamp01((this.fK || 0) + dt * F / 6.5); const k = this.fK, shove = Math.floor(k * 5) / 5 + ease(clamp01((k * 5 % 1) * 2.5)) / 5;
      this.flag.position.y = HM(FLAG.x, FLAG.z) + lerp(0.36, 0.15, Math.min(1, shove)); this.flag.rotation.set(Math.sin(k * 31) * 0.035 * (1 - k), 1.1 + Math.sin(k * 26) * 0.12 * (1 - k), Math.sin(k * 23) * 0.03 * (1 - k)); }
    this.seis.visible = this.lrrr.visible = s.exp > 0; this.swc.visible = s.flag > 0 || s.exp > 0;
    // the packet: let go from Buzz's glove, it falls as slowly as everything does here
    this.packet.visible = s.packet > 0;
    if (s.packet === 1) { this.pkT = (this.pkT || 0) + dt * F; const gy = HM(PACKET.x, PACKET.z), y = 0.95 - 0.81 * this.pkT * this.pkT; this.packet.position.y = gy + Math.max(0, y); if (y <= 0) { s.packet = 2; this.dust.kick(PACKET.x, gy, PACKET.z, 1, 0.3, 14, 0.35); this.dust.kick(PACKET.x, gy, PACKET.z, -1, -0.3, 14, 0.35); } }
    // the laser: up to Earth and back, 2.5 seconds
    if (this.lzT != null) {
      this.lzT += dt; const up = this.lrrr.position.clone().add(V(0, 0.3, 0)), far = up.clone().addScaledVector(EARTH_DIR, 400);
      this.beam.position.copy(up).lerp(far, 0.5); this.beam.scale.set(1, 400, 1); this.beam.quaternion.setFromUnitVectors(V(0, 1, 0), EARTH_DIR); this.beam.material.opacity = Math.max(0, 0.5 - this.lzT * 0.12);
      const k = this.lzT / 2.5; this.pulse.material.opacity = k < 1 ? 0.9 : 0; this.pulse.position.copy(up).addScaledVector(EARTH_DIR, (k < 0.5 ? k * 2 : 2 - k * 2) * 400);
      if (this.lzT > 2.5 && !this.lzBack) { this.lzBack = true; beep(G, null, 0.12, 1400, 0.25); G.ui.showHint('Back in 2.5 seconds: the light went to the Moon and home again', 5); }
      if (this.lzT > 5) { this.lzT = null; this.beam.material.opacity = 0; }
    }
    this.scoopGlow.material.opacity = s.want === 'scoop' ? 0.5 + 0.3 * Math.sin(t * 5) : 0;
  }

  // ---------- A living room on Earth ----------
  buildHome() {
    const R = room(5.5, 4.6, 2.6, { floor: surfMat('carpet', '#6a5a48'), wall: surfMat('wallpaper', '#9aa88a'), ceil: surfMat('plaster', '#ece4d4'), windows: [{ side: 'e', at: 0.6, y: 0.9, w: 1.3, h: 1.2 }], doors: [{ side: 'w', at: 1.2, w: 0.9, h: 2.1 }], skirt: 0x3a2a1e, outside: surfMat('brick'), thick: 0.2 });
    const g = R.group, k = new Kit();
    dressHome(g, { w: 5.5, d: 4.6 }, { seed: 3, skip: ['w'] });
    outlook(g, { w: 5.5, d: 4.6 }, 'e', 'suburb', { night: true, seed: 12 });
    rug(k, 0, 0.4, 0, { w: 2.6, d: 1.8, col: 0x5a3a28 });
    sofa(k, 0, 1.5, Math.PI, { col: 0x8a6a3a, w: 2.0 }); armchair(k, 1.9, 0.6, Math.PI + 0.7, { col: 0x5a6a7a });
    lampStand(k, -1.6, 1.8, { h: 1.5 }); curtains(k, R.windows[0], { col: 0xc8a060 });
    k.box(0.5, 0.45, 0.5, 0x6a4a2a, [-1.4, 0.22, 1.5]); k.box(0.24, 0.02, 0.18, 0xe8e4d8, [-1.4, 0.46, 1.5]);   // a side table and a newspaper
    g.add(k.mesh(FLAT));
    const tv = this.homeTV = tvSet((c, w, h, t) => drawGhost(c, w, h, t, this.ghostK || 0), { w: 0.66, legs: true }); tv.g.position.set(0, 0, -1.9); g.add(tv.g);
    // the family: on the sofa, Grandma in the armchair, the kids on the rug as close as they can get
    this.fam = [];
    for (const [who, x, z, yaw, seat] of [['man_casual', -0.55, 1.5, Math.PI, 1], ['woman_summer', 0.25, 1.5, Math.PI, 1], ['woman_older', 1.9, 0.6, Math.PI + 0.7, 1], ['boy', -1.0, -0.7, Math.PI - 0.5, 0], ['girl', -0.5, -1.0, Math.PI - 0.3, 0]]) {
      const P = person(g, who, V(x, 0, z), yaw); if (seat) sit(P); P.look = V(0, 0.8, -1.9); this.fam.push(P);
    }
    this.people.push(...this.fam);
    this.addScene('home', { group: g, bounds: 0.8, indoors: true, place: { lat: 41.5, year: 1969, sunLon: 118 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(290, -25); this.lamp.position.set(-1.6, 1.6, 1.8); this.lamp.intensity = 0.8; this.lamp.distance = 6; this.lamp2.position.set(0, 0.95, -1.4); this.lamp2.color.setHex(0xc8d4ff); this.lamp2.intensity = 0.8 + 0.25 * Math.sin(this.t * 9); this.lamp2.distance = 4; },
      exit: () => { this.lamp2.color.setHex(0xfff0dc); },
      update: (dt, t) => { this.homeTV.pic.update(dt, t); for (const P of this.fam) P.pose = this.s.cheerHome ? 'cheer' : 'idle'; } });
  }

  // ---------- Walter Cronkite's studio ----------
  buildStudio() {
    const R = room(7, 6, 3.2, { floor: surfMat('lino', '#3a3a40'), wall: surfMat('plaster', '#2a3040'), ceil: surfMat('plaster', '#1a1a20') });
    const g = R.group, k = new Kit();
    k.box(2.6, 0.75, 0.9, 0x6a7a8a, [0, 0.375, -1.0]); k.box(2.7, 0.04, 1.0, 0x8a9aa8, [0, 0.77, -1.0]);
    for (const x of [-0.5, 0.5]) k.box(0.22, 0.05, 0.3, 0x222222, [x, 0.8, -1.2]);
    // a working TV studio, not a black box: two pedestal cameras on the desk, a lighting grid, the ON AIR
    // sign, a floor monitor, cue cards, cables, wall clocks for the world's cities
    { const RM = { w: 7, d: 6 };
      const cam = (x, z, yaw) => { const c = Math.cos(yaw), sn = Math.sin(yaw), at = (dx, dy, dz) => [x + dx * c + dz * sn, dy, z - dx * sn + dz * c];
        k.cyl(0.42, 0.46, 0.14, 14, 0x3a3e44, [x, 0.07, z]); k.cyl(0.09, 0.11, 1.15, 10, 0x8a8e92, [x, 0.72, z]); k.cyl(0.3, 0.3, 0.03, 16, 0x2a2a2e, [x, 0.95, z]);
        k.box(0.36, 0.42, 0.78, 0x4a5058, at(0, 1.52, 0), [0, yaw, 0]); k.box(0.3, 0.2, 0.3, 0x2a2e34, at(0, 1.83, 0.18), [0, yaw, 0]); k.box(0.26, 0.16, 0.02, 0x9ab8c8, at(0, 1.83, 0.335), [0, yaw, 0]);
        for (const [dx, dy, rr] of [[-0.09, 1.6, 0.06], [0.09, 1.6, 0.05], [-0.09, 1.44, 0.045], [0.09, 1.44, 0.055]]) k.cyl(rr, rr, 0.22, 10, 0x1a1a1e, at(dx, dy, -0.48), [Math.PI / 2, yaw, 0]);
        k.box(0.3, 0.16, 0.02, 0xe8e4d8, at(0, 1.5, 0.4), [0, yaw, 0]); k.cyl(0.015, 0.015, 0.6, 5, 0x8a8e92, at(0.26, 1.35, 0.3), [0.9, yaw, 0]);
        k.box(0.02, 0.03, 0.2, 0xd02018, at(0, 1.76, -0.3), [0, yaw, 0]); };
      cam(-1.7, 0.6, Math.atan2(-1.7, -1.6) + Math.PI); cam(1.9, 0.2, Math.atan2(1.9, -1.2) + Math.PI);
      for (const z of [-1.2, 0.6, 2.2]) { k.cyl(0.025, 0.025, 6.6, 6, 0x2a2a2e, [0, 2.95, z], [0, 0, Math.PI / 2]); for (let i = 0; i < 5; i++) { const x = -2.6 + i * 1.3; k.cyl(0.11, 0.14, 0.26, 10, 0x1e1e22, [x, 2.76, z], [z < 0 ? 0.5 : -0.4, 0, 0]); k.cyl(0.1, 0.1, 0.02, 10, z < 0.7 ? 0xfff0c8 : 0x3a3a3e, [x, 2.66, z + (z < 0 ? 0.07 : -0.05)], [z < 0 ? 0.5 : -0.4, 0, 0]); } }
      k.box(0.7, 0.5, 0.5, 0x3a3e44, [-2.7, 0.55, 1.6], [0, 0.6, 0]); k.box(0.56, 0.38, 0.02, 0x8aa0b0, [-2.52, 0.57, 1.36], [0, 0.6, 0]); k.box(0.6, 0.3, 0.45, 0x2a2a2e, [-2.7, 0.15, 1.6], [0, 0.6, 0]);
      k.cyl(0.02, 0.02, 1.5, 5, 0x8a8e92, [2.6, 0.75, 1.9]); k.box(0.7, 0.9, 0.03, 0xf0ece0, [2.6, 1.55, 1.9], [0, -0.7, 0]); for (let i = 0; i < 6; i++) k.box(0.5, 0.03, 0.035, 0x2a2a2a, [2.6, 1.85 - i * 0.12, 1.88], [0, -0.7, 0]);
      for (let i = 0; i < 5; i++) k.box(0.04, 0.02, 2.2 + i * 0.3, 0x141416, [-1.5 + i * 0.8, 0.012, 1.6], [0, 0.3 - i * 0.22, 0]);
      hang(g, wallArt('sign', { w: 0.9, h: 0.3, text: 'ON AIR', bg: '#c02018', fg: '#fff4e0', lit: true, glow: 1.1 }), RM, 's', 0, 2.75);
      [['NEW YORK', -2.4], ['HOUSTON', -1.6], ['LONDON', 1.6], ['MOSCOW', 2.4]].forEach(([t, at], i) => { hang(g, wallArt('clock', { w: 0.42, seed: 40 + i }), RM, 's', at, 2.3); hang(g, wallArt('sign', { w: 0.5, h: 0.12, text: t, bg: '#2a3040', fg: '#e8e4d0' }), RM, 's', at, 1.98); });
      hang(g, wallArt('worldmap', { w: 2.4, h: 1.4, seed: 6, px: 512, text: 'APOLLO 11 FLIGHT PATH' }), RM, 'w', 0.4, 1.8); hang(g, wallArt('status', { w: 1.6, h: 1.3, seed: 7, text: 'RUNDOWN' }), RM, 'e', 0.6, 1.8);
      hang(g, wallArt('photo', { w: 0.9, h: 0.7, seed: 9 }), RM, 'e', -1.6, 1.8); hang(g, wallArt('poster', { w: 0.8, h: 1.2, seed: 5, text: 'SATURN V' }), RM, 'w', -1.9, 1.7); }
    g.add(k.mesh(FLAT));
    const back = picture(5.5, 2.2, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a2a4a'); gr.addColorStop(1, '#0a1428'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0f0f0'; c.font = `bold ${h * 0.18 | 0}px sans-serif`; c.textAlign = 'center'; c.fillText('MAN ON THE MOON', w * 0.56, h * 0.36); c.font = `${h * 0.1 | 0}px sans-serif`; c.fillStyle = '#c8d4e8'; c.fillText('THE EPIC JOURNEY OF APOLLO 11', w * 0.56, h * 0.55);
      c.fillStyle = '#e8e8e0'; c.beginPath(); c.arc(w * 0.08, h * 0.45, h * 0.16, 0, 7); c.fill(); c.fillStyle = '#9a9a94'; for (const [x, y, r] of [[0.07, 0.4, 0.035], [0.1, 0.5, 0.025], [0.075, 0.52, 0.02]]) { c.beginPath(); c.arc(w * x, h * y, h * r, 0, 7); c.fill(); } }, { frame: 0x111111, px: 1024, basic: true });
    back.position.set(0, 1.9, -2.9); g.add(back);
    for (const x of [-2.4, 2.4]) { const tv = tvSet((c, w, h, t) => drawGhost(c, w, h, t, 1), { w: 0.55, legs: false }); tv.g.position.set(x, 0.8, -2.2); tv.g.rotation.y = -x * 0.15; g.add(tv.g); (this.stTVs ||= []).push(tv); }
    this.cronkite = person(g, 'cronkite', V(0, 0, -1.65), 0); sit(this.cronkite); this.cronkite.look = V(0, 1.2, 2.5);
    this.people.push(this.cronkite);
    this.addScene('studio', { group: g, bounds: 0.6, indoors: true, place: { lat: 40.7, year: 1969, sunLon: 118 }, amb: 0.03, fogFar: 300,
      sky: () => { this.G.sky.set(290, -25); this.lamp.position.set(0, 2.8, 1.0); this.lamp.intensity = 2.4; this.lamp.distance = 8; this.lamp2.position.set(-2, 2.4, -0.5); this.lamp2.intensity = 0.8; this.lamp2.distance = 6; },
      update: (dt, t) => { for (const tv of this.stTVs) tv.pic.update(dt, t); this.cronkite.pose = 'talk'; } });
  }

  // ---------- The Oval Office ----------
  buildOval() {
    const R = room(7.5, 6, 3.4, { floor: surfMat('carpet', '#2a3a6a'), wall: surfMat('plaster', '#e8e0c8'), ceil: surfMat('plaster', '#f4f0e4'), windows: [{ side: 'n', at: -1.4, y: 0.6, w: 1.1, h: 2.2 }, { side: 'n', at: 0, y: 0.6, w: 1.1, h: 2.2 }, { side: 'n', at: 1.4, y: 0.6, w: 1.1, h: 2.2 }], skirt: 0xd8d0b8, thick: 0.2 });
    const g = R.group, k = new Kit();
    outlook(g, { w: 7.5, d: 6 }, 'n', 'lawn', { night: true, seed: 3, floor: 1.2 });
    desk(k, 0, -1.6, 0, { w: 2.0, d: 0.9, col: 0x4a2a18 }); chair(k, 0, -2.3, 0, { col: 0x3a2418, seat: 0x2a2a2a, h: 0.5 });
    rug(k, 0, 0.6, 0, { w: 4, d: 3, col: 0x2a3a6a, border: 0xd8c060 });
    for (const wn of R.windows) curtains(k, wn, { col: 0xc8a040 });
    k.cyl(0.015, 0.015, 2.2, 6, 0xc8a040, [-1.9, 1.1, -2.6]); k.cyl(0.015, 0.015, 2.2, 6, 0xc8a040, [1.9, 1.1, -2.6]);
    k.box(0.12, 0.1, 0.18, 0x1a1a1a, [0.5, 0.82, -1.5]);   // the telephone
    // the room itself: portraits in gilt frames, the fireplace with Washington over the mantel, two sofas
    // facing each other, doors, wall lamps, bookshelves, a grandfather clock
    { const RM = { w: 7.5, d: 6 };
      k.box(1.7, 1.25, 0.3, 0xf0ece0, [0, 0.625, 2.83]); k.box(1.0, 0.8, 0.32, 0x1a1614, [0, 0.4, 2.82]); k.box(1.95, 0.08, 0.42, 0xf4f0e4, [0, 1.29, 2.78]); for (const sx of [-1, 1]) k.box(0.16, 1.25, 0.34, 0xe8e4d8, [sx * 0.78, 0.625, 2.82]);
      for (let i = 0; i < 3; i++) k.cyl(0.05, 0.05, 0.7, 6, 0x3a2a1a, [-0.25 + i * 0.25, 0.1 + (i % 2) * 0.08, 2.7], [0, 0, Math.PI / 2 + 0.2 * (i - 1)]);
      k.box(0.12, 0.2, 0.1, 0xc8a040, [-0.6, 1.43, 2.78]); k.box(0.12, 0.2, 0.1, 0xc8a040, [0.6, 1.43, 2.78]); k.cyl(0.07, 0.05, 0.22, 8, 0x2a4a7a, [0, 1.44, 2.78]);
      hang(g, wallArt('portrait', { w: 1.0, h: 1.3, seed: 1, px: 256 }), RM, 's', 0, 2.25);
      hang(g, wallArt('landscape', { w: 1.1, h: 0.75, seed: 14 }), RM, 's', 2.4, 1.9); hang(g, wallArt('landscape', { w: 1.1, h: 0.75, seed: 15 }), RM, 's', -2.4, 1.9);
      for (const side of ['e', 'w']) { hang(g, wallArt('portrait', { w: 0.8, h: 1.05, seed: side === 'e' ? 3 : 5, px: 256 }), RM, side, 1.2, 2.0); hang(g, wallArt('landscape', { w: 1.3, h: 0.8, seed: side === 'e' ? 22 : 27 }), RM, side, -0.6, 2.0); }
      for (const sx of [-1, 1]) { sofa(k, sx * 1.75, 1.0, -sx * Math.PI / 2, { col: 0xd8c890, w: 2.0 }); k.box(0.45, 0.55, 0.45, 0x4a2a18, [sx * 1.75, 0.275, 2.35]); k.cyl(0.1, 0.13, 0.3, 10, 0xe8e0c8, [sx * 1.75, 0.7, 2.35]); k.cyl(0.2, 0.12, 0.2, 12, 0xf4e8c0, [sx * 1.75, 0.95, 2.35]);
        const x = sx * 3.7; k.box(0.08, 2.2, 1.0, 0xf0ece0, [x, 1.1, -1.6]); k.box(0.1, 2.3, 0.08, 0xe0d8c0, [x, 1.15, -2.14]); k.box(0.1, 2.3, 0.08, 0xe0d8c0, [x, 1.15, -1.06]); k.box(0.1, 0.1, 1.16, 0xe0d8c0, [x, 2.3, -1.6]); k.cyl(0.025, 0.025, 0.08, 8, 0xc8a040, [x - sx * 0.07, 1.05, -1.25], [0, 0, Math.PI / 2]);
        for (const z of [0.4, 2.2]) { k.box(0.06, 0.2, 0.08, 0xc8a040, [x - sx * 0.03, 2.0, z]); k.cyl(0.05, 0.035, 0.12, 8, 0xfff0c8, [x - sx * 0.09, 2.12, z]); } }
      shelf(k, -3.0, 2.82, Math.PI, { w: 1.1, h: 2.1, col: 0xf0ece0, seed: 8 }); shelf(k, 3.0, 2.82, Math.PI, { w: 1.1, h: 2.1, col: 0xf0ece0, seed: 9 });
      k.box(0.45, 2.1, 0.3, 0x4a2a18, [3.45, 1.05, 1.4]); k.cyl(0.14, 0.14, 0.02, 14, 0xf0e8d0, [3.29, 1.75, 1.4], [0, 0, Math.PI / 2]); k.box(0.02, 0.6, 0.04, 0xc8a040, [3.3, 1.0, 1.4]); }
    g.add(k.mesh(FLAT));
    for (const [x, draw] of [[-1.9, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#fff' : '#b22234'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, w * 0.4, h * 0.54); }], [1.9, (c, w, h) => { c.fillStyle = '#1a2a6a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8e0c0'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.22, 0, 7); c.fill(); }]]) {
      const f = picture(0.8, 1.1, draw, { frame: 0xc8a040 }); f.position.set(x + (x < 0 ? 0.4 : -0.4), 1.6, -2.6); g.add(f);
    }
    // a TV beside the desk showing the Moon (they could see each other: the President on one side, the Moon on the other)
    const tv = this.ovalTV = tvSet((c, w, h, t) => drawGhost(c, w, h, t, 1), { w: 0.6, legs: true }); tv.g.position.set(2.2, 0, -0.6); tv.g.rotation.y = -1.0; g.add(tv.g);
    this.nixon = person(g, 'nixon', V(0.4, 0, -2.1), 0); sit(this.nixon); this.nixon.look = V(2.2, 1.0, -0.6);
    this.people.push(this.nixon);
    // the telephone's handset in his hand, at his ear
    { const hk = new Kit(); hk.box(0.035, 0.19, 0.03, 0x161616, [0, 0, 0]); hk.cyl(0.026, 0.026, 0.03, 12, 0x161616, [0, 0.085, 0.02], [Math.PI / 2, 0, 0]); hk.cyl(0.026, 0.026, 0.03, 12, 0x161616, [0, -0.085, 0.02], [Math.PI / 2, 0, 0]);
      holdProp(this.nixon, hk.mesh(FLAT), 'Right', [0, 0.07, -0.035]); }
    this.addScene('oval', { group: g, bounds: 0.8, indoors: true, place: { lat: 38.9, year: 1969, sunLon: 118 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(270, -20); this.lamp.position.set(0, 3.0, 0.5); this.lamp.intensity = 2.2; this.lamp.distance = 9; this.lamp2.position.set(2.0, 1.0, -0.3); this.lamp2.color.setHex(0xc8d4ff); this.lamp2.intensity = 0.6; this.lamp2.distance = 3; },
      exit: () => { this.lamp2.color.setHex(0xfff0dc); },
      update: (dt, t) => { this.ovalTV.pic.update(dt, t); this.nixon.pose = 'phone'; } });
  }

  act(a) {
    if (a.type === 'touch' && a.key === 'hop' && this.s.want === 'hop') this.jumpT = 0;
    if (a.type === 'touch' && a.key === 'laser' && this.s.want === 'laser') { this.lzT = 0; this.lzBack = false; }
    return super.act(a);
  }

  beds() { return [
    { kind: 'room', vol: 0.06, on: (ch) => ch.cur === 'home' || ch.cur === 'studio' || ch.cur === 'oval' },
  ]; }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast, HM = this.HM, MG = this.MG, N = this.neil, B = this.buzz, wN = this.wN, wB = this.wB;
    Object.assign(s, { hatch: 0, cam: 0, down: 0, step: 0, buzz: 0, hop: 0, flag: 0, exp: 0, packet: 0, jog: 0, fpv: 0, showPrint: 0 });
    this.nC = 0; this.bC = 0.7; this.ghostK = 0; this.ringK = 0; this.fK = 0; this.pkT = 0; this.hopN = 0; this.stepped = false; this.fpvZ = 0; this.jumpY = 0;
    MG.prints?.clear(); this.hero.visible = false; wN.off(); wB.off(); N.look = B.look = null; N._cl = B._cl = null; N.ik = {}; B.ik = {};
    MG.shade?.focus(0, 7, { half: 14, behind: 34, ahead: 12, tall: 8 });
    const eye = (P) => P.g.position.clone().add(V(0, 1.6, 0));
    this.scoop.visible = this.tongs.visible = this.rockBox.visible = !D.kids;      // (the rock tools are for Adults, who use them)
    const still = (W, secs = 14) => D.until(() => !W.busy || fast, secs);
    const earth = () => this.SP.earth.position.clone();
    // 1. The hatch opens: Neil backs out feet first, down onto the top of the ladder, and pulls the ring
    await this.go(D, 'site', yawTo(346), 0.1, { x: 1.7, z: 7.4 });
    this.guideTo(V(0, this.Y0 + 3.6, 1.5), 0.5, 1.3);
    s.hatch = 1; clank(G, null, 0.15);
    const l1 = D.sayAsync('ch27_01');
    await D.cue('backs out'); this.hook('a11_eva_porch');
    await D.cue('ring'); await D.until(() => this.nC >= 1.99 || fast, 6); await D.wait(fast ? 0.1 : 0.7);
    s.cam = 1; click(G, null, 0.2); this.hook('a11_eva_tv'); this.guideTo(this.mesa, 0.5, 0.2);
    await l1; await D.wait(fast ? 0.1 : 1.2);
    // 2. Watching on Earth
    await this.go(D, 'home', yawTo(320), 0.8, { x: 1.7, z: 1.4 });
    s.guide = [0.6, 1.9, -0.6];
    s.down = 1;
    await D.say('ch27_02');
    this.ghostK = 0.6;
    await D.say('ch27_03');
    this.ghostK = 1;
    // the step, through his own eyes: you are on the ladder, facing the lander. Down the last rungs to the
    // footpad, and then the step back onto the Moon
    s.fpv = 1; this.fpvT = 0; this.stepT = 0; this.fpvZ = 0; this.jumpY = rung(4).y;
    await this.go(D, 'site', 0, 0.6, { x: 0, z: 3.6 });
    s.guide = [1.3, 2.4, 3.2];
    D.hint('You are Neil Armstrong, on the ladder', 5);
    await D.until(() => this.fpvT >= 6, fast ? 1 : 8);
    const l4 = D.sayAsync('ch27_04');            // (the real recording)
    await D.wait(fast ? 0.3 : 1.2); s.fpv = 2;
    await l4; await D.wait(fast ? 0.2 : 1.5);
    // (while Walter Cronkite speaks, Neil takes his first steps away from the ladder: his prints are there when you come back)
    s.fpv = 0; this.jumpY = 0; s.step = 1; N.g.visible = true; this.offLadder(N, wN); wN.place(0, 5.35, Math.PI);
    wN.goTo(-2.9, 5.5, { gait: 'walk', face: 1.9 }); for (let i = 0; i < 400 && wN.busy; i++) wN.update(0.04);
    this.hero.visible = true;
    await this.go(D, 'studio', 0, 0.6, { x: 0, z: 1.2 });
    s.guide = [-1.6, 1.9, 0.2];
    await D.say('ch27_05');
    // your feet on the Moon: his print in front of you (the Sun from your right throws each rib's shadow), Eagle
    // beyond it, the Earth above her
    await this.go(D, 'site', yawTo(356), 0.6, { x: -0.3, z: 7.0 });
    N.look = HERO.clone().setY(HM(HERO.x, HERO.z));
    this.guideTo(V(HERO.x, HM(HERO.x, HERO.z), HERO.z), 0.3, 0.38); s.showPrint = 1;
    const l6 = D.sayAsync('ch27_06');            // the music begins here, and plays to the end
    await D.cue('look up'); s.showPrint = 0; N.look = earth();
    { const e = this.SP.earth.position.clone().normalize(); this.guideTo(V(-0.3 + e.x * 6, 1.6 + e.y * 6, 7.0 + e.z * 6), 0, 0.9); }
    await l6;
    // 3. Buzz comes down, right in front of you; Neil takes his picture
    N.look = V(0, this.Y0 + 2.2, 3.4); wN.faceTo(2.3); this.aimCamera(N, true);
    this.guideTo(V(0, this.Y0 + 3.0, 2.8), 0.4, 1.2);
    this.hook('a11_eva_buzz_down');
    s.buzz = 1; this.bC = 0.7;
    await D.wait(fast ? 0.2 : 2.5);
    await D.say('ch27_07');
    await D.wait(fast ? 0.2 : 1.5); click(G, null, 0.12);
    await D.say('ch27_08');
    await D.until(() => s.buzz === 2 || fast, 22);
    if (s.buzz !== 2) { this.bC = 4; await D.until(() => s.buzz === 2, 2); }
    this.aimCamera(N, false); N.look = null; this.guideTo(null);
    wB.goTo(1.7, 4.6, { gait: 'walk', face: 2.2 });      // a few careful steps, then he turns to the open plain
    await still(wB, 8);
    await D.say('ch27_09');                      // (the real recording)
    // the plain west of Eagle, seen from a few steps south of it: Buzz hops out across it and lopes back, his shadow beside him
    wB.place(-0.6, 7.6, -1.4); wN.place(-3.4, 5.6, 2.6); N.look = null;
    await this.go(D, 'site', yawTo(300), 0.6, { x: -1.0, z: 10.6 });
    this.guideTo(V(-4, HM(-4, 9) + 1.8, 9), 0.5, 0);
    s.hop = 1; this.hopN = 0;
    await D.say('ch27_10');
    if (!D.kids) { await D.say('ch27_11'); await this.ask(D, 'hop', { hint: this.hopIt.hint, deskHint: this.hopIt.deskHint, after: 1, timeout: 15 }); await D.wait(fast ? 0.3 : 2.4); }
    else await D.wait(fast ? 0.2 : 3);
    s.hop = 0; N.look = null;
    // 4. The flag: both of them at the pole, working it into the ground
    const pole = (h) => () => _t.set(FLAG.x, this.flag.position.y + h, FLAG.z);
    wB.goTo(FLAG.x + 0.15, FLAG.z - 0.66, { gait: 'lope', face: -0.22 }); wN.goTo(FLAG.x - 0.62, FLAG.z + 0.1, { gait: 'lope', face: 1.45 });
    this.guideTo(V(FLAG.x, HM(FLAG.x, FLAG.z) + 2.3, FLAG.z), 0.4, 0.9);
    const l12 = D.sayAsync('ch27_12'); this.hook('a11_eva_flag');
    await D.until(() => (!wN.busy && !wB.busy) || fast, 9);
    s.flag = 1; this.fK = 0; N.look = B.look = null;
    N.ik.RightHand = { to: pole(1.42), k: 1 }; N.ik.LeftHand = { to: pole(1.12), k: 1 }; B.ik.RightHand = { to: pole(1.6), k: 1 }; B.ik.LeftHand = { to: pole(1.28), k: 1 };
    await l12; await D.until(() => this.fK >= 1 || fast, 8);
    s.flag = 2; for (const P of [N, B]) { delete P.ik.RightHand; delete P.ik.LeftHand; }
    wN.goTo(FLAG.x - 1.5, FLAG.z + 1.3, { gait: 'walk', face: 0.9 }); wB.goTo(FLAG.x + 1.3, FLAG.z + 1.6, { gait: 'walk', face: -2.3 });
    N.look = B.look = V(FLAG.x + 0.4, HM(FLAG.x, FLAG.z) + 2.1, FLAG.z - 0.4);
    await D.wait(fast ? 0.3 : 3.2);
    // the plaque on the ladder leg, close enough to read; Neil beside it
    wN.place(-0.98, 4.7, Math.PI - 0.75); wB.place(-2.3, 6.4, Math.PI - 0.6); N.look = B.look = this.plaque.getWorldPosition(new THREE.Vector3());
    N.ik.RightHand = { to: this.plaque.getWorldPosition(new THREE.Vector3()).add(V(-0.2, -0.02, 0.1)), k: 1 };
    await this.go(D, 'site', 0, 0.6, { x: 0.12, z: 4.78 });
    this.guideTo(this.plaque, 0.3, 0.42);
    await D.say('ch27_13');                      // (Armstrong himself, reading it)
    delete N.ik.RightHand;
    // the phone call: the two of them come to stand by the flag, facing the TV camera
    const callYaw = Math.atan2(TVCAM.x - FLAG.x, TVCAM.z - FLAG.z), cN = V(FLAG.x + 0.85, 0, FLAG.z + 0.75), cB = V(FLAG.x + 1.65, 0, FLAG.z + 1.4);
    wN.place(-2.2, 6.4, -1.2); wB.place(-2.6, 7.6, -1.2); N.look = B.look = null;
    await this.go(D, 'site', yawTo(348), 0.6, { x: -3.0, z: 12.8 });
    this.guideTo(V(FLAG.x + 1.2, HM(FLAG.x, FLAG.z) + 2.0, FLAG.z + 1), 0.3, 0);
    wN.goTo(cN.x, cN.z, { gait: 'lope', face: callYaw }); wB.goTo(cB.x, cB.z, { gait: 'lope', face: callYaw });
    await D.say('ch27_14');
    await D.until(() => (!wN.busy && !wB.busy) || fast, 6);
    await this.go(D, 'oval', 0, 0.6, { x: 0, z: 1.4 });
    s.guide = [-1.5, 2.0, 0.2];
    await D.say('ch27_15');                      // (Nixon's own voice: about 26 seconds)
    // back on the Moon: side by side by the flag, facing the camera, listening; Neil answers; Buzz salutes
    wN.place(cN.x, cN.z, callYaw); wB.place(cB.x, cB.z, callYaw); N.look = B.look = V(TVCAM.x, HM(TVCAM.x, TVCAM.z) + 1.2, TVCAM.z);
    await this.go(D, 'site', yawTo(348), 0.6, { x: -3.0, z: 12.8 });
    this.guideTo(V(cN.x, HM(cN.x, cN.z) + 2.1, cN.z), 0.3, 0);
    const l15 = D.sayAsync('ch27_15b');          // (Armstrong's real reply)
    await D.cue('representing');
    B.ik.RightHand = { to: () => B.inner.localToWorld(_t.set(-0.2, 1.62, 0.16)), k: 1, ease: 3 };   // Buzz's salute
    await l15; await D.wait(fast ? 0.2 : 1.2); delete B.ik.RightHand;
    // 5. The experiments, with Eagle behind them (the Sun at your back)
    s.exp = 1; wB.place(SEIS.x - 1.25, SEIS.z + 0.35, 1.5); wN.place(LRRR.x - 0.8, LRRR.z + 0.9, 2.41); N.look = this.lrrr.position.clone(); B.look = this.seis.position.clone().add(V(0, 0.3, 0));
    await this.go(D, 'site', yawTo(308), 0.6, { x: 7.4, z: 15.4 });
    this.guideTo(this.seis, 0.9, 0.2);
    wB.goTo(SEIS.x - 0.2, SEIS.z + 1.3, { gait: 'walk', face: Math.PI }); this.aimCamera(N, true);
    const l16 = D.sayAsync('ch27_16');
    await D.cue('One catches'); this.guideTo(this.swc, 1.7, 0.3);
    await D.cue('And this one'); this.guideTo(this.lrrr, 0.6, 0.3); click(G, null, 0.1);
    await l16; this.aimCamera(N, false);
    if (!D.kids) { await D.say('ch27_17'); await this.ask(D, 'laser', { hint: this.lrrrIt.hint, deskHint: this.lrrrIt.deskHint, after: 1, timeout: 15 }); this.lzT ??= 0; await D.wait(fast ? 0.5 : 5); }
    // the packet for the fallen: it leaves Buzz's glove and drops, slowly, to the dust
    wB.place(PACKET.x - 0.75, PACKET.z - 0.55, 0.95); wN.place(-2.6, 8.6, 1.3); N.look = B.look = V(PACKET.x, HM(PACKET.x, PACKET.z), PACKET.z);
    B.ik.RightHand = { to: V(PACKET.x - 0.12, HM(PACKET.x, PACKET.z) + 0.98, PACKET.z - 0.1), k: 1 };
    await this.go(D, 'site', yawTo(318), 0.6, { x: 2.5, z: 8.75 });
    this.guideTo(V(PACKET.x, HM(PACKET.x, PACKET.z), PACKET.z), 0.35, 0.35);
    const l18 = D.sayAsync('ch27_18');
    await D.wait(fast ? 0.2 : 1.6); s.packet = 1; this.pkT = 0;
    await D.wait(fast ? 0.2 : 1.6); delete B.ik.RightHand;
    await l18;
    // 6. Little West crater. First you watch him go: off east into the Sun, in long loping bounds, his shadow and
    // a line of prints behind him
    N.look = B.look = null; wN.place(5.2, 5.2, 1.5); wB.place(-1.9, 4.2, 2.6);
    await this.go(D, 'site', yawTo(88), 0.6, { x: 2.6, z: 6.4 });
    s.jog = 1; wN.goTo(RIM.x, RIM.z, { gait: 'lope', face: 1.35, speed: 1.75 });
    this.guideTo(V(14, HM(14, 4) + 2.2, 4), 0.2, 0);
    const l19 = D.sayAsync('ch27_19');
    await D.cue('sixty');
    // then from beside the crater: he comes bounding in from the west with the Earth above him, and stops on the rim
    wN.place(RIM.x - 12.5, RIM.z - 0.4, 1.5); wN.goTo(RIM.x, RIM.z, { gait: 'lope', face: 1.35, speed: 1.75 });
    MG.shade?.focus(RIM.x - 3, RIM.z, { half: 11, behind: 18, ahead: 8, tall: 3 });
    await this.go(D, 'site', yawTo(348), 0.6, { x: 40.4, z: 6.5 });
    s.jog = 2; this.hook('a11_eva_crater');
    s.guide = [41.5, HM(41.5, 3) + 2.3, 2.6];
    await l19;
    await D.until(() => !wN.busy || fast, 12);
    // he looks down into it, and takes his pictures: a frame, a small turn, another frame
    N.look = V(LITTLE_WEST.x, HM(LITTLE_WEST.x, LITTLE_WEST.z), LITTLE_WEST.z); this.aimCamera(N, true);
    s.guide = [LITTLE_WEST.x - 9, HM(LITTLE_WEST.x - 9, LITTLE_WEST.z + 3) + 2.4, LITTLE_WEST.z + 3];
    for (const yaw of [1.05, 1.5, 1.95]) { await D.wait(fast ? 0.1 : 1.3); click(G, null, 0.16); wN.faceTo(yaw); await still(wN, 3); }
    // and the picture of the day: Neil on the rim above you, Eagle, the flag and Buzz small and far behind him
    wN.place(RIM.x, RIM.z, 1.35); wB.place(-2.4, 6.6, 1.4);
    await this.go(D, 'site', yawTo(287), 0.6, { x: 47.6, z: -1.5 });
    s.guide = [45.6, HM(45.6, -0.2) + 2.5, -0.2];
    await D.wait(fast ? 0.2 : 1.5); click(G, null, 0.16);
    if (!D.kids) { await D.say('ch27_20'); await this.ask(D, 'scoop', { hint: this.scoopIt.hint, deskHint: this.scoopIt.deskHint, after: 1, timeout: 20 }); }
    await D.wait(fast ? 0.5 : 6);
    this.aimCamera(N, false);
  }
}
