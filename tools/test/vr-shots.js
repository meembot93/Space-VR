// Pictures through the headset (IWER emulator, in VR, hands where you ask): like scene-shots.js, but you
// are wearing the headset, so your gloves, suit arms and anything else that only shows in VR is there.
//   node vr-shots.js <n> <out dir> "<scene> <x> <z> <yaw deg> <pitch deg> [name] [js]" ...
//   HANDS="lx ly lz rx ry rz" (metres from the floor under you, -z ahead; default: held up in front)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
const [n, out, ...shots] = process.argv.slice(2);
(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }); s.listen(0, () => ok(s)); });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: Number(process.env.W || 960), height: Number(process.env.H || 540) } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('ERROR', m.text().slice(0, 300)); });
  await page.addInitScript({ path: require.resolve('iwer/build/iwer.min.js') });
  await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); window.__xr = d; });
  await page.goto(`http://localhost:${srv.address().port}/index.html?fast&chapter=${n}${process.env.Q || ''}`);
  await page.waitForFunction(() => !document.getElementById('vrBtn').disabled, null, { timeout: 20000 });
  await page.click('#vrBtn');
  await page.waitForFunction(() => window.G?.mode === 'vr' && G.director.running, null, { timeout: 400000 });
  const H = (process.env.HANDS || '-0.2 1.25 -0.38 0.2 1.25 -0.38').split(' ').map(Number);
  await page.evaluate((H) => { G.director.stop(); G.narration.stop(); G.ui.fadeIn?.(0.01); G.ui.subtitle?.('');
    const c = __xr.controllers; c.left.position.set(H[0], H[1], H[2]); c.right.position.set(H[3], H[4], H[5]); }, H);
  fs.mkdirSync(out, { recursive: true });
  for (const sh of shots) {
    const [scene, x, z, yaw, pitch, name, ...js] = sh.split(' ');
    await page.evaluate(([scene, x, z, yaw, pitch, js]) => {
      const ch = G.director.chapter; window.ch = ch;
      ch.s.scene = scene; ch.s.film = 0; ch.setScene(scene); G.world.center = { x: +x, z: +z };
      G.events.emit('placePlayers', { x: +x, z: +z, yaw: -(+yaw) * Math.PI / 180 });
      { const p = +pitch * Math.PI / 360; __xr.quaternion.set(Math.sin(p), 0, 0, Math.cos(p)); }
      if (js) eval(js);
      G.ui.fadeIn?.(0.01);
    }, [scene, x, z, yaw, pitch, js.join(' ')]);
    await page.waitForTimeout(Number(process.env.WAIT || 4000));
    await page.screenshot({ path: path.join(out, `${n}_${name || scene}.png`) });
    console.log('shot', scene, name || '');
  }
  await browser.close(); srv.close();
})();
