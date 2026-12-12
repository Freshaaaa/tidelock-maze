# 1. ⚓ TIDELOCK — 2. Chart the Drowned Maze, 3. Grab Every Brass Key, 4. Unseal the Coral Exit, 5. Beat the Rising Tide

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200) [![rank](https://make.fun/badge/best-maze-game-20261212-1200/rank.svg?owner=Freshaaaa&repo=tidelock-maze)](https://make.fun/bounty/best-maze-game-20261212-1200) [![reward](https://make.fun/badge/best-maze-game-20261212-1200/reward.svg?owner=Freshaaaa&repo=tidelock-maze)](https://make.fun/bounty/best-maze-game-20261212-1200)


A complete, original maze game that plays offline in a desktop browser from
static files — no network, no libraries, keyboard and mouse.

You are a brass-helmeted cartographer racing a tide clock through five
drowned survey charts. Each maze is fully visible as neon ink on deep-sea
paper, but your own chart (right panel) only inks in where you have actually
been — the map fills as you go, with a live **% charted** counter.

## How it plays

- **Goal:** collect every 🔑 brass key in the chart to unseal the coral
  **EXIT** gate, then reach it before the 🌊 tide clock hits zero.
- **Counted run:** huge tide timer, steps, keys, gems, score, map % and
  chart number are on screen at all times. Every step costs 2 points;
  seconds left convert to score when a chart clears.
- **Time economy:** keys +8s, ◆ gems +3s, violet sentry eyes steal 6s on
  contact. Sprint with SHIFT to outrun the tide.
- **Five charts:** Shallow Reach → The Salt Stairs → Drowned Arcade → The
  Brass Vaults → Tidelock Itself. Bigger mazes, more keys, more sentries.
- **Controls:** WASD / arrow keys (hold to run, tap for one cell), SHIFT
  sprint, **click any cell** and the cartographer routes there along a
  dotted path, P/ESC pause, R restart, SPACE start.
- **Compass:** always points to the nearest key (then the exit) with the
  cell distance, so the way out is always worth finding.

Mazes are generated per seed (recursive backtracker + braided loops for real
route choices); `?seed=N` reproduces a set of charts exactly.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or just open `game/index.html` in Chrome. `node main.ts` (Node 22+) copies
`game/` + `screenshots/` to `/output` and writes the make.fun dossier.

## Layout

- `game/index.html` + `game/src/*.js` — the whole game (config, seeded RNG,
  world rules, input, canvas renderer, screenshot staging).
- `screenshots/` — four real renders staged by the game's own autopilot
  (`?shot=start|play|deep|end&seed=7`, see `shots.json`).
- `vendor/makefun-game.ts` — make.fun kit library, unchanged.

MIT licensed. All art is drawn in code; all sound is WebAudio bleeps.
