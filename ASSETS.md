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

## `poses/*`: Karada Pose, CC0 1.0

- Source: https://github.com/hanageruge/karada-pose at commit `ed4169b`, by @hanageruge. Some poses come from other CC0 collections, listed in its `data/sources.json`.
- Changed by us: converted to our joints, finger poses reduced to one grip per hand, 16 points kept for the small pictures, Thai names added (`tools/poses.mjs`, `tools/poses-th.json`).
- Not included: its bodies, skeleton mesh, app code and the bundled three.js.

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
