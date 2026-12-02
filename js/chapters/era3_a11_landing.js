// Era 3, Apollo 11 part 5 (n 26): The landing. 20 July 1969.
//
// No music until "The Eagle has landed": only the engine's hum, breathing, beeps and voices.
// 1. Inside Eagle, standing between Neil and Buzz, the two triangle windows; the descent engine
//    (both face their windows; Neil's right hand is on the stick) lights fifteen kilometres up; the radio drops in and out.
// 2. Program alarm 1202: the yellow light, the master alarm. "Give us a reading..." Houston: Steve
//    Bales and Jack Garman check; "We're go on that alarm."
// 3. Low over the ground: the computer is heading for a crater full of boulders. Neil takes over and
//    flies on past: from here Eagle is really flown (js/era3/lmflight.js). Adults fly it themselves (right stick
//    tilts her to drift, left stick is the engine); for Kids, and for an Adult who leaves the sticks alone, Neil
//    flies it by the same physics. "Sixty seconds." "Forty feet, down two and a half. Picking up some dust."
//    "Thirty seconds.": each call comes when the fuel or the height really gets there.
// 4. "Contact light." "Shutdown." Silence; the dust settles.
// 5. "The Eagle has landed." (The music.) Houston erupts. Kennedy, 1962, over the still grey ground.
import * as THREE from 'three';
import { dressMCC } from '../era3/dressing.js';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo } from '../era3/base.js';
import { person, sit, wear, mccChair } from '../era3/folk.js';
import { loadAll, copy } from '../era3/craft.js';
import { cabin, panelLamp, dressCabin } from '../era3/cabin.js';
import { Puffs, envMap, cabinRumble, staticBurst, quindar, beep, masterAlarm, breath, applause, click } from '../era3/fx.js';
import { moonGround } from '../era3/worlds.js';
import { glowSprite } from '../wow/fx.js';
import { canvasTex, damp, lerp } from '../util.js';
import { rng } from '../shapes.js';
import { lmFlight } from '../era3/lmflight.js';

const M = await loadAll(['craft/mission_control', 'props/helmet_apollo']);
const BOULDERS = [-55, 125], _e = new THREE.Euler(), _p = new THREE.Vector3();
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EYE = V(0, 1.6, 0);
const SUN = V(0.25, 0.18, 0.95).normalize();   // the Sun low behind you (early morning at Tranquility: long shadows)
const FOOT = 3.6, SHADOW_K = SUN.y > 0 ? Math.hypot(SUN.x, SUN.z) / SUN.y : 5;   // (a shadow is this many times longer than the thing is tall)   // your eyes stand this far above the footpads (the cabin sits high on its legs)

// The ground beneath: high up, a cratered plain bent round a small sphere (a near horizon); low
// down, the landing site: West crater and its boulder field on the left, the smooth patch beyond.
const HI_R = 8000;
function highGround() {
  const r = rng(61), craters = [];
  for (let i = 0; i < 110; i++) { const rad = 20 + Math.pow(r(), 2.2) * 230; craters.push([(r() - 0.5) * 3800, (r() - 0.5) * 3800, rad, rad * (0.16 + r() * 0.08)]); }
  const MG = moonGround({ size: 4000, seg: 230, seed: 61, craters, rocks: 0 });
  const p = MG.ground.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * 1.8 - (x * x + z * z) / (2 * HI_R)); }
  MG.ground.geometry.computeVertexNormals(); MG.ground.frustumCulled = false;
  const pivot = new THREE.Group(); MG.group.position.y = HI_R; pivot.add(MG.group);
  return pivot;
}
// the landing site, in its own space: the smooth patch is round (0, 0); West crater at (-60, 120), its
// boulders strewn round it; you come in from +z, heading -z. AREA: the ground Eagle may be flown over.
const CRATERS = [];
const WEST = [-60, 120, 48], AREA = { x0: -170, x1: 170, z0: -130, z1: 560 }, START = { x: -55, z: 440, h: 106, vx: 0, vz: -14, vy: -1.6 };
function siteGround() {
  const r = rng(73), boulders = [];
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = WEST[2] * (0.4 + r() * 1.3); boulders.push([WEST[0] + Math.cos(a) * d, WEST[1] + Math.sin(a) * d, 1.4 + Math.pow(r(), 2) * 3.4]); }
  const craters = [[WEST[0], WEST[1], WEST[2], 9], [70, 330, 30, 6], [-150, 60, 22, 4.5], [110, 120, 14, 3], [-30, -120, 18, 3.5], [40, -260, 34, 6], [-12, -18, 6, 1]];
  CRATERS.push(...craters.filter((c) => c[2] > 10).map(([x, z, R]) => [x, z, R * 1.2]));   // (no landing down in the big ones)
  return moonGround({ size: 1600, seg: 240, seed: 73, craters, flatten: [[0, 0, 14]], boulders, rocks: 1400 });
}

// Eagle's own shadow on the ground ahead (the Sun is low behind her, so it is long): her shape as the Sun sees it
function shadowTex() {
  return canvasTex(128, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.filter = 'blur(2px)'; c.fillStyle = '#000'; c.strokeStyle = '#000'; c.lineCap = 'round';
    const X = (m) => w / 2 + m * w / 10.4, Y = (m) => h - 6 - m * (h - 12) / 7;   // metres across, metres up (feet at the bottom)
    c.lineWidth = 5; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(X(sx * 2.1), Y(2.6)); c.lineTo(X(sx * 4.4), Y(0.15)); c.stroke(); c.beginPath(); c.moveTo(X(sx * 2.1), Y(1.5)); c.lineTo(X(sx * 4.0), Y(0.6)); c.stroke(); c.beginPath(); c.ellipse(X(sx * 4.4), Y(0.1), 7, 5, 0, 0, 7); c.fill(); }
    c.beginPath(); c.moveTo(X(0), Y(2.2)); c.lineTo(X(0), Y(0.15)); c.stroke(); c.beginPath(); c.ellipse(X(0), Y(0.1), 7, 5, 0, 0, 7); c.fill();   // the leg toward you, and its pad
    c.fillRect(X(-2.1), Y(3.2), X(2.1) - X(-2.1), Y(1.5) - Y(3.2));   // the descent stage
    c.beginPath(); c.moveTo(X(-0.7), Y(1.6)); c.lineTo(X(0.7), Y(1.6)); c.lineTo(X(0.5), Y(0.7)); c.lineTo(X(-0.5), Y(0.7)); c.fill();   // its engine bell
    c.beginPath(); c.moveTo(X(-2.0), Y(3.2)); c.lineTo(X(-2.1), Y(5.0)); c.lineTo(X(-1.2), Y(6.1)); c.lineTo(X(1.2), Y(6.1)); c.lineTo(X(2.1), Y(5.0)); c.lineTo(X(2.0), Y(3.2)); c.fill();   // the cabin on top
    c.lineWidth = 3; c.beginPath(); c.moveTo(X(0.9), Y(6.0)); c.lineTo(X(1.3), Y(6.9)); c.stroke(); c.beginPath(); c.arc(X(-0.9), Y(6.5), 5, 0, 7); c.fill();   // aerial and dish
  });
}
// The landing readout on the post between the windows: height, sink rate and fuel, big enough to read at a glance
function drawReadout(c, w, h, F, on, mine) {
  c.fillStyle = '#0a0d0c'; c.fillRect(0, 0, w, h); c.strokeStyle = mine ? '#f8c040' : '#3a3d3c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
  const ft = Math.max(0, Math.round(F.h * 3.281)), dn = F.landed ? 0 : -F.vy * 3.281, fu = F.burn || F.landed, rows = [['HEIGHT', on ? String(ft) : '---', 'feet', '#9af0a0'], [dn < -0.5 ? 'CLIMB' : 'SINK', on ? Math.abs(dn).toFixed(Math.abs(dn) > 9.95 ? 0 : 1) : '---', 'feet a second', dn > 9 ? '#f8c040' : '#9af0a0'], ['FUEL', on && fu ? String(Math.round(F.fuel)) : '---', 'seconds', fu && F.fuel < 31 ? '#ff6040' : fu && F.fuel < 61 ? '#f8c040' : '#9af0a0']];
  rows.forEach(([a, b, u, col], i) => { const y = 14 + i * (h - 28) / 3; c.textAlign = 'center';
    c.fillStyle = '#9aaaa4'; c.font = 'bold 26px sans-serif'; c.fillText(a, w / 2, y + 30); c.fillStyle = col; c.font = 'bold 76px monospace'; c.fillText(b, w / 2, y + 98); c.fillStyle = '#7a8a84'; c.font = '20px sans-serif'; c.fillText(u, w / 2, y + 124);
    if (i) { c.fillStyle = '#2a2d2c'; c.fillRect(16, y, w - 32, 2); } });
}

// Houston's big screen during the descent: altitude and speed, falling
function drawPDI(c, w, h, alt, fuel, alarm) {
  c.fillStyle = '#081018'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(90,160,200,0.25)'; c.lineWidth = 1; for (let x = 0; x < w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = '#c8e0f0'; c.font = 'bold 30px monospace'; c.textAlign = 'left'; c.fillText('APOLLO 11   LM POWERED DESCENT', 24, 44);
  // the descent curve, and Eagle's dot on it
  c.strokeStyle = '#d8e8a0'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 60; i++) { const k = i / 60, x = 60 + k * 560, y = 90 + (1 - Math.pow(1 - k, 2.2)) * 240; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  const k = 1 - Math.pow(clamp01(alt / 15000), 0.45), x = 60 + k * 560, y = 90 + (1 - Math.pow(1 - k, 2.2)) * 240;
  c.fillStyle = '#f8f0a0'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
  c.textAlign = 'right'; c.fillStyle = '#88a8c0'; c.font = '26px monospace'; c.fillText('ALTITUDE', w - 40, 120); c.fillText('FUEL (SEC)', w - 40, 240);
  c.fillStyle = '#f8d080'; c.font = 'bold 56px monospace'; c.fillText(alt > 2000 ? `${(alt / 1000).toFixed(1)} KM` : `${Math.round(alt * 3.28)} FT`, w - 40, 180);
  c.fillStyle = fuel < 35 ? '#f86040' : '#f8d080'; c.fillText(fuel > 120 ? '---' : String(Math.max(0, Math.round(fuel))), w - 40, 300);
  if (alarm) { c.fillStyle = '#f8c020'; c.fillRect(640, 330, 200, 44); c.fillStyle = '#201000'; c.font = 'bold 30px monospace'; c.textAlign = 'center'; c.fillText(`PROG ${alarm}`, 740, 362); }
}

export default class A11Landing extends Chapter3 {
  constructor(G) {
    super(G, 26);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { phase: 'hi', engine: 0, alarm: 0, take: 0, low: 0, landed: 0, cheer: 0, dust: 0, fly: 0 });
    this.buildLM(); this.buildMCC();
    Object.assign(G.narration.radio, { ch26_06: 'nasa', ch26_07: 'nasa', ch26_12: 'nasa', ch26_13: 'nasa', ch26_17: 'nasa', ch26_18: 'tv' });
  }

  // ---------- Inside Eagle ----------
  buildLM() {
    const g = new THREE.Group();
    const C = this.C = cabin('lm'); g.add(C.group);
    // Neil on the left, Buzz on the right, standing at their windows and FACING them, helmets on. You stand between and
    // just behind them (as the narration says), with no body of your own here: there are two men in Eagle, not three.
    // The stick is Neil's: on his armrest, his right hand on it from the first moment to the last (it leans only under
    // his hand, whether the computer, Neil or an Adult's thumbstick is steering); Buzz's left hand is on his own armrest.
    this.neil = C.stand(person(C.group, 'armstrong', C.crew[0].pos.clone(), Math.PI), 0, { turn: 0.12 }); this.buzz = C.stand(person(C.group, 'aldrin', C.crew[1].pos.clone(), Math.PI), 1, { turn: 0.12 });
    dressCabin(C, { stick: 'commander' }).then(() => { if (C.stickGrip) this.neil.ik.RightHand = { to: C.stickGrip, ease: 12 }; });
    for (const P of [this.neil, this.buzz]) wear(P, copy(M.helmet_apollo), { lift: -0.05, size: 1 });
    this.people.push(this.neil, this.buzz);
    this.winL = C.dirOf('left'); this.winR = C.dirOf('right');
    // the program alarm light and the master alarm on the panel, and the mission clock
    this.prog = panelLamp(0.07, 0.03, { text: 'PROG', col: '#c89010' }); C.overlay('dsky', this.prog); this.prog.position.y += 0.1;
    this.master = panelLamp(0.1, 0.035, { text: 'MASTER ALARM', col: '#c02818', font: 'bold 28px sans-serif' }); C.overlay('master', this.master);
    this.clock = panelLamp(0.1, 0.03, { text: '102:33:05', col: '#200800', mono: true }); C.overlay('timer', this.clock);
    // outside: the high plain, the landing site, and the dust
    this.hi = highGround(); g.add(this.hi);
    this.site = siteGround(); g.add(this.site.group);
    this.dust = new Puffs(500, { floor: -50 }); g.add(this.dust.mesh);
    // and a thin sheet of dust streaking out across the ground (two rings, growing and fading in turn)
    const streak = canvasTex(512, 512, (c, w, h) => { const r = rng(4); c.translate(w / 2, h / 2);
      for (let i = 0; i < 260; i++) { const a = r() * 6.28, r0 = w * (0.08 + r() * 0.2), r1 = r0 + w * (0.1 + r() * 0.25); c.strokeStyle = `rgba(225,218,205,${0.08 + r() * 0.25})`; c.lineWidth = 1 + r() * 4; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } });
    this.sheets = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: streak, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; g.add(m); return m; });
    // the smooth patch to aim for: a soft glow on the ground past the boulders
    this.patch = glowSprite(0x9adcff, 26, 0); this.site.group.add(this.patch); this.patch.position.set(0, 1, 0);
    // Eagle's shadow, lying on the ground ahead and to the left (the Sun is behind and to the right)
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 7 * SHADOW_K).rotateX(-Math.PI / 2).translate(0, 0, -3.5 * SHADOW_K), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    this.shadow.rotation.order = 'YXZ'; this.shadow.renderOrder = 1; this.shadow.visible = false; g.add(this.shadow);
    // the flight itself (js/era3/lmflight.js): the same ground, and every rock too big to land on
    { const im = this.site.rocks, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), hz = [];
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); m.decompose(p, q, sc); hz.push([p.x, p.z, sc.x]); }
      this.fl = lmFlight({ height: this.site.height, hazards: hz, avoid: CRATERS, bounds: AREA, home: [0, 0], fuel: 85 }).reset(START); }
    this.inp = { sx: 0, sy: 0, thr: 0 }; this.pin = { sx: 0, sy: 0, thr: 0 };
    // the landing readout, on the face of the post between the windows, just under your line of sight
    this.readTex = canvasTex(256, 416, (c, w, h) => drawReadout(c, w, h, this.fl, false));
    this.readout = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.192), new THREE.MeshBasicMaterial({ map: this.readTex, toneMapped: false })); C.group.add(this.readout);
    { C.group.updateMatrixWorld(true); const hit = C.shell ? new THREE.Raycaster(C.group.localToWorld(V(0, 1.24, 0)), V(0, 0, -1), 0, 1.5).intersectObject(C.shell, true)[0] : null;
      this.readout.position.set(0, 1.24, (hit ? C.group.worldToLocal(hit.point.clone()).z : -0.7) + 0.012); }
    // a glow on the hand controller when it is yours to fly
    this.stickGlow = glowSprite(0xffd060, 0.16, 0); this.stickGlow.visible = false; C.group.add(this.stickGlow);
    this.addScene('lm', { group: g, bounds: 0.15, amb: 0, fogFar: 9000, airless: true,
      enter: () => { C.lights(true, 0.6); this.G.sky.set(100, -60); },
      exit: () => this.freeze(false), dispose: () => this.freeze(false),
      update: (dt, t) => this.updateLM(dt, t) });
  }
  updateLM(dt, t) {
    const s = this.s, G = this.G, C = this.C;
    const sd = SUN, F = this.fl;
    this.key.position.copy(sd).multiplyScalar(300); this.key.target.position.set(0, -40, -200); this.key.intensity = 2.6;
    // the descent: high (sliding by fast, falling), then low over the site (slowing, sinking)
    this.hi.visible = s.phase === 'hi'; this.site.group.visible = s.phase !== 'hi';
    if (s.phase === 'hi') {
      this.hiK = (this.hiK || 0) + dt * this.F;
      const h = Math.max(300, 430 - this.hiK * 3);
      this.hi.position.set(0, EYE.y - h - HI_R, 0); this.hi.rotation.x = -0.3 + this.hiK * 30 / HI_R;
    } else {
      // Low over the site: Eagle is flown (js/era3/lmflight.js) by the computer, then by you or by Neil
      if (s.fly && !F.landed) {
        const inp = this.whoFlies(dt);
        for (let left = Math.min(dt * this.F, 0.6); left > 1e-4; left -= 0.05) F.step(Math.min(left, 0.05), inp);
      }
      // the ground slides by beneath: you stay put, the Moon moves
      const SG = this.site.group, gy = EYE.y - FOOT - F.y + this.site.height(F.x, F.z);   // (gy: the ground right under you)
      SG.position.set(-F.x, EYE.y - FOOT - F.y, -F.z);
      this.patch.material.opacity = s.showPatch ? 0.55 + 0.25 * Math.sin(t * 4) : 0;
      // her shadow on the ground, coming in to meet her as she sinks
      { const sh = this.shadow, k = clamp01((45 - F.h) / 15), L = Math.hypot(sd.x, sd.z), dx = -sd.x / L, dz = -sd.z / L;
        sh.visible = k > 0.01;
        if (sh.visible) { const nx = F.x + dx * F.h * SHADOW_K, nz = F.z + dz * F.h * SHADOW_K, yN = this.site.height(nx, nz), yF = this.site.height(nx + dx * 7 * SHADOW_K, nz + dz * 7 * SHADOW_K);
          sh.position.set(nx - F.x, SG.position.y + yN + 0.08, nz - F.z); sh.rotation.set(Math.atan2(yF - yN, 7 * SHADOW_K), Math.atan2(sd.x, sd.z), 0); sh.material.opacity = 0.6 * k; } }
      // dust streaming out sideways, low and fast, once you're under 40 feet; settling after shutdown
      const dustOn = !s.landed && F.h < 11;
      if (dustOn) {
        const n = Math.round(dt * 260);
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r0 = 1 + Math.random() * 3, sp = 18 + Math.random() * 14; this.dust.emit(Math.cos(a) * r0, gy + 0.15, Math.sin(a) * r0, Math.cos(a) * sp, 0.15, Math.sin(a) * sp, 0.8, 6, 1.8, 0xd8d0c0, 0.5 * clamp01((11 - F.h) / 8), 0.1); }
      }
      this.sheetK = dustOn ? Math.min(1, (this.sheetK || 0) + dt * 0.8) : Math.max(0, (this.sheetK || 0) - dt * 0.25);
      this.sheets.forEach((m, i) => { const ph = (t * 0.9 + i * 0.5) % 1; m.scale.setScalar(0.35 + ph * 1.1); m.rotation.z = i * 1.3; m.position.set(0, gy + 0.3 + i * 0.05, 0); m.material.opacity = this.sheetK * Math.sin(ph * Math.PI) * 0.55 * clamp01((13 - F.h) / 8 + (s.landed ? 1 : 0)); });
      this.dust.update(G, dt);
    }
    if (s.phase === 'hi') this.shadow.visible = false;
    // the readout (a few times a second), the hand controller leaning the way she is tilted, and its glow when it is yours
    if ((this.readT = (this.readT || 0) - dt) <= 0) { this.readT = 0.2; drawReadout(this.readTex.image.getContext('2d'), 256, 416, F, s.phase !== 'hi', this.mine && !F.landed); this.readTex.needsUpdate = true; }
    const tx = s.phase === 'hi' || F.landed ? 0 : F.tx, tz = s.phase === 'hi' || F.landed ? 0 : F.tz, hc = C.handController;
    if (hc) { if (!this.stickQ0) this.stickQ0 = hc.quaternion.clone(); hc.quaternion.setFromEuler(_e.set(-tz * 0.38, 0, -tx * 0.38)).multiply(this.stickQ0);
      this.stickGlow.visible = !!this.cue; if (this.cue) { this.stickGlow.position.copy(hc.position); this.stickGlow.position.y += 0.1; this.stickGlow.material.opacity = 0.45 + 0.3 * Math.sin(t * 6); } }
    // the cabin leans a little with her (about your chest, so the windows swing and you do not)
    C.group.rotation.set(-tz * 0.06, 0, -tx * 0.06); _p.set(0, 1.3, 0).applyEuler(C.group.rotation); const lx = -_p.x, ly = 1.3 - _p.y, lz = -_p.z;
    // the engine: a hum and a slight shake while it burns
    if (s.engine) { this.humT = (this.humT || 0) - dt; if (this.humT <= 0) { this.humT = 5; cabinRumble(G, 7, 0.09); } C.group.position.set(lx + (Math.random() - 0.5) * 0.002, ly + (Math.random() - 0.5) * 0.002, lz); }
    else C.group.position.set(lx, ly, lz);
    // breathing in the helmets now and then
    if (!s.landed && s.engine) { this.brT = (this.brT || 4) - dt; if (this.brT <= 0) { this.brT = 6 + Math.random() * 4; breath(G, 0.05, 3.2); } }
    // the lights
    const al = s.alarm && Math.sin(t * 7) > -0.2;
    this.prog.userData.set('PROG', '#c89010', !!s.alarm); this.master.userData.set('MASTER ALARM', '#c02818', !!al);
    const secs = 102 * 3600 + 33 * 60 + 5 + Math.floor(this.clockT = (this.clockT || 0) + dt * this.F);
    this.clock.userData.set(`${Math.floor(secs / 3600)}:${String(Math.floor(secs / 60) % 60).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, '#200800', true);
    // the crew look out of their windows (Buzz down at his panel when calling numbers)
    this.neil.look = C.group.localToWorld(EYE.clone().addScaledVector(this.winL, 3)); this.buzz.look = s.low && !s.landed ? C.group.localToWorld(EYE.clone().addScaledVector(this.winL, 0.5).addScaledVector(this.winR, 1.6).add(V(0, -0.45, 0))) : C.group.localToWorld(EYE.clone().addScaledVector(this.winR, 3));
  }

  // Who is flying, and what they ask of her: { sx: tilt right, sy: tilt forward, thr: engine up } each -1..1.
  // Before Neil takes over the computer flies for the boulders. Then Neil flies for the smooth patch, until an Adult
  // moves a stick: from then on she is theirs (right stick tilts, left stick up/down is the engine; keys on a desktop).
  whoFlies(dt) {
    const s = this.s, G = this.G, F = this.fl, pl = G.player, I = this.pin;
    if (s.fly < 2) return F.pilot(BOULDERS, { speed: 14, glide: 0.12, base: 66, floorH: 60 }, this.inp);
    I.sx = I.sy = I.thr = 0;
    if (!G.kids && !F.contact) {
      if (G.mode === 'vr') { for (const h of pl.hands) { const ax = h.src && h.gp ? h.gp.axes : null; if (!ax) continue; const x = ax.length >= 4 ? ax[2] : ax[0] || 0, y = ax.length >= 4 ? ax[3] : ax[1] || 0; if (h.side === 'left') I.thr -= y; else { I.sx += x; I.sy -= y; } } }
      else { const k = pl.keys || {}; I.sx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0); I.sy = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); I.thr = (k.KeyR ? 1 : 0) - (k.KeyF ? 1 : 0); }
      for (const a of ['sx', 'sy', 'thr']) I[a] = Math.abs(I[a]) < 0.18 ? 0 : (I[a] - Math.sign(I[a]) * 0.18) / 0.82;   // (a stick at rest is never quite at zero)
      if (!this.mine && (I.sx || I.sy || I.thr)) { this.mine = true; this.cue = 0; G.audio.chime?.(null, 0.3); for (const h of pl.hands || []) pl.haptic(h, 0.5, 120); }
      if (!G.paused) { pl.frozen = true; this.froze = true; }   // (the sticks fly Eagle now: they do not walk or turn you)
    }
    return this.mine ? I : F.pilot(F.home, {}, this.inp);
  }
  freeze(on) { if (!on && this.froze) { this.froze = false; if (!this.G.paused) this.G.player.frozen = false; } }

  // ---------- Houston ----------
  buildMCC() {
    const g = new THREE.Group();
    g.add(copy(M.mission_control, envMap('room'), 0.6)); dressMCC(g, { seed: 4, mission: 'APOLLO 11' });
    const seats = [[-4.5, 3.8, 'eng_white_shirt'], [1.5, 3.8, 'eng_blue_shirt'], [4.5, 3.8, 'eng_black'], [-3.0, 1.8, 'eng_blue_shirt'], [3.0, 1.8, 'eng_white_shirt'], [-1.5, -0.85, 'eng_black']];
    this.ctl = seats.map(([x, z, who]) => { const P = person(g, who, mccChair(x, z), Math.PI); sit(P); P.look = V(x * 0.3, 3, -9); return P; });
    this.bales = person(g, 'bales', mccChair(-1.5, 3.8), Math.PI); sit(this.bales);
    this.garman = person(g, 'jack_garman', V(-2.3, 0, 6.3), Math.PI - 0.1);
    this.duke = person(g, 'duke', mccChair(0, 1.8), Math.PI); sit(this.duke);
    this.kranz = person(g, 'kranz', V(1.4, 0, 6.35), Math.PI + 0.3);
    this.people.push(...this.ctl, this.bales, this.garman, this.duke, this.kranz);
    const tex = this.pdiTex = canvasTex(1024, 384, (c, w, h) => drawPDI(c, w, h, 15000, 999, 0));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 3.2, -9.9); g.add(scr);
    this.addScene('mcc', { group: g, bounds: 1.2, indoors: true, place: { lat: 29.6, year: 1969, sunLon: 118 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(240, 35); this.G.sky.hemi.intensity = 0.9; this.lamp.position.set(0, 5, 4); this.lamp.intensity = 3.2; this.lamp.distance = 22; this.lamp2.position.set(0, 3.5, -8); this.lamp2.color.setHex(0x9ac8ff); this.lamp2.intensity = 1.2; this.lamp2.distance = 12; },
      exit: () => { this.lamp2.color.setHex(0xfff0dc); },
      update: (dt, t) => {
        const s = this.s;
        if ((this.pAcc = (this.pAcc || 0) + dt) > 0.25) { this.pAcc = 0; drawPDI(this.pdiTex.image.getContext('2d'), 1024, 384, s.phase === 'hi' ? 11800 : s.landed ? 0 : this.fl.h, s.phase === 'hi' ? 999 : Math.round(this.fl.fuel), s.alarm ? 1202 : 0); this.pdiTex.needsUpdate = true; }
        const cheer = s.cheer ? 'cheer' : 'idle';
        for (const P of this.ctl) P.pose = cheer;
        this.kranz.pose = cheer; this.duke.pose = s.cheer ? 'cheer' : 'talk';
        this.bales.pose = s.cheer ? 'cheer' : s.alarm ? 'talk' : 'idle'; this.garman.pose = s.cheer ? 'cheer' : s.alarm ? 'talk' : 'idle';
        this.bales.look = s.alarm ? this.garman.g.position.clone().setY(1.6) : V(-0.5, 3, -9); this.garman.look = this.bales.g.position.clone().setY(1.1);
      } });
  }

  beds() { return [
    { kind: 'room', vol: 0.08, on: (ch) => ch.cur === 'mcc' },
    { kind: 'vent', at: V(0, 1.6, 0), vol: 0.04, ref: 3, on: (ch) => ch.cur === 'lm' },
  ]; }

  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    const blip = () => { staticBurst(G, 0.25 + Math.random() * 0.3, 0.12); };
    // 1. Inside Eagle, high up; the engine lights
    Object.assign(s, { phase: 'hi', engine: 0, alarm: 0, take: 0, low: 0, landed: 0, cheer: 0, fly: 0, showPatch: 0 });
    const F = this.fl.reset(START); this.mine = false; this.cue = 0;
    this.hiK = 0; this.clockT = 0;
    await this.go(D, 'lm', 0, 0.1, { x: 0, z: 0 });
    s.guide = [0, 2.3, -0.5];
    await D.say('ch26_01');
    s.engine = 1; cabinRumble(G, 4, 0.25); this.shake(0.006, 1.2);
    const l2 = D.sayAsync('ch26_02');
    await D.wait(fast ? 0.5 : 4); blip(); await D.wait(fast ? 0.3 : 2.5); blip();
    await l2;
    // 2. The alarm
    s.alarm = 1; masterAlarm(G, 2.5, 0.12);
    await D.say('ch26_03');
    await D.say('ch26_04');
    await this.go(D, 'mcc', yawTo(320), 0.6, { x: 6, z: 6 });
    s.guide = [4.2, 2.4, 4.4];
    await D.say('ch26_05');
    await D.say('ch26_06');
    s.alarm = 0;
    await D.say('ch26_07');
    // 3. Low over the site: the boulders ahead
    s.phase = 'low'; F.reset(START); s.fly = 1;
    await this.go(D, 'lm', 0, 0.6, { x: 0, z: 0 });
    s.guide = [0.2, 2.3, -0.5];
    this.guideTo(this.site.group.localToWorld(V(WEST[0], 10, WEST[1])), 2, 0);
    await D.say('ch26_08');
    // Neil takes over: from here she is flown by hand. Neil flies for the smooth patch; an Adult who moves a stick
    // has her from then on (and one who never does is flown down by Neil, as Kids are)
    s.take = 1; s.low = 1; s.fly = 2; F.burn = true; s.showPatch = 1; s.guide = [0.2, 2.3, -0.5];
    if (!D.kids) {
      this.cue = 1;
      D.hint(G.mode === 'desktop' ? 'Fly her in with Neil. W A S D: tilt Eagle to fly forward, left, back, right. R: more engine (slow the fall). F: less (sink faster). Fly past the boulders and set her down on smooth ground'
        : 'Fly her in with Neil. RIGHT stick: tilt Eagle to fly forward, back, left, right. LEFT stick: push up to slow the fall, pull down to sink faster. Fly past the boulders and set her down on smooth ground', 14);
    }
    const l9 = D.sayAsync('ch26_09'), t9 = G.t;
    // the call-outs come when she really gets there: sixty and thirty seconds of fuel, forty feet up
    const said = {}, calls = [['ch26_12', () => F.fuel < 60.5], ['ch26_11', () => F.h < 12.2], ['ch26_13', () => F.fuel < 30.5]];
    let told = '', nudged = false;
    await l9;
    while (!F.contact && !F.landed) {
      const c = calls.find(([id, when]) => !said[id] && when());
      if (c) { said[c[0]] = 1; if (c[0] === 'ch26_11') s.showPatch = 0; await D.say(c[0]); continue; }
      if (!D.kids) {
        if (!this.mine && !nudged && G.t - t9 > (fast ? 3 : 20)) { nudged = true; this.cue = 0; D.hint(G.mode === 'desktop' ? 'Neil is flying her down. Press W A S D any time to steer with him' : 'Neil is flying her down. Move the RIGHT stick any time to steer with him', 6); }
        if (F.assist && F.assist !== told && this.mine) { told = F.assist; D.hint(told === 'fuel' ? 'Fuel is low: Eagle is coming down now. You can still steer a little' : 'Too rocky to land here: Eagle is sliding over to smooth ground', 5); }
      }
      await D.until(() => F.contact || F.landed || calls.some(([id, when]) => !said[id] && when()), 0.5);
      if (G.t - t9 > 240) F.drop();   // (cannot happen: the fuel brings her down long before; but the story must never stick here)
    }
    this.cue = 0; s.showPatch = 0;
    // 4. Contact; shutdown; the dust settles
    beep(G, null, 0.1, 900, 0.3);
    await D.say('ch26_14');
    await D.until(() => F.landed, 6); if (!F.landed) F.drop();
    s.landed = 1; s.fly = 0; F.burn = false; this.freeze(false); this.shake(0.01, 0.5); click(G, null, 0.25);
    if (this.mine) D.hint('Touchdown! You and Neil landed the Eagle', 6);
    await D.say('ch26_15');
    s.engine = 0;
    await D.wait(fast ? 0.5 : 3.5);
    // 5. The Eagle has landed
    await D.say('ch26_16');        // the music begins here, and plays to the end
    await this.go(D, 'mcc', yawTo(320), 0.5, { x: 6, z: 6 });
    s.guide = [4.2, 2.4, 4.4];
    s.cheer = 1; applause(G, null, 7, 0.3);
    await D.say('ch26_17');
    await D.wait(fast ? 0.5 : 2.5);
    s.cheer = 0;
    await this.go(D, 'lm', 0, 0.8, { x: 0, z: 0 });
    s.guide = [0.2, 2.3, -0.5];
    await D.say('ch26_18');
    await D.say(this.pick(D, 'ch26_20', 'ch26_19'));
    await D.wait(fast ? 0.5 : 4);
  }
}
