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
- Warnings for going off track or the wrong way
- Leaving the road slows you down, more the further out you go
- Racers bump into each other with a meow: you and the rivals, and rivals into each other (quieter the further away they are)
- Your best race time and best lap are saved in your browser, per track
- Swaying grass, blossom trees, a rippling pond, mountains and a sunny sky

Trees don't have collision yet.

## Driving model (simplified)

`physics.js` runs at 240 Hz: per-wheel tyre grip, slip, temperature and wear; sprung body with bump/rebound damping and anti-roll bars; weight transfer; downforce and drag tables shaped after typical CFD trends (not a CFD run of this car), including slipstream; torque curve, 5-speed gearbox and limited-slip differential. Pick RWD, AWD or FWD on the track screen. Weather changes during the race and affects grip. Drive out to the mountains and you stop, then return to the track after 5 seconds.

## Languages

English and Korean (한국어). The game starts in Korean if your browser is set to Korean, otherwise in English. You can switch on the title screen, and your choice is saved in your browser. WASD also works while your keyboard is in Hangul mode.

## Run it yourself

The game is `index.html`, `style.css` and `game.js`, with the logos, button art and sounds in the `assets` folder. It loads [three.js](https://threejs.org) r128 from a CDN, so you need an internet connection. Open it through a web server (such as GitHub Pages): opened straight from disk, the browser blocks the sound files.

```
index.html   the page
style.css    how it looks
physics.js   car and weather model
game.js      how it plays
README.md
LICENSE-engine-audio.txt
assets/
  images/   logos and button art
  audio/    engine loops and meow
```

To host it with GitHub Pages:

1. Put `index.html`, `style.css`, `physics.js`, `game.js` and the whole `assets` folder in the top level of a public repository, along with `README.md` and `LICENSE-engine-audio.txt`.
2. Go to **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`, and save.

## Credits

Engine sound (Ferrari 458 recordings and mixing) adapted from [markeasting/engine-audio](https://github.com/markeasting/engine-audio), MIT License, see `LICENSE-engine-audio.txt`.

The car is a low-poly take on the **째무자동차 종이모형** (Jjaemu car papercraft) sheet, using its artwork as textures.

Sound Effect by [SOUND_GARAGE](https://pixabay.com/users/sound_garage-47313534/?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184) from [Pixabay](https://pixabay.com//?utm_source=link-attribution&utm_medium=referral&utm_campaign=music&utm_content=306184).

Jjaemu's name, likeness and the papercraft artwork belong to their respective owners. Please ask them before reusing any of it.
