// Era 3, Apollo 13 part 3 (n 32): The Lifeboat. 14-15 April 1970.
//
// 1. Outside: the two ships, Aquarius in front, and the Moon ahead. They're off the path home
//    (problem 5): Aquarius's landing engine fires for thirty seconds. Tick.
// 2. In Aquarius: glittering bits of wreckage drifting off the Service Module look just like stars (problem 6).
//    Houston: "Give them the Sun." Aquarius is turned, thruster pulse by thruster pulse, until the Sun sits in the
//    middle of the sight in the commander's window (Adults fly it the whole way: the right stick, or grip the
//    hand controller and move it; let go and the Sun drifts off again. Kids watch it flown). Tick.
// 3. The far side of the Moon, close below: the farthest people have ever been (the music starts).
//    Lovell at the window: "The Moon I was supposed to walk on."
// 4. A longer burn to get home sooner (problem 7). Tick.
// 5. The cold: everything switched off, frost and drops on the windows, breath in the air
//    (problem 8). "Hey, Jim. I can see my breath in here." Tick.
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { yawTo } from '../era3/base.js';
import { person } from '../era3/folk.js';
import { loadAll, copy } from '../era3/craft.js';
import { cabin, dressCabin } from '../era3/cabin.js';
import { envMap, flameMesh, cabinRumble, click } from '../era3/fx.js';
import { earthSpace, spaceSun, moonGlobe } from '../era3/worlds.js';
import { Apollo13, LM_CARD, mcc13, MCC_SPOT, drawData, cueNth, docked, coldCabin, orbitGround } from '../era3/a13.js';
import { glowSprite, glowPoints } from '../wow/fx.js';
import { canvasTex, lerp } from '../util.js';
import { rng } from '../shapes.js';

const M = await loadAll(['craft/apollo_csm', 'craft/lm_ascent', 'craft/lm_descent', 'craft/mission_control']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0);
const _to = new THREE.Vector3(), _e = new THREE.Euler();
// where the problem list's clipboard hangs in Aquarius: low on the front wall, under the left window (as in parts 2 and 4)
const D2R = Math.PI / 180;

// The sight in the commander's window: the lander's alignment telescope reticle (crosshair, the spiral and the radial
// line used to measure a star's place), with rings at 2, 5 and 10 degrees: the Sun has to sit inside the 2 degree ring.
// R: pixels per degree
function drawReticle(c, w, h, on) {
  c.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2, R = (w / 2 - 8) / 10, col = on ? 'rgba(120,255,150,0.95)' : 'rgba(255,176,64,0.95)';
  c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
  c.lineWidth = 3; c.beginPath(); c.moveTo(cx, 8); c.lineTo(cx, cy - R * 0.7); c.moveTo(cx, cy + R * 0.7); c.lineTo(cx, h - 8); c.moveTo(8, cy); c.lineTo(cx - R * 0.7, cy); c.moveTo(cx + R * 0.7, cy); c.lineTo(w - 8, cy); c.stroke();
  for (const [deg, lw] of [[2, 4], [5, 2], [10, 2.5]]) { c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, R * deg, 0, 7); c.stroke(); }
  c.lineWidth = 1.6; for (let a = 0; a < 360; a += 10) { const r0 = R * (a % 30 ? 9.5 : 9.1), ca = Math.cos(a * D2R), sa = Math.sin(a * D2R); c.beginPath(); c.moveTo(cx + ca * r0, cy + sa * r0); c.lineTo(cx + ca * R * 10, cy + sa * R * 10); c.stroke(); }
  // the spiral and the pair of radial lines
  c.lineWidth = 1.5; c.globalAlpha = 0.55; c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, r = R * 10 * i / 120; if (i) c.lineTo(cx + Math.cos(a) * r, cy - Math.sin(a) * r); else c.moveTo(cx, cy); } c.stroke();
  c.beginPath(); c.moveTo(cx + 6, cy - R * 0.25); c.lineTo(cx + R * 10 * 0.71, cy - R * 10 * 0.71 - 4); c.moveTo(cx + R * 0.25, cy - 6); c.lineTo(cx + R * 10 * 0.71 + 4, cy - R * 10 * 0.71); c.stroke();
  c.globalAlpha = 1; c.font = `bold ${R * 1.1 | 0}px sans-serif`; c.textAlign = 'left'; c.fillText('5', cx + R * 5 + 4, cy - 5); c.fillText('10', cx + R * 8.2, cy - 5);
}
function drawOff(c, w, h, deg, on, who) {
  c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(8,10,12,0.82)'; c.fillRect(0, 0, w, h); c.strokeStyle = on ? '#78ff96' : '#ffb040'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
  c.fillStyle = on ? '#78ff96' : '#ffb040'; c.textAlign = 'center'; c.font = `bold ${h * 0.44 | 0}px sans-serif`;
  c.fillText(on ? 'SUN IN THE SIGHT' : `SUN ${deg.toFixed(0)}° OFF`, w / 2, h * 0.5);
  c.font = `${h * 0.26 | 0}px sans-serif`; c.fillStyle = '#e8e4d8'; c.fillText(on ? 'hold her steady' : who, w / 2, h * 0.86);
}

// the docked ships with Aquarius's landing engine ready to fire (its bell faces forward, up the stack)
function shipWithEngine(env) {
  const D = docked(M, env, { damaged: true });
  const f = flameMesh(9, 1.6, 'hyper'); f.position.y = -0.4; D.lm.add(f); f.userData.set(0, 0); D.dps = f;
  return D;
}

export default class A13Lifeboat extends Apollo13 {
  constructor(G) {
    super(G, 32);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { burn: 0, sun: 0, moonOut: 0, cold: 0, flecks: 0, fly: 0 });
    this.buildOutside(); this.buildAquarius(); this.buildMCC(); this.buildFarSide();
  }

  // ---------- Outside, the Moon ahead ----------
  buildOutside() {
    const g = new THREE.Group();
    const SP = this.SPo = earthSpace(this.G, { earthR: 9 });
    SP.earth.position.set(-200, 30, 320); SP.sunDir.set(0.6, 0.3, 0.5).normalize();
    this.sunO = spaceSun(50); SP.group.add(this.sunO);
    this.moonO = moonGlobe(150, { relief: 1.0 }); this.moonO.position.set(160, 40, -900); g.add(this.moonO);
    const D = this.dk = shipWithEngine(envMap('space'));
    D.group.rotation.set(0, 0.5, -Math.PI / 2 + 0.05); D.group.position.set(-6, 0.2, -28); g.add(D.group);
    // wreckage: a few small sunlit flecks of foil and ice tumbling slowly away from the blown-out bay. They are only
    // ever by the Service Module, they are left behind when the engine fires, and they are gone on the later visit.
    this.flecks = glowPoints(46, { sizeScale: 260 }); g.add(this.flecks);
    { const r = rng(19); this.fleckP = Array.from({ length: 46 }, () => ({ o: V((r() - 0.5) * 3.2, (r() - 0.5) * 5.5, 0.6 + r() * r() * 7), v: V((r() - 0.5) * 0.05, (r() - 0.5) * 0.05, 0.03 + r() * 0.08), ph: r() * 6.28, sp: 1.5 + r() * 5, sz: 0.5 + r() })); }
    this.fleckAt = new THREE.Vector3(); this.fleckK = 0;
    const _m = new THREE.Matrix4(), _f = new THREE.Vector3();
    this.addScene('outside', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      enter: () => { this.fleckT = 0; D.group.position.x = -6; D.group.updateMatrixWorld(true); _m.copy(D.bay.matrixWorld); this.fleckM = _m.clone(); },
      update: (dt, t) => {
        const s = this.s;
        // the flecks: they keep the place (and the slow drift) they had before the burn; the ships pull away from them
        { const U = this.flecks.userData; this.fleckK = Math.max(0, Math.min(1, this.fleckK + (s.flecks ? dt : -dt * 0.5))); this.flecks.visible = this.fleckK > 0.01; this.fleckT = (this.fleckT || 0) + dt;
          if (this.flecks.visible && this.fleckM) this.fleckP.forEach((q, i) => { _f.copy(q.o).addScaledVector(q.v, this.fleckT).applyMatrix4(this.fleckM); g.worldToLocal(_f);
            const tw = (0.1 + 0.9 * Math.pow(0.5 + 0.5 * Math.sin(t * q.sp + q.ph), 10)) * this.fleckK; U.pos.set([_f.x, _f.y, _f.z], i * 3); U.col.set([tw, tw * 0.95, tw * 0.85], i * 3); U.size[i] = q.sz * 0.28; });
          U.commit(); }
        SP.atmoU.sun.value.copy(SP.sunDir); this.sunO.position.copy(SP.sunDir).multiplyScalar(1400).add(EYE); this.moonO.userData.setSun(SP.sunDir);
        this.key.position.copy(SP.sunDir).multiplyScalar(80); this.key.target.position.copy(D.group.position); this.key.intensity = 2.3;
        D.dps.userData.set(s.burn ? 0.85 + 0.15 * Math.sin(t * 31) : 0, t);
        this.flameLight.position.copy(D.lm.getWorldPosition(new THREE.Vector3())).add(V(4, 0, 2)); this.flameLight.intensity = s.burn ? 8 : 0; this.flameLight.distance = 30; this.flameLight.color.setHex(0xffc890);
        this.bK = (this.bK || 0) + (s.burn ? dt * this.F : 0);
        D.group.position.x = -6 - this.bK * this.bK * 0.01; D.group.rotation.x = Math.sin(t * 0.2) * 0.04;
      } });
  }

  // ---------- In Aquarius ----------
  buildAquarius() {
    const g = new THREE.Group();
    const C = this.Ca = cabin('lm'); g.add(C.group);
    dressCabin(C);
    this.lovA = person(C.group, 'lovell', C.crew[0].pos.clone(), Math.PI - 0.25);   // (PI = facing the windows; a little toward the middle)
    this.haiA = person(C.group, 'haise', C.crew[1].pos.clone(), Math.PI + 0.25);
    this.swiA = person(C.group, 'swigert', V(0.1, 0.7, 0.5), Math.PI);
    this.people.push(this.lovA, this.haiA, this.swiA);
    // The view out. Everything outside (the Sun, the wreckage) hangs in one group that turns about your eyes as
    // Aquarius is turned: `aim` is how far the Sun is from the middle of the sight, in radians (x right, y up).
    const wl = C.windows.find((w) => w.name === 'left'), wdir = wl.local.clone().normalize();
    this.wdir = wdir;
    const wR = wdir.clone().cross(V(0, 1, 0)).normalize(), wU = wR.clone().cross(wdir).normalize();
    this.aim = { x: -0.15, y: 0.13, vx: 0, vy: 0 }; this.inp = { x: 0, y: 0 };
    const out = this.outA = new THREE.Group(); out.position.copy(EYE); g.add(out);
    // wreckage: small sunlit flecks drifting out from the Service Module (it is above and behind this window), tumbling,
    // so each glints now and then like a star. A thin stream of them across the top of the view, not a snowfall.
    this.debris = glowPoints(64, { sizeScale: 260 }); out.add(this.debris);
    { const r = rng(7); this.deb = Array.from({ length: 64 }, () => { const d = 9 + r() * 22, p = wdir.clone().multiplyScalar(d).addScaledVector(wR, (r() - 0.5) * d * 0.9).addScaledVector(wU, (0.05 + r() * 0.5) * d * 0.55);
      return { p, v: V((r() - 0.5) * 0.12, -0.03 - r() * 0.1, (r() - 0.5) * 0.08), s: 0.5 + r(), ph: r() * 6.28, sp: 1.2 + r() * 5 }; }); }
    this.debK = 0;
    this.sunA = spaceSun(95); out.add(this.sunA); this.sunA.position.copy(wdir).multiplyScalar(1300);
    // the sight: the telescope's reticle on the glass of the commander's window, and under it how far off the Sun is
    const Lr = wl.local.length() - 0.04; this.Lr = Lr;
    this.retTex = canvasTex(512, 512, (c, w, h) => drawReticle(c, w, h, false));
    this.reticle = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: this.retTex, toneMapped: false }));
    // (its outer ring is 10 degrees: sized so a degree on it is a degree of sky)
    this.reticle.scale.setScalar(2 * Lr * Math.tan(10 * D2R) * 512 / 496);
    this.reticle.position.copy(wdir).multiplyScalar(Lr).add(EYE); this.reticle.lookAt(EYE); this.reticle.renderOrder = 6; C.group.add(this.reticle);
    this.offTex = canvasTex(512, 128, (c, w, h) => drawOff(c, w, h, 12, false, ''));
    this.offPl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), new THREE.MeshBasicMaterial({ map: this.offTex, transparent: true, toneMapped: false, depthWrite: false }));
    this.offPl.position.copy(wdir).multiplyScalar(Lr - 0.02).addScaledVector(wU, -Lr * Math.tan(10 * D2R) - 0.045).add(EYE); this.offPl.lookAt(EYE); this.offPl.renderOrder = 7; this.offPl.visible = false; C.group.add(this.offPl);
    // the hand controller by your right hand: grip it and move your hand to steer (or use the right stick)
    const self = this, _hp = new THREE.Vector3();
    const stickAt = (o) => (C.handController ? C.handController.getWorldPosition(o) : o.copy(C.group.localToWorld(V(0.32, 0.98, -0.32))));
    this.sunIt = { hint: 'Grip the hand controller and move your hand toward the Sun', deskHint: '',
      get disabled() { return !self.s.fly || self.sunLocked; },
      reach(p) { return Math.max(0, p.distanceTo(stickAt(_hp)) - 0.14); },
      onGrab(h) { self.grab = { h, p0: h.pos.clone() }; }, onRelease() { self.grab = null; } };
    this.G.interactables.push(this.sunIt);
    this.hcGlow = glowSprite(0x80c0ff, 0.25, 0); C.group.add(this.hcGlow);
    this.board.cueCard(C, 'aquarius', LM_CARD);
    // the far side below, out of the windows
    this.fsA = moonGlobe(900, { relief: 1.0 }); this.fsA.position.set(0, -700, -1300); this.fsA.userData.setSun(V(0.8, 0.35, 0.3)); g.add(this.fsA);
    this.coldFn = coldCabin(C, g, () => [this.lovA, this.haiA, this.swiA].map((P) => P.g.localToWorld(V(0, 1.62, 0.12))));
    this.addScene('aquarius', { group: g, bounds: 0.25, indoors: true, airless: true, amb: 0, fogFar: 9000,
      enter: () => { this.G.sky.set(200, -40); },
      exit: () => this.freeze(false), dispose: () => this.freeze(false),
      update: (dt, t) => {
        const s = this.s;
        const lit = lerp(0.85, 0.12, ease(s.cold));
        C.lights(true, lit);
        // the Sun in the sight: Aquarius is flown (see flySun) and everything outside turns about your eyes
        if (s.fly && !this.sunLocked) this.flyStep(dt, t);
        { const A = this.aim, to = _to.copy(wdir).addScaledVector(wR, A.x).addScaledVector(wU, A.y).normalize(); out.quaternion.setFromUnitVectors(wdir, to); }
        this.sunA.visible = !s.moonOut && !s.cold; this.reticle.visible = this.sunA.visible; this.offPl.visible = this.sunA.visible && (!!s.fly || !!this.sunLocked);
        this.key.position.copy(this.sunA.getWorldPosition(_to)).sub(EYE).normalize().multiplyScalar(30); this.key.target.position.set(0, 1.4, 0); this.key.intensity = this.sunA.visible ? 0.8 : 0.15;
        { const deg = Math.hypot(this.aim.x, this.aim.y) / D2R, key = (this.sunLocked ? 'L' : '') + Math.round(deg) + (this.auto ? 'a' : 'm');
          if (key !== this.offKey) { this.offKey = key; drawOff(this.offTex.image.getContext('2d'), 512, 128, deg, !!this.sunLocked, this.auto ? 'Lovell is flying' : 'steer toward the Sun'); this.offTex.needsUpdate = true;
            if (!!this.sunLocked !== this.retOn) { this.retOn = !!this.sunLocked; drawReticle(this.retTex.image.getContext('2d'), 512, 512, this.retOn); this.retTex.needsUpdate = true; } } }
        // the glittering wreckage: fades in and out, never there with the Moon in the window
        this.debK = Math.max(0, Math.min(1, this.debK + (s.debris && !s.moonOut ? dt * 0.8 : -dt * 0.6)));
        const U = this.debris.userData; this.debris.visible = this.debK > 0.01 && !s.moonOut;
        if (this.debris.visible) { this.deb.forEach((d, i) => { d.p.addScaledVector(d.v, dt); const tw = (0.08 + 0.92 * Math.pow(0.5 + 0.5 * Math.sin(t * d.sp + d.ph), 8)) * this.debK; U.pos.set([d.p.x, d.p.y, d.p.z], i * 3); U.col.set([tw, tw * 0.96, tw * 0.88], i * 3); U.size[i] = d.s * 0.22; });
          U.commit(); }
        // the hand controller leans the way she is being turned, and glows while it is yours to fly
        if (C.handController) { const hc = C.handController; if (!this.stickQ0) this.stickQ0 = hc.quaternion.clone(); hc.quaternion.setFromEuler(_e.set(-this.inp.y * 0.34, 0, -this.inp.x * 0.34)).multiply(this.stickQ0);
          this.hcGlow.position.copy(C.group.worldToLocal(hc.getWorldPosition(_to))).add(V(0, 0.08, 0)); this.hcGlow.material.opacity = s.fly && !this.sunLocked && !this.auto && !this.mine ? 0.5 + 0.4 * Math.sin(t * 6) : 0; }
        this.fsA.visible = !!s.moonOut; this.fsA.rotation.x += dt * this.F * 0.004;
        this.coldFn(dt, t, s.cold);
        this.lovA.look = s.moonOut ? C.group.localToWorld(wl.local.clone().add(EYE).multiplyScalar(1)) : V(-0.3, 1.5, -0.8);
        this.lovA.pose = s.lovTalk ? 'talk' : 'idle'; this.haiA.pose = s.haiTalk ? 'talk' : s.cold ? 'hold' : 'idle'; this.swiA.pose = s.cold ? 'hold' : 'idle';
        this.swiA.g.position.y = 0.7 + Math.sin(t * 0.5) * 0.03;
      } });
  }

  // ---------- Flying Aquarius until the Sun is in the sight ----------
  // What the sticks ask for, each -1..1: x turn right, y turn up. Steer TOWARD the Sun and it comes to the middle.
  // Adults: the right thumbstick (either stick works), or grip the hand controller and move the hand; W A S D on a
  // desktop. Kids, and an Adult who leaves it alone too long, watch Lovell fly it (this.auto).
  flyInput(dt) {
    const G = this.G, pl = G.player, I = this.inp, A = this.aim; let x = 0, y = 0;
    if (!this.auto) {
      if (G.mode === 'vr') {
        for (const h of pl.hands || []) { const ax = h.src && h.gp ? h.gp.axes : null; if (!ax) continue; x += ax.length >= 4 ? ax[2] : ax[0] || 0; y -= ax.length >= 4 ? ax[3] : ax[1] || 0; }
        if (this.grab) { const d = _to.copy(this.grab.h.pos).sub(this.grab.p0); x += d.x / 0.06; y += (d.y - d.z * 0.6) / 0.06; }
        if (!G.paused) { pl.frozen = true; this.froze = true; }   // (the sticks fly Aquarius now: they do not turn you)
      } else { const k = pl.keys || {}; x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); }
      const dz = (v) => (Math.abs(v) < 0.18 ? 0 : (Math.max(-1, Math.min(1, v)) - Math.sign(v) * 0.18) / 0.82);
      x = dz(x); y = dz(y);
      if (x || y) { this.idleT = 0; if (!this.mine) { this.mine = true; G.audio.chime?.(null, 0.3); } } else this.idleT = (this.idleT || 0) + dt;
    } else {
      // Lovell: short firm pushes toward the Sun, easing off as it comes in
      const d = Math.hypot(A.x, A.y) || 1e-6, want = Math.max(0.3, Math.min(0.9, d / 0.1));
      x = (A.x / d) * want; y = (A.y / d) * want;
      if (d < 0.012) x = y = 0;
    }
    I.x += (x - I.x) * Math.min(1, dt * 10); I.y += (y - I.y) * Math.min(1, dt * 10);
    return I;
  }
  flyStep(dt, t) {
    const A = this.aim, I = this.flyInput(dt), F = this.F, RATE = 0.05;
    // turning toward the Sun brings it to the middle; hands off, what is left of the venting pushes her slowly off again
    // (the same way it pushed her before: up and to the left, where the Sun starts)
    const on = Math.abs(I.x) > 0.05 || Math.abs(I.y) > 0.05, tx = -I.x * RATE + (on ? 0 : -0.009), ty = -I.y * RATE + (on ? 0 : 0.007);
    A.vx += (tx - A.vx) * Math.min(1, dt * 2.2 * F); A.vy += (ty - A.vy) * Math.min(1, dt * 2.2 * F);
    A.x = Math.max(-0.27, Math.min(0.27, A.x + A.vx * dt * F)); A.y = Math.max(-0.2, Math.min(0.2, A.y + A.vy * dt * F));
    // each thruster pulse: a short hiss through the hull, a knock you can feel
    this.pulseT = (this.pulseT || 0) - dt;
    if (on && this.pulseT <= 0) { const k = Math.min(1, Math.hypot(I.x, I.y)); this.pulseT = 0.34 - 0.16 * k;
      { const A = this.G.audio; if (A.ctx) { const o = A.out(null, 0.5, 4); A.noise(o, { type: 'bandpass', f: 1700, q: 0.6, peak: 0.22 + 0.2 * k, a: 0.004, d: 0.14 }); A.noise(o, { type: 'lowpass', f: 160, peak: 0.5, a: 0.003, d: 0.1 }); A.tone(o, { type: 'sine', f: 62, f2: 40, peak: 0.3, a: 0.003, d: 0.09 }); } }
      this.shake(0.0035 + 0.003 * k, 0.18); for (const h of this.G.player.hands || []) this.G.player.haptic(h, 0.35 + 0.4 * k, 70); }
    // in the 2 degree ring and nearly still, for a second and a half: she is lined up
    const d = Math.hypot(A.x, A.y);
    this.holdT = d < 2 * D2R ? (this.holdT || 0) + dt * F : 0;
    if (this.holdT > 1.5) { this.sunLocked = true; A.vx = A.vy = 0; this.inp.x = this.inp.y = 0; this.freeze(false); }
  }
  freeze(on) { if (!on && this.froze) { this.froze = false; if (!this.G.paused) this.G.player.frozen = false; } this.grab = null; }
  async flySun(D) {
    const G = this.G, s = this.s, fast = this.fast;
    this.sunLocked = false; this.holdT = 0; this.mine = false; this.idleT = 0; this.auto = !!D.kids || fast; s.fly = 1;
    if (!D.kids) D.hint(G.mode === 'desktop' ? 'Fly Aquarius: hold W A S D to turn her toward the Sun until it sits in the middle of the sight. Let go and it drifts away'
      : 'Fly Aquarius: push the RIGHT stick toward the Sun (or grip the hand controller by your right hand and move it) and hold until the Sun sits in the middle of the sight. Let go and it drifts away', 14);
    const t0 = G.t; let nudged = false;
    await D.until(() => {
      // an Adult who leaves it alone is reminded once, and after that Lovell flies it (the story never sticks here)
      if (!this.auto && !this.mine && !nudged && G.t - t0 > 16) { nudged = true; D.hint(G.mode === 'desktop' ? 'Hold W A S D to steer toward the Sun' : 'Push the RIGHT stick toward the Sun and hold it', 8); }
      if (!this.auto && ((!this.mine && G.t - t0 > 30) || this.idleT > 25 || G.t - t0 > 120)) this.auto = true;
      return this.sunLocked;
    });
    s.fly = 0; this.freeze(false); G.ui.showHint('');
    G.audio.chime?.(null, 0.4); for (const h of G.player.hands || []) G.player.haptic(h, 0.6, 160);
  }

  // ---------- Mission Control ----------
  buildMCC() {
    const R = this.R = mcc13(this, M, 'mcc', { screen: (c, w, h, t) => drawData(c, w, h, t, { title: 'GUIDANCE   LM', rows: ['SUN CHECK', 'PITCH', 'YAW', 'ROLL', 'DPS BURN', 'DELTA V', 'PERICYNTHION', 'ENTRY ANGLE'], seed: 11 }) });
    this.scenes.mcc.update = ((up) => (dt, t) => { up(dt, t); R.kranz.pose = this.s.kranzTalk ? 'talk' : 'idle'; R.kranz.look = V(-2, 1.4, 3); })(this.scenes.mcc.update);
  }

  // ---------- The far side ----------
  buildFarSide() {
    const g = new THREE.Group();
    const fs = this.fs = orbitGround(83, 3000, 230); g.add(fs);
    const D = this.dkF = shipWithEngine(envMap('space'));
    D.group.rotation.set(0.15, 0.3, -Math.PI / 2 + 0.25); D.group.position.set(-3, 0.4, -20); g.add(D.group);
    this.addScene('farside', { group: g, bounds: 0.4, amb: 0, fogFar: 9000, airless: true,
      enter: () => { this.G.sky.set(200, -70); },
      update: (dt, t) => {
        fs.userData.slide(dt * this.F, 16);
        this.key.position.set(-60, 25, -30); this.key.target.position.set(0, -200, -400); this.key.intensity = 2.4;   // a low Sun: long shadows across the craters
        D.group.position.x = -3 + Math.sin(t * 0.1) * 0.5;
      } });
  }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast, B = this.board;
    Object.assign(s, { burn: 0, sun: 0, moonOut: 0, cold: 0, debris: 0, flecks: 1, fly: 0, lovTalk: 0, haiTalk: 0, kranzTalk: 0 }); this.sK = 0; this.bK = 0;
    Object.assign(this.aim, { x: -0.15, y: 0.13, vx: 0, vy: 0 }); this.sunLocked = false; this.auto = false; this.fleckK = 1;
    // 1. Off the path home: the landing engine fires
    await this.go(D, 'outside', 0, 0.1, { x: 0, z: 0 });
    s.guide = [-3, 2.4, -6];
    const l1 = D.sayAsync('ch32_01');
    await D.cue('Problem five'); B.card(4);
    await l1;
    const l2 = D.sayAsync('ch32_02');
    await D.cue('Thirty seconds'); s.burn = 1; cabinRumble(G, 6, 0.12);
    await cueNth(D, 'ch32_02', 'Tick'); s.burn = 0; B.tick(4);
    await l2;
    // 2. Fake stars; aim at the Sun
    s.debris = 1;
    await this.go(D, 'aquarius', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.4, 2.1, -0.4];
    const l3 = D.sayAsync('ch32_03');
    await D.cue('Problem six'); B.card(5);
    await l3;
    await this.go(D, 'mcc', yawTo(MCC_SPOT.bearing), 0.6, { x: MCC_SPOT.x, z: MCC_SPOT.z });
    s.guide = [3.5, 2.6, 2.6];
    s.kranzTalk = 1; await D.say('ch32_04'); s.kranzTalk = 0;
    await this.go(D, 'aquarius', 0, 0.6, { x: 0, z: 0 });
    if (!D.kids) await D.say('ch32_05');
    await this.flySun(D);
    click(G, null, 0.2);
    const l6 = D.sayAsync('ch32_06');
    await cueNth(D, 'ch32_06', 'Tick'); B.tick(5);
    await l6;
    s.debris = 0; s.flecks = 0;
    // 3. The far side (the music starts)
    await this.go(D, 'farside', 0, 1.0, { x: 0, z: 0 });
    s.guide = [-2, 2.2, -5];
    await D.say('ch32_07');
    await D.wait(fast ? 0.5 : 3);
    s.moonOut = 1;
    await this.go(D, 'aquarius', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.5, 2.2, -0.3];
    s.lovTalk = 1; await D.say('ch32_08'); s.lovTalk = 0;
    await D.wait(fast ? 0.5 : 2.5);
    // 4. Home sooner
    s.moonOut = 0;
    await this.go(D, 'outside', 0, 0.8, { x: 0, z: 0 });
    s.guide = [-3, 2.4, -6]; this.bK = 0; s.flecks = 0; this.fleckK = 0;
    const l9 = D.sayAsync('ch32_09');
    await D.cue('Problem seven'); B.card(6);
    await D.cue('a longer burn'); s.burn = 1; cabinRumble(G, 8, 0.12);
    await cueNth(D, 'ch32_09', 'Tick'); s.burn = 0; B.tick(6);
    await l9;
    // 5. The cold
    await this.go(D, 'aquarius', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0, 2.1, -0.3];
    const l10 = D.sayAsync('ch32_10');
    await D.cue('Problem eight'); B.card(7);
    await l10;
    const t0 = this.t;
    const l11 = D.sayAsync('ch32_11');
    await D.until(() => { s.cold = clamp01((this.t - t0) / (fast ? 1 : 8)); return s.cold >= 1; });
    await l11;
    s.haiTalk = 1; await D.say('ch32_12'); s.haiTalk = 0;
    const l13 = D.sayAsync('ch32_13');
    await cueNth(D, 'ch32_13', 'Tick'); B.tick(7);
    await l13;
    await D.wait(fast ? 0.5 : 3);
  }
}
