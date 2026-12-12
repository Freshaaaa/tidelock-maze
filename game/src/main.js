// TIDELOCK boot + loop. Fixed 1/60 steps, four screens, tiny WebAudio bleeps
// (no audio files). ?seed=N fixes the charts; ?shot=start|play|deep|end
// stages a screenshot scene and sets window.__shotReady.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CHART_DONE, EVENT_DROWNED, EVENT_GEM, EVENT_KEY, EVENT_LOCKED, EVENT_SENTRY, EVENT_WON } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { cellAtPoint, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private mode */ }
}

// --- sound: three oscillators' worth of feedback, created on first input ---
let audio = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.05, slide = 0) {
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator(), g = audio.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(audio.destination);
  osc.start(t); osc.stop(t + dur);
}
function jingle(notes, step = 0.11) {
  notes.forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.06), i * step * 1000));
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    if (++painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0, last = performance.now();

  const input = createInput(canvas,
    (dir) => { if (screen === SCREEN_PLAY) world.queueDir(dir); },
    (x, y) => {
      if (screen !== SCREEN_PLAY) return false;
      const cell = cellAtPoint(world.state, x, y);
      if (!cell) return false;
      world.routeTo(cell.x, cell.y);
      beep(660, 0.05, 'sine', 0.03);
      return true;
    });

  function announce(msg) { status.textContent = msg; }
  function startGame() {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio = null; } }
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Charting. Find the brass keys, then reach the exit before the tide.');
    jingle([392, 523, 659]);
  }
  function endGame(won) {
    screen = won ? SCREEN_WON : SCREEN_OVER;
    if (world.state.score > best) { best = world.state.score; saveBest(best); }
    announce(won ? `All charts clear. Score ${world.state.score}.` : `The tide took the chart. Score ${world.state.score}.`);
    if (won) jingle([523, 659, 784, 1047], 0.14);
    else beep(220, 0.7, 'sawtooth', 0.05, -140);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WON)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Charting.'); }

    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, input.direction(), input.sprinting());
        accumulator -= STEP;
        if (events & EVENT_KEY) { beep(880, 0.12, 'triangle', 0.07); setTimeout(() => beep(1319, 0.14, 'triangle', 0.06), 70); }
        if (events & EVENT_GEM) beep(1568, 0.07, 'sine', 0.04);
        if (events & EVENT_SENTRY) beep(185, 0.25, 'square', 0.05, -60);
        if (events & EVENT_LOCKED) beep(147, 0.18, 'square', 0.045);
        if (events & EVENT_CHART_DONE) jingle([659, 784, 988]);
        if (events & EVENT_WON) endGame(true);
        else if (events & EVENT_DROWNED) endGame(false);
      }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });
  announce('Tidelock. Press Space or click to start charting.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
