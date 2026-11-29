// You: reads the Quest controllers (or keyboard and mouse), moves you around, and draws your
// hands. Same controls as Broadside VR:
//   left stick: walk     right stick: snap turn (45°) or smooth turn
//   grip (side button): grab      trigger: use / point
//   hold either thumbstick pressed in for 1 second: reset your height (see calibrate below)
//   tap either thumbstick in: a quick look from high above, to see where you are (see peek below)
// Things you can grab or touch register themselves in G.interactables (see below), so a
// chapter just adds objects there and gets called back.
//
// An interactable is an object with any of:
//   reach(handPos)        -> distance in metres if this hand can grab/touch it (else Infinity)
//   aim(origin, dir)      -> distance along the ray if the desktop crosshair is on it (else Infinity)
//   onGrab(hand), onHold(hand, dt), onRelease(hand), onTouch(hand)   (hand.pos is a Vector3)
//   hint                  -> short words shown the first time a hand comes near it
import * as THREE from 'three';
import { clamp } from './util.js';
import { loadModel } from './models.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const REACH = 0.22;      // how close a hand must be to grab something (metres)
const WALK = 1.8;        // walking speed (metres a second), a comfortable stroll
const EYE = 1.6;         // the eye height the story is built for (a grown-up standing)
const HOLD = 1;          // seconds to hold a thumbstick in to reset your height
const TAP = 0.45;        // a thumbstick press shorter than this is a tap: the bird's-eye peek
const PEEK_UP = 30;      // how high the bird's-eye peek lifts you (metres)
const PEEK_HOLD = 5;     // seconds you stay up there

// A simple soft glove for each hand
export function buildGlove(color = 0xe8d2b0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color, flatShading: true });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.032, 0.09), mat); g.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.02, 0.05), mat);
    f.position.set(-0.027 + i * 0.018, -0.006, -0.065); f.rotation.x = -0.3; g.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.045), mat);
  thumb.position.set(-0.045, -0.008, -0.02); thumb.rotation.y = 0.5; g.add(thumb);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.05, 8), new THREE.MeshLambertMaterial({ color: 0x6a5a8a, flatShading: true }));
  cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.065; g.add(cuff);
  g.userData.mat = mat; g.userData.thumb = thumb;
  return g;
}

const _gq = new THREE.Quaternion(), _rq = new THREE.Quaternion();
// Meem's glove (models/glove.glb, a right hand): turned so the fingers point along the controller
// (-z), thumb up and palm facing in, about 19 cm long. The left hand is the same glove mirrored.
// Until it loads (or if it's missing) the simple glove above shows instead.
const GLOVE_FINGERS = new THREE.Vector3(-0.7, -0.65, 0.35).normalize();   // wrist-to-fingertips in the model
const GLOVE_BACK = new THREE.Vector3(0.3, 0.7, 0.6);                      // roughly the back of the hand
async function gloveModel() {
  const m = await loadModel('glove'); if (!m) return null;
  const F = GLOVE_FINGERS, N = GLOVE_BACK.clone().addScaledVector(F, -GLOVE_BACK.dot(F)).normalize(), W = F.clone().negate();
  const X = new THREE.Vector3().crossVectors(N, W), turn = new THREE.Matrix4().makeBasis(X, N, W).transpose();
  const box = new THREE.Box3().setFromObject(m.scene), c = box.getCenter(new THREE.Vector3());
  m.scene.position.sub(c);
  // g (squeezed when you grip) > mirror (x -1 on the left hand) > sized > tilt > the model
  const g = new THREE.Group(), mirror = new THREE.Group(), sized = new THREE.Group(), tilt = new THREE.Group();
  tilt.add(m.scene); tilt.quaternion.setFromRotationMatrix(turn); sized.add(tilt); mirror.add(sized); g.add(mirror);
  const len = new THREE.Box3().setFromObject(sized).getSize(new THREE.Vector3()).z;
  sized.scale.setScalar(0.19 / Math.max(1e-3, len));
  sized.rotation.z = -Math.PI / 2;   // rolled like a hand holding a controller: thumb up, palm facing in
  // its own material per hand, so one hand can light up on its own
  let mat = null;
  m.scene.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); mat ||= o.material; o.castShadow = false; } });
  g.userData.mat = mat;
  return g;
}

export class Player {
  constructor(G, id = 'player:0') {
    this.G = G; this.id = id; this.name = '';
    this.dolly = new THREE.Group(); G.scene.add(this.dolly);
    this.dolly.add(G.camera); G.camera.position.set(0, 1.6, 0);
    this.hands = []; this.snapLatch = false; this.smoothTurn = false;
    this.yaw = 0; this.pitch = 0; this.keys = {};
    this.frozen = false;   // chapters can hold you still (e.g. during a cutscene)
    // Height: in VR the floor is your real floor, so sitting down (or being small) puts your eyes
    // low. `lift` raises the whole rig (eyes and hands together). Seated mode sets it on its own
    // when VR starts; holding a thumbstick in sets it again any time.
    this.seated = false; this.lift = 0; this.calibT = -1; this.holdT = 0;
    this.deskHand = { side: 'desk', pos: new THREE.Vector3(), held: null, hover: null, desk: true };
  }

  // The left hand wears the right glove mirrored
  sideGlove(h) { if (h.model) h.model.children[0].scale.x = h.side === 'left' ? -1 : 1; }

  // Stand at x, z facing compass yaw (radians, 0 = looking north / -Z)
  placeAt(x, z, yaw = 0) {
    this.dolly.position.set(x, this.G.world.height(x, z) + this.lift, z);
    this.dolly.rotation.set(0, yaw, 0);
    this.yaw = 0; this.pitch = 0;
    for (const h of [...this.hands, this.deskHand]) this.release(h);
  }

  // Suit sleeves on both hands (a colour, or null to take them off): spacewalks and the Moon, through your own eyes
  sleeves(cloth = null, ring = 0x3a5aa0) {
    // OFF since v104: from the seat they read as two thick pipes, not arms (the glove sits at an angle to the
    // controller, so a straight sleeve never lines up with it). Gloves only, as before v101, until an arm is modelled.
    const SLEEVES_ON = false;
    for (const h of this.hands) { if (!h.sleeve) continue; h.sleeve.visible = SLEEVES_ON && cloth != null; if (cloth != null) { h.sleeve.userData.cloth.color.setHex(cloth); h.sleeve.userData.ring.color.setHex(ring); } }
  }

  headPos(out) { return this.G.camera.getWorldPosition(out); }

  // ---------- VR ----------
  setupVR(renderer) {
    this.renderer = renderer;
    for (let i = 0; i < 2; i++) {
      const ctrl = renderer.xr.getController(i), grip = renderer.xr.getControllerGrip(i);
      this.dolly.add(ctrl, grip);
      const glove = buildGlove(); grip.add(glove); glove.position.z = 0.02;
      // a pressure-suit sleeve behind the glove, for the scenes where you are the one in the suit (see sleeves())
      const sleeve = new THREE.Group(); sleeve.visible = false; grip.add(sleeve);
      { const cloth = new THREE.MeshLambertMaterial({ color: 0xe8e8e4 }), ring = new THREE.MeshStandardMaterial({ color: 0x3a5aa0, roughness: 0.4, metalness: 0.5 });
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.066, 0.28, 16, 4), cloth); { const P = arm.geometry.attributes.position; for (let j = 0; j < P.count; j++) { const y = P.getY(j), b = 1 + 0.06 * Math.sin(y * 60); P.setX(j, P.getX(j) * b); P.setZ(j, P.getZ(j) * b); } arm.geometry.computeVertexNormals(); }
        arm.rotation.x = -Math.PI / 2 + 0.45; arm.position.set(0, -0.061, 0.231); sleeve.add(arm);   // from the glove's cuff back and DOWN toward your elbow (it used to rise toward your face)
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.009, 8, 24), ring); cuff.position.set(0, 0, 0.105); sleeve.add(cuff);   // the wrist ring, snug on the glove's cuff
        sleeve.userData = { cloth, ring }; }
      const h = { i, ctrl, grip, glove, sleeve, src: null, gp: null, side: '', trig: false, sq: false, evTrig: false, evSq: false,
        held: null, hover: null, pos: new THREE.Vector3(), last: new THREE.Vector3() };
      ctrl.addEventListener('connected', (e) => { h.src = e.data; h.gp = e.data.gamepad || null; h.side = e.data.handedness; glove.userData.thumb.position.x = h.side === 'left' ? 0.045 : -0.045; this.sideGlove(h); });
      gloveModel().then((m) => {
        if (!m) return;
        grip.add(m); glove.visible = false;
        h.model = m; h.glove = m; this.sideGlove(h);
      }).catch(() => {});
      ctrl.addEventListener('disconnected', () => { this.release(h); h.src = null; h.gp = null; h.evTrig = h.evSq = false; });
      this.hands.push(h);
    }
  }

  // The browser's own select/squeeze events are a second way of reading the buttons
  onSession(session) {
    const handFor = (src) => this.hands.find((h) => h.src === src) || this.hands.find((h) => h.side && h.side === src.handedness);
    const on = (type, fn) => session.addEventListener(type, (e) => { const h = handFor(e.inputSource); if (h) fn(h); });
    on('selectstart', (h) => { h.evTrig = true; });
    on('selectend', (h) => { h.evTrig = false; });
    on('squeezestart', (h) => { h.evSq = true; });
    on('squeezeend', (h) => { h.evSq = false; });
  }

  haptic(h, intensity, ms) {
    try { const a = h?.gp?.hapticActuators?.[0]; if (a?.pulse) a.pulse(intensity, ms); } catch (e) { /* ignore */ }
  }

  // The nearest thing this hand could grab
  nearest(h) {
    let best = null, bd = REACH;
    for (const it of this.G.interactables) {
      if (!it.reach || it.disabled || this.G.kids) continue;   // Kids mode is hands-free
      const d = it.reach(h.pos, h);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  grab(h) {
    const it = h.hover || this.nearest(h);
    if (!it) return;
    h.held = it; it.onGrab?.(h); this.haptic(h, 0.5, 40);
  }
  release(h) {
    if (!h.held) return;
    const it = h.held; h.held = null; it.onRelease?.(h);
  }
  touch(h) {
    const it = h.hover || this.nearest(h);
    if (it?.onTouch) { it.onTouch(h); this.haptic(h, 0.4, 40); }
  }

  updateVR(dt) {
    const session = this.renderer?.xr.getSession();
    const srcs = session ? Array.from(session.inputSources) : [];
    let sticks = false;
    for (const h of this.hands) {
      if (!h.src || !srcs.includes(h.src)) { const s2 = srcs.find((x) => h.side && x.handedness === h.side); if (s2) h.src = s2; }
      h.gp = h.src?.gamepad || null;
      h.last.copy(h.pos); h.grip.getWorldPosition(h.pos);
      const b = h.gp ? h.gp.buttons : [], ax = h.gp ? h.gp.axes : [];
      const btn = (i) => !!(b[i] && (b[i].pressed || b[i].value > 0.5));
      const trig = h.evTrig || btn(0), sq = h.evSq || btn(1);
      // What's in reach lights up
      if (!h.held) {
        const it = this.nearest(h);
        if (it !== h.hover) { h.hover = it; if (it) { this.haptic(h, 0.5, 60); if (it.hint && !it.hinted) { it.hinted = true; this.G.ui.showHint(it.hint, 5); } } }
      }
      const menu = this.G.paused && this.G.ui.menu;
      if (menu) {
        // the pause menu: thumbstick up/down moves, trigger picks
        const my = h.gp ? (ax.length >= 4 ? ax[3] : ax[1] || 0) : 0;
        if (Math.abs(my) > 0.6 && !h.menuLatch) { h.menuLatch = true; this.G.ui.menuMove(my > 0 ? 1 : -1); this.haptic(h, 0.2, 20); }
        else if (Math.abs(my) < 0.3) h.menuLatch = false;
        if (trig && !h.trig) { h.trig = true; this.G.ui.menuChoose(); }
      } else {
        if (sq && !h.sq) this.grab(h);
        if (!sq && h.sq) this.release(h);
        if (trig && !h.trig) this.touch(h);
      }
      h.trig = trig; h.sq = sq;
      if (h.held) h.held.onHold?.(h, dt);
      // A or X: pause / carry on
      const ax4 = btn(4);
      if (ax4 && !h.ax4) this.G.togglePause?.();
      h.ax4 = ax4;
      // B or Y: voice chat mic on/off
      const by = btn(5);
      if (by && !h.by) this.G.net?.voice.setMuted(!this.G.net.voice.muted);
      h.by = by;
      // Thumbstick pressed in (held for a second resets your height, see updateHeight)
      if (btn(3)) sticks = true;
      // Meem's glove points where the controller points (its pointing ray), which looks right on every
      // controller; the grip pose only gives where the hand is
      if (h.model) { h.grip.getWorldQuaternion(_gq); h.ctrl.getWorldQuaternion(_rq); h.model.quaternion.copy(_gq.invert().multiply(_rq)); }
      h.glove.scale.set(1, sq ? 0.75 : 1, sq ? 0.85 : 1);
      h.glove.userData.mat.emissive.setHex(h.hover || h.held ? 0x4a3a10 : 0x000000);
      if (!h.gp || this.frozen) continue;
      const sx = ax.length >= 4 ? ax[2] : ax[0] || 0, sy = ax.length >= 4 ? ax[3] : ax[1] || 0;
      if (h.side === 'left') this.move(sx, sy, dt);
      if (h.side === 'right') {
        if (this.smoothTurn) { if (Math.abs(sx) > 0.2) this.turn(-Math.sign(sx) * (Math.abs(sx) - 0.2) / 0.8 * 2.2 * dt); }
        else if (Math.abs(sx) > 0.7 && !this.snapLatch) { this.snapLatch = true; this.turn(sx > 0 ? -Math.PI / 4 : Math.PI / 4); }
        else if (Math.abs(sx) < 0.3) this.snapLatch = false;
      }
    }
    this.updateHeight(dt, sticks);
  }

  // Walk relative to where you're looking (x: right, y: forward is negative, like the stick)
  move(x, y, dt) {
    if (Math.abs(x) < 0.15 && Math.abs(y) < 0.15) return;
    this.G.camera.getWorldDirection(_a); _a.y = 0;
    if (_a.lengthSq() < 1e-4) return; _a.normalize();
    const rx = -_a.z, rz = _a.x, sp = WALK * dt;
    this.dolly.position.x += (_a.x * -y + rx * x) * sp;
    this.dolly.position.z += (_a.z * -y + rz * x) * sp;
  }

  // Turn around your head, not around the middle of the play area
  turn(a) {
    this.G.camera.getWorldPosition(_a); _a.sub(this.dolly.position);
    _b.copy(_a).applyAxisAngle(UP, a);
    this.dolly.position.add(_a).sub(_b);
    this.dolly.rotation.y += a;
  }

  // Feet on the ground, and out of the stones (chapters list round blockers in G.world)
  clampToGround() {
    const W = this.G.world;
    this.G.camera.getWorldPosition(_a);
    let x = _a.x, z = _a.z;
    for (const bl of W.blockers) {
      const dx = x - bl.x, dz = z - bl.z, d = Math.hypot(dx, dz), r = bl.r + 0.25;
      if (d < r) { const k = d > 1e-4 ? r / d : 1; x = bl.x + (dx || r) * k; z = bl.z + dz * k; }
    }
    // bounds: how far you may move from the world's middle (or from W.center, where a scene puts you)
    const cx = W.center?.x || 0, cz = W.center?.z || 0, R = W.bounds, dc = Math.hypot(x - cx, z - cz);
    if (dc > R) { x = cx + (x - cx) * R / dc; z = cz + (z - cz) * R / dc; }
    this.dolly.position.x += x - _a.x; this.dolly.position.z += z - _a.z;
    this.dolly.position.y = W.height(x, z) + this.lift + (this.peekUp ? PEEK_UP : 0);
  }

  // ---------- Height ----------
  // Seated (true) or Standing (false), from the title screen. Seated sets your height as soon as
  // the headset sees where your head is; Standing uses your real height.
  setSeated(on) {
    this.seated = !!on;
    if (this.seated) this.calibT = this.G.mode === 'vr' ? 0 : -1;
    else { this.lift = 0; this.calibT = -1; }
  }
  // Called when VR starts: Seated waits a moment for the headset to settle, then sets the height
  onVRStart() { this.lift = 0; this.calibT = this.seated ? 0 : -1; this.holdT = 0; }
  // Raise your eyes to a grown-up's standing height (never lower them: tall people keep theirs).
  // Returns false if the headset doesn't know where your head is yet.
  calibrate(tell = true) {
    const head = this.G.camera.position.y;   // in VR: your eyes above your real floor
    if (!(head > 0.25 && head < 2.5)) return false;
    this.lift = clamp(EYE - head, 0, 1.3);
    if (tell) {
      this.G.ui.showHint('Height reset', 2.5);
      for (const h of this.hands) this.haptic(h, 0.6, 80);
    }
    return true;
  }
  updateHeight(dt, sticks) {
    // Seated: set the height once the head has been tracked for half a second
    if (this.calibT >= 0) {
      if (this.G.camera.position.y > 0.25) this.calibT += dt; else this.calibT = 0;
      if (this.calibT > 0.5 && this.calibrate(false)) this.calibT = -1;
    }
    // Hold a thumbstick in: reset
    if (sticks) { this.holdT += dt; if (this.holdT >= HOLD && this.holdT - dt < HOLD) this.calibrate(); }
    else { if (this.holdT > 0 && this.holdT < TAP) this.peek(); this.holdT = 0; }
    this.updatePeek(dt);
    this.feetCheck(dt);
  }

  // ---------- Bird's-eye peek ----------
  // Tap a thumbstick: a quick blink, you're 30 m up over the same spot for a few seconds with a
  // beam of light where you stand, then a blink back down. Your feet never leave that spot, so
  // nothing in the story moves; it's just a look round to get your bearings (Meem, 2026-11-25).
  peek() {
    const ui = this.G.ui;
    if (this.peekT > 0 || this.G.paused || ui.fade > 0.01 || ui.fadeTo > 0) return;   // not during a story fade
    this.peekT = 0.0001;
    if (!this.peekBeam) {
      const m = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
      this.peekBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, PEEK_UP - 3, 12, 1, true), m);
      this.peekRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.4, 32), m.clone());
      this.peekRing.rotation.x = -Math.PI / 2; this.peekRing.material.side = THREE.DoubleSide;
      this.peekBeam.visible = this.peekRing.visible = false;
      this.G.scene.add(this.peekBeam, this.peekRing);
    }
  }
  endPeek() {
    if (!(this.peekT > 0)) return;
    this.peekT = 0; this.peekUp = false; this.G.ui.blink = 0;
    if (this.peekBeam) this.peekBeam.visible = this.peekRing.visible = false;
    this.clampToGround();
  }
  updatePeek(dt) {
    if (!(this.peekT > 0)) return;
    const B = 0.25, T = this.peekT += dt, ui = this.G.ui;
    // blink: dark at the jump up (B) and the jump down (B + PEEK_HOLD)
    const k = (t) => clamp(1 - Math.abs(t) / B, 0, 1);
    ui.blink = Math.max(k(T - B), k(T - B - PEEK_HOLD - B));
    const up = T > B && T < B * 2 + PEEK_HOLD;
    if (up && !this.peekUp) { this.peekUp = true; this.haptic(this.hands[0], 0.4, 60); this.haptic(this.hands[1], 0.4, 60); }
    if (!up && this.peekUp) this.peekUp = false;
    this.G.camera.getWorldPosition(_a);
    const g = this.G.world.height(_a.x, _a.z);
    this.peekBeam.position.set(_a.x, g + (PEEK_UP - 3) / 2, _a.z);
    this.peekRing.position.set(_a.x, g + 0.08, _a.z);
    this.peekBeam.visible = this.peekRing.visible = this.peekUp;
    if (T > B * 3 + PEEK_HOLD) { this.peekT = 0; ui.blink = 0; }
  }

  // ---------- Things at your feet ----------
  // A grabbable lying at your feet is easy to miss in the headset: walk up to one and both
  // controllers buzz, and the first time a card says to look down.
  feetCheck(dt) {
    if (this.G.kids || this.G.mode !== 'vr' || this.hands.some((h) => h.held)) return;
    this.feetT = (this.feetT || 0) - dt; if (this.feetT > 0) return;
    this.feetT = 1.2;
    this.G.camera.getWorldPosition(_a);
    const g = this.G.world.height(_a.x, _a.z);
    for (const it of this.G.interactables) {
      if (!it.reach || it.disabled || !it.onGrab) continue;
      _c.set(_a.x, g + 0.2, _a.z); let d = it.reach(_c, this.hands[0]);
      _c.y = g + 0.6; d = Math.min(d, it.reach(_c, this.hands[0]));
      if (d > 0.8) continue;
      for (const h of this.hands) this.haptic(h, 0.6, 90);
      if (!it.feetHinted) { it.feetHinted = true; this.G.ui.showHint('Look down: it\'s right by your feet', 5); }
      break;
    }
  }

  // ---------- Desktop (for testing without a headset) ----------
  initDesktop(canvas) {
    if (this.deskReady) return; this.deskReady = true;
    this.canvas = canvas;
    document.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyM') this.G.net?.voice.setMuted(!this.G.net.voice.muted);
      if (e.code === 'KeyP') this.G.togglePause?.();
      if (this.G.paused && this.G.ui.menu) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') this.G.ui.menuMove(-1);
        if (e.code === 'ArrowDown' || e.code === 'KeyS') this.G.ui.menuMove(1);
        if (e.code === 'Enter' || e.code === 'Space') this.G.ui.menuChoose();
        return;
      }
      if (e.code === 'KeyN' && this.G.debug) this.G.narration.skip();
      if (e.code === 'KeyE') { const it = this.deskTarget(); if (it?.onTouch) it.onTouch(this.deskHand); else if (it?.onKey) it.onKey(this.deskHand); }
    });
    document.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    canvas.addEventListener('mousedown', (e) => {
      if (this.G.mode !== 'desktop') return;
      if (document.pointerLockElement !== canvas) { canvas.requestPointerLock?.(); return; }
      const it = this.deskTarget(); if (!it) return;
      if (it.onTouch && !it.onGrab) { it.onTouch(this.deskHand); return; }
      this.deskHand.held = it; it.onGrab?.(this.deskHand);
    });
    document.addEventListener('mouseup', () => this.release(this.deskHand));
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== canvas) return;
      if (this.deskHand.held?.onMouse) { this.deskHand.held.onMouse(this.deskHand, e.movementX, e.movementY); return; }
      this.yaw -= e.movementX * 0.0024; this.pitch = clamp(this.pitch - e.movementY * 0.0024, -1.4, 1.4);
    });
  }

  // What the crosshair is on
  deskTarget() {
    const cam = this.G.camera; cam.getWorldPosition(_a); cam.getWorldDirection(_b);
    let best = null, bd = 4.5;
    for (const it of this.G.interactables) {
      if (it.disabled || this.G.kids) continue;
      const d = it.aim ? it.aim(_a, _b) : Infinity;
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  updateDesktop(dt) {
    const k = this.keys;
    if (!this.frozen) {
      const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      const side = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
      this.move(side, -fwd, dt * (k.ShiftLeft ? 2 : 1));
    }
    this.G.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    // The "hand" is a point a little in front of your eyes, where the crosshair is
    const cam = this.G.camera; cam.getWorldPosition(_a); cam.getWorldDirection(_b);
    this.deskHand.pos.copy(_a).addScaledVector(_b, 0.6);
    const tgt = this.deskHand.held ? null : this.deskTarget();
    if (tgt !== this.deskHand.hover) {
      this.deskHand.hover = tgt;
      if (tgt?.hint && !tgt.hintedDesk) { tgt.hintedDesk = true; this.G.ui.showHint(tgt.deskHint || tgt.hint, 5); }
    }
    document.getElementById('crosshair')?.classList.toggle('on', !!tgt || !!this.deskHand.held);
    if (this.deskHand.held) this.deskHand.held.onHold?.(this.deskHand, dt);
  }

  update(dt) {
    const G = this.G;
    if (G.mode === 'vr') this.updateVR(dt); else if (G.mode === 'desktop') this.updateDesktop(dt);
    this.clampToGround();
  }

  // Pose for multiplayer: head and hands in world space, [x,y,z,qx,qy,qz,qw]
  pose() {
    const G = this.G, P = (o) => { o.getWorldPosition(_a); o.getWorldQuaternion(_q); return [+_a.x.toFixed(3), +_a.y.toFixed(3), +_a.z.toFixed(3), +_q.x.toFixed(3), +_q.y.toFixed(3), +_q.z.toFixed(3), +_q.w.toFixed(3)]; };
    const vr = G.mode === 'vr';
    const hand = (side) => { const h = this.hands.find((x) => x.side === side); return vr && h?.src ? P(h.grip) : 0; };
    return { h: P(G.camera), l: hand('left'), r: hand('right') };
  }
}
