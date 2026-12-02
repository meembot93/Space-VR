// People of the Space Race: the real people come from Meem's Tripo models (people.js makePerson with
// the model's name), with helmets as separate props. Everyone else who needs a face (engineers,
// doctors, technicians, sailors, families) is built here in code, each dressed differently so no
// two in a scene look alike. Big crowds (Red Square, the beaches, Rice Stadium) are one instanced
// crowd: four draw calls for hundreds of people, who cheer, wave and turn to look.
import * as THREE from 'three';
import { makePerson, animatePerson, findRig, seatLegs, solveIK } from '../people.js';
import { loadModel, modelList } from '../models.js';
import { rng } from '../shapes.js';
import { clamp, damp } from '../util.js';

const _col = new THREE.Color(), _hl = new THREE.Vector3();

// A real person (Meem's model), standing at pos facing yaw. look: makePerson look (height etc.)
export function person(parent, model, pos, yaw = 0, look = {}) {
  // everyday people (engineers, families) are never repeated within a scene: see unique() below; named people have one model
  const exact = ALT[model] ? unique(model) : (seen(model), model);
  const P = makePerson({ model: exact, seed: 11 + (parent.children.length * 7) % 97, pick: null, ...look });
  P.g.position.copy(pos); P.g.rotation.y = yaw; parent.add(P.g); P.name = model;
  return P;
}

// ---------- Nobody twice in one scene (Meem, 2026-11-28: "let's make sure every person's unique") ----------
// Every model handed out since the last folkReset() (Chapter3.addScene calls it, so: per scene) is remembered.
// If a scene asks for someone who is already there, it gets the nearest different person instead (ALT, in
// order), then a recoloured copy (VARIANTS), and only when every one of those is used up, a repeat (which is
// logged as an error, so the tests show it).
const ALT = {
  reporter: ['man_suit', 'man_casual', 'eng_black', 'eng_white_shirt', 'eng_blue_shirt'], man_suit: ['reporter', 'man_casual', 'eng_black', 'eng_white_shirt', 'eng_blue_shirt'],
  man_casual: ['reporter', 'man_suit', 'eng_blue_shirt', 'eng_white_shirt', 'eng_black'],
  eng_white_shirt: ['eng_blue_shirt', 'eng_black', 'tech_white', 'man_casual', 'man_suit', 'reporter'], eng_blue_shirt: ['eng_white_shirt', 'eng_black', 'tech_white', 'man_casual', 'man_suit', 'reporter'],
  eng_black: ['eng_white_shirt', 'eng_blue_shirt', 'man_suit', 'man_casual', 'tech_white', 'reporter'],
  tech_white: ['pad_worker', 'eng_white_shirt', 'eng_blue_shirt', 'eng_black', 'doctor_man'], pad_worker: ['tech_white', 'eng_blue_shirt', 'man_casual', 'eng_black'],
  sailor_us: ['navy_officer', 'pad_worker', 'tech_white'], navy_officer: ['sailor_us', 'man_suit', 'eng_black'],
  doctor_man: ['doctor_woman', 'tech_white'], doctor_woman: ['doctor_man', 'woman_office'],
  soviet_worker: ['soviet_citizen', 'man_casual', 'eng_black', 'soviet_officer'], soviet_citizen: ['soviet_worker', 'man_casual', 'man_suit', 'eng_black'],
  soviet_officer: ['soviet_citizen', 'soviet_worker', 'man_suit'], soviet_babushka: ['woman_older', 'woman_dress'],
  woman_dress: ['woman_office', 'woman_summer', 'woman_older'], woman_office: ['woman_dress', 'woman_summer', 'woman_older'],
  woman_summer: ['woman_dress', 'woman_office', 'woman_older'], woman_older: ['woman_dress', 'woman_office', 'woman_summer'],
  boy: [], girl: [], frogman: [],
};
const VARIANTS = { reporter: ['_b'], man_casual: ['_b', '_c'], eng_blue_shirt: ['_b', '_c'], boy: ['_b', '_c'], girl: ['_b', '_c'], soviet_babushka: ['_b', '_c'],
  woman_dress: ['_b', '_c', '_d'], woman_office: ['_b', '_c'], woman_older: ['_b', '_c'], woman_summer: ['_b', '_c'] };
const USED = new Set();
export function folkReset() { USED.clear(); }
function seen(model) { if (USED.has(model)) console.error('DUPLICATE PERSON in one scene: ' + model); USED.add(model); }
function unique(model) {
  if (model === 'frogman') return model;   // Navy swimmers: masked, in the same wetsuit (the chapter gives each his own build and shade)
  const kid = model === 'boy' || model === 'girl', bases = [model, ...(ALT[model] || [])];
  // children: a recoloured child before anyone else; grown-ups: a different person before a recolour
  const order = kid ? [model, ...(VARIANTS[model] || []).map((v) => model + v)] : [...bases, ...bases.flatMap((b) => (VARIANTS[b] || []).map((v) => b + v))];
  const got = order.find((m) => !USED.has(m)) || model;
  seen(got);
  return got;
}

// ---------- Everyday people ----------
// Engineers, doctors, technicians, sailors, families: Meem's Tripo models of everyday 1960s people
// (models/era3/folk/), each with recoloured copies so no two in a scene look alike. makeFolk picks
// the model that fits a description, so older scenes written with a description still work.
// look: { kind: 'jacket'|'greatcoat'|'suit'|'shirt'|'labcoat'|'coverall'|'uniform'|'sailor'|'swimmer'|'dress'|'kid',
//   hat: 'ushanka'|'cap'|'fedora'|'peaked'|'kerchief'|'sailor'|'hardhat'|'none', coat (colour), girl, height, seed }
const SKINS = [0xd8b49a, 0xc89e82, 0xe0c0a8, 0xb88a6c, 0xd0a88c, 0x8a5e44, 0x6a4632];
export function folkModel(look = {}) {
  const kind = look.kind || 'jacket', hat = look.hat || 'none', seed = look.seed || 7, c = look.coat ?? 0x3a3c40;
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, light = r + g + b > 560, pick = (...a) => a[seed % a.length];
  if (kind === 'kid' || (look.height && look.height < 1.35)) return look.girl || kind === 'dress' ? 'girl' : 'boy';
  if (kind === 'swimmer') return 'frogman';
  if (kind === 'sailor') return 'sailor_us';
  if (hat === 'ushanka') return 'soviet_worker';
  if (hat === 'kerchief') return 'soviet_babushka';
  if (kind === 'greatcoat' || (kind === 'uniform' && g >= b)) return 'soviet_officer';
  if (kind === 'uniform') return 'navy_officer';
  if (kind === 'labcoat') return look.girl ? 'doctor_woman' : 'doctor_man';
  if (hat === 'hardhat') return 'pad_worker';
  if (kind === 'coverall') return light ? 'tech_white' : 'soviet_worker';
  if (kind === 'dress' || look.girl) return pick('woman_dress', 'woman_office', 'woman_summer', 'woman_dress', 'woman_older');
  if (kind === 'shirt') return hat === 'cap' ? 'tech_white' : b > r + 8 ? 'eng_blue_shirt' : pick('eng_white_shirt', 'eng_black', 'eng_white_shirt', 'eng_blue_shirt');
  if (kind === 'suit') return 'man_suit';
  if (hat === 'cap') return 'soviet_citizen';
  return pick('reporter', 'man_casual', 'man_suit');
}
export function makeFolk(look = {}) {
  const P = makePerson({ model: unique(look.model || folkModel(look)), seed: look.seed || 7, pick: null });
  P.folk = true;
  return P;
}
// Move a person this frame; folk also turn their head toward P.look (within what a neck can do)
const _hw = new THREE.Vector3();
export function animate(P, t, dt) {
  if (P.animal) { animateAnimal(P, t, dt); return; }
  animatePerson(P, t, dt);
  if (P.legs) { P.legs[0].visible = !P.sitting; P.legs[1].visible = !!P.sitting; }
  if (P.sitting) {
    if (P.rig) {
      sit(P, true);   // every frame: the pose code puts the legs back straight each time
      // hips onto the seat, measured on this model's own skeleton (people differ: Gagarin is short)
      if (P._hip == null && P.rig.bones.Hips) { P.inner.position.y = 0; P.g.updateWorldMatrix(true, true); P._hip = P.rig.bones.Hips.getWorldPosition(_hl).y - P.g.getWorldPosition(_hw).y; }
    }
    P.inner.position.y = P.sitDrop != null ? -P.sitDrop * (P.H || 1) : P._hip != null ? -(P._hip - (P.seatH ?? 0.57)) : -0.4 * (P.H || 1);   // seatH: the hips' height when sat (a chair: 0.57)
    if (P.ik && P.rig) { P.inner.updateWorldMatrix(true, false); solveIK(P, dt); }   // hands on the controls, feet on the rests
  }
  if (!P.head) return;
  let yaw = Math.sin(t * 0.3 + P.phase) * 0.15, pitch = 0;
  if (P.look) { _hl.copy(P.look); P.g.worldToLocal(_hl); _hl.y -= 1.6 * P.H; yaw = clamp(Math.atan2(_hl.x, _hl.z), -1.1, 1.1); pitch = clamp(-Math.atan2(_hl.y, Math.hypot(_hl.x, _hl.z)), -0.6, 0.45); }
  P.head.rotation.y = damp(P.head.rotation.y, yaw, 4, dt); P.head.rotation.x = damp(P.head.rotation.x, pitch + (P.nod || 0), 4, dt);
}
// Seat a person: hips at the chair's height, knees forward (works on the code-built folk; Meem's
// rigged models bend their legs with the 'sit' trick below)
export function sit(P, on = true) {
  P.sitting = on;
  if (P.rig) seatLegs(P, on);
}

// ---------- A big crowd of real people ----------
// spots: [{ x, y, z, yaw }]. Everyone is one of Meem's everyday people (their light crowd copy, about
// 1,500 triangles), baked once into a few still poses (standing, cheering, waving; or seated) and drawn
// as one instanced mesh per model and pose, so 150 people cost a dozen draw calls.
// update(t, dt, mood): 'idle' (shifting, glancing), 'cheer' (clapping, a fist, a wave; never both arms up), 'wave' (every other one
// waving), 'fan' (Rice Stadium's heat: some waving their programmes), 'look' (everyone faces P.look).
// who: the models to mix (recoloured copies are added automatically).
const CROWD_WHO = ['man_casual', 'woman_dress', 'man_suit', 'woman_summer', 'reporter', 'woman_office', 'woman_older', 'eng_white_shirt', 'girl', 'boy', 'eng_blue_shirt', 'eng_black'];
const CROWD_POSES = ['idle', 'cheer', 'wave'];
const baked = new Map();   // model name + seated -> Promise<{ geo: {pose: BufferGeometry}, mat }>
function bakePoses(name, seated) {
  const key = name + (seated ? ':sit' : '');
  if (!baked.has(key)) baked.set(key, loadModel(name, { far: true }).then((m) => {
    if (!m) return null;
    const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); inner.add(m.scene);
    const rig = findRig(m.scene); let skin = null; m.scene.traverse((o) => { if (o.isSkinnedMesh && !skin) skin = o; });
    if (!rig || !skin) return null;
    const P = { g: root, inner, rig, phase: (name.length * 1.3 + name.charCodeAt(0) * 0.37) % 6, pointAt: new THREE.Vector3(), H: 1 }, geo = {}, v = new THREE.Vector3();
    const inv = new THREE.Matrix4();
    for (const pose of CROWD_POSES) {
      P.pose = pose; animatePerson(P, 0.9, 1); inner.position.y = 0;
      if (seated) { P.rig = rig; sit(P, true); }
      root.updateMatrixWorld(true); skin.skeleton.update();
      inv.copy(root.matrixWorld).invert();
      const src = skin.geometry, n = src.attributes.position.count, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        skin.getVertexPosition(i, v); v.applyMatrix4(skin.matrixWorld).applyMatrix4(inv);
        pos[i * 3] = v.x; pos[i * 3 + 1] = v.y - (seated ? 0.44 * (m.info.height || 1.75) / 1.75 : 0); pos[i * 3 + 2] = v.z;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (src.attributes.uv) g.setAttribute('uv', src.attributes.uv);
      if (src.index) g.setIndex(src.index);
      g.computeVertexNormals(); g.computeBoundingSphere(); geo[pose] = g;
    }
    return { geo, mat: skin.material, cards: cardsOf(geo.idle, skin.material) };
  }));
  return baked.get(key);
}
// A picture of a baked figure from the front and from the back, on a card its size: far people in a
// big crowd are drawn as these (2 triangles each), turned toward you; only the nearest are full models.
function cardsOf(geo, mat) {
  const R = globalThis.G?.renderer; if (!R) return null;
  geo.computeBoundingBox(); const b = geo.boundingBox, w = Math.max(-b.min.x, b.max.x) * 2 + 0.06, h = b.max.y - b.min.y + 0.04;
  const sc = new THREE.Scene(), fig = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: mat.map || null, color: mat.map ? 0xffffff : mat.color })); sc.add(fig);
  const cam = new THREE.OrthographicCamera(-w / 2, w / 2, b.max.y + 0.02, b.min.y - 0.02, 0.1, 20);
  const keep = { rt: R.getRenderTarget(), xr: R.xr.enabled, col: R.getClearColor(new THREE.Color()), a: R.getClearAlpha() };
  R.xr.enabled = false; R.setClearColor(0x000000, 0);
  const tex = [1, -1].map((side) => {
    const rt = new THREE.WebGLRenderTarget(96, Math.min(256, Math.round(96 * h / w)), { depthBuffer: true });
    cam.position.set(0, 0, 8 * side); cam.lookAt(0, 0, 0); cam.position.y = 0; cam.rotation.set(0, side > 0 ? 0 : Math.PI, 0); cam.updateMatrixWorld();
    R.setRenderTarget(rt); R.clear(); R.render(sc, cam);
    return rt;
  });
  R.setRenderTarget(keep.rt); R.xr.enabled = keep.xr; R.setClearColor(keep.col, keep.a); fig.material.dispose();
  const plane = new THREE.PlaneGeometry(w, h); plane.translate(0, b.min.y - 0.02 + h / 2, 0);
  // lit like something standing in the open: normals tipped up, so the sun and the sky both reach it
  const nrm = plane.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 0.8, 0.6);
  return { plane, mats: tex.map((rt) => new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.5 })), rts: tex };
}
export class Crowd {
  // near: how many of the crowd (the ones closest to you) are full models; the rest are cards
  constructor(spots, { seed = 5, scale = 1, sit = false, who = CROWD_WHO, near = 90 } = {}) {
    this.near = near; this.sortAt = null;
    const r = rng(seed); this.spots = spots; this.n = spots.length; this.sit = sit;
    this.who = spots.map(() => ({ ph: r() * 6.28, h: (0.95 + r() * 0.1) * scale, sp: 0.7 + r() * 0.6, kind: Math.floor(r() * 1e6) }));
    this.group = new THREE.Group(); this.kinds = []; this.mood = 'idle'; this.look = null; this.k = 0;
    this.ready = modelList().then(async (list) => {
      // every model plus its recoloured copies, then each person gets one of them
      const names = [...new Set(who.flatMap((w) => list[w] ? [w, ...(list[w].variants || [])] : []))];
      const got = await Promise.all(names.map((nm) => bakePoses(nm, sit)));
      const ok = got.map((b, i) => b && { name: names[i], ...b }).filter(Boolean);
      if (!ok.length) return;
      // who sits where: nobody near a copy of themselves (Meem: "the old man with the hat is in 3 of the seats").
      // Each seat takes the person whose nearest twin so far is farthest away; a recoloured copy counts as a twin too.
      {
        const base = ok.map((b) => b.name.replace(/_[b-d]$/, '')), CELL = 5, grid = new Map(), key = (x, z) => Math.floor(x / CELL) + ':' + Math.floor(z / CELL);
        const best = new Float32Array(ok.length);
        this.who.forEach((w, i) => {
          const S = spots[i]; best.fill(1e9);
          for (let gx = -2; gx <= 2; gx++) for (let gz = -2; gz <= 2; gz++) for (const j of grid.get(key(S.x + gx * CELL, S.z + gz * CELL)) || []) {
            const T = spots[j], d = Math.hypot(T.x - S.x, (T.y || 0) - (S.y || 0), T.z - S.z), kj = this.who[j].kind;
            for (let k = 0; k < ok.length; k++) if (base[k] === base[kj]) { const e = k === kj ? d * 0.6 : d; if (e < best[k]) best[k] = e; }
          }
          let pick = 0, top = -1; const start = w.kind % ok.length;
          for (let q = 0; q < ok.length; q++) { const k = (start + q) % ok.length; if (best[k] > top + 1e-6) { top = best[k]; pick = k; } }
          w.kind = pick;
          const kk = key(S.x, S.z); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(i);
        });
      }
      this.kinds = ok.map((b, ki) => {
        const count = this.who.filter((w) => w.kind === ki).length, meshes = {};
        for (const pose of CROWD_POSES) {
          const im = new THREE.InstancedMesh(b.geo[pose], b.mat, Math.max(1, count));
          im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0;
          im.userData.kind = 'characters'; this.group.add(im); meshes[pose] = im;
        }
        if (b.cards && this.n > near) for (const side of [0, 1]) {
          const im = new THREE.InstancedMesh(b.cards.plane, b.cards.mats[side], Math.max(1, count));
          im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; this.group.add(im); meshes['card' + side] = im;
        }
        return meshes;
      });
      this.update(0, 0);
    });
  }
  update(t, dt, mood = this.mood) {
    if (!this.kinds.length) return;
    const m = _m, q = _q, e = _e, p = _p, s = _s;
    this.k = damp(this.k, mood === 'cheer' ? 1 : mood === 'wave' ? 0.5 : mood === 'fan' ? 0.3 : 0, 3, dt || 0.016);
    for (const K of this.kinds) for (const im of Object.values(K)) im.count = 0;
    // who is near enough to be a full model: the `near` closest to where you stand (re-picked if you move)
    const c = globalThis.G?.world?.center || { x: 0, z: 0 };
    this.group.updateWorldMatrix(true, false); _p.set(c.x, 0, c.z); this.group.worldToLocal(_p); const cx = _p.x, cz = _p.z;
    if (!this.sortAt || Math.hypot(cx - this.sortAt.x, cz - this.sortAt.z) > 2) {
      this.sortAt = { x: cx, z: cz };
      const order = this.spots.map((S, i) => [Math.hypot(S.x - cx, S.z - cz), i]).sort((a, b) => a[0] - b[0]);
      order.forEach(([, i], rank) => { this.who[i].full = rank < this.near; });
    }
    for (let i = 0; i < this.n; i++) {
      const S = this.spots[i], w = this.who[i], ph = w.ph + t * w.sp;
      if (!w.full && this.kinds[w.kind].card0) {
        // a card, turned toward you; its front or its back, whichever way that person is facing
        const face = this.look ? Math.atan2(this.look.x - S.x, this.look.z - S.z) : S.yaw, toYou = Math.atan2(cx - S.x, cz - S.z);
        const hop2 = mood === 'cheer' ? Math.max(0, Math.sin(ph * 4)) * 0.03 * this.k : 0;
        const im = this.kinds[w.kind][Math.cos(face - toYou) > 0 ? 'card0' : 'card1'];
        q.setFromEuler(e.set(0, toYou, 0)); s.setScalar(w.h);
        im.setMatrixAt(im.count++, m.compose(p.set(S.x, S.y + hop2, S.z), q, s));
        continue;
      }
      const pose = mood === 'cheer' && this.k > 0.4 ? (i % 5 === 3 ? 'wave' : 'cheer') : (mood === 'wave' || mood === 'fan') && this.k > 0.2 && i % 2 === 0 ? 'wave' : 'idle';
      const hop = pose === 'cheer' ? Math.max(0, Math.sin(ph * 4)) * 0.035 * this.k * (this.sit ? 0.5 : 1) : 0;
      let yaw = S.yaw + Math.sin(ph * 0.4) * 0.12;
      if (this.look) yaw = Math.atan2(this.look.x - S.x, this.look.z - S.z) + Math.sin(ph * 0.4) * 0.05;
      q.setFromEuler(e.set(0, yaw, pose === 'cheer' ? Math.sin(ph * 6) * 0.05 : Math.sin(ph * 0.6) * 0.02)); s.setScalar(w.h);
      const im = this.kinds[w.kind][pose];
      im.setMatrixAt(im.count++, m.compose(p.set(S.x, S.y + hop, S.z), q, s));
    }
    for (const K of this.kinds) for (const im of Object.values(K)) { im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0; }
  }
  dispose() { for (const K of this.kinds) for (const im of Object.values(K)) im.dispose(); }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
// Rows of spots for a crowd: n per row, rows deep, `gap` apart, from x0..x1 at z, facing yaw, with jitter
export function rows({ x0, x1, z0, rows: nr = 3, gap = 0.75, depth = 0.8, yaw = 0, y = 0, jit = 0.2, seed = 3, height = null, every = 1, skip = null }) {
  const r = rng(seed), out = [];
  for (let j = 0; j < nr; j++) for (let x = x0; x <= x1; x += gap * every) {
    const px = x + (r() - 0.5) * jit, pz = z0 + j * depth * (yaw === 0 ? -1 : 1) + (r() - 0.5) * jit;
    if (skip?.(px, pz)) continue;
    out.push({ x: px, y: height ? height(px, pz) : y + j * (height === null ? 0 : 0), z: pz, yaw: yaw + (r() - 0.5) * 0.3 });
  }
  return out;
}

// ---------- Animals (Meem's models: Laika, Belka, Ham... no rig, so they move as a whole) ----------
// mode: 'idle' (breathing, a look round now and then), 'wag' (a happy wriggle and little hops),
// 'walk' (a trot with a bob; set A.to = Vector3 and it trots there), 'sit', 'eat' (a nibbling bob)
export function animal(parent, model, pos, yaw = 0, { tint = null, scale = 1 } = {}) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = yaw; parent.add(g);
  const body = new THREE.Group(); g.add(body);
  const A = { g, body, animal: true, mode: 'idle', phase: Math.random() * 6, name: model, to: null, speed: 1.2 };
  g.userData.person = A;
  loadModel(model, { sd: true }).then((m) => {
    if (!m) return;
    if (tint) m.scene.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color = new THREE.Color(tint); } });
    m.scene.scale.multiplyScalar(scale); body.add(m.scene);
  });
  return A;
}
export function animateAnimal(A, t, dt) {
  const ph = t + A.phase, b = A.body;
  if (A.to) {
    const dx = A.to.x - A.g.position.x, dz = A.to.z - A.g.position.z, d = Math.hypot(dx, dz);
    if (d > 0.05) { const want = Math.atan2(dx, dz); let dy = want - A.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); A.g.rotation.y += dy * Math.min(1, dt * 6); const st = Math.min(d, A.speed * dt); A.g.position.x += dx / d * st; A.g.position.z += dz / d * st; A.mode = 'walk'; }
    else { A.to = null; if (A.mode === 'walk') A.mode = 'idle'; }
  }
  let y = 0, rz = 0, rx = 0, ry = 0, sy = 1 + Math.sin(ph * 2.4) * 0.012;
  if (A.mode === 'wag') { y = Math.max(0, Math.sin(ph * 9)) * 0.04; rz = Math.sin(ph * 14) * 0.06; ry = Math.sin(ph * 7) * 0.12; }
  else if (A.mode === 'walk') { y = Math.abs(Math.sin(ph * 9)) * 0.03; rx = Math.sin(ph * 18) * 0.02; }
  else if (A.mode === 'eat') { rx = 0.05 + Math.max(0, Math.sin(ph * 6)) * 0.06; }
  else { ry = Math.sin(ph * 0.4) * Math.sin(ph * 0.13) * 0.25; }
  b.position.y = damp(b.position.y, y, 12, dt); b.rotation.z = damp(b.rotation.z, rz, 10, dt); b.rotation.x = damp(b.rotation.x, rx, 8, dt); b.rotation.y = damp(b.rotation.y, ry, 4, dt);
  b.scale.y = sy;
}

// Put a helmet on a person, keeping its real size: lift (m) raises it from the head bone, fwd moves it forward.
// Waits for Meem's model to load if it hasn't yet.
// A pressure helmet (HELMET_FIT, by model) locks onto the suit: it rides on the chest, not the head, so it stays
// down on the suit's neck ring whatever the head does, tipped forward as the ring is and big enough to hold the
// whole head (no chin or neck showing under it, no nose through the visor). It turns left and right with the head,
// as a helmet does on its neck bearing, and the head inside only nods a little (P.helmet, see lookHead in people.js).
// The fit is added to what the caller asks for: lift and fwd in metres, tilt in radians, size a multiplier.
const HELMET_FIT = {
  'props/helmet_apollo': { lift: -0.07, fwd: -0.045, tilt: 0.35, size: 1.2 },
  'props/helmet_gemini': { lift: -0.07, fwd: -0.045, tilt: 0.35, size: 1.2 },
  'props/helmet_mercury': { lift: -0.07, fwd: -0.045, tilt: 0.35, size: 1.2 },
  'props/helmet_sk1': { lift: -0.04, fwd: -0.01, tilt: 0.14, size: 1.15 },
  'props/helmet_berkut': { lift: -0.06, fwd: 0.02, tilt: 0.17, size: 1.25 },
};
const _wx = new THREE.Vector3(1, 0, 0), _wy = new THREE.Vector3(0, 1, 0), _wq = new THREE.Quaternion();
export function wear(P, obj, { lift = 0.06, fwd = 0.0, size = null, tilt = 0 } = {}) {
  const fit = HELMET_FIT[obj.userData.model];
  if (fit) { lift += fit.lift; fwd += fit.fwd; tilt += fit.tilt; size = (size || 1) * fit.size; }
  const put = () => {
    const B = P.rig?.bones, head = B?.Head; if (!head) return false;
    const neck = B.Neck && B.Neck !== head ? B.Neck : head;
    const anchor = fit && neck.parent?.isBone ? neck.parent : head;
    // measured with the figure standing at rest, whatever pose it is in now and whichever way this rig's bones are turned
    const now = []; if (P.rig.rest) for (const [b, q] of P.rig.rest) { now.push([b, b.quaternion.clone()]); b.quaternion.copy(q); }
    anchor.add(obj); P.g.updateWorldMatrix(true, true);
    const ws = new THREE.Vector3(); anchor.getWorldScale(ws); const gs = new THREE.Vector3(); P.g.getWorldScale(gs);
    const base = anchor.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(P.g.getWorldQuaternion(new THREE.Quaternion()));   // the figure's own up and forward, as this bone sees them
    const k = gs.x / ws.x; obj.scale.setScalar(k * (size || 1));
    const at = anchor.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
    obj.position.set(0, lift, fwd).applyQuaternion(base).multiplyScalar(k).add(at);
    const set = base.clone().multiply(_wq.setFromAxisAngle(_wx, tilt)); obj.quaternion.copy(set);
    for (const [b, q] of now) b.quaternion.copy(q);
    if (anchor !== head) {
      P.helmet = obj;
      obj.updateMatrix = function () { this.quaternion.copy(set).multiply(_wq.setFromAxisAngle(_wy, P.hYaw || 0)); THREE.Object3D.prototype.updateMatrix.call(this); };
    }
    return true;
  };
  if (!put()) { const iv = setInterval(() => { if (put() || !P.g.parent) clearInterval(iv); }, 300); }
  return obj;
}

// Mission Control's own chairs (models/era3/craft/mission_control.glb: the back platform is floor level, y = 0,
// and the rows step DOWN from it toward the screens on the north wall, all facing the screens). Give it roughly where someone should sit and it returns the nearest real chair's place, at
// that row's floor height, so nobody sits on thin air or sinks into a step.
const MCC_ROWS = [{ z: 3.5, y: 0, xs: [-3.15, -1.89, -0.63, 0.63, 1.89, 3.15] }, { z: 0.8, y: -0.4, xs: [-2.52, 0, 2.52] }, { z: -1.9, y: -0.8, xs: [-3.15, -0.63, 1.89, 4.41] }];
export function mccChair(x, z) {
  const row = z > 3 ? MCC_ROWS[0] : z > 0.5 ? MCC_ROWS[1] : MCC_ROWS[2];
  const cx = row.xs.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
  return new THREE.Vector3(cx, row.y, row.z);
}
