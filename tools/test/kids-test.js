// Kids mode (the default) is hands-free: run each built chapter in the headset emulator without
// touching anything, and check it plays through to the end with no "do this" hints.   node kids-test.js [n ...]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
const CHAPTERS = process.argv.slice(2).map(Number);
const seenOnce = {};   // FLAKY=2: the first two tries at every model, sound and list fail (like a headset's Wi-Fi dropping out)
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failures++; };
// hints that only name what's happening (season names) are fine; anything asking you to act is not
const ASKS = /\b(walk|touch|click|point|turn|pull|grab|ring|hold|press|look|follow|lift|stick|trigger|grip)\b/i;
(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } if (process.env.FLAKY && /\.(glb|mp3|json)$/.test(p) && (seenOnce[p] = (seenOnce[p] || 0) + 1) <= Number(process.env.FLAKY)) { req.socket.destroy(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(0, () => ok(s)); });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const list = CHAPTERS.length ? CHAPTERS : (await (async () => { const src = fs.readFileSync(path.join(ROOT, 'js/chapters.js'), 'utf8'); return [...src.matchAll(/\{ n: (\d+),[^\n]*ready: true/g)].map((m) => Number(m[1])); })());
  for (const n of list) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript({ path: require.resolve('iwer/build/iwer.min.js') });
    await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xr = d; });
    await page.goto(`http://localhost:${srv.address().port}/index.html?fast&chapter=${n}${process.env.STEP ? '&step=' + process.env.STEP : ''}`);
    await page.waitForFunction(() => !document.getElementById('vrBtn').disabled, null, { timeout: 20000 });
    await page.click('#vrBtn');
    await page.waitForFunction(() => window.G?.mode === 'vr' && G.director.running, null, { timeout: 90000 });
    const t0 = Date.now();
    await page.evaluate(() => {
      window.__hints = []; const sh = G.ui.showHint.bind(G.ui);
      G.ui.showHint = (t, s) => { if (t) __hints.push(t); return sh(t, s); };
      window.__skip = setInterval(() => G.narration.skip(), 200);
      if (new URLSearchParams(location.search).has('step')) setInterval(() => { if (G.sky?.starField) G.sky.starField.detail = 0.15; }, 500);   // (STEP runs: thin the star dust too, it is not what is being tested)
      window.__ended = false; G.events.on('chapterEnd', () => { window.__ended = true; });
      window.__music = []; const mo = G.music.moment.bind(G.music);
      G.music.moment = (name, ...rest) => { if (name.startsWith('ch')) __music.push(`${name} during ${G.narration.cur?.id || G.director.chapter?.s?.phase}`); return mo(name, ...rest); };
    });
    // Meem's rule: no block figures, ever. Everyone in the chapter has their real model as it begins.
    const blocks = await page.evaluate(() => { const out = []; G.scene.traverse((o) => { const P = o.userData.person; if (!P) return; if (P.animal ? !P.body.children.length : P.placeholder) out.push(P.who || P.name || '?'); }); return out; });
    check(blocks.length === 0, `Chapter ${n}: every person and animal has a real model when it begins${blocks.length ? ' (missing: ' + blocks.join(', ') + ')' : ''}`);
    const kids = await page.evaluate(() => G.kids);
    // Meem's rule: Wernher von Braun is at the Sputnik launch and in the final circle, in his own model
    if (n === 14) {
      const vb = await page.evaluate(() => { const c = G.director.chapter; return { crowd: !!c.crowd?.some((P) => P.name === 'von_braun'), ring: !!c.ringEchoes?.some((E) => E.vb) }; });
      check(vb.crowd && vb.ring, `Chapter 14: von Braun in the launch crowd (${vb.crowd}) and the final circle (${vb.ring})`);
      // and everyone is treated the same: each launch-crowd person also stands in the final circle
      const miss = await page.evaluate(() => { const c = G.director.chapter, ring = new Set(c.ringEchoes.map((E) => E.who)); return c.crowd.map((P) => P.name).filter((n) => !ring.has(n)); });
      check(miss.length === 0, `Chapter 14: everyone at the launch is in the final circle${miss.length ? ' (missing: ' + miss.join(', ') + ')' : ''}`);
    }
    // SHOTS=<folder>: a picture from the player's seat every SHOT_EVERY ms (default 2500), named by chapter, order and scene
    let shooting = !!process.env.SHOTS, seq = 0;
    const shooter = (async () => {
      if (!shooting) return; fs.mkdirSync(process.env.SHOTS, { recursive: true });
      while (shooting) {
        await new Promise((r) => setTimeout(r, Number(process.env.SHOT_EVERY) || 2500)); if (!shooting) break;
        try { const sc = await page.evaluate(() => G.director.chapter?.s?.scene || 'x'); await page.screenshot({ path: path.join(process.env.SHOTS, `${n}_${String(++seq).padStart(2, '0')}_${sc}.jpg`), type: 'jpeg', quality: 80 }); } catch (e) { break; }
      }
    })();
    const ok = await page.waitForFunction(() => window.__ended, null, { timeout: 1200000, polling: 250 }).then(() => true, () => false);
    shooting = false; await shooter;
    const r = await page.evaluate(() => ({ hints: __hints, phase: G.director.chapter?.s?.phase, music: __music }));
    const asks = r.hints.filter((h) => ASKS.test(h));
    check(kids && ok, `Chapter ${n} plays to the end by itself in Kids mode (${Math.round((Date.now() - t0) / 1000)} s${ok ? '' : ', stuck at ' + r.phase})`);
    check(asks.length === 0, `Chapter ${n} never asks the player to do anything${asks.length ? ': ' + asks.join(' | ') : ''}`);
    check(r.music.length === ({ 15: 2, 16: 2, 17: 4, 19: 3, 20: 3, 21: 2, 30: 2, 35: 2 }[n] || 1), `Chapter ${n}: music plays once at each of its moments (ch15 has two: Laika's lament, then the homecoming; ch17 four: Shepard, Glenn's launch, the fireflies, the parade; ch19 three: the flag at half staff, the launch, the meeting; ch20 three: the Apollo 1 tribute, the lament for Komarov, then Apollo 4; ch16, 21, 30 and 35 two: the launch, then the main moment) (${r.music.join(', ') || 'never'})`);
    check(errors.length === 0, `Chapter ${n}: no errors in the page${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
    await page.close();
  }
  await browser.close(); srv.close();
  console.log(failures ? `${failures} check(s) failed` : 'All checks passed');
  process.exit(failures ? 1 : 0);
})();
