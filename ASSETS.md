# Asset licences

The MIT licence in `LICENSE` covers the source code. Files in `web/assets/` keep the licences below.
Licence texts for adapted code are in `web/licenses.txt`. Do not remove either file.

| Files | Source | Licence |
|---|---|---|
| `land.glb` `keep.glb` `dusk.glb` `people.kit` | KayKit packs by Kay Lousberg (kaylousberg.com), repacked | CC0 |
| `blob` `imp` `oni` `golem` `ghost` `squid` `horse` `donkey` `stag` `wolf` `.kit` and `qa/fix/wolf-*.glb` | Quaternius (quaternius.com), repacked | CC0 |
| `sup_m.kit` `sup_f.kit` | Base bodies and animations: Universal Base Characters and Universal Animation Library by Quaternius (CC0). Suits, armour and zombie shapes made for this project | CC0 base, MIT additions |
| `guns.glb` `moves.bin` | Made for this project (generated from code) | MIT |
| `flora.glb` | Tropical plants generated with TreeGen Studio by SamG-Coder (https://github.com/SamG-Coder/ProcThreeTree), simplified and packed by `tools/flora.mjs` | MIT (`web/licenses.txt`) |
| `nara.glb` | Made for this project. Body, face, hair, clothes, spear and skeleton are generated from code in `tools/sculpt/` | MIT |
| `rin.glb` `vela.glb` `tarn.glb` `muk.glb` `ngao.glb` | Made for this project. Five original characters: bodies, faces, hair, clothes, weapons and skeletons are generated from code in `tools/sculpt/ro/` | MIT |
| `kla.glb` `akki.glb` `phupha.glb` `singh.glb` `yod.glb` `nuan.glb` `thian.glb` `mung.glb` `yaibua.glb` `tonhom.glb` | Made for this project. Ten original characters (male fighters and townsfolk) generated from code in `tools/sculpt/ro/` | MIT |
| `kiri.glb` | Made for this project. Body, face, hair, clothes, katana and skeleton are generated from code in `tools/sculpt/` | MIT |
| `pilot.bin` | anime-pilot by Andrew DiZenzo (https://github.com/andrewtdiz/anime-pilot), baked and simplified. Reference pictures in its `prompt/` folder are not included | MIT (`web/licenses.txt`) |
| `items.bin` | 54 item icons (32x32) drawn with PixelForce by Dimas Abreu (https://github.com/dimasabreu/pixelforce, commit `a52e1fe`), packed by `tools/items.mjs`. The 3D pickups are built from the same pixels at run time | MIT (`web/licenses.txt`) |
| `tex/*` | AI-generated for this project (OpenAI image model), then edited | MIT, to the extent rights exist |
| `chakra-petch-*.woff2` | The Chakra Petch Project Authors | SIL OFL 1.1 (`web/assets/OFL-chakra-petch.txt`) |
| `ibm-plex-sans-thai-*.woff2` | IBM Corp. | SIL OFL 1.1 (`web/assets/OFL-ibm-plex-sans-thai.txt`) |
| `trirong-*.woff2` | Cadson Demak | SIL OFL 1.1 (`web/assets/OFL-trirong.txt`) |
| `mali-*.woff2` | The Mali Project Authors | SIL OFL 1.1 (`web/assets/OFL-mali.txt`) |
| `kanit-*.woff2` | The Kanit Project Authors | SIL OFL 1.1 (`web/assets/OFL-kanit.txt`) |

## `sport/*`: Booca All Sports, CC BY 4.0

Motions: Booca All Sports, booca.org, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)

- Source: https://github.com/marcohildebrandmh-ops/booca-all-sports at commit `e373472`, copyright 2026 Booca, Inc.
- Changed by us: reduced to 22 joints and 30 frames per second, keys thinned to 1 degree, finger poses reduced to one grip per hand, Thai names added (`tools/sports.mjs`, `tools/sports-th.json`). Motions are retargeted to our skeletons when used.
- Parts of about 170 motions come from mocap.cs.cmu.edu, created with funding from NSF EIA-0196217, BVH version by B. Hahne. Free for research and commercial projects. Do not sell the recordings themselves as data.
- Cycling motions: "Dataset of Motion Capture of Cyclists", Kyriakou, Chrysanthou, Kyriakou 2024 (https://zenodo.org/records/10668611), CC BY 4.0, changed.
- Running and Nordic walking: mean steps from Fukuchi et al. 2017 and 2018 (figshare 4543435 and 5722711), CC BY 4.0, changed.
- Not included: the Booca figure, muscles, equipment, app code, logo and film. The name "Booca" is only used to name the source.

## `ajian/*`: Ajian Motion, MIT (motion data only)

Copyright (c) 2026 Ajian Motion contributors. The full MIT text is in `web/assets/ajian/LICENSE.txt`.

- Source: https://github.com/Ajian-Motion/ajian-motion at commit `2d329f2` (500 clips) and `f2fcfed` (11 clips that the newer release dropped), files `rig.json` and `Motions/JSON/*`. Its `NOTICE.md` puts standalone motion data under MIT.
- Changed by us: 511 clips reduced to 22 joints and 30 frames per second, keys thinned to 1 degree, left and right axes converted, finger poses reduced to one grip per hand, Thai names added (`tools/ajian.mjs`, `tools/ajian-th.json`). The box and lathe props stored inside 380 of the motion files, with their tracks, are packed into `*.gear` and meshed by our own code (`src/engine/gearclip.js`). The vault and ladder moves are cut from seven of these clips and re-timed in `src/game/park.js`.
- Not included: the Ajian character (`Ajian-AC02.ajian`, `Start.html`), which has its own license, the separate `Ajian-Props.acpack`, and the viewer and controller code.

## `poses/*`: Karada Pose, CC0 1.0

- Source: https://github.com/hanageruge/karada-pose at commit `ed4169b`, by @hanageruge. Some poses come from other CC0 collections, listed in its `data/sources.json`.
- Changed by us: converted to our joints, finger poses reduced to one grip per hand, 16 points kept for the small pictures, Thai names added (`tools/poses.mjs`, `tools/poses-th.json`).
- Not included: its bodies, skeleton mesh, app code and the bundled three.js.

## `haven/*`: Poly Haven, CC0 1.0

Downloaded from the Poly Haven API at 1k, checked against its MD5 values, then packed by `tools/haven.mjs`: three detail levels, textures reduced to 512 or 1024 pixels, glass and some loose parts removed. `thumbs.webp` is rendered by the engine (`qa/haventhumb.js`).

- `ph_chest`: treasure_chest by Rico Cilliers (https://polyhaven.com/a/treasure_chest)
- `ph_bucket`: wooden_bucket_01 by James Ray Cock (https://polyhaven.com/a/wooden_bucket_01)
- `ph_tub`: wooden_bucket_02 by James Ray Cock (https://polyhaven.com/a/wooden_bucket_02)
- `ph_crate`: wooden_crate_02 by James Ray Cock, Jurita Burger (https://polyhaven.com/a/wooden_crate_02)
- `ph_barrel`: wine_barrel_01 by James Ray Cock (https://polyhaven.com/a/wine_barrel_01)
- `ph_lantern`: wooden_lantern_01 by James Ray Cock (https://polyhaven.com/a/wooden_lantern_01)
- `ph_diya`: brass_diya_lantern by Bhargav Kubal (https://polyhaven.com/a/brass_diya_lantern)
- `ph_oillamp`: vintage_oil_lamp by Monsta3D (https://polyhaven.com/a/vintage_oil_lamp)
- `ph_chandelier`: chinese_chandelier by Kirill Sannikov (https://polyhaven.com/a/chinese_chandelier)
- `ph_basket`: wicker_basket_01 by Kuutti Siitonen (https://polyhaven.com/a/wicker_basket_01)
- `ph_pot`: planter_pot_clay by Amal Kumar (https://polyhaven.com/a/planter_pot_clay)
- `ph_jug`: jug_01 by Kuutti Siitonen (https://polyhaven.com/a/jug_01)
- `ph_vase`: antique_ceramic_vase_01 by James Ray Cock (https://polyhaven.com/a/antique_ceramic_vase_01)
- `ph_goblets`: brass_goblets by Tina (https://polyhaven.com/a/brass_goblets)
- `ph_brasspot`: brass_pot_01 by Rico Cilliers (https://polyhaven.com/a/brass_pot_01)
- `ph_teaset`: tea_set_01 by James Ray Cock, Rico Cilliers, Jurita Burger (https://polyhaven.com/a/tea_set_01)
- `ph_chess`: chess_set by Riley Queen (https://polyhaven.com/a/chess_set)
- `ph_books`: book_encyclopedia_set_01 by John Malcolm (https://polyhaven.com/a/book_encyclopedia_set_01)
- `ph_wheel`: spinning_wheel_01 by Sofia Pahaoja (https://polyhaven.com/a/spinning_wheel_01)
- `ph_can`: watering_can_metal_01 by Charles Nderitu (https://polyhaven.com/a/watering_can_metal_01)
- `ph_firepit`: stone_fire_pit by Sebastian Platen (https://polyhaven.com/a/stone_fire_pit)
- `ph_cannon`: cannon_01 by Yann Kervran, James Ray Cock (https://polyhaven.com/a/cannon_01)
- `ph_katana`: katana_stand_01 by Rico Cilliers (https://polyhaven.com/a/katana_stand_01)
- `ph_door`: large_castle_door by Tina (https://polyhaven.com/a/large_castle_door)
- `ph_gate`: large_iron_gate by Josh Dean (https://polyhaven.com/a/large_iron_gate)
- `ph_cat`: concrete_cat_statue by Rico Cilliers, Riley Queen (https://polyhaven.com/a/concrete_cat_statue)
- `ph_horse`: horse_statue_01 by Rico Cilliers (https://polyhaven.com/a/horse_statue_01)
- `ph_gothic`: gothic_statue by Benny Weimer (https://polyhaven.com/a/gothic_statue)
- `ph_bust`: marble_bust_01 by Rico Cilliers (https://polyhaven.com/a/marble_bust_01)
- `ph_elephant`: carved_wooden_elephant by Greg Zaal (https://polyhaven.com/a/carved_wooden_elephant)
- `ph_stump`: tree_stump_01 by Rob Tuytel (https://polyhaven.com/a/tree_stump_01)
- `ph_stump2`: tree_stump_02 by Rob Tuytel (https://polyhaven.com/a/tree_stump_02)
- `ph_log`: dead_tree_trunk by Rob Tuytel (https://polyhaven.com/a/dead_tree_trunk)
- `ph_rocks`: rock_moss_set_01 by Kless Gyzen (https://polyhaven.com/a/rock_moss_set_01)
- `ph_rocks2`: rock_moss_set_02 by Kless Gyzen (https://polyhaven.com/a/rock_moss_set_02)
- `ph_boulder`: boulder_01 by Rico Cilliers (https://polyhaven.com/a/boulder_01)
- `ph_boulder2`: namaqualand_boulder_02 by Greg Zaal, Rico Cilliers (https://polyhaven.com/a/namaqualand_boulder_02)
- `ph_plant`: potted_plant_02 by Rico Cilliers (https://polyhaven.com/a/potted_plant_02)
- `ph_succulent`: potted_plant_04 by James Ray Cock (https://polyhaven.com/a/potted_plant_04)

## `town.glb`: Polyfork, CC BY 4.0

Merged, recentred and quantised from these models:

- Shipping Container by Polyfork (https://polyfork.dev/asset/shipping-container-4447b5), CC BY 4.0
- Cargo Forklift by Polyfork (https://polyfork.dev/asset/cargo-forklift-91f591), CC BY 4.0
- Box Truck by Polyfork (https://polyfork.dev/asset/box-truck-7ac56a), CC BY 4.0
- Police Cruiser by Polyfork (https://polyfork.dev/asset/police-cruiser-a2d25e), CC BY 4.0
- Sandbag Wall Section by Polyfork (https://polyfork.dev/asset/sandbag-wall-section-7075ee), CC BY 4.0
- Freight Crate and Sack Stack by Polyfork (https://polyfork.dev/asset/freight-crate-and-sack-f49cbb), CC BY 4.0
- Mercado Stall by Polyfork (https://polyfork.dev/asset/mercado-stall-6e6ba3), CC BY 4.0
- Palm Tree by Polyfork (https://polyfork.dev/asset/palm-tree-a307da), CC BY 4.0
- Composite Supply Crate by Polyfork (https://polyfork.dev/asset/composite-supply-crate-1547cb), CC BY 4.0
- Ammo Crate by Polyfork (https://polyfork.dev/asset/ammo-crate-ee3ec0), CC BY 4.0
- Barbed Wire Fence Section by Polyfork (https://polyfork.dev/asset/barbed-wire-fence-section-a01906), CC BY 4.0
- Harbour Gantry Crane by Polyfork (https://polyfork.dev/asset/harbour-gantry-crane-69be48), CC BY 4.0

## Compiled code (`gpu/`)

| File | Source | License |
|---|---|---|
| `glsl.wasm` | Built from `rust/glsl`, which links [naga](https://github.com/gfx-rs/wgpu) 31.0.1 by the gfx-rs developers. Notices for every linked crate are in `web/licenses.txt` | MIT |
| `core.wasm` | Built from `rust/core`, written for this project | MIT |

## Pose reader (`pose/`)

| Files | Source | Licence |
|---|---|---|
| `pose.task` | MediaPipe Pose Landmarker (full, float16) by The MediaPipe Authors, unmodified. https://github.com/google-ai-edge/mediapipe | Apache-2.0 |

The matching runtime is copied from the `@mediapipe/tasks-vision` npm package at build time. Both are fetched only when someone asks the pose studio to read a video.

## Skill effects (`src/strike/`)

No image, model or sound files. Shapes, shaders and sounds are generated from code adapted from Nightglass Afterstrike and VFX Forge by Kevin Ngo (MIT, `web/licenses.txt`).

## Scene effects, custom sounds, mazes (`src/fx/`, `src/sound/zz.js`, `src/game/maze.js`)

No image, model or sound files. The 20 cartoon effects are our own shaders and geometry. Custom sounds are synthesised with code adapted from ZzFX 1.4.1 by Frank Force (MIT, `web/licenses.txt`). Mazes use our own implementation of the Wave Function Collapse idea by Maxim Gumin.

## Sword slashes (`slash/`)

| Files | Source | Licence |
|---|---|---|
| `phys` `fire` `cold` `shock` `bone`, each also as `_o` (all round) | Rendered with slashfx by KanghyuckMoon from our own swing paths and element recipes (`tools/slash/`; fire uses its stock recipe). https://github.com/KanghyuckMoon/slashfx | MIT |

Colour on the left half, coverage on the right half, both premultiplied, 4 x 4 pictures.

## Sounds (`sfx/`)

| Files | Source | Licence |
|---|---|---|
| `pistol` `revolver` `smg` `rifle` `shotgun` `sniper` | Gunshot Sounds (c) 2009 Vincent Sevedge (Tabasco), edited. https://opengameart.org/content/gunshot-sounds | CC BY 3.0 |
| `reload` `relout` `relin` `relrack` `mag` | Gun reload sounds by SpringySpringo, edited. https://opengameart.org/content/gun-reload-sounds | CC0 |
| `boot0` `boot1` `boot2` `land` | Footsteps by GboxMikeFozzy, edited. https://opengameart.org/content/footsteps-0 | CC0 |
| `case` | Synthesised for this project | MIT |
| `beast/*` (24 files) | AI-generated for this project with ChatGPT Sound from our own text prompts, then trimmed and levelled. Not recordings. OpenAI's terms assign the output to the user; similar output may exist elsewhere | MIT |
| all others | 400 Sounds Pack by Chequered Ink, trimmed. https://ci.itch.io/400-sounds-pack | CC0 |

## Not included: OpenGame Game Character Database

The editor can search https://opengame.io/gcd and the user's browser downloads the chosen characters and animations directly from OpenGame.
No OpenGame file is stored in this repository or served from our site. Their licence allows use in your own games and forbids redistribution,
including in engines, templates and asset packs: https://github.com/opengamehq/game-character-database/blob/main/LICENSE.md
Do not commit those files here. Scene files only store the character and animation ids.
