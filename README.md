# Jungle Temple — Monsoon Maze

[![Jungle Temple](https://img.shields.io/badge/make.fun-Jungle%20Temple-brightgreen)](https://github.com/h663244-gif/jungle-temple-makefun-v12)
[![Rank](https://img.shields.io/badge/rank-unranked-lightgrey)](https://github.com/h663244-gif/jungle-temple-makefun-v12)
[![Reward](https://img.shields.io/badge/reward-%24100%20pool-gold)](https://github.com/h663244-gif/jungle-temple-makefun-v12)

An original 2D canvas maze game in a vine-covered stone temple, built for
the make.fun best-maze-game bounty (best-maze-game-20261212-1200).
No network, no libraries, no build step: plain static files under `game/`.

## Play

You are an explorer in a jungle temple. Collect every idol shard ◆,
light the stone dials ①②③ **in numbered order** to grind open the stone
gates ✦, and reach the golden EXIT. The monsoon runs on a visible timer:
low paths (≈) flood, and stepping into flood water costs a heart. Rope
bridges (▬) collapse behind you, so a wrong turn can cost the way back.
Six seeded temples grow larger and wetter: Canopy Gate, Sunken Court,
Dial Chamber, Monsoon Gallery, Vine Vault and the Golden Sanctum.

A wrong dial resets the dial sequence. Waiting out the flood (Space) is
sometimes the fastest move. The map in the sidebar fills in only where
you have explored, and the HUD counts TIME, MOVES and MAP % on every run.

## Controls

- Move one step: arrow keys or WASD, or click a neighbouring cell
  (click any reachable cell to take one step toward it)
- Wait out the flood: Space
- Hint (first step of the best route): H or the Hint button
- Start / next temple: Enter or click
- New Run, Sound on/off: the sidebar buttons

## Features

- 6 deterministic seeded levels, every one proven solvable by the same
  breadth-first search the autopilot and the hint use (position, dial
  order, shards held, collapsed bridges and monsoon tick)
- Rotating stone dials in sequence, gates, idol shards gating the exit
- Monsoon cycle with a visible DRY / RAIN / FLOOD timer and flooded
  low paths that cost a heart
- Collapsing rope bridges, explored-map minimap with MAP %, timed and
  counted runs (TIME + MOVES in the HUD), hearts, win and game-over
  screens, best-clear time kept in the browser
- WebAudio oscillator sounds only — no audio files
- Scripted play-testing API: `window.TEMPLE_MAZE` exposes `getWorld`,
  `findPath` and `stepPlayer`

## Screenshots

Four real renders of the game's own code in headless Chrome
(1280×720 JPEG), taken with a CDP script in the tooling directory:
`1-cover.jpg` (title / start), `2-play.jpg` (mid-run, dial lit, RAIN
timer), `3-map.jpg` (later temple, map mostly filled), `4-win.jpg`
(win overlay). Nothing was edited or composited.

## Run the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the kit's vendored `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — page, HUD, sidebar map, overlays
- `game/src/config.js` — tuning, levels, palette
- `game/src/rng.js` — seeded random
- `game/src/maze.js` — maze carving, braiding, distances
- `game/src/dials.js` — dial sequence and gates
- `game/src/world.js` — rules, flood, bridges, search, explored map
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — temple drawing
- `game/src/minimap.js` — the filling map
- `game/src/audio.js` — WebAudio oscillator sounds
- `game/src/shots.js` — deterministic `?shot=` scenes
- `game/src/main.js` — boot, loop, HUD, screens
