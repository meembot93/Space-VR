// Flying the lunar module down by hand (Apollo 11's landing, js/chapters/era3_a11_landing.js).
//
// One small set of physics for everyone who flies it: the player (Adults), Neil (the autopilot that flies for
// Kids, and for an Adult who leaves the controls alone) and the computer before Neil takes over. Whoever flies
// only gives three numbers, each -1..1:   sx: tilt right,   sy: tilt forward,   thr: more engine (up) or less.
//
// It is free flight, but it cannot be flown into the ground: the tilt levels itself, the sink rate is held
// gentle near the ground, the craft will not settle on a boulder or a crater's slope (it holds a few metres up and
// slides to the nearest smooth ground), and when the fuel runs low it brings itself down. No THREE in here, so
// it can be run on its own in node to tune it.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const c01 = (x) => clamp(x, 0, 1);
const lerp = (a, b, k) => a + (b - a) * k;
const dampTo = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

const PAD = 2.7;        // the footpads stand this far out from the middle
const ACC = 2.8;        // m/s2 sideways at full tilt
const CONTACT = 1.5;    // the probes under the pads touch at this height: "Contact light"

// height(x, z): the ground; hazards: [[x, z, size]] rocks too big to land on; bounds: { x0, x1, z0, z1 } the
// ground you may fly over; home: [x, z] smooth ground that is always there to fall back on
// avoid: [[x, z, r]] places that are level but no place to land (the floor of a big crater)
export function lmFlight({ height, hazards = [], avoid = [], bounds, home = [0, 0], fuel = 80 }) {
  const big = hazards.filter((b) => b[2] >= 0.6);
  // the highest thing under the craft: ground under the middle and the four pads, and any rock it stands over
  const floor = (x, z) => {
    let y = Math.max(height(x, z), height(x + PAD, z), height(x - PAD, z), height(x, z + PAD), height(x, z - PAD));
    for (const b of big) { const r = b[2] + PAD + 0.5; const dx = x - b[0], dz = z - b[1]; if (dx > r || dx < -r || dz > r || dz < -r) continue; if (dx * dx + dz * dz < r * r) y = Math.max(y, height(b[0], b[1]) + b[2] * 0.9); }
    return y;
  };
  // could it stand here? level enough under the four pads, no big rock under it, and inside the flying ground
  const good = (x, z) => {
    if (x < bounds.x0 + 8 || x > bounds.x1 - 8 || z < bounds.z0 + 8 || z > bounds.z1 - 8) return false;
    const m = height(x, z); let lo = m, hi = m;
    for (let i = 0; i < 8; i++) { const r = i < 4 ? PAD : PAD * 2, y = height(x + (i % 4 === 0 ? r : i % 4 === 1 ? -r : 0), z + (i % 4 === 2 ? r : i % 4 === 3 ? -r : 0)); if (y < lo) lo = y; if (y > hi) hi = y; if (hi - lo > (i < 4 ? 0.5 : 0.9)) return false; }
    for (const q of avoid) { const dx = x - q[0], dz = z - q[1]; if (dx * dx + dz * dz < q[2] * q[2]) return false; }
    for (const q of big) { const r = q[2] + PAD + 1.2, dx = x - q[0], dz = z - q[1]; if (dx * dx + dz * dz < r * r) return false; }
    return true;
  };
  // the nearest ground it could stand on (looked for in widening rings; home if there is none in reach)
  const nearestGood = (x, z, out) => {
    if (good(x, z)) { out[0] = x; out[1] = z; return out; }
    for (let r = 3; r <= 90; r += 3) { const n = Math.max(8, Math.round(r * 1.2)), a0 = r * 0.7;
      for (let i = 0; i < n; i++) { const a = a0 + i * 6.2832 / n, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (good(px, pz) && good(px + 1.5, pz) && good(px - 1.5, pz) && good(px, pz + 1.5) && good(px, pz - 1.5)) { out[0] = px; out[1] = pz; return out; } } }
    out[0] = home[0]; out[1] = home[1]; return out;
  };

  const F = {
    x: 0, z: 0, y: 100, vx: 0, vz: 0, vy: 0,   // where it is (y: the footpads' height, in the ground's own space) and how it moves
    h: 100,                                    // the footpads above whatever is right beneath (what the radar reads)
    tx: 0, tz: 0,                              // tilt, -1..1: tx right, tz forward (what the cabin and the stick show)
    fuel, burn: false,                         // seconds of fuel left; burn: the gauge is running down
    contact: false, landed: false,
    assist: '',                                // '' | 'rocks' (sliding off rough ground) | 'fuel' (bringing itself down)
    aim: [home[0], home[1]], aimT: 0, holdT: 0,
    floor, good, nearestGood, bounds, home,                // home: [x, z], the smooth ground a pilot makes for
    // start again: { x, z, h (above the ground there), vx, vz, vy, fuel }
    reset(o = {}) { Object.assign(F, { x: 0, z: 0, h: 100, vx: 0, vz: 0, vy: 0, tx: 0, tz: 0, fuel, burn: false, contact: false, landed: false, assist: '', aimT: 0, holdT: 0 }, o); F.y = floor(F.x, F.z) + F.h; return F; },
    // put her straight down on the nearest smooth ground (a last resort, so a story can never stick)
    drop() { nearestGood(F.x, F.z, F.aim); F.x = F.aim[0]; F.z = F.aim[1]; F.y = floor(F.x, F.z); F.h = 0; F.vx = F.vz = F.vy = 0; F.tx = F.tz = 0; F.contact = F.landed = true; },
    // one step: inp = { sx, sy, thr }
    step(dt, inp) {
      if (F.landed || dt <= 0) return;
      dt = Math.min(dt, 0.1);
      let sx = clamp(inp.sx || 0, -1, 1), sy = clamp(inp.sy || 0, -1, 1), thr = clamp(inp.thr || 0, -1, 1);
      F.h = F.y - floor(F.x, F.z);
      if (F.burn) F.fuel = Math.max(5, F.fuel - dt);
      // -- helpers that keep the story safe --
      const here = good(F.x, F.z), low = F.burn && F.fuel < 18 + F.h * 0.3;
      if (F.h < 12 && !here) F.holdT = 4; else if (F.holdT > 0) F.holdT -= dt;        // (once she has slid clear of rough ground she is kept there a few seconds, to settle)
      F.assist = low ? 'fuel' : F.holdT > 0 ? 'rocks' : '';
      let ax = 0, az = 0;
      if (F.contact) { sx = sy = thr = 0; }
      if (F.assist) {
        if ((F.aimT -= dt) <= 0) { F.aimT = 0.4; nearestGood(F.x + F.vx * 1.2, F.z + F.vz * 1.2, F.aim); }
        const k = F.assist === 'fuel' ? 0.3 * c01((F.fuel - 10) / 12) : c01((F.h - 5) / 7); sx *= k; sy *= k;   // (the lower she is, the less the sticks can argue)
        ax = clamp((F.aim[0] - F.x) * 0.45 - F.vx * 1.3, -2, 2); az = clamp((F.aim[1] - F.z) * 0.45 - F.vz * 1.3, -2, 2);
      }
      // -- sideways: tilt gives a push that way; let go and it levels and slows by itself --
      F.tx = dampTo(F.tx, clamp(sx + ax / ACC, -1, 1), 3.2, dt); F.tz = dampTo(F.tz, clamp(sy - az / ACC, -1, 1), 3.2, dt);
      F.vx += F.tx * ACC * dt; F.vz -= F.tz * ACC * dt;
      const idle = Math.abs(sx) < 0.15 && Math.abs(sy) < 0.15, drag = (idle ? 0.4 : 0.1) + c01((7 - F.h) / 7) * 1.2 + (F.contact ? 4 : 0);
      F.vx *= Math.exp(-drag * dt); F.vz *= Math.exp(-drag * dt);
      const vmax = lerp(2.2, 16, c01(F.h / 60)), v = Math.hypot(F.vx, F.vz); if (v > vmax) { const k = lerp(1, vmax / v, c01(dt * 2.5)); F.vx *= k; F.vz *= k; }
      // the edge of the flying ground is a soft wall
      const B = bounds, wall = (p, v0, a, b) => (p < a ? (a - p) * 0.5 - Math.min(0, v0) * 1.5 : p > b ? (b - p) * 0.5 - Math.max(0, v0) * 1.5 : 0);
      F.vx += wall(F.x, F.vx, B.x0, B.x1) * dt; F.vz += wall(F.z, F.vz, B.z0, B.z1) * dt;
      F.x += F.vx * dt; F.z += F.vz * dt;
      // -- up and down: hands off, it sinks gently; engine up slows the fall (or climbs a little), down sinks faster --
      const rest = -(0.9 + 2.3 * c01(F.h / 100));
      let want = thr >= 0 ? lerp(rest, 2.2 * c01((150 - F.h) / 25), thr) : lerp(rest, -(1.6 + 6 * c01(F.h / 80)), -thr);
      if (low) want = Math.min(want, rest * 1.5);                                       // low on fuel: down she comes
      want = Math.max(want, -(0.7 + 0.11 * F.h));                                       // never fast near the ground
      if (!here && !F.contact) want = Math.max(want, (5 - F.h) * 0.6);                  // rough ground: hold 5 m up
      if (F.contact) want = -0.6;
      F.vy = dampTo(F.vy, want, 1.8, dt);
      if (!F.contact && F.h < 1.2) F.vy = Math.max(F.vy, (1.2 - F.h) * 4);              // (never down on rough ground)
      const fl = floor(F.x, F.z);
      F.y += F.vy * dt; F.h = F.y - fl;
      if (!F.contact && F.h < CONTACT && here && good(F.x, F.z)) F.contact = true;
      if (F.contact && F.h <= 0) { F.y = fl; F.h = 0; F.vx = F.vz = F.vy = 0; F.tx = F.tz = 0; F.landed = true; }
    },
  };
  // A pilot who flies it to a spot: Neil. Gives the same three numbers a player's sticks do.
  //   to: [x, z];  speed: the most it flies at;  glide, base: the height it keeps is base + glide for each metre still to go;  floorH: never lower than this
  F.pilot = (to, { speed = 10, glide = 0.24, base = 9, floorH = 0 } = {}, out = {}) => {
    const dx = to[0] - F.x, dz = to[1] - F.z, d = Math.hypot(dx, dz) || 1e-6, vd = Math.min(speed, d * 0.11 + 0.25);
    out.sx = clamp((dx / d * vd - F.vx) * 0.55, -1, 1); out.sy = clamp(-(dz / d * vd - F.vz) * 0.55, -1, 1);
    const hd = Math.max(floorH, d < 4 ? 0 : d * glide + base);
    out.thr = d < 4 && !floorH ? 0 : clamp((hd - F.h) * 0.12 + 0.25, -1, 1);
    return out;
  };
  nearestGood(home[0], home[1], F.home = [0, 0]);   // (home is really smooth ground: the nearest there is to where it was asked for)
  return F.reset();
}
