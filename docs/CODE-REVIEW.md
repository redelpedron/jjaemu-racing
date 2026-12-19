# Code review: Jjaemu Racing

**Status.** The review below was done on the single-file `game.js` version of the project. Since then the project has been reorganised (see the end), so every file and line reference here points at the current files. The measured numbers are the review's own: the scene has since gained mountain shapes, kerbs, skid marks and a bigger lake, and now draws about 85 calls a frame (the budget in `tests/performance.test.js` is 110).

How this was done: every source file was read in full (`src/js/game/*.js`, `src/js/physics.js`, `src/js/racingline.js`, `src/js/loader.js`, `index.html`, `src/css/style.css`). To get numbers rather than guesses, the real game was run in Node against a mock of three.js and the DOM built from the real `index.html`, counting draw calls, objects, spline calls, DOM and canvas writes, and buffer uploads, and profiling the track build. Every change below was compared against the previous code (same tracks, same vertices) or covered by a behavioural check.

**What this does not measure:** it was not run in a browser, so GPU time and real phone frame rates are unmeasured. Draw calls, triangles and object counts are counts, not milliseconds. Timings are Node on one machine, so read them as ratios.

## Result

| | before | after |
|---|---:|---:|
| draw calls per frame (track 0, racing) | 704 | 80 |
| triangles per frame | 243,020 | 166,208 |
| geometry / material objects | 159 / 148 | 34 / 37 |
| track build (median, track 0) | about 220 ms | about 55 ms |
| first load: run all scripts and build the first track | about 520 ms | about 225 ms |
| spline tangent calls per track build | 15,291 | 1,000 |
| materials leaked per track switch | about 80 | 0 |
| DOM text / style writes per frame | 7 / 13 | 3 / 7 |
| racing line colours uploaded to the GPU per frame | 12,006 floats | 1,116 floats |
| frames re-rendered while paused (per 300) | 300 | 0 |

Per-frame JavaScript was never the problem (about 0.2 ms either way with three.js mocked out); the cost was in how much the renderer was asked to draw, how long a track took to build, and a few things done every frame that need only be done once.

## Fixed

1. **Racing line solver was most of the track build time** (my own code from the previous round). `cost()` recomputed its baseline before every trial, allocated three arrays per sample, used `Math.hypot`, and kept sweeping after nothing changed (`src/js/racingline.js:38`). Rewritten with identical output (maximum difference 0.0 on all three tracks), about 6x faster warm. The solved line is also cached per track (`src/js/game/05-trackside.js:49`).
2. **Draw calls: trees were two meshes each.** Trees are now one trunk mesh and three crown meshes (one per leaf colour), instanced (`src/js/game/06-build-track.js:37`); the leaf shader reads the instance matrix like the grass one (`src/js/game/03-shaders.js:10`). The mountain ring was 56 meshes with a new geometry and material per cone; it is now instanced (`src/js/game/06-build-track.js:21`). The start grid was 12 geometries and materials, now two instanced meshes (`src/js/game/06-build-track.js:47`). Positions, heights and colours were compared one by one against the old code on all three tracks.
3. **Triangles.** The terrain square is cut to a circle at the mountain ring's outer foot, where nothing past it can be seen (`src/js/game/06-build-track.js:16`, about 40% of its triangles). The cream road border became two thin strips instead of a full-width one hidden under the asphalt, and the centre line has one segment across instead of eight (`src/js/game/02-tracks.js:38`).
4. **Build time.** Tangents are computed once per track (`src/js/game/06-build-track.js:6`) instead of about 15,000 spline calls; "is this spot near the road" uses a 20 m grid (`src/js/game/04-terrain.js:9`, `src/js/game/04-terrain.js:10`) instead of scanning 1,000 samples for every tree, grass blade and rail point (checked against the old scan on 270,000 points, 0 mismatches); `H()` no longer destructures per hill (`src/js/game/04-terrain.js:5`).
5. **Track switches leaked** every material and every instanced buffer. They are now disposed with the track (`src/js/game/06-build-track.js:4`); shared materials are kept.
6. **Per-frame waste:**
   - the minimap re-stroked a 1,000-segment road path twice per frame; it is now drawn once per track and copied (`src/js/game/06-build-track.js:7`, `src/js/game/12-overlays.js:17`);
   - the speed-streak canvas was resized (reallocated) every frame (`src/js/game/12-overlays.js:11`);
   - the tyre boxes rewrote text, colour and border width every frame, re-laying-out the HUD (`src/js/game/14-hud.js:8`);
   - the warning box was rewritten every frame (`src/js/game/17-main.js:16`) and `localStorage` was read every frame for a value needed only at the finish (`src/js/game/17-main.js:13`);
   - rain allocated an array per drop per frame (`src/js/game/15-weather.js:10`);
   - the whole racing line colour buffer was re-uploaded every frame; now only the visible window (`src/js/game/16-driving.js:37`);
   - a paused game redrew the frozen scene at full frame rate; it now redraws only when something changed (`src/js/game/17-main.js:4`);
   - 14 spark meshes were repositioned every frame without a drift (`src/js/game/09-player.js:20`).
7. **Smells and small bugs.**
   - a stored language other than `en`/`ko` (for example `constructor`) reached `setLang` as a truthy `STR[...]` (`src/js/game/08-strings-and-menu.js:27`);
   - the car builder's local `U` shadowed the global shader-time uniform (`src/js/game/07-car-model.js:9`);
   - wheel and spark geometry and materials were created per wheel and per spark and are now shared (`src/js/game/07-car-model.js:8`).

One regression was caught on the way and fixed before shipping: the spark early-out initially skipped the first "hide them" pass, which would have left 14 white cubes on the car until the first drift (`src/js/game/09-player.js:20`).

## Not changed (recommendations, most valuable first)

1. **Wheels are most of what is left.** Four cars times four wheels times three meshes is 48 of the remaining draw calls (`src/js/game/07-car-model.js:19`). Merging each wheel into one vertex-coloured mesh would take that to 16. Not done: it rewrites geometry I can't check by eye here.
2. **Terrain detail.** About 74,000 triangles on a uniform 5 m grid (`src/js/game/06-build-track.js:14`). Coarser cells far from the road would roughly halve it, but the road ribbons sit only 7 to 13 cm above the terrain, so the spacing near the road can't simply be widened.
3. **`backdrop-filter: blur(4px)` over the full screen at top speed** (`src/css/style.css:91`) makes the GPU read back and blur the whole frame every frame. It is the most likely source of speed-dependent slowdown on low-end phones. A vignette gradient would be much cheaper; I can't measure the difference here.
4. **Rivals' `frame()`**: each of the three rivals calls `getPointAt` and `getTangentAt` twice per frame (`src/js/game/13-ai.js:8`), about 18 curve evaluations a frame, roughly 40 microseconds; interpolating the tables would remove it, with sub-3-cm path differences.
5. **Dead code since the rails.** The off-track flag, speed cap and mountain-boundary respawn (`src/js/game/16-driving.js:38`, `src/js/game/16-driving.js:51`, `src/js/game/16-driving.js:54`) can no longer trigger. Left as a safety net; delete them once the rails have proven themselves.
6. **Duplicated state.** `spd`, `yaw` and `gear` mirror `car.u`, `car.yaw` and `car.gear` (`src/js/game/16-driving.js:55`); two sources of truth to keep in sync by hand.
7. **`buildTrack` does about ten jobs in 48 dense lines** (`src/js/game/06-build-track.js:3`): terrain, mountains, lake, road, trees, grass, grid, rails, line, skid marks. Worth splitting into functions now that tests cover it.
8. **Readability.** 32 lines are over 200 characters, the longest 593 (`src/js/game/03-shaders.js:10`). A formatter (for example Prettier) in a commit of its own would make future reviews and diffs much easier.
9. **Storage code is repeated** (12 `localStorage` uses, most in their own try/catch) and the key schemes disagree: best race time uses an empty suffix for track 0 (`src/js/game/08-strings-and-menu.js:14`), the best lap uses `0` (`src/js/game/09-player.js:10`). A `store.get/set` helper would remove the repetition; changing the keys would reset players' saved times, so leave those alone.
10. **Magic numbers** in the rail collision (car half-width 1.15 and half-length 2.2, `src/js/game/16-driving.js:17`) and the 70 m meow falloff want named constants. `STR` is built in two steps (`src/js/game/08-strings-and-menu.js:11`).
11. **Accessibility.** `maximum-scale=1,user-scalable=no` (`index.html:3`) blocks pinch zoom on the menus.
12. **Loader.** Any uncaught error before the game is ready shows the failure screen (`src/js/loader.js:50`), including errors injected by browser extensions. Rare, but it would be more precise to check only errors from our own scripts.

## Since this review

- **Tests.** The Node harness used for the review is now `tests/` (`npm test`): behaviour, rails, racing line, loading screen, HUD, geometry, and budgets for draw calls, triangles, uploads and spline calls. This closes the old recommendation that the repository had no automated tests.
- **Project structure.** Sources moved under `src/` (`css/`, `js/`, `js/game/`), the car's textures moved out of line 1 of `game.js` (37 KB of base64) into `assets/textures/`, this document into `docs/`, and `game.js` was cut into 17 files along its seams. The concatenation of the 17 files is byte-identical to the old `game.js` apart from the textures, and a test loads them one by one the way a browser does. This partly answers 7 and 8: the files are small and named, but the lines are still dense.
- **Features that added to the scene.** Mountain shapes (`src/js/game/06-build-track.js:21`), a bigger lake, a better road (`src/js/game/02-tracks.js:47`, `src/js/game/02-tracks.js:23`) and skid marks (`src/js/game/05-trackside.js:36`). Each has its own test.
- **Glass racing line and HUD.** The racing line is now two layers, a tinted translucent body and an additive layer of highlights, painted by `src/js/game/02-tracks.js:29`; both layers are drawn in one pass by one mesh (`glassMat` in `src/js/game/05-trackside.js`), so it costs no extra draw call or colour upload over the plain line (about 1,100 floats per frame, budget 2,500). The first version drew the highlights as a second additive mesh: one more draw call, a second ribbon of overdraw and twice the colour upload. The lap and speed panels were softened in CSS, and the tyre boxes became tread gauges drawn by `src/js/game/14-hud.js:7`, which, like the rest of the HUD, only touches the DOM when a value changed; the gauge's styles (a blurred glow, a masked, clipped fill) change only on coarser steps than the numbers, so a one-degree change rewrites text and not the glow.
