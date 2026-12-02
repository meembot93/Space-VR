// The Moon's surface you stand on (and come down to in Eagle): `moonGround` in js/era3/worlds.js hands every
// such scene to moonSurface() here. What it is made of:
//   - the ground's own shape (the same height(x, z) as ever: rolling dust, craters with raised rims), a base mesh
//     dense round the middle, finer patches where a chapter asks (`detail`), and a ring beyond it out to the real
//     horizon, 2.4 km away, so the edge of the world is the Moon's own curve against the black
//   - its light worked out per pixel, not per corner: two maps of the ground's slopes and of the SHADOWS the low
//     Sun throws across it (a wide one for the whole patch, a sharp one round the middle; crater rims and every
//     rock cast real shadows, swept along the Sun's direction), with fine regolith and fields of small craters
//     laid over them at several sizes (tools/blender/moondust.py -> textures/ground/moon_*.png)
//   - the dust's own way with light: no air, so shadows are black; it throws light back toward the Sun, so the
//     ground glows round your own shadow ("zero phase") and is darker and rougher looking up-Sun
//   - rocks as real broken stones (models/sets/moonrocks.glb), lit and shadowed by the same maps
//   - shadows of things that move or stand on it (people, the lander, the flag): MS.shade.add(obj) draws their
//     outlines as the Sun sees them, once a frame, and the ground darkens there (works on a headset: one small
//     extra picture, no shadow maps)
//   - bootprints pressed into it: MS.prints (a trail that grows as people walk) and MS.heroPrint() (one with real
//     depth, for looking at closely)
// The Sun is the scene's own key light (found by itself), or `sun` (a direction, in the ground's own space).
import * as THREE from 'three';
import { rng, noise2 } from '../shapes.js';
import { loadGLB } from '../models.js';
import { tex } from '../surfaces.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const RG = new URLSearchParams(location.search).has('noset') ? null : await loadGLB('sets/moonrocks.glb').catch(() => null);
const ROCK = { hi: [], mid: [], lo: [] }; let BOOT = null;
if (RG) RG.scene.traverse((o) => { if (!o.isMesh) return; const m = /^rock_(hi|mid|lo)/.exec(o.name); if (m) { o.geometry.computeBoundingBox(); ROCK[m[1]].push(o.geometry); } else if (o.name === 'bootprint') BOOT = o.geometry; });
export const BOOT_W = 0.165, BOOT_L = 0.33;
const CASTER_LAYER = 5;

const COMMON = `
uniform sampler2D gFar, gNear, tFine, tCrat, tSil, tBoot;
uniform vec3 uFar, uNear, sunL, eyeL;
uniform float sunI, silOn, uQ;
uniform mat4 silM;
varying vec3 vL; varying vec3 vW;
vec3 tile(sampler2D t, vec2 p, float size, vec2 cs, vec2 off, float amp){
  vec2 q = vec2(cs.x * p.x - cs.y * p.y, cs.y * p.x + cs.x * p.y) / size + off; vec3 s = texture2D(t, q).rgb;
  vec2 g = (s.rg - 0.5) * amp; g.y = -g.y;                        // (the picture's rows run the other way)
  return vec3(cs.x * g.x + cs.y * g.y, -cs.y * g.x + cs.x * g.y, s.b); }
// the wide and the sharp map: xy the ground's slope, z how much Sun gets there, w a slow patchiness in the dust
vec4 maps(vec2 p){
  vec2 a = (p - uFar.xy) / uFar.z + 0.5, b = (p - uNear.xy) / uNear.z + 0.5;
  float wa = 1.0 - smoothstep(0.455, 0.495, max(abs(a.x - 0.5), abs(a.y - 0.5))), wb = 1.0 - smoothstep(0.44, 0.49, max(abs(b.x - 0.5), abs(b.y - 0.5)));
  vec4 f = mix(vec4(0.0, 0.0, 1.0, 0.5), texture2D(gFar, a), wa);
  if (wb > 0.0) { vec4 n = texture2D(gNear, b); f = mix(f, vec4(n.xyz, f.w), wb); }   // (the sharp map is read only inside its own square)
  return f; }
float castShadow(vec3 w){ if (silOn < 0.5) return 1.0; vec4 q = silM * vec4(w, 1.0); if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 1.0; return texture2D(tSil, q.xy).r; }
// the dust in sunlight: n the surface, alb its brightness, lit 0..1 how much Sun reaches it
vec3 moonLight(vec3 n, vec3 v, float alb, float lit){
  float mu0 = max(dot(n, sunL), 0.0), flat0 = max(sunL.y, 0.05);
  float d = mu0 / flat0; d = d / (1.0 + 0.22 * d) * 1.22;                                  // 1 on level ground; slopes toward the Sun brighter (gently capped)
  float ca = clamp(dot(v, sunL), -1.0, 1.0), ang = acos(ca);
  float phase = 0.74 + 0.3 * smoothstep(-0.3, 1.0, ca) + 0.55 * exp(-ang / 0.11);          // brighter looking down-Sun; a glow round your own shadow
  vec3 dust = vec3(0.335, 0.325, 0.308) * alb;
  return dust * (sunI / 3.0) * (d * phase * lit + 0.035); }
`;
const VERT = `
#ifdef PRINT
varying vec2 vUv; varying vec3 vTx; varying vec3 vTz; varying float vAge;
#ifdef USE_INSTANCING
attribute float age;
#endif
#endif
#ifdef ROCKS
varying vec3 vN; varying vec3 vC; varying float vY;
#endif
varying vec3 vL; varying vec3 vW;
void main(){
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  #ifdef PRINT
  vUv = uv; vAge = 1.0;
  #ifdef USE_INSTANCING
  vTx = normalize(instanceMatrix[0].xyz); vTz = normalize(instanceMatrix[2].xyz); vAge = age;
  #else
  vTx = normalize(modelMatrix[0].xyz); vTz = normalize(modelMatrix[2].xyz);
  #endif
  #endif
  #ifdef ROCKS
  vN = normalize(mat3(instanceMatrix) * normal); vC = color.rgb; vY = position.y * length(instanceMatrix[1].xyz);
  #endif
  vL = (GROUP * p).xyz;
  vec4 w = modelMatrix * p; vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG_GROUND = COMMON + `
#ifdef PRINT
varying vec2 vUv; varying vec3 vTx; varying vec3 vTz; varying float vAge;
float bootH(vec2 uv){ return (texture2D(tBoot, uv).b - 0.82) * 0.0201; }
#endif
void main(){
  vec2 p = vL.xz; vec3 vv = eyeL - vL; float dist = length(vv); vec3 v = vv / dist;
  vec4 m = maps(p);
  // fine dust at your feet (two sizes), then small craters at four sizes, each coming in with distance so that
  // nothing big is only painted where you could walk into it
  // (each layer is only read where it can be seen: the finest fade out with distance, the widest are not there up close;
  // uQ 0 is the light path for a headset running late: the two middle layers are left out)
  const vec3 Z = vec3(0.0, 0.0, 0.5);
  float w1 = smoothstep(7.0, 28.0, dist), w2 = smoothstep(28.0, 90.0, dist) * (0.45 + 1.1 * m.w), w3 = smoothstep(90.0, 300.0, dist);
  float k1 = 1.0 - smoothstep(16.0, 30.0, dist), k2 = (1.0 - smoothstep(55.0, 95.0, dist)) * uQ, k0 = (1.0 - smoothstep(45.0, 75.0, dist)) * uQ;
  vec3 f1 = Z, f2 = Z, c0 = Z, c1 = Z, c2 = Z, c3 = Z;
  if (k1 > 0.0) f1 = mix(Z, tile(tFine, p, 2.0, vec2(1.0, 0.0), vec2(0.0), 3.2), k1);
  if (k2 > 0.0) f2 = mix(Z, tile(tFine, p, 7.3, vec2(0.819, 0.574), vec2(0.37, 0.11), 3.2), k2);
  if (k0 > 0.0) c0 = mix(Z, tile(tCrat, p, 6.1, vec2(0.588, 0.809), vec2(0.21, 0.63), 2.4), k0);
  if (w1 > 0.0) c1 = tile(tCrat, p, 27.0, vec2(0.956, -0.292), vec2(0.5, 0.2), 2.4);
  if (w2 > 0.0) c2 = tile(tCrat, p, 113.0, vec2(0.259, 0.966), vec2(0.13, 0.71), 2.4);
  if (w3 > 0.0) c3 = tile(tCrat, p, 470.0, vec2(-0.743, 0.669), vec2(0.4, 0.9), 2.4);
  vec2 s = m.xy + f1.xy * 0.5 + f2.xy * 0.24 + c0.xy * 0.11 + c1.xy * 0.85 * w1 + c2.xy * w2 + c3.xy * 0.8 * w3;
  float alb = (0.86 + 0.28 * m.w) * (0.72 + 0.56 * f1.z) * (0.8 + 0.4 * f2.z) * (0.95 + 0.1 * c0.z) * mix(1.0, 0.7 + 0.6 * c1.z, w1) * mix(1.0, 0.7 + 0.6 * c2.z, w2) * mix(1.0, 0.75 + 0.5 * c3.z, w3);
  float lit = m.z * castShadow(vW), a = 1.0;
  #ifdef PRINT
  // a boot's print: its own grooves and lip, pressed smooth, and the low Sun throwing each rib's shadow across the next groove
  vec4 b = texture2D(tBoot, vUv); a = b.a * vAge;
  vec2 g = (b.rg - 0.5) * 4.0; vec2 gs = vTx.xz * g.x - vTz.xz * g.y;
  s = mix(s, m.xy + (f1.xy * 0.5 + c0.xy * 0.11) * 0.25, b.a) + gs * b.a;
  float tanE = sunL.y / max(length(sunL.xz), 0.001); vec2 sd = normalize(vec2(dot(sunL, vTx), dot(sunL, vTz)));
  float h0 = bootH(vUv), dark = 0.0;
  for (int i = 1; i <= 6; i++) { float t = float(i) * 0.0065; float hs = bootH(vUv + vec2(sd.x / ${BOOT_W.toFixed(3)}, sd.y / ${BOOT_L.toFixed(3)}) * t); dark = max(dark, (hs - h0 - t * tanE) / 0.0012); }
  lit *= 1.0 - clamp(dark, 0.0, 1.0);
  alb = mix(alb, (0.86 + 0.28 * m.w) * (0.86 + 0.5 * (b.b - 0.82)), b.a);
  if (a < 0.02) discard;
  #endif
  vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
  gl_FragColor = vec4(moonLight(n, v, alb, lit), a);
  #include <colorspace_fragment>
}`;
const FRAG_ROCK = COMMON + `
varying vec3 vN; varying vec3 vC; varying float vY;
void main(){
  vec3 vv = eyeL - vL; vec3 v = normalize(vv); vec3 n = normalize(vN);
  // a point up on a rock is in shadow if the ground a little toward the Sun's foot of it is (near enough)
  float cot = length(sunL.xz) / max(sunL.y, 0.05); vec2 q = vL.xz + normalize(sunL.xz) * max(vY, 0.0) * cot * 0.9;
  vec4 m = maps(q); float lit = mix(m.z, 1.0, smoothstep(0.02, 0.3, vY) * step(0.0, dot(n, sunL))) * castShadow(vW);
  // (a rock down in the long shadow of a crater wall: the ground a step and a few steps toward the Sun is dark too)
  vec2 sd2 = normalize(sunL.xz); lit *= smoothstep(0.05, 0.6, max(maps(q + sd2 * 1.3).z, maps(q + sd2 * 3.2).z));   // (rocks cover few pixels: these reads are cheap)
  float mu0 = max(dot(n, sunL), 0.0);
  vec3 c = vC * (sunI / 3.0) * (mu0 * 1.5 * lit + 0.05 + 0.16 * max(-n.y * 0.6 + 0.4, 0.0) * (0.4 + 0.6 * lit));   // sunlit faces; the bright ground lights its underside a little
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

let FINE = null, CRAT = null, BOOTT = null;
const QP = new URLSearchParams(globalThis.location?.search || ''), LOW = QP.has('moonlow'), SIL_EVERY = Number(QP.get('silevery') || 2);   // (?moonlow: the light path always; ?silevery=1: outlines every frame)
function tiles() {
  if (!FINE) { FINE = tex('ground/moon_fine.png', { aniso: 8 }); CRAT = tex('ground/moon_craters.png', { aniso: 8 }); BOOTT = tex('ground/bootprint.png', { aniso: 8 }); BOOTT.wrapS = BOOTT.wrapT = THREE.ClampToEdgeWrapping; }
}
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();

export function moonSurface({ size = 600, seg = 220, seed = 11, craters = [], flatten = [], boulders = [], rocks = 900, clear = [],
  sun = null, near = [0, 0], nearSize = 0, nearRes = 1024, detail = [], fine = 0, fineClear = [], ring = 2350 } = {}) {
  tiles();
  const N1 = noise2(seed), N2 = noise2(seed + 1), N3 = noise2(seed + 2), NA = noise2(seed + 7), r = rng(seed);
  const cr = [...craters];
  for (let i = 0; i < 140; i++) { const a = r() * 6.28, d = 20 + Math.pow(r(), 0.7) * size * 0.45, rad = 0.6 + Math.pow(r(), 3) * 14; cr.push([Math.cos(a) * d, Math.sin(a) * d, rad, rad * (0.18 + r() * 0.1)]); }
  nearSize = nearSize || Math.min(160, size / 4);
  // small craters you can walk through, round the middle only (real hollows in the ground, not just shading)
  const fr = rng(seed + 31), fc = [], BK = 6, bucket = new Map(), bkey = (x, z) => Math.floor(x / BK) * 4096 + Math.floor(z / BK);
  for (let i = 0; i < fine; i++) {
    const x = near[0] + (fr() - 0.5) * nearSize * 0.94, z = near[1] + (fr() - 0.5) * nearSize * 0.94; let rad = 0.45 + Math.pow(fr(), 2.4) * 2.6; const dk = 0.16 + fr() * 0.12;
    for (const [cx, cz, c2, cs] of fineClear) if (Math.hypot(x - cx, z - cz) < c2) rad = Math.min(rad, cs);
    if (rad < 0.45) continue;
    const c = [x, z, rad, rad * dk]; fc.push(c);
    for (let bx = Math.floor((x - rad * 1.6) / BK); bx <= Math.floor((x + rad * 1.6) / BK); bx++) for (let bz = Math.floor((z - rad * 1.6) / BK); bz <= Math.floor((z + rad * 1.6) / BK); bz++) { const k = bx * 4096 + bz; if (!bucket.has(k)) bucket.set(k, []); bucket.get(k).push(c); }
  }
  const curve = (x, z) => -((x * x + z * z) / (2 * 1737000));   // the Moon's curve (1737 km radius)
  const bowl = (d, D) => (d < 1 ? -D * (1 - d * d) + D * 0.25 : D * 0.25 * Math.max(0, 1 - (d - 1) / 0.6) ** 2);
  const soft = (x, z) => (N1(x / 90, z / 90) - 0.5) * 2.2 + (N2(x / 14, z / 14) - 0.5) * 0.3 + (N3(x / 3, z / 3) - 0.5) * 0.06;
  const H = (x, z) => {
    let y = soft(x, z);
    for (const [cx, cz, R, D] of cr) { const d = Math.hypot(x - cx, z - cz) / R; if (d > 1.6) continue; y += bowl(d, D); }
    if (fc.length) { const L = bucket.get(bkey(x, z)); if (L) for (const [cx, cz, R, D] of L) { const d = Math.hypot(x - cx, z - cz) / R; if (d < 1.6) y += bowl(d, D); } }
    for (const [fx, fz, f2] of flatten) { const d = Math.hypot(x - fx, z - fz); if (d < f2 * 1.6) y *= clamp01((d - f2) / (f2 * 0.6)); }
    return y + curve(x, z);
  };
  const HR = (x, z) => (N1(x / 90, z / 90) - 0.5) * 2.2 + curve(x, z);   // the far plain beyond the patch: the long swells only

  // ---- rocks: where, how big (the same throw of the dice as ever, so a chapter's rocks stay where they were) ----
  const rk = [];
  for (let i = 0; i < rocks; i++) {
    const a = r() * 6.28, d = 3 + Math.pow(r(), 1.5) * size * 0.4, x = Math.cos(a) * d, z = Math.sin(a) * d; let s = 0.05 + Math.pow(r(), 5) * 0.8;
    for (const [cx, cz, c2, cs] of clear) if (Math.hypot(x - cx, z - cz) < c2) s = Math.min(s, cs);
    rk.push([x, z, s]);
  }
  for (const b of boulders) rk.push(b);

  // ---- the two maps: heights on a grid, then slopes, then the Sun's shadows swept across ----
  const mkGrid = (cx, cz, span, res, lattice, patchy = true) => {
    const h = new Float32Array(res * res), cell = span / res, x0 = cx - span / 2, z0 = cz - span / 2;
    // the soft ground (worked out on a coarser lattice for the sharp map, and smoothed between)
    if (lattice > 1) {
      const n = Math.ceil(res / lattice) + 2, L = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) L[j * n + i] = soft(x0 + (i * lattice + 0.5) * cell, z0 + (j * lattice + 0.5) * cell);
      for (let j = 0; j < res; j++) { const fj = j / lattice, j0 = Math.floor(fj), tj = fj - j0;
        for (let i = 0; i < res; i++) { const fi = i / lattice, i0 = Math.floor(fi), ti = fi - i0, q = j0 * n + i0;
          h[j * res + i] = (L[q] * (1 - ti) + L[q + 1] * ti) * (1 - tj) + (L[q + n] * (1 - ti) + L[q + n + 1] * ti) * tj; } }
    } else for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) h[j * res + i] = soft(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell);
    const stamp = (arr, px, pz, rad, fn) => {
      const i0 = Math.max(0, Math.floor((px - rad - x0) / cell)), i1 = Math.min(res - 1, Math.ceil((px + rad - x0) / cell)), j0 = Math.max(0, Math.floor((pz - rad - z0) / cell)), j1 = Math.min(res - 1, Math.ceil((pz + rad - z0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(x0 + (i + 0.5) * cell - px, z0 + (j + 0.5) * cell - pz); if (d < rad) arr[j * res + i] = fn(arr[j * res + i], d); }
    };
    for (const [px, pz, R, D] of cr) stamp(h, px, pz, R * 1.6, (y, d) => y + bowl(d / R, D));
    for (const [px, pz, R, D] of fc) stamp(h, px, pz, R * 1.6, (y, d) => y + bowl(d / R, D));
    for (const [fx, fz, f2] of flatten) stamp(h, fx, fz, f2 * 1.6, (y, d) => y * clamp01((d - f2) / (f2 * 0.6)));
    // what throws shadows: the ground and every rock standing on it
    const hs = Float32Array.from(h);
    for (const [px, pz, s] of rk) { if (s < cell * 0.8) continue; const rad = s * 0.8, top = s * 0.62; stamp(hs, px, pz, rad, (y, d) => y + top * Math.sqrt(Math.max(0, 1 - (d / rad) ** 2))); }
    const data = new Uint16Array(res * res * 4), toH = THREE.DataUtils.toHalfFloat, one = toH(1);
    for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
      const q = j * res + i, sx = (h[j * res + Math.min(res - 1, i + 1)] - h[j * res + Math.max(0, i - 1)]) / (2 * cell), sz = (h[Math.min(res - 1, j + 1) * res + i] - h[Math.max(0, j - 1) * res + i]) / (2 * cell);
      const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell;
      data[q * 4] = toH(sx); data[q * 4 + 1] = toH(sz); data[q * 4 + 2] = one; data[q * 4 + 3] = patchy ? toH(clamp01(0.5 + (NA(x / 160 + 3, z / 160) - 0.5) * 1.1 + (NA(x / 37, z / 37 + 9) - 0.5) * 0.5)) : one;
    }
    const t = new THREE.DataTexture(data, res, res, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
    // the Sun's shadows: along each line toward the Sun keep the highest "line of sight" so far; anything below it is in shade
    const M = new Float32Array(res * res);
    const bake = (sd) => {
      const L = Math.hypot(sd.x, sd.z); if (L < 1e-4 || sd.y <= 0) { for (let q = 0; q < res * res; q++) data[q * 4 + 2] = one; t.needsUpdate = true; return; }
      const dx = sd.x / L, dz = sd.z / L, tanE = sd.y / L, alongX = Math.abs(dx) >= Math.abs(dz);
      const a = alongX ? dx : dz, b = alongX ? dz : dx, dir = a > 0 ? -1 : 1, start = a > 0 ? res - 1 : 0, sl = b / Math.abs(a);   // (walk away from the Sun, one line at a time)
      const drop = tanE * cell * Math.hypot(1, sl), pen = Math.max(0.012, drop * 0.9);
      const at = (lineI, k) => (alongX ? k * res + lineI : lineI * res + k);
      for (let n = 0, li = start; n < res; n++, li += dir) {
        for (let k = 0; k < res; k++) {
          const q = at(li, k), f = hs[q]; let lit = 1, mm = f;
          if (n > 0) { const kk = k + sl, k0 = Math.floor(kk), tk = kk - k0;
            if (k0 >= 0 && k0 < res - 1) { const pm = (M[at(li - dir, k0)] * (1 - tk) + M[at(li - dir, k0 + 1)] * tk) - drop; lit = 1 - clamp01((pm - f) / pen); if (pm > mm) mm = pm; } }
          M[q] = mm; data[q * 4 + 2] = toH(lit * lit * (3 - 2 * lit));
        }
      }
      t.needsUpdate = true;
    };
    const sample = (x, z) => { const fi = clamp01((x - x0) / span) * res - 0.5, fj = clamp01((z - z0) / span) * res - 0.5, i0 = Math.max(0, Math.min(res - 2, Math.floor(fi))), j0 = Math.max(0, Math.min(res - 2, Math.floor(fj))), ti = clamp01(fi - i0), tj = clamp01(fj - j0), q = j0 * res + i0;
      return (h[q] * (1 - ti) + h[q + 1] * ti) * (1 - tj) + (h[q + res] * (1 - ti) + h[q + res + 1] * ti) * tj; };
    return { tex: t, bake, sample, cx, cz, span };
  };
  const GF = mkGrid(0, 0, size, 1024, 1), GN = mkGrid(near[0], near[1], nearSize, nearRes, Math.max(1, Math.round(0.25 / (nearSize / nearRes))), false);

  // ---- the materials (ground, rocks and prints share the same light) ----
  const silRT = new THREE.WebGLRenderTarget(1024, 512, { depthBuffer: false, generateMipmaps: false, samples: 4 })   /* (smoothed edges: a shadow at your feet must not show the map's squares) */; silRT.texture.minFilter = silRT.texture.magFilter = THREE.LinearFilter;
  // (the outlines are then softened once into a second map, which is the one the ground reads: a shadow's edge is a soft band a few centimetres wide, never the map's squares)
  const silSoft = new THREE.WebGLRenderTarget(1024, 512, { depthBuffer: false, generateMipmaps: false }); silSoft.texture.minFilter = silSoft.texture.magFilter = THREE.LinearFilter;
  const softQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: silRT.texture } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec2 e = vec2(1.0 / 1024.0, 1.0 / 512.0); float s = texture2D(t, vUv).r * 0.2 + (texture2D(t, vUv + e * vec2(1.3, 0.6)).r + texture2D(t, vUv + e * vec2(-0.6, 1.3)).r + texture2D(t, vUv + e * vec2(-1.3, -0.6)).r + texture2D(t, vUv + e * vec2(0.6, -1.3)).r) * 0.125 + (texture2D(t, vUv + e * vec2(2.2, -1.9)).r + texture2D(t, vUv + e * vec2(1.9, 2.2)).r + texture2D(t, vUv + e * vec2(-2.2, 1.9)).r + texture2D(t, vUv + e * vec2(-1.9, -2.2)).r) * 0.075; gl_FragColor = vec4(s, s, s, 1.0); }' }));
  softQuad.frustumCulled = false; softQuad.layers.enable(CASTER_LAYER);
  const U = { gFar: { value: GF.tex }, gNear: { value: GN.tex }, tFine: { value: FINE }, tCrat: { value: CRAT }, tSil: { value: silSoft.texture }, tBoot: { value: BOOTT },
    uFar: { value: new THREE.Vector3(0, 0, size) }, uNear: { value: new THREE.Vector3(near[0], near[1], nearSize) }, sunL: { value: new THREE.Vector3(0.3, 0.25, 0.9).normalize() }, eyeL: { value: new THREE.Vector3() },
    sunI: { value: 3 }, silOn: { value: 0 }, uQ: { value: 1 }, silM: { value: new THREE.Matrix4() } };
  const grp = new THREE.Group();
  const mk = (defs, frag, extra = {}) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT.replace('GROUP', 'mat4(1.0)'), fragmentShader: frag, defines: defs, fog: false, ...extra });
  const mat = mk({}, FRAG_GROUND), rockMat = mk({ ROCKS: 1 }, FRAG_ROCK, { vertexColors: true });
  const heroMat = mk({ PRINT: 1 }, FRAG_GROUND, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const printMat = mk({ PRINT: 1 }, FRAG_GROUND, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });

  // ---- the ground itself ----
  const inPatch = (x, z, m) => { for (const [px, pz, half] of detail) if (Math.abs(x - px) < half - m && Math.abs(z - pz) < half - m) return true; return false; };
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // denser near the middle (where you stand), wider apart out to the horizon
    let x = p.getX(i), z = p.getZ(i); const r0 = Math.hypot(x, z), kk = r0 > 0 ? Math.pow(r0 / (size / 2), 1.7) * (size / 2) / r0 : 0;
    x *= kk; z *= kk; const e = clamp01((Math.max(Math.abs(x), Math.abs(z)) / size - 0.42) / 0.08), ee = e * e * (3 - 2 * e);
    let y = H(x, z) * (1 - ee) + HR(x, z) * ee;
    const sp = (size / seg) * 1.7 * Math.pow(Math.max(r0 * kk, 0.01) / (size / 2), 0.412) * 1.6 + 0.3;   // (about a cell and a half of this mesh, here)
    if (inPatch(x, z, sp)) y -= 0.7;                                                                        // a finer patch lies over this spot
    p.setXYZ(i, x, y, z);
  }
  const ground = new THREE.Mesh(g, mat); ground.frustumCulled = false; ground.name = 'moon_ground'; grp.add(ground);
  let patchTris = 0; const patches = [];
  for (const [px, pz, half, step] of detail) {
    const n = Math.round(half * 2 / step), pg = new THREE.PlaneGeometry(half * 2, half * 2, n, n); pg.rotateX(-Math.PI / 2); pg.deleteAttribute('uv'); pg.deleteAttribute('normal');
    const pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) + px, z = pp.getZ(i) + pz; pp.setXYZ(i, x, H(x, z) + 0.004, z); }
    const pm = new THREE.Mesh(pg, mat); pm.frustumCulled = false; pm.name = 'moon_patch'; grp.add(pm); patchTris += n * n * 2;
    patches.push({ px, pz, half, n, c: half * 2 / n, y: pp });
  }
  // the height of the ground as it is DRAWN (the patches' own facets): prints and boots sit on this
  const meshH = (x, z) => {
    for (const P of patches) { const fx = (x - P.px + P.half) / P.c, fz = (z - P.pz + P.half) / P.c; if (fx < 0 || fz < 0 || fx >= P.n || fz >= P.n) continue;
      const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, n1 = P.n + 1, a = P.y.getY(ix + n1 * iz), b = P.y.getY(ix + n1 * (iz + 1)), c = P.y.getY(ix + 1 + n1 * (iz + 1)), d = P.y.getY(ix + 1 + n1 * iz);
      return tx + tz <= 1 ? a + (d - a) * tx + (b - a) * tz : c + (b - c) * (1 - tx) + (d - c) * (1 - tz); }
    return H(x, z);
  };
  if (ring > size * 0.6) {   // out to the horizon
    const SEGS = 96, RINGS = 18, r0 = size * 0.47, pos = [], idx = [];
    for (let i = 0; i <= RINGS; i++) { const rr = r0 * Math.pow(ring / r0, i / RINGS); for (let j = 0; j < SEGS; j++) { const a = j / SEGS * 6.2832, x = Math.cos(a) * rr, z = Math.sin(a) * rr; pos.push(x, HR(x, z) - (i === 0 ? 0.6 : 0), z); } }
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEGS; j++) { const a = i * SEGS + j, b = i * SEGS + (j + 1) % SEGS, c = a + SEGS, d = b + SEGS; idx.push(a, b, c, b, d, c); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx);
    const rm = new THREE.Mesh(rg, mat); rm.frustumCulled = false; rm.name = 'moon_far'; grp.add(rm);
  }

  // ---- rocks: real broken stones, three weights of them ----
  // (`rocks` keeps the old shape for whoever reads it: one InstancedMesh whose instances are the rocks of 0.3 m and up)
  const api = new THREE.InstancedMesh(new THREE.BufferGeometry(), rockMat, rk.filter((q) => q[2] >= 0.3).length); api.visible = true; api.frustumCulled = false; api.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  { let n = 0; const lists = { hi: ROCK.hi.map(() => []), mid: ROCK.mid.map(() => []), lo: ROCK.lo.map(() => []) };
    rk.forEach(([x, z, s], i) => {
      const rot = [r(), r() * 6, r()];
      if (s >= 0.3) { _m.compose(_v.set(x, H(x, z) + s * 0.2, z), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(s, s, s)); api.setMatrixAt(n++, _m); }
      const kind = s >= 0.6 ? 'hi' : s >= 0.16 ? 'mid' : 'lo', L = lists[kind]; if (!L.length) return;
      // (the stones are modelled about 0.9 across for a size of 1, sitting on their flat undersides)
      L[i % L.length].push([x, z, s * 1.15, rot[1], (rot[0] - 0.5) * 0.3, (rot[2] - 0.5) * 0.3]);
    });
    for (const kind of ['hi', 'mid', 'lo']) lists[kind].forEach((L, vi) => { if (!L.length) return;
      const im = new THREE.InstancedMesh(ROCK[kind][vi], rockMat, L.length); im.frustumCulled = false; im.name = 'moon_rocks';
      L.forEach(([x, z, s, ry, rx, rz], i) => { _m.compose(_v.set(x, H(x, z) - s * 0.03, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s * (0.8 + (i % 5) * 0.08), s)); im.setMatrixAt(i, _m); });
      api.add(im); });
  }
  grp.add(api);

  // ---- bootprints ----
  // a trail: MS.prints.add(x, z, yaw, left) presses one in (yaw: the way the walker faces); it shows at once
  const PN = 420, pgeo = new THREE.PlaneGeometry(BOOT_W, BOOT_L).rotateX(-Math.PI / 2);
  { const uv = pgeo.attributes.uv, pp = pgeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / BOOT_W + 0.5, pp.getZ(i) / BOOT_L + 0.5); }
  const ages = new THREE.InstancedBufferAttribute(new Float32Array(PN).fill(1), 1); pgeo.setAttribute('age', ages);
  const trail = new THREE.InstancedMesh(pgeo, printMat, PN); trail.count = 0; trail.frustumCulled = false; trail.renderOrder = 2; trail.name = 'moon_prints'; grp.add(trail);
  let pn = 0; const _q2 = new THREE.Quaternion();
  // (lie on the slope, toe the way the walker faces)
  const tilt = (x, z, yaw) => { const e = 0.12, sx = (meshH(x + e, z) - meshH(x - e, z)) / (2 * e), sz = (meshH(x, z + e) - meshH(x, z - e)) / (2 * e);
    _q.setFromEuler(_e.set(-Math.atan(sz), 0, Math.atan(sx))).multiply(_q2.setFromAxisAngle(_v2.set(0, 1, 0), yaw + Math.PI)); };
  const prints = {
    mesh: trail, get count() { return trail.count; },
    add(x, z, yaw, left = false) {
      const i = pn % PN; pn++;
      tilt(x, z, yaw); _m.compose(_v.set(x, meshH(x, z) + 0.006, z), _q, _s.set(left ? -1 : 1, 1, 1)); trail.setMatrixAt(i, _m); trail.instanceMatrix.needsUpdate = true;
      trail.count = Math.min(PN, pn);
    },
    clear() { pn = 0; trail.count = 0; },
  };
  // one print with real depth (the geometry of models/sets/moonrocks.glb `bootprint`): for the one you are shown
  const heroPrint = (x, z, yaw, left = false) => {
    const geo = (BOOT || pgeo).clone(); geo.setAttribute('age', new THREE.InstancedBufferAttribute(new Float32Array([1]), 1));
    const m = new THREE.InstancedMesh(geo, heroMat, 1); m.frustumCulled = false; m.renderOrder = 3; m.name = 'moon_print';
    tilt(x, z, yaw); _m.compose(_v.set(x, meshH(x, z) + (BOOT ? 0.019 : 0.006), z), _q, _s.set(left ? -1 : 1, 1, 1)); m.setMatrixAt(0, _m); grp.add(m); return m;
  };

  // ---- the Sun, and the shadows of whatever stands on the ground ----
  const sunDirL = new THREE.Vector3(), baked = new THREE.Vector3();
  const setSun = (dirLocal, intensity) => {
    sunDirL.copy(dirLocal).normalize(); U.sunL.value.copy(sunDirL); if (intensity != null) U.sunI.value = intensity;
    if (baked.lengthSq() === 0 || baked.dot(sunDirL) < 0.9997) { baked.copy(sunDirL); GF.bake(sunDirL); GN.bake(sunDirL); }
  };
  if (sun) setSun(sun);
  const casters = [], silCam = new THREE.OrthographicCamera(-13, 13, 8, -3, 1, 600), black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, fog: false });
  silCam.layers.set(CASTER_LAYER);
  const shade = {
    box: { x: 0, z: 0, half: 13, behind: 34, ahead: 12, tall: 8 }, on: true, dirty: 0,
    add(...objs) { for (const o of objs) if (o && !casters.includes(o)) casters.push(o); shade.dirty = 0; return shade; },
    focus(x, z, o = {}) { Object.assign(shade.box, { x, z }, o); },
  };
  let silN = 0; const stats = { sil: 0, force: null };   // (force: 0 or 1 pins the light or the full path, for measuring)
  let lights = null, lightT = 0, lastFrame = -1; const white = new THREE.Color(1, 1, 1), _old = new THREE.Color(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const before = (renderer, scene, camera) => {
    grp.updateWorldMatrix(true, false); _m.copy(grp.matrixWorld).invert();
    U.eyeL.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_m);
    const fr0 = renderer.info.render.frame; if (fr0 === lastFrame) return; lastFrame = fr0;
    // the Sun: the scene's brightest directional light that shines down
    if (!sun) {
      if (!lights || --lightT < 0) { lights = []; lightT = 240; scene.traverse((o) => { if (o.isDirectionalLight) lights.push(o); }); }
      let best = null, bi = 0.05; for (const L of lights) { if (L.intensity <= bi) continue; L.getWorldPosition(_v); L.target.getWorldPosition(_v2); if (_v.y - _v2.y > 0) { best = L; bi = L.intensity; } }
      if (best) { best.getWorldPosition(_v); best.target.getWorldPosition(_v2); _v.sub(_v2).normalize().transformDirection(_m); setSun(_v, best.intensity); }
    }
    // outlines of the things standing on the ground, as the Sun sees them
    // a headset running late (the same sign the star dust thins itself by): the light path, until it is smooth again
    { const d = LOW ? 0 : (globalThis.G?.sky?.starField?.detail ?? 1); if (d < 0.9) U.uQ.value = 0; else if (d >= 1) U.uQ.value = 1; if (stats.force != null) U.uQ.value = stats.force; }
    U.silOn.value = shade.on && casters.length ? 1 : 0;
    if (!U.silOn.value) return;
    // the outlines are drawn afresh every other frame (every third on the light path): at 72 frames a second nobody sees it
    if (++silN % (U.uQ.value ? SIL_EVERY : SIL_EVERY + 1) && silN > 2) return;
    stats.sil++;
    if (--shade.dirty < 0) { shade.dirty = 45; for (const c of casters) c.traverse((o) => o.layers.enable(CASTER_LAYER)); }
    const B = shade.box, sw = _v.copy(sunDirL).transformDirection(grp.matrixWorld), E = Math.asin(clamp01(sw.y)), sE = Math.sin(E), cE = Math.cos(E);
    const fy = H(B.x, B.z); _v2.set(B.x, fy, B.z).applyMatrix4(grp.matrixWorld);
    silCam.position.copy(_v2).addScaledVector(sw, 300); silCam.up.set(0, 1, 0); silCam.lookAt(_v2);
    silCam.left = -B.half; silCam.right = B.half; silCam.top = Math.max(B.behind * sE, B.tall * cE) + 0.6; silCam.bottom = -B.ahead * sE - 0.6; silCam.updateProjectionMatrix(); silCam.updateMatrixWorld(true);
    U.silM.value.copy(bias).multiply(silCam.projectionMatrix).multiply(silCam.matrixWorldInverse);
    const rt = renderer.getRenderTarget(), xr = renderer.xr.enabled, au = renderer.shadowMap.autoUpdate, om = scene.overrideMaterial, bg = scene.background, a0 = renderer.getClearAlpha(); renderer.getClearColor(_old);
    renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; scene.overrideMaterial = black; scene.background = null;
    renderer.setRenderTarget(silRT); renderer.setClearColor(white, 1); renderer.clear(); renderer.render(scene, silCam);
    scene.overrideMaterial = null; renderer.setRenderTarget(silSoft); renderer.render(softQuad, silCam);
    scene.overrideMaterial = om; scene.background = bg; renderer.setClearColor(_old, a0); renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = au; renderer.setRenderTarget(rt); if (camera.viewport) renderer.state.viewport(camera.viewport); lastFrame = renderer.info.render.frame;
  };
  grp.traverse((o) => { if (o.isMesh) o.onBeforeRender = before; });
  const addPrintHook = (m) => { m.onBeforeRender = before; return m; };
  let tris = (seg * seg * 2) + patchTris; api.children.forEach((im) => { tris += (im.geometry.index ? im.geometry.index.count : im.geometry.attributes.position.count) / 3 * im.count; });
  return { group: grp, height: H, meshHeight: meshH, ground, rocks: api, prints, heroPrint: (...a) => addPrintHook(heroPrint(...a)), shade, setSun, stats, tris: Math.round(tris), mat, uniforms: U, rockList: rk,
    dispose() { silRT.dispose(); silSoft.dispose(); GF.tex.dispose(); GN.tex.dispose(); } };
}
