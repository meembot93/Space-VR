// How people move on the Moon (a sixth of the weight, a stiff suit, a heavy pack): nobody glides.
//   const dust = moonDust();  group.add(dust.mesh);  dust.update(dt)
//   const W = moonWalker(P, { height, prints, dust });        P: a person (js/era3/folk.js)
//   W.place(x, z, yaw)                 stand there (a cut: no steps)
//   W.goTo(x, z, { gait, face, speed })  'lope' (the long bounding run), 'hop' (the two-footed kangaroo hop),
//                                        'walk' (short careful steps); face: the way to turn at the end
//   W.update(dt)                       every frame, before the people are animated;  W.busy while on the way
//   W.off()                            hand the body back (a ladder, a cut to somewhere else)
// Each foot is planted on the ground where it lands and stays there until it pushes off (the legs follow by IK,
// js/people.js); the body rises and falls in slow arcs; every landing presses a bootprint (moonsurf.js prints) and
// kicks dust that flies out flat and drops straight back: no air, so no cloud ever hangs.
import * as THREE from 'three';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _vp = new THREE.Vector4();
const G_MOON = 1.62;

// Kicked dust: every grain flies its own arc and vanishes where it lands
export function moonDust(N = 1400) {
  const p0 = new Float32Array(N * 3), v0 = new Float32Array(N * 3), t0 = new Float32Array(N).fill(-99), sz = new Float32Array(N);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p0, 3)); g.setAttribute('vel', new THREE.BufferAttribute(v0, 3)); g.setAttribute('born', new THREE.BufferAttribute(t0, 1)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { now: { value: 0 }, px: { value: 600 } }, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec3 vel; attribute float born, sz; uniform float now, px; varying float vA;
      void main(){ float a = now - born, land = 2.0 * vel.y / ${G_MOON.toFixed(2)};
        vec3 p = position + vel * a + vec3(0.0, -${(G_MOON / 2).toFixed(3)} * a * a, 0.0);
        vA = (a >= 0.0 && a < land) ? 0.9 * smoothstep(0.0, 0.04, a) * (1.0 - smoothstep(land * 0.8, land, a) * 0.6) : 0.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(sz * px / -mv.z, 1.0, 40.0); if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = 1.0 - smoothstep(0.25, 0.5, length(c)); if (vA * d < 0.02) discard; gl_FragColor = vec4(vec3(0.66, 0.64, 0.6), vA * d);
      #include <colorspace_fragment>
    }` });
  const mesh = new THREE.Points(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.name = 'moon_dust';
  mesh.onBeforeRender = (r, s, cam) => { r.getCurrentViewport(_vp); mat.uniforms.px.value = cam.projectionMatrix.elements[5] * _vp.w * 0.5; };
  let n = 0, now = 0;
  const D = {
    mesh,
    update(dt) { now += dt; mat.uniforms.now.value = now; },
    // a kick at (x, y, z): `count` grains thrown mostly along (dx, dz) in a flat fan
    kick(x, y, z, dx, dz, count = 26, power = 1) {
      const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      for (let i = 0; i < count; i++) {
        const q = n++ % N, a = (Math.random() - 0.5) * 2.2, c = Math.cos(a), s = Math.sin(a), sp = (0.5 + Math.random() * 1.9) * power, el = 0.12 + Math.random() * 0.5;
        p0[q * 3] = x + (Math.random() - 0.5) * 0.14; p0[q * 3 + 1] = y + 0.01; p0[q * 3 + 2] = z + (Math.random() - 0.5) * 0.14;
        v0[q * 3] = (dx * c - dz * s) * sp * Math.cos(el); v0[q * 3 + 1] = sp * Math.sin(el); v0[q * 3 + 2] = (dz * c + dx * s) * sp * Math.cos(el);
        t0[q] = now + Math.random() * 0.05; sz[q] = 0.012 + Math.random() * 0.022;
      }
      for (const k of ['position', 'vel', 'born', 'sz']) g.attributes[k].needsUpdate = true;
    },
  };
  return D;
}

const GAITS = {
  lope: { T: 0.92, v: 1.5, stance: 0.46, hop: 0.13, dip: 0.05, lean: 0.2, ahead: 0.3, lift: 0.2, both: false, kick: 1 },
  walk: { T: 0.8, v: 0.55, stance: 0.66, hop: 0.02, dip: 0.02, lean: 0.07, ahead: 0.16, lift: 0.1, both: false, kick: 0.45 },
  hop: { T: 1.25, v: 0.8, stance: 0.36, hop: 0.34, dip: 0.09, lean: 0.1, ahead: 0.12, lift: 0.12, both: true, kick: 1.2 },
};
const SIDE = 0.115;   // half the gap between the boots

export function moonWalker(P, { height, prints = null, dust = null } = {}) {
  const H = height;
  const foot = [0, 1].map((i) => ({ pos: new THREE.Vector3(), from: new THREE.Vector3(), planted: true, t0: 0, dur: 1, ik: new THREE.Vector3(), left: i === 0 }));
  const hand = [new THREE.Vector3(), new THREE.Vector3()];
  const W = { P, busy: false, on: false, x: 0, z: 0, yaw: 0, gait: 'lope', lift: 0, foot, t: 0, swing: 0, hands: true };
  const fwd = () => _a.set(Math.sin(W.yaw), 0, Math.cos(W.yaw));
  // where foot i rests when standing (left foot is on the figure's own left: +x when facing +z)
  const rest = (i, out, ahead = 0) => { const s = i === 0 ? 1 : -1, c = Math.cos(W.yaw), sn = Math.sin(W.yaw); out.set(W.x + s * SIDE * c + ahead * sn, 0, W.z - s * SIDE * sn + ahead * c); out.y = H(out.x, out.z); return out; };
  const land = (f, soft = false) => {
    f.planted = true; f.pos.y = H(f.pos.x, f.pos.z);
    prints?.add(f.pos.x, f.pos.z, W.yaw + (f.left ? 0.1 : -0.1), f.left);
    if (dust && !soft) { const d = fwd(); dust.kick(f.pos.x, f.pos.y, f.pos.z, d.x, d.z, 12, 0.6 * (GAITS[W.gait].kick)); }
  };
  const push = (f, dur) => {
    f.planted = false; f.from.copy(f.pos); f.t0 = W.t; f.dur = dur;
    if (dust) { const d = fwd(); dust.kick(f.pos.x, f.pos.y, f.pos.z, -d.x, -d.z, 26, GAITS[W.gait].kick); }
  };
  W.place = (x, z, yaw = W.yaw) => {
    W.x = x; W.z = z; W.yaw = yaw; W.busy = false; W.on = true; W.lift = 0; W.lean = 0; W.q = null; W.turn = null;
    for (let i = 0; i < 2; i++) { rest(i, foot[i].pos); foot[i].planted = true; }
    apply(0); return W;
  };
  W.off = () => { W.on = false; W.busy = false; if (P.ik) { delete P.ik.LeftFoot; delete P.ik.RightFoot; if (W.hands) { delete P.ik.LeftHand; delete P.ik.RightHand; } } P.inner.rotation.x = 0; };
  W.goTo = (x, z, { gait = 'lope', face = null, speed = null, stop = 0 } = {}) => {
    if (!W.on) W.place(P.g.position.x, P.g.position.z, P.g.rotation.y);
    W.q = { x, z, face, speed, stop }; W.gait = gait; W.busy = true; W.phase = 'turn'; W.k = 0; W.st = 0; W.sp = 0; W.turn = null; return W;
  };
  // turn on the spot to `yaw` (small two-footed hops), then stop
  W.faceTo = (yaw) => { if (!W.on) W.place(P.g.position.x, P.g.position.z, P.g.rotation.y); W.q = { x: W.x, z: W.z, face: yaw, stop: 9 }; W.busy = true; W.phase = 'face'; W.turn = null; return W; };

  const pivot = (want, dt) => {   // hop round toward `want`; true when facing it
    let d = want - W.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (!W.turn) { if (Math.abs(d) < 0.12) { W.yaw = want; return true; } W.turn = { t: 0, from: W.yaw, by: Math.max(-0.95, Math.min(0.95, d)) }; for (const f of foot) push(f, 0.5); }
    const T = W.turn; T.t += dt / 0.5; const u = clamp01(T.t);
    W.yaw = T.from + T.by * ease(u); W.lift = Math.sin(u * Math.PI) * 0.07;
    for (let i = 0; i < 2; i++) { rest(i, foot[i].pos); foot[i].pos.y += W.lift * 0.9; }
    if (u >= 1) { for (const f of foot) land(f, true); W.turn = null; W.lift = 0; }
    return false;
  };
  W.update = (dt) => {
    if (!W.on) return;
    W.t += dt;
    const Q = W.q, G = GAITS[W.gait];
    if (W.busy && Q) {
      if (W.phase === 'turn') {
        const d = Math.hypot(Q.x - W.x, Q.z - W.z);
        if (d < Math.max(0.12, Q.stop)) W.phase = 'face';
        else if (pivot(Math.atan2(Q.x - W.x, Q.z - W.z), dt)) { W.phase = 'go'; W.k = 0; W.st = 0; W.sp = 0;
          // foot 0 counts as just landed where it stands; foot 1 swings first
          foot[0].planted = true; push(foot[1], G.T * (G.both ? 1 - G.stance : 1)); if (G.both) { push(foot[0], G.T * (1 - G.stance)); W.st = G.stance * G.T; } }
      } else if (W.phase === 'go') {
        const dx = Q.x - W.x, dz = Q.z - W.z, d = Math.hypot(dx, dz), v = Q.speed || G.v;
        // steer toward the goal, ease the speed in and out
        let dy = Math.atan2(dx, dz) - W.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); W.yaw += dy * Math.min(1, dt * 3);
        W.sp += (Math.min(v, 0.35 + (d - Q.stop) * 1.3) - W.sp) * Math.min(1, dt * 3);
        const step = Math.min(d, W.sp * dt); W.x += Math.sin(W.yaw) * step; W.z += Math.cos(W.yaw) * step;
        W.st += dt; const f = W.st / G.T, d2 = fwd();
        const s = W.k % 2, st = foot[s], sw = foot[1 - s];
        // the body: sinks a little on the planted leg, then flies
        W.lift = f < G.stance ? -G.dip * Math.sin(Math.PI * f / G.stance) : G.hop * Math.sin(Math.PI * (f - G.stance) / (1 - G.stance));
        if (G.both) {
          if (f >= G.stance && st.planted) { push(st, G.T * (1 - G.stance)); push(sw, G.T * (1 - G.stance)); }
          for (let i = 0; i < 2; i++) { const ft = foot[i]; if (ft.planted) continue; const u = clamp01((W.t - ft.t0) / ft.dur), left = (1 - u) * ft.dur;
            rest(i, _v, G.ahead + W.sp * left); ft.pos.lerpVectors(ft.from, _v, ease(u)); ft.pos.y = H(ft.pos.x, ft.pos.z) + Math.max(0, W.lift) * 0.85 + G.lift * Math.sin(u * Math.PI); }
          if (f >= 1) { W.st -= G.T; W.k++; for (const ft of foot) land(ft); }
        } else {
          if (f >= G.stance && st.planted) push(st, G.T * (2 - G.stance));
          for (let i = 0; i < 2; i++) { const ft = foot[i]; if (ft.planted) continue; const u = clamp01((W.t - ft.t0) / ft.dur), left = (1 - u) * ft.dur;
            rest(i, _v, G.ahead + W.sp * left); ft.pos.lerpVectors(ft.from, _v, ease(u)); ft.pos.y = H(ft.pos.x, ft.pos.z) + Math.max(0, W.lift) * 0.6 + G.lift * Math.sin(u * Math.PI) + 0.1 * Math.sin(Math.min(1, u * 2.2) * Math.PI) * (W.gait === 'lope' ? 1 : 0.3); }
          if (f >= 1) { W.st -= G.T; W.k++; land(sw); }
        }
        W.lean += (G.lean * clamp01(W.sp / G.v) - (W.lean || 0)) * Math.min(1, dt * 3);
        if (d - Q.stop < 0.1) { W.phase = 'settle'; W.setT = 0; for (const ft of foot) if (!ft.planted) { ft.from.copy(ft.pos); ft.t0 = W.t; ft.dur = 0.4; } }
      } else if (W.phase === 'settle') {
        W.setT += dt; W.lift += (0 - W.lift) * Math.min(1, dt * 8); W.lean += (0 - W.lean) * Math.min(1, dt * 4);
        let all = true;
        for (let i = 0; i < 2; i++) { const ft = foot[i]; if (ft.planted) continue; const u = clamp01((W.t - ft.t0) / ft.dur); rest(i, _v); ft.pos.lerpVectors(ft.from, _v, ease(u)); ft.pos.y = H(ft.pos.x, ft.pos.z) + 0.08 * Math.sin(u * Math.PI); if (u >= 1) land(ft, true); else all = false; }
        if (all && W.setT > 0.3) W.phase = 'face';
      } else if (W.phase === 'face') {
        W.lean += (0 - (W.lean || 0)) * Math.min(1, dt * 4);
        if (Q.face == null || pivot(Q.face, dt)) { W.busy = false; W.q = null; W.lift = 0; }
      }
    } else { W.lift += (0 - W.lift) * Math.min(1, dt * 6); W.lean += (0 - (W.lean || 0)) * Math.min(1, dt * 4); }
    apply(dt);
  };
  // put the body and the IK targets where this frame's step has them
  function apply() {
    const g = P.g; g.position.set(W.x, H(W.x, W.z) + W.lift, W.z); g.rotation.set(0, W.yaw, 0);
    P.pose = W.pose || 'idle'; P.inner.rotation.x = W.lean || 0;
    if (!P.rig) return;
    // (the ankle's height above the sole, measured once on this model's own skeleton at rest)
    if (W.ankle == null) { const B = P.rig.bones; if (B.LeftFoot) { g.updateWorldMatrix(true, true); W.ankle = Math.max(0.05, Math.min(0.16, B.LeftFoot.getWorldPosition(_v).y - g.getWorldPosition(_a).y)); } else W.ankle = 0.09; }
    P.ik ||= {};
    for (let i = 0; i < 2; i++) { const f = foot[i]; f.ik.copy(f.pos); f.ik.y += W.ankle; P.ik[i === 0 ? 'LeftFoot' : 'RightFoot'] ||= { to: f.ik, k: 1, ease: 30 }; }
    if (W.hands) {
      // the suit holds the arms a little out and forward, elbows bent; they swing a touch with each stride
      const sw = W.busy && W.phase === 'go' ? Math.sin((W.k + W.st / GAITS[W.gait].T) * Math.PI) * 0.09 : Math.sin(W.t * 0.8 + (P.phase || 0)) * 0.012;
      const c = Math.cos(W.yaw), s = Math.sin(W.yaw), hh = P.H || 1;
      for (let i = 0; i < 2; i++) { const sd = i === 0 ? 1 : -1, lx = sd * 0.29 * hh, lz = (0.15 + sd * sw) * hh, ly = (0.9 + (W.busy ? 0.06 : 0)) * hh;
        hand[i].set(W.x + lx * c + lz * s, g.position.y + ly, W.z - lx * s + lz * c);
        const key = i === 0 ? 'LeftHand' : 'RightHand'; if (!P.ik[key] || P.ik[key].walker) P.ik[key] = P.ik[key] || { to: hand[i], k: 1, walker: true }; }
    }
  }
  // let go of a hand so the chapter can give it something to do (and take it back with W.arms())
  W.free = (side) => { if (P.ik?.[side + 'Hand']?.walker) delete P.ik[side + 'Hand']; };
  return W;
}
