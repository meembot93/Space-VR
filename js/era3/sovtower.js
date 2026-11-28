// Era 3: the top of the service tower at Baikonur, where every Soviet crew boards (the same deck Gagarin
// climbs in from in era3_gagarin.js, made shareable). The pad technician swings the round hatch cover open,
// each cosmonaut comes along the walkway from the lift, the first one turns and waves to the people below,
// then up the two steps and in through the hatch head first; the cover is swung shut and bolted.
//
//   const T = sovietTower(chapter, rocketModel, { name: 'tower', place: { lat, year, sunLon }, sun: [az, el],
//                         sets: { vostok6: { crew: ['tereshkova'], label: 'ВОСТОК', helmet: model } , ... } });
//   T.use('vostok6'); await chapter.go(D, 'tower', yawTo(T.YAW), 1, T.YOU); await T.play(D);
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { person, makeFolk, wear, Crowd, rows, folkReset } from './folk.js';
import { copy } from './craft.js';
import { envMap, clank } from './fx.js';
import { groundPlane } from './worlds.js';
import { lattice, bus } from './sets.js';
import { baikonurDressing } from './places.js';
import { walkToward } from '../people.js';
import { canvasTex, clamp, lerp, damp } from '../util.js';
import { rng, noise2 } from '../shapes.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (x) => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const _b = new THREE.Vector3();
export const DECK = 31.2;            // the top platform of the service tower, by the hatch

export function sovietTower(ch, rocketM, { name = 'tower', place, sun = [110, 18], sets = {} } = {}) {
  folkReset();
  const T = { YOU: { x: 4.6, z: 1.0 }, YAW: 270, st: { go: 0 }, sets: {}, cur: null };
  const g = new THREE.Group(), k = new Kit(), N = noise2(7);
  g.add(groundPlane({ size: 5000, seg: 120, h: (x, z) => (N(x / 300, z / 300) - 0.5) * 8 * clamp((Math.hypot(x, z) - 150) / 400, 0, 1), color: (x, z, c) => { const m = N(x / 30, z / 30); c.setRGB(0.6 + m * 0.1, 0.55 + m * 0.08, 0.4); } }));
  k.box(70, 0.5, 70, 0xa09c92, [0, 0.25, 0]);
  lattice(k, 7, 0, 5, 5, DECK + 3, { step: 3.12, floors: true });
  k.box(6.2, 0.12, 3.2, 0x5a5a58, [4.0, DECK, 0]);                  // the walkway to the hatch
  for (const sz of [-1.55, 1.55]) { k.box(6.2, 0.05, 0.05, 0xc8c8c0, [4.0, DECK + 1.05, sz]); for (let i = 0; i < 6; i++) k.box(0.05, 1.05, 0.05, 0xc8c8c0, [1.4 + i * 1.1, DECK + 0.52, sz]); }
  k.box(1.6, 2.4, 1.6, 0x6a6e70, [7, DECK + 1.2, 0]);               // the lift cage
  bus(k, 12, 22, -0.4, { col: 0x3a6a9a });
  g.add(baikonurDressing({ rail: -Math.PI / 2, seed: 16 }));
  g.add(k.mesh(FLAT));
  const rocket = copy(rocketM, envMap('day'), 0.9); rocket.position.y = 1.8; g.add(rocket);
  const mkSkin = (name) => { const skinT = canvasTex(2048, 1024, (c, w, h) => { c.fillStyle = '#e4e6e2'; c.fillRect(0, 0, w, h); const rr = rng(61);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${rr() < 0.5 ? '120,124,120' : '255,255,255'},${0.03 + rr() * 0.05})`; c.fillRect(rr() * w, rr() * h, 4 + rr() * 40, 30 + rr() * 200); }
      c.strokeStyle = 'rgba(70,74,72,0.7)'; c.lineWidth = 3; for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); } for (const y of [0.18, 0.5, 0.82]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
      c.fillStyle = 'rgba(60,64,62,0.8)'; for (let i = 0; i <= 12; i++) for (let y = 8; y < h; y += 22) { c.beginPath(); c.arc(i * w / 12 + 9, y, 2.4, 0, 7); c.fill(); c.beginPath(); c.arc(i * w / 12 - 9, y, 2.4, 0, 7); c.fill(); } for (const y of [0.18, 0.5, 0.82]) for (let x = 6; x < w; x += 22) { c.beginPath(); c.arc(x, h * y + 9, 2.4, 0, 7); c.fill(); }
      c.fillStyle = '#b0241c'; c.font = 'bold 150px Georgia, serif'; c.textAlign = 'center'; for (const u of [0.25, 0.75]) c.fillText('СССР', w * u, h * 0.42); c.font = 'bold 84px Georgia, serif'; for (const u of [0.25, 0.75]) c.fillText(name, w * u, h * 0.7);
      c.fillStyle = '#2a2a2a'; c.font = 'bold 22px sans-serif'; for (let i = 0; i < 12; i++) c.fillText(['ЛЮК', 'НЕ БРАТЬСЯ', 'ЗАПРАВКА', 'КОНТРОЛЬ'][i % 4] + ' ' + (i + 3), (i + 0.5) * w / 12, h * 0.9); });
    skinT.wrapS = THREE.RepeatWrapping; skinT.offset.x = 0.5;
    const skin = new THREE.Mesh(new THREE.CylinderGeometry(1.345, 1.345, 5.4, 40, 1, true), new THREE.MeshStandardMaterial({ map: skinT, roughness: 0.55, metalness: 0.15 })); skin.position.set(0, DECK + 1.2, 0); g.add(skin); return skin; };

  { const hk = new Kit(), HX = 1.36, HY = DECK + 1.05;
    hk.cyl(0.52, 0.52, 0.07, 28, 0x8a8e90, [HX, HY, 0], [0, 0, Math.PI / 2]); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; hk.cyl(0.022, 0.022, 0.05, 6, 0x4a4e50, [HX + 0.04, HY + Math.cos(a) * 0.47, Math.sin(a) * 0.47], [0, 0, Math.PI / 2]); }
// the hatch cover on its hinge arm: shut to begin with, the pad technician swings it open for him
    { const ck = new Kit(); ck.cyl(0.5, 0.5, 0.06, 28, 0xc8ccc8, [0.05, 0, 0.55], [0, 0, Math.PI / 2]); ck.cyl(0.42, 0.42, 0.03, 24, 0x9a9e9c, [0.0, 0, 0.55], [0, 0, Math.PI / 2]); ck.cyl(0.1, 0.1, 0.05, 12, 0x6a6e70, [0.1, 0, 0.55], [0, 0, Math.PI / 2]); ck.box(0.03, 0.03, 0.34, 0x4a4e50, [0.13, 0, 0.55]);
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; ck.cyl(0.02, 0.02, 0.03, 6, 0x4a4e50, [0.09, Math.cos(a) * 0.46, 0.55 + Math.sin(a) * 0.46], [0, 0, Math.PI / 2]); }
      ck.box(0.05, 0.07, 0.5, 0x6a6e70, [0.1, 0, 0.2]); ck.cyl(0.035, 0.035, 0.3, 8, 0x4a4e50, [0.06, 0, 0]);
      T.hatchCover = new THREE.Group(); T.hatchCover.add(ck.mesh(FLAT)); T.hatchCover.position.set(HX + 0.02, HY, -0.55); g.add(T.hatchCover); }
    hk.box(0.62, 0.3, 1.0, 0x6a6e70, [1.72, DECK + 0.15, 0]); hk.box(0.3, 0.15, 1.0, 0x6a6e70, [2.16, DECK + 0.075, 0]);     // the steps up to the hatch
    for (const [dy, dz] of [[1.9, 0.7], [1.9, -0.7], [-1.2, 0.9]]) { hk.box(0.14, 0.3, 0.22, 0x5a5e60, [HX + 0.02, HY + dy, dz]); hk.cyl(0.035, 0.035, 2.4, 6, 0x1a1a1a, [HX + 1.2, HY + dy - 0.2, dz], [0, 0, Math.PI / 2 - 0.15]); }
    hk.box(0.05, 0.34, 0.5, 0xc02018, [HX, HY - 1.7, 0.2]); hk.box(0.02, 0.6, 0.06, 0xc02018, [HX + 0.04, HY - 2.1, 0.2]);
    g.add(hk.mesh(FLAT)); }
  const hatch = new THREE.Mesh(new THREE.CircleGeometry(0.45, 28), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#0c0e0c'; c.fillRect(0, 0, w, h); const gl = c.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.5, w * 0.5); gl.addColorStop(0, '#5a5a48'); gl.addColorStop(1, '#0c0e0c'); c.fillStyle = gl; c.fillRect(0, 0, w, h); c.fillStyle = '#3a3e34'; c.fillRect(w * 0.28, h * 0.5, w * 0.44, h * 0.4); c.fillStyle = '#6a5a3a'; c.fillRect(w * 0.33, h * 0.42, w * 0.34, h * 0.12); c.fillStyle = '#1a1c1a'; c.fillRect(w * 0.12, h * 0.2, w * 0.3, h * 0.2); for (let i = 0; i < 10; i++) { c.fillStyle = ['#e8c040', '#40d060', '#e04030'][i % 3]; c.fillRect(w * 0.15 + (i % 5) * w * 0.05, h * 0.24 + Math.floor(i / 5) * h * 0.08, 6, 6); } }) })); hatch.position.set(1.4, DECK + 1.05, 0); hatch.rotation.y = Math.PI / 2; g.add(hatch);

  T.crowd = new Crowd(rows({ x0: 4, x1: 16, z0: 14, rows: 3, yaw: Math.PI, seed: 3 }), { seed: 9, who: ['soviet_citizen', 'soviet_worker', 'soviet_babushka', 'soviet_officer', 'soviet_citizen', 'woman_older'] }); g.add(T.crowd.group); T.crowd.look = V(2, DECK, 0);
  T.tech = makeFolk({ kind: 'coverall', hat: 'cap', coat: 0x3a4a5a, seed: 210 }); T.tech.g.position.set(2.62, DECK, -1.0); T.tech.g.rotation.y = Math.atan2(1.6 - 2.62, -0.7 + 1.0); g.add(T.tech.g);
  ch.people.push(T.tech);
  // each flight's own crew and the name stencilled on the nose cover
  for (const [key, o] of Object.entries(sets)) {
    const S = T.sets[key] = { skin: mkSkin(o.label || 'ВОСТОК'), crew: [] };
    S.crew = o.crew.map((m, i) => { const P = person(g, m, V(7.2, DECK, 0.3 - i * 0.7), -Math.PI / 2); if (o.helmet) wear(P, copy(o.helmet), { lift: -0.05, size: 1 }); P.home = V(7.2 - i * 0.2, DECK, 0.3 - i * 0.7); P.ph = 0; return P; });
    ch.people.push(...S.crew);
  }
  T.use = (key) => {
    T.cur = T.sets[key]; T.st.go = 0; T.open = 0; T.shut = 0;
    for (const S of Object.values(T.sets)) { S.skin.visible = S === T.cur; S.crew.forEach((P) => { P.g.visible = S === T.cur; P.ph = 0; P.c = 0; P.t = 0; P.g.position.copy(P.home); P.g.rotation.order = 'YXZ'; P.g.rotation.set(0, -Math.PI / 2, 0); P.pose = 'idle'; P.look = null; }); }
  };
  T.update = (dt, t) => {
    const F = ch.F || 1, S = T.cur, HY = DECK + 1.05; if (!S) return;
    T.crowd.update(t, dt, T.st.go && !T.shut ? 'wave' : 'idle');
    const want = T.st.go && !T.shut;
    T.open = clamp((T.open || 0) + (want ? dt * F / 2.6 : -dt * F / 1.8), 0, 1); T.hatchCover.rotation.y = ease(T.open) * 2.0;
    const busy = (want && T.open < 1) || (T.shut && T.shutT < 3.2); if (T.shut) T.shutT = (T.shutT || 0) + dt * F;
    T.tech.pose = busy ? 'work' : 'idle';
    let prev = true;
    S.crew.forEach((P, i) => {
      // ph 0 waiting by the lift, 1 along the walkway, 2 (the first one) a wave to the people below, 3 to the steps, 4 up and in, 5 inside
      if (P.ph === 0 && T.st.go && prev) P.ph = 1;
      if (P.ph === 1) { if (walkToward(P, 3.1, 0.2, dt * F, { speed: 1.0, stop: 0.1 })) { P.ph = i ? 3 : 2; P.t = 0; } }
      if (P.ph === 2) { P.pose = 'wave'; P.g.rotation.y = damp(P.g.rotation.y, 0.6, 3, dt); P.look = V(12, 0, 22); P.t += dt * F; if (P.t > 2.6) { P.ph = 3; P.look = null; } }
      if (P.ph === 3) { if (T.open >= 1 && walkToward(P, 2.2, 0, dt * F, { speed: 0.8, stop: 0.08 })) { P.ph = 4; P.c = 0; } else if (T.open < 1) P.pose = 'idle'; }
      if (P.ph === 4) {
        const c = P.c = Math.min(1, P.c + dt * F / 4.2), up = ease(c / 0.3), e = ease((c - 0.3) / 0.45), e2 = ease((c - 0.42) / 0.58), ph = 1.42 * e;
        P.pose = c < 0.25 ? 'walk' : 'hold'; P.g.rotation.order = 'YXZ'; P.g.rotation.y = -Math.PI / 2; P.g.rotation.x = ph;
        const hx = lerp(lerp(2.2, 1.85, up), 0.35, e2), hy = lerp(DECK + 0.3 * up + 0.95, HY - 0.02, e);
        P.g.position.set(hx + Math.sin(ph) * 0.95, hy - Math.cos(ph) * 0.95, 0);
        if (c >= 1) { P.g.visible = false; P.ph = 5; }
      }
      prev = P.ph >= 4 && (P.ph === 5 || P.c > 0.55);
    });
    T.inside = S.crew.every((P) => P.ph === 5);
    const next = S.crew.find((P) => P.ph < 5 && P.ph > 0);
    T.tech.look = busy || !next ? null : next.g.getWorldPosition(_b).setY(DECK + 1.6);
  };
  T.play = async (D) => {
    T.st.go = 1; T.shut = 0; T.shutT = 0;
    await D.until(() => T.inside, ch.fast ? 3 : 40);
    await D.wait(ch.fast ? 0.2 : 0.6);
    T.shut = 1; await D.until(() => T.open <= 0, ch.fast ? 1 : 6); clank(ch.G, V(1.4, DECK + 1.05, 0), 0.4);
    await D.wait(ch.fast ? 0.3 : 2.4);
  };
  ch.addScene(name, { group: g, bounds: 1.2, height: () => DECK, place, amb: 0.7, fogFar: 5000, mist: 0.02,
    sky: () => { ch.G.sky.set(sun[0], sun[1]); },
    update: (dt, t) => T.update(dt, t) });
  return T;
}
