// The chapters of Era 1 and Era 2, and the director that runs them.
//
// A chapter module (js/chapters/*.js) exports a class with:
//   constructor(G)          build the place: ground, models, people (and register interactables)
//   start                   where you stand: { x, z, yaw }
//   async run(D)            the story, written top to bottom with the director's helpers:
//                             await D.say('ch2_03')         narration line (Meem's clip or subtitle)
//                             await D.until(() => cond, s)  wait for something (or s seconds)
//                             await D.wait(s)               just wait
//                             await D.auto(cond, step, o)   a player action that plays itself in Kids mode
//                             D.hint(text, s)               an instruction; hidden in Kids mode
//
// Kids mode (G.kids, the default) is fully hands-free: the kid just watches. Every wait on the
// player goes through D.auto: in Adults mode it waits for cond (up to o.timeout s, false if it ran
// out); in Kids mode, after o.after s (default 2), step(dt) runs every frame until cond is true,
// so Astra or the people do the action themselves. Use D.hint (not G.ui.showHint) for "do this"
// hints, and D.goTo(pos, yaw) instead of asking a kid to walk somewhere.
//   update(dt, t)           animate every frame (on every headset)
//   act(a, player)          a player's action, e.g. { type: 'pull', amount } (host only)
//   getState() / setState() the shared progress, as plain data, so friends' headsets match
//   dispose()               remove everything
//
// In multiplayer only the host runs run(); friends get the state and the narration lines.
export const CHAPTERS = [
  { n: 1, title: 'Campfire, 30,000 years ago', ready: true, load: () => import('./chapters/campfire.js') },
  { n: 2, title: 'Stonehenge at dawn', ready: true, load: () => import('./chapters/stonehenge.js') },
  { n: 3, title: 'Sirius over the Nile', ready: true, load: () => import('./chapters/nile.js') },
  { n: 4, title: 'Babylon predicts an eclipse', ready: true, load: () => import('./chapters/babylon.js') },
  { n: 5, title: 'Greece proves the Earth is round', ready: true, load: () => import('./chapters/greece.js') },
  { n: 6, title: 'Diving for the Antikythera machine', ready: true, load: () => import('./chapters/antikythera.js') },
  { n: 7, title: 'Ptolemy’s spinning sky', ready: true, load: () => import('./chapters/ptolemy.js') },
  // Era 2: The Telescope and the Rocket. Numbered on from Era 1 inside the game (line ids ch8_.. to
  // ch14_..); the title page and the flights call them Era 2, Chapters 1 to 7 (see chapterLabel).
  { n: 8, era: 2, title: 'Copernicus moves the Sun', ready: true, load: () => import('./chapters/copernicus.js') },
  { n: 9, era: 2, title: 'Tycho’s new star', ready: true, load: () => import('./chapters/tycho.js') },
  { n: 10, era: 2, title: 'Kepler’s ellipses', ready: true, load: () => import('./chapters/kepler.js') },
  { n: 11, era: 2, title: 'Galileo’s telescope', ready: true, load: () => import('./chapters/galileo.js') },
  { n: 12, era: 2, title: 'Newton’s apple and cannon', ready: true, load: () => import('./chapters/newton.js') },
  { n: 13, era: 2, title: 'The rocket dreamers', ready: true, load: () => import('./chapters/rockets.js') },
  { n: 14, era: 2, title: 'Sputnik', ready: true, load: () => import('./chapters/sputnik.js') },
  // Era 3: The Space Race (ch15..ch35). Apollo 11 is one chapter in 8 parts (group 'a11'), Apollo 13
  // one in 5 (group 'a13'): the parts play straight on into each other, no flight between them.
  { n: 15, era: 3, title: 'First travellers', ready: true, load: () => import('./chapters/era3_laika.js') },
  { n: 16, era: 3, title: '“Let’s go!”', ready: true, load: () => import('./chapters/era3_gagarin.js') },
  { n: 17, era: 3, title: 'The Mercury Seven', ready: true, load: () => import('./chapters/era3_mercury.js') },
  { n: 18, era: 3, title: 'Seagull and the spacewalk', ready: true, load: () => import('./chapters/era3_voskhod.js') },
  { n: 19, era: 3, title: 'Meeting in orbit', ready: true, load: () => import('./chapters/era3_gemini.js') },
  { n: 20, era: 3, title: 'Losses and the giant', ready: true, load: () => import('./chapters/era3_saturn.js') },
  { n: 21, era: 3, title: 'Earthrise', ready: true, load: () => import('./chapters/era3_apollo8.js') },
  { n: 22, era: 3, group: 'a11', title: 'Apollo 11 · Launch morning', ready: true, load: () => import('./chapters/era3_a11_morning.js') },
  { n: 23, era: 3, group: 'a11', title: 'Apollo 11 · Liftoff', ready: true, load: () => import('./chapters/era3_a11_liftoff.js') },
  { n: 24, era: 3, group: 'a11', title: 'Apollo 11 · To the Moon', ready: true, load: () => import('./chapters/era3_a11_tlc.js') },
  { n: 25, era: 3, group: 'a11', title: 'Apollo 11 · Lunar orbit', ready: true, load: () => import('./chapters/era3_a11_orbit.js') },
  { n: 26, era: 3, group: 'a11', title: 'Apollo 11 · The landing', ready: true, load: () => import('./chapters/era3_a11_landing.js') },
  { n: 27, era: 3, group: 'a11', title: 'Apollo 11 · The moonwalk', ready: true, load: () => import('./chapters/era3_a11_moonwalk.js') },
  { n: 28, era: 3, group: 'a11', title: 'Apollo 11 · Leaving the Moon', ready: true, load: () => import('./chapters/era3_a11_leaving.js') },
  { n: 29, era: 3, group: 'a11', title: 'Apollo 11 · Homecoming', ready: true, load: () => import('./chapters/era3_a11_home.js') },
  { n: 30, era: 3, group: 'a13', title: 'Apollo 13 · A routine flight', ready: true, load: () => import('./chapters/era3_a13_routine.js') },
  { n: 31, era: 3, group: 'a13', title: 'Apollo 13 · “We’ve had a problem”', ready: true, load: () => import('./chapters/era3_a13_problem.js') },
  { n: 32, era: 3, group: 'a13', title: 'Apollo 13 · The lifeboat', ready: true, load: () => import('./chapters/era3_a13_lifeboat.js') },
  { n: 33, era: 3, group: 'a13', title: 'Apollo 13 · Square peg, round hole', ready: true, load: () => import('./chapters/era3_a13_scrubber.js') },
  { n: 34, era: 3, group: 'a13', title: 'Apollo 13 · The way home', ready: true, load: () => import('./chapters/era3_a13_home.js') },
  { n: 35, era: 3, title: 'The handshake', ready: true, load: () => import('./chapters/era3_handshake.js') },
];
for (const c of CHAPTERS) c.era ||= 1;

// The eras, and a chapter's number within its era (Era 2's first chapter is n 8, shown as Chapter 1)
export const ERAS = {
  1: { title: 'Watchers of the Sky', sub: 'Thirty thousand years of people looking up.' },
  2: { title: 'The Telescope and the Rocket', sub: 'From a Sun in the middle to a beep from space.' },
  3: { title: 'The Space Race', sub: 'From a dog in orbit to footprints on the Moon.' },
};
// (the parts of one chapter, like Apollo 11's eight, share its number; partNum says which part)
export const chapterNum = (n) => { const c = CHAPTERS.find((x) => x.n === n); return c ? new Set(CHAPTERS.filter((x) => x.era === c.era && x.n <= n).map((x) => x.group || x.n)).size : n; };
export const partNum = (n) => { const c = CHAPTERS.find((x) => x.n === n); return c?.group ? CHAPTERS.filter((x) => x.group === c.group && x.n <= n).length : 0; };
export const chapterLabel = (n) => { const c = CHAPTERS.find((x) => x.n === n); return c?.era > 1 ? `Era ${c.era}, Chapter ${chapterNum(n)}${c.group ? `, Part ${partNum(n)}` : ''}` : `Chapter ${n}`; };

import { loadsSettled } from './util.js';
import { VIEW } from './people.js';
import { LINES } from './script.js';
import { autoGround } from './surfaces.js';

class Stop extends Error {}

export class Director {
  constructor(G) { this.G = G; this.chapter = null; this.n = 0; this.token = 0; }

  // Build chapter n (every headset). Resolves when it's ready to play.
  async load(n) {
    const G = this.G, info = CHAPTERS.find((c) => c.n === n);
    if (!info?.ready) throw new Error('Chapter ' + n + ' is not built yet');
    this.stop(); VIEW.cam = G.camera; VIEW.player = G.player;
    G.extras?.dispose();
    if (this.chapter) { this.chapter.dispose(); this.chapter = null; }
    G.interactables.length = 0;
    const mod = await info.load();
    this.chapter = new mod.default(G);
    G.groundCount = autoGround(G.scene, this.chapter.groundTex);   // real ground textures (js/surfaces.js)
    G.guide.follow(); G.guide.place();
    G.sky.budget(G.scene);   // the rest of the triangle budget goes on the stars
    this.n = n; this.info = info;
    G.narration.preload(`ch${n}_`);
    await G.extras?.load(n, this.chapter);   // wow moments, sky figures, cameos (js/extras.js)
    await loadsSettled(30000);   // everyone and everything the chapter asked for has arrived before it can begin
    return this.chapter;
  }

  // Run the story (host). Everyone's view fades in.
  async play() {
    const G = this.G, ch = this.chapter, token = ++this.token;
    this.running = true;
    G.events.emit('chapterStart', { n: this.n });
    try {
      const D = this.helpers(token);
      await ch.run(D);
      await G.extras?.outro(D);
      if (token === this.token) G.events.emit('chapterEnd', { n: this.n });
    } catch (e) { if (!(e instanceof Stop)) console.error(e); }
    if (token === this.token) this.running = false;
  }

  stop() { this.token++; this.running = false; this.G.narration.stop(); this.waits = []; }

  helpers(token) {
    const G = this.G, check = () => { if (token !== this.token) throw new Stop(); };
    const D = {
      say: async (id) => { check(); G.events.emit('say', { id }); await G.narration.say(id); check(); await G.extras?.after(id, D); check(); },
      wait: (s) => D.until(() => false, s),
      until: (cond, timeout = Infinity, step = null) => new Promise((ok, fail) => {
        const w = { cond, left: timeout, ok, fail, token, step };
        (this.waits ||= []).push(w);
      }).then((r) => { check(); return r; }),
      // say a line while something else happens: returns the promise without waiting
      sayAsync: (id) => D.say(id).catch(() => {}),
      // Time something to the words of the line being said: waits until the narration reaches
      // `at`, either a fraction (0.5 = halfway) or a word or phrase from the line ('full Moon').
      // Use with sayAsync:  const l = D.sayAsync('ch1_08'); await D.cue('walk by'); s.x = 1; await l;
      cue: (at) => {
        const c = G.narration.cur; let f = at;
        if (typeof at === 'string') { const txt = LINES[c?.id] || ''; const i = txt.indexOf(at); f = i < 0 ? 0 : i / Math.max(1, txt.length); }
        return D.until(() => !G.narration.cur || G.narration.cur !== c || G.narration.progress() >= f);
      },
      // Kids mode: hands-free (see the top of this file)
      get kids() { return !!G.kids; },
      hint: (text, secs) => { if (!G.kids || !text) G.ui.showHint(G.kids ? '' : text, secs); },
      auto: async (cond, step, { after = 2, timeout = Infinity } = {}) => {
        if (!G.kids) return D.until(cond, timeout);
        let t = 0;
        await D.until(cond, Infinity, (dt) => { t += dt; if (t >= after) step?.(dt); });
        return true;
      },
      // move everyone to a spot with a quick fade (instead of asking a kid to walk there)
      goTo: async (pos, yaw) => {
        await G.ui.fadeOut(0.6); check();
        G.events.emit('placePlayers', { x: pos.x, z: pos.z, yaw });
        await G.ui.fadeIn(0.8); check();
      },
      check,
    };
    return D;
  }

  update(dt) {
    if (this.waits?.length) {
      for (const w of [...this.waits]) {
        if (w.token !== this.token) { this.waits.splice(this.waits.indexOf(w), 1); w.fail(new Stop()); continue; }
        w.left -= dt;
        if (w.step) { try { w.step(dt); } catch (e) { console.error(e); } }
        let done = false, timedOut = false;
        try { done = !!w.cond(); } catch (e) { console.error(e); done = true; }
        if (!done && w.left <= 0) { done = true; timedOut = true; }
        if (done) { this.waits.splice(this.waits.indexOf(w), 1); w.ok(!timedOut); }
      }
    }
    this.chapter?.update(dt, this.G.t);
  }
}
