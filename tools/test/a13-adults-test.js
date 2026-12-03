// Apollo 13, Adults, in the headset emulator:
//   chapter 32: you fly Aquarius with the right stick until the Sun sits in the sight (it drifts when you let go);
//   chapter 33: you grip the first loose part and carry it to the canister, and touch the others on.
//   node a13-adults-test.js [32] [33]
const http = require('http'), fs = require('fs'), path = require('path');
const { launch } = require('./launch');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
const WHICH = process.argv.slice(2).map(Number);
let failures = 0;
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failures++; };
(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(0, () => ok(s)); });
  const browser = await launch(['--autoplay-policy=no-user-gesture-required']);
  const open = async (n) => {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push(e.message));
    await page.addInitScript({ path: require.resolve('iwer/build/iwer.min.js') });
    await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xr = d; });
    // (not ?fast: fast mode flies and builds by itself. The narration is skipped instead.)
    await page.goto(`http://localhost:${srv.address().port}/index.html?rating=adults&chapter=${n}&step=0.25`);
    await page.waitForFunction(() => !document.getElementById('vrBtn').disabled, null, { timeout: 300000 });
    await page.click('#vrBtn', { timeout: 240000 });
    await page.waitForFunction(() => window.G?.mode === 'vr' && G.director.running, null, { timeout: 300000 });
    check(await page.evaluate(() => !G.kids), `chapter ${n}: Adults mode`);
    await page.evaluate(() => { window.__hints = []; const sh = G.ui.showHint.bind(G.ui); G.ui.showHint = (t, s) => { if (t) __hints.push(t); return sh(t, s); }; window.__skip = setInterval(() => G.narration.skip(), 200);
      setInterval(() => { if (G.sky?.starField) G.sky.starField.detail = 0.15; }, 500); window.__ended = false; G.events.on('chapterEnd', () => { window.__ended = true; }); });
    return page;
  };
  // (waits are in the game's own seconds: a software-rendered frame can take a real second)
  const gw = async (page, sec) => { const t0 = await page.evaluate(() => G.t); await page.waitForFunction((t) => G.t >= t, t0 + sec, { timeout: 300000, polling: 50 }); };
  const shot = (page, name) => (process.env.SHOTS ? (fs.mkdirSync(process.env.SHOTS, { recursive: true }), page.screenshot({ path: path.join(process.env.SHOTS, name), type: 'jpeg', quality: 80 })) : null);

  if (!WHICH.length || WHICH.includes(32)) {
    const page = await open(32);
    await page.waitForFunction(() => G.director.chapter?.s.fly === 1, null, { timeout: 900000, polling: 200 });
    check(await page.evaluate(() => !G.director.chapter.auto), 'ch32: the Sun line-up is yours to fly');
    check(/stick/i.test(await page.evaluate(() => __hints.join(' | '))), 'ch32: the hint says how to fly');
    const off = () => page.evaluate(() => { const a = G.director.chapter.aim; return Math.hypot(a.x, a.y) * 180 / Math.PI; });
    const d0 = await off();
    check(d0 > 8, `ch32: the Sun starts well off the middle (${d0.toFixed(1)} degrees)`);
    await shot(page, '32_fly_start.jpg');
    // steer toward the Sun (in the page, every frame, as a thumb does) until it is 7 degrees off: it must come in, and
    // not in a blink; then let go: it must drift off again; then fly it all the way
    await page.evaluate(() => { window.__stopAt = 7; window.__steer = true; const ch = G.director.chapter;
      const step = () => { const a = ch.aim, d = Math.hypot(a.x, a.y) || 1, deg = d * 180 / Math.PI; if (window.__steer && deg < window.__stopAt) window.__steer = false;
        const k = window.__steer ? Math.min(1, 0.35 + d / 0.08) : 0; __xr.controllers.right.updateAxes('thumbstick', (a.x / d) * k, (-a.y / d) * k); };
      window.__stepI = setInterval(step, 30); window.__t0 = G.t; });
    await page.waitForFunction(() => !window.__steer, null, { timeout: 300000, polling: 50 });
    const d1 = await off(), took = await page.evaluate(() => G.t - window.__t0);
    check(d1 < d0 - 2, `ch32: steering toward the Sun brings it in (${d0.toFixed(1)} -> ${d1.toFixed(1)} degrees in ${took.toFixed(1)} s)`);
    check(took > 0.9, `ch32: it takes flying, not a flick (${took.toFixed(1)} s for ${(d0 - d1).toFixed(1)} degrees)`);
    check(await page.evaluate(() => G.director.chapter.mine === true), 'ch32: the game knows you are flying');
    await gw(page, 4);
    const d2 = await off();
    check(d2 > d1 + 0.3, `ch32: hands off, the Sun drifts away (${d1.toFixed(1)} -> ${d2.toFixed(1)} degrees)`);
    await shot(page, '32_fly_mid.jpg');
    const t0 = Date.now();
    await page.evaluate(() => { window.__stopAt = -1; window.__steer = true; });
    await page.waitForFunction(() => G.director.chapter.sunLocked, null, { timeout: 300000, polling: 100 }).catch(() => {});
    await page.evaluate(() => { window.__steer = false; clearInterval(window.__stepI); __xr.controllers.right.updateAxes('thumbstick', 0, 0); });
    check(await page.evaluate(() => !!G.director.chapter.sunLocked && !G.director.chapter.auto), `ch32: flown by hand until the Sun is in the sight (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    await shot(page, '32_fly_locked.jpg');
    check(await page.evaluate(() => !G.player.frozen), 'ch32: the sticks are yours again afterwards');
    await page.waitForFunction(() => window.__ended, null, { timeout: 600000, polling: 500 }).then(() => check(true, 'ch32: plays on to the end'), () => check(false, 'ch32: plays on to the end'));
    check(page.errors.length === 0, `ch32: no page errors${page.errors.length ? ': ' + page.errors.slice(0, 3).join(' | ') : ''}`);
    await page.close();
  }

  if (!WHICH.length || WHICH.includes(33)) {
    const page = await open(33);
    const setHand = (p) => page.evaluate((p) => { const V = G.camera.position.constructor; const l = G.player.dolly.worldToLocal(new V(...p)); __xr.controllers.right.position.set(l.x, l.y, l.z); }, p);
    const partAt = () => page.evaluate(() => { const ch = G.director.chapter, V = G.camera.position.constructor, p = ch.loose[ch.s.step - 1]; return p.h.getWorldPosition(new V()).toArray(); });
    for (let i = 1; i <= 4; i++) {
      await page.waitForFunction((i) => { const ch = G.director.chapter; return ch?.s.build && ch.s.step === i && ch.s.want === 'piece'; }, i, { timeout: 900000, polling: 100 });
      await gw(page, 0.7);
      if (i === 1) {
        check(/grip/i.test(await page.evaluate(() => __hints.join(' | '))), 'ch33: the hint says how to fit a part');
        await shot(page, '33_parts.jpg');
        // grip it and carry it to the canister
        await setHand(await partAt()); await gw(page, 0.5);
        await page.evaluate(() => __xr.controllers.right.updateButtonValue('squeeze', 1)); await gw(page, 0.6);
        check(await page.evaluate(() => !!G.director.chapter.loose[0].held), 'ch33: gripped the first part');
        await setHand(await page.evaluate(() => { const ch = G.director.chapter, V = G.camera.position.constructor; return ch.mbA.group.getWorldPosition(new V()).toArray(); }));
        await gw(page, 1);
        await page.evaluate(() => __xr.controllers.right.updateButtonValue('squeeze', 0));
      } else {
        // touch it: it goes on
        await setHand(await partAt()); await gw(page, 0.8);
      }
      const ok = await page.waitForFunction((i) => G.director.chapter.loose[i - 1].state === 2, i, { timeout: 120000, polling: 100 }).then(() => true, () => false);
      check(ok, `ch33: part ${i} fitted by your own hand`);
      await setHand([0.3, 1.0, 0.3]);
    }
    await shot(page, '33_built.jpg');
    await page.waitForFunction(() => G.director.chapter.s.work === 1, null, { timeout: 120000, polling: 200 }).then(() => check(true, 'ch33: the mailbox is switched in'), () => check(false, 'ch33: the mailbox is switched in'));
    await gw(page, 1.5); await shot(page, '33_working.jpg');
    await page.waitForFunction(() => window.__ended, null, { timeout: 600000, polling: 500 }).then(() => check(true, 'ch33: plays on to the end'), () => check(false, 'ch33: plays on to the end'));
    check(page.errors.length === 0, `ch33: no page errors${page.errors.length ? ': ' + page.errors.slice(0, 3).join(' | ') : ''}`);
    await page.close();
  }
  await browser.close(); srv.close();
  console.log(failures ? `${failures} FAILED` : 'ALL PASSED'); process.exit(failures ? 1 : 0);
})();
