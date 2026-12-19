<p align="center">
  <a href="https://redelpedron.github.io/jjaemu-racing">
    <img src="assets/images/logo-en.webp" alt="Jjaemu Racing" width="100%">
  </a>
</p>

# 째무 레이싱 (Jjaemu Racing) 🐈

A 3D browser racing game starring Jjaemu, a ginger cat who doubles as a car. Built with love for this cat.

째무를 좋아해서 만든 비공식 팬 게임입니다.

**Meet Jjaemu:** [@jjaemu_ on Instagram](https://www.instagram.com/jjaemu_)

**Play:** [Jjaemu Racing](https://redelpedron.github.io/jjaemu-racing)

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Accelerate | W ▲ | W |
| Brake | S ▼ | S |
| Steer left | A ◀ | A |
| Steer right | D ▶ | D |
| Jump (with a meow) | Jump | Space |
| Pause | ❚❚ | P or Esc |
| Drift | Hold A or D, tap Jump | Hold A or D, tap Space |

Keep holding the direction after landing to drift. Sparks turn blue, then orange; let go for a short or longer boost.

Tap **Start race** (**레이스 시작**) to begin. Phones that allow it switch to fullscreen in portrait; tap 🔄 to flip to landscape and back. Other phones follow your device's rotation.

## The race

- Three loop tracks to pick from (Catnip Lake, Kitty Ears, Fishy Treat), each with its own best time
- Two mountain runs, Whisker Pass Downhill and Whisker Pass Uphill: the same 2.65 km road driven from the summit to the bottom or from the bottom to the summit. One car alone against the clock, no laps and no lake. The road is 9 m wide for the 2.3 m car (the loops are 30 m wide), with five consecutive 24 m hairpins, a 185 m drop (7% on average, 9% in the hairpins) and the road cut as a level bench into the hillside. Each direction has its own best time
- Wind streaks and an edge blur above 90% of top speed
- Three laps against three rival Jjaemus
- 5-speed automatic gearbox and engine sound
- Motorsport-style telemetry HUD in soft, rounded, translucent panels: speed, gear, RPM (the bar turns red at the rev limiter), a throttle bar, lap and position, and lap times (current, last and best)
- Tyre gauges, one per wheel in the car's layout: the tread is a column of blocks that disappear from the top as the tyre wears and turn from green through amber to red; the ring round it is the tyre's temperature (blue cold, green at the sweet spot, orange hot) and widens with the load; the numbers underneath are the temperature and the grip left
- Minimap showing all four racers
- Warning for going the wrong way
- Cat-ear rails (orange and cream cushions) run along both road edges, so there is nothing to cut across or crash into beyond them. Rubbing a rail scrapes off speed, more the squarer you hit it, and cancels a drift. The kerb just inside the rail has less grip
- Racing line (switch it on or off in the pause menu; on by default): a ribbon of glass along a smooth out-in-out path: a see-through tinted body with denser rims and bright highlights, and a soft glint that travels toward you along it. It is green while your speed is safe for what is ahead, amber at the limit and red where you need to brake or lift. The red starts at your braking point and fades as you slow down. It reads the weather too: the limits drop on a wet road
- Racers bump into each other with a meow: you and the rivals, and rivals into each other (quieter the further away they are)
- A hard hit on a rail (more than about 22 km/h straight into it) gets a meow too, louder the harder the hit, at most one a second. Glancing scrapes stay silent
- A loading screen with a progress bar covers the start: it preloads the logo, button art and engine and meow sounds, decodes the sounds, waits for the car textures and compiles the shaders, then fades out on a ready title screen. If something can't load (offline, no WebGL) it says so and offers a retry
- Your best race time and best lap are saved in your browser, per track
- A big rippling lake (sized to each track, as large as fits clear of the road), swaying grass, blossom trees and a sunny sky
- A ring of mountains in four shapes: snowy peaks, rounded domes, flat-topped mesas with a grassy top, and low green hills
- A road with speckled asphalt that darkens toward its edges, red-and-white kerbs, white edge lines and a dashed centre line
- Skid marks: dark ribbons behind the rear wheels whenever the car slides sideways more than about 7 degrees (a drift or a spin). They last for about 20 seconds of sliding and are wiped when you restart

The trees stand behind the rails, so they need no collision of their own.

## Driving model (simplified)

`src/js/physics.js` runs at 240 Hz: per-wheel tyre grip, slip, temperature and wear; sprung body with bump/rebound damping and anti-roll bars; weight transfer; downforce and drag tables shaped after typical CFD trends (not a CFD run of this car), including slipstream; torque curve, 5-speed gearbox and limited-slip differential. Pick RWD, AWD or FWD on the track screen. Weather changes during the race and affects grip.

## Racing line (how it works)

`src/js/racingline.js` turns the track's centreline into a path and a safe speed for every point along it. The path is found by nudging control points sideways (coarse to fine) to cut the estimated lap time, within 11.5 m of the centre and never tighter than an 8 m radius, so a hairpin makes it swing wide. The safe speed comes from the path's own radius at 17 m/s² of cornering, then braking is worked backwards from every corner at 14 m/s². Those two numbers are set a little under what `physics.js` manages (about 19 and 20), which I measured by running the car model on circles and in a straight-line stop. In a test with the real physics and a pursuit bot, driving at the line's speed held it with 5-8° of slip on all three tracks and all three cars; 10% faster slid more in 8 of those 9 combinations (the ninth peaks in a hairpin, where speed makes no difference).

The colour is your speed against that safe speed: green up to 90%, amber at 100%, red from 110%. Treat it as a guide to braking points and corner speed; it is an estimate, not a perfect lap.

## Performance notes (for whoever edits this next)

- Anything repeated many times is an instanced mesh, not one mesh each: trees, mountains, start squares, rail posts, grass. A mesh per tree meant about 700 draw calls a frame; it is about 80 now. The tree leaf shader reads `instanceMatrix`, so it can only be used on an `InstancedMesh`.
- Anything that lives with a track (geometry, materials, instanced buffers) is freed in `buildTrack`. Materials shared by every track go in `KEEP`.
- `TG` holds the road's tangent at each sample and `roadNear()` answers "is this spot near the road" from a grid. Use them instead of `path.getTangentAt` or scanning `P` in anything that runs per sample or per frame.
- A map with `run:1` is a point-to-point road (an open spline, one car, a finish line) instead of a loop; `w` is its half-width and `lead`/`tail` the road before the start and after the finish. Control points `[x, z, height]` make it a mountain road. Code that walks the road goes through `wrapI` so it clamps at the ends instead of wrapping. `WHISKER_PASS` in `02-tracks.js` is written as straights and bends and turned into control points by `trace3`; replace it with a traced centreline to make the road exact. Roads that run side by side need 45 m between them (`BENCH`, `CUT` in `04-terrain.js`).
- The minimap road is drawn once per track into `roadImg`; a paused game redraws only when `dirty` is set.
- `docs/CODE-REVIEW.md` has the measured before and after numbers and the list of things left undone. `npm test` has budgets for the draw-call, triangle and per-frame counts, so a regression shows up as a failing test.

## Languages

English and Korean (한국어). The game starts in Korean if your browser is set to Korean, otherwise in English. You can switch on the title screen, and your choice is saved in your browser. WASD also works while your keyboard is in Hangul mode.

## Run it yourself

It loads [three.js](https://threejs.org) r128 from a CDN, so you need an internet connection. Open it through a web server (such as GitHub Pages, or `python3 -m http.server` in this folder): opened straight from disk, the browser blocks the sound and texture files. There is no build step: the page loads the scripts below directly.

```
index.html                           the page
src/
  css/style.css                      how it looks
  js/
    loader.js                        loading screen and preloading (runs first)
    physics.js                       car and weather model (pure maths, also runs in Node)
    racingline.js                    racing line and safe speeds (pure maths, also runs in Node)
    game/                            how it plays: 17 classic scripts that share one scope and run in this order
      01-scene.js                   the three.js globals, renderer, scene, camera, mesh helper
      02-tracks.js                  track layouts (the loops and Whisker Pass), road-surface textures, strip and kerb builders
      03-shaders.js                 shader helper, sky, tree materials
      04-terrain.js                 terrain height (hills and flat lake shore; the mountain hillside with the road cut into it), nearby-road grid
      05-trackside.js               rails, skid marks, racing-line ribbon
      06-build-track.js             builds the whole world for one track
      07-car-model.js               the Jjaemu car model
      08-strings-and-menu.js        English and Korean strings, menu, language
      09-player.js                  cars, drift, sparks, input, pause
      10-audio.js                   engine sound, meow, AudioContext
      11-session.js                 start, restart, reset, orientation
      12-overlays.js                speed streaks and the minimap
      13-ai.js                      collisions and the rivals
      14-hud.js                     lap clock and readouts
      15-weather.js                 sky, fog, rain, wet road
      16-driving.js                 nearest road sample, rail collisions, line colouring, physics step, pose
      17-main.js                    frame loop, finish, camera, boot
assets/
  audio/                             engine loops and the meow
  images/                            logos and button art
  textures/                          the car's textures, from the papercraft sheet
docs/CODE-REVIEW.md                  the code review: what was measured, fixed and left undone
licenses/engine-audio.txt            licence for the engine sound
tests/                               run with `npm test` (Node 18 or newer, no dependencies)
package.json
```

The `game/` files are one program cut along its natural seams, not modules: they share every top-level name, and the order in `index.html` is the order the code runs, so a new file goes where its dependencies already exist.

## Tests

```
npm test                       # everything, about 15 seconds
node tests/run.js features     # only the files whose name contains "features"
```

The tests run the real game files in Node against a mock of three.js and the page (`tests/harness.js`, which reads the script list from `index.html`). They check behaviour (pause, rails, racing line, skid marks, loading screen), geometry (the lake, mountains, road), and the work asked of the renderer: draw calls, triangles, buffer uploads, DOM writes. They cannot see pixels or measure GPU time, so the game still needs a look in a real browser.

To host it with GitHub Pages:

1. Put this folder's contents in the top level of a public repository (`tests/`, `docs/` and `package.json` are optional).
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`, and save.

## Credits

Engine sound (Ferrari 458 recordings and mixing) adapted from [markeasting/engine-audio](https://github.com/markeasting/engine-audio), MIT License, see `licenses/engine-audio.txt`.

The car is a low-poly take on the **째무자동차 종이모형** (Jjaemu car papercraft) sheet, using its artwork as textures.

Sound Effect by [SOUND_GARAGE](https://pixabay.com/users/sound_garage-47313534/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184) from [Pixabay](https://pixabay.com//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184).

Jjaemu's name, likeness and the papercraft artwork belong to their respective owners. Please ask them before reusing any of it.
