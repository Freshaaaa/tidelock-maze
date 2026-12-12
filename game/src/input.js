// Keyboard + mouse. Held direction steers continuously; a quick tap is also
// queued as a one-cell step (timestamped, so slow frames never eat a tap).
// Clicking a maze cell routes the cartographer there (handled by main).
import { DIRS } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const KEY_DIR = {
  ArrowUp: DIRS[0], KeyW: DIRS[0],
  ArrowRight: DIRS[1], KeyD: DIRS[1],
  ArrowDown: DIRS[2], KeyS: DIRS[2],
  ArrowLeft: DIRS[3], KeyA: DIRS[3],
};

export function createInput(target, onTapDir, onClickCell) {
  const held = new Map(); // code -> press timestamp
  let actions = 0;
  let sprint = false;

  window.addEventListener('keydown', (event) => {
    const dir = KEY_DIR[event.code];
    if (dir) {
      if (!event.repeat && !held.has(event.code)) {
        held.set(event.code, performance.now());
        onTapDir(dir);
      }
      event.preventDefault();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') sprint = true;
    else if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) actions |= ACTION_RESTART;
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') sprint = false;
  });
  window.addEventListener('blur', () => { held.clear(); sprint = false; });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    if (!onClickCell(x, y)) actions |= ACTION_CONFIRM;
  });

  return {
    // Most recently pressed still-held direction, or null.
    direction() {
      let best = null, bestT = -1;
      for (const [code, t] of held) if (t > bestT) { bestT = t; best = KEY_DIR[code]; }
      return best;
    },
    sprinting() { return sprint; },
    takeActions() { const a = actions; actions = 0; return a; },
  };
}
