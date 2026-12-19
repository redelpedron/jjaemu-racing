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
| Steer | A ◀ / D ▶ | A / D |
| Jump (with a meow) | Jump | Space |
| Drift | Hold A or D, tap Jump | Hold A or D, tap Space |
| Pause | ❚❚ | P or Esc |

Keep holding the direction after landing to drift. The sparks turn blue, then orange: let go for a boost.

On phones, tap 🔄 to switch between portrait and landscape.

## Tracks

- **Catnip Lake, Kitty Ears, Fishy Treat:** three laps around a lake against three rival Jjaemus.
- **Whisker Pass Downhill and Uphill:** a narrow mountain road with five hairpins, driven alone against the clock.

Each track keeps your best time in your browser.

## What's in it

- Real-feeling car handling: tyre grip, wear and temperature, weight transfer, a 5-speed gearbox. Pick rear, front or all-wheel drive.
- Changing weather: rain makes the road slippery.
- A racing line you can switch on or off in the pause menu. It's green when your speed is safe, amber at the limit and red where you need to brake.
- Cat-ear rails along the road. Bumping them slows you down a little; hitting them hard gets a meow.
- A HUD with speed, gear, revs, lap times, a minimap and a gauge for each tyre.
- English and Korean (한국어). The game picks your browser's language, and you can switch on the title screen.

## Run it yourself

There is no build step. Serve the folder with any web server, for example:

```
python3 -m http.server
```

Then open http://localhost:8000. Opening `index.html` straight from disk won't work, because the browser blocks the sound and texture files. The game loads [three.js](https://threejs.org) from a CDN, so you need an internet connection.

To host it on GitHub Pages: go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.

## For developers

```
index.html          the page
src/css/            styles
src/js/loader.js    loading screen
src/js/physics.js   car and weather model
src/js/racingline.js  racing line and safe speeds
src/js/game/        the game, in 17 files that run in the order index.html lists them
assets/             sounds, images and the car's textures
tests/              automated tests
docs/               performance notes
```

Run the tests with `npm test` (Node 18 or newer, nothing to install). They run the real game code against a stand-in for the browser, and they fail if the game starts drawing noticeably more than it does today. They can't see the screen, so still check changes in a real browser.

When you change a script or the CSS, bump the `?v=` number on every file in `index.html` so players' browsers fetch the new files.

## Credits

Engine sound (Ferrari 458 recordings and mixing) adapted from [markeasting/engine-audio](https://github.com/markeasting/engine-audio), MIT License, see `licenses/engine-audio.txt`.

The car is a low-poly take on the **째무자동차 종이모형** (Jjaemu car papercraft) sheet, using its artwork as textures.

Sound Effect by [SOUND_GARAGE](https://pixabay.com/users/sound_garage-47313534/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184) from [Pixabay](https://pixabay.com//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184).

Jjaemu's name, likeness and the papercraft artwork belong to their respective owners. Please ask them before reusing any of it.
