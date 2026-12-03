# Blender tools (trial, 2026-11-27)

Claude builds and cleans models by running Blender from Python (`pip install bpy`, Blender 5.3), in the
cloud session, so nothing needs installing on Meem's Mac. Output is plain GLB, so it ports to Unity too.

- `kit.py`: hard-surface kit. Turned shapes, boxes, tubes, lettering, all in ONE mesh with ONE material
  (a palette texture for colour + one for roughness/metal), so a model is one draw call.
- `apollo_csm.py`: test prop, Apollo command + service module (about 6,300 triangles).
- `tripo_cleanup.py in.glb out.glb 14000 1024`: welds, removes crumbs, decimates a rigged Tripo
  character to a target keeping its rig and UVs, max 4 bone weights, shrinks textures.
- `view.html?file=out/x.glb&az=30&el=10`: look at a GLB in the game's renderer (run a local server at the repo root).

Outputs go to `out/` (not committed).
- `export_scene.js` + `venice_set.py`: the Venice set for ch11 (models/sets/venice.glb). Pulls the code-built
  city out of the game, rebuilds the islands with straight stone quays, bakes soft shadows, and drops every
  face you can't see from the belfry or the bird's-eye peek. `?noset` in the URL shows the old one.
- `setkit.py`: shared helpers for sets made of separate pieces (buildings, temples) with named procedural
  materials (stone courses, mud plaster, reed matting); bakes colour + soft shadows into one texture per group
  and exports each piece as its own node, so the game stands each on its own ground and merges them.
- `babylon_city.py`: Ch4's city houses (6 low-poly mud-brick kinds, stretched to each plot), the temple courtyard's crenellated walls and tower-gates (models/sets/babylon_city.glb). `?noset` = old boxes.
- `furniture.py`: Era 3 room furniture (desk, chair, table, shelf case, armchair, sofa; and the diner stool, booth, table, counter, jukebox and the blockhouse console) with bevels, wood grain and baked shadows (models/sets/furniture.glb); js/era3/sets.js places them through `Kit.addTextured`. `?noset` = boxes.
- `crewroom.py`: the Apollo crew's rooms for ch22 (models/sets/crewroom.glb, loaded with the furniture): a wooden bed with mattress and pillow, a blanket shaped over a sleeper (shape key `off` = pushed down into the lap as they sit up; `bedBlanket()` in js/era3/sets.js), a blanket thrown back, nightstand with lamp, wardrobe, and the suit room's recliner (`bed`, `nightstand`, `wardrobe`, `lounge`, with `BED` / `LOUNGE` saying where a body goes).
- `houses.py`: Era 2 town-house walls, gables and tiled roofs, plus Venetian facades (vwalls), roof_lo, funnel chimneys and altanas for Venice (models/sets/houses.glb), stretched and tinted per house by `house()` in js/era2/common.js (Tycho, Padua, Woolsthorpe, Kaluga). `?noset` = plain shapes.
- `giza.py`: Ch3's pyramids, temples, tombs and causeway (models/sets/giza.glb).
- `egypt_village.py`: Ch3's priest's house you stand on and the seven houses round it (models/sets/egypt_village.glb).
  `?noset` shows Ch3's old code-built ones too.
- `msob.py`: Apollo 11's walk out to the van (ch22 scene 'van'): the Manned Spacecraft Operations Building's entrance, lobby, canopy and ramp, the white Clark-Cortez transfer van (door open, seats inside), security cars, car park, road, lamps, rope lines, fence. Unlike the other sets its whole LIGHTING is baked in place (floodlights, warm doorway, lit offices), so the game shows it unlit: models/sets/msob.glb, loaded by `js/era3/msob.js`. `python3 -I tools/blender/msob.py preview <dir>` renders it from the player's spot without baking.
- `recovery.py`: the recovery forces for every splashdown (models/sets/recovery.glb, `js/era3/recovery.js`): the Sikorsky SH-3D Sea King "Helicopter 66" (hull, glazed cockpit with its pilots, open cargo door and hoist, sponsons, markings; rotor head, drooping blades, tail rotor and a light far copy as separate pieces), the flotation collar (put on by `js/era3/cm.js`), a seven-man raft and the Billy Pugh rescue net. Things that fly or float are baked hung clear of the floor (`bake_clear`), so their undersides are not shaded by it. `preview <dir>` renders it without baking.
- `mqf.py`: the Mobile Quarantine Facility on USS Hornet (models/sets/mqf.glb, `js/era3/mqf.js`): polished riveted trailer with the window cut through and the room inside, on its pallet. Uses recovery.py's kit. `?noset` = the old code-built one.
- `simulator.py`: the Command Module Simulator in Building 5 (models/sets/simulator.glb, `js/era3/simulator.js`; chapters 30 and 35): the cabin's shell with the white room's own hatch, rim, step and grab bar (it imports whiteroom.py), the faceted display housings round it, the steel deck on braced legs, the carpeted stair and railed entry platform. The game puts the real cabin behind the hatch. `preview <dir>` renders it without baking.
- `grandstand.py`: the press site's bleachers (models/sets/grandstand.glb, `js/era3/grandstand.js`; chapters 20 and 30): seat boards and foot boards on steel frames, rails, end steps, and the roof on its posts and trusses. `grandstand().spots()` gives a seated Crowd places with hips on the seats and feet on the boards. `preview <dir>`.
- `whiteroom.py` also makes the Apollo crew's overhead grab bar (`hatch_step`, BAR_UP / BAR_OUT; the same numbers are in `hatchGeo` in js/era3/whiteroom.js).
- `litkit.py`: the shared way to build a set whose LIGHTING is baked in place (as `msob.py` does): pieces in game coordinates, Blender lights, one baked picture per piece, `preview <dir>` renders from the player's spot. Used by:
  - `astp.py`: Apollo-Soyuz from inside (ch35 scene 'hatch'): the Docking Module, the Soyuz orbital module beyond its hatch, the hatch door -> models/sets/astp.glb (`js/era3/astp.js`); `python3 -I tools/blender/astp.py craft` writes the Docking Module seen from outside, models/era3/craft/docking_module.glb.
  - `garden.py`: von Braun's garden at night (ch35 scene 'garden'): lawn, house front, terrace, garden furniture, telescope, hedges and fence -> models/sets/garden.glb (`js/era3/garden.js`).
- `lrv.py`: the Lunar Roving Vehicle (Apollo 17's, with the mended fender) -> models/era3/craft/lunar_rover.glb and lrv_wheel.glb (the four wheels are placed, turned and steered by the game); rerun `lod.py` after.
- `flightsuits.py`: the Apollo-Soyuz crews in flight coveralls, made from Meem's models (a head put on another model's body, the cloth re-dyed) -> models/era3/*_flight.glb, slayton_suit.glb (listed in models/index.json).
