// The first travellers' ships, opened up so you can see who is inside: Belka and Strelka's
// Vostok (a round window to look in through, a hatch that comes off after landing) and Ham's
// Mercury capsule (a window by his face, a side hatch), plus the path of an orbit round the Earth.
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { copy } from './craft.js';
import { animal } from './folk.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Cut round holes in a model, and slice it off below yMin / above yMax (all in the model's own
// space). holes: [{ at: Vector3, r }] (up to 3). Returns the holes as Vector4s: set .w (the
// radius) to open or close one.
export function cut(root, { holes = [], yMin = -1e6, yMax = 1e6, keep = null } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const H = [0, 1, 2].map((i) => (holes[i] ? new THREE.Vector4(holes[i].at.x, holes[i].at.y, holes[i].at.z, holes[i].r) : new THREE.Vector4(0, 0, 0, 0)));
  const U = { uHoles: { value: H }, uCut: { value: new THREE.Vector2(yMin, yMax) }, uKeep: { value: keep ? new THREE.Vector4(keep.at.x, keep.at.y, keep.at.z, keep.r) : new THREE.Vector4(0, 0, 0, 0) } };   // keep: only what lies inside this ball
  root.traverse((o) => {
    if (!o.isMesh || o.userData.whole) return;
    const m = o.material = o.material.clone(), toRoot = { value: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uHoles = U.uHoles; sh.uniforms.uCut = U.uCut; sh.uniforms.uKeep = U.uKeep; sh.uniforms.uToRoot = toRoot;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutPos; uniform mat4 uToRoot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutPos = (uToRoot * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutPos; uniform vec4 uHoles[3]; uniform vec2 uCut; uniform vec4 uKeep;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCutPos.y < uCut.x || vCutPos.y > uCut.y) discard;\nif (uKeep.w > 0.0 && distance(vCutPos, uKeep.xyz) > uKeep.w) discard;\nfor (int i = 0; i < 3; i++) { if (uHoles[i].w > 0.0 && distance(vCutPos, uHoles[i].xyz) < uHoles[i].w) discard; }');
    };
    m.customProgramCacheKey = () => 'cut';
  });
  return H;
}

const METAL = new THREE.MeshStandardMaterial({ color: 0x8a8e90, roughness: 0.45, metalness: 0.8 });
// the rim round a window or a hatch, and its glass
function rim(r, env, glass = true) {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(r + 0.012, 0.035, 8, 40), METAL); t.userData.whole = true; g.add(t);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), METAL); b.position.set(Math.cos(a) * (r + 0.012), Math.sin(a) * (r + 0.012), 0.03); b.userData.whole = true; g.add(b); }
  if (glass) { const gl = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({ color: 0xbfd8e8, transparent: true, opacity: 0.1, roughness: 0.03, metalness: 0.9, envMap: env, envMapIntensity: 1.2, depthWrite: false })); gl.userData.whole = true; gl.renderOrder = 3; g.add(gl); }
  return g;
}

// ---------- Belka and Strelka's ship ----------
export const VOSTOK = { C: V(0, 3.1, 0), R: 1.15, PORT: V(0.683, 0.256, 0.683).normalize(), HATCH: V(0, 0.33, 0.944).normalize() };
// at: 'port' (the dogs look out of the round window; the whole ship) or 'hatch' (the ball alone, as
// it lands: the dogs wait behind the hatch, which opens). The group's origin is the ball's centre.
// Returns { g, model, dogs: [belka, strelka], dir (the way the opening faces), open(k), lampAt }.
export function dogShip(M, env, { at = 'port', scorched = false } = {}) {
  const g = new THREE.Group(), m = copy(M, env, at === 'port' ? 1.2 : 0.7); m.position.copy(VOSTOK.C).negate(); g.add(m);
  const dir = (at === 'port' ? VOSTOK.PORT : VOSTOK.HATCH).clone(), r = at === 'port' ? 0.36 : 0.5;
  // the padded inside of the ball
  const pad = new THREE.Mesh(new THREE.SphereGeometry(VOSTOK.R - 0.06, 40, 24), new THREE.MeshLambertMaterial({ color: 0x9a9a86, side: THREE.DoubleSide })); pad.position.copy(VOSTOK.C); m.add(pad);
  if (scorched) m.traverse((o) => { if (o.isMesh && o !== pad && o.material?.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.5); o.material.roughness = 0.95; o.material.metalness = 0.1; } });
  const H = cut(m, { holes: [{ at: VOSTOK.C.clone().addScaledVector(dir, VOSTOK.R - 0.03), r: at === 'port' ? r : 0 }], keep: at === 'port' ? null : { at: VOSTOK.C, r: VOSTOK.R + 0.06 } });
  // everything inside faces the opening
  const seat = new THREE.Group(); g.add(seat); seat.lookAt(dir);
  const k = new Kit();
  k.box(0.78, 0.05, 0.62, 0x5a5e58, [0, -0.3, 0.3]); k.box(0.78, 0.3, 0.04, 0x4a4e48, [0, -0.15, -0.02]);
  for (const sx of [-1, 1]) { k.box(0.03, 0.26, 0.5, 0x6a6e68, [sx * 0.39, -0.16, 0.3]); k.cyl(0.05, 0.05, 0.3, 8, 0xb8b4a0, [sx * 0.5, -0.1, -0.1]); }
  k.box(0.2, 0.14, 0.1, 0x3a3e40, [0.52, 0.2, 0.1]); k.box(0.02, 0.02, 0.02, 0xff5030, [0.5, 0.25, 0.16]);
  const km = k.mesh(FLAT); km.userData.whole = true; seat.add(km);
  const R = rim(r, env, at === 'port'); R.position.set(0, 0, VOSTOK.R + 0.005); seat.add(R);
  const belka = animal(seat, 'belka', V(-0.18, -0.27, 0.46), 0.12, { scale: 1.12 }), strelka = animal(seat, 'laika', V(0.19, -0.27, 0.46), -0.12, { tint: 0xfff4ec, scale: 0.92 });
  for (const A of [belka, strelka]) A.mode = 'wag';
  // the hatch cover (landing): hinged at its lower edge, swings out and down
  let hinge = null;
  if (at === 'hatch') {
    hinge = new THREE.Group(); hinge.position.set(0, -r - 0.02, VOSTOK.R + 0.01); seat.add(hinge);
    const ck = new Kit(); ck.cyl(r + 0.03, r + 0.03, 0.05, 32, 0xb8b0a0, [0, r + 0.02, 0], [Math.PI / 2, 0, 0]); ck.cyl(r * 0.5, r * 0.5, 0.07, 20, 0x989080, [0, r + 0.02, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; ck.box(0.04, 0.04, 0.07, 0x4a463e, [Math.cos(a) * (r - 0.04), r + 0.02 + Math.sin(a) * (r - 0.04), 0]); }
    const cm = ck.mesh(FLAT); cm.userData.whole = true; hinge.add(cm);
  }
  const S = { g, model: m, seat, dogs: [belka, strelka], dir, hinge, k: 0,
    // open the hatch (0 shut .. 1 wide open)
    open(k) { S.k = k; H[0].w = k > 0.02 ? r : 0; if (hinge) hinge.rotation.x = k * 2.75; },
    // where the opening is, and a spot just inside it, in world space
    mouth(out = V(0, 0, 0), d = VOSTOK.R) { return seat.localToWorld(out.set(0, 0, d)); } };
  return S;
}

// ---------- Ham's Mercury capsule ----------
// The capsule as it flies and lands (no escape tower), with a window by Ham's face (+z) and a side
// hatch (+x) that opens. Origin: the middle of the heat shield. Returns { g, ham, open(k), window, hatch }.
const coneR = (y) => 0.945 - 0.535 * (y - 0.2) / 1.75;
export function hamCapsule(M, env, { k: envK = 0.9 } = {}) {
  const g = new THREE.Group(), m = copy(M, env, envK); g.add(m);
  const wy = 0.98, hy = 0.82, slope = Math.atan(0.535 / 1.75);
  const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.9, 1.72, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0x8a9088, side: THREE.DoubleSide })); liner.position.y = 1.08; m.add(liner);
  const H = cut(m, { holes: [{ at: V(0, wy, coneR(wy)), r: 0.25 }, { at: V(coneR(hy), hy, 0), r: 0 }], yMax: 3.06 });
  const k = new Kit();
  k.cyl(0.9, 0.9, 0.03, 32, 0x5a5e5a, [0, 0.23, 0]); k.cyl(0.4, 0.4, 0.03, 20, 0x5a5e5a, [0, 1.93, 0]);
  k.box(0.5, 0.06, 0.5, 0x4a4e4a, [0, 0.27, -0.05]); k.box(0.5, 0.75, 0.06, 0x6a6e66, [0, 0.62, -0.32], [-0.12, 0, 0]);   // his couch
  k.box(0.3, 0.16, 0.05, 0x2a2e30, [0, 0.52, 0.55], [-0.5, 0, 0]); k.cyl(0.012, 0.012, 0.16, 6, 0xc8c8c0, [0.1, 0.62, 0.5], [0.5, 0, 0]); k.ball(0.022, 1, 0xd03020, [0.1, 0.7, 0.54]);   // his panel and lever
  const km = k.mesh(FLAT); km.userData.whole = true; g.add(km);
  // the little light he answers (blinks blue)
  const lightM = new THREE.MeshBasicMaterial({ color: 0x3060ff }), light = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), lightM); light.position.set(-0.08, 0.6, 0.58); light.userData.whole = true; g.add(light);
  const W = rim(0.25, env); W.position.set(0, wy, coneR(wy) + 0.012); W.rotation.x = -slope; g.add(W);
  const hatchRim = rim(0.34, env, false); hatchRim.position.set(coneR(hy) + 0.012, hy, 0); hatchRim.rotation.set(0, Math.PI / 2, 0); hatchRim.rotateX(-slope); hatchRim.visible = false; g.add(hatchRim);
  const ham = animal(g, 'ham', V(0, 0.3, -0.02), 0, { scale: 0.92 });
  const S = { g, model: m, ham, light: lightM, k: 0, window: V(0, wy, coneR(wy)), hatch: V(coneR(hy), hy, 0),
    open(k) { S.k = k; H[1].w = k > 0.02 ? 0.34 : 0; hatchRim.visible = k > 0.02; },
    blink(t) { lightM.color.setHex(Math.sin(t * 2.2) > 0.3 ? 0x60a0ff : 0x101830); } };
  return S;
}

// ---------- The path of an orbit ----------
// A circle round the Earth's centre C that passes through `near`, heading along `along` there.
// at(a, out): the point a radians along it (0 = near). line(): a faint ring to show the path.
export function orbitPath(C, near, along) {
  const u = near.clone().sub(C), R = u.length(); u.normalize();
  const w = along.clone().addScaledVector(u, -along.dot(u)).normalize();
  return {
    R, at(a, out = V(0, 0, 0)) { return out.copy(C).addScaledVector(u, Math.cos(a) * R).addScaledVector(w, Math.sin(a) * R); },
    dir(a, out = V(0, 0, 0)) { return out.set(0, 0, 0).addScaledVector(u, -Math.sin(a)).addScaledVector(w, Math.cos(a)); },
    line(col = 0x8ac8ff, op = 0.35) {
      const pts = []; for (let i = 0; i <= 200; i++) pts.push(this.at(-1.2 + i / 200 * 2.4));
      const L = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: col, transparent: true, opacity: op, dashSize: 6, gapSize: 5, fog: false, depthWrite: false }));
      L.computeLineDistances(); L.frustumCulled = false; return L;
    } };
}

// ---------- A countdown clock on posts (big lit numbers, like the one at the Cape) ----------
// Returns { g, set(text) }: set('T-10') and so on.
export function countClock(w = 3.2) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(), h = w * 160 / 512;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.set(0, 1.2 + h / 2, 0.06); g.add(face);
  const k = new Kit(); k.box(w + 0.2, h + 0.2, 0.1, 0x2a2c2e, [0, 1.2 + h / 2, 0]); for (const s of [-1, 1]) k.box(0.1, 1.2, 0.1, 0x4a4c4e, [s * w * 0.4, 0.6, 0]);
  g.add(k.mesh(FLAT));
  const set = (text) => { x.fillStyle = '#0a0a0a'; x.fillRect(0, 0, 512, 160); x.font = 'bold 118px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a0c08'; x.fillText('88888888'.slice(0, Math.max(4, text.length)), 256, 86); x.fillStyle = '#ff4a28'; x.shadowColor = '#ff2a10'; x.shadowBlur = 14; x.fillText(text, 256, 86); x.shadowBlur = 0; tex.needsUpdate = true; };
  set('HOLD');
  return { g, set };
}

// Turn a model so its own direction a0 points along a1 and, as nearly as it can, b0 along b1
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
export function aimTwo(out, a0, a1, b0, b1) {
  _q1.setFromUnitVectors(a0, a1);
  _v1.copy(b0).applyQuaternion(_q1).addScaledVector(a1, -_v1.dot(a1)); _v2.copy(b1).addScaledVector(a1, -b1.dot(a1));
  if (_v1.lengthSq() < 1e-6 || _v2.lengthSq() < 1e-6) return out.copy(_q1);
  _v1.normalize(); _v2.normalize();
  let ang = Math.acos(Math.max(-1, Math.min(1, _v1.dot(_v2)))); if (_v1.clone().cross(_v2).dot(a1) < 0) ang = -ang;
  return out.copy(_q2.setFromAxisAngle(a1, ang)).multiply(_q1);
}
