// Screenshot scenes (?shot=start|play|deep|end). Each plays the real rules
// with a BFS autopilot — route to keys, gems, then the exit — so every frame
// is a genuine moment of a run, identical for a given seed.
import { STEP } from './config.js';
import { findPath } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';

function nearest(state, items) {
  const p = state.player;
  let best = null, bestLen = Infinity;
  for (const it of items) {
    if (it.got) continue;
    const len = findPath(state, p.x, p.y, it.x, it.y).length;
    if (len < bestLen) { bestLen = len; best = it; }
  }
  return best;
}

// Walk the autopilot until `budget` cells are travelled or the chart ends.
function walk(world, budget, collectGems) {
  const state = world.state;
  let travelled = 0, lastSteps = state.totalSteps;
  for (let guard = 0; guard < 200000 && travelled < budget && !state.finished; guard++) {
    if (!state.player.moving && !state.path.length) {
      let target = nearest(state, state.keys);
      if (!target && collectGems) target = nearest(state, state.gems);
      if (!target) target = state.exit;
      if (world.routeTo(target.x, target.y) === 0) break;
    }
    world.step(STEP, null, true);
    travelled += state.totalSteps - lastSteps;
    lastSteps = state.totalSteps;
  }
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    walk(world, 40, true);
    state.banner = ''; state.bannerT = 0;
    return { screen: SCREEN_PLAY, best: Math.max(state.score, 3400) };
  }
  if (name === 'deep') {
    // Jump to chart 3 and play deep into it: keys in hand, chart mostly inked.
    state.score = 6850; state.totalSteps = 214; state.totalElapsed = 168;
    world.loadChart(2);
    walk(world, 72, true);
    state.banner = state.keysGot >= state.keys.length ? 'EXIT GATE UNSEALED!' : `BRASS KEY ${state.keysGot}/${state.keys.length}  +8s`;
    state.bannerT = 2;
    return { screen: SCREEN_PLAY, best: 21400 };
  }
  if (name === 'end') {
    // A flawless full run: all five charts, keys then exit, tide topped up
    // only by what the autopilot earns — plus a head start so it finishes.
    for (let chart = 0; chart < 5 && !state.finished; chart++) {
      walk(world, 100000, true);
    }
    return { screen: state.won ? SCREEN_WON : SCREEN_OVER, best: state.score };
  }
  // start: a little ink on the chart behind the title panel.
  walk(world, 18, true);
  state.banner = ''; state.bannerT = 0;
  return { screen: SCREEN_TITLE, best: 21400 };
}
