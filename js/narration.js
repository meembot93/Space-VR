// Plays the guide's narration: Meem's recorded clip for a line if there is one, otherwise a
// subtitle on its own for about as long as the line would take to say (a placeholder).
//
// Which clips exist is listed in sounds/narration/index.json, e.g. { "ch2_01": "ch2_01.mp3" }.
// tools/narration/import.py writes that file when it adds Meem's recordings.
import { LINES, GUIDE_NAME, SPEAKERS } from './script.js';
import { retry, fetchOk } from './util.js';

const DIR = new URL('../sounds/narration/', import.meta.url).href;

export class Narration {
  constructor(G) {
    this.G = G;
    this.files = {};
    this.buffers = new Map();
    this.cur = null;      // { id, src, endT }
    this.level = 0;       // how loud Astra's voice is right now, 0..1 (the guide star glows with it)
    this.otherLevel = 0;  // ...and anyone else's (SPEAKERS in script.js): a chapter can make them glow with it
    this.radio = {};      // Era 3: line id -> 'nasa' (radio with the beeps), 'ussr' (radio), 'tv' (an old TV set)
    this.speed = G.params.has('fast') ? 6 : 1; // ?fast: placeholder lines go by quickly (testing)
    this.ready = retry(() => fetchOk(DIR + 'index.json', { cache: 'no-cache' }).then((r) => r.json()), 7, 'narration list').then((j) => { this.files = j || {}; }).catch((e) => console.error('Narration list failed', e));
  }

  has(id) { return !!this.files[id]; }

  // Start fetching a chapter's clips so they play without a pause
  preload(prefix) {
    this.ready.then(() => { for (const id of Object.keys(this.files)) if (id.startsWith(prefix)) this.load(id).catch(() => {}); });
  }

  load(id) {
    if (!this.buffers.has(id)) {
      const ctx = this.G.audio.ctx;
      const p = retry(() => fetchOk(DIR + this.files[id]).then((r) => r.arrayBuffer())
        .then((ab) => new Promise((ok, fail) => (ctx || new OfflineAudioContext(1, 1, 44100)).decodeAudioData(ab, ok, fail))), 5, id);
      this.buffers.set(id, p);
      p.catch((e) => { console.error('Narration clip failed', id, e); this.buffers.delete(id); });
    }
    return this.buffers.get(id);
  }

  // A short spoken clip on top of whatever else is going on (a countdown number): no subtitle, nothing
  // stopped. Gives back false if there's no recording for it, so the caller can beep instead.
  blip(id, radio = null, vol = 1) {
    const ctx = this.G.audio.ctx;
    if (!this.has(id) || !ctx || this.paused) return false;
    this.load(id).then((buf) => {
      const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; g.gain.value = vol;
      src.connect(g); g.connect(this.radioChain(radio) || this.G.audio.voiceBus); src.start();
    }).catch(() => {});
    return true;
  }

  // Say a line. Resolves when it's finished (or cut off by stop()).
  async say(id) {
    this.stop();
    const text = LINES[id] || `[missing line ${id}]`;
    const token = this.cur = { id, src: null, done: null };
    await this.ready;
    let buf = null;
    if (this.has(id) && this.G.audio.ctx) { try { buf = await this.load(id); } catch (e) { buf = null; } }
    if (this.cur !== token) return;
    token.speaker = SPEAKERS[id] || '';
    this.G.ui.subtitle(text, buf ? '' : this.G.debug ? `(placeholder: recording ${id} not added yet)` : '', SPEAKERS[id] || GUIDE_NAME);
    this.G.events.emit('narrating', { id, on: true });
    await new Promise((ok) => {
      token.done = ok;
      if (buf) {
        const ctx = this.G.audio.ctx, src = ctx.createBufferSource(); src.buffer = buf;
        const an = ctx.createAnalyser(); an.fftSize = 256; token.an = an; token.data = new Float32Array(256);
        src.connect(an); an.connect(this.radioChain(this.radio[id]) || this.G.audio.voiceBus);
        if (this.radio[id] === 'nasa') this.beep(0);
        if (this.radio[id]) this.chains[this.radio[id]].hiss.gain.value = this.radio[id] === 'tv' ? 0.006 : 0.012;
        token.buf = buf; token.offset = 0;
        this.startSrc(token, src);
        if (this.paused) { this.paused = false; this.pause(true); } // a line that begins while paused waits too
      } else {
        // No recording yet: read time at about 2.6 words a second, plus a breath
        const words = text.split(/\s+/).length;
        token.fake = true; token.left = token.total = (Math.max(2.2, words / 2.6) + 0.4) / this.speed;
      }
    });
    if (this.radio[id] && this.chains?.[this.radio[id]]) this.chains[this.radio[id]].hiss.gain.value = 0;
    if (this.radio[id] === 'nasa' && this.cur === token) this.beep(0, 2475);
    if (this.cur === token) { this.cur = null; this.G.ui.subtitle(''); this.level = 0; this.G.events.emit('narrating', { id, on: false }); }
    await new Promise((ok) => setTimeout(ok, (this.G.ff ? 100 : 350) / this.speed)); // a little pause between lines
  }

  // A crackly radio (or 1960s TV) voice: the band squeezed thin, a little grit and hiss
  radioChain(kind) {
    if (!kind) return null;
    const ctx = this.G.audio.ctx;
    if (!this.chains) this.chains = {};
    if (this.chains[kind]) return this.chains[kind];
    const tv = kind === 'tv';
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = tv ? 220 : 380;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = tv ? 4200 : 2900;
    const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1500; pk.gain.value = 5; pk.Q.value = 0.8;
    const ws = ctx.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * (tv ? 1.4 : 2.6)) / Math.tanh(tv ? 1.4 : 2.6); } ws.curve = curve;
    const out = ctx.createGain(); out.gain.value = tv ? 1.1 : 1.25;
    hp.connect(pk); pk.connect(ws); ws.connect(lp); lp.connect(out); out.connect(this.G.audio.voiceBus);
    // a soft hiss under it while anyone's on the radio
    const n = ctx.createBufferSource(); const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2200; nf.Q.value = 0.6;
    const ng = ctx.createGain(); ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(this.G.audio.voiceBus); n.start();
    this.chains[kind] = hp; hp.hiss = ng;
    return hp;
  }
  // The Apollo "Quindar" beeps that open (2525 Hz) and close (2475 Hz) a radio call
  beep(delay = 0, f = 2525) {
    const ctx = this.G.audio.ctx; if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f;
    const t = ctx.currentTime + delay; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.01); g.gain.setValueAtTime(0.05, t + 0.24); g.gain.linearRampToValueAtTime(0, t + 0.25);
    o.connect(g); g.connect(this.G.audio.voiceBus); o.start(t); o.stop(t + 0.3);
  }

  startSrc(c, src) {
    const ctx = this.G.audio.ctx;
    src.onended = () => { if (this.cur === c && !c.paused) c.done(); };
    src.start(0, c.offset); c.src = src; c.startT = ctx.currentTime;
  }

  // Pause (A or X button): the voice stops where it is and carries on from there
  pause(on) {
    const c = this.cur; this.paused = on;
    if (!c || c.fake || !c.src || c.paused === on) return;
    const ctx = this.G.audio.ctx;
    if (on) { c.paused = true; c.offset += ctx.currentTime - c.startT; try { c.src.stop(); } catch (e) { /* ignore */ } }
    else {
      c.paused = false;
      const src = ctx.createBufferSource(); src.buffer = c.buf; src.connect(c.an);
      this.startSrc(c, src);
    }
  }

  stop() {
    const c = this.cur; if (!c) return;
    this.cur = null;
    try { c.src?.stop(); } catch (e) { /* already stopped */ }
    this.G.ui.subtitle(''); this.level = 0;
    c.done?.();
  }

  // How far through the current line we are, 0..1 (1 when nothing is being said). Chapters use
  // it to time what happens on screen to the words (see D.cue in chapters.js).
  progress() {
    const c = this.cur; if (!c || !c.done) return c ? 0 : 1;
    if (c.fake) return c.total ? 1 - c.left / c.total : 0;
    if (!c.buf) return 0;
    const el = c.offset + (c.paused || !c.src ? 0 : this.G.audio.ctx.currentTime - c.startT);
    return Math.min(1, el / c.buf.duration);
  }

  // Testing: skip the line being said (N key on desktop with ?debug)
  skip() { const c = this.cur; if (!c) return; if (c.fake) c.left = 0; else if (c.paused) c.done(); else try { c.src?.stop(); } catch (e) { /* ignore */ } }

  update(dt) {
    const c = this.cur;
    if (!c || this.paused) { this.level *= Math.exp(-dt * 8); return; }
    // fast forward (pause menu): each line is cut short once its subtitle has been up a moment
    if (this.G.ff && c.done) { c.ffT = (c.ffT || 0) + dt; if (c.ffT > 1.6) { this.skip(); return; } }
    if (c.fake && c.done) {
      c.left -= dt;
      // A gentle made-up "talking" rhythm so the guide still pulses with placeholder lines
      this.level = 0.35 + 0.25 * Math.sin(this.G.t * 9) * Math.sin(this.G.t * 3.3);
      if (c.left <= 0) c.done();
    } else if (c.an) {
      c.an.getFloatTimeDomainData(c.data);
      let e = 0; for (let i = 0; i < c.data.length; i += 2) e += c.data[i] * c.data[i];
      const lv = Math.min(1, Math.sqrt(e / (c.data.length / 2)) * 6);
      this.level = Math.max(lv, this.level * Math.exp(-dt * 10));
    }
    // Someone other than Astra is talking: they get the glow, Astra stays quiet
    if (c.speaker) { this.otherLevel = this.level; this.level = 0; } else this.otherLevel *= Math.exp(-dt * 8);
  }
}
