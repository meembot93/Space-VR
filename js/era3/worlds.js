// Era 3 places that many chapters share: the Earth seen from orbit (day side, night side with city
// lights, a cloud layer, the thin blue air, sunrise on its edge), the Moon as a whole cratered
// globe (the real near side, js/moontex.js), the Moon's surface you stand on, open ground (steppe,
// grass, sand) and the sea.
import * as THREE from 'three';
import { Space, lonLat } from '../wow/space.js';
import { glowPoints, glowSprite } from '../wow/fx.js';
import { moonFields } from '../moontex.js';
import { rng, noise2 } from '../shapes.js';
import { canvasTex, clamp } from '../util.js';
import { FLAT } from '../kit.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { texGround } from '../surfaces.js';
import { moonSurface } from './moonsurf.js';
const OLD_MOON = new URLSearchParams(location.search).has('oldmoon');

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const _a = new THREE.Vector3();

// A few big cities (lat, lon) for the lights on the night side of the Earth
export const CITIES = [[55.7, 37.6], [59.9, 30.3], [51.5, -0.1], [48.9, 2.3], [52.5, 13.4], [40.7, -74], [41.9, -87.6], [34, -118.2], [19.4, -99.1], [-23.5, -46.6], [-34.6, -58.4], [35.7, 139.7], [34.7, 135.5], [31.2, 121.5], [39.9, 116.4], [22.5, 114.1], [19.1, 72.9], [28.6, 77.2], [22.6, 88.4], [30, 31.2], [41, 29], [45.5, -73.6], [43.7, -79.4], [37.8, -122.4], [29.8, -95.4], [-33.9, 151.2], [-37.8, 145], [1.3, 103.8], [13.8, 100.5], [-6.2, 106.8], [6.5, 3.4], [-26.2, 28], [40.4, -3.7], [41.9, 12.5], [45.5, 9.2], [50.4, 30.5], [53.9, 27.6], [43.2, 76.9], [41.3, 69.3], [56.8, 60.6], [55, 82.9], [33.7, 73], [24.9, 67], [35.7, 51.4], [33.3, 44.4], [39.7, -105], [47.6, -122.3], [25.8, -80.2], [42.4, -71], [38.9, -77], [-12, -77], [4.7, -74.1], [10.5, -66.9], [60.2, 24.9], [59.3, 18.1], [55.7, 12.6], [47.5, 19], [50.1, 14.4], [52.2, 21], [44.4, 26.1], [37.6, 127], [14.6, 121], [23.1, -82.4], [28.5, -81.4], [32.8, -96.8], [33.7, -84.4], [44.9, -93.2], [39.1, -94.6], [36.2, -115.1], [35.1, -106.6]];

// ---------- The Earth from space ----------
// A Space (js/wow/space.js) with city lights on the night side and a drifting cloud layer.
// opts: { earthR (m), cities (true), clouds (true), air (1.014: how far out the shell of blue air stands, in radii;
//         a little more, 1.03, keeps the blue edge alive when the whole Earth is only a few degrees across),
//         gain (1: brightness; the far Earth out of a cabin window is a brilliant little marble, about 1.4) }
// Every Earth a chapter makes is remembered, so the chapter can take them all away when it ends (one left
// showing stayed in the sky of every later chapter: a second, dark Earth)
let MADE = [];
export function trackSpaces() { return (MADE = []); }
export function earthSpace(G, { earthR = 400, cities = true, clouds = true, air = 1.014, gain = 1 } = {}) {
  const SP = new Space(G, { earthR }); MADE.push(SP);
  // the real Earth: NASA's Blue Marble by day, the city lights of the Black Marble by night, real
  // weather over it, sunlight glinting off the seas, and blue air thickening toward the edge
  const T = earthMaps();
  const U = SP.earthU = { day: { value: T.day }, night: { value: T.night }, clouds: { value: T.clouds }, water: { value: T.water }, sun: { value: SP.sunDir }, drift: { value: 0 }, lights: { value: cities ? 1 : 0 }, cloudy: { value: clouds ? 1 : 0 }, near: { value: 0 }, gain: { value: gain } };
  const old = SP.ball.material;
  SP.ball.geometry.dispose(); SP.ball.geometry = new THREE.SphereGeometry(earthR, earthR >= 100 ? 192 : 96, earthR >= 100 ? 128 : 64);
  SP.ball.material = new THREE.ShaderMaterial({ uniforms: U, vertexShader: EARTH_VS, fragmentShader: EARTH_FS, fog: false }); old.dispose();
  SP.cities = new THREE.Group(); SP.clouds = new THREE.Group(); SP.earth.add(SP.cities, SP.clouds);   // (kept for chapters that show or hide them)
  const up = SP.update.bind(SP);
  // the air is a thin bright line at the edge of the world, not a thick glow
  SP.atmo.scale.setScalar(air / 1.035); SP.atmo2.visible = false;
  // In low orbit the Earth fills the view and its edge is almost straight. Chapters put its middle about
  // 1.15 radii away (which looks like 950 km up); when you're that close, the ball grows so you're 9%
  // of its radius up, the look of a real orbit (SP.low = false keeps the ball as placed).
  SP.low = true;
  // turn the world so a place (lat, lon in degrees) is right below you (or below `from`)
  SP.face = (lat, lon, from = new THREE.Vector3(0, 1.6, 0)) => { const v = lonLat(lat, lon), t = from.clone().sub(SP.earth.position).normalize(); SP.earth.quaternion.setFromUnitVectors(v, t); return SP; };
  const _c = new THREE.Vector3(), _e = new THREE.Vector3();
  SP.update = (dt) => { up(dt); if (SP.on) {
    U.drift.value = (U.drift.value + dt * 0.0003) % 1; U.lights.value = cities && SP.cities.visible ? 1 : 0;
    const d = G.camera.getWorldPosition(_c).distanceTo(SP.earth.getWorldPosition(_e)) / (earthR * SP.earth.scale.x), close = SP.low && d > 1.02 && d < 1.7;
    const k = close ? Math.max(1, d / 1.09) : 1; SP.ball.scale.setScalar(k); SP.atmo.scale.setScalar(k * air / 1.035); U.near.value = close ? 1 : 0;
  } };
  return SP;
}
let MAPS = null;
function earthMaps() {
  if (MAPS) return MAPS;
  const L = new THREE.TextureLoader(), at = (f) => new URL('../../data/' + f, import.meta.url).href;
  const load = (f, srgb) => { const t = L.load(at(f)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };
  return (MAPS = { day: load('earth_day.jpg', true), night: load('earth_night.jpg', true), clouds: load('earth_clouds.jpg', false), water: load('earth_water.jpg', false) });
}
const EARTH_VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
  void main(){ vUv = uv; vP = normalize(position); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const EARTH_FS = `uniform sampler2D day, night, clouds, water; uniform vec3 sun; uniform float drift, lights, cloudy, near, gain;
  varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vP;
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ return vn(p) * 0.5 + vn(p * 2.03) * 0.3 + vn(p * 4.1) * 0.2; }
  void main(){
    vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
    float nd = dot(N, sun), diff = max(nd, 0.0), dayK = smoothstep(-0.1, 0.22, nd);
    vec3 alb = texture2D(day, vUv).rgb; float sea = texture2D(water, vUv).r;
    vec2 cuv = vec2(vUv.x + drift, vUv.y);
    float c = texture2D(clouds, cuv).r * cloudy, cs = texture2D(clouds, cuv + vec2(0.0015, 0.001)).r * cloudy;   // (cs: the clouds' shadows)
    // close up (low orbit) the maps run out of detail: break the clouds into puffs and wisps, and give the land and sea fine grain
    if (near > 0.5) {
      vec3 q = vP + vec3(drift * 6.2832, 0.0, 0.0);
      float n1 = fbm(q * 150.0), n2 = fbm(q * 520.0);
      float edge = smoothstep(0.02, 0.3, c) * (1.0 - smoothstep(0.75, 1.0, c));
      float cells = smoothstep(0.56, 0.74, fbm(q * 210.0) * 0.75 + n2 * 0.25) * smoothstep(0.42, 0.62, fbm(q * 28.0));   // fields of small puffs where the map shows clear air
      c = clamp(c + (n1 - 0.5) * 0.7 * edge + (n2 - 0.5) * 0.45 * edge, 0.0, 1.0); c = max(smoothstep(0.08, 0.7, c) * mix(0.72, 1.0, n1 * 0.5 + n2 * 0.5), cells * 0.6);
      cs = clamp(cs + (fbm((q + vec3(0.0012)) * 150.0) - 0.5) * 0.7 * edge, 0.0, 1.0); cs = max(smoothstep(0.1, 0.8, cs), smoothstep(0.56, 0.74, fbm((q + vec3(0.0012)) * 210.0)) * smoothstep(0.42, 0.62, fbm(q * 28.0)) * 0.5);
      alb *= mix(0.86 + 0.28 * fbm(vP * 700.0), 0.95 + 0.1 * n1, sea);
    }
    vec3 col = alb * (diff * 1.25 * (1.0 - cs * 0.35) + 0.012);
    vec3 H = normalize(sun + V); col += vec3(1.0, 0.94, 0.82) * pow(max(dot(N, H), 0.0), 70.0) * sea * 0.7 * dayK * (1.0 - c);
    col = mix(col, vec3(1.0) * (diff * 1.2 + 0.02), smoothstep(0.05, 0.75, c) * 0.95);
    vec3 nt = texture2D(night, vUv).rgb; float L = clamp((nt.r + nt.g) * 0.5 - nt.b * 0.95, 0.0, 1.0);
    col += vec3(1.0, 0.76, 0.42) * L * 4.0 * (1.0 - dayK) * (1.0 - c * 0.8) * lights;
    // the air: a blue veil that thickens toward the edge of the world, and a warm band where day meets night
    float rim = 1.0 - max(dot(N, V), 0.0);
    vec3 haze = mix(vec3(0.28, 0.52, 1.0), vec3(0.62, 0.8, 1.0), rim);
    col = mix(col, haze * (0.2 + diff * 1.1), (pow(rim, 3.6) * 0.75 + pow(rim, 14.0) * 0.25) * smoothstep(-0.2, 0.15, nd));
    float band = smoothstep(-0.16, 0.0, nd) * (1.0 - smoothstep(0.0, 0.22, nd)); col += vec3(1.0, 0.4, 0.15) * band * 0.1 * (0.5 + c);
    gl_FragColor = vec4(col * gain, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// ---------- The Moon as a globe ----------
// The real near side, every crater's walls shaded by the light, the line between day and night
// throwing long shadows. R: radius (m). setSun(worldDir) aims the light.
let moonTex = null;
function moonData() {
  if (moonTex) return moonTex;
  const W = 1024, H = 512, F = moonFields('map', W, H), hr = F.h, al = F.alb, data = new Uint8Array(W * H * 4);
  for (let p = 0; p < W * H; p++) {
    data[p * 4] = clamp(Math.round((0.5 + hr[p] / 0.06) * 255), 0, 255); data[p * 4 + 1] = clamp(Math.round(al[p] * 255), 0, 255);
    const x = p % W, y = (p / W) | 0, gu = (hr[y * W + (x + 1) % W] - hr[y * W + (x + W - 1) % W]) / 2, gv = (hr[Math.min(H - 1, y + 1) * W + x] - hr[Math.max(0, y - 1) * W + x]) / 2;
    data[p * 4 + 2] = clamp(Math.round((0.5 + gu / 0.008) * 255), 0, 255); data[p * 4 + 3] = clamp(Math.round((0.5 + gv / 0.008) * 255), 0, 255);
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return (moonTex = { tex, hr, W, H });
}
// A tile of small craters for close passes (height, brightness and the two slopes in one texture; it
// repeats, and every crater that crosses an edge carries on at the other side). Made once, shared.
let craterTex = null;
export function craterTile() {
  if (craterTex) return craterTex;
  const S = 512, h = new Float32Array(S * S), al = new Float32Array(S * S).fill(0.5), r = rng(77);
  const put = (cx, cy, rad, D, fresh) => {
    const e = Math.ceil(rad * 1.7);
    for (let dy = -e; dy <= e; dy++) for (let dx = -e; dx <= e; dx++) {
      const d = Math.hypot(dx, dy) / rad; if (d > 1.7) continue;
      const q = ((Math.round(cy) + dy + S * 4) % S) * S + (Math.round(cx) + dx + S * 4) % S;
      if (d < 1) { h[q] += -D * (1 - d * d) + D * 0.24; al[q] += fresh * 0.1 * d * d - 0.03 * (1 - d); }
      else { const f = 1 - (d - 1) / 0.7; h[q] += D * 0.24 * f * f; al[q] += fresh * 0.14 * f; }
    }
  };
  for (let i = 0; i < 46; i++) { const rad = 14 + Math.pow(r(), 2.2) * 26; put(r() * S, r() * S, rad, rad * (0.2 + r() * 0.1), r() < 0.3 ? 1 : 0.15); }
  for (let i = 0; i < 420; i++) { const rad = 3 + Math.pow(r(), 2.5) * 11; put(r() * S, r() * S, rad, rad * (0.22 + r() * 0.12), r() < 0.25 ? 1 : 0.2); }
  for (let i = 0; i < 2600; i++) { const rad = 1 + r() * 2; put(r() * S, r() * S, rad, rad * 0.3, 0.3); }
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = y * S + x, su = (h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]) / 2, sv = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) / 2;
    data[q * 4] = clamp(Math.round((0.5 + h[q] / 30) * 255), 0, 255); data[q * 4 + 1] = clamp(Math.round(al[q] * 255), 0, 255);
    data[q * 4 + 2] = clamp(Math.round((0.5 + su / 2) * 255), 0, 255); data[q * 4 + 3] = clamp(Math.round((0.5 + sv / 2) * 255), 0, 255);
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return (craterTex = tex);
}
// (a globe you skim low over, R of 800 m or more, also gets the crater tile laid over the map, twice
// at two sizes, so the ground below is pocked with small craters instead of smooth; `near` forces it)
export function moonGlobe(R = 100, { seg = 160, relief = 1.4, near = R >= 800, tile = 300 } = {}) {   // relief: how tall the mountains stand (1.4 seen from afar; less when you skim low over it)
  const { tex, hr, W, H } = moonData();
  const geo = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.65)); geo.rotateY(-Math.PI / 2);
  const P = geo.attributes.position, UV = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const u = UV.getX(i), w = UV.getY(i), x = ((Math.floor(u * W) % W) + W) % W, y = Math.max(0, Math.min(H - 1, Math.floor(w * H))), pf = Math.min(1, Math.max(0, (Math.min(w, 1 - w) - 0.012) / 0.06)), k = 1 + hr[y * W + x] * relief * pf;   // (flat at the very poles, where the map's columns pinch together)
    P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: { hm: { value: tex }, L: { value: new THREE.Vector3(1, 0, 0) }, op: { value: 1 }, bump: { value: 0.06 * 12.2 * 2.2 * (near ? R / 650 : 1) }, earth: { value: 0.03 },
      dm: { value: near ? craterTile() : null }, dk: { value: R / tile }, dOn: { value: near ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz; void main(){ vUv = uv; vO = position; mat3 m3 = mat3(modelMatrix); vAx = normalize(m3[0]); vAy = normalize(m3[1]); vAz = normalize(m3[2]); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D hm, dm; uniform vec3 L; uniform float op, bump, earth, dOn, dk; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vO; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz;
      // the crater tile laid on from the three sides (so it never stretches, wherever on the globe you are): slopes in xyz, brightness in w
      vec4 pocks(vec3 p){ vec3 w = pow(abs(normalize(p)), vec3(6.0)); w /= (w.x + w.y + w.z); vec4 a = texture2D(dm, p.yz), b = texture2D(dm, p.zx), c = texture2D(dm, p.xy);
        vec3 g = w.x * vec3(0.0, a.b - 0.5, a.a - 0.5) + w.y * vec3(b.a - 0.5, 0.0, b.b - 0.5) + w.z * vec3(c.b - 0.5, c.a - 0.5, 0.0); return vec4(g * 2.0, w.x * a.g + w.y * b.g + w.z * c.g); }
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
      void main(){ vec4 t = texture2D(hm, vUv); float pole = smoothstep(0.012, 0.07, min(vUv.y, 1.0 - vUv.y)); float h = t.r; float alb = mix(0.5, t.g, pole);   // (the map's columns pinch together at the poles: fade it out there)
        vec3 n = normalize(vN); vec3 sx = dFdx(vP), sy = dFdy(vP); vec2 g = (t.ba - 0.5) * (0.008 / 0.06) * vec2(${W}.0, ${H}.0); vec2 ux = dFdx(vUv), uy = dFdy(vUv); if (abs(ux.x) > 0.5) ux.x = 0.0; if (abs(uy.x) > 0.5) uy.x = 0.0;
        vec2 dh = vec2(dot(g, ux), dot(g, uy)) * bump * pole;
        vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
        vec3 bn = normalize(abs(det) * n - grad);
        // (small craters at three sizes, each thinned by its own slow noise so no two stretches look alike; the finest only close by)
        if (dOn > 0.0) { vec4 d1 = pocks(vO * dk), d2 = pocks(vO.zxy * dk * 0.23 + vec3(0.37, 0.11, 0.6)), d3 = pocks(vO.yzx * dk * 2.9 + vec3(0.61, 0.27, 0.05));
          float w1 = 0.3 + 0.7 * smoothstep(0.35, 0.65, n3(vO * 9.0 + 4.0)), w2 = 0.25 + 0.75 * smoothstep(0.4, 0.7, n3(vO * 3.7 + 11.0)), w3 = (0.3 + 0.7 * smoothstep(0.35, 0.7, n3(vO * 23.0 + 7.0))) * (1.0 - smoothstep(250.0, 800.0, length(vP - cameraPosition)));
          vec3 go = d1.xyz * w1 * 0.8 + d2.xyz * w2 * 0.75 + d3.xyz * w3 * 0.7, gw = vAx * go.x + vAy * go.y + vAz * go.z; gw -= n * dot(gw, n);
          bn = normalize(bn - gw * 0.85 * dOn); alb *= (1.0 + (d1.w - 0.5) * 0.5 * w1) * (1.0 + (d2.w - 0.5) * 0.4 * w2) * (1.0 + (d3.w - 0.5) * 0.4 * w3) * (0.92 + 0.16 * n3(vO * 5.0 + 2.0)); }
        float d = max(dot(bn, L), 0.0); float term = smoothstep(-0.07, 0.05, dot(n, L));
        float peaks = smoothstep(0.62, 0.7, h) * smoothstep(-0.12, -0.02, dot(n, L)) * (1.0 - term);
        vec3 col = vec3(1.0, 0.97, 0.92) * alb * (1.35 * pow(d, 0.85) * term + 0.9 * peaks) + vec3(0.035, 0.04, 0.055) * alb * earth * 10.0;
        gl_FragColor = vec4(col, op); }`,
    transparent: false, fog: false,
  });
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(R); m.frustumCulled = false;
  m.userData.setSun = (dir) => mat.uniforms.L.value.copy(dir).normalize();
  m.userData.mat = mat;
  return m;
}

// The crater tile as a plain picture (grey ground, darker bowls, bright rims and splashes) for the
// Moon seen from orbit; its brightness also works as the bump.
let orbitTex = null;
function orbitDust() {
  if (orbitTex) return orbitTex;
  const src = craterTile().image.data, S = 512;
  orbitTex = canvasTex(S, S, (g) => { const im = g.createImageData(S, S); for (let q = 0; q < S * S; q++) { const hh = src[q * 4] / 255, a = src[q * 4 + 1] / 255, v = clamp(150 + (hh - 0.5) * 300 + (a - 0.5) * 240, 40, 255); im.data[q * 4] = v; im.data[q * 4 + 1] = v * 0.985; im.data[q * 4 + 2] = v * 0.96; im.data[q * 4 + 3] = 255; } g.putImageData(im, 0, 0); });
  orbitTex.wrapS = orbitTex.wrapT = THREE.RepeatWrapping; orbitTex.anisotropy = 8;
  return orbitTex;
}

// The Moon from orbit, as the photographs show it (AS11-44-6642): wide dark plains and paler uplands, craters of
// every size (few big, many small, thinner on the plains), each with its sunward wall lit and its floor in shade,
// and no pattern the eye can catch. The crater tile is laid on four times, at four sizes and four turns, each
// layer thinned by its own slow noise and the whole ground pulled about a little so that no row lines up.
const OLD_ORBIT = new URLSearchParams(location.search).has('oldorbit');
function orbitLook(mat, seed = 1) {
  mat.map = orbitDust();   // (kept for whoever reaches for it; the picture below is what is drawn)
  const U = { tCr: { value: craterTile() }, oSeed: { value: (seed % 97) * 0.731 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOP; varying vec3 vGx; varying vec3 vGz;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position.xz; vGx = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vGz = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tCr; uniform float oSeed; varying vec2 vOP; varying vec3 vGx; varying vec3 vGz;
      float oH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + oSeed) * 43758.5453); }
      float oN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oH(i), oH(i + vec2(1.0, 0.0)), f.x), mix(oH(i + vec2(0.0, 1.0)), oH(i + vec2(1.0, 1.0)), f.x), f.y); }
      float oF(vec2 p){ return oN(p) * 0.55 + oN(p * 2.13 + 7.1) * 0.3 + oN(p * 4.7 + 3.3) * 0.15; }
      // one laying of the tile: xy the slope of the ground (in the ground's own x and z), z its brightness about 0, w its height about 0
      vec4 oL(vec2 p, float size, vec2 cs, vec2 off){ vec2 q = vec2(cs.x * p.x - cs.y * p.y, cs.y * p.x + cs.x * p.y) / size + off; vec4 t = texture2D(tCr, q);
        vec2 g = (t.ba - 0.5) * 2.0; return vec4(cs.x * g.x + cs.y * g.y, -cs.y * g.x + cs.x * g.y, t.g - 0.5, t.r - 0.5); }
      vec2 oS; float oA;
      void orbitMoon(){
        vec2 p = vOP + (vec2(oN(vOP / 310.0 + 3.0), oN(vOP / 310.0 + 9.0)) - 0.5) * 120.0;                       // pulled about, so nothing lines up
        float mare = smoothstep(0.42, 0.6, oF(vOP / 1150.0 + 1.7));                                                 // 1 on the dark plains
        float d = length(vViewPosition);
        vec4 a = oL(p, 1870.0, vec2(0.921, 0.390), vec2(0.13, 0.57)), b = oL(p, 690.0, vec2(-0.438, 0.899), vec2(0.71, 0.23));
        vec4 c = oL(p, 251.0, vec2(0.669, -0.743), vec2(0.37, 0.91)), e = oL(p, 93.0, vec2(0.105, 0.995), vec2(0.5, 0.1));
        float wa = 0.9, wb = (0.35 + 0.65 * smoothstep(0.35, 0.65, oN(p / 900.0 + 21.0))) * mix(1.0, 0.5, mare);
        float wc = (0.3 + 0.7 * smoothstep(0.35, 0.65, oN(p / 420.0 + 40.0))) * mix(1.0, 0.45, mare) * (1.0 - smoothstep(900.0, 2200.0, d));
        float we = (0.3 + 0.7 * smoothstep(0.35, 0.7, oN(p / 170.0 + 60.0))) * mix(1.0, 0.5, mare) * (1.0 - smoothstep(300.0, 900.0, d));
        oS = a.xy * wa * 1.5 + b.xy * wb * 1.2 + c.xy * wc * 1.35 + e.xy * we * 1.1;
        float rays = a.z * wa * 0.9 + b.z * wb * 1.1 + c.z * wc * 1.3 + e.z * we * 1.1, deep = a.w * wa + b.w * wb * 0.6 + c.w * wc * 0.6 + e.w * we * 0.4;
        oA = (0.6 + rays * 0.9 + deep * 0.35) * mix(1.16, 0.8, mare) * (0.9 + 0.2 * oF(vOP / 240.0 + 11.0));
      }`)
      .replace('#include <map_fragment>', 'orbitMoon(); diffuseColor.rgb *= clamp(oA, 0.12, 1.15) * vec3(1.0, 0.985, 0.96);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - (vGx * oS.x + vGz * oS.y) * 0.9);');
  };
  mat.customProgramCacheKey = () => 'orbitMoon';
}

// A lunar mountain (like the massifs round Taurus-Littrow): a broad rounded mass with lobes and
// spurs, furrowed flanks that fade into the plain at its foot, pale dust with darker streaks, and
// boulders that have rolled down to the bottom. x, z: where; r: reach of its foot; h: height.
export function moonMassif({ x = 0, z = 0, r = 240, h = 120, seed = 1, y = -3, map = null } = {}) {
  const N = noise2(seed), N2 = noise2(seed + 3), RINGS = 40, SEG = 144, pos = [], col = [], uv = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
    const t = i / RINGS, a = j / SEG * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const lobe = 0.72 + 0.5 * N(ca * 1.3 + 5, sa * 1.3 + 5) + 0.12 * N(ca * 4 + 9, sa * 4 + 9), R = r * lobe;
    const px = ca * t * R, pz = sa * t * R;
    const base = Math.pow(1 - Math.pow(t, 2.6), 1.5) * (0.8 + 0.34 * N(px / (r * 0.45) + 40, pz / (r * 0.45) + 40));                 // a rounded top that feathers out at the foot
    const spur = ((N(ca * 7 + 20, sa * 7 + 20 + t * 0.6) - 0.5) * 0.34 + (N(ca * 11 + 50, sa * 11 + 50 + t) - 0.5) * 0.07) * Math.sin(Math.min(1, t * 1.15) * Math.PI);          // ridges and gullies running down the flanks
    const py = h * Math.max(0, base * (1 + spur)) + (N2(px / 28 + 90, pz / 28 + 90) - 0.5) * 5 * (1 - t) + (N2(px / 7 + 90, pz / 7 + 90) - 0.5) * 0.8;
    pos.push(px, py, pz); uv.push(px / 130, pz / 130);
    const v = 0.74 + spur * 0.9 + (N2(px / 40 + 90, pz / 40 + 90) - 0.5) * 0.16 - t * t * 0.1 + (N(ca * 26 + 60, sa * 26 + 60 + t * 2) - 0.5) * 0.1;
    c.setRGB(v * 0.96, v * 0.94, v * 0.9); col.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + 1, d = a + SEG + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  { const n = geo.attributes.normal, W1 = SEG + 1;   // join the shading where the ring closes, and at the very top
    for (let i = 0; i <= RINGS; i++) { const a = i * W1, b = a + SEG, nx = n.getX(a) + n.getX(b), ny = n.getY(a) + n.getY(b), nz = n.getZ(a) + n.getZ(b), l = Math.hypot(nx, ny, nz) || 1; n.setXYZ(a, nx / l, ny / l, nz / l); n.setXYZ(b, nx / l, ny / l, nz / l); }
    for (let j = 0; j <= SEG; j++) n.setXYZ(j, 0, 1, 0); }
  const tex = map || orbitDust();   // pocked with craters, which also work as the bump
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.7, vertexColors: true, roughness: 1, metalness: 0 })); m.position.set(x, y, z); m.name = 'massif';
  return m;
}

// ---------- The Moon's surface you stand on ----------
// A patch `size` m across: soft grey dust with small craters, rocks and boulders, footprints can
// be pressed into it; it curves gently down at the edges so the horizon is close, like on the Moon.
// opts: { size, seed, craters: [[x, z, r, depth]], flatten: [[x, z, r]] (keep flat, e.g. under the lander), boulders }
export function moonGround(opts = {}) {
  // (the ground you stand on or land on is js/era3/moonsurf.js; only the Moon seen from orbit, a patch of 2.5 km or more with no rocks, is drawn here)
  const { size = 600, seg = 220, seed = 11, craters = [], flatten = [], boulders = [], rocks = 900, clear = [] } = opts;
  if (!(rocks === 0 && size >= 2500) && !OLD_MOON) return moonSurface(opts);
  const N1 = noise2(seed), N2 = noise2(seed + 1), N3 = noise2(seed + 2), r = rng(seed);
  // (a patch this big with no rocks is the Moon seen from orbit: craters are kept shallow so the
  // horizon stays a clean curve, there are many more of them, and the ground wears the crater tile)
  const orbit = rocks === 0 && size >= 2500;
  const cr = orbit ? craters.map(([x, z, R, D]) => [x, z, R, D * 0.42]) : [...craters];
  if (orbit) for (let i = 0; i < 260; i++) { const rad = 14 + Math.pow(r(), 2.4) * 60; cr.push([(r() - 0.5) * size * 0.9, (r() - 0.5) * size * 0.9, rad, rad * (0.07 + r() * 0.04)]); }
  else for (let i = 0; i < 140; i++) { const a = r() * 6.28, d = 20 + Math.pow(r(), 0.7) * size * 0.45, rad = 0.6 + Math.pow(r(), 3) * 14; cr.push([Math.cos(a) * d, Math.sin(a) * d, rad, rad * (0.18 + r() * 0.1)]); }
  const curve = (x, z) => -((x * x + z * z) / (2 * 1737000)) * 1.0;   // the Moon's curve (1737 km radius)
  const H = (x, z) => {
    let y = (N1(x / 90, z / 90) - 0.5) * 2.2 + (N2(x / 14, z / 14) - 0.5) * 0.3 + (N3(x / 3, z / 3) - 0.5) * 0.06;
    for (const [cx, cz, R, D] of cr) {
      const d = Math.hypot(x - cx, z - cz) / R; if (d > 1.6) continue;
      y += d < 1 ? -D * (1 - d * d) + D * 0.25 : D * 0.25 * Math.max(0, 1 - (d - 1) / 0.6) ** 2;
    }
    for (const [fx, fz, fr] of flatten) { const d = Math.hypot(x - fx, z - fz); if (d < fr * 1.6) y *= clamp01((d - fr) / (fr * 0.6)); }
    return y + curve(x, z);
  };
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    // denser near the middle (where you stand), wider apart out to the horizon
    let x = p.getX(i), z = p.getZ(i); const r0 = Math.hypot(x, z), kk = r0 > 0 ? Math.pow(r0 / (size / 2), 1.7) * (size / 2) / r0 : 0;
    x *= kk; z *= kk; const y = H(x, z); p.setXYZ(i, x, y, z);
    const v = orbit ? 0.52 + (N1(x / 330 + 7, z / 330) - 0.5) * 0.3 + (N2(x / 70, z / 70) - 0.5) * 0.14 + clamp(y * 0.012, -0.08, 0.06) : 0.5 + (N2(x / 6, z / 6) - 0.5) * 0.12 + (N1(x / 40, z / 40) - 0.5) * 0.1;
    c.setRGB(v * 0.95, v * 0.93, v * 0.9); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  // the dust: fine speckle in a texture, tiled
  const dust = canvasTex(512, 512, (gg, w, h) => {
    gg.fillStyle = '#9a9894'; gg.fillRect(0, 0, w, h); const rr = rng(seed + 9);
    for (let i = 0; i < 26000; i++) { const v = 120 + rr() * 90 | 0; gg.fillStyle = `rgba(${v},${v - 2},${v - 5},${0.2 + rr() * 0.4})`; gg.fillRect(rr() * w, rr() * h, 1 + rr() * 2, 1 + rr() * 2); }
    for (let i = 0; i < 90; i++) { gg.fillStyle = `rgba(40,40,40,${0.08 + rr() * 0.1})`; gg.beginPath(); gg.arc(rr() * w, rr() * h, 1 + rr() * 6, 0, 7); gg.fill(); }
  });
  dust.wrapS = dust.wrapT = THREE.RepeatWrapping;
  const uvK = orbit ? 210 : 4; const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / uvK; uv[i * 2 + 1] = p.getZ(i) / uvK; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({ map: dust, vertexColors: true, roughness: 1, metalness: 0 });
  if (orbit && OLD_ORBIT) { mat.map = orbitDust(); mat.bumpMap = mat.map; mat.bumpScale = 9; }
  else if (orbit) orbitLook(mat, seed);
  const ground = new THREE.Mesh(g, mat);
  // rocks scattered about, and the boulders named by the chapter, in one mesh
  const rk = [];
  for (let i = 0; i < rocks; i++) {
    const a = r() * 6.28, d = 3 + Math.pow(r(), 1.5) * size * 0.4, x = Math.cos(a) * d, z = Math.sin(a) * d; let s = 0.05 + Math.pow(r(), 5) * 0.8;
    for (const [cx, cz, cr, cs] of clear) if (Math.hypot(x - cx, z - cz) < cr) s = Math.min(s, cs);   // keep the ground where people walk clear of big rocks
    rk.push([x, z, s]);
  }
  for (const b of boulders) rk.push(b);
  // a lumpy rock: a rounded ball pushed about by noise (the same spot always moves the same way, so
  // the shared corners stay joined), squashed, with a few flat faces where it broke
  // (pebbles and small stones, most of them, use a coarser copy of the same rock: nobody can tell at that size, and it saves about 180k triangles a scene)
  const RN = noise2(seed + 5), rockGeo = (detail) => {
    const ico = new THREE.IcosahedronGeometry(1, detail); ico.deleteAttribute('uv'); ico.deleteAttribute('normal');
    const rg = mergeVertices(ico), rp = rg.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i);
      let k = 0.82 + (RN(x * 1.3 + 3, z * 1.3 + y) - 0.5) * 0.5 + (RN(x * 3.1, y * 3.1 + z) - 0.5) * 0.16;
      if (x * 0.6 + y * 0.3 - z * 0.7 > 0.55) k *= 0.88;   // a broken face
      rp.setXYZ(i, x * k, y * k * 0.68, z * k);
    }
    rg.computeVertexNormals(); return rg;
  };
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8a8884, roughness: 1 }), big = rk.filter((q) => q[2] >= 0.3), small = rk.filter((q) => q[2] < 0.3);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const lay = (list, detail) => { const im = new THREE.InstancedMesh(rockGeo(detail), rockMat, list.length); list.forEach(([x, z, s], i) => { m.compose(new THREE.Vector3(x, H(x, z) + s * 0.2, z), q.setFromEuler(e.set(r(), r() * 6, r())), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, m); }); return im; };
  const rocksM = lay(big, 3), pebbles = lay(small, 1); rocksM.add(pebbles);
  const grp = new THREE.Group(); grp.add(ground, rocksM);
  return { group: grp, height: H, ground, rocks: rocksM };
}

// ---------- Open ground ----------
// size m across, seg steps; h(x, z) height; color(x, z, c) sets the colour. Denser near the middle.
export function groundPlane({ size = 3000, seg = 140, h = () => 0, color = (x, z, c) => c.setHex(0x7a7a5a), dense = 1.6, cx = 0, cz = 0, mat = FLAT, tex = null }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); const r0 = Math.hypot(x, z), kk = r0 > 0 ? Math.pow(r0 / (size / 2), dense) * (size / 2) / r0 : 0;
    x = x * kk + cx; z = z * kk + cz; p.setXYZ(i, x, h(x, z), z);
    color(x, z, c); cols.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  return texGround(new THREE.Mesh(g, mat), tex || {});
}

// ---------- The sea ----------
// A big sea that glints and swells (a shader on a flat disc): col deep colour, sky the colour it
// reflects near the horizon. update(t) moves the waves.
// ---------- The ocean (v94: Meem, "the ocean's so cartoonish... we can use more triangles there") ----------
// One sea for every Era 3 water scene. Real swell (Gerstner waves that move the surface, dense round you and
// thinning to the horizon: the grid follows your eyes), wind chop and ripples in the light, sky reflection that
// grows toward the horizon, deep colour with green light through the crests, whitecaps, a sun path of glitter,
// and haze into the sky at the far edge. About 31k triangles, one draw call.
//   const S = sea({ size, col, sky, sun, swell = 1, foam = 1 });  S.position.set(...);  S.userData.update(t)
//   S.userData.height(x, z)        the water's height (world y) at a world x, z right now: float things on it
//   S.userData.splash(x, z, big)   a capsule hits the water: a column of spray, then a foam ring spreading out
//   S.userData.wake(x, z, r)       a standing patch of foam (round a floating capsule, behind a ship); r = 0 clears
//   S.userData.wash(x, z, r, k)    a hovering helicopter's downwash;  S.userData.dye(x, z, r, k): a capsule's green dye marker
// (the disc of water is centred on S.position with radius size / 2, as before, so shores stay where they were)
const SEA_WAVES = [   // direction x, z; wavelength; height; (speed follows from the wavelength, as in deep water)
  [0.86, 0.5, 46, 0.34], [0.5, 0.87, 29, 0.2], [0.98, -0.2, 17, 0.12], [0.26, 0.97, 9.5, 0.06],
];
const seaW = (L) => Math.sqrt(9.81 * 6.2832 / L);
export function sea({ size = 6000, col = 0x1a4a6a, sky = 0x9ac0e0, sun = new THREE.Vector3(0.3, 0.5, -0.8), swell = 1, foam = 1 } = {}) {
  const waves = SEA_WAVES.map(([x, z, L, A]) => new THREE.Vector4(x, z, 6.2832 / L, A * swell));
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color(col) }, sky: { value: new THREE.Color(sky) }, sun: { value: sun.clone().normalize() },
      eye: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector3() }, rad: { value: size / 2 }, W: { value: waves }, foamK: { value: foam },
      ring: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, pat: { value: new THREE.Vector4(0, 0, 0, 0) },
      wash: { value: new THREE.Vector4(0, 0, 0, 0) }, dye: { value: new THREE.Vector4(0, 0, 0, 0) } },
    side: THREE.DoubleSide,
    vertexShader: `uniform float t; uniform vec3 eye, mid; uniform vec4 W[4]; varying vec3 vW; varying float vH, vFar;
      void main(){ vec2 p = eye.xz + position.xz; float d = length(position.xz); float k = 1.0 - smoothstep(120.0, 700.0, d);
        vec3 o = vec3(p.x, mid.y, p.y); float h = 0.0;
        for (int i = 0; i < 4; i++) { vec2 D = W[i].xy; float f = W[i].z, a = W[i].w * k, ph = f * dot(D, p) - sqrt(9.81 * f) * t;
          o.xz -= D * a * 0.75 * sin(ph); h += a * cos(ph); }
        o.y += h; vW = o; vH = h; vFar = d; gl_Position = projectionMatrix * viewMatrix * vec4(o, 1.0); }`,
    fragmentShader: `uniform float t, rad, foamK; uniform vec3 col, sky, sun, mid; uniform vec4 W[4], ring[2], pat, wash, dye; varying vec3 vW; varying float vH, vFar;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ return n2(p) * 0.55 + n2(p * 2.13 + 7.1) * 0.3 + n2(p * 4.7 + 3.3) * 0.15; }
      void main(){ vec2 p = vW.xz; if (length(p - mid.xz) > rad) discard;
        float near = 1.0 - smoothstep(120.0, 700.0, vFar), mid2 = 1.0 - smoothstep(18.0, 150.0, vFar);
        // the slope of the swell (exact, from the same waves that move the surface), then wind chop and ripples
        vec2 g = vec2(0.0); float steep = 0.0;
        for (int i = 0; i < 4; i++) { vec2 D = W[i].xy; float f = W[i].z, a = W[i].w * near, ph = f * dot(D, p) - sqrt(9.81 * f) * t; g -= D * (a * f * sin(ph)); steep += a * f * cos(ph); }
        vec2 q = p * 0.9 + vec2(t * 0.55, t * 0.32), q2 = p * 2.3 - vec2(t * 0.7, -t * 0.45);
        float e = 0.12;
        vec2 chop = vec2(fbm(q + vec2(e, 0.0)) - fbm(q - vec2(e, 0.0)), fbm(q + vec2(0.0, e)) - fbm(q - vec2(0.0, e))) * 1.7 * mid2
                  + vec2(n2(q2 + vec2(e, 0.0)) - n2(q2 - vec2(e, 0.0)), n2(q2 + vec2(0.0, e)) - n2(q2 - vec2(0.0, e))) * 0.7 * mid2;
        vec2 far = vec2(sin(p.x * 0.05 + t * 0.6) + sin(p.y * 0.083 - t * 0.5), sin(p.y * 0.061 + t * 0.55) + sin((p.x + p.y) * 0.04 - t * 0.4)) * 0.035;
        vec3 n = normalize(vec3(-(g.x + chop.x + far.x), 1.0, -(g.y + chop.y + far.y)));
        vec3 v = normalize(cameraPosition - vW); float nv = max(dot(n, v), 0.0);
        float fres = 0.03 + 0.97 * pow(1.0 - nv, 5.0);
        // deep water, lighter and greener where a crest stands up into the light
        float crest = smoothstep(0.05, 0.55, vH) * near;
        vec3 deep = col * 0.55, lit = mix(col, vec3(0.16, 0.62, 0.58), 0.35);
        float day = clamp(sun.y * 3.0 + 0.25, 0.08, 1.0);
        vec3 c = mix(deep, lit, crest * 0.7 + 0.15 * max(dot(n, sun), 0.0)) * (0.55 + 0.45 * day);
        // a capsule's dye marker: a ragged yellow-green stain drifting on the swell
        if (dye.w > 0.0) { vec2 dq = p - dye.xy; float dd = length(dq * vec2(1.0, 1.7)) + (fbm(p * 0.35) - 0.5) * dye.z * 0.9; c = mix(c, vec3(0.42, 0.78, 0.2) * (0.55 + 0.45 * day), (1.0 - smoothstep(dye.z * 0.45, dye.z, dd)) * dye.w * (0.55 + 0.45 * fbm(p * 1.3))); }
        // the sky mirrored in it (brighter toward the horizon), and the Sun's glitter path
        vec3 r = reflect(-v, n); vec3 skyR = mix(sky, sky * 1.25 + 0.05, pow(1.0 - max(r.y, 0.0), 3.0));
        c = mix(c, skyR, clamp(fres, 0.0, 1.0) * 0.92);
        vec3 hv = normalize(sun + v); float sp = pow(max(dot(n, hv), 0.0), 420.0) * 5.0 + pow(max(dot(n, hv), 0.0), 60.0) * 0.35;
        c += vec3(1.0, 0.94, 0.82) * sp * step(0.0, sun.y) * (0.4 + 0.6 * day);
        // whitecaps where the swell is steepest; streaks of old foam trailing down the backs of the waves
        float fn = fbm(p * 0.55 + vec2(t * 0.12, 0.0)), fd = n2(p * 3.1 - vec2(t * 0.3, t * 0.1));
        float cap = smoothstep(0.30, 0.46, steep * 2.2 + fn * 0.42 - 0.2) * near * foamK;
        float streak = smoothstep(0.62, 0.9, fbm(vec2(dot(p, W[0].xy) * 0.06, dot(p, vec2(-W[0].y, W[0].x)) * 0.9) + t * 0.02)) * 0.22 * near * foamK;
        float fo = clamp(cap * (0.55 + 0.6 * fd) + streak * fd, 0.0, 1.0);
        // a splash's spreading ring, and standing foam round something afloat
        for (int i = 0; i < 2; i++) { float d = length(p - ring[i].xy), R = ring[i].z, w = 0.6 + R * 0.16;
          float band = (1.0 - smoothstep(0.0, w, abs(d - R))) + (1.0 - smoothstep(R * 0.5, R * 0.95, d)) * 0.6;
          fo = max(fo, clamp(band * ring[i].w * (0.45 + 0.9 * fd), 0.0, 1.0)); }
        { float d = length(p - pat.xy); fo = max(fo, (1.0 - smoothstep(pat.z * 0.55, pat.z, d + (fn - 0.5) * pat.z * 0.5)) * pat.w * (0.4 + 0.8 * fd)); }
        // under a hovering helicopter: the water beaten flat, ripples racing out from it, a ring of blown spray
        if (wash.w > 0.0) { vec2 wq = p - wash.xy; float d = length(wq), R = wash.z; vec2 dir = wq / max(d, 0.01);
          float rip = 0.5 + 0.5 * sin(d * 3.4 - t * 10.0 + n2(dir * 3.0 + 5.0) * 5.0), stk = n2(dir * 8.0 + vec2(d * 0.25 - t * 1.5, 0.0));
          float band = smoothstep(R * 0.2, R * 0.6, d) * (1.0 - smoothstep(R * 0.75, R * 1.3, d));
          fo = max(fo, clamp(band * wash.w * (0.07 + 0.75 * rip * stk * stk + 0.25 * fd * stk), 0.0, 0.85)); }
        c = mix(c, vec3(0.93, 0.96, 0.97) * (0.5 + 0.5 * day), fo);
        // haze: the far water melts into the sky at the horizon
        c = mix(c, sky, smoothstep(900.0, 3200.0, vFar) * 0.85);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  // a round grid of rings, close-packed near the middle (0.5 m) and stretching out to the horizon
  const RINGS = 160, SEG = 96, pos = [0, 0, 0], idx = [];
  for (let i = 0; i < RINGS; i++) { const rr = i < 60 ? 0.9 + i * 0.9 : 54 * Math.pow(1.049, i - 59); for (let j = 0; j < SEG; j++) { const a = (j + (i % 2) * 0.5) / SEG * 6.2832; pos.push(Math.cos(a) * rr, 0, Math.sin(a) * rr); } }
  for (let j = 0; j < SEG; j++) idx.push(0, 1 + (j + 1) % SEG, 1 + j);
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SEG; j++) { const a = 1 + i * SEG + j, b = 1 + i * SEG + (j + 1) % SEG, c2 = a + SEG, d = b + SEG; if (i % 2) idx.push(a, d, b, a, c2, d); else idx.push(a, c2, b, b, c2, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noGroundTex = true;
  const U = mat.uniforms, _wp = new THREE.Vector3(), rings = [null, null];
  // (read the matrices, never getWorldPosition: that recomputes a headset eye's world matrix from scratch, without the seat's own
  // position and turn, and for the rest of the frame the view came from the middle of the scene: inside the capsule on the gantry)
  m.onBeforeRender = (r, sc, cam) => { U.eye.value.setFromMatrixPosition(cam.matrixWorld); U.mid.value.setFromMatrixPosition(m.matrixWorld); };
  // spray: a burst of drops thrown up and out, falling back
  const NS = 260, sp0 = new Float32Array(NS * 3), sv = new Float32Array(NS * 3);
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp0, 3)); sgeo.setAttribute('vel', new THREE.BufferAttribute(sv, 3));
  const smat = new THREE.ShaderMaterial({ uniforms: { age: { value: 99 }, at: { value: new THREE.Vector3() }, k: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 vel; uniform float age, k; uniform vec3 at; varying float vA; void main(){ float a = max(age, 0.0); vec3 p = at + vel * k * a + vec3(0.0, -4.9 * a * a, 0.0); vA = clamp(1.0 - a / 2.6, 0.0, 1.0) * step(at.y - 0.6, p.y); vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((90.0 + 160.0 * fract(vel.x * 7.3)) * k / -mv.z, 2.0, 60.0); }',
    fragmentShader: 'varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = 1.0 - smoothstep(0.1, 0.5, length(c)); gl_FragColor = vec4(0.95, 0.97, 1.0, d * vA * 0.75); }' });
  for (let i = 0; i < NS; i++) { const a = Math.random() * 6.2832, out = Math.pow(Math.random(), 0.7) * 3.4, up = 3.5 + Math.random() * 7.5 * (1 - out / 5); sv[i * 3] = Math.cos(a) * out; sv[i * 3 + 1] = up; sv[i * 3 + 2] = Math.sin(a) * out; }
  const spray = new THREE.Points(sgeo, smat); spray.frustumCulled = false; spray.visible = false; m.add(spray);
  spray.onBeforeRender = () => {};
  let tNow = 0, sprayT0 = -99;
  m.userData.update = (t) => {
    U.t.value = tNow = t;
    rings.forEach((R, i) => { const v = U.ring.value[i]; if (!R) { v.w = 0; return; } const a = t - R.t0; if (a > R.life) { rings[i] = null; v.w = 0; return; } v.set(R.x, R.z, 0.6 + R.speed * a * (1 - 0.35 * a / R.life), Math.min(1, a * 3) * (1 - a / R.life) * 1.3); });
    const sa = t - sprayT0; spray.visible = sa < 2.8; smat.uniforms.age.value = sa;
  };
  // the same waves, in JS, for floating things (world x, z -> world y); follows the camera fade like the shader
  m.userData.height = (x, z) => {
    m.getWorldPosition(_wp); const e = U.eye.value, k = 1 - THREE.MathUtils.smoothstep(Math.hypot(x - e.x, z - e.z), 120, 700); let h = 0;
    for (const w of waves) h += w.w * k * Math.cos(w.z * (w.x * x + w.y * z) - Math.sqrt(9.81 * w.z) * tNow);
    return _wp.y + h;
  };
  m.userData.splash = (x, z, big = 1) => {
    const i = !rings[0] ? 0 : !rings[1] ? 1 : (rings[0].t0 < rings[1].t0 ? 0 : 1); rings[i] = { x, z, t0: tNow, life: 9 * big, speed: 2.4 * big };
    m.getWorldPosition(_wp); smat.uniforms.at.value.set(x, _wp.y, z); smat.uniforms.k.value = big; sprayT0 = tNow; spray.position.set(0, 0, 0); m.updateWorldMatrix(true, false);
  };
  m.userData.wake = (x, z, r = 3, k = 0.8) => { U.pat.value.set(x, z, r, r > 0 ? k : 0); };
  m.userData.wash = (x, z, r = 14, k = 1) => { U.wash.value.set(x, z, r, r > 0 ? k : 0); };   // a helicopter's downwash on the water (r 0 clears)
  m.userData.dye = (x, z, r = 6, k = 0.8) => { U.dye.value.set(x, z, r, r > 0 ? k : 0); };     // the capsule's green dye marker
  return m;
}

// The Sun as seen from space or the Moon: a white-hot disc with a soft glare round it
export function spaceSun(size = 60) {
  const g = new THREE.Group(); g.add(glowSprite(0xffffff, size, 1), glowSprite(0xfff4e0, size * 4, 0.35));
  return g;
}
