// A scene filmed over time, to check an action by eye from start to finish (a boarding, a staging):
//   node seq-shots.js <n> <out dir> "<scene> <x> <z> <yaw deg> <pitch deg>" "<js to start it>" <frames> <seconds of story between frames>
// The story clock is stepped by hand (G.TEST_STEP), so the frames are evenly spaced however slow the machine is.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
const [n, out, shot, js = '', frames = 8, gap = 1] = process.argv.slice(2);
(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }); s.listen(0, () => ok(s)); });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: Number(process.env.W || 760), height: Number(process.env.H || 480) } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('ERROR', m.text().slice(0, 300)); });
  await page.goto(`http://localhost:${srv.address().port}/index.html?autostart&chapter=${n}&step=${process.env.STEP || 0.25}${process.env.Q || ''}`);
  await page.waitForFunction(() => window.G?.director?.running, null, { timeout: 400000 });
  await page.evaluate(() => { G.director.stop(); G.narration.stop(); G.ui.fadeIn?.(0.01); G.ui.subtitle?.(''); });
  fs.mkdirSync(out, { recursive: true });
  const [scene, x, z, yaw, pitch] = shot.split(' ');
  await page.evaluate(([scene, x, z, yaw, pitch, js]) => {
    const ch = G.director.chapter; window.ch = ch;
    ch.s.scene = scene; ch.s.film = 0; ch.setScene(scene); G.world.center = { x: +x, z: +z };
    G.events.emit('placePlayers', { x: +x, z: +z, yaw: -(+yaw) * Math.PI / 180 });
    G.player.pitch = +pitch * Math.PI / 180;
    if (js) eval(js);
    G.ui.fadeIn?.(0.01); window.T0 = G.t;
  }, [scene, x, z, yaw, pitch, js]);
  for (let i = 0; i < +frames; i++) {
    await page.waitForFunction(([t]) => G.t - window.T0 >= t, [i * +gap], { timeout: 600000, polling: 200 });
    await page.screenshot({ path: path.join(out, `${n}_${scene}_${String(i).padStart(2, '0')}.png`) });
    console.log('frame', i, await page.evaluate(() => (G.t - window.T0).toFixed(1)));
  }
  await browser.close(); srv.close();
})();
