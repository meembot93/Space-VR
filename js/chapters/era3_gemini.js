// Era 3, Chapter 5 (n 19): Gemini. Learning to walk, meet and dock in space, 1965-66.
//
// 1. Flashback, in the look of old film: Rice Stadium, "We set sail on this new sea". Then the
//    stadium at dusk, empty, the flags lowered: Kennedy didn't live to see it.
// 2. Houston, the new Mission Control: glowing consoles, the world map, Gene Kranz in his vest.
// 3. Ed White outside Gemini 4 with his gas gun, over the Earth: "the saddest moment of my life".
// 4. Gemini 6 on the pad: the engines light and shut down after one second; inside, Schirra keeps
//    his hand off the ejection handle.
// 5. In Gemini 6, chasing Gemini 7: Adults nudge the hand controller the last few metres.
// 6. Outside: the two ships side by side over the blue Earth (music, the wow), the BEAT ARMY sign,
//    "an object... going north to south", and Jingle Bells on a harmonica and little bells.
// 7. Gemini 8 docked to the Agena, then the stuck thruster: the ships tumbling (you watch from
//    outside: you stay still), Armstrong stops the spin. Inside: "Remember his calm."
import { prop3 } from '../era3/props3.js';
import * as THREE from 'three';
import { dressMCC } from '../era3/dressing.js';
import { whiteRoom } from '../era3/whiteroom.js';
import { Kit, FLAT } from '../kit.js';
import { Chapter3, D2R, yawTo, bearing } from '../era3/base.js';
import { person, makeFolk, sit, wear, mccChair } from '../era3/folk.js';
import { loadAll, copy, Rocket } from '../era3/craft.js';
import { cabin, panelLamp, dressCabin } from '../era3/cabin.js';
import { Puffs, envMap, staticBurst, breath, beep, tune, JINGLE, hiss, bang, masterAlarm, clank } from '../era3/fx.js';
import { earthSpace, groundPlane, sea, spaceSun } from '../era3/worlds.js';
import { surfMat, quad, chair, lattice, floodTower } from '../era3/sets.js';
import { riceStadium, capeDressing } from '../era3/places.js';
import { holdProp } from '../people.js';
import { glowSprite, glowPoints, whoosh } from '../wow/fx.js';
import { canvasTex, lerp, damp } from '../util.js';
import { rng, noise2 } from '../shapes.js';
import { grove } from '../trees.js';

const M = await loadAll(['craft/gemini', 'craft/titan2_glv', 'craft/agena', 'craft/mission_control', 'props/helmet_gemini']);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Vector3();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const TITAN_AT = V(0, 0, -75);   // Gemini 6's Titan on its pad

export default class Gemini extends Chapter3 {
  constructor(G) {
    super(G, 19);
    this.start = { pos: V(0, 0, 0), yaw: 0 };
    Object.assign(this.s, { kennedy: 0, riceDusk: 0, gun: 0, inside: 0, abort: 0, chase: 0, nudge: 0, sign: 0, docked: 1, spin: 0, undock: 0, calm: 0 });
    riceStadium(this, 'stadium');
    this.buildMCC(); this.buildEVA(); this.buildPad(); this.W = whiteRoom(this, { name: 'white', crew: ['schirra', 'stafford'], craft: 'gemini', sign: 'PAD 19  ·  WHITE ROOM', place: { lat: 28.5, year: 1965, sunLon: 260 }, sunAz: 120 }); this.buildCabin(); this.buildFormation(); this.buildG8();
    Object.assign(G.narration.radio, { ch19_07: 'nasa', ch19_13: 'nasa', ch19_17: 'nasa' });
  }

  // ---------- 2. Mission Control, Houston ----------
  buildMCC() {
    const g = new THREE.Group();
    const mc = copy(M.mission_control, envMap('room'), 0.6); g.add(mc); dressMCC(g, { seed: 1, mission: 'GEMINI' });
    // the controllers at their consoles (headsets on), and Gene Kranz in his white vest
    this.ctl = [];
    const seats = [[-4.5, 3.8], [-1.5, 3.8], [1.5, 3.8], [4.5, 3.8], [-3.0, 1.8], [0.0, 1.8], [3.0, 1.8]];   // in the console rows' chairs
    seats.forEach(([x, z], i) => { const P = makeFolk({ kind: 'shirt', coat: [0xeeeee8, 0xd8e0e8, 0xe8e4dc][i % 3], tie: [0x2a2a4a, 0x5a2a2a, 0x2a4a2a][i % 3], glasses: i % 3 === 1, headset: true, seed: 600 + i }); P.g.position.copy(mccChair(x, z)); P.g.rotation.y = Math.PI; sit(P); P.look = V(x * 0.3, 2.2, -9); g.add(P.g); this.ctl.push(P); });
    this.kranz = person(g, 'kranz', V(0.9, 0, 6.35), Math.PI); this.kranz.look = V(0, 3, -9);
    this.people.push(...this.ctl, this.kranz);
    // the big world map at the front, with the ship's track crawling across it
    const mapTex = canvasTex(1024, 384, (c, w, h) => drawMap(c, w, h, 0));
    this.map = new THREE.Mesh(new THREE.PlaneGeometry(12, 4.5), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false })); this.map.position.set(0, 3.2, -9.9); g.add(this.map); this.mapTex = mapTex;
    this.addScene('mcc', { group: g, bounds: 1.2, indoors: true, place: { lat: 29.6, year: 1965, sunLon: 80 }, amb: 0.05, fogFar: 300,
      sky: () => { this.G.sky.set(200, -20); this.G.sky.hemi.intensity = 0.9; this.lamp.position.set(0, 5, 4); this.lamp.intensity = 4.0; this.lamp.distance = 22; this.lamp2.position.set(0, 3.5, -8); this.lamp2.color.setHex(0x9ac8ff); this.lamp2.intensity = 1.2; this.lamp2.distance = 12; },
      exit: () => { this.lamp2.color.setHex(0xfff0dc); },
      update: (dt, t) => { this.mapAcc = (this.mapAcc || 0) + dt; if (this.mapAcc > 0.25) { this.mapAcc = 0; drawMap(this.mapTex.image.getContext('2d'), 1024, 384, t); this.mapTex.needsUpdate = true; } } });
  }

  // ---------- 3. Ed White's spacewalk ----------
  buildEVA() {
    const g = new THREE.Group();
    const ship = new THREE.Group(); ship.position.set(1.4, 0.4, -6.5); ship.rotation.set(0.2, 0.5, Math.PI / 2 - 0.15); g.add(ship); this.g4 = ship;
    { const c = copy(M.gemini, envMap('space'), 1.1), bb = new THREE.Box3().setFromObject(c), sz = bb.getSize(new THREE.Vector3()); ship.add(c);
      const ax = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z', o = ['x', 'y', 'z'].filter((k) => k !== ax);
      const L = sz[ax] / 5.8;   // (measured on the model, 5.8 long: adapter to 1.8, the cabin's cone 1.28 → 0.5 wide to 4.1, then the nose)
      this.hull = { axis: ax, lo: bb.min[ax], hi: bb.max[ax], rAt: (y) => { const u = (y - bb.min[ax]) / L; return L * (u < 1.8 ? 1.45 : u < 4.1 ? 1.28 - (u - 1.8) / 2.3 * 0.78 : 0.5); }, hatchY: bb.min[ax] + 2.8 * L }; }   // the hull's outline, for the umbilical to go round
    this.white = person(g, 'ed_white', V(-0.8, 0.6, -4.4), 0.4); wear(this.white, copy(M.helmet_gemini), { lift: -0.05, size: 1 }); this.people.push(this.white);
    // the gas gun in his right hand: a little two-pronged pistol, puffing
    // (Ed White's real Hand-Held Manoeuvring Unit, modelled in Blender: tools/blender/props3.py. Its two side nozzles
    // blow BACKWARD, past you, and tow you the way it points; the code-shape pistol stays only if the model can't load)
    const gun = new THREE.Group(); this.gun = gun;
    const hh = prop3('hhmu');
    if (hh) gun.add(hh); else { const gk = new Kit(); gk.box(0.05, 0.12, 0.05, 0xc8c8c0, [0, 0, 0]); gk.box(0.24, 0.03, 0.03, 0xd8a040, [0, 0.05, -0.08], [0, Math.PI / 2, 0]); gun.add(gk.mesh(FLAT)); }
    g.add(gun);
    // the gas: a white jet streaming back from each side nozzle, thinning as it goes
    this.jets = [];
    for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const f = glowSprite(0xffffff, 0.05 + k * 0.05, 0); f.userData = { sx, k }; gun.add(f); this.jets.push(f); }
    // Free flight (Adults: squeeze the trigger as often and as long as you like; Kids: he flies it himself).
    // One set of physics for both: gas streams back out of the two side nozzles, so the push is the way the
    // gun points; with nothing to stop you, you keep drifting; the umbilical (7.5 m) stops you at its end.
    this.fly = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.autoDir = null;
    this.umb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0, 1)]), 20, 0.03, 5), new THREE.MeshLambertMaterial({ color: 0xd8c060 })); ship.add(this.umb); this.umb.frustumCulled = false;
    const SP = this.SP = earthSpace(this.G, { earthR: 400 }); SP.earth.position.set(40, -500, -260); SP.face(26, -100);   // White floated out over Texas and the Gulf
    SP.sunDir.set(-0.5, 0.5, 0.5).normalize();
    this.sun = spaceSun(60); SP.group.add(this.sun);
    this.addScene('eva', { group: g, bounds: 0.4, suit: 0xe4e4e0, suitRing: 0xa8acb0, space: SP, amb: 0, fogFar: 9000,
      exit: () => { if (this.gun.parent !== g) g.add(this.gun); this.gun.visible = false; }, dispose: () => { this.gun.removeFromParent(); },   // (the gun stayed in your hand through the rest of the chapter)
      update: (dt, t) => {
        const s = this.s, W = this.white;
        SP.earth.rotation.y += dt * 0.01; SP.atmoU.sun.value.copy(SP.sunDir); this.sun.position.copy(SP.sunDir).multiplyScalar(2600).add(V(0, 1.6, 0));
        this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 2.2;
        // You ARE Ed White: floating outside on the gold umbilical, Gemini 4 hanging in front of you over the
        // Gulf. The ship drifts and tips slowly round you (you stay still); a squeeze of the gas gun pushes you
        // off a little; at the end you are drawn back to the open hatch.
        W.g.visible = false;
        const back = s.inside ? clamp01((this.backT = (this.backT || 0) + dt * 0.22 * this.F)) : 0;
        this.scoot = 0;
        if (!this.eyeW) { this.eyeW = new THREE.Vector3(); this.g4Home = this.g4.position.clone(); this.g4Rot = this.g4.rotation.clone(); }
        this.G.camera.getWorldPosition(_b); this.eyeW.lerp(_b, this.eyeW.lengthSq() ? 0.02 : 1);
        const P = this.g4.position.copy(this.g4Home).add(V(Math.sin(t * 0.11) * 0.5, Math.sin(t * 0.09) * 0.35, Math.cos(t * 0.07) * 0.4 + 0.5)).sub(this.fly);   // you fly: the ship slides the other way
        P.lerp(_a.copy(this.eyeW).add(V(1.0, -1.7, -3.6)), ease(back) * 0.8);
        this.g4.rotation.set(this.g4Rot.x + Math.sin(t * 0.08) * 0.18, this.g4Rot.y + Math.sin(t * 0.05) * 0.35 + t * 0.012, this.g4Rot.z + Math.sin(t * 0.06) * 0.12);
        // the gas gun: in your right hand if you hold a controller, else floating by your right hand's place
        const hand = this.G.player?.hands?.find?.((h) => h.side === 'right' && h.src);
        { const gun = this.gun;
          if (hand && gun.parent !== hand.grip) { hand.grip.add(gun); gun.position.set(0, -0.02, -0.02); gun.rotation.set(-0.5, 0, 0); gun.scale.setScalar(1); }   // its grip in your palm, pointing where the controller points
          if (!hand) { if (gun.parent !== g) g.add(gun); g.worldToLocal(gun.position.copy(this.eyeW).add(V(0.24, -0.34, -0.42))); } }
        // which way the gun points (its nozzles blow the other way)
        const hands = this.G.player?.hands || [], held = s.gun && !this.kidsFly && (hands.some((h) => h.src && h.trig) || this.G.player?.mouseHeld);
        if (!hand) { if (this.autoDir) _q.setFromUnitVectors(_a.set(0, 0, -1), this.autoDir); else this.G.camera.getWorldQuaternion(_q); this.gun.quaternion.slerp(_q, 1 - Math.exp(-dt * 6)); }
        this.gun.updateWorldMatrix(true, false); const aim = this.gun.getWorldDirection(_c).negate();
        const firing = !!s.gun && (held || !!this.autoDir);
        if (firing) { this.vel.addScaledVector(aim, 0.5 * dt * this.F); this.hissT = (this.hissT || 0) - dt; if (this.hissT <= 0) { this.hissT = 0.45; hiss(this.G, null, 0.09, 0.6); for (const h of hands) if (h.src) this.G.player.haptic(h, 0.35, 120); } } else this.hissT = 0;
        if (this.vel.length() > 1.2) this.vel.setLength(1.2);
        if (!s.gun) this.vel.multiplyScalar(Math.exp(-dt * 1.5));   // (the umbilical is being hauled in)
        { // the umbilical goes taut 7.5 m from the hatch, and you cannot pass through the ship
          const H = this.hull, ax = H.axis, sh = this.g4, e = sh.worldToLocal(_a.copy(this.eyeW)), r = _b.copy(e); r[ax] = 0;
          const d = r.length(), need = H.rAt(e[ax]) + 0.75;
          if (e[ax] > H.lo - 0.75 && e[ax] < H.hi + 0.75 && d < need) { const n = r.multiplyScalar(1 / Math.max(0.01, d)).transformDirection(sh.matrixWorld); this.fly.addScaledVector(n, (need - d) * Math.min(1, dt * 8)); const vn = this.vel.dot(n); if (vn < 0) this.vel.addScaledVector(n, -vn * 1.3); }
          if (this.hatchW) { const n = _b.copy(this.eyeW).sub(this.hatchW), L = n.length(); n.multiplyScalar(1 / Math.max(0.01, L)); if (L > 7.5) { this.fly.addScaledVector(n, -(L - 7.5) * Math.min(1, dt * 6)); const vn = this.vel.dot(n); if (vn > 0) this.vel.addScaledVector(n, -vn * 1.25); } } }
        this.fly.addScaledVector(this.vel, dt * this.F);
        this.jetK = damp(this.jetK || 0, firing ? 1 : 0, firing ? 14 : 5, dt);
        this.gun.visible = !!s.gun || this.jetK > 0.02;   // only while he steers with it
        for (const f of this.jets) { const { sx, k } = f.userData, d = 0.03 + ((k + (t * 5) % 1) / 4) * 0.34;   // each puff runs back along the jet
          f.position.set(sx * (0.186 + d * 0.2), 0.055, -0.085 + d); f.material.opacity = this.jetK * 0.75 * (1 - d / 0.4); f.scale.setScalar(0.05 + d * 0.5); }
        this.g4.updateMatrixWorld(true);
        // The umbilical: out of the open hatch along the hull's own outward direction, then round to your waist.
        // It never cuts through the ship: every point along it that would fall inside the hull is pushed out to
        // the skin (plus a hand's width), so when the ship is between you and the hatch it bends round the hull.
        { const H = this.hull, sh = this.g4, ax = H.axis, rad = (v) => { const q = v.clone(); q[ax] = 0; return q; };
          const out = rad(V(0.35, 0.35, 0.3)).normalize(), hl = out.clone().multiplyScalar(H.rAt(H.hatchY) * 0.96); hl[ax] = H.hatchY;   // the open hatch, on the cabin's cone
          this.hatchW = sh.localToWorld((this.hatchW || new THREE.Vector3()).copy(hl));
          const w = sh.worldToLocal(_a.copy(this.eyeW).add(V(-0.12, -0.55, -0.1))).clone();
          const p0 = hl.clone(), p1 = hl.clone().addScaledVector(out, 0.55), pts = [p0, p0.clone().addScaledVector(out, 0.25), p1], N = 9;
          const L = p1.distanceTo(w), sag = rad(V(0.3, -0.5, 0.2)).multiplyScalar(Math.min(1, L / 3));
          for (let i = 1; i <= N; i++) { const k = i / N, q = p1.clone().lerp(w, k).addScaledVector(sag, Math.sin(k * Math.PI));
            if (i < N && q[ax] > H.lo - 0.3 && q[ax] < H.hi + 0.3) { const r = rad(q), d = r.length(), need = H.rAt(q[ax]) + 0.15; if (d < need) q.add((d > 0.01 ? r.multiplyScalar(1 / d) : out.clone()).multiplyScalar(need - d)); }
            pts.push(q); }
          this.umb.geometry.dispose(); this.umb.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.02, 6); }
      } });
  }

  // ---------- 4. Gemini 6 on the pad: the one-second shutdown ----------
  buildPad() {
    const g = new THREE.Group(), k = new Kit(), N = noise2(111);
    g.add(groundPlane({ size: 4000, seg: 140, h: (x, z) => (x > 600 ? -2 : (N(x / 60, z / 60) - 0.5) * 0.6 * clamp01((Math.hypot(x, z) - 20) / 60)), color: (x, z, c) => { const m = N(x / 8, z / 8); if (x > 560) c.setRGB(0.72, 0.66, 0.52); else c.setRGB(0.36 + m * 0.1, 0.38 + m * 0.1, 0.25); } }));
    const S = sea({ size: 8000, col: 0x2a5a7a, sky: 0x9ab8d8, sun: V(0.3, 0.4, 0.8) }); S.position.set(4600, -1.2, 0); g.add(S); this.padSea = S;
    k.box(50, 0.3, 40, 0xa8a49c, [TITAN_AT.x, 0.15, TITAN_AT.z]);
    k.box(8, 3.5, 8, 0x7a7e80, [TITAN_AT.x, 1.75, TITAN_AT.z]); k.box(5, 1.0, 5, 0x3a3a3a, [TITAN_AT.x, 3.0, TITAN_AT.z]);
    // the erector, lowered flat beside the pad, and the umbilical tower
    lattice(k, TITAN_AT.x + 14, TITAN_AT.z, 26, 3.2, 3.2, { step: 3.2, col: 0xc8c4b8 });
    lattice(k, TITAN_AT.x - 6, TITAN_AT.z, 2.2, 2.2, 30, { step: 3, col: 0xb84a2a });
    for (const [x, z] of [[-40, -30], [40, -30], [0, 40]]) floodTower(k, TITAN_AT.x + x, TITAN_AT.z + z, Math.atan2(-x, -z), 20);
    g.add(k.mesh(FLAT));
    g.add(capeDressing({ at: TITAN_AT, r: 46, seaX: 560, road: null, seed: 19 }));
    this.puffs = new Puffs(800); g.add(this.puffs.mesh);
    this.titan = new Rocket(g, { parts: [{ M: M.titan2_glv, y: 2.5 }], engines: [{ x: -0.7, z: 0, y: 0.2, len: 6, width: 1.0, kind: 'hyper' }, { x: 0.7, z: 0, y: 0.2, len: 6, width: 1.0, kind: 'hyper' }], size: 0.7, hold: 99, accel: 8, env: envMap('day'), trench: 0, glowEnd: 30, trailEnd: 30 });
    this.titan.place(TITAN_AT.x, 3.5, TITAN_AT.z);
    this.addScene('pad', { group: g, bounds: 1.2, place: { lat: 28.5, year: 1965, sunLon: 260 }, amb: 0.4, fogFar: 3000, mist: 0.03,
      sky: () => { this.G.sky.set(150, 32); this.key.position.copy(TITAN_AT).add(V(40, 60, 60)); this.key.target.position.copy(TITAN_AT); this.key.intensity = 1.0; },
      update: (dt, t) => { this.padSea.userData.update?.(t); this.titan.update(dt, t, this.F); this.puffs.update(this.G, dt * this.F, [2, 0, 1], this.titan.flash || 0); } });
  }

  // ---------- 4-5, 7. Inside a Gemini ----------
  buildCabin() {
    const g = new THREE.Group();
    const C = this.C = cabin('gemini'); g.add(C.group);
    dressCabin(C);
    this.clock = panelLamp(0.09, 0.03, { text: '000:00:00', col: '#200800', mono: true }); C.overlay('timer', this.clock);
    // your crewmate in the right seat (Schirra, then Armstrong), sitting so his head is level with yours
    const sp = C.crew[0];
    this.schirra = C.seat(person(C.group, 'schirra', sp.pos.clone(), Math.PI), 0); wear(this.schirra, copy(M.helmet_gemini), { lift: -0.05, size: 1 });
    this.armstrong = C.seat(person(C.group, 'armstrong', sp.pos.clone(), Math.PI), 0); wear(this.armstrong, copy(M.helmet_gemini), { lift: -0.05, size: 1 }); this.armstrong.g.visible = false;
    this.people.push(this.schirra, this.armstrong);
    // the ejection D-ring between your knees: yellow and black
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), new THREE.MeshLambertMaterial({ map: canvasTex(64, 8, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#1a1a1a' : '#e8c020'; c.fillRect(i * 8, 0, 8, h); } }) })); ring.position.set(0, 1.0, -0.42); ring.rotation.x = 0.6; C.group.add(ring);
    // Gemini 7, out of your window as you close in on it (and the Earth below)
    this.g7 = copy(M.gemini, envMap('space'), 1.1); C.group.add(this.g7); this.g7.visible = false;
    // ...and for Gemini 8, the Agena ahead of your nose: its docking cone coming to meet you (s.dock)
    this.agenaC = new THREE.Group(); this.agenaC.add(copy(M.agena, envMap('space'), 1.1)); C.group.add(this.agenaC); this.agenaC.visible = false;
    this.dockLamp = panelLamp(0.1, 0.035, { text: 'RIGID', col: '#20c040' }); this.dockLamp.position.set(-0.36, 1.6 + 0.2, -0.56); this.dockLamp.rotation.x = -0.3; C.group.add(this.dockLamp); this.dockLamp.visible = false;
    this.winDir = C.dirOf('left');
    const SP = this.SPc = earthSpace(this.G, { earthR: 400 });
    const ax = V(0, 1, 0).cross(this.winDir).normalize();
    SP.earth.position.copy(this.winDir).applyAxisAngle(ax, -60 * D2R).multiplyScalar(470).add(V(0, 1.6, 0)); SP.face(18, -135);
    SP.sunDir.set(0.4, 0.6, 0.4).normalize();
    this.hcIt = this.touchable('nudge', () => (C.handController ? C.handController.getWorldPosition(_a) : C.group.localToWorld(V(0.32, 1.05, -0.46))), { hint: 'Nudge the hand controller on the console by your right hand, gently (TRIGGER)', deskHint: 'Click the hand controller on the console by your right hand', r: 0.15 });
    this.addScene('cabin', { group: g, bounds: 0.25, space: null, amb: 0, fogFar: 9000,
      enter: () => { C.lights(true); },
      exit: () => { this.SPc.exit(); },
      sky: () => { if (!this.s.orbit) this.G.sky.set(140, 30); },
      update: (dt, t) => {
        const s = this.s;
        if (s.orbit && !SP.on) SP.enter(null); if (!s.orbit && SP.on) SP.exit();
        if (SP.on) { SP.update(dt); SP.earth.rotation.y += dt * 0.008; SP.atmoU.sun.value.copy(SP.sunDir); this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 1.5; }
        // Gemini 7 slides closer: from 40 m to 2 m out of the left window; the nudge closes the last bit
        this.g7.visible = !!s.chase;
        if (s.chase) { this.chaseK = damp(this.chaseK || 0, s.nudge ? 1 : 0.75, 0.3 * this.F, dt); const d = lerp(40, 2.4, ease(this.chaseK)); this.g7.position.copy(this.winDir).multiplyScalar(d).add(V(0, 1.6, 0)).add(V(-0.6, 0, 0)); this.g7.rotation.set(Math.PI / 2, 0.3, 0.2); }
        // the docking: the Agena grows in your window from 30 m to touching, a third of the way on each nudge
        this.agenaC.visible = !!s.dock; this.dockLamp.visible = !!s.dock;
        if (s.dock) { this.dockK = Math.min(this.dockGoal ?? 1, (this.dockK || 0) + dt * this.F / 9); const d = lerp(46, 9.7, ease(this.dockK)), sway = (1 - this.dockK) * 0.35;
          this.agenaC.position.copy(this.winDir).multiplyScalar(d).add(V(0.36 + Math.sin(t * 0.5) * sway, 1.6 + Math.cos(t * 0.4) * sway * 0.6, 0));
          this.agenaC.quaternion.setFromUnitVectors(_a.set(0, 1, 0), _b.copy(this.winDir).negate()); this.agenaC.rotateY(t * 0.02);
          this.dockLamp.userData.set('RIGID', '#20c040', this.dockK >= 1); }
        this.missionClock = (this.missionClock || 0) + dt * this.F; const T = this.missionClock + (s.orbit ? 5 * 3600 + 18 * 60 : 0), hh = Math.floor(T / 3600), mm = Math.floor(T / 60) % 60, ss = Math.floor(T % 60);
        this.clock.userData.set(`${String(hh).padStart(3, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, '#200800', true);
        C.lights(true, s.shaking ? 0.85 + 0.15 * Math.sin(t * 29) : 1);
        if (C.handController) C.handController.rotation.x = damp(C.handController.rotation.x, s.nudge && (s.dock || this.chaseK < 0.98) ? 0.25 : 0, 8, dt);
      } });
  }

  // ---------- 6. Side by side: Gemini 6 and 7 ----------
  buildFormation() {
    const g = new THREE.Group();
    const a = copy(M.gemini, envMap('space'), 1.1), b = copy(M.gemini, envMap('space'), 1.1);
    const g6 = new THREE.Group(), g7 = new THREE.Group(); g6.add(a); g7.add(b); g.add(g6, g7);
    g6.position.set(-2.2, 0.4, -8.5); g6.rotation.set(Math.PI / 2, 0, 0.12);    // noses toward you, lying along z
    g7.position.set(1.6, 0.8, -9.0); g7.rotation.set(Math.PI / 2, 0, -0.1);
    this.g6f = g6; this.g7f = g7;
    // the BEAT ARMY sign held up in Gemini 6's window
    this.sign = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), new THREE.MeshBasicMaterial({ map: canvasTex(256, 110, (c, w, h) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a2a6a'; c.font = 'bold 48px sans-serif'; c.textAlign = 'center'; c.fillText('BEAT', w / 2, 48); c.fillText('ARMY', w / 2, 98); }), transparent: true, opacity: 0, toneMapped: false }));
    this.sign.position.set(-1.6, 1.05, -5.2); this.sign.rotation.y = 0.35; g.add(this.sign);
    const SP = this.SP2 = earthSpace(this.G, { earthR: 400 }); SP.earth.position.set(-30, -480, -320); SP.face(20, -115);   // off Baja California
    SP.sunDir.set(0.4, 0.45, 0.6).normalize(); this.sun2 = spaceSun(60); SP.group.add(this.sun2);
    // little thruster puffs as they keep station
    this.padJets = [glowSprite(0xffffff, 0.4, 0), glowSprite(0xffffff, 0.4, 0)]; g6.add(this.padJets[0]); g7.add(this.padJets[1]); this.padJets.forEach((j) => j.position.set(1.1, 2.0, 0));
    this.addScene('formation', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        SP.earth.rotation.y += dt * 0.01; SP.atmoU.sun.value.copy(SP.sunDir); this.sun2.position.copy(SP.sunDir).multiplyScalar(2600).add(V(0, 1.6, 0));
        this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 2.2;
        g6.position.y = 0.6 + Math.sin(t * 0.3) * 0.08; g7.position.y = 0.9 + Math.sin(t * 0.27 + 1) * 0.08;
        this.padJets.forEach((j, i) => { j.material.opacity = Math.sin(t * 1.3 + i * 2) > 0.95 ? 0.7 : damp(j.material.opacity, 0, 8, dt); });
        this.sign.material.opacity = damp(this.sign.material.opacity, this.s.sign ? 1 : 0, 2, dt);
      } });
  }

  // ---------- 7. Gemini 8 and the Agena ----------
  buildG8() {
    const g = new THREE.Group();
    const stack = this.stack = new THREE.Group(); stack.position.set(0, 1.0, -9); g.add(stack);
    const gm = new THREE.Group(); gm.add(copy(M.gemini, envMap('space'), 1.1)); gm.rotation.z = -Math.PI / 2; gm.position.x = -6.8; stack.add(gm); this.g8 = gm;
    const ag = new THREE.Group(); ag.add(copy(M.agena, envMap('space'), 1.1)); ag.rotation.z = Math.PI / 2; ag.position.x = -6.8 + 5.62 + 7.98; stack.add(ag); this.agena = ag;
    this.stuck = glowSprite(0xffffff, 0.8, 0); this.stuck.position.set(0.9, 1.6, 1.0); gm.add(this.stuck);
    const SP = this.SP3 = earthSpace(this.G, { earthR: 400 }); SP.earth.position.set(60, -470, -300); SP.face(28, 118);   // Gemini 8 docked passing China's coast
    SP.sunDir.set(-0.3, 0.5, 0.6).normalize(); this.sun3 = spaceSun(60); SP.group.add(this.sun3);
    this.addScene('g8', { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
      update: (dt, t) => {
        const s = this.s;
        SP.earth.rotation.y += dt * 0.01; SP.atmoU.sun.value.copy(SP.sunDir); this.sun3.position.copy(SP.sunDir).multiplyScalar(2600).add(V(0, 1.6, 0));
        this.key.position.copy(SP.sunDir).multiplyScalar(50); this.key.intensity = 2.2;
        // the spin: slow and growing while docked; after they let go, the Gemini alone spins up fast
        this.spinW = damp(this.spinW || 0, s.spin === 1 ? 0.8 : s.spin === 2 ? 5.0 : 0, s.spin === 3 ? 0.6 : 0.35, dt);
        if (!s.undock) { stack.rotateOnAxis(V(0.3, 1, 0.5).normalize(), this.spinW * dt * 0.5); }
        else {
          this.agena.position.x += dt * 0.25;   // the Agena drifts off
          if (!this.g8f) { this.g8f = true; stack.updateMatrixWorld(); const wp = gm.getWorldPosition(new THREE.Vector3()), wq = gm.getWorldQuaternion(new THREE.Quaternion()); g.add(gm); gm.position.copy(g.worldToLocal(wp)); gm.quaternion.copy(wq).premultiply(g.getWorldQuaternion(_q).invert()); gm.position.set(-2.6, 1.3, -6.5); }
          gm.rotateOnAxis(V(1, 0.35, 0.2).normalize(), this.spinW * dt);
        }
        this.stuck.material.opacity = s.spin && s.spin < 3 ? (Math.sin(t * 30) > 0 ? 0.9 : 0.4) : damp(this.stuck.material.opacity, 0, 4, dt);
      } });
  }

  beds() { return [
    { kind: 'leaves', at: V(0, 4, -30), vol: 0.05, ref: 40, wide: true, on: (ch) => ch.cur === 'stadium' },
    { kind: 'room', vol: 0.1, on: (ch) => ch.cur === 'mcc' },
    { kind: 'surf', at: V(500, 0, 0), vol: 0.07, ref: 60, wide: true, on: (ch) => ch.cur === 'pad' },
    { kind: 'vent', at: V(0, 1.6, 0), vol: 0.06, ref: 3, on: (ch) => ch.cur === 'cabin' },
  ]; }

  // ---------- The story ----------
  async run(D) {
    const G = this.G, s = this.s, fast = this.fast;
    // 1. The flashback: Rice Stadium
    s.film = 1;
    await this.go(D, 'stadium', 0, 0.1, { x: 0, z: 0 });
    s.guide = [-6, 4.5, -4]; s.kennedy = 1;
    await D.say('ch19_01');
    s.kennedy = 0; s.applause = 1; await D.wait(fast ? 0.3 : 1.5); s.applause = 0;
    s.film = 0; s.riceDusk = 1;
    await D.wait(fast ? 0.3 : 2);
    await D.say(this.pick(D, 'ch19_02', 'ch19_03'));
    await this.musicOut(D);   // hold on the dark stadium and the lowered flags until the trumpet has finished
    await D.wait(fast ? 0.3 : 1);
    // 2. Mission Control
    await this.go(D, 'mcc', 0, 1.2, { x: -1.0, z: 7.4 });
    s.guide = [-4.5, 3.4, 2]; this.kranz.look = this.G.camera.getWorldPosition(_b);
    await D.say('ch19_04');
    this.kranz.look = V(0, 3, -9);
    await D.say('ch19_05');
    // 3. Ed White
    this.fly.set(0, 0, 0); this.vel.set(0, 0, 0); this.autoDir = null;
    await this.go(D, 'eva', 0, 1.2, { x: 0, z: 0 });
    s.guide = [-3.4, 2.4, -3];
    const l6 = D.sayAsync('ch19_06');
    await D.cue('steering'); s.gun = 1;
    this.kidsFly = D.kids;
    if (D.kids) {   // he flies it himself: three squeezes with a drift between, by the same physics
      for (const [x, y, z, on, coast] of [[-0.7, 0.25, -0.65, 2.2, 2.6], [0.9, -0.3, -0.3, 3.4, 2.4], [-0.2, 0.1, 1, 2.6, 1.6]]) {
        this.autoDir = V(x, y, z).normalize(); await D.wait(fast ? 0.2 : on); this.autoDir = null; await D.wait(fast ? 0.1 : coast); }
    } else {
      D.hint(G.mode === 'desktop' ? 'Fly free: hold the mouse button to fire the gas gun. It tows you the way you look, and you keep drifting' : 'Fly free: squeeze the TRIGGER to fire the gas gun. Its jets blow backward and tow you the way it points, and you keep drifting. Go anywhere you like', 12);
      await D.wait(fast ? 0.4 : 16);
      G.ui.showHint('');
    }
    await l6;
    s.gun = 0;
    breath(G, 0.06, 3.4);
    await D.say('ch19_07');
    s.inside = 1;
    await D.wait(fast ? 0.3 : 3);
    // 3b. Pad 19's white room: Wally Schirra and Tom Stafford climb in through Gemini's two hatches
    this.W.reset();
    await this.go(D, 'white', yawTo(this.W.YAW), 1.0, this.W.YOU);
    s.guide = [-1.2, 2.0, -1.2];
    await this.W.play(D);
    // 4. Gemini 6: the shutdown
    await this.go(D, 'pad', yawTo(bearing(TITAN_AT.x, TITAN_AT.z)), 1.2, { x: 0, z: 0 });
    s.guide = [-7, 3.5, -10];
    const l8 = D.sayAsync('ch19_08');
    this.titan.o.hold = 99; await D.cue('The engines light'); this.titan.ignite(G, { listener: V(0, 1.6, 0), puffs: this.puffs, roarVol: 1.6, secs: 1.6 });
    await D.wait(fast ? 0.3 : 1.2); this.titan.reset();
    for (let i = 0; i < 40; i++) this.puffs.emit(TITAN_AT.x + (Math.random() - 0.5) * 6, 3, TITAN_AT.z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 2, 8, 6, 0xd8d4cc, 0.6, 0.4, 0);
    await l8;
    s.orbit = 0; s.chase = 0; this.schirra.g.visible = true; this.armstrong.g.visible = false;
    await this.go(D, 'cabin', 0, 1.0, { x: 0, z: 0 });
    s.guide = this.C.group.localToWorld(V(-1.3, 1.9, -1.2)).toArray(); this.missionClock = 0;
    masterAlarm(G, 1.2, 0.06);
    await D.say('ch19_09');
    // 5. The chase
    // three days later it flies: the count, the Titan climbing away, then up in orbit behind Gemini 7
    await this.go(D, 'pad', yawTo(bearing(TITAN_AT.x, TITAN_AT.z)), 0.8, { x: 0, z: 0 });
    s.guide = [-7, 3.5, -10];
    const l10 = D.sayAsync('ch19_10');
    await this.countdown(D, 5);
    this.titan.o.hold = 2.2;   // (the first try, above, never let go: this time the hold-down releases and it climbs)
    this.titan.ignite(G, { listener: V(0, 1.6, 0), puffs: this.puffs, roarVol: 1.8, secs: 20 });
    await l10;
    await D.until(() => this.titan.T > 10, fast ? 3 : 16);
    s.orbit = 1; s.chase = 1; this.chaseK = 0;
    await this.go(D, 'cabin', 0, 0.8, { x: 0, z: 0 });
    s.guide = this.C.group.localToWorld(V(-1.3, 1.9, -1.2)).toArray();
    await D.wait(fast ? 0.3 : 2);
    if (!D.kids) {
      await D.say('ch19_11');
      await this.ask(D, 'nudge', { hint: this.hcIt.hint, deskHint: this.hcIt.deskHint, after: 1, timeout: 18 });
    }
    s.nudge = 1; hiss(G, null, 0.08, 0.5);
    await D.wait(fast ? 0.5 : 4);
    // 6. Side by side: the wow
    await this.go(D, 'formation', 0, 1.2, { x: 0, z: 0 });
    s.guide = [3.6, 2.6, -3.6];
    const l12 = D.sayAsync('ch19_12');   // the music begins here
    await D.cue('a little sign'); s.sign = 1;
    await l12;
    staticBurst(G, 0.3, 0.1);
    await D.say('ch19_13');
    const l14 = D.sayAsync('ch19_14');
    await D.cue('a harmonica'); tune(G, JINGLE, { reed: true, vol: 0.1, step: 0.3, root: 523 });
    setTimeout(() => { for (let i = 0; i < 10; i++) setTimeout(() => beep(G, null, 0.03, 2600 + Math.random() * 400, 0.12), i * 300); }, 300);
    await l14;
    await D.wait(fast ? 0.3 : 5);
    // 7. Gemini 8
    // first from the left seat: the Agena ahead, and you fly the last metres in (Adults: three nudges of the
    // hand controller; Kids watch it come) until the latches catch. Then the view from outside, docked.
    s.orbit = 1; s.chase = 0; s.nudge = 0; s.dock = 1; this.dockK = 0; this.dockGoal = D.kids ? 1 : 0.25; this.schirra.g.visible = false; this.armstrong.g.visible = true;
    await this.go(D, 'cabin', 0, 1.0, { x: 0, z: 0 });
    s.guide = this.C.group.localToWorld(V(-1.3, 1.9, -1.2)).toArray();
    const l15 = D.sayAsync('ch19_15');
    if (!D.kids) for (let i = 1; i <= 3; i++) { await this.ask(D, 'nudge', { hint: i === 1 ? 'Dock with the Agena: nudge the hand controller on the console by your right hand, three times (TRIGGER)' : '', deskHint: i === 1 ? 'Click the hand controller on the console by your right hand, three times' : '', after: 1, timeout: 14 }); s.nudge = 1; hiss(G, null, 0.08, 0.5); this.dockGoal = 0.25 + i / 4; await D.until(() => this.dockK >= this.dockGoal - 0.02, fast ? 0.4 : 5); s.nudge = 0; }
    this.dockGoal = 1; await D.until(() => this.dockK >= 1, fast ? 1 : 10);
    clank(G, null, 0.5); this.shake?.(0.012, 0.5); await l15; await D.wait(fast ? 0.2 : 1.6);
    s.dock = 0; s.spin = 0; s.undock = 0; this.spinW = 0;
    await this.go(D, 'g8', 0, 1.2, { x: 0, z: 0 });
    s.guide = [-4.0, 2.8, -4];
    await D.wait(fast ? 0.2 : 2.5);
    s.spin = 1;
    await D.say('ch19_16');
    s.spin = 2; s.undock = 1;
    staticBurst(G, 0.3, 0.12);
    await D.say('ch19_17');
    const l18 = D.sayAsync('ch19_18');
    await D.cue('used the landing'); s.spin = 3;
    await l18;
    // inside, with Armstrong: calm
    s.orbit = 1; s.chase = 0; this.schirra.g.visible = false; this.armstrong.g.visible = true;
    await this.go(D, 'cabin', 0, 1.0, { x: 0, z: 0 });
    this.armstrong.look = this.G.camera.getWorldPosition(new THREE.Vector3());
    s.guide = this.C.group.localToWorld(V(-1.3, 1.9, -1.2)).toArray();
    await D.say('ch19_19');
    await D.wait(fast ? 0.3 : 2.5);
  }

  dispose() { for (const S of [this.SP, this.SPc, this.SP2, this.SP3]) S?.dispose(); super.dispose(); }
}

// The big world map at the front of Mission Control: green continents on blue, the orbit's wavy
// track, and the little ship marker crawling along it
function drawMap(c, w, h, t) {
  c.fillStyle = '#0a2a4a'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(120,170,220,0.3)'; c.lineWidth = 1; for (let x = 0; x < w; x += w / 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += h / 12) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = '#2a6a4a';
  const blob = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.closePath(); c.fill(); };
  blob([[0.14, 0.2], [0.3, 0.16], [0.32, 0.3], [0.26, 0.46], [0.22, 0.52], [0.18, 0.4], [0.1, 0.3]]);          // North America
  blob([[0.26, 0.55], [0.32, 0.56], [0.34, 0.68], [0.3, 0.86], [0.27, 0.8], [0.25, 0.64]]);                    // South America
  blob([[0.46, 0.2], [0.56, 0.18], [0.56, 0.3], [0.5, 0.34], [0.46, 0.3]]);                                     // Europe
  blob([[0.46, 0.38], [0.58, 0.38], [0.6, 0.55], [0.55, 0.75], [0.5, 0.72], [0.45, 0.5]]);                      // Africa
  blob([[0.56, 0.16], [0.86, 0.14], [0.9, 0.3], [0.8, 0.44], [0.7, 0.46], [0.62, 0.36]]);                       // Asia
  blob([[0.8, 0.64], [0.9, 0.62], [0.92, 0.74], [0.84, 0.78]]);                                                 // Australia
  c.strokeStyle = '#f0e060'; c.lineWidth = 3; c.beginPath();
  for (let x = 0; x <= w; x += 4) { const y = h * (0.5 - 0.22 * Math.sin(x / w * Math.PI * 2 + 0.6)); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  const px = ((t * 8) % w), py = h * (0.5 - 0.22 * Math.sin(px / w * Math.PI * 2 + 0.6));
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill();
  c.fillStyle = '#f0e060'; c.font = 'bold 18px monospace'; c.fillText('GEMINI', 12, 24);
}
