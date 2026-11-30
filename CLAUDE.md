# Notes for Claude

- Starward: WebXR storytelling VR (Quest Browser), three.js r170 in `lib/`, plain ES modules, no build step. See README.md.
- **Every PR merged to main must bump `VERSION` in `js/version.js` by 1 and replace `CHANGES`
  with 2-4 short words-only items on what changed.** The title screen shows it; Meem uses it to check the headset has the newest build.
- Narration comes ONLY from Meem: clips Meem provides (Meem makes them in ElevenLabs), imported into
  `sounds/narration/` with `tools/narration/import.py`. Never generate voices ourselves. Missing clips show as subtitles.
- Characters are Meem's Tripo models (~14k tris, rigged with Mixamo bone names, no clips), shrunk with
  `npx @gltf-transform/cli resize --width 1024 --height 1024`, listed in `models/index.json`. Budget: under
  300-500k tris per scene, few draw calls. Stand-ins in `js/people.js` until a model arrives.
- **Blender by default:** everything that is not a person or animal and is seen up close (rockets, sets, spacecraft
  cabin interiors) is a Blender model with baked lighting (`tools/blender/`, e.g. `cabins.py` -> `models/sets/cabins.glb`,
  loaded by `js/era3/cabinset.js`). Never build or patch such things as code shapes with painted textures.
  Instrument panels get real depth the same way: `tools/blender/panels.py` + parts lists in `tools/blender/panels/` -> `models/sets/panels.glb`
  (`relief:` in `panelMesh`); small props in `tools/blender/props3.py` -> `js/era3/props3.js`.
- Run `tools/test` (IWER headset emulator) after changing controls or a chapter's story.
- Meem has no game-dev background: give click-by-click steps for anything they must do.
- Sky (js/sky.js + js/stars.js, real catalog in data/): in a chapter's constructor call
  `G.sky.setPlace({ lat, year, sunLon })` (year negative = BC, sunLon 0 spring / 90 midsummer /
  180 autumn / 270 midwinter). Then `G.sky.set(az, el)` places the Sun and the stars turn to match;
  `G.sky.sunAzAt(el)`-style help is on `G.sky.starField` (sunAzAt, find, dirOf). Moon:
  `G.sky.setMoon(az, el, size, phase)` (phase 0 new .. 0.5 full) or `hideMoon()`. Pointing at stars
  to get names (js/stargazing.js) works by itself at night. Stars are glowing cards (2 tris each);
  the Milky Way's star dust fills each scene's leftover budget to ~520k tris (`G.sky.budget`, re-checked
  twice a second) and thins itself if frames run late (`starField.detail`; `?fulldetail` turns that off). Shared helpers: js/shapes.js (rng, noise2, roughStone).
- Chapters run in order: when one ends, the next `ready` chapter in js/chapters.js loads and plays.
- Kids mode (default, picked on the title page) is fully hands-free; Adults is interactive. In a chapter's
  run(): wait on player actions with `D.auto(cond, step, {after, timeout})`, show instructions with
  `D.hint(text, s)`, and move people with `D.goTo(pos, yaw)` when `D.kids`. Interactables are off in Kids
  mode. `node tools/test/kids-test.js <n>` checks a chapter plays itself; interactive tests use `&rating=adults`.
