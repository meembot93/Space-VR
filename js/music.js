// Music. Each chapter's music plays ONCE, at that chapter's big moment (the reveal, or just as
// Astra makes the main point), then fades away. The rest of the chapter has only the quiet
// soundscape (fire, wind, sea: js/soundscape.js). MOMENTS below says where each chapter's music lands.
// If sounds/music/index.json lists a file for the chapter, e.g. { "ch9": "music_ch9.mp3" }, that file
// plays once, start to end. With no file, a soft generated score plays for about 50 seconds instead:
// slow warm chords and a few twinkling notes, made in WebAudio (no samples, nothing to license).
// The music dips a little while Astra is talking so her words stay clear.
import { LINES } from './script.js';
import { retry, fetchOk } from './util.js';
const DIR = new URL('../sounds/music/', import.meta.url).href;

// Where each chapter's music starts. `line`: when Astra says that line, `at`: optionally wait until
// she reaches that word or phrase (or a fraction, 0.5 = halfway). `when`: or start when the chapter's
// state says so (for moments with no narration, like a launch). `file`: play this file instead of
// the one sounds/music/index.json lists for the chapter.
const MOMENTS = {
  ch1: { line: 'ch1_04' },                                  // "Look up": the Milky Way and thousands of stars
  ch2: { line: 'ch2_08' },                                  // the midsummer sunbeam shines into the circle
  ch3: { line: 'ch3_06' },                                  // "There! Sirius is back."
  ch4: { line: 'ch4_09' },                                  // the eclipsed Moon glows red
  ch5: { line: 'ch5_12' },                                  // Eratosthenes was right: up to space to see the round Earth
  ch6: { line: 'ch6_05' },                                  // "But look closer": the hidden gears, then the machine builds itself
  ch7: { line: 'ch7_04' },                                  // Ptolemy's universe: the crystal spheres spin around Earth
  ch8: { line: 'ch8_04', at: 'put it in the middle' },      // Copernicus puts the Sun in the middle
  ch9: { line: 'ch9_01', at: 'and stops' },                 // Tycho sees the new star
  ch10: { line: 'ch10_05', at: 'he found it' },             // Kepler finds the ellipse
  // hold: keeps playing (looping the track if it runs out) right through to the end of the chapter,
  // turned well down while anyone is talking (Meem: these moments are too epic to stop)
  ch11: { when: (ch) => ch.s?.phase === 'moon' && ch.s?.scope === 1, hold: true }, // the moment you look through the telescope at the Moon (Meem's model moment)
  ch12: { line: 'ch12_03', at: 'Something must be pulling', hold: true },   // Newton puts it together: something pulls the apple down
  ch13: { line: 'ch13_01', at: 'how do you get there' },  // right at the start, dreaming of space (Meem's pick); none for Goddard or the V-2
  ch14: { when: (ch) => ch.s?.phase === 'liftoff', vol: 0.95, hold: true }, // the instant the countdown ends and the rocket lifts off (Meem's pick), on to the end
  // Era 3 (sounds/music: Claude made these with ElevenLabs Music, plan in /music/era3/ERA3_MUSIC_PLAN.md)
  // (a list = more than one moment in a chapter, in story order; `line` can be a list of ids when
  //  Kids and Adults hear different lines.) Laika is lost: a quiet lament; then the chapter's own theme
  ch15: [{ line: ['ch15_08', 'ch15_09'], at: 0.35, file: 'music_ch15_laika.mp3', vol: 0.6 }, { line: 'ch15_16' }],
  ch16: [{ line: 'ch16_12', at: 0.05, file: 'music_ch16_launch.mp3', vol: 0.5 }, { line: 'ch16_13', hold: true }],
  ch17: [{ line: 'ch17_05', at: 0.02, file: 'music_ch17_shepard.mp3', vol: 0.5 }, { line: 'ch17_15', at: 0.55, file: 'music_ch17_glenn.mp3', vol: 0.55 }, { line: 'ch17_17' }, { line: 'ch17_22', at: 0.72, file: 'music_ch17_parade.mp3', vol: 0.55 }],
  ch18: { line: 'ch18_11' },
  ch19: [{ line: ['ch19_02', 'ch19_03'], at: 0.02, file: 'music_ch19_kennedy.mp3', vol: 0.5 },   // the flag at half staff for President Kennedy: a lone trumpet
    { line: 'ch19_10', at: 0.02, file: 'music_ch19_launch.mp3', vol: 0.5 }, { line: 'ch19_12' }],
  ch20: [{ line: ['ch20_05', 'ch20_06'], at: 0.02, file: 'music_ch19_kennedy.mp3', vol: 0.5 },   // Launch Complex 34, three lights for Grissom, White and Chaffee: the same lone trumpet
    { line: 'ch20_08', at: 0.25, file: 'music_ch20_komarov.mp3', vol: 0.5 },   // Komarov at the Kremlin wall: a cello lament
    { line: 'ch20_11', hold: true }],
  ch21: [{ line: 'ch21_03', at: 0.8, file: 'music_ch21_launch.mp3', vol: 0.5 }, { line: 'ch21_10', hold: true }],
  ch22: { line: 'ch22_09' },
  ch23: { line: 'ch23_07', hold: true },
  ch24: { line: 'ch24_04' },
  ch25: { line: 'ch25_02' },
  ch26: { line: 'ch26_16', hold: true },
  ch27: { line: 'ch27_06', hold: true },
  ch28: { line: 'ch28_05' },
  ch29: { line: 'ch29_05', hold: true },
  ch30: [{ line: 'ch30_04', at: 0.25, file: 'music_ch30_launch.mp3', vol: 0.5 }, { line: 'ch30_06' }],
  ch31: { line: 'ch31_10', hold: true },
  ch32: { line: 'ch32_07' },
  ch33: { line: 'ch33_03', hold: true },
  ch34: { line: 'ch34_15', hold: true },
  // (the finale's own track, key "ch35_finale" in sounds/music/index.json, starts with line ch35_17; `optional`: until
  // that file exists the docking music just plays on. Its landmarks: FINALE_CUE in js/chapters/era3_handshake.js)
  ch35: [{ line: 'ch35_04', at: 0.45, file: 'music_ch35_launch.mp3', vol: 0.5 }, { line: 'ch35_08', hold: true }, { line: 'ch35_17', key: 'ch35_finale', vol: 0.75, optional: true }],
};
const SCORE_SECS = 50; // how long the generated score plays at a moment (when there's no music file)

// Each chapter has its own mood: chords (semitones from A3), how many seconds each chord lasts,
// high twinkling notes, a low drone, and a lead voice that plays a few slow notes from `scale`:
//   flute (breathy, Ch1), reed (Egypt and Babylon), lyre (plucked, Greece), none.
const N = (semi) => 220 * Math.pow(2, semi / 12); // semitones from A3
const MOODS = {
  dawn: { chords: [[-9, -2, 3, 7], [-7, 0, 5, 9], [-12, -5, 0, 4], [-10, -3, 2, 5]], tempo: 9, twinkle: [12, 14, 16, 19, 21, 24], drone: -21 },
  // Ch1: a cold, starry Ice Age night by the fire; a bone flute far off
  ch1: { chords: [[-7, 0, 3, 7], [-9, -2, 3, 8], [-12, -5, 0, 3], [-10, -3, 2, 5]], tempo: 11, twinkle: [15, 17, 19, 22, 24, 27], drone: -19, lead: 'flute', scale: [3, 5, 7, 10, 12, 15] },
  // Ch2: Stonehenge before sunrise, warm and hopeful
  ch2: { chords: [[-9, -2, 3, 7], [-7, 0, 5, 9], [-12, -5, 0, 4], [-10, -3, 2, 5]], tempo: 9, twinkle: [12, 14, 16, 19, 21, 24], drone: -21 },
  // Ch3: Egypt, an old desert scale (with a step and a half in it), a reed pipe
  ch3: { chords: [[-5, 2, 7], [-4, 3, 7], [-5, 0, 4, 7], [-7, 0, 3]], tempo: 10, twinkle: [12, 13, 16, 17, 19, 24], drone: -17, lead: 'reed', scale: [7, 8, 11, 12, 14, 15, 19] },
  // Ch4: Babylon at night, deep and patient
  ch4: { chords: [[-12, -5, 0, 3], [-10, -3, 2, 5], [-14, -7, -2, 3], [-12, -5, 0, 5]], tempo: 12, twinkle: [12, 15, 17, 19, 24], drone: -24, lead: 'reed', scale: [0, 2, 3, 5, 7, 8, 12] },
  // Ch5: Greece, a plucked lyre over soft chords
  ch5: { chords: [[-7, 0, 3, 7], [-5, 2, 5, 9], [-9, -2, 3, 7], [-10, -3, 2, 5]], tempo: 9, twinkle: [12, 14, 15, 19, 21], drone: -19, lead: 'lyre', scale: [0, 2, 3, 5, 7, 9, 10, 12] },
  // Ch6: the sea and the bronze machine, glinting
  ch6: { chords: [[-12, -5, 0, 4, 6], [-10, -3, 2, 6], [-8, -1, 4, 7], [-12, -5, 2, 7]], tempo: 9, twinkle: [16, 18, 19, 23, 24, 28], drone: -24, lead: 'lyre', scale: [4, 6, 7, 11, 12, 14, 16] },
  // Ch7: Ptolemy's great spinning sky, the finale
  ch10: { chords: [[-12, -5, 0, 3, 7], [-9, -2, 3, 7], [-7, 0, 3, 8], [-5, 2, 7, 10]], tempo: 9, twinkle: [12, 15, 19, 22, 24], drone: -24, lead: 'lyre', scale: [0, 2, 3, 5, 7, 8, 10, 12] },
  // Era 2 Ch4: Venice and Padua, a bright lute-like pluck over warm major chords
  ch11: { chords: [[-12, -5, 0, 4, 7], [-7, 0, 4, 9], [-10, -3, 2, 5, 9], [-5, 2, 7, 11]], tempo: 10, twinkle: [12, 16, 19, 23, 24, 28], drone: -24, lead: 'lyre', scale: [0, 2, 4, 5, 7, 9, 11, 12] },
  ch12: { chords: [[-12, -5, 0, 4, 7], [-7, 0, 4, 9], [-10, -3, 2, 5, 9], [-5, 2, 7, 11]], tempo: 10, twinkle: [12, 16, 19, 21, 24], drone: -24, lead: 'flute', scale: [0, 2, 4, 7, 9, 12] },
  ch9: { chords: [[-12, -5, 0, 4, 7], [-10, -3, 2, 5, 9], [-7, 0, 4, 7, 12], [-5, 2, 5, 9, 11]], tempo: 12, twinkle: [12, 16, 19, 23, 24, 28], drone: -24, lead: 'flute', scale: [0, 2, 4, 5, 7, 9, 11, 12] },
  ch8: { chords: [[-12, -5, 0, 3, 7], [-8, -1, 3, 8], [-10, -3, 2, 5], [-7, 0, 5, 10]], tempo: 11, twinkle: [12, 15, 19, 22, 24, 27], drone: -24, lead: 'reed', scale: [0, 2, 3, 5, 7, 8, 10, 12] },
  // Era 2 Ch6: the rocket dreamers: snow and lamplight, a hopeful lift, a darker turn
  ch13: { chords: [[-12, -5, 0, 3, 7], [-10, -3, 2, 5, 9], [-8, -1, 3, 7], [-7, 0, 5, 9, 12]], tempo: 10, twinkle: [12, 15, 19, 22, 24, 27], drone: -24, lead: 'flute', scale: [0, 2, 3, 5, 7, 8, 10, 12] },
  ch7: { chords: [[-12, -5, 0, 4, 7], [-7, 0, 4, 9], [-9, -2, 3, 7], [-5, 2, 7, 11]], tempo: 10, twinkle: [12, 16, 19, 23, 24, 28], drone: -24, lead: 'lyre', scale: [0, 4, 7, 9, 11, 12, 16] },
  // Era 2, Ch7: Sputnik, a cold desert night at the launch pad, then space (Meem's track plays if it's listed)
  ch14: { chords: [[-12, -5, 0, 3, 7], [-10, -3, 2, 5, 9], [-8, -1, 3, 7], [-5, 2, 7, 10, 14]], tempo: 10, twinkle: [12, 15, 19, 22, 24, 27], drone: -24, lead: 'flute', scale: [0, 3, 5, 7, 10, 12, 15] },
};

export class Music {
  constructor(G) {
    this.G = G; this.files = {}; this.cur = null; this.duck = 1;
    this.ready = retry(() => fetchOk(DIR + 'index.json', { cache: 'no-cache' }).then((r) => r.json()), 7, 'music list').then((j) => { this.files = j || {}; }).catch((e) => console.error('Music list failed', e));
    // Note the moment's line the instant the story asks for it, so the music still starts even if
    // the line is skipped or cut short before a frame sees it playing
    G.events.on('say', ({ id }) => { if (this.armed && [].concat(this.armed.line).includes(id)) this.armed.seen = true; });
  }

  // A chapter starts: no music yet, just get ready for its moment
  play(name) {
    this.stop(3);
    this.queue = [].concat(MOMENTS[name] || []).map((m) => ({ name, ...m }));   // a chapter's moments, in order
    this.armed = this.queue.shift() || null;
    const a = this.armed;
    if (a && this.G.audio.ctx) this.ready.then(() => { const f = a.file || this.files[name]; if (f) this.preload(f); });
  }

  // The moment: play the chapter's music once
  async moment(name, vol = 0.55, file = null, hold = false, then = null) {
    const A = this.G.audio; if (!A.ctx) return;
    this.stop(1.5);
    await this.ready;
    const ctx = A.ctx, out = ctx.createGain(); out.gain.value = 0.0001; out.connect(A.master);
    const cur = this.cur = { out, vol, nodes: [], name, t0: this.G.t + 3, hold };
    file ||= this.files[name];
    if (file) {
      const buf = await this.preload(file);
      if (this.cur !== cur) return;
      if (buf) {
        out.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 1);
        // hold: loop it to the end of the chapter, or (with `then`) carry on into that track, looped
        // (a long track, made to run to the end, just plays out; only a short one loops)
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = !!hold && !then && buf.duration < 90; src.connect(out); src.start();
        cur.nodes.push(src); cur.end = this.G.t + buf.duration; cur.endA = ctx.currentTime + buf.duration;   // (endA: by the sound's own clock, which is what the ear hears)
        if (hold && then) this.preload(then);
        src.onended = async () => {
          if (this.cur !== cur) return;
          const nb = hold && then ? await this.preload(then) : null;
          if (nb && this.cur === cur) { const s2 = ctx.createBufferSource(); s2.buffer = nb; s2.loop = true; s2.connect(out); s2.start(); cur.nodes.push(s2); return; }
          this.cur = null; out.disconnect();
        };
        return;
      }
      console.warn('Music file failed, using the generated score');
    }
    out.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 3);
    cur.end = this.G.t + SCORE_SECS;
    this.score(cur, MOODS[name] || MOODS.dawn);
    this.swell(16);
    cur.fadeTimer = setTimeout(() => { if (this.cur === cur) this.stop(8); }, (SCORE_SECS - 8) * 1000);
  }

  // The generated score: a low drone, one chord every `tempo` seconds gently overlapping, a few
  // sparkles high above, and now and then a short phrase on the chapter's lead voice
  score(cur, m) {
    const ctx = this.G.audio.ctx, lp = cur.lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(cur.out);
    cur.m = m;
    // the drone: two soft sines a fifth apart, breathing slowly
    for (const [semi, g0] of [[m.drone ?? -21, 0.05], [(m.drone ?? -21) + 7, 0.025]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = N(semi);
      const g = ctx.createGain(); g.gain.value = g0;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.05; const lg = ctx.createGain(); lg.gain.value = g0 * 0.5;
      lfo.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(lp); o.start(); lfo.start(); cur.nodes.push(o, lfo);
    }
    let i = 0;
    const chord = () => {
      if (this.cur !== cur) return;
      this.chord(cur, m.chords[i++ % m.chords.length], 0.05, m.tempo);
      // two or three soft bell-like notes high above
      const t = ctx.currentTime;
      for (let k = 0; k < 2 + (i % 2); k++) this.bellNote(cur, t + 1 + Math.random() * (m.tempo - 2), N(m.twinkle[Math.floor(Math.random() * m.twinkle.length)]), 0.035);
      // every other chord, a short phrase on the lead voice
      if (m.lead && i % 2 === 0) {
        let tt = t + 1.5 + Math.random() * 2, k = Math.floor(Math.random() * m.scale.length);
        for (let j = 0, n = 3 + Math.floor(Math.random() * 3); j < n; j++) {
          k = Math.max(0, Math.min(m.scale.length - 1, k + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2))));
          const len = m.lead === 'lyre' ? 0.6 + Math.random() * 0.5 : 0.9 + Math.random() * 1.1;
          this.lead(cur, m.lead, tt, N(m.scale[k]), len); tt += len * (m.lead === 'lyre' ? 0.8 : 1);
        }
      }
      cur.timer = setTimeout(chord, m.tempo * 1000);
    };
    chord();
  }

  chord(cur, notes, peak, tempo) {
    const ctx = this.G.audio.ctx, t = ctx.currentTime, len = tempo * 1.6;
    for (const n of notes) for (const det of [-3, 3]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = N(n); o.detune.value = det;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + tempo * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(cur.lp); o.start(t); o.stop(t + len + 0.1);
    }
  }

  bellNote(cur, tt, f, peak) {
    const ctx = this.G.audio.ctx, o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(peak, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + 2.5);
    o.connect(g); g.connect(cur.out); o.start(tt); o.stop(tt + 2.6);
  }

  // One note on the lead voice
  lead(cur, kind, t, f, len) {
    const ctx = this.G.audio.ctx, A = this.G.audio, g = ctx.createGain(); g.connect(cur.lp);
    if (kind === 'lyre') {
      // plucked: bright at first, fading fast, with an octave shimmer
      for (const [mul, p] of [[1, 0.06], [2, 0.02], [3, 0.008]]) {
        const o = ctx.createOscillator(); o.type = mul === 1 ? 'triangle' : 'sine'; o.frequency.value = f * mul;
        const gg = ctx.createGain(); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(p, t + 0.005); gg.gain.exponentialRampToValueAtTime(0.0001, t + len * 2.2);
        o.connect(gg); gg.connect(g); o.start(t); o.stop(t + len * 2.3);
      }
      return;
    }
    // flute or reed: a held note that swells and fades, with a little vibrato
    const o = ctx.createOscillator(); o.type = kind === 'reed' ? 'sawtooth' : 'sine'; o.frequency.value = f;
    const vib = ctx.createOscillator(); vib.frequency.value = 5; const vg = ctx.createGain(); vg.gain.value = f * 0.006; vib.connect(vg); vg.connect(o.frequency);
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = kind === 'reed' ? f * 3 : f * 2; fl.Q.value = kind === 'reed' ? 4 : 0.7;
    const peak = kind === 'reed' ? 0.03 : 0.045;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + len * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(fl); fl.connect(g); o.start(t); vib.start(t); o.stop(t + len + 0.05); vib.stop(t + len + 0.05);
    if (kind === 'flute' && A.noiseBuf) {
      // the breath in a bone flute
      const nz = ctx.createBufferSource(); nz.buffer = A.noiseBuf; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 3;
      const ng = ctx.createGain(); ng.gain.value = 0.25; nz.connect(nf); nf.connect(ng); ng.connect(g); nz.start(t, Math.random()); nz.stop(t + len);
    }
  }

  // A big moment: the music rises for `secs` and a bright chord blooms
  swell(secs = 14) {
    const c = this.cur; if (!c || !this.G.audio.ctx) return;
    this.swellUntil = this.G.t + secs;
    if (c.m) {
      const top = c.m.chords[0].map((n) => n + 12);
      this.chord(c, [...c.m.chords[0], ...top], 0.04, secs * 0.45);
      for (let k = 0; k < 5; k++) this.bellNote(c, this.G.audio.ctx.currentTime + 0.5 + k * 0.35, N(c.m.twinkle[k % c.m.twinkle.length] + 12), 0.03);
    }
    if (c.lp) { const t = this.G.audio.ctx.currentTime; c.lp.frequency.setTargetAtTime(3200, t, 2); c.lp.frequency.setTargetAtTime(1400, t + secs * 0.7, 3); }
  }

  // A one-off piece of music over the top (a launch, a fanfare): the loop fades right down, `file`
  // (in sounds/music/) plays once at `vol`, then the loop comes back. Call preload(file) earlier so it
  // starts exactly on time. Resolves when it starts playing (false if it couldn't).
  async preload(file) {
    const A = this.G.audio; if (!A.ctx) return null;
    this.bufs ||= {};
    this.bufs[file] ||= retry(() => fetchOk(DIR + file).then((r) => r.arrayBuffer()).then((ab) => new Promise((ok, fail) => A.ctx.decodeAudioData(ab, ok, fail))), 5, file).catch((e) => { console.error('Music file failed', file, e); delete this.bufs[file]; return null; });
    return this.bufs[file];
  }
  async sting(file, vol = 0.8, { duck = 0.08, fade = 1.5 } = {}) {
    const A = this.G.audio; if (!A.ctx) return false;
    const buf = await this.preload(file); if (!buf) return false;
    this.stopSting(0.3);
    const ctx = A.ctx, out = ctx.createGain(), t = ctx.currentTime;
    out.gain.setValueAtTime(vol, t); out.connect(A.master);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(out); src.start(t);
    const S = this.stingCur = { src, out, duck, fade, until: this.G.t + buf.duration, untilA: t + buf.duration };
    src.onended = () => { if (this.stingCur === S) this.stingCur = null; out.disconnect(); };
    return true;
  }
  stopSting(fade = 1.5) {
    const S = this.stingCur; if (!S) return; this.stingCur = null;
    const t = this.G.audio.ctx.currentTime;
    S.out.gain.cancelScheduledValues(t); S.out.gain.setValueAtTime(Math.max(0.0001, S.out.gain.value), t); S.out.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    try { S.src.stop(t + fade + 0.05); } catch (e) { /* done */ }
  }

  stop(fade = 2) {
    if (this.stingCur) this.stopSting(fade);
    const c = this.cur; if (!c) return; this.cur = null;
    clearTimeout(c.timer); clearTimeout(c.fadeTimer);
    const ctx = this.G.audio.ctx, t = ctx.currentTime;
    c.out.gain.cancelScheduledValues(t); c.out.gain.setValueAtTime(Math.max(0.0001, c.out.gain.value), t); c.out.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    setTimeout(() => { for (const n of c.nodes) try { n.stop(); } catch (e) { /* done */ } try { c.out.disconnect(); } catch (e) { /* done */ } }, fade * 1000 + 200);
  }

  // Wait for the chapter's moment; dip a little under Astra's voice; quieter while paused
  update(dt) {
    const a = this.armed, G = this.G;
    if (a && G.audio.ctx) {
      const c = G.narration.cur;
      let go = false;
      if (a.when) { const ch = G.director?.chapter; go = !!ch && !!a.when(ch); }
      else if (c && [].concat(a.line).includes(c.id)) {
        a.seen = true;
        let f = a.at ?? 0;
        if (typeof f === 'string') { const txt = LINES[c.id] || ''; const i = txt.indexOf(f); f = i < 0 ? 0 : i / Math.max(1, txt.length); }
        go = G.narration.progress() >= f;
      } else go = !!a.seen; // the line ended early (skipped): start now anyway
      if (go) { this.armed = this.queue?.shift() || null; const mf = a.file || (a.key ? this.files[a.key] : null); if (!a.optional || mf) this.moment(a.name, a.vol, mf, a.hold, a.then); if (this.armed) { const f = this.armed.file || this.files[this.armed.key || this.armed.name]; if (f) this.preload(f); } }
    }
    const c = this.cur; if (!c || !G.audio.ctx) return;
    const S = this.stingCur, talking = S ? S.duck : G.narration.cur ? (c.hold ? 0.35 : 0.7) : 1;
    this.duck += (talking - this.duck) * Math.min(1, dt * (S ? 1.5 / S.fade : 2));
    if (c.out.gain.value > 0.01 && G.t > c.t0) c.out.gain.setTargetAtTime(c.vol * this.duck * (G.paused ? 0.35 : 1), G.audio.ctx.currentTime, 0.3);
  }
}
