// Your own pressure suit, seen through your own eyes: in the scenes where you ARE the one in the suit
// (a spacewalk, the Moon) each glove gets a real arm behind it, and there is a chest with its pack
// below your chin when you look down.
//
// The arms are worked out from where your hands really are: the shoulder sits under your head, the
// elbow bends down and outward (two bones, like yours), so the forearm always runs from the glove's
// cuff toward your own elbow whichever way the controller is turned. (The old sleeve was fixed to
// the controller and read as a pipe sticking out of the glove.)
//
//   const A = new SuitArms(player);  A.set(0xe8e8e4, 0xb0b4b8) / A.set(null);  A.update() every frame
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const L1 = 0.3, L2 = 0.27;                 // shoulder to elbow, elbow to cuff
const _h = new THREE.Vector3(), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _s = new THREE.Vector3(), _w = new THREE.Vector3(), _e = new THREE.Vector3();
const _d = new THREE.Vector3(), _p = new THREE.Vector3(), _m = new THREE.Vector3(), _q = new THREE.Quaternion();

// a limb: soft cloth with the folds a pressure suit has, a little thicker at the body end
function limb(r0, r1, mat) {
  const g = new THREE.CylinderGeometry(r1, r0, 1, 18, 14), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { if (Math.abs(P.getY(i)) > 0.499) continue; const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)), b = 1 + 0.035 * Math.sin(y * 38 + Math.sin(a * 2) * 1.4) + 0.02 * Math.sin(y * 91 + a * 3); P.setX(i, P.getX(i) * b); P.setZ(i, P.getZ(i) * b); }
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
function place(mesh, a, b) { _m.addVectors(a, b).multiplyScalar(0.5); mesh.position.copy(_m); _d.subVectors(b, a); const L = _d.length(); mesh.quaternion.setFromUnitVectors(UP, _d.divideScalar(L || 1)); mesh.scale.set(1, L, 1); }

export class SuitArms {
  constructor(player) {
    this.player = player; this.on = false;
    const g = this.group = new THREE.Group(); g.visible = false; player.dolly.add(g);
    const cloth = this.cloth = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.92, metalness: 0, emissive: 0x4c4c48 });
    const ring = this.ring = new THREE.MeshStandardMaterial({ color: 0xb0b4b8, roughness: 0.35, metalness: 0.7 });
    this.arms = [0, 1].map(() => {
      const A = { g: new THREE.Group(), fore: limb(0.062, 0.05, cloth), upper: limb(0.078, 0.064, cloth),
        elbow: new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 10), cloth), shoulder: new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), cloth),
        cuff: new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 22), ring), band: new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.008, 6, 20), ring) };
      A.g.add(A.fore, A.upper, A.elbow, A.shoulder, A.cuff, A.band); g.add(A.g); return A;
    });
    // the chest: the suit's front below your chin, and the chest pack with its valve and hose
    const T = this.torso = new THREE.Group(); g.add(T);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 14), cloth); body.scale.set(1.05, 1.6, 0.78); body.position.set(0, -0.6, 0.05); T.add(body);
    const dark = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.6, metalness: 0.3 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.06), cloth); pack.position.set(0, -0.47, -0.14); T.add(pack);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.012), dark); face.position.set(0, -0.47, -0.173); T.add(face);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 12), new THREE.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.5 })); knob.rotation.x = Math.PI / 2; knob.position.set(0.05, -0.455, -0.187); T.add(knob);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 14), ring); dial.rotation.x = Math.PI / 2; dial.position.set(-0.04, -0.46, -0.183); T.add(dial);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.09, -0.5, -0.16), new THREE.Vector3(-0.19, -0.56, -0.1), new THREE.Vector3(-0.23, -0.66, 0.0), new THREE.Vector3(-0.2, -0.8, 0.06)]), 16, 0.016, 8), dark); T.add(hose);
  }
  // cloth: the suit's colour (null takes the suit off); ring: the metal of its cuffs and neck ring
  set(cloth = null, ring = 0xb0b4b8) {
    this.on = cloth != null; this.group.visible = false;
    if (this.on) { this.cloth.color.setHex(cloth); this.ring.color.setHex(ring); }
  }
  update() {
    const g = this.group, pl = this.player, cam = pl.G.camera;
    if (!this.on || pl.G.mode !== 'vr') { g.visible = false; return; }
    g.visible = true;
    // everything in the dolly's own space (the hands and your head live there)
    _h.copy(cam.position); _f.set(0, 0, -1).applyQuaternion(cam.quaternion); _f.y = 0;
    if (_f.lengthSq() < 0.01) _f.set(0, 1, 0).applyQuaternion(cam.quaternion).setY(0);     // looking straight down: use the top of your head
    _f.normalize(); _r.set(-_f.z, 0, _f.x);
    this.torso.position.copy(_h); this.torso.rotation.set(0, Math.atan2(-_f.x, -_f.z), 0);
    this.arms.forEach((A, i) => {
      const h = pl.hands[i]; if (!h?.src) { A.g.visible = false; return; }
      A.g.visible = true;
      const side = h.side === 'left' ? -1 : 1;
      _w.set(0, 0, 0.04).applyQuaternion(h.grip.quaternion).add(h.grip.position);              // the glove's cuff
      _s.copy(_h).addScaledVector(_r, side * 0.2).addScaledVector(_f, -0.03); _s.y -= 0.25;    // your shoulder
      _d.subVectors(_w, _s); let d = _d.length(); _d.divideScalar(d || 1);
      const reach = L1 + L2 - 0.004; if (d > reach) { _s.copy(_w).addScaledVector(_d, -reach); d = reach; }   // a long reach: the shoulder follows
      d = Math.max(d, 0.1);
      const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      _p.copy(_r).multiplyScalar(side * 0.55).addScaledVector(_f, -0.25); _p.y = -1; _p.addScaledVector(_d, -_p.dot(_d)).normalize();   // elbows down and out
      _e.copy(_s).addScaledVector(_d, a).addScaledVector(_p, hh);
      place(A.upper, _s, _e); place(A.fore, _e, _w);
      A.elbow.position.copy(_e); A.shoulder.position.copy(_s);
      _d.subVectors(_w, _e).normalize(); _q.setFromUnitVectors(_m.set(0, 0, 1), _d);
      A.cuff.position.copy(_w); A.cuff.quaternion.copy(_q); A.band.position.copy(_e).addScaledVector(_d, 0.09); A.band.quaternion.copy(_q);
    });
  }
}
