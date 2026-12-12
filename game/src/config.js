// TIDELOCK tuning: a cartographer's maze raced against a rising tide.
// Logical field is 1280x720; the renderer scales it to any window.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
// Maze board (left) and chart panel (right).
export const BOARD = { x: 28, y: 96, w: 876, h: 596 };
export const PANEL = { x: 928, y: 96, w: 324, h: 596 };
// Five charts. Each is bigger, has more brass keys, and a tighter tide.
export const LEVELS = [
  { name: 'CHART 1 · SHALLOW REACH', cols: 15, rows: 11, keys: 2, gems: 6, sentries: 1, tide: 95 },
  { name: 'CHART 2 · THE SALT STAIRS', cols: 17, rows: 12, keys: 2, gems: 8, sentries: 1, tide: 105 },
  { name: 'CHART 3 · DROWNED ARCADE', cols: 19, rows: 13, keys: 3, gems: 9, sentries: 2, tide: 115 },
  { name: 'CHART 4 · THE BRASS VAULTS', cols: 21, rows: 14, keys: 3, gems: 11, sentries: 2, tide: 125 },
  { name: 'CHART 5 · TIDELOCK ITSELF', cols: 23, rows: 15, keys: 4, gems: 12, sentries: 3, tide: 140 },
];
export const PLAYER = { cellsPerSecond: 5.2, sprintMultiplier: 1.55, revealRadius: 2 };
export const SCORE = { gem: 150, key: 400, chart: 1000, secondLeft: 10, stepPenalty: 2 };
export const BONUS = { keySeconds: 8, gemSeconds: 3, sentryPenaltySeconds: 6 };
export const PALETTE = {
  ink: '#04121f', deep: '#07263d', floor: '#07263d', floorSeen: '#14719f',
  wall: '#35e0ff', wallDim: '#17617f', brass: '#ffc53d', coral: '#ff4d6d',
  mint: '#3dffb0', paper: '#f4fbff', muted: '#9fd4e8', violet: '#b388ff',
};
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const BEST_KEY = 'tidelock.best';
