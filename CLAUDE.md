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
- Era 3 cabins (`js/era3/cabin.js`): every crew member has a real couch (`tools/blender/couches.py` -> `couchPiece`), is put in it
  with `C.seat(person, i)` facing the panel, and the player has a body of their own. Boarding is always feet first
  (`feetFirst` in `js/era3/hatchview.js`; the Blender white room in `js/era3/whiteroom.js` has the real open cabin behind the hatch).
  A hatch that opens must show the real cabin, never a picture. A fix to one cabin or boarding scene goes to every sibling scene.
- One pair of hands: in a cabin your suited body's arms follow your controllers (`ownHands` in `js/era3/cabin.js`; the loose gloves
  hide, `js/player.js`). Anything you hold in a cockpit goes in that hand (gas gun, Earthrise camera), trigger to use it.
- Check every boarding by eye, start to seated, with `node tools/test/seq-shots.js` (films a scene over time); a still of the
  end pose is not enough. Set all of `rotation.set(x, y, z)` when a person starts a climb (a leftover turn stood Glenn on his head).
- IK: `P.ik = { LeftHand | RightHand | LeftFoot | RightFoot: { to: Vector3 | Object3D | fn, k } }` (`solveIK` in `js/people.js`)
  puts hands on controls, hatches and armrests and plants feet. Use it whenever someone holds or climbs something.
- LOD: models loaded through `js/era3/craft.js` swap to light copies far away (`tools/blender/lod.py` -> `models/era3/lod/`;
  rerun it when a craft or prop model is added or changed; `?nolod` turns it off). Blender sets carry their own far piece (e.g. `cm_far`).
- Apollo returns use `js/era3/cm.js` (`commandModule`, `descentRig`: drogues, three mains, splash, uprighting bags). Saturn V
  climbs show staging and the burn for the Moon from outside with `saturnStaging` (`js/era3/staging.js`).
- Real recordings: where real public-domain audio exists (NASA mission audio, Nixon's call) use it instead of an acted line: cut the clip,
  name it by line id, import with `tools/narration/import.py`, and make the text in `js/script.js` match the words spoken.
- Docked Apollo ships are joined with `dockMount` (`js/era3/dock.js`, measured from the models), never by hand-set offsets. The Moon
  on foot is `js/era3/moonsurf.js` + `js/era3/moonwalkers.js`; recovery at sea is `js/era3/recovery.js`; the Oval Office `js/era3/ovaloffice.js`.
- Apollo 13 kit (`js/era3/a13.js`): the problem list is 13 items; inside a cabin show it with `board.cueCard(C, scene, LM_CARD | CM_CARD)`.
  The damaged Service Module is a Blender model (`apollo_csm.py a13`), the heat shield `cmBase()` in `js/era3/cm.js`. Simulator: `js/era3/simulator.js`;
  bleachers with real seats: `js/era3/grandstand.js` (`grandstand().spots()` seats a Crowd); Apollo-Soyuz interior `js/era3/astp.js`; finale garden `js/era3/garden.js`.
- A 0/1 story flag given to `.visible` shows the thing (three.js treats 0 as visible): write `x.visible = !!s.flag`.
- After merging helper branches, search for leftover `<<<<<<<` before testing (one in `js/script.js` stopped the whole game loading).
- A `//` comment in the middle of a one-line statement swallows the rest of the line (it broke the white room twice): comments go on their own line.
- `REAL=1 node tools/test/kids-test.js <n>` plays a chapter at real speed with narration timing (what Meem sees); fast mode hides timing faults.
- Run `tools/test` (IWER headset emulator) after changing controls or a chapter's story.
- **Tests and filming run on Meem's MacBook, not in the cloud** (Remote Control on the folder "Game Development Space Project",
  clone at `Space-VR/`, `GPU=1`, up to 4 at once, results in `_check/`): push the branch, run there, look at the pictures. It is about
  six times faster. Use the cloud only when the Mac cannot be reached within 2 minutes, and say so. Workers follow this too.
  On the Mac one command does a round: `tools/test/mac-run.sh <branch> <label> <chapters...>` (fetches and checks out the branch,
  4 chapters at a time, back to the old branch after; `_check/<label>/summary.txt` + contact sheets in `sheets/`). Every test
  script starts its browser through `tools/test/launch.js` (`GPU=1` = Mac GPU, unset = cloud software GL), so no local patch.
  kids-test.js checks by itself what used to need eyes: two Earths in view at once (tag new Earths `userData.earth = true`),
  T-poses, people inside each other (`tools/test/scene-check.js`); pictures come at every scene and narration line, named
  `<n>_<order>_<scene>@<line>.jpg`. Still look at the pictures for anything else.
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
