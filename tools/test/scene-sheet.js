// A contact sheet of every place in a chapter: four views (ahead, right, behind, left) from where you stand in each.
//   [ONLY=mill,office] node scene-sheet.js <n> <out dir>     → <out dir>/ch<n>_<k>.jpg (4 places per sheet), tri counts on stdout
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.png': 'image/png' };
const [n, out] = process.argv.slice(2);
(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(0, () => ok(s)); });
  const file = fs.readFileSync(path.join(ROOT, 'js/chapters.js'), 'utf8').match(new RegExp(`n: ${n},[^\\n]*import\\('\\./(chapters/[^']+)'`))[1];
  const src = fs.readFileSync(path.join(ROOT, 'js', file), 'utf8'), stops = [], seen = new Set();
  for (const m of src.matchAll(/this\.go\(D, '(\w+)'(?:, [^,]+, [^,]+, \{ x: ([-\d.]+), z: ([-\d.]+) \})?/g)) if (!seen.has(m[1])) { seen.add(m[1]); stops.push({ name: m[1], x: Number(m[2] || 0), z: Number(m[3] || 0) }); }
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const W = 480, H = 270, page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${srv.address().port}/index.html?autostart&chapter=${n}${process.env.Q || ''}`);
  await page.waitForFunction(() => window.G?.director?.running, null, { timeout: 240000 });
  await page.waitForTimeout(5000);
  await page.evaluate(() => { G.director.stop(); G.narration.stop(); G.ui.subtitle?.(''); G.ui.fadeIn?.(0.01); });
  const all = await page.evaluate(() => Object.keys(G.director.chapter.scenes));
  for (const s of all) if (!seen.has(s)) stops.push({ name: s, x: 0, z: 0 });
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null, shots = [];
  page.setDefaultTimeout(180000);
  for (const S of stops) {
    if (only && !only.includes(S.name)) continue;
    await page.evaluate((S) => { const c = G.director.chapter; if (!c.scenes[S.name]) return; c.s.scene = S.name; c.setScene(S.name); G.world.center = { x: S.x, z: S.z }; G.events.emit('placePlayers', { x: S.x, z: S.z, yaw: 0 }); c.scenes[S.name].sky?.(0.016, 0); G.ui.fadeIn?.(0.01); }, S);
    const row = [];
    for (let v = 0; v < 4; v++) {
      await page.evaluate((y) => { G.player.yaw = y; G.player.pitch = 0.05; G.ui.fadeIn?.(0.01); }, -v * Math.PI / 2);
      await page.waitForTimeout(v ? 1500 : 4000);
      row.push((await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'));
    }
    console.log(S.name, await page.evaluate(() => `${G.renderer.info.render.triangles} tris, ${G.renderer.info.render.calls} calls`));
    shots.push({ name: S.name, row });
  }
  // lay the sheets out in a page and photograph them
  const sheet = await browser.newPage({ viewport: { width: W * 4, height: H * 4 } });
  for (let k = 0; k * 4 < shots.length; k++) {
    const part = shots.slice(k * 4, k * 4 + 4);
    await sheet.setViewportSize({ width: W * 4, height: H * part.length });
    await sheet.setContent(`<body style="margin:0;background:#000;font:bold 15px sans-serif">${part.map((s) => `<div style="position:relative;height:${H}px;white-space:nowrap">${s.row.map((b) => `<img src="data:image/jpeg;base64,${b}" style="width:${W}px;height:${H}px">`).join('')}<span style="position:absolute;left:6px;top:4px;color:#ff0;text-shadow:0 0 3px #000,0 0 3px #000">${n} ${s.name}</span></div>`).join('')}</body>`);
    await sheet.screenshot({ path: path.join(out, `ch${n}_${k}.jpg`), type: 'jpeg', quality: 82 });
  }
  await browser.close(); srv.close();
})();
