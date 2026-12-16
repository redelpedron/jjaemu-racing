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

- Three tracks to pick from (Catnip Lake, Kitty Ears, Fishy Treat), each with its own best time
- Wind streaks and an edge blur above 90% of top speed
- Three laps against three rival Jjaemus
- 5-speed automatic gearbox and engine sound
- Motorsport-style telemetry HUD: speed, gear, RPM (the bar turns red at the rev limiter), a throttle bar, lap and position, and lap times (current, last and best)
- Minimap showing all four racers
- Warning for going the wrong way
- Cat-ear rails (orange and cream cushions) run along both road edges, so there is nothing to cut across or crash into beyond them. Rubbing a rail scrapes off speed, more the squarer you hit it, and cancels a drift. The kerb just inside the rail has less grip
- Racing line (switch it on or off in the pause menu; on by default): a ribbon along a smooth out-in-out path that is green while your speed is safe for what is ahead, amber at the limit and red where you need to brake or lift. The red starts at your braking point and fades as you slow down. It reads the weather too: the limits drop on a wet road
- Racers bump into each other with a meow: you and the rivals, and rivals into each other (quieter the further away they are)
- A hard hit on a rail (more than about 22 km/h straight into it) gets a meow too, louder the harder the hit, at most one a second. Glancing scrapes stay silent
- A loading screen with a progress bar covers the start: it preloads the logo, button art and engine and meow sounds, decodes the sounds, waits for the car textures and compiles the shaders, then fades out on a ready title screen. If something can't load (offline, no WebGL) it says so and offers a retry
- Your best race time and best lap are saved in your browser, per track
- Swaying grass, blossom trees, a rippling pond, mountains and a sunny sky

The trees stand behind the rails, so they need no collision of their own.

## Driving model (simplified)

`physics.js` runs at 240 Hz: per-wheel tyre grip, slip, temperature and wear; sprung body with bump/rebound damping and anti-roll bars; weight transfer; downforce and drag tables shaped after typical CFD trends (not a CFD run of this car), including slipstream; torque curve, 5-speed gearbox and limited-slip differential. Pick RWD, AWD or FWD on the track screen. Weather changes during the race and affects grip.

## Racing line (how it works)

`racingline.js` turns the track's centreline into a path and a safe speed for every point along it. The path is found by nudging control points sideways (coarse to fine) to cut the estimated lap time, within 11.5 m of the centre and never tighter than an 8 m radius, so a hairpin makes it swing wide. The safe speed comes from the path's own radius at 17 m/s² of cornering, then braking is worked backwards from every corner at 14 m/s². Those two numbers are set a little under what `physics.js` manages (about 19 and 20), which I measured by running the car model on circles and in a straight-line stop. In a test with the real physics and a pursuit bot, driving at the line's speed held it with 5-8° of slip on all three tracks and all three cars; 10% faster started to slide.

The colour is your speed against that safe speed: green up to 90%, amber at 100%, red from 110%. Treat it as a guide to braking points and corner speed; it is an estimate, not a perfect lap.

## Performance notes (for whoever edits this next)

- Anything repeated many times is an instanced mesh, not one mesh each: trees, mountains, start squares, rail posts, grass. A mesh per tree meant about 700 draw calls a frame; it is about 80 now. The tree leaf shader reads `instanceMatrix`, so it can only be used on an `InstancedMesh`.
- Anything that lives with a track (geometry, materials, instanced buffers) is freed in `buildTrack`. Materials shared by every track go in `KEEP`.
- `TG` holds the road's tangent at each sample and `roadNear()` answers "is this spot near the road" from a grid. Use them instead of `path.getTangentAt` or scanning `P` in anything that runs per sample or per frame.
- The minimap road is drawn once per track into `roadImg`; a paused game redraws only when `dirty` is set.
- `CODE-REVIEW.md` has the measured before and after numbers and the list of things left undone.

## Languages

English and Korean (한국어). The game starts in Korean if your browser is set to Korean, otherwise in English. You can switch on the title screen, and your choice is saved in your browser. WASD also works while your keyboard is in Hangul mode.

## Run it yourself

The game is `index.html`, `style.css`, `loader.js`, `racingline.js` and `game.js`, with the logos, button art and sounds in the `assets` folder. It loads [three.js](https://threejs.org) r128 from a CDN, so you need an internet connection. Open it through a web server (such as GitHub Pages): opened straight from disk, the browser blocks the sound files.

```
index.html   the page
style.css    how it looks
physics.js   car and weather model
racingline.js  racing line and safe speeds (pure maths)
loader.js    loading screen and preloading
game.js      how it plays
README.md
LICENSE-engine-audio.txt
assets/
  images/   logos and button art
  audio/    engine loops and meow
```

To host it with GitHub Pages:

1. Put `index.html`, `style.css`, `physics.js`, `racingline.js`, `loader.js`, `game.js` and the whole `assets` folder in the top level of a public repository, along with `README.md` and `LICENSE-engine-audio.txt`.
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`, and save.

## Credits

Engine sound (Ferrari 458 recordings and mixing) adapted from [markeasting/engine-audio](https://github.com/markeasting/engine-audio), MIT License, see `LICENSE-engine-audio.txt`.

The car is a low-poly take on the **째무자동차 종이모형** (Jjaemu car papercraft) sheet, using its artwork as textures.

Sound Effect by [SOUND_GARAGE](https://pixabay.com/users/sound_garage-47313534/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184) from [Pixabay](https://pixabay.com//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184).

Jjaemu's name, likeness and the papercraft artwork belong to their respective owners. Please ask them before reusing any of it.
