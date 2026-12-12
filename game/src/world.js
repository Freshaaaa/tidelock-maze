// TIDELOCK rules: chart five drowned mazes before the tide clock runs out.
// Collect every brass key to unseal the coral exit gate; gems buy seconds;
// violet sentries patrol the corridors and steal time on contact. The chart
// (explored set) fills as you move. Pure logic, no drawing, no browser.
import { BONUS, LEVELS, PLAYER, SCORE } from './config.js';
import { shuffle } from './random.js';

export const EVENT_KEY = 1;
export const EVENT_GEM = 2;
export const EVENT_SENTRY = 4;
export const EVENT_CHART_DONE = 8;
export const EVENT_DROWNED = 16;
export const EVENT_WON = 32;
export const EVENT_LOCKED = 64;

export const DIRS = [
  { x: 0, y: -1, bit: 1, opp: 4, name: 'N' },
  { x: 1, y: 0, bit: 2, opp: 8, name: 'E' },
  { x: 0, y: 1, bit: 4, opp: 1, name: 'S' },
  { x: -1, y: 0, bit: 8, opp: 2, name: 'W' },
];

function generateMaze(random, cols, rows) {
  // walls[i] is a bitmask of standing walls (N=1,E=2,S=4,W=8).
  const walls = new Array(cols * rows).fill(15);
  const seen = new Array(cols * rows).fill(false);
  const stack = [0];
  seen[0] = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const cx = cur % cols, cy = (cur / cols) | 0;
    const options = [];
    for (const d of DIRS) {
      const nx = cx + d.x, ny = cy + d.y;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!seen[ny * cols + nx]) options.push(d);
    }
    if (!options.length) { stack.pop(); continue; }
    const d = options[Math.floor(random() * options.length)];
    const nxt = (cy + d.y) * cols + (cx + d.x);
    walls[cur] &= ~d.bit;
    walls[nxt] &= ~d.opp;
    seen[nxt] = true;
    stack.push(nxt);
  }
  // Braid: knock out ~14% of remaining inner walls so the chart has loops,
  // shortcuts and real route choices instead of one forced corridor.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    for (const d of [DIRS[1], DIRS[2]]) {
      const nx = x + d.x, ny = y + d.y;
      if (nx >= cols || ny >= rows) continue;
      if ((walls[i] & d.bit) && random() < 0.14) {
        walls[i] &= ~d.bit;
        walls[ny * cols + nx] &= ~d.opp;
      }
    }
  }
  return walls;
}

export function neighbours(state, x, y) {
  const out = [];
  const w = state.walls[y * state.cols + x];
  for (const d of DIRS) if (!(w & d.bit)) out.push({ x: x + d.x, y: y + d.y, dir: d });
  return out;
}

// Breadth-first route between two cells; returns a list of cells (excluding start).
export function findPath(state, sx, sy, tx, ty) {
  const { cols, rows } = state;
  const prev = new Int32Array(cols * rows).fill(-2);
  const queue = [sy * cols + sx];
  prev[sy * cols + sx] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur === ty * cols + tx) break;
    const cx = cur % cols, cy = (cur / cols) | 0;
    for (const n of neighbours(state, cx, cy)) {
      const ni = n.y * cols + n.x;
      if (prev[ni] === -2) { prev[ni] = cur; queue.push(ni); }
    }
  }
  const target = ty * cols + tx;
  if (prev[target] === -2) return [];
  const path = [];
  for (let cur = target; cur !== -1; cur = prev[cur]) path.push({ x: cur % cols, y: (cur / cols) | 0 });
  path.reverse();
  path.shift();
  return path;
}

function distances(state, sx, sy) {
  const dist = new Int32Array(state.cols * state.rows).fill(-1);
  const queue = [sy * state.cols + sx];
  dist[sy * state.cols + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head], cx = cur % state.cols, cy = (cur / state.cols) | 0;
    for (const n of neighbours(state, cx, cy)) {
      const ni = n.y * state.cols + n.x;
      if (dist[ni] < 0) { dist[ni] = dist[cur] + 1; queue.push(ni); }
    }
  }
  return dist;
}

export function createWorld(random) {
  const state = {
    level: 0, cols: 0, rows: 0, walls: [], explored: new Set(), trail: [],
    player: { x: 0, y: 0, px: 0, py: 0, tx: 0, ty: 0, moving: false, face: 1 },
    exit: { x: 0, y: 0 }, keys: [], gems: [], sentries: [],
    keysGot: 0, gemsGot: 0, steps: 0, totalSteps: 0, score: 0,
    timeLeft: 0, timeTotal: 0, elapsed: 0, totalElapsed: 0,
    queue: [], path: [], banner: '', bannerT: 0, flash: 0, hurtT: 0,
    finished: false, won: false, chartTime: 0, parSteps: 0,
  };

  function reveal(cx, cy) {
    const r = PLAYER.revealRadius;
    for (let y = Math.max(0, cy - r); y <= Math.min(state.rows - 1, cy + r); y++)
      for (let x = Math.max(0, cx - r); x <= Math.min(state.cols - 1, cx + r); x++)
        if (Math.abs(x - cx) + Math.abs(y - cy) <= r + 1) state.explored.add(y * state.cols + x);
  }

  function loadChart(level) {
    const cfg = LEVELS[level];
    state.level = level;
    state.cols = cfg.cols; state.rows = cfg.rows;
    state.walls = generateMaze(random, cfg.cols, cfg.rows);
    state.explored = new Set(); state.trail = [];
    state.player = { x: 0, y: cfg.rows - 1, px: 0, py: cfg.rows - 1, tx: 0, ty: cfg.rows - 1, moving: false, face: 1 };
    state.exit = { x: cfg.cols - 1, y: 0 };
    state.keysGot = 0; state.gemsGot = 0; state.steps = 0;
    state.timeLeft = cfg.tide; state.timeTotal = cfg.tide; state.chartTime = 0;
    state.queue = []; state.path = []; state.finished = false; state.hurtT = 0;
    const dist = distances(state, 0, cfg.rows - 1);
    state.parSteps = dist[cfg.cols - 1];
    // Scatter keys/gems/sentries on far, spread-out cells (never start/exit).
    const cells = [];
    for (let y = 0; y < cfg.rows; y++) for (let x = 0; x < cfg.cols; x++) {
      if ((x === 0 && y === cfg.rows - 1) || (x === cfg.cols - 1 && y === 0)) continue;
      cells.push({ x, y, d: dist[y * cfg.cols + x] });
    }
    shuffle(random, cells);
    cells.sort((a, b) => b.d - a.d);
    const taken = new Set();
    const pick = (minGap) => {
      for (const c of cells) {
        const id = c.y * cfg.cols + c.x;
        if (taken.has(id)) continue;
        let ok = true;
        for (const t of taken) {
          const tx = t % cfg.cols, ty = (t / cfg.cols) | 0;
          if (Math.abs(tx - c.x) + Math.abs(ty - c.y) < minGap) { ok = false; break; }
        }
        if (ok) { taken.add(id); return { x: c.x, y: c.y, got: false }; }
      }
      return null;
    };
    state.keys = [];
    for (let i = 0; i < cfg.keys; i++) { const k = pick(5); if (k) state.keys.push(k); }
    state.gems = [];
    for (let i = 0; i < cfg.gems; i++) { const g = pick(2); if (g) state.gems.push(g); }
    state.sentries = [];
    for (let i = 0; i < cfg.sentries; i++) {
      const s = pick(6);
      if (s) state.sentries.push({ x: s.x, y: s.y, px: s.x, py: s.y, tx: s.x, ty: s.y, wait: random() * 0.6, speed: 1.7 + level * 0.22 });
    }
    reveal(state.player.x, state.player.y);
    state.trail.push({ x: state.player.x, y: state.player.y });
    state.banner = cfg.name;
    state.bannerT = 2.4;
  }

  function reset() {
    state.score = 0; state.totalSteps = 0; state.totalElapsed = 0; state.elapsed = 0;
    state.won = false;
    loadChart(0);
  }

  function tryStep(dir) {
    const p = state.player;
    const w = state.walls[p.y * state.cols + p.x];
    if (w & dir.bit) return false;
    p.tx = p.x + dir.x; p.ty = p.y + dir.y; p.moving = true;
    if (dir.x) p.face = dir.x;
    return true;
  }

  function arrive() {
    const p = state.player;
    p.x = p.tx; p.y = p.ty; p.px = p.x; p.py = p.y; p.moving = false;
    state.steps++; state.totalSteps++;
    state.score = Math.max(0, state.score - SCORE.stepPenalty);
    reveal(p.x, p.y);
    const last = state.trail[state.trail.length - 1];
    if (!last || last.x !== p.x || last.y !== p.y) state.trail.push({ x: p.x, y: p.y });
    let events = 0;
    for (const k of state.keys) if (!k.got && k.x === p.x && k.y === p.y) {
      k.got = true; state.keysGot++;
      state.score += SCORE.key; state.timeLeft += BONUS.keySeconds;
      state.banner = state.keysGot >= state.keys.length ? 'EXIT GATE UNSEALED!' : `BRASS KEY ${state.keysGot}/${state.keys.length}  +${BONUS.keySeconds}s`;
      state.bannerT = 1.6; events |= EVENT_KEY;
    }
    for (const g of state.gems) if (!g.got && g.x === p.x && g.y === p.y) {
      g.got = true; state.gemsGot++;
      state.score += SCORE.gem; state.timeLeft += BONUS.gemSeconds;
      events |= EVENT_GEM;
    }
    if (p.x === state.exit.x && p.y === state.exit.y) {
      if (state.keysGot >= state.keys.length) {
        state.score += SCORE.chart + Math.floor(state.timeLeft) * SCORE.secondLeft;
        events |= EVENT_CHART_DONE;
        if (state.level >= LEVELS.length - 1) { state.finished = true; state.won = true; events |= EVENT_WON; }
        else loadChart(state.level + 1);
      } else {
        state.banner = `SEALED — ${state.keys.length - state.keysGot} KEY(S) STILL OUT THERE`;
        state.bannerT = 1.6; events |= EVENT_LOCKED;
      }
    }
    return events;
  }

  // dir: a DIRS entry or null (held key). sprint: boolean.
  function step(dt, dir, sprint) {
    if (state.finished) return 0;
    let events = 0;
    state.elapsed += dt; state.totalElapsed += dt; state.chartTime += dt;
    state.timeLeft -= dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.flash > 0) state.flash -= dt;
    if (state.hurtT > 0) state.hurtT -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0; state.finished = true; state.won = false;
      return EVENT_DROWNED;
    }
    const p = state.player;
    if (!p.moving) {
      let next = null;
      if (dir) { state.path = []; next = dir; }
      else if (state.queue.length) next = state.queue.shift();
      else if (state.path.length) {
        const cell = state.path.shift();
        next = DIRS.find((d) => p.x + d.x === cell.x && p.y + d.y === cell.y) || null;
        if (!next) state.path = [];
      }
      if (next) tryStep(next);
    }
    if (p.moving) {
      const speed = PLAYER.cellsPerSecond * (sprint ? PLAYER.sprintMultiplier : 1);
      const dx = p.tx - p.px, dy = p.ty - p.py;
      const distLeft = Math.hypot(dx, dy);
      const move = speed * dt;
      if (move >= distLeft) events |= arrive();
      else { p.px += (dx / distLeft) * move; p.py += (dy / distLeft) * move; }
    }
    // Sentries wander toward random far cells, replanning at each arrival.
    for (const s of state.sentries) {
      if (s.px === s.tx && s.py === s.ty) {
        s.wait -= dt;
        if (s.wait <= 0) {
          const opts = neighbours(state, s.x, s.y);
          if (opts.length) {
            const n = opts[Math.floor(random() * opts.length)];
            s.tx = n.x; s.ty = n.y;
          }
          s.wait = 0.15 + random() * 0.5;
        }
      } else {
        const dx = s.tx - s.px, dy = s.ty - s.py;
        const d = Math.hypot(dx, dy), move = s.speed * dt;
        if (move >= d) { s.px = s.tx; s.py = s.ty; s.x = s.tx; s.y = s.ty; }
        else { s.px += (dx / d) * move; s.py += (dy / d) * move; }
      }
      if (state.hurtT <= 0 && Math.hypot(s.px - p.px, s.py - p.py) < 0.55) {
        state.timeLeft = Math.max(0, state.timeLeft - BONUS.sentryPenaltySeconds);
        state.hurtT = 1.6; state.flash = 0.45;
        state.banner = `SENTRY! TIDE STEALS ${BONUS.sentryPenaltySeconds} SECONDS`;
        state.bannerT = 1.6;
        events |= EVENT_SENTRY;
      }
    }
    return events;
  }

  function queueDir(dir) { if (state.queue.length < 3) state.queue.push(dir); }
  function routeTo(x, y) {
    const p = state.player;
    state.path = findPath(state, p.moving ? p.tx : p.x, p.moving ? p.ty : p.y, x, y);
    state.queue = [];
    return state.path.length;
  }
  function mapPercent() {
    return Math.round((state.explored.size / (state.cols * state.rows)) * 100);
  }

  reset();
  return { state, reset, step, queueDir, routeTo, mapPercent, loadChart };
}
