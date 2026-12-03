// Era 3, Apollo 13 part 4 (n 33): Square Peg, Round Hole. 15-16 April 1970.
//
// 1. In cold, dim Aquarius, the air is turning bad (problem 9): the carbon dioxide gauge creeps up,
//    the warning light comes on. Odyssey's spare canisters are square; Aquarius's are round: one of each
//    floats in front of you, side by side.
// 2. A back room in Houston, the problem board on the wall: one of Ed Smylie's team tips a box of everything
//    on board over on the table (the music starts) and it all spills out across the table top - canisters,
//    bags, flight-plan covers, a sock, hoses, grey tape - and they build the "mailbox" there.
// 3. Back in Aquarius the parts float in front of your eyes, lit by a flashlight, and the mailbox is built in
//    the middle of them, part by part, each one snapping on with a sound (Adults reach out, grip each glowing
//    part and bring it to the canister, or just touch it; in Kids mode it builds itself). Finished, it is hung by
//    the gauge and switched in: air streams into it, the warning light goes out and the gauge falls. Tick.
//
// Everything you see up close here is a Blender prop (tools/blender/a13_props.py, js/era3/a13props.js).
import * as THREE from 'three';
import { person } from '../era3/folk.js';
import { loadAll } from '../era3/craft.js';
import { cabin, panelLamp, dressCabin } from '../era3/cabin.js';
import { click, beep, hiss } from '../era3/fx.js';
import { Apollo13, LM_CARD, backRoom, cueNth, coldCabin } from '../era3/a13.js';
import { a13prop } from '../era3/a13props.js';
import { glowSprite, glowPoints } from '../wow/fx.js';
import { canvasTex, lerp } from '../util.js';
import { rng } from '../shapes.js';

await loadAll(['props/dsky', 'props/hand_controller']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const prop = (name, o) => a13prop(name, o) || new THREE.Group();

// ---------- The "mailbox" ----------
// Odyssey's square canister with the flight-plan cover arched over its top screen, a plastic bag over that, a suit
// hose through the bag and grey tape sealing it all. Returns { group, base, parts: [{ fit, name }] } in the order
// the parts go on (each `fit` is modelled where it sits, so they all share the canister's centre).
const STEPS = [['mb_card', 'the flight-plan cover'], ['mb_bag', 'the plastic bag'], ['mb_hose', 'the suit hose'], ['mb_tape', 'the grey tape']];
function mailbox(lit = 0) {
  const g = new THREE.Group(), base = prop('lioh', { lit }); g.add(base);
  const parts = STEPS.map(([n, name]) => { const fit = prop(n, { lit }); fit.visible = false; g.add(fit); return { fit, name, pop: 0 }; });
  return { group: g, base, parts };
}
// the gauge's face: carbon dioxide's partial pressure, 0-15 mm of mercury (red past 7.6)
function drawGauge(c, w, h, v) {
  const cx = w / 2, cy = h / 2, R = w / 2;
  c.fillStyle = '#0c0c0d'; c.fillRect(0, 0, w, h);
  const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, at = (x) => lerp(a0, a1, x / 15);
  c.lineWidth = R * 0.13; c.strokeStyle = '#c83020'; c.beginPath(); c.arc(cx, cy, R * 0.74, at(7.6), a1); c.stroke();
  c.strokeStyle = '#2f8a3a'; c.beginPath(); c.arc(cx, cy, R * 0.74, a0, at(7.6)); c.stroke();
  c.strokeStyle = '#e8e8e0'; c.fillStyle = '#e8e8e0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${R * 0.17 | 0}px sans-serif`;
  for (let i = 0; i <= 15; i++) { const a = at(i), r0 = R * (i % 5 ? 0.72 : 0.62); c.lineWidth = i % 5 ? 2 : 4; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82); c.stroke();
    if (i % 5 === 0) c.fillText(String(i), cx + Math.cos(a) * R * 0.46, cy + Math.sin(a) * R * 0.46); }
  c.font = `bold ${R * 0.22 | 0}px sans-serif`; c.fillText('CO2', cx, cy + R * 0.5);
  const a = at(Math.min(15, v)); c.strokeStyle = '#fff6e0'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - Math.cos(a) * R * 0.12, cy - Math.sin(a) * R * 0.12); c.lineTo(cx + Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76); c.stroke();
  c.fillStyle = '#8a8a86'; c.beginPath(); c.arc(cx, cy, R * 0.07, 0, 7); c.fill();
}

// where the pieces float in Aquarius (cabin space; your eyes are at 0, 1.6, 0 looking along -z)
const BUILD = V(0, 1.47, -0.5);                                  // the canister, and the mailbox as it grows
const FLOAT = [V(-0.36, 1.74, -0.58), V(0.36, 1.74, -0.58), V(-0.38, 1.47, -0.56), V(0.44, 1.56, -0.52)];
const HUNG = V(0.2, 1.52, -0.58);                                // the finished mailbox, by the gauge

export default class A13Scrubber extends Apollo13 {
  constructor(G) {
    super(G, 33);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { co2: 0.3, warn: 0, tip: 0, build: 0, step: 0, peg: 0, work: 0 });
    this.buildAquarius(); this.buildTable();
  }

  // ---------- Aquarius, cold and dim ----------
  buildAquarius() {
    const g = new THREE.Group();
    const C = this.Ca = cabin('lm'); g.add(C.group);
    dressCabin(C);
    this.lovA = person(C.group, 'lovell', C.crew[0].pos.clone(), Math.PI - 0.25);   // (PI = facing the windows; a little toward the middle)
    this.haiA = person(C.group, 'haise', C.crew[1].pos.clone(), Math.PI + 0.25);
    this.swiA = person(C.group, 'swigert', V(-0.25, 0.0, 0.25), Math.PI - 0.3);
    this.people.push(this.lovA, this.haiA, this.swiA);
    this.board.cueCard(C, 'aquarius', LM_CARD);
    // the CO2 gauge in its case on the front wall under the right window, its warning light above it
    { const gg = this.gaugeG = new THREE.Group(); gg.add(prop('gauge', { lit: 0.3 }));
      this.gTex = canvasTex(256, 256, (c, w, h) => drawGauge(c, w, h, 0));
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.0645, 36), new THREE.MeshBasicMaterial({ map: this.gTex, toneMapped: false })); face.position.z = 0.0005; gg.add(face);
      this.warnL = panelLamp(0.12, 0.04, { text: 'CO2 HIGH', col: '#d88010', font: 'bold 30px sans-serif' }); this.warnL.position.set(0, 0.112, 0.004); gg.add(this.warnL);
      C.group.updateMatrixWorld(true);
      const eye = C.group.localToWorld(EYE.clone()), d = V(0.6, -0.36, -1).normalize(), hit = C.shell ? new THREE.Raycaster(eye, d, 0.2, 2.5).intersectObject(C.shell, true)[0] : null;
      C.group.add(gg); gg.position.copy(C.group.worldToLocal(eye.clone().addScaledVector(d, (hit ? hit.distance : 0.8) - 0.03))); gg.lookAt(eye); gg.scale.setScalar(1.15); }
    // one of Aquarius's own ROUND canisters, and Odyssey's SQUARE one: the square peg and the round hole
    this.roundCan = prop('lm_can', { lit: 0.4 }); C.group.add(this.roundCan);
    const MB = this.mbA = mailbox(0.4); MB.group.position.copy(BUILD); C.group.add(MB.group);
    // the loose parts, floating in front of you: each is the thing itself as it came out of stowage (a flat cover,
    // a folded bag, a coiled hose, a roll of tape); fitted, it turns into its place on the mailbox
    const LOOSE = [['fp_cover', 1.25, 0.9], ['bag_flat', 1.2, 0.9], ['hose_coil', 1.1, 0.72], ['tape_roll', 1.2, 1.15]];
    this.loose = MB.parts.map((p, i) => { const h = new THREE.Group(), m = prop(LOOSE[i][0], { lit: 0.4 }); m.scale.setScalar(LOOSE[i][2]); m.rotation.x = LOOSE[i][1]; h.add(m); h.position.copy(FLOAT[i]); h.visible = false; C.group.add(h);
      const glow = glowSprite(0x80d0ff, 0.42, 0); C.group.add(glow);
      return { ...p, part: p, h, m, glow, at: FLOAT[i].clone(), k: 0, held: null, state: 0 }; });
    // air drawn into the finished mailbox: faint streaks into its lower screen
    this.flow = glowPoints(26, { sizeScale: 240 }); C.group.add(this.flow); this.flow.visible = false;
    { const r = rng(5); this.flowP = Array.from({ length: 26 }, () => ({ k: r(), a: r() * 6.28, r: 0.03 + r() * 0.1 })); }
    // reaching for the glowing part: grip it and carry it to the canister, or just touch it (trigger, or a click)
    const self = this, cur = () => (self.s.build ? self.loose[self.s.step - 1] : null);
    this.pieceIt = { hint: 'Grip the glowing part and bring it to the canister', deskHint: 'Click the glowing part',
      get disabled() { const p = cur(); return !p || p.state !== 0 || self.s.want !== 'piece'; },
      reach(pt) { const p = cur(); return p ? Math.max(0, pt.distanceTo(p.h.getWorldPosition(_v)) - 0.14) : 9; },
      aim(o, d) { const p = cur(); if (!p) return Infinity; p.h.getWorldPosition(_v); const b = _v.clone().sub(o), t = b.dot(d); return t > 0 && b.addScaledVector(d, -t).length() < 0.16 ? t : Infinity; },
      onTouch() { const p = cur(); if (p && p.state === 0 && !p.held) self.fitPart(p); },
      onGrab(h) { const p = cur(); if (p && p.state === 0) p.held = h; },
      onRelease() { const p = cur(); if (p) p.held = null; } };
    this.G.interactables.push(this.pieceIt);
    this.coldFn = coldCabin(C, g, () => [this.lovA, this.haiA, this.swiA].map((P) => P.g.localToWorld(V(0, 1.62, 0.12))));
    this.addScene('aquarius', { group: g, bounds: 0.25, indoors: true, airless: true, amb: 0, fogFar: 9000,
      enter: () => { this.G.sky.set(200, -40); },
      update: (dt, t) => this.updateAquarius(dt, t) });
  }
  // a loose part goes on: it flies to the canister, and there it becomes its fitted self with a snap
  fitPart(p) { if (p.state !== 0) return; p.state = 1; p.k = 0; p.from = p.h.position.clone(); p.held = null; }
  snap(p, i) {
    const G = this.G, A = G.audio;
    p.state = 2; p.h.visible = false; p.part.fit.visible = true; p.part.pop = 1;
    click(G, null, 0.35);
    if (A.ctx) { const o = A.out(null, 0.5, 4);
      // tape tears and is pressed down; a hose pushes home; card and plastic rustle on
      if (i === 3) { A.noise(o, { type: 'bandpass', f: 2600, q: 1.2, peak: 0.5, a: 0.01, d: 0.32, f2: 900 }); A.noise(o, { type: 'lowpass', f: 300, peak: 0.5, a: 0.004, d: 0.08, t0: 0.34 }); }
      else if (i === 2) { A.tone(o, { type: 'sine', f: 220, f2: 90, peak: 0.5, a: 0.004, d: 0.12 }); A.noise(o, { type: 'lowpass', f: 500, peak: 0.5, a: 0.003, d: 0.1 }); }
      else A.noise(o, { type: 'bandpass', f: i ? 3400 : 1500, q: 0.8, peak: 0.4, a: 0.008, d: 0.2 });
      A.tone(o, { type: 'triangle', f: 660 + i * 110, peak: 0.16, a: 0.004, d: 0.3, t0: 0.05 }); }
    for (const h of G.player.hands || []) G.player.haptic(h, 0.7, 90);
  }
  updateAquarius(dt, t) {
    const s = this.s, C = this.Ca, MB = this.mbA, F = this.F;
    C.lights(true, 0.16);
    this.key.position.set(3, 4, -5); this.key.target.position.set(0, 1.4, 0); this.key.intensity = 0.25;
    // a flashlight on the work (someone holds it over your shoulder): the parts are the brightest things in the cabin
    this.workK = lerp(this.workK || 0, s.build || s.peg ? 1 : 0, Math.min(1, dt * 3));
    this.lamp.position.copy(C.group.localToWorld(V(0.05, 1.95, -0.05))); this.lamp.intensity = 1.5 * this.workK; this.lamp.distance = 2.4; this.lamp.color.setHex(0xfff2dc);
    this.coldFn(dt, t, 0.8);
    if (s.fallT != null) s.co2 = lerp(0.62, 0.15, clamp01((this.t - s.fallT) / (this.fast ? 0.5 : 6)));
    if ((this.gAcc = (this.gAcc || 0) + dt) > 0.1) { this.gAcc = 0; drawGauge(this.gTex.image.getContext('2d'), 256, 256, s.co2 * 15); this.gTex.needsUpdate = true; }
    this.warnL.userData.set('CO2 HIGH', '#d88010', s.warn && Math.sin(t * 6) > -0.3);
    // the square canister and the round one, side by side (the round one drifts off to the side once the building starts)
    this.pegK = lerp(this.pegK || 0, s.peg && !s.build ? 1 : 0, Math.min(1, dt * 2.5 * F));
    const hung = ease(this.hungK = clamp01((this.hungK || 0) + (s.work ? dt * F / 1.6 : -9)));
    MB.group.visible = !!(s.peg || s.build || s.work);
    MB.group.position.lerpVectors(BUILD, HUNG, hung).add(_v.set(-0.15 * this.pegK, Math.sin(t * 0.7) * 0.008, 0));
    MB.group.rotation.set(0.12 + Math.sin(t * 0.5) * 0.03, lerp(Math.sin(t * 0.35) * 0.3, -0.5, hung) + 0.5 * this.pegK, Math.sin(t * 0.4) * 0.03);
    MB.group.scale.setScalar(lerp(1, 0.8, hung));
    this.roundCan.visible = MB.group.visible;
    this.roundCan.position.lerpVectors(V(0.0, 2.02, -0.6), V(0.15, 1.47 + Math.sin(t * 0.6 + 1) * 0.008, -0.5), this.pegK);
    this.roundCan.rotation.set(0.12, t * 0.25, lerp(1.2, 0.0, this.pegK)); this.roundCan.scale.setScalar(lerp(0.75, 1, this.pegK));
    // the parts
    this.loose.forEach((p, i) => {
      const mine = s.build && i === s.step - 1;
      p.h.visible = !!s.build && p.state < 2; p.glow.material.opacity = 0;
      if (!s.build) { p.part.fit.visible = false; return; }
      if (p.state === 0) {
        if (p.held) { C.group.worldToLocal(_v.copy(p.held.pos)); p.h.position.lerp(_v, Math.min(1, dt * 18)); if (p.h.position.distanceTo(MB.group.position) < 0.17) this.fitPart(p); }
        else p.h.position.lerp(_v.copy(p.at).add(V(Math.sin(t * 0.6 + i) * 0.012, Math.sin(t * 0.5 + i * 2) * 0.012, 0)), Math.min(1, dt * 4));
        p.h.rotation.set(Math.sin(t * 0.4 + i) * 0.14, Math.sin(t * 0.3 + i * 1.7) * 0.5, Math.sin(t * 0.33 + i) * 0.1); p.h.scale.setScalar(1);
        if (mine) { p.glow.position.copy(p.h.position); p.glow.material.opacity = 0.32 + 0.22 * Math.sin(t * 5); }
      } else if (p.state === 1) {
        p.k = Math.min(1, p.k + dt * F / 0.55); const k = ease(p.k);
        p.h.position.lerpVectors(p.from, MB.group.position, k).add(_v.set(0, Math.sin(Math.PI * k) * 0.05, 0)); p.h.rotation.y += dt * 6; p.h.scale.setScalar(1 - 0.45 * k);
        if (p.k >= 1) this.snap(p, i);
      }
      // the fitted part pops on: a little big, then home
      if (p.part.pop > 0) { p.part.pop = Math.max(0, p.part.pop - dt * 4); p.part.fit.scale.setScalar(1 + 0.16 * p.part.pop * p.part.pop); }
    });
    // working: air streaming into the mailbox's open end
    this.flow.visible = !!s.work && this.hungK > 0.6;
    if (this.flow.visible) { const U = this.flow.userData, c = MB.group.position, up = _v.set(0, 1, 0).applyEuler(MB.group.rotation).clone();
      this.flowP.forEach((q, i) => { q.k = (q.k + dt * 0.7) % 1; const d = (1 - q.k) * 0.32 + 0.055, w = q.r * (1 - q.k * 0.7) * 1.4;
        U.pos.set([c.x - up.x * d + Math.cos(q.a + q.k * 3) * w, c.y - up.y * d + Math.sin(q.a * 1.7) * w * 0.4, c.z - up.z * d + Math.sin(q.a + q.k * 3) * w], i * 3);
        const b = Math.sin(Math.PI * q.k) * 0.5; U.col.set([b * 0.6, b * 0.85, b], i * 3); U.size[i] = 0.02; });
      U.commit(); }
    const building = s.build && s.step <= this.loose.length && !s.work;
    this.swiA.pose = building ? 'work' : s.swiTalk ? 'talk' : 'idle'; this.haiA.pose = building ? 'work' : 'idle';
    this.swiA.look = this.haiA.look = MB.group.getWorldPosition(new THREE.Vector3());
    this.lovA.look = s.warn || s.work ? this.gaugeG.getWorldPosition(new THREE.Vector3()) : s.peg || s.build ? this.swiA.look : V(0, 1.4, -0.6); this.lovA.pose = 'idle';
  }

  // ---------- Houston: the table ----------
  buildTable() {
    const B = backRoom(this, 'table', this.board), g = B.g, TOP = B.table;
    // Smylie behind the table, by the spot where the mailbox gets built; one of his team behind the box, hands on it
    this.smylie = person(g, 'ed_smylie', V(0.3, 0, -1.12), 0);
    this.eng = [['eng_white_shirt', -0.62, -1.1, 0], ['eng_blue_shirt', 1.35, -1.15, -0.35], ['eng_black', -1.95, -0.1, 1.5], ['eng_white_shirt', 2.0, 0.5, Math.PI + 0.9]].map(([w, x, z, yaw]) => person(g, w, V(x, 0, z), yaw));
    this.people.push(this.smylie, ...this.eng);
    // the box: it tips over about its bottom edge, toward +x, and ends lying on its side ON the table, its
    // open top facing along the table, one flap flat on the table top
    const BX = -0.62, BZ = -0.45, W = 0.46;
    const piv = this.boxPiv = new THREE.Group(); piv.position.set(BX + W / 2, TOP, BZ); g.add(piv);
    const box = prop('box'); box.position.set(-W / 2, 0, 0); piv.add(box);
    this.boxHands = [-1, 1].map((sx) => { const o = new THREE.Object3D(); o.position.set(-W / 2 + sx * 0.15, 0.29, -0.18); piv.add(o); return o; });
    // everything in it. Each thing: where it lies packed in the box, and where it comes to rest on the table top
    // (laid out by hand so that nothing touches anything else; y is the height of its own origin above the table)
    const r = rng(9), stuff = [];
    const put = (name, x, z, yaw, { y = 0, rx = 0, use = -1 } = {}) => {
      const m = prop(name); m.rotation.order = 'YXZ'; g.add(m);
      stuff.push({ m, rest: V(x, TOP + y, z), yaw, rx, use, pack: V(-W / 2 + (r() - 0.5) * 0.2, 0.05 + r() * 0.18, (r() - 0.5) * 0.14), spin: V(r() * 2 - 1, r() * 4 - 2, r() * 2 - 1), d: stuff.length });
      return m;
    };
    this.cans = put('lioh', 0.25, -0.58, 0.25, { y: 0.0635 });            // the one the mailbox is built on
    put('tape_roll', 0.56, -0.62, 0.8, { use: 3 });
    put('bag_flat', 0.86, -0.6, 0.1);
    put('hose_coil', 0.4, -0.3, 0.05, { use: 2 });
    put('fp_cover', 0.9, -0.29, 0.2, { use: 0 });
    put('lioh', 0.2, 0.0, 0.5, { y: 0.092, rx: Math.PI / 2 });           // a second canister, on its side
    put('bag_flat', 0.5, -0.02, Math.PI / 2, { use: 1 });
    put('fp_cover', 0.8, 0.02, -0.25);
    put('hose_coil', 0.5, 0.265, 0.08);
    put('sock', 0.98, 0.3, 0);
    this.stuff = stuff;
    // the mailbox, built on that canister
    const MB = this.mbT = mailbox(); MB.base.visible = false; MB.group.position.set(0.25, TOP + 0.0635, -0.58); MB.group.rotation.y = 0.25; g.add(MB.group);
    const _m = new THREE.Matrix4();
    this.scenes.table.update = (dt, t) => {
      const s = this.s;
      // the tip: over it goes, a small bounce as its side meets the table
      this.tipK = s.tip ? clamp01((this.tipK || 0) + dt * this.F / 1.5) : 0;
      const k = this.tipK, a = k < 0.7 ? ease(k / 0.7) * Math.PI / 2 : Math.PI / 2 - Math.abs(Math.sin((k - 0.7) / 0.3 * Math.PI * 2)) * 0.1 * (1 - k) / 0.3;
      piv.rotation.z = -a; piv.updateMatrix(); _m.copy(piv.matrix);
      // the things: packed in the box until it is nearly over, then out of its mouth one after another, a low hop
      // and a slide to where they settle
      stuff.forEach((q) => {
        const kk = clamp01((k - 0.42 - q.d * 0.028) / 0.4), e = ease(kk);
        _v.copy(q.pack).applyMatrix4(_m);
        q.m.position.lerpVectors(_v, q.rest, e); q.m.position.y += Math.sin(Math.PI * kk) * 0.07 * (1 - kk);
        q.m.rotation.set(q.rx + q.spin.x * (1 - e) * 1.2, q.yaw + q.spin.y * (1 - e), q.spin.z * (1 - e) * 1.2 - a * (1 - e));
        q.m.visible = !(s.built && q.use >= 0 && this.mbK > (q.use + 0.5) / 5);
      });
      // the mailbox goes together on the first canister, a part at a time; what is used leaves the table
      this.mbK = s.built ? clamp01((this.mbK || 0) + dt * this.F / 7) : 0;
      MB.parts.forEach((p, i) => { const on = this.mbK > (i + 0.5) / 5; if (on && !p.fit.visible) p.pop = 1; p.fit.visible = on; if (p.pop > 0) { p.pop = Math.max(0, p.pop - dt * 4); p.fit.scale.setScalar(1 + 0.15 * p.pop * p.pop); } });
      const E0 = this.eng[0];
      if (!E0.ik) E0.ik = { LeftHand: { to: this.boxHands[0], ease: 8, k: 0 }, RightHand: { to: this.boxHands[1], ease: 8, k: 0 } };
      E0.ik.LeftHand.k = E0.ik.RightHand.k = k > 0 && k < 0.78 ? 1 : 0; E0.pose = 'idle';
      this.smylie.pose = s.smTalk ? 'talk' : s.built && this.mbK < 1 ? 'work' : 'idle'; this.smylie.look = s.smTalk ? V(0, 1.6, 1.8) : V(0.25, 0.85, -0.58);
      this.eng.forEach((P, i) => { if (i) P.pose = s.built && i === 1 ? 'point' : 'idle'; P.pointAt?.set(0.25, 0.9, -0.58); P.look = k < 1 && !s.built ? V(-0.4, 0.95, -0.45) : V(0.3, 0.85, -0.5); });
    };
  }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast, B = this.board;
    Object.assign(s, { co2: 0.3, warn: 0, tip: 0, build: 0, step: 0, built: 0, peg: 0, work: 0, swiTalk: 0, smTalk: 0, fallT: null }); this.tipK = 0; this.mbK = 0; this.hungK = 0;
    this.loose.forEach((p) => { p.state = 0; p.k = 0; p.held = null; p.h.position.copy(p.at); p.part.fit.visible = false; });
    // 1. The air
    await this.go(D, 'aquarius', 0, 0.1, { x: 0, z: 0 });
    s.guide = [0.75, 1.75, -0.45];
    const l1 = D.sayAsync('ch33_01');
    await D.cue('Problem nine'); B.card(8);
    const t0 = this.t;
    await D.until(() => { s.co2 = lerp(0.3, 0.62, clamp01((this.t - t0) / (fast ? 1 : 8))); if (s.co2 > 0.5 && !s.warn) { s.warn = 1; beep(G, null, 0.08, 1400); } return this.t - t0 > (fast ? 1 : 8); });
    await l1;
    // the square canister and the round one, side by side in front of you
    s.peg = 1; s.guide = [0.5, 1.95, -0.5];
    await D.say('ch33_02');
    await D.wait(fast ? 0.2 : 1.2);
    // 2. Houston: the table (the music starts)
    await this.go(D, 'table', 0, 0.8, { x: 0, z: 1.8 });
    s.peg = 0;
    s.guide = [-1.6, 2.4, -1.5];
    const l3 = D.sayAsync('ch33_03');
    await D.cue('tip a box'); s.tip = 1; click(G, null, 0.2);
    if (!fast) { await D.wait(0.9); const A = G.audio; if (A.ctx) { const o = A.out(null, 0.5, 4); A.noise(o, { type: 'lowpass', f: 260, peak: 0.6, a: 0.004, d: 0.22 }); for (let i = 0; i < 9; i++) A.noise(o, { type: 'bandpass', f: 900 + Math.random() * 2400, q: 1.5, peak: 0.16, a: 0.003, d: 0.07, t0: 0.12 + i * 0.09 + Math.random() * 0.05 }); } }
    await l3;
    s.smTalk = 1; await D.say('ch33_04'); s.smTalk = 0;
    s.built = 1;
    await D.say('ch33_05');
    await D.until(() => this.mbK >= 1, fast ? 2 : 8);
    await D.wait(fast ? 0.3 : 2);
    // 3. Building it in Aquarius
    await this.go(D, 'aquarius', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.6, 2.0, -0.5];
    s.build = 1; s.step = 0;
    if (!D.kids) await D.say('ch33_06');
    const l7 = D.sayAsync('ch33_07');
    for (let i = 0; i < this.loose.length; i++) {
      const p = this.loose[i]; s.step = i + 1; s.want = 'piece';
      if (!D.kids) D.hint(G.mode === 'desktop' ? `Click ${p.name}` : `Reach out, grip ${p.name} and bring it to the canister (or touch it)`, 9);
      // (Kids, and an Adult who waits too long: it goes on by itself)
      await D.auto(() => p.state > 0, () => this.fitPart(p), { after: fast ? 0.3 : 1.8, timeout: fast ? 1 : 22 });
      if (p.state === 0) this.fitPart(p);
      await D.until(() => p.state === 2, 4);
      s.want = null; G.ui.showHint('');
      await D.wait(fast ? 0.2 : 0.9);
    }
    s.step = this.loose.length + 1;
    await l7;
    // hung by the gauge and switched in: the air goes through it
    s.work = 1; s.guide = [0.7, 1.95, -0.5]; hiss(G, null, 0.06, fast ? 1 : 7);
    const l8 = D.sayAsync('ch33_08');
    await D.cue('warning light goes out'); s.warn = 0; beep(G, null, 0.06, 880, 0.2);
    s.fallT = this.t;
    await cueNth(D, 'ch33_08', 'Tick'); B.tick(8);
    await l8;
    await D.wait(fast ? 0.5 : 4);
  }
}
