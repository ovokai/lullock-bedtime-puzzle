# Lullock — the bedtime puzzle that dims you to sleep

![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)
![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ovokai/lullock-bedtime-puzzle/rank.svg)
![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ovokai/lullock-bedtime-puzzle/reward.svg)

Entry for [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) on make.fun.

## The game

One slow session, no score, no timer, no fail state, no fast action. A ring
of eight coloured petals turns around a soft moon. Drag the ring slowly — or
use the left and right arrow keys — and match each petal to its pale twin
glyph on the ring band. When a petal finds its home it settles, glows, and
answers with one soft chime; the night deepens a step and the low hum gets a
little quieter. When all eight petals are home, the ring rests and the
session closes on three slow breaths — four seconds in, six seconds out —
then good night. Press R to begin a new night.

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome. No install, no network: every file the game loads lives under
`game/`, and the sound is synthesised in the browser with WebAudio.

```sh
node serve.ts
# open http://localhost:8080
```

Mouse and keyboard: drag the ring, or ← / → to turn it one slot at a time,
R to start again after the breathing cue.

## How it is built

Plain static files under `game/`, zero dependencies, no build step:

- `game/index.html` — page shell and canvas
- `game/styles.css` — quiet page styling
- `game/src/config.js` — palette, pacing, the eight petals
- `game/src/puzzle.js` — ring rotation and settling
- `game/src/render.js` — night sky, moon, ring, breathing screen
- `game/src/audio.js` — synthesised pad and settle chimes
- `game/src/breathing.js` — the closing breathing cue
- `game/src/input.js` — drag and arrow-key turning
- `game/src/shots.js` — screenshot presets, reached by playing the real puzzle
- `game/src/main.js` — entry point and frame loop

`main.ts` at the repository root copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the vendored make.fun
library (`vendor/makefun-game.ts`).

## License

MIT — see [LICENSE](LICENSE).
