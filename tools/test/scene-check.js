// In-page half of the scene checks in kids-test.js. Loaded into the game page as a module;
// window.__scene.check() runs one pass (kids-test calls it twice a second) and window.__scene.report()
// returns what it saw. These answer by themselves the questions that used to need someone looking at
// every picture:
//   earths   more than one Earth in view at once (the old stray, dark second Earth). Earths are the
//            objects with userData.earth: every Space ball (js/wow/space.js) and the window-disc Earths.
//   tpose    a person standing with both arms straight out to the sides (a model that never got a
//            pose, or a pose that went wrong), judged from the bones against the person's own body
//   overlap  two people's hips closer than 30 cm: one is inside the other
// Each problem is kept once per person (or pair) and scene, with how many passes saw it and the
// narration line it first happened on. kids-test fails on a problem seen in 2 or more passes.
// (Bodies through seats and walls, and feet sunk or floating, are clip-test.js.)
import * as THREE from '../../lib/three.module.js';

const G = window.G;
const problems = new Map();
const frustum = new THREE.Frustum(), _pm = new THREE.Matrix4();
const _h = new THREE.Vector3(), _hd = new THREE.Vector3(), _la = new THREE.Vector3(), _ra = new THREE.Vector3(),
  _lh = new THREE.Vector3(), _rh = new THREE.Vector3(), _up = new THREE.Vector3(), _side = new THREE.Vector3(),
  _l = new THREE.Vector3(), _r = new THREE.Vector3();
let passes = 0, mostEarths = 0, mostPeople = 0;   // (what it could see, so a pass that saw nothing shows)

// visible in the scene: it and every parent up to the scene are switched on
function shown(o) { for (; o; o = o.parent) { if (!o.visible) return false; if (o === G.scene) return true; } return false; }
function viewCam() {
  const xr = G.renderer?.xr;
  if (xr?.isPresenting) { const c = xr.getCamera(); return c.cameras?.[0] || c; }
  return G.camera;
}
function where() { const c = G.director?.chapter; return { scene: c?.s?.scene || '?', phase: String(c?.s?.phase ?? ''), line: window.__line || G.narration?.cur?.id || '' }; }
function note(kind, key, what) {
  const w = where(), k = `${kind}|${w.scene}|${key}`;
  let p = problems.get(k);
  if (!p) problems.set(k, (p = { kind, what, scene: w.scene, phase: w.phase, line: w.line, seen: 0 }));
  p.seen++;
}
const nameOf = (P) => P.who || P.name || P.model?.name || '?';

function earths() {
  const cam = viewCam(); cam.updateMatrixWorld();
  _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(_pm);
  const inView = [];
  G.scene.traverse((o) => {
    if (!o.userData.earth || !shown(o)) return;
    if (o.material && o.material.opacity === 0) return;
    o.updateWorldMatrix(true, false);
    if (o.isSprite ? frustum.intersectsSprite(o) : frustum.intersectsObject(o)) inView.push(o);
  });
  mostEarths = Math.max(mostEarths, inView.length);
  if (inView.length > 1) note('earths', String(inView.length), `${inView.length} Earths in view at once`);
}

function people() {
  const hips = [];
  G.scene.traverse((o) => {
    const P = o.userData.person;
    if (!P || P.animal || !P.rig || !shown(o)) return;
    const b = P.rig.bones;
    if (!b.Hips || !b.Head || !b.LeftArm || !b.RightArm || !b.LeftHand || !b.RightHand) return;
    b.Hips.getWorldPosition(_h); b.Head.getWorldPosition(_hd);
    b.LeftArm.getWorldPosition(_la); b.RightArm.getWorldPosition(_ra);
    b.LeftHand.getWorldPosition(_lh); b.RightHand.getWorldPosition(_rh);
    hips.push({ P, at: _h.clone() });
    _up.subVectors(_hd, _h).normalize();
    _side.subVectors(_ra, _la); _side.addScaledVector(_up, -_side.dot(_up)).normalize();   // the body's own left-to-right
    _l.subVectors(_lh, _la).normalize(); _r.subVectors(_rh, _ra).normalize();
    if (_l.dot(_side) < -0.85 && _r.dot(_side) > 0.85) note('tpose', nameOf(P), `${nameOf(P)} stands with both arms straight out to the sides (T-pose)`);
  });
  mostPeople = Math.max(mostPeople, hips.length);
  for (let i = 0; i < hips.length; i++) for (let j = i + 1; j < hips.length; j++) {
    const d = hips[i].at.distanceTo(hips[j].at);
    if (d < 0.3) { const a = nameOf(hips[i].P), c = nameOf(hips[j].P); note('overlap', [a, c].sort().join('+'), `${a} and ${c} are inside each other (hips ${Math.round(d * 100)} cm apart)`); }
  }
}

window.__scene = {
  check() { passes++; earths(); people(); },
  report() { return { passes, mostEarths, mostPeople, problems: [...problems.values()] }; },
};
