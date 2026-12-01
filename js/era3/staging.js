// Era 3: the Saturn V's climb seen from OUTSIDE, for every Moon flight (Apollo 8, 11, 13): the first stage burning
// out and falling away, the five engines of the second lighting, the ring between them and the escape tower going;
// the second stage falling away and the third lighting; and, later, alone in orbit, the third stage's engine firing
// again to throw the ship at the Moon, the Earth dropping behind.
//
//   const A = saturnStaging(chapter, { name: 'ascent' });       (adds the scene)
//   await A.play(D, 'first', 11);     the scene, that part of the climb, for so many seconds ('first' | 'second' | 'tli')
// The rocket lies across your view climbing to the right, the Earth below; you ride alongside the part still flying.
import * as THREE from 'three';
import { loadAll, copy } from './craft.js';
import { SATURN, SAT_Y } from './saturn.js';
import { flameMesh, envMap, clank } from './fx.js';
import { glowSprite, rumble, whoosh } from '../wow/fx.js';
import { earthSpace, moonGlobe } from './worlds.js';

const M = await loadAll(SATURN);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const B = SAT_Y.s2;   // the stack's own zero: the second stage's foot

export function saturnStaging(ch, { name = 'ascent' } = {}) {
  const g = new THREE.Group(), env = envMap('space');
  const SP = earthSpace(ch.G, { earthR: 1500 });
  const st = new THREE.Group(); st.rotation.z = -Math.PI / 2 + 0.14; g.add(st);
  const part = (names) => { const G2 = new THREE.Group(); for (const n of names) { const o = copy(M[n === 'csm' ? 'apollo_csm' : n === 'les' ? 'apollo_les' : 'saturn_' + n], env, 1.0); o.position.y = SAT_Y[n] - B; G2.add(o); } st.add(G2); return G2; };
  const s1c = part(['s1c']), ring = part(['interstage']), s2 = part(['s2']), up = part(['s4b', 'sla', 'csm']), les = part(['les']);
  // engines: five F-1s (kerosene: long and orange), five J-2s and the third stage's one (hydrogen: short, pale blue)
  const five = (r) => [[0, 0], ...[0, 1, 2, 3].map((q) => { const a = Math.PI / 4 + q * Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; })];
  const f1 = five(3.7).map(([x, z]) => { const f = flameMesh(70, 4.2, 'kero'); f.position.set(x, SAT_Y.s1c - B - 4.5, z); s1c.add(f); return f; });
  const j2 = five(2.7).map(([x, z]) => { const f = flameMesh(18, 2.4, 'hydro'); f.position.set(x, -3.4, z); s2.add(f); return f; });
  const j3 = flameMesh(15, 2.0, 'hydro'); j3.position.set(0, SAT_Y.s4b - B - 2.6, 0); up.add(j3);
  const lesF = flameMesh(9, 1.2, 'kero'); lesF.position.set(0, SAT_Y.les - B + 5, 0); les.add(lesF);
  // the retro rockets' puffs on the falling stages, the flash of each separation
  const flash = glowSprite(0xfff0d0, 60, 0); g.add(flash);
  const retro = [0, 1, 2, 3].map((i) => { const p = glowSprite(0xffd0a0, 9, 0); s1c.add(p); p.position.set(Math.cos(i * 1.57 + 0.8) * 5.4, SAT_Y.s1c - B + 4, Math.sin(i * 1.57 + 0.8) * 5.4); return p; });
  const retro2 = [0, 1, 2, 3].map((i) => { const p = glowSprite(0xffd0a0, 7, 0); s2.add(p); p.position.set(Math.cos(i * 1.57 + 0.8) * 5.4, 22, Math.sin(i * 1.57 + 0.8) * 5.4); return p; });
  // the Moon, far ahead along the way they are going (the burn for the Moon is aimed at it)
  const moon = moonGlobe(70, { relief: 0.4 }); moon.position.set(2300, 520, -1500); moon.visible = false; g.add(moon);
  const ZAX = V(0, 0, 1);
  const A = { ph: 'first', T: 0, group: g, SP,
    start(ph) { A.ph = ph; A.T = 0; A.snd = {}; },
    async play(D, ph, secs = 10, { keepTower = false } = {}) {
      A.start(ph); A.keepTower = keepTower;
      if (ch.cur !== name) await ch.go(D, name, 0, 0.6, { x: 0, z: 0 });
      ch.s.guide = [-6.5, 5.2, -6];   // (Astra high on the left, clear of the rocket)
      await D.wait(ch.fast ? 0.7 : secs);
    } };
  const once = (k, fn) => { if (!A.snd[k]) { A.snd[k] = 1; fn(); } };
  const drift = (P, t, back, side, spin) => { const k = Math.max(0, t); P.position.set(side * k * k * 0.5, -back * k * k * 0.5 - k * 2.5 * (back > 0 ? 1 : 0), 0); P.rotation.set(spin * k * 0.5, 0, spin * k * 0.35); };
  ch.addScene(name, { group: g, bounds: 0.4, space: SP, amb: 0, fogFar: 9000,
    enter: () => { if (!A.snd) A.start(A.ph); },
    update: (dt, t) => {
      const T = (A.T += dt * (ch.F || 1)), ph = A.ph, G = ch.G;
      for (const P of [s1c, ring, s2, up, les]) { P.position.set(0, 0, 0); P.rotation.set(0, 0, 0); P.visible = true; }
      let fl = 0, glow = 0, gy = 0;
      if (ph === 'first') {
        // 0-2.6 s the first stage at full thrust; cut-off; it drops back, its retros firing; the J-2s light; the ring; the tower
        const cut = 2.6, on = T < cut ? 1 : Math.max(0, 1 - (T - cut) * 5);
        f1.forEach((f, i) => f.userData.set(on * (0.9 + 0.1 * Math.sin(t * 31 + i)), t + i));
        drift(s1c, T - cut - 0.2, 5.5, 0.25, 0.05); retro.forEach((p) => { p.material.opacity = T > cut + 0.2 && T < cut + 1.3 ? 0.8 : 0; });
        const lit = clamp01((T - cut - 1.0) * 2.5); j2.forEach((f, i) => f.userData.set(lit * (0.85 + 0.15 * Math.sin(t * 29 + i)), t + i));
        drift(ring, T - cut - 3.2, 4.0, -0.15, 0.2);
        if (!A.keepTower) { drift(les, T - cut - 5.2, -16, 3.2, 0.25); lesF.userData.set(T > cut + 5.2 && T < cut + 7 ? 1 : 0, t); les.visible = T < cut + 9; } else lesF.userData.set(0, t);
        j3.userData.set(0, t);
        if (T > cut && T < cut + 0.5) fl = 1 - (T - cut) * 2; if (!A.keepTower && T > cut + 5.2 && T < cut + 5.6) fl = Math.max(fl, 0.5);
        glow = on * 40 + lit * 10; gy = on > lit ? SAT_Y.s1c - B - 20 : -8;
        // you start well back to take in all 110 metres, and close in on the second stage as the first drops away
        // you start well back to take in all 110 metres. The rocket is always GOING somewhere: it climbs steadily to
        // the right, the spent stage is left behind, and when the next engines light what is left surges ahead
        const k = ease((T - cut) / 7), surge = Math.max(0, T - cut - 1.0); st.position.set(-52 + 1.5 * T + 0.2 * surge * surge, 1 + Math.sin(t * 0.3) * 0.3 + 0.25 * T, lerp(-96, -68, k));
        if (T < cut) once('roar', () => rumble(G, 3, 0.5)); if (T > cut) once('sep', () => { clank(G, null, 0.4); whoosh(G, 1.2, 0.2); }); if (T > cut + 1) once('j2', () => rumble(G, 8, 0.25));
        if (!A.keepTower && T > cut + 5.2) once('les', () => whoosh(G, 1.5, 0.3));
      } else if (ph === 'second') {
        s1c.visible = ring.visible = les.visible = false; f1.forEach((f) => f.userData.set(0, t)); lesF.userData.set(0, t);
        const cut = 2.2, on = T < cut ? 1 : Math.max(0, 1 - (T - cut) * 5);
        j2.forEach((f, i) => f.userData.set(on * (0.85 + 0.15 * Math.sin(t * 29 + i)), t + i));
        drift(s2, T - cut - 0.2, 4.5, 0.2, 0.06); retro2.forEach((p) => { p.material.opacity = T > cut + 0.2 && T < cut + 1.2 ? 0.8 : 0; });
        const lit = clamp01((T - cut - 1.2) * 2.5); j3.userData.set(lit * (0.85 + 0.15 * Math.sin(t * 27)), t);
        if (T > cut && T < cut + 0.5) fl = 1 - (T - cut) * 2;
        glow = on * 12 + lit * 6; gy = on > lit ? -8 : SAT_Y.s4b - B - 8;
        const k = ease((T - cut) / 6), surge = Math.max(0, T - cut - 1.2); st.position.set(-58 + 1.5 * T + 0.2 * surge * surge, 1 + Math.sin(t * 0.3) * 0.3 + 0.2 * T, lerp(-56, -46, k));
        if (T < cut) once('roar', () => rumble(G, 2.5, 0.25)); if (T > cut) once('sep', () => { clank(G, null, 0.4); whoosh(G, 1.2, 0.2); }); if (T > cut + 1.2) once('j3', () => rumble(G, 6, 0.2));
      } else {
        // TLI: the third stage, its adapter and the ship, alone; the engine lights again and the Earth falls away behind
        s1c.visible = ring.visible = s2.visible = les.visible = false; f1.forEach((f) => f.userData.set(0, t)); j2.forEach((f) => f.userData.set(0, t)); lesF.userData.set(0, t);
        const lit = clamp01((T - 1.4) * 1.5); j3.userData.set(lit * (0.85 + 0.15 * Math.sin(t * 27)), t);
        glow = lit * 8; gy = SAT_Y.s4b - B - 8;
        // coasting until the engine lights; then it pulls away, faster and faster, out toward the Moon ahead
        { const b = Math.max(0, T - 1.4); st.position.set(-62 + 1.2 * T + 0.8 * b * b, 1 + Math.sin(t * 0.3) * 0.2 + 0.05 * b * b, -34 - 0.3 * b * b); }
        if (T > 1.4) once('j3', () => rumble(G, 12, 0.3));
      }
      for (const p of [...retro, ...retro2]) if (ph === 'tli') p.material.opacity = 0;
      // the Earth: close below on the way up (the Atlantic off Florida); in orbit it turns under you and, at TLI, sinks away
      const drop = ph === 'tli' ? ease((T - 1.4) / 12) : 0;
      SP.earth.position.set(-drop * 700, -1500 - (ph === 'first' ? 70 : ph === 'second' ? 150 : 190) - drop * 420, -150 - drop * 200);   // (at the burn it drops away BEHIND the ship)
      if (A.faced !== ph) { A.faced = ph; if (ph === 'tli') SP.face(-10, 150); else SP.face(30, -72); }
      // the ground streams back beneath the rocket, faster with every stage (so you can see it is moving)
      SP.earth.rotateOnWorldAxis(ZAX, dt * (ch.F || 1) * (ph === 'first' ? 0.012 : ph === 'second' ? 0.02 : 0.03 + 0.03 * drop));
      moon.visible = ph === 'tli'; if (moon.visible) moon.userData.setSun?.(SP.sunDir); SP.sunDir.set(-0.6, 0.55, 0.3).normalize(); SP.atmoU.sun.value.copy(SP.sunDir);
      ch.key.position.copy(SP.sunDir).multiplyScalar(80); ch.key.target.position.copy(st.position); ch.key.intensity = 2.4;
      flash.position.copy(st.position); flash.material.opacity = Math.max(0, fl);
      if (ch.flameLight) { st.updateMatrixWorld(true); ch.flameLight.position.copy(st.localToWorld(V(0, gy, 6))); ch.flameLight.intensity = glow; ch.flameLight.distance = 120; }
    } });
  return A;
}
