# Magma Meadow — Cinder Cup

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/E29A/kart-racer-v1/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/E29A/kart-racer-v1/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original kart racer for the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

Eight critter racers — Cinder the salamander, Mint the axolotl, Bramble
the badger, Nix the frog, Wren the bird, Tock the beetle, Rook the fox
and Zephyr the hare — race three laps around the Cinder Loop, a violet
ribbon track cut through a green meadow around a lava pond.

- **Grid start** under the FINISH arch, live places, lap counter and
  standings strip, minimap with all eight karts.
- **Drift** through corners to charge three spark tiers (white, amber,
  cyan) and release for a mini-turbo; a full meter fires the
  Afterburner.
- **Cinder Crates** on the racing line hold six original items: Spark
  Pod, Slag Slick, Geyser Coil, Magnet Mine, Bramble Wall and Comet
  Charge. The roulette favours whoever is losing.
- Boost pads, off-road meadow drag, kart-to-kart bumps, spin-outs,
  wrong-way warning, synthesized engine and effects, podium finish
  with your time and best lap.

## Play

Static files, no build step, no network. Serve `game/` with any static
server, or open `game/index.html` in desktop Chrome.

- `WASD` / arrows: drive and steer (or hold the mouse off-centre)
- `Shift`: drift · `E` / click item slot: use item
- `Space`: Afterburner at full meter · `R`: reset to track · `Esc`: menu

## Structure

- `game/src/track.js` — Cinder Loop spline, arc-length samples, progress
- `game/src/racers.js` — eight-racer roster, kart physics, drift, AI
- `game/src/items.js` — Cinder Crates, boost pads, item roulette
- `game/src/render.js` — meadow, lava pond, track, karts, HUD, minimap
- `game/src/audio.js` — WebAudio synth engine, zaps, fanfare
- `game/src/main.js` — countdown, laps, places, collisions, podium
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. All art is drawn in code; all sound is synthesized.
