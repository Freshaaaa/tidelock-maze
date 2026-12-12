// Drawing only. Neon survey-chart look: cyan ink walls on deep-sea paper,
// brass keys, a coral exit gate, violet sentry eyes. Big numbers everywhere
// so the run reads at thumbnail size.
import { BOARD, FIELD, FONT, LEVELS, PALETTE, PANEL } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WON = 4;

export function boardGeometry(state) {
  const cell = Math.min(BOARD.w / state.cols, BOARD.h / state.rows);
  const w = cell * state.cols, h = cell * state.rows;
  return { cell, x: BOARD.x + (BOARD.w - w) / 2, y: BOARD.y + (BOARD.h - h) / 2, w, h };
}
export function cellAtPoint(state, px, py) {
  const g = boardGeometry(state);
  const cx = Math.floor((px - g.x) / g.cell), cy = Math.floor((py - g.y) / g.cell);
  if (cx < 0 || cy < 0 || cx >= state.cols || cy >= state.rows) return null;
  return { x: cx, y: cy };
}

function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1, ox = 0, oy = 0;
  function resize() {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(str, x, y, size, color, align = 'left', weight = 800) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function panel(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  }

  function drawKey(cx, cy, r, t) {
    ctx.save(); ctx.translate(cx, cy + Math.sin(t * 3 + cx) * 2);
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = r * 0.42; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-r * 0.45, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 1.15, 0);
    ctx.moveTo(r * 0.75, 0); ctx.lineTo(r * 0.75, r * 0.55);
    ctx.moveTo(r * 1.12, 0); ctx.lineTo(r * 1.12, r * 0.7); ctx.stroke();
    ctx.restore();
  }
  function drawGem(cx, cy, r, t) {
    ctx.save(); ctx.translate(cx, cy + Math.sin(t * 4 + cy) * 2);
    ctx.fillStyle = PALETTE.mint;
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.75, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.75, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.38, 0); ctx.lineTo(0, 0); ctx.lineTo(-r * 0.38, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawMaze(state, t) {
    const g = boardGeometry(state);
    panel(BOARD.x - 6, BOARD.y - 6, BOARD.w + 12, BOARD.h + 12, '#062033');
    // Floor: charted cells glow, uncharted stay deep (maze still visible).
    for (let y = 0; y < state.rows; y++) for (let x = 0; x < state.cols; x++) {
      const seen = state.explored.has(y * state.cols + x);
      ctx.fillStyle = seen ? PALETTE.floorSeen : PALETTE.floor;
      ctx.fillRect(g.x + x * g.cell, g.y + y * g.cell, g.cell, g.cell);
      if (seen) {
        ctx.fillStyle = 'rgba(255,255,255,.10)';
        ctx.beginPath(); ctx.arc(g.x + (x + 0.5) * g.cell, g.y + (y + 0.5) * g.cell, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Breadcrumb ink trail.
    ctx.strokeStyle = 'rgba(255,197,61,.55)'; ctx.lineWidth = Math.max(3, g.cell * 0.12);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    state.trail.forEach((c, i) => {
      const px = g.x + (c.x + 0.5) * g.cell, py = g.y + (c.y + 0.5) * g.cell;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    // Click-route preview.
    if (state.path.length) {
      ctx.fillStyle = 'rgba(61,255,176,.8)';
      for (const c of state.path) {
        ctx.beginPath();
        ctx.arc(g.x + (c.x + 0.5) * g.cell, g.y + (c.y + 0.5) * g.cell, Math.max(2.5, g.cell * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Exit gate: coral arch, pulsing beacon, lock count until unsealed.
    const ex = g.x + (state.exit.x + 0.5) * g.cell, ey = g.y + (state.exit.y + 0.5) * g.cell;
    const open = state.keysGot >= state.keys.length;
    const pulse = 1 + Math.sin(t * 5) * 0.12;
    // Beacon beam so the way out is marked from anywhere on the chart.
    const beam = ctx.createLinearGradient(0, ey - g.cell * 2.2, 0, ey);
    beam.addColorStop(0, 'rgba(255,77,109,0)');
    beam.addColorStop(1, open ? 'rgba(61,255,176,.45)' : 'rgba(255,77,109,.45)');
    ctx.fillStyle = beam;
    ctx.fillRect(ex - g.cell * 0.16, ey - g.cell * 2.2, g.cell * 0.32, g.cell * 2.2);
    ctx.strokeStyle = open ? PALETTE.mint : PALETTE.coral; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ex, ey, g.cell * (0.58 + Math.sin(t * 5) * 0.07), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = open ? PALETTE.mint : PALETTE.coral;
    ctx.beginPath(); ctx.arc(ex, ey, g.cell * 0.46 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.arc(ex, ey, g.cell * 0.34, 0, Math.PI * 2); ctx.fill();
    text(open ? 'EXIT' : '🔒', ex, ey + 1, Math.max(11, g.cell * 0.34), open ? PALETTE.mint : PALETTE.coral, 'center', 900);
    if (!open) text(`${state.keysGot}/${state.keys.length}`, ex, ey + g.cell * 0.62, Math.max(11, g.cell * 0.3), PALETTE.brass, 'center', 900);
    // Items.
    for (const k of state.keys) if (!k.got) {
      const kx = g.x + (k.x + 0.5) * g.cell, ky = g.y + (k.y + 0.5) * g.cell;
      ctx.strokeStyle = 'rgba(255,197,61,.65)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(kx, ky, g.cell * (0.44 + Math.sin(t * 4 + kx) * 0.05), 0, Math.PI * 2); ctx.stroke();
      drawKey(kx, ky, g.cell * 0.3, t);
    }
    for (const gm of state.gems) if (!gm.got) drawGem(g.x + (gm.x + 0.5) * g.cell, g.y + (gm.y + 0.5) * g.cell, g.cell * 0.26, t);
    // Walls: thick cyan ink, brighter where charted.
    ctx.lineCap = 'round';
    for (let y = 0; y < state.rows; y++) for (let x = 0; x < state.cols; x++) {
      const w = state.walls[y * state.cols + x];
      const seen = state.explored.has(y * state.cols + x);
      ctx.strokeStyle = seen ? PALETTE.wall : PALETTE.wallDim;
      ctx.lineWidth = Math.max(3, g.cell * 0.14);
      const x0 = g.x + x * g.cell, y0 = g.y + y * g.cell, x1 = x0 + g.cell, y1 = y0 + g.cell;
      ctx.beginPath();
      if (w & 1) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
      if (w & 2) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
      if (w & 4) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
      if (w & 8) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
      ctx.stroke();
    }
    // Sentries: violet eyes.
    for (const s of state.sentries) {
      const sx = g.x + (s.px + 0.5) * g.cell, sy = g.y + (s.py + 0.5) * g.cell;
      ctx.fillStyle = PALETTE.violet;
      ctx.beginPath(); ctx.arc(sx, sy, g.cell * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(sx, sy, g.cell * 0.19, 0, Math.PI * 2); ctx.fill();
      const a = Math.atan2(state.player.py - s.py, state.player.px - s.px);
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath(); ctx.arc(sx + Math.cos(a) * g.cell * 0.08, sy + Math.sin(a) * g.cell * 0.08, g.cell * 0.1, 0, Math.PI * 2); ctx.fill();
    }
    // Player: brass-helmeted cartographer.
    const p = state.player;
    const px = g.x + (p.px + 0.5) * g.cell, py = g.y + (p.py + 0.5) * g.cell;
    const blink = state.hurtT > 0 && Math.floor(t * 14) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.fillStyle = 'rgba(255,197,61,.28)';
    ctx.beginPath(); ctx.arc(px, py, g.cell * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath(); ctx.arc(px, py, g.cell * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2.5, g.cell * 0.07); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.arc(px + p.face * g.cell * 0.1, py - g.cell * 0.04, g.cell * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bff3ff';
    ctx.beginPath(); ctx.arc(px + p.face * g.cell * 0.16, py - g.cell * 0.1, g.cell * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = Math.max(3, g.cell * 0.1);
    ctx.beginPath(); ctx.moveTo(px - g.cell * 0.3, py + g.cell * 0.3); ctx.lineTo(px + g.cell * 0.3, py + g.cell * 0.3); ctx.stroke();
    ctx.globalAlpha = 1;
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,77,109,${state.flash * 0.5})`;
      ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    }
  }

  function drawPanel(state, t) {
    panel(PANEL.x, PANEL.y, PANEL.w, PANEL.h, '#072a42');
    ctx.strokeStyle = PALETTE.wallDim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14); ctx.stroke();
    text('YOUR CHART', PANEL.x + 18, PANEL.y + 28, 21, PALETTE.muted);
    const pct = Math.round((state.explored.size / (state.cols * state.rows)) * 100);
    text(`${pct}%`, PANEL.x + PANEL.w - 18, PANEL.y + 30, 40, PALETTE.mint, 'right', 900);
    text('charted', PANEL.x + PANEL.w - 18, PANEL.y + 58, 15, PALETTE.muted, 'right', 700);
    // Minimap: only charted cells ink in — the map literally fills as you go.
    const mx = PANEL.x + 18, my = PANEL.y + 76, mw = PANEL.w - 36, mh = 238;
    panel(mx, my, mw, mh, PALETTE.ink);
    const cell = Math.min(mw / state.cols, mh / state.rows);
    const oxm = mx + (mw - cell * state.cols) / 2, oym = my + (mh - cell * state.rows) / 2;
    for (let y = 0; y < state.rows; y++) for (let x = 0; x < state.cols; x++) {
      if (!state.explored.has(y * state.cols + x)) continue;
      ctx.fillStyle = '#155e86';
      ctx.fillRect(oxm + x * cell, oym + y * cell, cell, cell);
      const w = state.walls[y * state.cols + x];
      ctx.strokeStyle = PALETTE.wall; ctx.lineWidth = Math.max(1.4, cell * 0.16);
      const x0 = oxm + x * cell, y0 = oym + y * cell;
      ctx.beginPath();
      if (w & 1) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + cell, y0); }
      if (w & 2) { ctx.moveTo(x0 + cell, y0); ctx.lineTo(x0 + cell, y0 + cell); }
      if (w & 4) { ctx.moveTo(x0, y0 + cell); ctx.lineTo(x0 + cell, y0 + cell); }
      if (w & 8) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + cell); }
      ctx.stroke();
    }
    for (const k of state.keys) if (!k.got && state.explored.has(k.y * state.cols + k.x))
      drawKey(oxm + (k.x + 0.5) * cell, oym + (k.y + 0.5) * cell, Math.max(5, cell * 0.42), t);
    if (state.explored.has(state.exit.y * state.cols + state.exit.x)) {
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath(); ctx.arc(oxm + (state.exit.x + 0.5) * cell, oym + (state.exit.y + 0.5) * cell, Math.max(4, cell * 0.4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath(); ctx.arc(oxm + (state.player.px + 0.5) * cell, oym + (state.player.py + 0.5) * cell, Math.max(4, cell * 0.42), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    // Big counted stats.
    const rows = [
      ['🔑 KEYS', `${state.keysGot} / ${state.keys.length}`, PALETTE.brass],
      ['◆ GEMS', `${state.gemsGot} / ${state.gems.length}`, PALETTE.mint],
      ['👣 STEPS', `${state.steps}`, PALETTE.paper],
      ['★ SCORE', `${state.score.toLocaleString()}`, PALETTE.paper],
    ];
    rows.forEach(([label, value, color], i) => {
      const y = PANEL.y + 352 + i * 52;
      text(label, PANEL.x + 18, y, 20, PALETTE.muted);
      text(value, PANEL.x + PANEL.w - 18, y, 34, color, 'right', 900);
    });
    // Compass to nearest key, else the exit.
    const p = state.player;
    let target = null, label = 'EXIT';
    for (const k of state.keys) if (!k.got) {
      const d = Math.abs(k.x - p.x) + Math.abs(k.y - p.y);
      if (!target || d < target.d) target = { x: k.x, y: k.y, d };
    }
    if (!target) { target = { x: state.exit.x, y: state.exit.y, d: Math.abs(state.exit.x - p.x) + Math.abs(state.exit.y - p.y) }; }
    else label = 'KEY';
    const cx = PANEL.x + 52, cy = PANEL.y + PANEL.h - 42;
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
    const ang = Math.atan2(target.y - p.py, target.x - p.px);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = label === 'EXIT' ? PALETTE.coral : PALETTE.brass;
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    text(`${label} · ${target.d} cells`, cx + 44, cy - 12, 22, PALETTE.paper);
    text('WASD / arrows · click to route', cx + 44, cy + 16, 15, PALETTE.muted, 'left', 700);
  }

  function drawTop(state, best) {
    text('⚓ TIDELOCK', 28, 34, 34, PALETTE.paper, 'left', 900);
    text(LEVELS[state.level].name, 28, 68, 17, PALETTE.muted);
    // Tide clock: huge, turns coral under 20s.
    const danger = state.timeLeft < 20;
    panel(500, 10, 280, 76, danger ? '#4a1020' : '#072a42');
    text('🌊 TIDE', 640, 28, 16, PALETTE.muted, 'center');
    text(fmtTime(state.timeLeft), 640, 60, 46, danger ? PALETTE.coral : PALETTE.wall, 'center', 900);
    // Tide bar.
    const frac = Math.max(0, Math.min(1, state.timeLeft / state.timeTotal));
    panel(800, 30, 180, 16, '#0a3552');
    panel(800, 30, 180 * frac, 16, danger ? PALETTE.coral : PALETTE.mint);
    text(`BEST ${best.toLocaleString()}`, 1252, 30, 18, PALETTE.muted, 'right');
    text(`CHART ${state.level + 1}/5`, 1252, 62, 26, PALETTE.brass, 'right', 900);
    if (state.bannerT > 0) {
      ctx.globalAlpha = Math.min(1, state.bannerT);
      panel(290, 104, 700, 44, 'rgba(4,18,31,.88)');
      text(state.banner, 640, 127, 25, PALETTE.brass, 'center', 900);
      ctx.globalAlpha = 1;
    }
  }

  function overlay(state, screen, best) {
    if (screen === SCREEN_PLAY) return;
    ctx.fillStyle = 'rgba(3,14,24,.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(150, 120, 660, 480, 'rgba(7,38,61,.94)');
    ctx.strokeStyle = PALETTE.wall; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(150, 120, 660, 480, 20); ctx.stroke();
    if (screen === SCREEN_TITLE) {
      text('⚓ TIDELOCK', 480, 195, 84, PALETTE.paper, 'center', 900);
      text('CHART THE DROWNED MAZE. BEAT THE TIDE.', 480, 252, 22, PALETTE.wall, 'center', 900);
      const lines = [
        '🔑  Grab every brass key to unseal the coral EXIT gate',
        '◆  Gems buy +3s · keys buy +8s · sentries steal 6s',
        '▦  Your chart fills in as you explore — 5 mazes to clear',
        '➤  WASD / arrows to move · SHIFT to sprint',
        '◎  Click any cell and your cartographer routes there',
      ];
      lines.forEach((l, i) => text(l, 480, 305 + i * 40, 21, PALETTE.paper, 'center', 700));
      panel(310, 512, 340, 58, PALETTE.brass);
      text('▶  START CHARTING', 480, 542, 26, PALETTE.ink, 'center', 900);
      if (best > 0) text(`BEST SCORE ${best.toLocaleString()}`, 480, 590, 17, PALETTE.muted, 'center');
    } else if (screen === SCREEN_PAUSED) {
      text('⏸ PAUSED', 480, 300, 64, PALETTE.paper, 'center', 900);
      text('The tide waits for no one — except now.', 480, 360, 22, PALETTE.muted, 'center', 700);
      text('P / ESC / SPACE to resume · R to restart', 480, 420, 20, PALETTE.wall, 'center', 800);
    } else {
      const won = screen === SCREEN_WON;
      text(won ? '🏆 ALL 5 CHARTS CLEAR!' : '🌊 THE TIDE TOOK THE CHART', 480, 205, 44, won ? PALETTE.brass : PALETTE.coral, 'center', 900);
      text(won ? 'Every gate unsealed. Master cartographer.' : `You reached ${LEVELS[state.level].name}`, 480, 255, 21, PALETTE.muted, 'center', 700);
      const pct = Math.round((state.explored.size / (state.cols * state.rows)) * 100);
      const stats = [
        ['★ SCORE', state.score.toLocaleString()],
        ['⏱ TIME', fmtTime(state.totalElapsed)],
        ['👣 STEPS', `${state.totalSteps}`],
        ['▦ CHARTED', `${pct}%`],
        ['🔑 KEYS', `${state.keysGot}/${state.keys.length}`],
      ];
      stats.forEach(([l, v], i) => {
        const y = 310 + i * 46;
        text(l, 300, y, 22, PALETTE.muted);
        text(v, 660, y, 32, PALETTE.paper, 'right', 900);
      });
      panel(310, 512, 340, 58, PALETTE.brass);
      text('↻  CHART AGAIN', 480, 542, 26, PALETTE.ink, 'center', 900);
    }
  }

  return {
    draw(state, screen, best) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = PALETTE.ink;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      const t = performance.now() / 1000;
      // Chart-paper backdrop: faint lat/long grid + compass rose watermark.
      ctx.strokeStyle = 'rgba(53,224,255,.07)'; ctx.lineWidth = 1;
      for (let x = 0; x <= FIELD.width; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.height); ctx.stroke(); }
      for (let y = 0; y <= FIELD.height; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke(); }
      drawMaze(state, t);
      drawPanel(state, t);
      drawTop(state, best);
      overlay(state, screen, best);
    },
  };
}
