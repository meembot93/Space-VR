// The campfire from Chapter 1, to use anywhere: Meem's fire_pit model (the ring of stones, the logs, the
// bed of embers), the flickering flame shapes, the glow, the rising sparks. Light it yourself with one of
// the chapter's lamps (fire.flicker gives the brightness to use). Call fire.update(dt, t) every frame.
import * as THREE from 'three';
import { canvasTex } from '../util.js';
import { loadProps } from '../props.js';

const PROPS = await loadProps(['fire_pit']);
let flameTex = null, glowTex = null;

export function campfire(parent, at, { size = 1 } = {}) {
  const root = new THREE.Group(); root.position.copy(at); root.scale.setScalar(size); parent.add(root);
  if (PROPS.has('fire_pit')) { const P = PROPS.fresh(); P.add('fire_pit', 0, -0.02, 0, 0.3, { w: 1.85, d: 1.85, h: 0.5 }); root.add(P.build()); }
  flameTex ||= canvasTex(64, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.72, 2, w / 2, h * 0.62, h * 0.55);
    gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.6, 'rgba(240,90,20,0.55)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.quadraticCurveTo(w, h * 0.6, w / 2, h); g.quadraticCurveTo(0, h * 0.6, w / 2, 0); g.fill();
  });
  glowTex ||= canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,170,80,0.7)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const flames = [];
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    f.userData = { a: i / 7 * 6.28, r: i ? 0.18 + (i % 3) * 0.06 : 0, ph: Math.random() * 6, s: i ? 0.5 + Math.random() * 0.3 : 0.95 };
    root.add(f); flames.push(f);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.set(0, 0.5, 0); glow.scale.setScalar(3.2); root.add(glow);
  const em = new THREE.SpriteMaterial({ color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const embers = [];
  for (let i = 0; i < 30; i++) { const e = new THREE.Sprite(em.clone()); e.scale.setScalar(0.025); e.userData = { t: Math.random() * 3, v: new THREE.Vector3() }; root.add(e); embers.push(e); }
  const fire = { root, flicker: 1,
    update(dt, t) {
      const fl = fire.flicker = 0.75 + 0.25 * Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1) + 0.1 * Math.sin(t * 23);
      for (const f of flames) {
        const u = f.userData, k = 0.75 + 0.25 * Math.sin(t * (6 + u.a) + u.ph);
        f.position.set(Math.cos(u.a) * u.r, 0.35 * u.s * k + 0.05, Math.sin(u.a) * u.r);
        f.scale.set(0.42 * u.s * (0.9 + 0.1 * Math.sin(t * 7 + u.ph)), 0.85 * u.s * k, 1);
      }
      glow.material.opacity = 0.6 + fl * 0.3;
      for (const e of embers) {
        const u = e.userData; u.t += dt;
        if (u.t > 2.5) { u.t = 0; e.position.set((Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4); u.v.set((Math.random() - 0.5) * 0.3, 0.6 + Math.random() * 0.8, (Math.random() - 0.5) * 0.3); }
        e.position.addScaledVector(u.v, dt); u.v.x += Math.sin(t * 3 + u.t * 5) * dt * 0.3;
        e.material.opacity = 1 - u.t / 2.5;
      }
    } };
  return fire;
}
