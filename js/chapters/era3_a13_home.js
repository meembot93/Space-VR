// Era 3, Apollo 13 part 5 (n 34): The Way Home. 16-17 April 1970.
//
// 1. Drifting off course (problem 10), the computer off. Out of Aquarius's window the far Earth, half lit: the crew
//    aimed by holding its day-night line on the window's crosshair. Then the set piece, the 14-second burn: the engine
//    roars and shakes the cabin, loose things settle to the floor, Swigert counts the seconds down, the music climbs,
//    and the Earth wanders in the sight as the ship is pushed about. Adults fly it for the whole burn (hold the trigger:
//    the engine burns; stick: steer the crosshair back onto the Earth); for Kids Lovell and Haise fly it. Tick.
// 2. The simulator in Houston: Ken Mattingly and John Aaron write a new way to wake Odyssey on a
//    tiny power budget (problem 11). Tick. Power flows backwards from Aquarius (problem 12). Tick.
// 3. They let the Service Module go, and from Aquarius's window watch it drift past, turning, sunlit, its blown-out
//    bay coming round: "There's one whole side of that spacecraft missing!" Then Aquarius pushed clear (problem 13):
//    "Farewell, Aquarius, and we thank you." Odyssey, alone, turns its heat shield forward.
// 4. Reentry: the fire, then the silence. The radio should come back after three minutes. Mission Control's clock runs
//    on past it: four minutes... and at 4:27, "Okay, Joe." (the music starts and plays to the end). Three parachutes;
//    cheers and cigars in Houston; the board, 13 of 13; and the swimmers and Helicopter 66 at the capsule.
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { yawTo } from '../era3/base.js';
import { person, sit } from '../era3/folk.js';
import { loadAll } from '../era3/craft.js';
import { cabin, dressCabin, panelLamp } from '../era3/cabin.js';
import { setPieces } from '../era3/cabinset.js';
import { descentRig, windowFire } from '../era3/cm.js';
import { seaKing, hoistLine, raft, afloat, rotorWash, RAFT } from '../era3/recovery.js';
import { envMap, cabinRumble, clank, hiss, wave, beep, bang, staticBurst, heartbeat } from '../era3/fx.js';
import { earthSpace, spaceSun, sea } from '../era3/worlds.js';
import { Apollo13, mcc13, MCC_SPOT, simHall, backRoom, cueNth, docked, splitSM, coldCabin, LM_CARD } from '../era3/a13.js';
import { holdProp } from '../people.js';
import { glowSprite, rumble } from '../wow/fx.js';
import { canvasTex, lerp } from '../util.js';
import { LINES } from '../script.js';

const M = await loadAll(['craft/apollo_csm', 'craft/lm_ascent', 'craft/lm_descent', 'craft/mission_control', 'props/helmet_apollo']);
// the loose things in Aquarius's cabin (tools/blender/a13_home.py)
const homePiece = await setPieces('a13_home');
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0), D2R = Math.PI / 180;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

// THE one place this chapter gets its damaged ships from (js/era3/a13.js): the docked pair with the blown-out Service
// Module, and the cut that lets the Service Module go. A remodelled Service Module drops in here and is used by both
// the outside view and the pass by Aquarius's window.
function damagedShips(env) { const D = docked(M, env, { damaged: true }); return { D, SPL: splitSM(D, M, env) }; }

// The burn. BURN: seconds of engine. The numbers Swigert calls are narration clips ch34_cd14 .. ch34_cd01, then
// ch34_cd00 ("Shutdown!"); ch34_ign is "Ignition!". Until a clip exists its number shows low in view with a tick.
const BURN = 14;
// The music of the burn is a file if sounds/music/index.json lists one: "ch34_burn" (tense, starts at ignition, faded
// at shutdown) and "ch34_burn_end" (the chord it resolves on, played at shutdown). Without them the game's own
// generated score plays the same two parts (tension(), below).
const BURN_MUSIC = 'ch34_burn', BURN_MUSIC_END = 'ch34_burn_end';
// The blackout (seconds on Mission Control's clock): the radio was expected back after three minutes; Apollo 13's
// came back after about 4 minutes 27 seconds.
const LOS_EXPECTED = 180, LOS_CONTACT = 267;

// Wait for the first of these phrases that the line really has (so a re-recorded line with new words still cues)
function cueAny(D, id, ...phrases) {
  const txt = LINES[id] || '';
  for (const ph of phrases) { const i = txt.indexOf(ph); if (i >= 0) return D.cue(i / Math.max(1, txt.length)); }
  return D.cue(0.5);
}

// The sight in Lovell's window: a ring and a cross with degree marks. It is drawn far away (as the real sight's
// lines were, at infinity) so it stays on the Earth when you move your head.
function sightTex() {
  return canvasTex(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineCap = 'round';
    const m = w / 2, deg = w / 14;
    c.lineWidth = 3; c.beginPath(); c.moveTo(m - 6.4 * deg, m); c.lineTo(m - 0.35 * deg, m); c.moveTo(m + 0.35 * deg, m); c.lineTo(m + 6.4 * deg, m); c.moveTo(m, m - 6.4 * deg); c.lineTo(m, m - 0.35 * deg); c.moveTo(m, m + 0.35 * deg); c.lineTo(m, m + 6.4 * deg); c.stroke();
    c.lineWidth = 2; for (let d = 1; d <= 6; d++) for (const s of [-1, 1]) { const L = d % 5 === 0 ? 0.34 : 0.18; c.beginPath(); c.moveTo(m + s * d * deg, m - L * deg); c.lineTo(m + s * d * deg, m + L * deg); c.moveTo(m - L * deg, m + s * d * deg); c.lineTo(m + L * deg, m + s * d * deg); c.stroke(); }
    c.lineWidth = 2.5; c.beginPath(); c.arc(m, m, 2.5 * deg, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(m, m, 5 * deg, 0, 7); c.stroke();
    c.beginPath(); c.arc(m, m, 2.2, 0, 7); c.fill();
  });
}

// The descent engine heard and felt from inside: a deep roar through the floor that can be turned up and down at
// once (the trigger), with a beating sub-bass under it. set(0..1), stop().
function engineSound(G) {
  const A = G.audio; if (!A.ctx || !A.noiseBuf) return { set() {}, stop() {} };
  const c = A.ctx, out = c.createGain(), nodes = []; out.gain.value = 0.0001; out.connect(A.master);
  const noise = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = c.createGain(); gg.gain.value = g; s.connect(fl); fl.connect(gg); gg.connect(out); s.start(0, Math.random()); nodes.push(s); };
  noise('lowpass', 62, 0.8, 1.0); noise('bandpass', 150, 0.7, 0.55); noise('bandpass', 480, 0.9, 0.2); noise('highpass', 2800, 0.5, 0.035);
  for (const [f, g] of [[37, 0.4], [41, 0.34], [74, 0.12]]) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const gg = c.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(out); o.start(); nodes.push(o); }
  return { set(k) { out.gain.setTargetAtTime(Math.max(0.0001, k), c.currentTime, 0.07); },
    stop() { out.gain.setTargetAtTime(0.0001, c.currentTime, 0.25); setTimeout(() => { for (const n of nodes) try { n.stop(); } catch (e) { /* done */ } try { out.disconnect(); } catch (e) { /* done */ } }, 1500); } };
}
// The generated score for the burn (used while there is no music file for it): a low pulsing pedal with a line of
// trembling strings climbing a semitone every two seconds; resolve() lets it go into a warm major chord.
function tension(G, vol = 0.42) {
  const A = G.audio; if (!A.ctx) return { resolve() {}, stop() {} };
  const c = A.ctx, t0 = c.currentTime, out = c.createGain(), nodes = []; out.gain.value = 0.0001; out.connect(A.master); out.gain.exponentialRampToValueAtTime(vol, t0 + 0.5);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.frequency.linearRampToValueAtTime(1900, t0 + 20); lp.connect(out);
  const pulse = (f, rate, g0, type) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; const g = c.createGain(); g.gain.value = g0 / 2; const l = c.createOscillator(); l.type = 'square'; l.frequency.value = rate; const lg = c.createGain(); lg.gain.value = g0 / 2; l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(lp); o.start(); l.start(); nodes.push(o, l); };
  pulse(73.42, 4.66, 0.5, 'sawtooth'); pulse(110, 4.66, 0.22, 'sawtooth'); pulse(146.83, 2.33, 0.2, 'triangle');
  for (const det of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = det; const g = c.createGain(); g.gain.value = 0.07; const l = c.createOscillator(); l.frequency.value = 7.5; const lg = c.createGain(); lg.gain.value = 0.045; l.connect(lg); lg.connect(g.gain);
    for (let i = 0; i < 24; i++) o.frequency.setValueAtTime(293.66 * Math.pow(2, Math.min(i, 9) / 12), t0 + i * 2); o.connect(g); g.connect(lp); o.start(); l.start(); nodes.push(o, l); }
  const kill = (after) => setTimeout(() => { for (const n of nodes) try { n.stop(); } catch (e) { /* done */ } try { out.disconnect(); } catch (e) { /* done */ } }, after * 1000);
  return {
    resolve() {
      const t = c.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0.0001, t, 0.18); kill(1.5);
      const o2 = c.createGain(); o2.gain.setValueAtTime(0.0001, t); o2.gain.exponentialRampToValueAtTime(vol * 0.8, t + 0.5); o2.gain.setTargetAtTime(0.0001, t + 2.2, 1.3); o2.connect(A.master);
      for (const f of [73.42, 146.83, 185, 220, 293.66, 369.99, 440]) for (const det of [-4, 4]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; const g = c.createGain(); g.gain.value = f < 100 ? 0.3 : 0.11; o.connect(g); g.connect(o2); o.start(t); o.stop(t + 8); }
      setTimeout(() => { try { o2.disconnect(); } catch (e) { /* done */ } }, 8500);
    },
    stop() { out.gain.setTargetAtTime(0.0001, c.currentTime, 0.2); kill(1.5); } };
}

// The big screen in Mission Control during the blackout: the clock counting up from the moment the radio was lost,
// when the signal was expected, and how late it is
function drawLOS(c, w, h, secs, contact) {
  const mmss = (x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
  const late = secs - LOS_EXPECTED;
  c.fillStyle = '#05080a'; c.fillRect(0, 0, w, h); c.textAlign = 'center';
  c.fillStyle = '#7a8a7a'; c.font = 'bold 34px monospace'; c.fillText('APOLLO 13  ·  ENTRY  ·  RADIO BLACKOUT', w / 2, h * 0.1);
  c.fillStyle = contact ? '#7aff9a' : '#ff6a4a'; c.font = 'bold 56px monospace';
  c.fillText(contact ? 'SIGNAL ACQUIRED' : 'NO SIGNAL', w / 2, h * 0.27);
  c.fillStyle = '#9aa89a'; c.font = 'bold 30px monospace'; c.fillText('TIME SINCE RADIO LOST', w / 2, h * 0.39);
  c.fillStyle = contact ? '#c8ffd8' : late > 0 ? '#ffd8c8' : '#e8ffe8'; c.font = 'bold 128px monospace'; c.fillText(mmss(secs), w / 2, h * 0.66);
  c.font = 'bold 42px monospace';
  if (contact) { c.fillStyle = '#7aff9a'; c.fillText(`EXPECTED ${mmss(LOS_EXPECTED)} · ${Math.floor(late / 60)} MIN ${Math.floor(late % 60)} SEC LATE`, w / 2, h * 0.84); }
  else if (late > 0) { c.fillStyle = Math.floor(secs * 2) % 2 ? '#ff6a4a' : '#a83a2a'; c.fillText(`EXPECTED ${mmss(LOS_EXPECTED)} · OVERDUE +${mmss(late)}`, w / 2, h * 0.84); }
  else { c.fillStyle = '#d8c870'; c.fillText(`SIGNAL EXPECTED AT ${mmss(LOS_EXPECTED)}`, w / 2, h * 0.84); }
  c.fillStyle = '#5a6a5a'; c.font = '22px monospace'; c.fillText('ARIA 4  ·  RECOVERY ONE  ·  USS IWO JIMA  STANDING BY', w / 2, h * 0.95);
}

export default class A13Home extends Apollo13 {
  constructor(G) {
    super(G, 34);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { aim: 0, burn: 0, power: 0, smSep: 0, smPass: 0, smGone: 0, lmSep: 0, heat: 0, los: 0, contact: 0, chutes: 0, rec: 0, cheer: 0 });
    this.buildAquarius(); this.buildSim(); this.buildOutside(); this.buildReentry(); this.buildMCC(); this.buildSea(); backRoom(this, 'board', this.board);
    this.buildBoardRoom();
    Object.assign(G.narration.radio, { ch34_11: 'nasa', ch34_13: 'nasa', ch34_15: 'nasa' });
    G.narration.preload?.('ch34_cd'); G.narration.preload?.('ch34_ign');
  }

  // ---------- 1. Flying by hand; and (3) the Service Module seen from the window ----------
  buildAquarius() {
    const g = new THREE.Group(), G = this.G;
    const C = this.Ca = cabin('lm'); g.add(C.group);
    dressCabin(C);
    // Lovell at the left window and Haise at the right, each with his inside hand on his armrest; Swigert behind them
    this.lovA = C.stand(person(C.group, 'lovell', C.crew[0].pos.clone(), Math.PI), 0, { turn: 0.15 });
    this.haiA = C.stand(person(C.group, 'haise', C.crew[1].pos.clone(), Math.PI), 1, { turn: 0.25 });
    // (Lovell a little aside, so his head never covers the window you aim through)
    this.lovA.g.position.x -= 0.14; this.lovA.g.position.z += 0.1;
    this.swiA = person(C.group, 'swigert', V(0.15, 0.0, 0.35), Math.PI + 0.2);
    this.people.push(this.lovA, this.haiA, this.swiA);
    // the window you aim through, and its own right and up
    const wl = C.windows.find((w) => w.name === 'left'), wr = C.windows.find((w) => w.name === 'right');
    const W = this.wdir = wl.local.clone().normalize(), Rt = this.wR = V(-W.z, 0, W.x).normalize(), Up = this.wU = Rt.clone().cross(W).normalize();
    this.wdirR = wr.local.clone().normalize();
    // The real Earth (the same globe every other scene uses), two and a half hundred thousand kilometres off: seven
    // degrees across (larger than life, so it reads in the headset), a little under half lit, its day-night line lying level. That line is what the crew aimed by.
    const SP = this.SPa = earthSpace(G, { earthR: 75, cities: false, air: 1.03, gain: 1.4 }); SP.low = false;
    this.sunA = spaceSun(60); SP.group.add(this.sunA);
    this.sunDirA = W.clone().multiplyScalar(Math.cos(100 * D2R) * -1).addScaledVector(Up, Math.sin(100 * D2R)).normalize();
    // the sight: far away along the window's line, 14 degrees across
    const sm = this.sightM = new THREE.MeshBasicMaterial({ map: sightTex(), color: 0xffb040, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0.95 });
    this.reticle = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sm); this.reticle.scale.setScalar(2 * 1000 * Math.tan(7 * D2R));
    this.reticle.position.copy(W).multiplyScalar(1000).add(EYE); this.reticle.lookAt(EYE); this.reticle.frustumCulled = false; g.add(this.reticle);
    this.aimPt = EYE.clone().addScaledVector(W, wl.local.length());
    // the event timer on the panel counts the burn down
    this.burnClock = panelLamp(0.1, 0.03, { text: '00:14', col: '#200800', mono: true }); C.overlay('timer', this.burnClock);
    this.hcGlow = glowSprite(0x80c0ff, 0.25, 0); C.group.add(this.hcGlow);
    this.coldFn = coldCabin(C, g, () => [this.lovA, this.haiA, this.swiA].map((P) => P.g.localToWorld(V(0, 1.62, 0.12))));
    // loose things floating between the two men, over the panel (they settle to the floor under thrust)
    this.loose = [['loose_book', 0.2, 1.2, -0.5, 0.5], ['loose_tape', 0.04, 1.86, -0.46, 1.1], ['loose_light', -0.2, 1.24, -0.42, 2.0], ['loose_pen', 0.27, 1.55, -0.55, 3.2], ['loose_food', 0.12, 1.43, -0.34, 4.1], ['loose_watch', -0.08, 1.06, -0.5, 5.3]]
      .map(([name, x, y, z, ph]) => { const m = homePiece(name); if (!m) return null; const h = new THREE.Group(); h.add(m); h.position.set(x, y, z); h.rotation.set(ph, ph * 1.7, ph * 0.6); C.group.add(h);
        return { h, home: V(x, y, z), v: V(), w: V(Math.sin(ph) * 0.25, Math.cos(ph * 1.3) * 0.2, Math.sin(ph * 2.1) * 0.22), ph, floor: null, r: name === 'loose_book' ? 0.03 : name === 'loose_tape' ? 0.03 : 0.012 }; }).filter(Boolean);
    // (3) the Service Module that drifts past the window: a second copy of the same damaged module, turning about its middle
    { const S2 = this.pass = damagedShips(envMap('space')); const hold = this.passG = new THREE.Group(); S2.SPL.sm.position.set(0, 4.3, 0); hold.add(S2.SPL.sm); hold.visible = false; g.add(hold); }
    this.e = new THREE.Vector2(3.4, 2.3); this.steer = new THREE.Vector2(); this.pin = { sx: 0, sy: 0, fire: false };
    this.board.cueCard(C, 'aquarius', LM_CARD);
    this.addScene('aquarius', { group: g, bounds: 0.25, indoors: true, airless: true, space: SP, amb: 0, fogFar: 9000,
      enter: () => { G.sky.set(200, -40); SP.sun.intensity = 0; SP.fill.intensity = 0; },
      exit: () => { this.flameLight.color.setHex(0xff9a40); this.lamp.color.setHex(0xffe8c8); this.s.rumble = 0; this.freeze(false); this.sound?.stop(); this.sound = null; },
      dispose: () => { this.sound?.stop(); this.score?.stop(); },
      update: (dt, t) => this.aquariusUpdate(dt, t) });
  }

  // Who is flying, and what they ask of her: sx, sy -1..1 (push the stick toward the Earth and the crosshair goes to
  // it), fire: the engine is held on. Adults: either stick steers, either trigger or grip fires; keys on a desktop.
  pilot() {
    const G = this.G, pl = G.player, I = this.pin; I.sx = I.sy = 0; I.fire = false;
    if (G.kids || !this.handsOn) return I;
    if (G.mode === 'vr') { for (const h of pl.hands || []) { if (h.trig || h.sq) I.fire = true; const ax = h.src && h.gp ? h.gp.axes : null; if (!ax) continue; I.sx += ax.length >= 4 ? ax[2] : ax[0] || 0; I.sy -= ax.length >= 4 ? ax[3] : ax[1] || 0; } }
    else { const k = pl.keys || {}; I.sx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); I.sy = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); I.fire = !!k.Space; }
    for (const a of ['sx', 'sy']) I[a] = Math.abs(I[a]) < 0.18 ? 0 : clamp((I[a] - Math.sign(I[a]) * 0.18) / 0.82, -1, 1);
    if (!this.mine && (I.sx || I.sy)) { this.mine = true; G.audio.chime?.(null, 0.25); for (const h of pl.hands || []) pl.haptic(h, 0.5, 120); }
    if (!G.paused) { pl.frozen = true; this.froze = true; }
    return I;
  }
  freeze(on) { if (!on && this.froze) { this.froze = false; if (!this.G.paused) this.G.player.frozen = false; } }

  aquariusUpdate(dt, t) {
    const s = this.s, G = this.G, C = this.Ca, SP = this.SPa, W = this.wdir, e = this.e, pass = !!s.smPass;
    C.lights(true, 0.18);
    // ---- the engine: on while it is held on (Adults) or all through (Kids, or once Swigert takes it)
    const I = this.pilot(), firing = !!s.burn && (this.autoFire || I.fire);
    this.eng = (this.eng || 0) + ((firing ? 1 : 0) - (this.eng || 0)) * Math.min(1, dt * 9);
    const eng = this.eng;
    if (s.burn && firing) this.bT = Math.min(BURN, (this.bT || 0) + dt * this.F);
    this.sound?.set(eng * 0.95);
    s.rumble = eng > 0.02 ? 0.011 * eng : 0;
    if (eng > 0.05 && (this.hapT = (this.hapT || 0) - dt) <= 0) { this.hapT = 0.09; for (const h of G.player.hands || []) G.player.haptic(h, 0.55 + 0.45 * eng * Math.random(), 110); }
    this.coldFn(dt, t, 0.9, eng > 0.3 ? _a.set(0, -0.3 * eng, 0) : null);
    // ---- the Earth in the sight. e: how far it stands off the cross (degrees right, up). It wanders, most of all under
    // thrust; whoever flies pushes the cross back onto it.
    if (!pass) {
      const A = eng > 0.3 ? 1.9 : s.aim ? 0.6 : 0.35;
      const wx = A * (Math.sin(t * 0.83 + 1.3) + 0.6 * Math.sin(t * 2.1 + 0.4)), wy = A * (Math.cos(t * 0.67) + 0.6 * Math.sin(t * 1.7 + 2));
      if (!s.aim) { e.x += ((3.4 - e.x) * 0.25 + wx) * dt; e.y += ((2.3 - e.y) * 0.25 + wy) * dt; this.steer.set(0, 0); }
      else {
        // the crew's own hands (Kids, or an Adult who leaves the stick alone): a touch late, never quite still
        if (this.mine) this.steer.set(I.sx, I.sy); else { const k = Math.min(1, dt * 3.2); this.steer.x += (clamp(e.x / 1.1, -1, 1) - this.steer.x) * k; this.steer.y += (clamp(e.y / 1.1, -1, 1) - this.steer.y) * k; }
        e.x += (wx - this.steer.x * 6) * dt; e.y += (wy - this.steer.y * 6) * dt;
      }
      e.x = clamp(e.x, -6.5, 6.5); e.y = clamp(e.y, -6.5, 6.5);
    }
    const err = Math.hypot(e.x, e.y), onIt = !!s.aim && err < 1.0;
    this.onT = onIt ? (this.onT || 0) + dt : 0;
    if (pass) { SP.earth.scale.setScalar(3.5); _a.copy(this.wdirR).addScaledVector(this.wR, 0.16).addScaledVector(this.wU, 0.1).normalize(); }
    else { SP.earth.scale.setScalar(1); _a.copy(W).addScaledVector(this.wR, Math.tan(e.x * D2R)).addScaledVector(this.wU, Math.tan(e.y * D2R)).normalize(); }
    SP.earth.position.copy(_a).multiplyScalar(1200).add(EYE);
    if (!this.faced) { this.faced = true; SP.face(12, -150); }
    if (pass) SP.sunDir.copy(this.wdirR).multiplyScalar(-0.55).addScaledVector(this.wU, 0.7).addScaledVector(this.wR, -0.35).normalize(); else SP.sunDir.copy(this.sunDirA);
    SP.atmoU.sun.value.copy(SP.sunDir); this.sunA.position.copy(SP.sunDir).multiplyScalar(1400).add(EYE);
    this.reticle.visible = !pass; this.sightM.color.setHex(onIt ? 0x7aff9a : 0xffb040); this.sightM.opacity = 0.8 + (s.aim && !onIt ? 0.2 * Math.sin(t * 9) : 0.15);
    // sunlight through the windows, and the engine's glare coming up off the descent stage under the windows
    this.key.position.copy(SP.sunDir).multiplyScalar(8).add(EYE); this.key.target.position.set(0, 1.2, 0.2); this.key.intensity = 0.32;
    this.lamp2.position.set(0, 1.0, -1.05); this.lamp2.color.setHex(0xffc890); this.lamp2.intensity = eng * (1.3 + 0.5 * Math.sin(t * 37) * Math.sin(t * 23)); this.lamp2.distance = 3;
    this.burnClock.userData.set(`00:${String(Math.max(0, Math.ceil(BURN - (this.bT || 0)))).padStart(2, '0')}`, eng > 0.3 ? '#c02818' : '#200800', true);
    // ---- the hand controller by your right hand leans with whoever is steering
    const hc = C.handController;
    if (hc) { if (!this.hcQ0) this.hcQ0 = hc.quaternion.clone(); hc.quaternion.setFromEuler(new THREE.Euler(-this.steer.y * 0.3, 0, -this.steer.x * 0.3)).multiply(this.hcQ0);
      this.hcGlow.position.copy(hc.position).add(_b.set(0, 0.1, 0)); this.hcGlow.material.opacity = this.cueStick ? 0.5 + 0.4 * Math.sin(t * 6) : 0; }
    // ---- loose things: floating, each turning slowly; under thrust they sink to whatever is beneath them and lie there
    for (const L of this.loose) {
      if (L.floor == null) { C.group.updateMatrixWorld(true); const hit = C.shell ? new THREE.Raycaster(C.group.localToWorld(L.home.clone()), V(0, -1, 0), 0, 2.2).intersectObject(C.shell, true)[0] : null; L.floor = (hit ? C.group.worldToLocal(hit.point.clone()).y : 0.02) + L.r; }
      const p = L.h.position;
      if (eng > 0.3) { L.v.y -= 0.32 * eng * dt; L.v.multiplyScalar(Math.max(0, 1 - dt * 0.4)); L.fell = true; }
      else if (L.fell) { L.v.addScaledVector(_b.copy(L.home).sub(p), 0.22 * dt); L.v.multiplyScalar(Math.max(0, 1 - dt * 0.55)); }
      else { L.v.set(Math.sin(t * 0.21 + L.ph) * 0.004, Math.cos(t * 0.17 + L.ph * 2) * 0.004, Math.sin(t * 0.13 + L.ph * 3) * 0.003); }
      p.addScaledVector(L.v, dt);
      const down = p.y <= L.floor;
      if (down) { p.y = L.floor; if (L.v.y < 0) { if (L.v.y < -0.08) G.audio.click?.(null, 0.05); L.v.y *= -0.22; } L.v.x *= Math.max(0, 1 - dt * 5); L.v.z *= Math.max(0, 1 - dt * 5); }
      const spin = down && eng > 0.3 ? 0 : 1;
      L.h.rotation.x += L.w.x * dt * spin; L.h.rotation.y += L.w.y * dt * spin; L.h.rotation.z += L.w.z * dt * spin;
      if (down && eng > 0.3) { L.h.rotation.x += (Math.round(L.h.rotation.x / Math.PI) * Math.PI - L.h.rotation.x) * Math.min(1, dt * 6); L.h.rotation.z += (Math.round(L.h.rotation.z / Math.PI) * Math.PI - L.h.rotation.z) * Math.min(1, dt * 6); }
    }
    // ---- (3) the Service Module drifting past the window, slowly turning, the Sun full on its torn side
    this.passG.visible = pass; if (!pass) this.lamp.intensity = 0;
    if (pass) {
      const T = this.passT = (this.passT || 0) + dt * this.F, k = T / 20;
      const c = this.passG.position.copy(EYE).addScaledVector(W, 15).addScaledVector(this.wR, lerp(-6.5, 2.2, k)).addScaledVector(this.wU, lerp(-2.6, 1.6, k));
      // its long axis lies across your view; it rolls about it until the blown-out bay (the model's +z side) faces you
      const ax = _a.copy(this.wR).multiplyScalar(0.82).addScaledVector(this.wU, 0.5).addScaledVector(W, -0.28).normalize();
      const toYou = _b.copy(W).negate().addScaledVector(ax, W.dot(ax)).normalize(), side = new THREE.Vector3().crossVectors(ax, toYou);
      this.passG.quaternion.setFromRotationMatrix(_m.makeBasis(side, ax, toYou)).multiply(_q.setFromEuler(new THREE.Euler(Math.sin(T * 0.22) * 0.07, lerp(-1.9, 0.35, ease(T / 13)) + Math.max(0, T - 13) * 0.05, 0)));
      this.pass.SPL.clipSM();
      // the Sun on it: two lamps standing off its two ends on your side, too far from the cabin to light it
      this.flameLight.color.setHex(0xfff4e0); this.flameLight.position.copy(c).addScaledVector(ax, 2.4).addScaledVector(W, -4.2).addScaledVector(this.wU, 3.6); this.flameLight.intensity = 44; this.flameLight.distance = 9.5;
      this.lamp.color.setHex(0xfff4e0); this.lamp.position.copy(c).addScaledVector(ax, -2.6).addScaledVector(W, -4.2).addScaledVector(this.wU, 3.6); this.lamp.intensity = 70; this.lamp.distance = 9.5;
    }
    // ---- the crew
    const look = pass ? this.passG.position : this.aimPt;
    this.lovA.look = C.group.localToWorld(_a.copy(look)).clone(); this.lovA.pose = pass ? (this.passT > 6 ? 'point' : 'idle') : s.aim ? 'work' : 'idle';
    this.haiA.look = pass ? this.lovA.look : null; this.haiA.pose = s.aim && !pass ? 'work' : 'idle';
    this.swiA.pose = s.burn ? 'point' : 'idle'; this.swiA.look = pass ? this.lovA.look : V(0, 1.4, -0.5);
  }

  // ---------- 2. The simulator ----------
  buildSim() {
    const S = simHall(this, 'sim', { year: 1970 }), g = S.g;
    // Mattingly on the platform at the simulator's hatch (wherever the hall puts it), Aaron below with his clipboard
    this.matt = person(g, 'ken_mattingly', V(S.hatch.x, S.hatch.y, S.hatch.z + 0.2), 0.4);
    this.aaron = person(g, 'john_aaron', V(4.8, 0, -0.6), -1.2);
    this.simEng = [['eng_white_shirt', 5.7, -3.2, Math.PI / 2], ['eng_blue_shirt', 5.7, 1.4, Math.PI / 2]].map(([w, x, z, yaw]) => { const P = person(g, w, V(x, 0, z), yaw); sit(P); return P; });
    const ck = new Kit(); ck.box(0.22, 0.3, 0.015, 0x6a4a2a, [0, 0, 0]); ck.box(0.2, 0.26, 0.004, 0xf4f0e8, [0, 0, 0.01]);
    holdProp(this.aaron, ck.mesh(FLAT), 'Left', [0, 0.06, 0.04]);
    this.people.push(this.matt, this.aaron, ...this.simEng);
    const S0 = this.scenes.sim, up = S0.update;
    S0.update = (dt, t) => {
      up?.(dt, t);
      const s = this.s;
      this.aaron.pose = s.aaronTalk ? 'talk' : 'hold'; this.aaron.look = this.matt.g.position.clone().add(V(0, 1.6, 0));
      this.matt.pose = s.mattTalk ? 'talk' : 'idle'; this.matt.look = this.aaron.g.position.clone().add(V(0, 1.6, 0));
      this.simEng.forEach((P) => { P.pose = 'work'; P.look = V(7, 1.1, P.g.position.z); });
    };
  }

  // ---------- 3. Outside: the Service Module let go, then Aquarius ----------
  buildOutside() {
    const g = new THREE.Group();
    const SP = this.SPo = earthSpace(this.G, { earthR: 40 });
    SP.earth.position.set(-180, -60, -420); SP.sunDir.set(0.6, 0.4, 0.5).normalize();
    this.sunO = spaceSun(50); SP.group.add(this.sunO);
    const { D, SPL } = damagedShips(envMap('space')); this.dk = D; this.spl = SPL;
    D.group.rotation.set(0, 0.3, -Math.PI / 2 + 0.1); D.group.position.set(-2, 0.6, -22); g.add(D.group);
    // the power pulse, running from Aquarius back into Odyssey along the tunnel
    this.pulse = glowSprite(0x80c8ff, 1.6, 0); g.add(this.pulse);
    this.addScene('outside', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        const s = this.s;
        SP.atmoU.sun.value.copy(SP.sunDir); this.sunO.position.copy(SP.sunDir).multiplyScalar(1400).add(EYE);
        this.key.position.copy(SP.sunDir).multiplyScalar(80); this.key.target.position.copy(D.group.position); this.key.intensity = 2.4;
        // the Service Module drifts back and turns, showing its open side; later it is far behind, out of sight
        this.smK = s.smSep ? clamp01((this.smK || 0) + dt * this.F / 16) : 0;
        SPL.sm.visible = !s.smGone;
        if (s.smGone) D.group.position.set(0.5, 1.0, -13.5); else D.group.position.set(-2, 0.6, -22);
        SPL.sm.position.set(0, -ease(this.smK) * 13, ease(this.smK) * 5); SPL.sm.rotation.set(ease(this.smK) * 0.25, Math.sin(this.smK * 3) * 0.3, ease(this.smK) * 0.5);
        // Aquarius pushed away; then Odyssey, alone, turns its heat shield toward the way it is falling (and toward you)
        this.lmK = s.lmSep ? clamp01((this.lmK || 0) + dt * this.F / 14) : 0;
        D.lm.position.y = D.nose + 0.15 + D.lmTop + ease(this.lmK) * 30; D.lm.rotation.x = ease(this.lmK) * 0.5;
        // (it turns about the upright through its own middle; Aquarius keeps to her straight line away)
        const turn = ease((this.lmK - 0.25) / 0.75) * 1.0;
        D.csm.quaternion.copy(D.group.quaternion).invert().multiply(_q.setFromAxisAngle(_a.set(0, 1, 0), turn)).multiply(D.group.quaternion);
        SPL.clipCM(); SPL.clipSM();
        // the power pulse
        const a = D.lm.getWorldPosition(new THREE.Vector3()), b = D.csm.localToWorld(V(0, 1.5, 0)), f = (t * 0.6) % 1;
        this.pulse.position.lerpVectors(a, b, f); this.pulse.material.opacity = s.power ? 0.8 * Math.sin(Math.PI * f) : 0;
      } });
  }

  // ---------- 4. Reentry, inside Odyssey ----------
  buildReentry() {
    const g = new THREE.Group();
    const C = this.Cr = cabin('apollo', { seat: 'center' }); g.add(C.group);
    dressCabin(C);
    this.lovR = C.seat(person(C.group, 'lovell', C.crew[0].pos.clone(), Math.PI), 0);
    this.haiR = C.seat(person(C.group, 'haise', C.crew[1].pos.clone(), Math.PI), 1);
    this.people.push(this.lovR, this.haiR);
    const WF = this.winFire = windowFire(); g.add(WF.mesh);   // plasma streaming past every window (js/era3/cm.js)
    this.addScene('reentry', { group: g, bounds: 0.2, indoors: true, airless: true, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true, 0.5); this.G.sky.set(200, -70); },
      update: (dt, t) => {
        const s = this.s;
        this.hK = s.heat ? (this.hK || 0) + dt * this.F / 12 : 0;
        const k = this.hK, glow = k < 0.15 ? k / 0.15 : k < 0.8 ? 1 : Math.max(0, 1 - (k - 0.8) / 0.15);
        const col = new THREE.Color(0xff6a20).lerp(new THREE.Color(0xfff4e0), clamp01((k - 0.25) / 0.3) * (k < 0.7 ? 1 : 0.4));
        WF.set(t, s.heat ? glow : 0, clamp01((k - 0.25) / 0.3) * (k < 0.7 ? 1 : 0.4));
        this.lamp.position.set(0, 2.2, -1.0); this.lamp.color.copy(col); this.lamp.intensity = glow * 3.5; this.lamp.distance = 4;
        if (s.heat && glow > 0.3) C.group.position.set((Math.random() - 0.5) * 0.006 * glow, (Math.random() - 0.5) * 0.006 * glow, 0); else C.group.position.set(0, 0, 0);
        if (s.heat && (this.rT = (this.rT || 0) - dt) <= 0) { this.rT = 3; cabinRumble(this.G, 4, 0.18 * glow + 0.02); for (const h of this.G.player.hands || []) this.G.player.haptic(h, 0.3 * glow, 400); }
      },
      exit: () => { this.lamp.color.setHex(0xffe8c8); } });
  }

  // ---------- 4. Mission Control: the silence, then "Okay, Joe" ----------
  buildMCC() {
    const R = this.R = mcc13(this, M, 'mcc', { screen: (c, w, h) => drawLOS(c, w, h, this.losT || 0, this.s.contact) });
    // cigars, for later
    this.cigars = [R.kranz, R.lieb, ...R.ctl.slice(0, 3)].map((P) => { const k = new Kit(); k.cyl(0.008, 0.008, 0.12, 6, 0x6a4a2a, [0, 0, 0], [0, 0, Math.PI / 2]); const m = k.mesh(FLAT); m.visible = false; holdProp(P, m, 'Right', [0, 0.05, 0.04]); return m; });
    this.smoke = this.cigars.map(() => { const s = glowSprite(0xd8d8d8, 0.2, 0); R.g.add(s); return s; });
    this.scenes.mcc.update = ((up) => (dt, t) => {
      const s = this.s, N = this.G.narration;
      // The clock. While the line about the silence is being said it is carried along with the words (to 4:15 as the
      // line ends); then it ticks on, second by second, to the moment the signal came back.
      if (s.los && !s.contact) {
        this.losT = (this.losT || 0) + dt * (this.fast ? 10 : 1);
        if (N.cur && N.cur.id === 'ch34_14' && this.losP0 != null) this.losT = Math.max(this.losT, lerp(this.losT0, LOS_CONTACT - 12, clamp01((N.progress() - this.losP0) / Math.max(0.05, 1 - this.losP0))));
        this.losT = Math.min(this.losT, LOS_CONTACT);
      }
      up(dt, t);
      const all = [R.kranz, R.lieb, R.capcom, ...R.ctl];
      all.forEach((P, i) => {
        if (s.cheer) { if (P.sitting) sit(P, false); P.pose = i % 3 === 1 ? 'wave' : 'cheer'; } else P.pose = 'idle';
        P.look = V(0, 3.2, -9.9);
      });
      this.cigars.forEach((m) => { m.visible = !!s.cheer; });
      this.smoke.forEach((sp, i) => { const m = this.cigars[i]; if (!s.cheer) { sp.material.opacity = 0; return; } m.getWorldPosition(sp.position); R.g.worldToLocal(sp.position); sp.position.y += 0.15 + ((t * 0.3 + i * 0.37) % 1) * 0.5; sp.material.opacity = 0.25 * (1 - ((t * 0.3 + i * 0.37) % 1)); sp.scale.setScalar(0.15 + ((t * 0.3 + i * 0.37) % 1) * 0.4); });
    })(this.scenes.mcc.update);
  }

  // ---------- 4. Splashdown, and the recovery (as for Apollo 11: js/era3/cm.js, js/era3/recovery.js) ----------
  buildSea() {
    const g = new THREE.Group();
    const S = this.seaM = sea({ size: 6000, col: 0x1a4a7a, sky: 0x8ab8e8, sun: V(0.4, 0.7, -0.4) }); S.position.y = -0.3; g.add(S);
    // the capsule under its three parachutes; afloat, its hatch is turned toward you
    const rig = this.rig = descentRig({ wind: 0 }), cm = this.cmS = rig.group; g.add(cm);
    const YAW = -2.62, CX = -3, CZ = -16, hx = -Math.sin(YAW), hz = -Math.cos(YAW);
    this.splash = glowSprite(0xffffff, 14, 0); g.add(this.splash);
    // USS Iwo Jima, a helicopter carrier, hull down on the horizon: her long flat deck, the island amidships, masts,
    // helicopters spotted on deck
    { const sk = new Kit(), GR = 0x6a7074;
      sk.box(26, 7, 150, GR, [0, 2.5, 0]); sk.box(22, 6, 22, GR, [0, 2.2, -84], [0.12, 0, 0]); sk.box(24, 5, 16, GR, [0, 2.6, 82]); sk.box(30, 1.2, 176, 0x5a5e60, [0, 6.6, 0]);
      sk.box(7, 9, 30, 0x7a8084, [11, 11.6, -6]); sk.box(5, 4, 12, 0x7a8084, [11, 18, -8]); sk.cyl(1.6, 2.0, 5, 8, 0x4a4e50, [11, 20, 2]); sk.cyl(0.25, 0.35, 14, 5, 0x5a5e60, [11, 26, -9]); sk.box(6, 0.3, 0.3, 0x5a5e60, [11, 28, -9]); sk.cyl(0.2, 0.2, 8, 5, 0x5a5e60, [11, 22, -16]);
      for (const z of [-60, -38, 30, 52]) { sk.box(3, 2.4, 9, 0xd8d8d0, [-6, 8.4, z]); sk.box(0.6, 0.8, 7, 0xd8d8d0, [-6, 9.2, z + 7]); }
      const ship = sk.mesh(FLAT); ship.position.set(330, 0, -1150); ship.rotation.y = 0.5; g.add(ship); }
    // the recovery: Helicopter 66 with its hoist and rescue net, the downwash, two rafts, three swimmers
    const H = this.heli = seaKing(); g.add(H.group);
    const Wn = this.hoist = hoistLine(H); g.add(Wn.group); Wn.group.visible = false;
    const wash = this.wash = rotorWash(S); g.add(wash.group);
    const r1 = this.raft1 = raft(), r2 = this.raft2 = raft(); g.add(r1, r2); r1.visible = r2.visible = false;
    const R1 = { x: CX + hx * 3.42, z: CZ + hz * 3.42, yaw: Math.atan2(hz, -hx) }, R2 = { x: CX + 6.3, z: CZ - 1.4, yaw: 0.5 };
    const PICK = this.pick = V(R1.x + hx * 1.75, 0, R1.z + hz * 1.75);
    const HYAW = -1.92, HOVER = 8.4;
    const hov = V(1.66, 0, -0.12).applyAxisAngle(V(0, 1, 0), HYAW), HP = V(PICK.x - hov.x, HOVER, PICK.z - hov.z);
    // the swimmers: one sitting on the collar by the hatch, one in each raft (each his own build and suit shade). The
    // crew are still inside, the hatch shut: the net is on its way down for the first of them.
    const seatOn = (P, h) => { sit(P); P.seatH = h; return P; };
    this.swim = [seatOn(person(rig.cm, 'frogman', V(1.64, 0.44, -1.38), 2.27), 0.5), seatOn(person(r1, 'frogman', V(0.6, RAFT.floor, -1.05), -Math.PI / 2), RAFT.tube - RAFT.floor),
      seatOn(person(r2, 'frogman', V(0.6, RAFT.floor, 0.35), -Math.PI / 2), RAFT.tube - RAFT.floor)];
    this.people.push(...this.swim);
    for (const P of this.swim) P.g.visible = false;
    this.addScene('sea', { group: g, bounds: 0.6, place: { lat: -21.6, year: 1970, sunLon: 27 }, amb: 0.5, fogFar: 4000, mist: 0.05,
      height: () => 0.6,
      sky: () => { this.G.sky.set(60, 38); this.key.position.set(40, 70, -30); this.key.target.position.set(0, 0, -30); this.key.intensity = 2.6; },
      update: (dt, t) => {
        const s = this.s, sea_ = S.userData;
        sea_.update?.(t);
        // descending: from high up, far ahead of you, down a long slant to the water (so the whole fall is in view)
        this.dK = s.chutes ? clamp01((this.dK || 0) + dt * this.F / 26) : 0;
        const down = this.dK >= 1, bx = lerp(-10, CX, this.dK), bz = lerp(-105, CZ, this.dK);
        if (!down) { cm.position.set(bx, lerp(50, 0.2, this.dK), bz); cm.rotation.set(0, YAW, 0); }
        else afloat(cm, S, CX, CZ, { yaw: YAW, sink: 0.32, len: 3.4, wid: 3.4, k: 0.55 });
        if (down && !this.splashed) { this.splashed = true; this.spT = 0; wave(this.G, cm.position, 0.5); sea_.splash?.(CX, CZ, 1.25); }
        if (this.spT != null) this.spT += dt;
        const spT = this.spT || 0, rec = !!s.rec && down;
        if (rec) this.recT = (this.recT || 0) + dt; else this.recT = 0;
        rig.set(t, dt, { drogue: s.chutes ? 1 : 0, mains: s.chutes ? clamp01((this.dK - 0.015) * 6) : 0, down: down ? (rec ? 20 : spT || 0.01) : 0 });
        rig.collar(rec);
        this.splash.position.copy(cm.position).add(_a.set(0, 1.5, 0)); this.splash.material.opacity = down ? Math.max(0, 0.7 - spT * 0.6) : 0; this.splash.scale.setScalar(8 + spT * 6);
        // foam round the capsule, and its green dye marker spreading down the swell
        sea_.wake?.(CX, CZ, down ? (rec ? 3.9 : 3.0) : 0, 0.75); sea_.dye?.(CX - 3.5, CZ - 5, down ? Math.min(11, 3 + (rec ? 30 : spT) * 0.5) : 0, 0.7 * clamp01(spT / 5));
        this.swim.forEach((P, i) => { if (!P.own && P.rig) { P.own = true; P.g.scale.multiplyScalar([1, 0.94, 1.05][i]); const tint = new THREE.Color([0xffffff, 0xffd2b0, 0xb8c8e8][i]); P.g.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color.multiply(tint); } }); } });
        r1.visible = r2.visible = Wn.group.visible = rec; for (const P of this.swim) P.g.visible = rec;
        if (rec) {
          afloat(r1, S, R1.x, R1.z, { yaw: R1.yaw, sink: 0, len: 3.0, wid: 1.5 }); afloat(r2, S, R2.x, R2.z, { yaw: R2.yaw, sink: 0, len: 3.0, wid: 1.5 });
          const [fa, fb, fc] = this.swim; fa.pose = 'wave'; fb.pose = 'idle'; fc.pose = 'idle';
          Wn.floor(_b); _b.y += 1.2; for (const P of this.swim) P.look = _b;
        }
        // Helicopter 66: standing off in a wide circle while the capsule comes down, then in the hover over the raft
        const T = this.recT;
        if (!rec) { const a = t * 0.11 + 0.6; H.group.position.set(CX + 10 + Math.cos(a) * 85, 34 + Math.sin(t * 0.3) * 1.5, CZ - 70 + Math.sin(a) * 34); H.group.rotation.set(0.06, -a, -0.1, 'YXZ'); wash.set(t, dt, 0, 0, 0); }
        else {
          H.group.position.set(HP.x + Math.sin(t * 0.43) * 0.25, HP.y + Math.sin(t * 0.6) * 0.18, HP.z + Math.cos(t * 0.37) * 0.22);
          H.group.rotation.set(Math.sin(t * 0.5) * 0.012 - 0.02, HYAW + Math.sin(t * 0.31) * 0.03, Math.sin(t * 0.41) * 0.015, 'YXZ');
          wash.set(t, dt, HP.x, HP.z, 1, 12);
          // the net on its way down to the raft (about a metre a second)
          const drop = lerp(0.6, HOVER + 2.56 - 1.96 - 0.5, ease(clamp01((T - 1) / 8)));
          Wn.set(t, drop, { yaw: -1.37, sway: 0.6 });
        }
        H.set(t, dt, { rotor: 1 });
      } });
  }

  // ---------- 4. The back room: the board, full ----------
  buildBoardRoom() {
    const g = this.scenes.board.group;
    // the men who worked the problems stand either side of the board (never in front of it), turned to the room
    this.boardFolk = [['ed_smylie', -2.15, -2.2, 0.55], ['eng_white_shirt', 2.15, -2.2, -0.55], ['eng_blue_shirt', -2.75, -1.0, 0.95], ['eng_black', 2.75, -0.9, -1.0]].map(([w, x, z, yaw]) => person(g, w, V(x, 0, z), yaw));
    this.people.push(...this.boardFolk);
    this.scenes.board.update = (dt, t) => { this.boardFolk.forEach((P, i) => { P.pose = this.s.cheer ? (i % 2 ? 'cheer' : 'wave') : 'idle'; P.look = i % 2 ? V(0, 1.6, 1.8) : V(0, 1.9, -2.9); }); };
  }

  // one number of Swigert's count: his voice if there is a clip for it, else a tick; the number shows either way
  // until the clip exists (Kids see it too: it is the story, not an instruction)
  call(n) {
    const G = this.G, id = n === 'ign' ? 'ch34_ign' : 'ch34_cd' + String(n).padStart(2, '0');
    const said = G.narration.blip?.(id, null);
    if (!said) beep(G, null, n === 0 || n === 'ign' ? 0.1 : 0.07, n === 0 ? 1320 : n === 'ign' ? 880 : n <= 3 ? 990 : 660, n === 0 ? 0.5 : 0.12);
    { G.ui.subtitle((LINES[id] || String(n)).toUpperCase(), '', 'Swigert'); this.subT = G.t; }
  }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast, B = this.board;
    Object.assign(s, { aim: 0, burn: 0, power: 0, smSep: 0, smPass: 0, smGone: 0, lmSep: 0, heat: 0, los: 0, contact: 0, chutes: 0, rec: 0, down: 0, cheer: 0, aaronTalk: 0, mattTalk: 0, rumble: 0 });
    this.smK = 0; this.lmK = 0; this.losT = 0; this.losP0 = null; this.dK = 0; this.splashed = false; this.spT = null; this.recT = 0;
    this.e.set(3.4, 2.3); this.bT = 0; this.eng = 0; this.mine = false; this.autoFire = false; this.handsOn = false; this.passT = 0; this.cueStick = 0;
    for (const L of this.loose) { L.h.position.copy(L.home); L.v.set(0, 0, 0); L.fell = false; }
    // 1. Flying by hand
    await this.go(D, 'aquarius', yawTo(350), 0.1, { x: 0, z: 0 });
    s.guide = [0.5, 2.0, 0.3];
    const l1 = D.sayAsync('ch34_01');
    await D.cue('Problem ten'); B.card(9);
    await l1;
    const l2 = D.sayAsync('ch34_02');
    if (D.kids) { await D.cue('Haise'); s.aim = 1; }
    await l2;
    const vr = G.mode !== 'desktop';
    if (!D.kids) {
      // Adults: the ship is yours from here to shutdown
      await D.say('ch34_03');
      s.aim = 1; this.handsOn = true; this.cueStick = 1;
      D.hint(vr ? 'Fly it with Lovell. Push either STICK toward the Earth to bring the crosshair onto it: keep its day-night line on the cross. When you are on it, HOLD the TRIGGER to fire the engine'
        : 'Fly it with Lovell. W A S D: push the crosshair toward the Earth, keep its day-night line on the cross. When you are on it, HOLD SPACE to fire the engine', 16);
      // (an Adult who leaves it alone: Lovell and Haise bring it on, and Swigert starts the burn)
      const t0 = G.t;
      await D.until(() => this.pin.fire || G.t - t0 > (fast ? 2 : 22));
      if (!this.pin.fire) this.autoFire = true;
      this.cueStick = 0; G.ui.showHint('');
    } else await D.until(() => this.onT > 0.6, fast ? 2 : 6);
    // ---- the burn: fourteen seconds of engine (the clock only runs while the engine does)
    if (D.kids) this.autoFire = true;
    this.sound = engineSound(G); s.burn = 1; this.bT = 0;
    bang(G, null, 0.35); hiss(G, null, 0.2, 1.0); cabinRumble(G, 3, 0.5);
    this.call('ign');
    { const f = G.music.files?.[BURN_MUSIC]; if (f) G.music.sting(f, 0.8, { fade: 1 }); else this.score = tension(G); }
    let last = BURN + 1, offT = 0, told = 0;
    await D.until(() => this.bT >= BURN, fast ? 12 : 75, (dt) => {
      const n = BURN - Math.floor(this.bT + 1e-6);
      if (n < last && n >= 1) { last = n; this.call(n); }
      if (!D.kids && !this.autoFire) {
        // let go of the trigger and the engine stops: say so, and after a while Swigert takes it
        if (this.pin.fire) { offT = 0; if (told) { told = 0; G.ui.showHint(''); } }
        else { offT += dt; if (offT > 0.6 && !told) { told = 1; D.hint(vr ? 'The engine has stopped! HOLD the TRIGGER until the count reaches zero' : 'The engine has stopped! HOLD SPACE until the count reaches zero', 8); } if (offT > (fast ? 1 : 6)) this.autoFire = true; }
      }
    });
    // ---- shutdown
    this.bT = BURN; s.burn = 0; this.handsOn = false; this.mine = false; this.autoFire = false; this.freeze(false);
    this.call(0); clank(G, null, 0.25); hiss(G, null, 0.12, 0.8);
    this.sound?.stop(); this.sound = null;
    if (this.score) { this.score.resolve(); this.score = null; } else { G.music.stopSting(1.0); const f = G.music.files?.[BURN_MUSIC_END]; if (f) G.music.sting(f, 0.8); }
    G.ui.showHint('');
    await D.wait(fast ? 0.4 : 2.2);
    if (this.subT) { G.ui.subtitle(''); this.subT = 0; }
    const l4 = D.sayAsync('ch34_04');
    await cueNth(D, 'ch34_04', 'Tick'); B.tick(9);
    await l4;
    await D.wait(fast ? 0.3 : 1.5);
    // 2. The simulator
    await this.go(D, 'sim', yawTo(330), 0.8, { x: 2.6, z: 3.2 });
    s.guide = [3.4, 2.4, 1.6]; s.aim = 0;
    const l5 = D.sayAsync('ch34_05');
    await D.cue('Problem eleven'); B.card(10);
    await l5;
    await D.say('ch34_06');
    s.aaronTalk = 1; await D.say('ch34_07'); s.aaronTalk = 0;
    s.mattTalk = 1; await D.say('ch34_08'); s.mattTalk = 0;
    const l9 = D.sayAsync('ch34_09');
    await cueNth(D, 'ch34_09', 'Tick', 1); B.tick(10);
    await D.cue('Problem twelve'); B.card(11);
    await D.cue('So they send');
    s.power = 1;
    await this.go(D, 'outside', 0, 0.6, { x: 0, z: 0 });
    s.guide = [-3, 2.4, -6];
    await cueNth(D, 'ch34_09', 'Tick', -1); B.tick(11);
    await l9;
    s.power = 0;
    // 3. Letting go: the Service Module seen leaving from outside, then close, from Aquarius's window
    clank(G, null, 0.2); s.smSep = 1;
    const l10 = D.sayAsync('ch34_10');
    await D.cue('And for the first time');
    s.smPass = 1; this.passT = 0;
    await this.go(D, 'aquarius', yawTo(336), 0.6, { x: 0, z: 0 });
    s.guide = [0.5, 2.0, 0.3];
    await l10;
    await D.until(() => this.passT > 5.5, 8);
    await D.say('ch34_11');
    await D.until(() => this.passT > 15, fast ? 2 : 12);
    // back outside: the Service Module far behind; Aquarius is pushed clear
    s.smGone = 1;
    await this.go(D, 'outside', 0, 0.6, { x: 0, z: 0 });
    s.smPass = 0; s.guide = [3.2, 2.6, -5];
    const l12 = D.sayAsync('ch34_12');
    await D.cue('Problem thirteen'); B.card(12);
    await cueNth(D, 'ch34_12', 'Tick'); hiss(G, null, 0.15, 1.2); s.lmSep = 1; B.tick(12);
    await l12;
    await D.say('ch34_13');
    await D.until(() => this.lmK > 0.8, fast ? 1 : 7);
    // 4. Reentry and the silence
    await this.go(D, 'reentry', 0, 1.0, { x: 0, z: 0 });
    s.guide = [0, 2.2, -0.9]; s.heat = 1; this.hK = 0;
    const l14 = D.sayAsync('ch34_14');
    // (the line as recorded says "Four minutes pass"; a corrected line would say "Three minutes pass")
    await cueAny(D, 'ch34_14', 'Three minutes pass', 'Four minutes pass');
    // Mission Control: the clock is just short of the three minutes at which the radio should come back
    s.los = 1; this.losT = this.losT0 = LOS_EXPECTED - 6; this.losP0 = G.narration.cur?.id === 'ch34_14' ? G.narration.progress() : null;
    await this.go(D, 'mcc', yawTo(MCC_SPOT.bearing), 0.8, { x: MCC_SPOT.x, z: MCC_SPOT.z });
    s.guide = [3.5, 2.6, 2.6]; s.heat = 0;
    await l14;
    // the silence: only the clock, and static, until 4:27
    let hb = 0;
    await D.until(() => this.losT >= LOS_CONTACT, fast ? 6 : 40, (dt) => { if ((hb -= dt) <= 0) { hb = 1.1; heartbeat(G, 0.16); if (Math.random() < 0.4) staticBurst(G, 0.5, 0.05); } });
    this.losT = LOS_CONTACT; s.contact = 1; staticBurst(G, 0.5, 0.14);
    await D.say('ch34_15');           // "Okay, Joe." The music starts here, to the end.
    s.cheer = 1;
    await D.wait(fast ? 0.5 : 3);
    // Parachutes and splashdown: it falls for a while under its three mains, and meets the sea on the word
    s.chutes = 1; this.dK = 0.55;
    await this.go(D, 'sea', yawTo(350), 0.8, { x: 0, z: 0 });
    s.guide = [-2, 3, -4];
    this.guideTo(V(-8, 22, -70), 2, 5);
    await D.until(() => this.dK > 0.915 || fast, 14);
    const l16 = D.sayAsync('ch34_16');
    await D.cue('And in Houston'); this.dK = Math.max(this.dK, 1);
    // cheers and cigars, and the board: 13 of 13
    await this.go(D, 'mcc', yawTo(MCC_SPOT.bearing), 0.6, { x: MCC_SPOT.x, z: MCC_SPOT.z });
    s.guide = [3.5, 2.6, 2.6];
    await D.cue('a chalkboard');
    await this.go(D, 'board', 0, 0.6, { x: 0, z: 1.8 });
    s.guide = [2.6, 2.4, -1.9];
    await l16;
    await D.wait(fast ? 0.6 : 3.5);
    // ...and at the capsule: the flotation collar on, the swimmers' rafts, Helicopter 66 letting down its net
    s.rec = 1; this.recT = 0; this.dK = 1;
    await this.go(D, 'sea', yawTo(345), 0.8, { x: 3.2, z: 0.5 });
    s.guide = [7.6, 2.6, -5.5]; rumble(G, 12, 0.12);
    await D.until(() => this.recT > 11 || fast, 14);
    await D.wait(fast ? 0.5 : 1);
  }
}
