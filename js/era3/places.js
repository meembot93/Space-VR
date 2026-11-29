// Places that come back in several Era 3 chapters, built the same way each time so they feel like
// the same rooms: von Braun's office in Huntsville, Alabama; Rice Stadium, Houston (Kennedy's speech).
import * as THREE from 'three';
import { Kit, FLAT } from '../kit.js';
import { canvasTex, damp } from '../util.js';
import { person, makeFolk, sit, Crowd } from './folk.js';
import { loadProps } from '../props.js';
import { rng, noise2 } from '../shapes.js';
import { grove } from '../trees.js';
import { housePieces } from '../era2/common.js';
import { loadE3, copy } from './craft.js';
import { room, surfMat, quad, desk, chair, shelf, deskLamp, picture, lattice } from './sets.js';
import { texSolid } from '../surfaces.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Von Braun's office: a desk under two windows looking out on the green hills of north Alabama, his
// rocket models on the shelf, a blackboard of sums, the flag. He stands at the window (ch.vb); set
// ch.s.vbTurn = 1 and he turns to talk to you. You stand at (0, 1.2) facing north.
export function vbOffice(ch, name = 'office', { year = 1958, sunLon = 300, boardLine = 'Juno I: 4 stages' } = {}) {
    const R = room(5.6, 5, 3.0, { floor: surfMat('lino', '#7a7268'), wall: { n: surfMat('plaster', '#d8d4c4'), s: surfMat('panelwood'), e: surfMat('panelwood'), w: surfMat('panelwood') }, ceil: surfMat('acoustic'), windows: [{ side: 'n', at: -1.2, y: 0.9, w: 1.4, h: 1.5 }, { side: 'n', at: 1.2, y: 0.9, w: 1.4, h: 1.5 }], doors: [{ side: 'e', at: 1.6, w: 0.9, h: 2.1 }], skirt: 0x2a2018 });
    const g = R.group, k = new Kit();
    desk(k, 0, -1.2, Math.PI, { w: 1.7, d: 0.85, col: 0x5a3a22 });
    chair(k, 0, -1.95, Math.PI, { seat: 0x3a2a22 });
    for (const x of [-0.6, 0.6]) chair(k, x, -0.25, Math.PI - x * 0.25, { seat: 0x6a4a2a });   // the visitors' chairs, facing the desk
    shelf(k, -2.65, -0.6, Math.PI / 2, { w: 1.6, h: 2.0, seed: 11 });
    const dl = deskLamp(k, -0.65, 0.76, -1.45, 0.3);
    k.box(0.4, 0.02, 0.3, 0xe8e4d8, [0.2, 0.775, -1.1]); k.box(0.3, 0.015, 0.22, 0xd8d0b8, [-0.2, 0.775, -0.95], [0, 0.3, 0]);   // papers
    k.cyl(0.04, 0.035, 0.1, 8, 0xe8e8e0, [0.55, 0.81, -1.05]);   // a coffee cup
    // a blackboard of trajectory sums on the south wall, a US flag on a pole
    k.box(2.2, 1.2, 0.04, 0x2a3a2e, [0.6, 1.6, 2.47]); k.box(2.3, 0.05, 0.1, 0x6a4a2a, [0.6, 0.98, 2.42]);
    k.cyl(0.02, 0.02, 2.4, 6, 0xc8a050, [2.4, 1.2, -2.1]);
    g.add(k.mesh(FLAT));
    const flag = picture(0.9, 0.55, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f0f0f0' : '#b82a2a'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#2a3a7a'; c.fillRect(0, 0, w * 0.42, h * 0.54); c.fillStyle = '#fff'; for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) c.fillRect(6 + x * 13, 5 + y * 12, 3, 3); }, { frame: 0xc8a050 });
    flag.position.set(2.15, 2.05, -2.1); flag.rotation.y = -0.6; g.add(flag);
    const board = picture(2.1, 1.1, (c, w, h) => { c.fillStyle = '#2a3a2e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(240,240,230,0.85)'; c.fillStyle = 'rgba(240,240,230,0.85)'; c.lineWidth = 2; c.font = '15px serif'; c.fillText('v = √(GM / r)', 20, 30); c.fillText('Δv ≈ 7.9 km/s', 20, 60); c.fillText(boardLine, 20, 90); c.beginPath(); c.arc(170, 75, 40, 0, 7); c.stroke(); c.beginPath(); c.ellipse(170, 75, 62, 52, 0.3, 0, 7); c.stroke(); c.fillText('Explorer', 210, 40); });
    board.position.set(0.6, 1.6, 2.44); board.rotation.y = Math.PI; g.add(board);
    // rocket models on the shelf and the desk: his V-2, the Redstone, the Juno
    Promise.all([loadE3('craft/juno1'), loadE3('craft/mercury_redstone'), loadE3('craft/saturn_s1c')]).then(([a, b, c]) => { for (const [MM, x, y, z, h] of [[a, -2.55, 1.46, -1.15, 0.5], [b, -2.55, 1.1, -0.2, 0.45], [year > 1962 ? c : null, -2.55, 0.74, 0.3, 0.3]]) { if (!MM) continue; const o = copy(MM); o.scale.setScalar(h / MM.size.y); o.position.set(x, y, z); g.add(o); } });
    // outside (the office is upstairs): Redstone Arsenal below. A lawn and a road, the workshops, a
    // Redstone rocket standing in its red test stand, oaks, a water tower, the Alabama hills beyond
    { const Y0 = -4.2, out = new THREE.Group(); g.add(out);
      const lawn = quad(500, 320, surfMat('grass', '#5c8a40'), 5); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, Y0, -165); out.add(lawn);
      const hills = canvasTex(1024, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8ab4dc'); gr.addColorStop(0.6, '#dce8f0'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (const [y0, amp, col] of [[0.52, 26, '#8aa890'], [0.62, 20, '#6e9462'], [0.74, 14, '#587e44']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * y0 - Math.sin(x / 110 + y0 * 9) * amp - Math.sin(x / 41 + y0 * 5) * amp * 0.35); c.lineTo(w, h); c.fill(); } });
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(700, 120), new THREE.MeshBasicMaterial({ map: hills, fog: false })); bd.position.set(0, Y0 + 38, -330); out.add(bd);
      const ok = new Kit(), kc2 = new Kit(), r = rng(71);
      ok.box(500, 0.06, 7, 0x4a4a4c, [0, Y0 + 0.03, -38]); for (let x = -120; x <= 120; x += 8) ok.box(3, 0.02, 0.18, 0xe8e4d0, [x, Y0 + 0.07, -38]);   // the road
      ok.box(7, 0.06, 90, 0x4a4a4c, [-34, Y0 + 0.03, -84]);
      // the workshops: long brick sheds with saw-tooth roofs and rows of windows
      for (const [x, z, w, d, h] of [[-62, -70, 44, 18, 8], [44, -112, 60, 22, 10], [-20, -150, 70, 24, 11]]) {
        ok.box(w, h, d, 0x9a5a44, [x, Y0 + h / 2, z]); ok.box(w + 0.6, 0.5, d + 0.6, 0x5a5a58, [x, Y0 + h + 0.25, z]);
        for (let i = 0; i < Math.floor(w / 6); i++) { const wx = x - w / 2 + 3 + i * 6; ok.box(3.4, h * 0.42, 0.1, 0x2a3a44, [wx, Y0 + h * 0.56, z + d / 2 + 0.05]); ok.box(3.6, 0.2, 0.2, 0xd8d4c8, [wx, Y0 + h * 0.33, z + d / 2 + 0.08]); ok.add(new THREE.CylinderGeometry(2.6, 2.6, d, 3, 1), 0x6a6a68, [wx, Y0 + h + 1.2, z], [Math.PI / 2, 0, 0], [1, 1, 0.5]); }
        ok.box(4, 4.4, 0.12, 0x3a4a3a, [x + w * 0.3, Y0 + 2.2, z + d / 2 + 0.06]);
      }
      // the static test stand with a Redstone in it
      const TX = 14, TZ = -74; kc2.box(22, 1.2, 18, 0xb0aca0, [TX, Y0 + 0.6, TZ]);
      lattice(ok, TX + 5, TZ, 6, 6, 30, { step: 3.4, col: 0xb8452a, floors: true, y0: Y0 + 1.2 });
      ok.box(7, 0.4, 3, 0xb8452a, [TX + 1.5, Y0 + 24, TZ]); ok.box(7, 0.4, 3, 0xb8452a, [TX + 1.5, Y0 + 12, TZ]);
      loadE3('craft/mercury_redstone').then((MM) => { if (!MM) return; const o = copy(MM); o.scale.setScalar(25 / MM.size.y); o.position.set(TX - 1, Y0 + 1.2, TZ); out.add(o); });
      // a water tower, a flagpole on the lawn, parked cars along the road
      const WX = -96, WZ = -120; ok.add(new THREE.SphereGeometry(6, 14, 8), 0xd8dcd8, [WX, Y0 + 24, WZ], null, [1, 0.7, 1]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; ok.cyl(0.25, 0.3, 21, 6, 0xb8bcb8, [WX + Math.cos(a) * 4, Y0 + 10.5, WZ + Math.sin(a) * 4], [Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08]); } ok.cyl(0.6, 0.6, 20, 8, 0xb8bcb8, [WX, Y0 + 10, WZ]);
      ok.cyl(0.06, 0.09, 11, 6, 0xd8d8d8, [-8, Y0 + 5.5, -22]); ok.box(1.8, 1.1, 0.04, 0xb82a2a, [-7.05, Y0 + 10.3, -22]); ok.box(0.75, 0.6, 0.05, 0x2a3a7a, [-7.58, Y0 + 10.55, -22]);
      for (let i = 0; i < 9; i++) { const x = -40 + i * 9 + r() * 3, col = [0x7a2a2a, 0x2a4a6a, 0xd8d4c4, 0x3a5a4a, 0x1a1a1e, 0x8ab0c0][i % 6]; ok.box(4.6, 0.75, 1.8, col, [x, Y0 + 0.62, -43.5]); ok.box(2.3, 0.6, 1.6, col, [x - 0.2, Y0 + 1.25, -43.5], null, null); ok.box(2.2, 0.42, 1.62, 0x22303a, [x - 0.2, Y0 + 1.27, -43.5]); for (const dx of [-1.5, 1.5]) ok.cyl(0.33, 0.33, 1.85, 10, 0x1a1a1a, [x + dx, Y0 + 0.33, -43.5], [Math.PI / 2, 0, 0]); }
      out.add(ok.mesh(FLAT)); out.add(texSolid(kc2.mesh(FLAT), 'concrete', { scale: 4, ground: 0 }));
      // oaks across the lawn and along the road
      const spots = []; for (let i = 0; i < 44; i++) { const x = -150 + r() * 300, z = -18 - r() * 190; if (Math.abs(z + 38) < 9 || (Math.abs(x - TX) < 22 && Math.abs(z - TZ) < 20) || (Math.abs(x + 34) < 8) || [[-62, -70, 26, 13], [44, -112, 34, 15], [-20, -150, 39, 16]].some(([bx, bz, hw, hd]) => Math.abs(x - bx) < hw && Math.abs(z - bz) < hd) || (z > -34 && Math.abs(x) < 9)) continue; spots.push({ x, y: Y0, z, s: 0.7 + r() * 0.6, yaw: r() * 6 }); }
      out.add(grove('deciduousTree', spots, { seed: 72, detail: 'low', variants: 4, height: 13 }).group);
    }
    ch.vb = person(g, 'von_braun', V(1.2, 0, -2.0), Math.PI);
    ch.people.push(ch.vb);
    ch.addScene(name, { group: g, bounds: 1.2, place: { lat: 34.7, year, sunLon }, amb: 0.05, fogFar: 400,
      sky: () => { ch.G.sky.set(160, 30); ch.G.sky.sunLight.intensity *= 0.35; ch.G.sky.hemi.intensity *= 0.8; ch.lamp.position.copy(dl); ch.lamp.intensity = 0.8; ch.lamp.distance = 5; },
      update: (dt, t) => { ch.vb.look = ch.s.vbTurn ? V(0, 1.6, 0.8) : V(1.2, 1.6, -6); ch.vb.g.rotation.y = damp(ch.vb.g.rotation.y, ch.s.vbTurn ? 0.3 : Math.PI, 2, dt); ch.vb.pose = ch.s.vbTurn ? 'talk' : 'idle'; } });
  return g;
}

// ---------- Rice Stadium, Houston, 12 September 1962 ----------
// The speakers' stand on the field, Kennedy at the lectern (ch.rice.jfk), Glenn and von Braun sitting
// behind him, the hot crowd fanning itself in the stands, the pale Moon over the east stand. Used in
// the faded-film flashbacks. You stand on the field at (0, 0) facing north. ch.s.kennedy = 1: he
// speaks; ch.s.applause = 1: the crowd cheers; ch.s.riceDusk = 1: the stadium empty at dusk, the flags
// lowered (after Dallas).
const STAGE_Z = -13;
const PROPS = await loadProps(['film_camera_tripod']);
export function riceStadium(ch, name = 'stadium') {
  const R = ch.rice = {};
  const flagMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: canvasTex(152, 80, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f0ece4' : '#b02030'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#2a3a6a'; c.fillRect(0, 0, w * 0.4, h * 7 / 13); c.fillStyle = '#fff'; for (let i = 0; i < 30; i++) c.fillRect(4 + (i % 6) * 10, 3 + Math.floor(i / 6) * 8, 2, 2); }) });
  const g = new THREE.Group(), k = new Kit();
  const turf = quad(140, 110, surfMat('grass', '#5a8a3a'), 4); turf.rotation.x = -Math.PI / 2; turf.position.z = -20; g.add(turf);
  for (let i = -4; i <= 4; i++) k.box(0.15, 0.02, 60, 0xf0f0e8, [i * 9, 0.01, -20]);
  // the stands: concrete steps in a bowl round three sides (north, east, west)
  const stepsN = 32, rise = 0.48, tread = 0.85;
  // (the steps, rim wall, columns and press box are concrete: real photo texture, js/surfaces.js)
  const kc = new Kit(), Y = V(0, 1, 0);
  const at = (cx, cz, yaw, u, y, d) => { const p = V(u, y, -d).applyAxisAngle(Y, yaw); return [cx + p.x, p.y, cz + p.z]; };
  const stand = (cx, cz, yaw, w, r0) => {
    for (let i = 0; i < stepsN; i++) { const d = r0 + i * tread, y = 0.6 + i * rise; kc.box(w, y, tread, i % 2 ? 0xb8b2a6 : 0xc4beb2, at(cx, cz, yaw, 0, y / 2, d), [0, yaw, 0]); }
    const dTop = r0 + stepsN * tread, yTop = 0.6 + (stepsN - 1) * rise;
    // a rim wall along the top row with a pipe railing, and the back of the stand on concrete columns
    kc.box(w, 1.1, 0.3, 0xb0aa9e, at(cx, cz, yaw, 0, yTop + 0.55, dTop - 0.15), [0, yaw, 0]);
    k.box(w, 0.05, 0.05, 0x8a8a84, at(cx, cz, yaw, 0, yTop + 1.45, dTop - 0.25), [0, yaw, 0]);
    for (let u = -w / 2 + 3; u < w / 2; u += 6) {
      k.box(0.05, 0.35, 0.05, 0x8a8a84, at(cx, cz, yaw, u, yTop + 1.25, dTop - 0.25), [0, yaw, 0]);
      kc.box(1.1, yTop + 1.1, 1.2, 0xa8a296, at(cx, cz, yaw, u, (yTop + 1.1) / 2, dTop + 0.55), [0, yaw, 0]);   // a column down the back
    }
    // entry tunnels (dark mouths) in the front wall, and a band of shadow under the first row
    for (let u = -w / 2 + 10; u < w / 2 - 5; u += 20) k.box(2.4, 2.1, 0.06, 0x14120f, at(cx, cz, yaw, u, 1.05, r0 - tread / 2 - 0.02), [0, yaw, 0]);
  };
  stand(0, STAGE_Z, 0, 120, 24); stand(-42, -20, Math.PI / 2, 80, 6); stand(42, -20, -Math.PI / 2, 80, 6);
  stand(0, 0, Math.PI, 120, 30);   // and the south end behind you: the bowl closes all the way round
  // the press box high on the north stand: a long glazed cabin on the top rim
  { const d = 24 + stepsN * tread, y = 0.6 + stepsN * rise + 1.1; kc.box(50, 4.2, 4.5, 0xbab4a8, [0, y + 2.1, STAGE_Z - d - 1.5]); kc.box(52, 0.3, 5.5, 0x9a948a, [0, y + 4.35, STAGE_Z - d - 1.5]);
    for (let x = -23.5; x <= 23.5; x += 2.5) k.box(2.1, 1.6, 0.05, 0x22303a, [x, y + 2.4, STAGE_Z - d + 0.78]); }
  // four floodlight towers outside the corners: tapered steel masts with banks of lamps
  for (const [x, z] of [[-62, STAGE_Z - 40], [62, STAGE_Z - 40], [-62, 8], [62, 8]]) {
    k.box(1.4, 34, 1.4, 0x7a7a76, [x, 17, z], null, [0.5, 1, 0.5]); k.box(2.2, 2, 2.2, 0x6a6a66, [x, 1, z]);
    k.box(7, 3.2, 0.6, 0x5a5a56, [x, 35.5, z], [0, Math.atan2(-x, -z + (STAGE_Z - 16)), 0]);
    for (let i = 0; i < 12; i++) k.box(0.9, 0.7, 0.12, 0xe8e4d0, [x + ((i % 4) - 1.5) * 1.6 * Math.cos(Math.atan2(-x, -z + (STAGE_Z - 16))), 34.6 + Math.floor(i / 4) * 0.95, z - ((i % 4) - 1.5) * 1.6 * Math.sin(Math.atan2(-x, -z + (STAGE_Z - 16)))], [0, Math.atan2(-x, -z + (STAGE_Z - 16)), 0]);
  }
  g.add(texSolid(kc.mesh(FLAT), 'concrete', { scale: 3, ground: 0, grime: 0.3, weather: 0.35 }));
  // the speakers' stand: a platform with bunting, the lectern and its microphones, flags
  k.box(14, 1.4, 6, 0x6a5a48, [0, 0.7, STAGE_Z]);
  for (let i = 0; i < 9; i++) k.box(1.5, 0.6, 0.05, i % 3 === 0 ? 0xb02030 : i % 3 === 1 ? 0xf0ece4 : 0x2a3a6a, [-6 + i * 1.5, 1.05, STAGE_Z + 3.02]);
  k.box(0.9, 1.2, 0.6, 0x5a3a22, [0, 2.0, STAGE_Z + 2.2]); for (const x of [-0.18, 0.18]) k.cyl(0.012, 0.012, 0.4, 5, 0x2a2a2a, [x, 2.78, STAGE_Z + 2.45]);
  for (let i = 0; i < 8; i++) chair(k, -5 + i * 1.3 + (i > 3 ? 0.9 : 0), STAGE_Z - 0.6, 0, { seat: 0x3a3a3a, col: 0x3a3a3a });
  for (const x of [-6.5, 6.5]) k.cyl(0.03, 0.03, 4, 6, 0xc8a040, [x, 3.4, STAGE_Z - 2]);
  // the scoreboard over the north stand
  k.box(16, 6, 0.6, 0x2a2a2a, [0, 24, STAGE_Z - 52]); k.box(1, 10, 1, 0x5a5a5a, [-6, 17, STAGE_Z - 52]); k.box(1, 10, 1, 0x5a5a5a, [6, 17, STAGE_Z - 52]);
  g.add(k.mesh(FLAT));
  const sb = quad(15, 5, new THREE.MeshBasicMaterial({ map: canvasTex(480, 160, (c, w, h) => { c.fillStyle = '#1a1a1a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f0e8c0'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.fillText('RICE  STADIUM', w / 2, 70); c.font = 'bold 34px Georgia, serif'; c.fillText('WELCOME MR. PRESIDENT', w / 2, 128); }) })); sb.position.set(0, 24, STAGE_Z - 51.68); g.add(sb);
  R.flags = [-6.5, 6.5].map((x) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), flagMat); f.position.set(x + 0.72, 4.9, STAGE_Z - 2); g.add(f); return f; });
  // the crowd: people (sitting, fanning) on the nearest rows only (each is ~2k tris: 1,050 of them drew
  // 2.2 million); the rows behind are painted
  const r = rng(31), spots = [];
  for (let i = 0; i < 3; i++) { const d = 24 + i * tread + 0.4, y = 0.6 + i * rise; for (let x = -16; x <= 16; x += 0.62) if (r() < 0.9 && (i > 1 || Math.abs(x) > 5.5)) spots.push({ x: x + (r() - 0.5) * 0.15, y, z: STAGE_Z - d, yaw: (r() - 0.5) * 0.3 }); }
  for (const sx of [-1, 1]) for (let i = 0; i < 0; i++) { const d = 6 + i * tread + 0.4, y = 0.6 + i * rise; for (let z = -2; z >= -30; z -= 0.62) if (r() < 0.85) spots.push({ x: sx * (42 - d), y, z, yaw: -sx * Math.PI / 2 + (r() - 0.5) * 0.3 }); }
  R.ricers = new Crowd(spots, { seed: 33, sit: true, who: ['man_casual', 'woman_dress', 'man_suit', 'woman_summer', 'woman_office', 'woman_older', 'eng_white_shirt', 'girl', 'boy'] });
  g.add(R.ricers.group);
  // the far rows: a painted crowd, one band per concrete step (people in 1962 summer clothes, a few
  // empty seats, hats, fans), each band with the step's lit tread and shadowed riser
  const far = surfMat('plaster', '#c8c0b0'); far.map = canvasTex(1024, 512, (c, w, h) => {
    const rr = rng(9), RH = 32;
    for (let row = 0; row < 16; row++) {
      const y0 = row * RH;
      c.fillStyle = '#b4ada0'; c.fillRect(0, y0, w, RH); c.fillStyle = '#8a8478'; c.fillRect(0, y0 + RH - 7, w, 7); c.fillStyle = '#cfc8ba'; c.fillRect(0, y0 + RH - 9, w, 2);
      for (let x = 2 + rr() * 6; x < w - 10; x += 12 + rr() * 5) {
        if (rr() < 0.08) continue;   // an empty seat
        const shirt = ['#f0eee8', '#e8e4da', '#f4f2ec', '#a8c0d8', '#d8c8a8', '#c8d4e0', '#e0b8a8', '#9ab0c8', '#e8d8b0', '#5a6a8a', '#f0f0ea', '#c8a878'][Math.floor(rr() * 12)];
        const skin = ['#e8c8a8', '#d8a888', '#c89878', '#8a5a3a', '#f0d0b8'][Math.floor(rr() * 5)];
        const by = y0 + RH - 9 - 13;
        c.fillStyle = shirt; c.fillRect(x, by, 9, 13);
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 7, by, 2, 13);
        c.fillStyle = skin; c.fillRect(x + 2, by - 6, 5, 6);
        const hair = rr(); c.fillStyle = hair < 0.15 ? '#e8e0c8' : hair < 0.3 ? '#2a2a2a' : ['#3a2a1a', '#5a4028', '#8a6a3a', '#1a1612'][Math.floor(rr() * 4)];
        if (hair < 0.15) c.fillRect(x, by - 8, 9, 3); else c.fillRect(x + 2, by - 7, 5, 2);   // a straw hat, or hair
        if (rr() < 0.06) { c.fillStyle = '#f4f0e0'; c.fillRect(x + 6, by - 4, 5, 5); }   // a fan or a programme
      }
    }
  }); far.map.wrapS = far.map.wrapT = THREE.RepeatWrapping; far.map.repeat.set(3, 30 / 16);
  const painted = [];
  const farRows = (cx, cz, yaw, w, d0, i0) => { const len = (stepsN - i0) * Math.hypot(tread, rise); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, len), far); const dmid = d0 + (i0 + (stepsN - i0) / 2) * tread, ymid = 0.6 + (i0 + (stepsN - i0) / 2) * rise + 0.55; const o = V(0, ymid, -dmid).applyAxisAngle(V(0, 1, 0), yaw); p.position.set(cx + o.x, o.y, cz + o.z); p.rotation.set(-Math.PI / 2 + Math.atan2(tread, rise), yaw, 0, 'YXZ'); g.add(p); painted.push(p); };
  far.emissiveMap = far.map; far.emissive = new THREE.Color(0.42, 0.42, 0.42);   // (a stand in shade still reads as a crowd)
  farRows(0, STAGE_Z, 0, 120, 24, 3); farRows(0, 0, Math.PI, 120, 30, 0);
  // ...until the real crowd models have loaded: then every seat in the bowl gets a person, as a small
  // picture of one of those same models sitting (taken here, once), 2 tris each: about 19,000 people
  // for 38k tris. (Real 3D figures cost ~2k tris each, so only the nearest rows can have those.)
  R.ricers.ready.then(() => {
    const kinds = R.ricers.kinds, K = kinds.length, rd = ch.G.renderer; if (!K || !rd) return;
    const COLS = 8, ROWS = Math.ceil(K / COLS), CW = 64, CH = 128;
    const rt = new THREE.WebGLRenderTarget(COLS * CW, ROWS * CH, { depthBuffer: true }); rt.texture.anisotropy = 4;
    const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.4, 0.4, 1.1, -0.5, 0.1, 10); cam.position.set(0, 0.3, 4); cam.lookAt(0, 0.3, 0);
    sc.add(new THREE.AmbientLight(0xffffff, 2.2)); const dl = new THREE.DirectionalLight(0xfff4e0, 2.0); dl.position.set(1, 3, 2); sc.add(dl);
    const xr = rd.xr.enabled, prev = rd.getRenderTarget(), cc = rd.getClearColor(new THREE.Color()), ca = rd.getClearAlpha(), ac = rd.autoClear, vp = new THREE.Vector4(), st = rd.getScissorTest();
    rd.xr.enabled = false; rd.setRenderTarget(rt); rd.setClearColor(0x000000, 0); rd.autoClear = false; rd.clear(); rd.setScissorTest(true);
    kinds.forEach((kd, i) => { const m = new THREE.Mesh(kd.idle.geometry, kd.idle.material); sc.add(m); const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; rt.viewport.set(x, y, CW, CH); rt.scissor.set(x, y, CW, CH); rt.scissorTest = true; rd.setRenderTarget(rt); rd.render(sc, cam); sc.remove(m); });
    rt.scissorTest = false; rd.setScissorTest(st); rd.setRenderTarget(prev); rd.setClearColor(cc, ca); rd.autoClear = ac; rd.xr.enabled = xr;
    const pos = [], uv = [], nor = [], col = [], cr = rng(57), W2 = 0.4;
    const seat = (cx, cz, yaw, u, y, d) => {
      const kd = Math.floor(cr() * K), u0 = (kd % COLS) / COLS, v0 = Math.floor(kd / COLS) / ROWS, du = 1 / COLS, dv = 1 / ROWS, h = 0.94 + cr() * 0.12, flip = cr() < 0.5, t = 0.82 + cr() * 0.18;
      const a = at(cx, cz, yaw, u - W2 * h, y - 0.5 * h, d), b = at(cx, cz, yaw, u + W2 * h, y - 0.5 * h, d), top = y + 1.1 * h, n = V(0, 0.75, 0.66).applyAxisAngle(Y, yaw);
      const P = [[a[0], a[1], a[2], 0, 0], [b[0], b[1], b[2], 1, 0], [b[0], top, b[2], 1, 1], [a[0], a[1], a[2], 0, 0], [b[0], top, b[2], 1, 1], [a[0], top, a[2], 0, 1]];
      for (const q of P) { pos.push(q[0], q[1], q[2]); uv.push(u0 + (flip ? 1 - q[3] : q[3]) * du, v0 + q[4] * dv); nor.push(n.x, n.y, n.z); col.push(t, t, t); }
    };
    const fill = (cx, cz, yaw, w, r0, i0, skip) => { for (let i = i0; i < stepsN; i++) for (let u = -w / 2 + 0.5; u < w / 2 - 0.4; u += 0.62) { if (cr() < 0.07 || (skip && skip(i, u))) continue; seat(cx, cz, yaw, u + (cr() - 0.5) * 0.12, 0.6 + i * rise, r0 + i * tread + 0.3); } };
    fill(0, STAGE_Z, 0, 120, 24, 0, (i, u) => i < 3 && Math.abs(u) < 16.5);   // (the nearest rows there are the 3D people)
    fill(-42, -20, Math.PI / 2, 80, 6, 0); fill(42, -20, -Math.PI / 2, 80, 6, 0); fill(0, 0, Math.PI, 120, 30, 0);
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const cm = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, emissive: 0x2a2a2a, emissiveMap: rt.texture }));
    cm.name = 'rice_far_crowd'; cm.userData.noShadow = true; cm.userData.kind = 'characters'; g.add(cm); R.farCrowd = cm;
    for (const p of painted) g.remove(p);
  });
  // tall trees outside, over the rim and through the corner gaps
  { const tr = rng(77), spots = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + tr() * 0.1, rad = 92 + tr() * 40; spots.push({ x: Math.cos(a) * rad, y: 0, z: -15 + Math.sin(a) * rad * 0.95, s: 1 + tr() * 0.45, yaw: tr() * 6 }); }
    g.add(grove('deciduousTree', spots, { seed: 78, detail: 'low', variants: 3, height: 17 }).group); } farRows(-42, -20, Math.PI / 2, 80, 6, 0); farRows(42, -20, -Math.PI / 2, 80, 6, 0);
  // Kennedy at the lectern; Glenn and von Braun sitting behind him; a few dignitaries
  R.jfk = person(g, 'kennedy', V(0, 1.4, STAGE_Z + 1.7), 0); R.jfk.look = V(0, 1.6, 6);
  R.glennR = person(g, 'glenn', V(-1.1, 1.4, STAGE_Z - 0.6), 0); sit(R.glennR);
  R.vbR = person(g, 'von_braun', V(1.5, 1.4, STAGE_Z - 0.6), 0); sit(R.vbR);
  R.digs = [];
  for (const [x, o] of [[-3.7, { kind: 'suit', coat: 0x3a3a42, seed: 431 }], [-2.4, { kind: 'suit', coat: 0x5a5a5e, hair: 0x8a8478, seed: 432 }], [2.8, { kind: 'suit', coat: 0x2a2a32, seed: 433 }], [4.1, { kind: 'dress', coat: 0x8a6a7a, seed: 434 }]]) { const P = makeFolk(o); P.g.position.set(x, 1.4, STAGE_Z - 0.6); sit(P); g.add(P.g); P.look = V(0, 3, STAGE_Z + 1.7); R.digs.push(P); }
  R.glennR.look = V(0, 2.9, STAGE_Z + 1.7); R.vbR.look = V(0, 2.9, STAGE_Z + 1.7);
  ch.people.push(R.jfk, R.glennR, R.vbR, ...R.digs);
  // the press in front of the stand, with their film cameras
  R.press = [];
  for (let i = 0; i < 4; i++) { const P = makeFolk({ kind: i % 2 ? 'shirt' : 'suit', hat: i === 1 ? 'fedora' : 'none', coat: [0xe8e8e0, 0x4a4a52, 0xe0e4e8, 0x5a4a3a][i], seed: 440 + i }); P.g.position.set(-5 + i * 3.3, 0, STAGE_Z + 6.5 + (i % 2) * 0.6); P.g.rotation.y = Math.PI; P.pose = 'hold'; P.look = V(0, 3, STAGE_Z + 1.7); g.add(P.g); R.press.push(P); }
  if (PROPS.has('film_camera_tripod')) { const P = PROPS.fresh(); P.add('film_camera_tripod', -3.4, 0, STAGE_Z + 7.0, Math.PI + Math.atan2(-5.30, -3.40), { h: 1.7 }); P.add('film_camera_tripod', 3.4, 0, STAGE_Z + 7.2, Math.PI + Math.atan2(-5.50, 3.40), { h: 1.7 });   /* (the lens is the model's +x side: checked from above, v93) */ g.add(P.build()); }
  ch.people.push(...R.press);
  ch.addScene(name, { group: g, bounds: 1.5, place: { lat: 29.7, year: 1962, sunLon: 169 }, amb: 0.3, fogFar: 2000, mist: 0.02,
    sky: () => { if (ch.s.riceDusk) { ch.G.sky.set(285, -3); ch.G.sky.setMoon(118, 12, 1.1, 0.4); } else { ch.G.sky.set(250, 48); ch.G.sky.setMoon(118, 32, 1.1, 0.4); } },
    update: (dt, t) => {
      const s = ch.s, dusk = !!s.riceDusk;
      // after Dallas: the stands empty, nobody on the stand, the flags lowered to half-staff
      R.ricers.group.visible = !dusk;
      for (const P of [R.jfk, R.glennR, R.vbR, ...R.digs, ...R.press]) P.g.visible = !dusk;
      R.dk = damp(R.dk || 0, dusk ? 1 : 0, 0.5, dt); for (const f of R.flags) f.position.y = 4.9 - R.dk * 1.6;
      if (!dusk) R.ricers.update(t, dt, s.applause ? 'cheer' : 'fan');
      R.jfk.pose = s.kennedy ? 'talk' : 'idle';
    } });
  return R;
}


// Cape Canaveral around a launch pad, so the land is never a bare plain: palmetto scrub and cabbage
// palms right out to the horizon, sandy tracks, the other pads of "Missile Row" up the coast (gantries,
// aprons, domed blockhouses), the black-and-white lighthouse, the hangars of the industrial area, a
// water tower, a tracking dish, and a line of power poles along the road. All in three or four meshes.
//   at: the pad you are at {x, z} (kept clear for r metres); seaX: the shore (nothing east of it);
//   road: the z of the east-west road you stand on (poles run along it), or null.
export function capeDressing({ at, r: clear = 55, seaX = 470, road = 4, seed = 5, keep = [], gear = true } = {}) {
  const g = new THREE.Group(), k = new Kit(), kc = new Kit(), R = rng(seed), N = noise2(seed + 40);
  const ok = (x, z, m = 0) => x < seaX - 25 - m && !(Math.abs(x - at.x) < clear * 0.7 + m && Math.abs(z - at.z) < clear * 0.6 + m) && Math.hypot(x, z) > 9 + m && !(road != null && Math.abs(z - road) < 5 + m) && !keep.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m);
  // --- scrub: real bushes near you, low dark clumps of palmetto further out, in drifts ---
  const near = [], palms = [];
  for (let i = 0; i < 6000 && near.length < 430; i++) { const a = R() * 6.283, d = 9 + R() * R() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d; if (ok(x, z, 2) && N(x / 22, z / 22) > (d < 45 ? 0.3 : 0.4)) near.push({ x, z, s: (d < 45 ? 0.6 : 0.8) + R() * 1.3 }); }
  g.add(grove('bush', near, { seed: seed + 1, detail: 'low', variants: 4 }).group);
  for (let i = 0; i < 3600; i++) {
    const a = R() * 6.283, d = 70 + R() * 1500, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!ok(x, z, 6) || N(x / 60, z / 60) < 0.38) continue;
    const s = 2.2 + R() * 4 + d / 200; k.add(new THREE.IcosahedronGeometry(s, 0), [0x3e4a2a, 0x46522e, 0x36421f, 0x525a34][(R() * 4) | 0], [x, s * 0.1, z], [0, R() * 6, 0], [1 + R() * 0.8, 0.4 + R() * 0.25, 1 + R() * 0.8]);
  }
  for (let i = 0; i < 400 && palms.length < 46; i++) { const a = R() * 6.283, d = 30 + R() * 420, x = Math.cos(a) * d, z = Math.sin(a) * d; if (ok(x, z, 8) && N(x / 70 + 9, z / 70) > 0.5) palms.push({ x, z, s: 0.7 + R() * 0.5 }); }
  g.add(grove('palm', palms, { seed: seed + 2, detail: 'low', variants: 3 }).group);
  // --- sandy tracks winding off through the scrub ---
  for (let t = 0; t < 3; t++) { let x = at.x + (R() - 0.5) * 60, z = at.z - clear, a = -Math.PI / 2 + (t - 1) * 0.9; for (let i = 0; i < 60; i++) { a += (R() - 0.5) * 0.22; const nx = x + Math.cos(a) * 22, nz = z + Math.sin(a) * 22; if (nx < seaX - 40) k.box(22.5, 0.05, 4.2, 0xb8aa88, [(x + nx) / 2, 0.36, (z + nz) / 2], [0, -a, 0]); x = nx; z = nz; } }
  // --- your own pad's ground equipment, so its apron is not a bare slab: propellant tanks on saddles
  // with their pipe runs, a liquid-oxygen sphere, drums, a chained-off line of posts, cable trenches ---
  if (gear) { const X = at.x, Z = at.z, W = 0xe8ecf0, ST = 0x6a6e72;
    for (const [ox, oz, len, rad] of [[21, 15, 9, 1.5], [21, 19.5, 9, 1.5], [-6, 19, 6, 1.1]]) {
      k.cyl(rad, rad, len, 14, W, [X + ox, rad + 1.0, Z + oz], [0, 0, Math.PI / 2]);
      for (const s of [-1, 1]) { k.ball(rad, 1, W, [X + ox + s * len / 2, rad + 1.0, Z + oz], 0, [0.45, 1, 1]); k.box(0.5, 1.1, rad * 1.7, 0x9a968c, [X + ox + s * len * 0.3, 0.85, Z + oz]); }
      k.cyl(0.25, 0.25, 0.8, 8, ST, [X + ox, rad * 2 + 1.3, Z + oz]); k.cyl(0.07, 0.07, len * 0.8, 6, 0xc8a030, [X + ox, rad * 2 + 1.1, Z + oz + 0.5], [0, 0, Math.PI / 2]);
    }
    k.ball(3.4, 2, W, [X + 24, 5.6, Z - 14]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.cyl(0.14, 0.14, 5.6, 5, ST, [X + 24 + Math.cos(a) * 2.9, 2.8, Z - 14 + Math.sin(a) * 2.9]); }
    k.cyl(0.6, 0.6, 0.15, 12, ST, [X + 24, 9.05, Z - 14]);
    // pipe runs on low supports from the tanks to the launch stand, and a covered cable trench to the road
    for (const [ax, az, bx, bz] of [[16, 15, 2.5, 15], [2.5, 15, 2.5, 1.5], [21, -14, 2, -14], [2, -14, 2, -1.5]]) { const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); for (const o of [0, 0.35]) k.cyl(0.1, 0.1, L, 6, o ? 0xc8a030 : 0xd8dce0, [X + (ax + bx) / 2, 0.75 + o, Z + (az + bz) / 2], [0, -a, Math.PI / 2]); for (let u = 0.1; u < 1; u += 0.2) k.box(0.5, 0.5, 0.5, 0x8a867c, [X + ax + (bx - ax) * u, 0.5, Z + az + (bz - az) * u], [0, -a, 0]); }
    for (let i = 0; i < 14; i++) k.box(1.9, 0.06, 1.1, i % 2 ? 0x8a8a84 : 0x7c7c76, [X - 12, 0.33, Z + 1 + i * 2]);
    for (let i = 0; i < 7; i++) { k.cyl(0.3, 0.3, 0.9, 10, [0x2a5a8a, 0xa83a2a, 0x3a3a3a][i % 3], [X + 12 + (i % 4) * 0.7, 0.75, Z + 21 + Math.floor(i / 4) * 0.7]); }
    for (let i = 0; i <= 16; i++) { const x = X - 28 + i * 3.5; k.cyl(0.05, 0.07, 1.0, 6, i % 2 ? 0xd8b030 : 0x2a2a2a, [x, 0.8, Z + 24]); if (i < 16) k.box(3.5, 0.03, 0.03, 0xd8b030, [x + 1.75, 1.15, Z + 24]); }
  }
  // --- Missile Row: other pads up and down the coast ---
  const far = [[-430, -330, 32, 0xb84a2a], [270, -470, 40, 0xb84a2a], [-140, -760, 30, 0xc8c4bc], [330, -980, 46, 0xb84a2a], [-720, -820, 36, 0xc8c4bc], [-560, 260, 34, 0xb84a2a], [300, 420, 38, 0xc8c4bc]];
  for (const [dx, dz, h, col] of far) {
    const x = at.x + dx, z = at.z + dz; if (x > seaX - 60) continue;
    kc.box(70, 0.5, 60, 0xa8a49c, [x, 0.2, z]); kc.box(5, 3, 5, 0x7a7e80, [x, 1.7, z]);
    lattice(k, x + 6, z, 7, 7, h, { step: 6, col, br: 0.16, leg: 0.4 });                      // the gantry
    lattice(k, x - 3.5, z, 2, 2, h * 0.8, { step: 5, col: 0x8a8e92, br: 0.1, leg: 0.2 });   // the umbilical mast
    k.box(9, 3.5, 8, 0x8a8e92, [x + 6, h + 1.7, z]); k.box(14, 0.4, 1.2, col, [x + 2, h + 3.6, z]);   // its top house and hammerhead crane
    const bx = x - 60, bz = z + 50; kc.ball(11, 2, 0xb4b0a6, [bx, 0, bz], 0, [1, 0.5, 1]); kc.box(5, 3.4, 9, 0xa8a49c, [bx + 9, 1.5, bz]);   // the domed blockhouse
    k.cyl(0.12, 0.12, 9, 5, 0x6a6e72, [bx, 9, bz]);
    for (const [ox, oz] of [[-34, -34], [34, -34]]) { k.cyl(0.25, 0.4, 24, 5, 0x6a6e72, [x + ox, 12, z + oz]); k.box(3, 1.6, 0.5, 0x3a3e42, [x + ox, 24.6, z + oz], [0, Math.atan2(-ox, -oz), 0]); }
    housePieces(k, { x: x - 30, y: 0.1, z: z + 44, w: 16, d: 9, h: 4, wall: 0xd8d4c8, roofCol: 0x8a8e8a, roof: 1.2, lo: true, yaw: R() * 0.4 });
  }
  // --- the lighthouse: black and white bands, a red lantern ---
  { const x = Math.min(seaX - 90, at.x + 360), z = at.z - 170, H = 44;
    for (let i = 0; i < 6; i++) k.cyl(3.3 - i * 0.32, 3.62 - i * 0.32, H / 6, 14, i % 2 ? 0x1c1c1e : 0xeeeae0, [x, H / 6 * (i + 0.5), z]);
    k.cyl(2.6, 2.6, 0.4, 14, 0x2a2a2a, [x, H + 0.2, z]); k.cyl(1.3, 1.3, 2.6, 10, 0xfff0b0, [x, H + 1.7, z]); k.cyl(0.001, 1.7, 1.8, 10, 0x8a2a20, [x, H + 3.9, z]);
    housePieces(k, { x: x + 14, y: 0.1, z: z + 6, w: 12, d: 8, h: 3.4, wall: 0xe8e4d8, roofCol: 0x8a4a3a, roof: 2.6, lo: true }); }
  // --- the industrial area: big hangars, sheds, a water tower, a tracking dish ---
  { const x0 = at.x - 300, z0 = at.z - 60;
    for (const [ox, oz, w, d, h, yaw] of [[0, 0, 62, 34, 13, 0.1], [-90, -30, 62, 34, 13, 0.1], [-30, -95, 48, 26, 10, 0.1], [-150, 40, 40, 22, 8, 1.67], [60, -70, 26, 14, 6, 0.1], [-200, -90, 30, 16, 6, 1.67]]) {
      const x = x0 + ox, z = z0 + oz; if (!ok(x, z, 30)) continue;
      housePieces(k, { x, y: 0.1, z, w, d, h, yaw, wall: [0xe0dcd0, 0xc8ccc8, 0xd8d0c0][(R() * 3) | 0], roofCol: 0x9a9e9a, roof: d * 0.12, lo: true });
      const c = Math.cos(yaw), s = Math.sin(yaw); k.box(w * 0.5, h * 0.78, 0.3, 0x5a6266, [x + s * (d / 2 + 0.1), h * 0.39 + 0.3, z + c * (d / 2 + 0.1)], [0, yaw, 0]);   // the great sliding doors
      kc.box(w * 0.9, 0.3, 30, 0xa8a49c, [x + s * (d / 2 + 15), 0.15, z + c * (d / 2 + 15)], [0, yaw, 0]);
    }
    const wx = x0 + 70, wz = z0 + 40; if (ok(wx, wz, 10)) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.cyl(0.25, 0.25, 26, 5, 0xc8ccd0, [wx + Math.cos(a) * 5, 13, wz + Math.sin(a) * 5], [Math.sin(a) * 0.06, 0, -Math.cos(a) * 0.06]); } k.ball(7, 2, 0xd8dce0, [wx, 29, wz], 0, [1, 0.72, 1]); k.cyl(0.6, 0.6, 26, 6, 0xc8ccd0, [wx, 13, wz]); for (const y of [9, 18]) k.cyl(5.1, 5.1, 0.2, 6, 0xb8bcc0, [wx, y, wz]); }
    const tx = at.x + 190, tz = at.z - 150; if (ok(tx, tz, 12)) { kc.box(10, 5, 10, 0xb4b0a6, [tx, 2.5, tz]); k.cyl(0.9, 1.3, 7, 8, 0xd8dce0, [tx, 8.5, tz]); const dish = new THREE.SphereGeometry(8, 14, 5, 0, Math.PI * 2, 0, 0.75); dish.translate(0, -8, 0); k.add(dish, 0xe8ecf0, [tx, 13.5, tz - 1], [2.5, 0.6, 0]); k.cyl(0.08, 0.08, 6, 4, 0x8a8e92, [tx - 1.6, 15.5, tz - 3.6], [0.9, 0.6, 0]); } }
  // --- power poles along the road, their wires sagging between ---
  if (road != null) for (let x = -620; x < Math.min(seaX - 30, 620); x += 34) {
    const z = road + 7.5; k.cyl(0.13, 0.17, 9.5, 6, 0x5a4630, [x, 4.75, z]); k.box(0.12, 0.12, 2.4, 0x5a4630, [x, 8.8, z]);
    for (const oz of [-1, 1]) { k.cyl(0.05, 0.05, 0.2, 5, 0x9ab0a8, [x, 9, z + oz]); for (let j = 0; j < 4; j++) { const u0 = j / 4, u1 = (j + 1) / 4, sag = (u) => 9 - 1.1 * 4 * u * (1 - u); k.box(8.6, 0.03, 0.03, 0x1a1a1a, [x + (u0 + u1) * 17, (sag(u0) + sag(u1)) / 2, z + oz], [0, 0, Math.atan2(sag(u1) - sag(u0), 8.5)]); } }
  }
  const km = k.mesh(FLAT); km.name = 'cape_far'; g.add(km);
  const cm = texSolid(kc.mesh(FLAT), 'concrete', { scale: 4, grime: 0.3, weather: 0.35 }); cm.name = 'cape_concrete'; g.add(cm);
  return g;
}

// Kennedy Space Center round the press site, so Launch Complex 39 is never a lawn with a rocket on the
// horizon: the turn basin's water between you and the pad, the crawlerway's twin gravel tracks, the
// Vehicle Assembly Building and the Launch Control Center behind you, scrub and palms out to the
// horizon, and the press site itself: the roofed grandstand full of reporters at their desks, the TV
// networks' studio huts, camera stands with long lenses, trailers, a car park, loudspeaker poles.
//   pad: where the rocket stands; you: where you stand {x, z}; stand: false to leave out the grandstand
//   and site pieces; scrub, basin, crawler, vab: false to leave those out (vab: {x, z} = its centre). Returns { group, crowd (call
//   crowd.update(t, dt, mood) each frame, or null) }.
export function kscDressing({ pad, you = { x: 0, z: 0 }, seed = 7, site = true, scrub = true, basin = true, crawler = true, vab = { x: 330, z: 520 } } = {}) {
  const g = new THREE.Group(), k = new Kit(), R = rng(seed); g.name = 'ksc_dressing';
  if (scrub) g.add(capeDressing({ at: pad, r: 110, seaX: 3000, road: null, seed: seed + 2, gear: false, keep: [{ x: you.x, z: you.z, r: 60 }, ...(vab ? [{ x: vab.x, z: vab.z, r: 240 }] : []), { x: (pad.x + you.x) / 2, z: (pad.z + you.z) / 2 - 40, r: Math.abs(pad.z - you.z) * 0.36 }] }));
  // the turn basin: still water from just beyond the site most of the way to the pad
  if (basin) { const zn = you.z - 55, zf = pad.z + 190, w = new THREE.Mesh(new THREE.PlaneGeometry(1500, Math.abs(zf - zn)), new THREE.MeshPhongMaterial({ color: 0x3a6a86, shininess: 90, specular: 0xa8c0d0 })); w.rotation.x = -Math.PI / 2; w.position.set(you.x - 80, 0.12, (zn + zf) / 2); g.add(w);
    const bank = [];   // the near bank: real bushes (they are close enough to see), the far bank: low dark clumps
    for (let i = 0; i < 60; i++) { const x = you.x - 620 + i * 19 + R() * 8; for (let j = 0; j < 3; j++) bank.push({ x: x + (R() - 0.5) * 14, z: zn + 1.5 + R() * 6, s: 1.3 + R() * 1.5 }); k.add(new THREE.IcosahedronGeometry(3 + R() * 3, 0), [0x3e4a2a, 0x46522e][i % 2], [x, 0.3, zf - 4 - R() * 8], [0, R() * 6, 0], [1.8, 0.5, 1.2]); }
    g.add(grove('bush', bank.filter((b) => Math.abs(b.x - you.x) < 320), { seed: seed + 6, detail: 'low', variants: 4 }).group);
    k.box(1500, 0.5, 5, 0xb8ae90, [you.x - 80, 0.1, zn + 0.5]); }
  // the crawlerway: two gravel tracks from the pad round to the VAB
  if (crawler) { const a = { x: pad.x + 60, z: pad.z + 30 }, pts = Array.isArray(crawler) ? crawler : [a, { x: pad.x + 420, z: pad.z + 60 }, { x: vab.x + 220, z: (pad.z + vab.z) / 2 }, { x: vab.x + 60, z: vab.z - 120 }];
    for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], L = Math.hypot(q.x - p.x, q.z - p.z), yaw = Math.atan2(-(q.z - p.z), q.x - p.x); for (const o of [-9, 9]) k.box(L + 8, 0.3, 12, 0xc8bc9a, [(p.x + q.x) / 2 + Math.sin(yaw) * o, 0.2, (p.z + q.z) / 2 + Math.cos(yaw) * o], [0, yaw, 0]); k.box(L + 8, 0.2, 6, 0x5a6a3a, [(p.x + q.x) / 2, 0.22, (p.z + q.z) / 2], [0, yaw, 0]); } }
  // the VAB: the biggest building in the world, pale panels in tall strips, the four high-bay doors
  // as dark slots, the low bay on its side; the Launch Control Center with its slanted wall of windows
  if (vab) { const W = 218, D = 158, H = 160, X = vab.x, Z = vab.z;
    const face = new THREE.MeshLambertMaterial({ map: canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#dcdcd4'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { c.fillStyle = `rgba(${x % 32 ? '120,120,112' : '255,255,250'},0.16)`; c.fillRect(x, 0, 8, h); } for (const y of [0.25, 0.5, 0.75]) { c.fillStyle = 'rgba(90,90,84,0.5)'; c.fillRect(0, h * y, w, 5); } c.fillStyle = '#3c4044'; for (const cx of [0.27, 0.73]) { c.fillRect(w * cx - w * 0.035, h * 0.07, w * 0.07, h * 0.93); c.fillRect(w * cx - w * 0.07, h * 0.84, w * 0.14, h * 0.16); c.fillStyle = '#8a8e90'; for (let y = h * 0.1; y < h; y += h * 0.105) c.fillRect(w * cx - w * 0.035, y, w * 0.07, 3); c.fillStyle = '#3c4044'; } c.fillStyle = '#a8a8a0'; c.fillRect(0, 0, w, h * 0.03); }) });
    for (let s = 0; s < 4; s++) { const ww = s % 2 ? D : W, p = new THREE.Mesh(new THREE.PlaneGeometry(ww, H), face); p.position.set(X + (s === 1 ? W / 2 : s === 3 ? -W / 2 : 0), H / 2, Z + (s === 0 ? D / 2 : s === 2 ? -D / 2 : 0)); p.rotation.y = s * Math.PI / 2; g.add(p); }
    k.box(W, 1, D, 0xb8b8b0, [X, H, Z]); for (let i = 0; i < 4; i++) k.box(22, 9, 16, 0xa8a8a0, [X - 80 + i * 52, H + 5, Z + (i % 2 ? 30 : -30)]);
    k.box(84, 64, 130, 0xd4d4cc, [X - W / 2 - 42, 32, Z + 10]); for (let i = 0; i < 12; i++) k.box(0.6, 64, 1, 0xa8a8a0, [X - W / 2 - 84.2, 32, Z - 50 + i * 11]);
    // the LCC, in front of the VAB toward the pad
    const lx = X + W / 2 + 50, lz = Z - D / 2 - 10; k.box(36, 22, 116, 0xe4e4dc, [lx, 11, lz]); k.box(4, 13, 112, 0x2a3a48, [lx + 18.5, 14, lz], [0, 0, -0.28]); for (let i = 0; i < 22; i++) k.box(4.4, 13.4, 0.5, 0xd8d8d0, [lx + 18.6, 14, lz - 55 + i * 5.2], [0, 0, -0.28]); k.box(40, 1.2, 120, 0xb8b8b0, [lx, 22.6, lz]);
    for (let i = 0; i < 40; i++) { const col = [0x7a2a2a, 0x2a4a6a, 0xd8d4c4, 0x3a5a4a, 0x1a1a1e, 0x8ab0c0][i % 6], x = X - 90 + (i % 20) * 9, z = Z - D / 2 - 40 - Math.floor(i / 20) * 14; k.box(4.6, 1.3, 1.9, col, [x, 0.9, z], [0, Math.PI / 2, 0]); } }
  if (site) {
    const X = you.x, Z = you.z;
    // the networks' studio huts on stilts along the back, each with its picture window and sign
    [['CBS NEWS', -34, 0x3a5a7a], ['NBC NEWS', -22, 0x7a3a2a], ['ABC NEWS', 20, 0x3a6a4a], ['WIRE SERVICES', 32, 0x5a5a5a]].forEach(([name, x, col], i) => {
      const z = Z + 13 + (i % 2) * 2; k.box(9, 3.2, 6, 0xe4e0d4, [X + x, 3.4, z]); k.box(9.6, 0.25, 6.6, 0x6a6a66, [X + x, 5.1, z]); for (const [ox, oz] of [[-4, -2.6], [4, -2.6], [-4, 2.6], [4, 2.6]]) k.cyl(0.12, 0.12, 1.8, 6, 0x6a6e72, [X + x + ox, 0.9, z + oz]);
      k.box(6.5, 1.7, 0.1, 0x22323e, [X + x, 3.6, z - 3.02]); k.box(7, 0.12, 0.2, 0xb8b8b0, [X + x, 2.7, z - 3.05]); k.box(1.4, 0.1, 3, 0x8a8a84, [X + x + 5.2, 1.4, z], [0, 0, -0.6]);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.7), new THREE.MeshLambertMaterial({ map: canvasTex(320, 44, (c, w, h) => { c.fillStyle = '#' + col.toString(16).padStart(6, '0'); c.fillRect(0, 0, w, h); c.fillStyle = '#f4f0e4'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center'; c.fillText(name, w / 2, 33); }) })); sg.position.set(X + x, 4.72, z - 3.06); sg.rotation.y = Math.PI; g.add(sg); });
    // camera stands: scaffold platforms with long-lens cameras on tripods, and more tripods on the grass
    for (const [x, z] of [[-17, -6], [13, -7], [22, -3]]) { k.box(4, 0.12, 3, 0x9a8a6a, [X + x, 1.5, Z + z]); for (const [ox, oz] of [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]]) k.cyl(0.04, 0.04, 1.5, 5, 0x8a8e92, [X + x + ox, 0.75, Z + z + oz]); for (const s of [-1, 1]) k.box(4, 0.04, 0.04, 0x8a8e92, [X + x, 2.5, Z + z + s * 1.45]);
      for (const ox of [-1, 0.6]) { for (const a of [0, 2.1, 4.2]) k.cyl(0.02, 0.02, 1.3, 4, 0x2a2a2a, [X + x + ox + Math.cos(a) * 0.2, 2.15, Z + z - 0.6 + Math.sin(a) * 0.2], [Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17]); k.box(0.26, 0.24, 0.5, 0x2a2a2e, [X + x + ox, 2.9, Z + z - 0.6]); k.cyl(0.09, 0.12, 0.7, 10, 0xe8e4d8, [X + x + ox, 2.9, Z + z - 1.15], [Math.PI / 2, 0, 0]); } }
    // trailers and trucks behind the stand, the car park, loudspeaker poles, bins, a row of phone boxes
    for (let i = 0; i < 5; i++) { const x = X - 30 + i * 14, z = Z + 26 + (i % 2) * 3; k.box(10, 2.6, 2.6, [0xd8d8d4, 0xc8d0d8, 0xe4dcc8][i % 3], [x, 1.8, z]); k.box(10.1, 0.5, 2.62, [0x2a4a7a, 0x8a2a2a, 0x3a6a4a][i % 3], [x, 1.9, z]); for (const o of [-3.5, 3.5]) k.cyl(0.4, 0.4, 2.4, 10, 0x1a1a1a, [x + o, 0.4, z], [Math.PI / 2, 0, 0]); k.cyl(0.9, 0.9, 0.2, 14, 0xd8d8d4, [x + 3, 3.9, z], [0.9, i, 0]); k.cyl(0.04, 0.04, 1, 5, 0x8a8e92, [x + 3, 3.4, z]); }
    for (let i = 0; i < 44; i++) { const col = [0x7a2a2a, 0x2a4a6a, 0xd8d4c4, 0x3a5a4a, 0x1a1a1e, 0x8ab0c0, 0xc8a850][i % 7], x = X - 50 + (i % 22) * 4.6, z = Z + 40 + Math.floor(i / 22) * 9; if (R() < 0.15) continue; k.box(1.8, 0.7, 4.5, col, [x, 0.65, z]); k.box(1.6, 0.55, 2.2, col, [x, 1.2, z + 0.2]); k.box(1.62, 0.36, 2.3, 0x1e2c36, [x, 1.2, z + 0.2]); }
    for (const x of [-26, -12, 12, 26]) { k.cyl(0.07, 0.09, 7, 6, 0x5a4634, [X + x, 3.5, Z - 9]); k.cyl(0.25, 0.12, 0.5, 8, 0xb8b8b0, [X + x, 6.8, Z - 8.7], [Math.PI / 2 - 0.3, 0, 0]); k.cyl(0.25, 0.12, 0.5, 8, 0xb8b8b0, [X + x + 0.3, 6.8, Z - 9], [Math.PI / 2 - 0.3, 0, 1.2]); }
    for (let i = 0; i < 5; i++) { k.box(0.9, 2.2, 0.9, 0x4a6a8a, [X + 12 + i * 1.1, 1.1, Z + 9]); k.box(0.7, 1.2, 0.05, 0x9ab8c8, [X + 12 + i * 1.1, 1.4, Z + 8.54]); }
    for (let i = 0; i < 26; i++) { k.cyl(0.04, 0.04, 1.0, 5, 0xe8e4d8, [X - 26 + i * 2, 0.5, Z - 3.2]); if (i < 25) k.box(2, 0.04, 0.04, 0xe8e4d8, [X - 25 + i * 2, 0.95, Z - 3.2]); }   // the rail
  }
  g.add(k.mesh(FLAT));
  return { group: g, crowd: null };
}


// ---------- Baikonur's ground, round an R-7 pad (v95) ----------
// Everything you see from the top of the service tower or from a stand-off post, so the steppe is never bare:
// four lightning masts, the flame pit's slope, the railway the rocket came in on (sleepers, the erector wagon,
// a siding of tank wagons), service roads, the bunker mound, low buildings with windows, the assembly hall and
// a water tower far off, a line of power poles, parked lorries, a perimeter fence, and the dry steppe's tufts
// and stones. Built round the origin with the railway leaving toward +z; the group is turned by `rail` (radians)
// and put at `pad`. opts: masts (false when the scene has its own), apron (the concrete shelf), night (lit windows).
export function baikonurDressing({ pad = { x: 0, z: 0 }, rail = 0, seed = 7, masts = true, apron = false, night = false, tufts = 1500 } = {}) {
  const g = new THREE.Group(), k = new Kit(), r = rng(seed * 31 + 3), WIN = night ? 0xf0c878 : 0x2a3a48;
  if (apron) k.box(90, 1.0, 70, 0x9a968a, [0, 0.5, 0]);
  // the flame pit: a wide scorched slope falling away from the pad on the side away from the railway
  k.box(46, 0.5, 60, 0x3a3834, [0, 0.12, -62], [0.05, 0, 0]); for (const sx of [-1, 1]) k.box(3, 5, 60, 0x8a8478, [sx * 24.5, 1.2, -62], [0.05, 0, 0]);
  for (let i = 0; i < 26; i++) k.box(1.2 + r() * 3, 0.06, 4 + r() * 16, 0x24221e, [-20 + r() * 40, 0.42, -40 - r() * 46], [0.05, (r() - 0.5) * 0.3, 0]);
  if (masts) for (const [x, z] of [[-34, -30], [34, -30], [-34, 30], [34, 30]]) { k.cyl(0.25, 0.9, 64, 6, 0x8a8e92, [x, 32, z]); k.cyl(0.03, 0.2, 10, 4, 0x8a8e92, [x, 69, z]); for (let y = 8; y < 60; y += 8) k.box(1.6 - y * 0.018, 0.12, 1.6 - y * 0.018, 0x6a6e72, [x, y, z]); }
  // the railway: ballast, sleepers, rails; the erector wagon parked up the line; a siding with four tank wagons
  const track = (x, z0, len) => { k.box(4.2, 0.24, len, 0x8a8068, [x, 0.02, z0 + len / 2]); for (const o of [-0.76, 0.76]) k.box(0.1, 0.14, len, 0x4a4a4c, [x + o, 0.3, z0 + len / 2]); for (let i = 0; i < len / 2.4; i++) k.box(2.6, 0.1, 0.3, 0x5a4a3a, [x, 0.19, z0 + 1 + i * 2.4]); };
  track(-14, 30, 520); track(-22, 120, 160);
  { const x = -14, z = 96; k.box(3.2, 1.2, 26, 0x4a5a4a, [x, 1.3, z]); k.box(2.2, 2.4, 22, 0x6a7a62, [x, 3.2, z], [0.06, 0, 0]); for (const dz of [-10, -4, 4, 10]) for (const sx of [-0.8, 0.8]) k.cyl(0.45, 0.45, 0.2, 10, 0x1a1a1a, [x + sx, 0.75, z + dz], [0, 0, Math.PI / 2]); k.box(3, 3, 5, 0x3a6a4a, [x + 0.6, 2.4, z + 17]); k.box(2.6, 1, 0.1, WIN, [x + 0.8, 3.2, z + 19.55]); }
  for (let i = 0; i < 4; i++) { const z = 140 + i * 15, x = -22; k.cyl(1.45, 1.45, 11.5, 14, i % 2 ? 0xc8c8c0 : 0x8a8a82, [x, 2.7, z], [Math.PI / 2, 0, 0]); k.box(2.6, 0.5, 12.6, 0x3a3a38, [x, 1.0, z]); k.cyl(0.5, 0.5, 0.7, 10, 0x6a6a66, [x, 4.3, z]); for (const dz of [-4.6, 4.6]) for (const sx of [-0.8, 0.8]) k.cyl(0.45, 0.45, 0.2, 10, 0x1a1a1a, [x + sx, 0.72, z + dz], [0, 0, Math.PI / 2]); }
  // service roads: one beside the railway, one off to the buildings; kerb stones where they meet
  k.box(7, 0.06, 560, 0x7a7466, [9, 0.04, 300]); k.box(240, 0.06, 6, 0x7a7466, [128, 0.04, 62]); k.box(6, 0.06, 150, 0x7a7466, [150, 0.04, 136]);
  for (let i = 0; i < 40; i++) k.box(0.3, 0.25, 0.9, i % 2 ? 0xe8e4d8 : 0x2a2a2a, [12.7, 0.12, 30 + i * 6]);
  // the command bunker: a grassed mound with a concrete front, a steel door, periscopes, an aerial
  { const x = 62, z = 96; k.ball(1, 2, 0x8a7c56, [x, 0, z], null, [22, 6, 16]); k.box(13, 4.4, 2, 0xa49e90, [x - 3, 2.2, z - 14.2], [0, 0.25, 0]); k.box(1.6, 2.4, 0.2, 0x3e4a42, [x - 3.4, 1.2, z - 15.3], [0, 0.25, 0]);
    for (const dx of [-3, 2]) { k.cyl(0.12, 0.14, 3, 6, 0x4a524a, [x + dx, 7, z - 2]); k.box(0.4, 0.3, 0.5, 0x3a423a, [x + dx, 8.6, z - 2.1]); } k.cyl(0.02, 0.05, 9, 4, 0x2a2a2a, [x + 7, 9.5, z + 1]); }
  // low buildings with rows of windows and doors, a boiler house with a chimney, sheds
  for (const [x, z, w, d, h, yaw] of [[140, 40, 26, 10, 5.5, 0], [176, 84, 16, 9, 4.2, 0.2], [118, 98, 20, 9, 4.6, -0.1], [150, 150, 30, 12, 7, 0], [-90, 60, 18, 8, 4.5, 0.3], [-120, 130, 24, 10, 5, -0.2], [60, 170, 12, 7, 3.4, 0.1]]) {
    const c = Math.cos(yaw), s2 = Math.sin(yaw), at = (lx, y, lz) => [x + lx * c + lz * s2, y, z - lx * s2 + lz * c];
    k.box(w, h, d, 0xc4bca4, at(0, h / 2, 0), [0, yaw, 0]); k.box(w + 0.7, 0.35, d + 0.7, 0x6a6458, at(0, h + 0.17, 0), [0, yaw, 0]);
    for (const side of [-1, 1]) for (let i = 0; i < Math.floor(w / 3.2); i++) k.box(1.3, 1.4, 0.08, r() < 0.35 && night ? 0x2a2a2a : WIN, at(-w / 2 + 1.9 + i * 3.2, h * 0.58, side * (d / 2 + 0.04)), [0, yaw, 0]);
    k.box(1.2, 2.2, 0.08, 0x5a4a3a, at(w / 2 - 1.4, 1.1, -d / 2 - 0.05), [0, yaw, 0]); k.box(2.2, 0.12, 1.2, 0x8a8478, at(w / 2 - 1.4, 0.06, -d / 2 - 0.7), [0, yaw, 0]);
  }
  k.cyl(0.9, 1.3, 26, 10, 0x8a4a38, [164, 13, 162]); k.cyl(1.05, 1.05, 0.8, 10, 0x6a3a2c, [164, 26.2, 162]);
  k.box(120, 30, 60, 0xb8b4a4, [-420, 15, 520]); for (let i = 0; i < 6; i++) k.box(8, 22, 0.5, 0x5a6a72, [-470 + i * 20, 12, 489.6]); k.box(60, 10, 30, 0xa8a494, [-300, 5, 470]);
  k.cyl(3, 3, 6, 10, 0xc8c4b8, [330, 26, 420]); k.cyl(0.8, 1.2, 24, 6, 0x9a968a, [330, 12, 420]);
  // power poles marching in beside the road; lorries, a tanker and a staff car parked by the buildings
  for (let i = 0; i < 18; i++) { const z = 34 + i * 30; k.cyl(0.12, 0.16, 9, 5, 0x5a4a3a, [15, 4.5, z]); k.box(2.4, 0.12, 0.12, 0x5a4a3a, [15, 8.4, z]); if (i) for (const dx of [-1, 1]) k.box(0.025, 0.025, 30, 0x1a1a1a, [15 + dx, 8.3, z - 15]); }
  for (const [x, z, yw, col, tank] of [[126, 52, 1.57, 0x4a5a3a, 0], [134, 52, 1.57, 0x4a5a3a, 1], [112, 70, 0.2, 0x55603e, 0], [-80, 74, -0.9, 0x4a5a3a, 1], [30, 150, 0.05, 0x4a5a3a, 0]]) {
    const c = Math.cos(yw), s2 = Math.sin(yw), at = (lx, y, lz) => [x + lx * c + lz * s2, y, z - lx * s2 + lz * c];
    if (tank) k.cyl(1.05, 1.05, 4.2, 12, 0x8a8e88, at(0, 2.0, -1.0), [Math.PI / 2, yw, 0]); else { k.box(2.3, 0.5, 4.2, col, at(0, 1.35, -1.0), [0, yw, 0]); for (const sx of [-1.12, 1.12]) k.box(0.08, 0.7, 4.2, 0x5a4a30, at(sx, 1.9, -1.0), [0, yw, 0]); }
    k.box(2.2, 1.5, 1.7, col, at(0, 1.85, 2.2), [0, yw, 0]); k.box(2.0, 1.0, 1.3, col, at(0, 1.5, 3.5), [0, yw, 0]); k.box(1.9, 0.6, 0.06, 0x1e2c36, at(0, 2.2, 3.07), [0, yw, 0]);
    for (const o of [-2.2, 2.9]) for (const sx of [-1.05, 1.05]) k.cyl(0.5, 0.5, 0.32, 10, 0x141414, at(sx, 0.5, o), [0, yw, Math.PI / 2]);
  }
  // the perimeter fence (concrete posts, wire) with a gate and its guard hut on the road
  for (const [x0, z0, x1, z1] of [[-150, 24, 220, 24], [220, 24, 220, 230], [-150, 24, -150, 230]]) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 6), yaw = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (Math.abs(x - 9) < 5 && z < 30) continue; if (Math.abs(x + 14) < 4 && z < 30) continue; k.box(0.16, 2.2, 0.16, 0xa8a498, [x, 1.1, z]); }
    for (const y of [0.7, 1.4, 2.05]) k.box(0.03, 0.03, L, 0x4a4a48, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, yaw, 0]); }
  k.box(2.6, 2.6, 2.6, 0xb8b0a0, [15.5, 1.3, 27]); k.box(3, 0.2, 3, 0x5a5448, [15.5, 2.7, 27]); k.box(0.9, 0.9, 0.06, WIN, [14.17, 1.6, 27], [0, Math.PI / 2, 0]); k.box(0.14, 0.14, 8, 0xd8d4c8, [9, 1.1, 25.5], [0, Math.PI / 2, 0.0]); for (let i = 0; i < 4; i++) k.box(0.16, 0.16, 1, 0xb02a20, [6 + i * 2, 1.1, 25.5], [0, Math.PI / 2, 0]);
  // the steppe itself: dry tufts, grey-green scrub, stones (none on the pad, the pit, the tracks or the roads)
  for (let i = 0; i < tufts; i++) { const a = r() * 6.283, d = 30 + Math.pow(r(), 0.75) * 330, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if ((Math.abs(x) < 46 && Math.abs(z) < 36) || (Math.abs(x) < 26 && z < 0 && z > -95) || (Math.abs(x + 18) < 8 && z > 0) || (Math.abs(x - 9) < 4.5 && z > 0) || (z > 58 && z < 66 && x > 9 && x < 250)) continue;
    const s2 = 0.2 + r() * 0.45 + (d > 120 ? 0.5 : 0); k.add(new THREE.IcosahedronGeometry(s2, 0), [0x8a7c48, 0x7a7242, 0x94864e, 0x6a6a44, 0xa08e58][i % 5], [x, s2 * 0.2, z], [0, r() * 6, 0], [1 + r(), 0.5 + r() * 0.6, 1 + r()]); }
  for (let i = 0; i < 140; i++) { const a = r() * 6.283, d = 50 + r() * 260; k.add(new THREE.IcosahedronGeometry(0.15 + r() * 0.3, 0), 0x8a8474, [Math.cos(a) * d, 0.05, Math.sin(a) * d], [r(), r(), r()], [1.3, 0.6, 1]); }
  g.add(k.mesh(FLAT));
  g.rotation.y = rail; g.position.set(pad.x, 0, pad.z);
  return g;
}
