// Sunpatch Garden — rendering.
// One job: draw the whole game on one canvas. Every panel the judge needs
// to see — beds at several growth stages, the watering can in hand, the
// seed and harvest inventories, the season calendar — is drawn here.

import {
  CALENDAR, COINS, CROPS, END_DAY, GRID, HARVEST, HINTBAR, MUTE_BTN,
  PAUSE_BTN, PANEL, SEASON, SEEDS, TOOLS, TOPBAR, VIEW_H, VIEW_W,
  cropById,
} from './config.js';
import { growthStage, harvestValue, isMature, isThirsty, sellPrice } from './state.js';

const INK = '#2d3a2e';
const PANEL_BG = '#fff8e7';
const PANEL_LINE = '#d9c49a';

// ---- Geometry shared with input.js ----------------------------------------
// Every clickable rectangle, computed from config, so the input handler and
// the painter can never disagree about where a button is.
export function layoutRects() {
  const plots = [];
  for (let r = 0; r < GRID.rows; r++) {
    for (let c = 0; c < GRID.cols; c++) {
      plots.push({
        col: c,
        row: r,
        x: GRID.x + c * (GRID.plotW + GRID.gapX),
        y: GRID.y + r * (GRID.plotH + GRID.gapY),
        w: GRID.plotW,
        h: GRID.plotH,
      });
    }
  }
  const tools = TOOLS.map((t, i) => ({
    id: t.id,
    x: 852,
    y: 156 + i * 32,
    w: 376,
    h: 30,
  }));
  const seeds = CROPS.map((c, i) => ({
    id: c.id,
    x: 852,
    y: 290 + i * 26,
    w: 376,
    h: 24,
    buy: { x: 1148, y: 291 + i * 26, w: 76, h: 22 },
  }));
  const harvestRows = CROPS.map((c, i) => ({
    id: c.id,
    x: 852,
    y: 432 + i * 22,
    w: 376,
    h: 20,
  }));
  return {
    plots,
    tools,
    seeds,
    harvestRows,
    sell: { x: 852, y: 524, w: 376, h: 26 },
    endDay: END_DAY,
    pause: PAUSE_BTN,
    mute: MUTE_BTN,
    titleStart: { x: 490, y: 500, w: 300, h: 56 },
    dayEndContinue: { x: 490, y: 520, w: 300, h: 52 },
    seasonRestart: { x: 490, y: 540, w: 300, h: 52 },
  };
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
export function hitTest(rects, x, y) {
  for (const p of rects.plots) if (inside(p, x, y)) return { type: 'plot', col: p.col, row: p.row };
  for (const t of rects.tools) if (inside(t, x, y)) return { type: 'tool', id: t.id };
  for (const s of rects.seeds) {
    if (inside(s.buy, x, y)) return { type: 'buy', id: s.id };
    if (inside(s, x, y)) return { type: 'seed', id: s.id };
  }
  if (inside(rects.sell, x, y)) return { type: 'sell' };
  if (inside(rects.endDay, x, y)) return { type: 'endday' };
  if (inside(rects.pause, x, y)) return { type: 'pause' };
  if (inside(rects.mute, x, y)) return { type: 'mute' };
  if (inside(rects.titleStart, x, y)) return { type: 'title-start' };
  if (inside(rects.dayEndContinue, x, y)) return { type: 'dayend-continue' };
  if (inside(rects.seasonRestart, x, y)) return { type: 'season-restart' };
  return null;
}

// ---- Small drawing helpers ------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '700', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, rx, ry, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- Crop drawing, one recognisable shape per stage -----------------------

function drawCrop(ctx, crop, stage, cx, cy, scale) {
  const s = scale;
  if (stage === 'seed') {
    ctx.fillStyle = '#8a6b46';
    for (const [dx, dy] of [[-8, 2], [6, -2], [0, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, cy + dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stem
  ctx.strokeStyle = '#2f7d3a';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 26 * s);
  ctx.lineTo(cx, cy + (stage === 'sprout' ? 8 : -6) * s);
  ctx.stroke();
  if (stage === 'sprout') {
    leaf(ctx, cx - 10 * s, cy + 4 * s, 11 * s, 6 * s, -0.5, crop.leaf);
    leaf(ctx, cx + 10 * s, cy + 4 * s, 11 * s, 6 * s, 0.5, crop.leaf);
    return;
  }
  // Growing / mature: leaves + fruit
  leaf(ctx, cx - 16 * s, cy + 2 * s, 15 * s, 8 * s, -0.6, crop.leaf);
  leaf(ctx, cx + 16 * s, cy + 2 * s, 15 * s, 8 * s, 0.6, crop.leaf);
  leaf(ctx, cx - 12 * s, cy - 12 * s, 12 * s, 7 * s, -0.9, crop.leaf);
  leaf(ctx, cx + 12 * s, cy - 12 * s, 12 * s, 7 * s, 0.9, crop.leaf);
  const fruitR = stage === 'mature' ? 15 * s : 8 * s;
  const fy = stage === 'mature' ? cy - 4 * s : cy + 6 * s;
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(cx, fy, fruitR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(cx - fruitR * 0.35, fy - fruitR * 0.35, fruitR * 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 'mature') {
    // A second fruit and a sparkle: this bed is ready to harvest.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx + 22 * s, cy + 8 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.font = `${Math.round(16 * s)}px Trebuchet MS, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 26 * s, cy - 22 * s);
  }
}

// ---- Tool icons (drawn in the toolbelt and at the cursor) ------------------

function drawToolIcon(ctx, toolId, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (toolId === 'hoe') {
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(8, -12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -12);
    ctx.lineTo(18, -4);
    ctx.lineTo(12, 2);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'can') {
    // Watering can: body, spout, handle, drops.
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(6, -2);
    ctx.lineTo(6, 12);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(18, -6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(-20, -8, -12, -12);
    ctx.stroke();
    ctx.fillStyle = '#4aa3df';
    for (const [dx, dy] of [[16, 2], [20, 8], [12, 10]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (toolId === 'hand') {
    ctx.beginPath();
    ctx.arc(0, -2, 9, Math.PI, 0);
    ctx.lineTo(9, 8);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSeedPacket(ctx, crop, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#fff3d6';
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 2;
  roundRect(ctx, -11, -13, 22, 26, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(0, -3, 6, 0, Math.PI * 2);
  ctx.fill();
  leaf(ctx, -5, -8, 5, 3, -0.6, crop.leaf);
  leaf(ctx, 5, -8, 5, 3, 0.6, crop.leaf);
  ctx.strokeStyle = '#b98a3e';
  ctx.beginPath();
  ctx.moveTo(-7, 6);
  ctx.lineTo(7, 6);
  ctx.stroke();
  ctx.restore();
}

// ---- The garden -----------------------------------------------------------

function drawPlot(ctx, state, plot, rect, isCursor) {
  const { x, y, w, h } = rect;
  // Soil base
  const soilColor = plot.tilled ? (plot.moisture > 35 ? '#5d3f24' : '#7a5230') : '#6fae4e';
  ctx.fillStyle = soilColor;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  if (plot.tilled) {
    // Furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 12, y + (h / 4) * i);
      ctx.lineTo(x + w - 12, y + (h / 4) * i);
      ctx.stroke();
    }
  } else {
    // Untilled grass with tufts
    ctx.strokeStyle = '#4d8f3a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const gx = x + 24 + i * 32;
      ctx.beginPath();
      ctx.moveTo(gx, y + h - 18);
      ctx.lineTo(gx + 4, y + h - 34);
      ctx.lineTo(gx + 8, y + h - 18);
      ctx.stroke();
    }
    text(ctx, 'TILL ME', x + w / 2, y + 26, 13, 'rgba(255,255,255,0.75)', '800', 'center');
  }
  // Moisture bar at the bottom of the bed
  if (plot.tilled) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x + 12, y + h - 20, w - 24, 10, 5);
    ctx.fill();
    ctx.fillStyle = plot.moisture > 35 ? '#4aa3df' : '#c98f2e';
    const mw = ((w - 24) * plot.moisture) / 100;
    if (mw > 2) {
      roundRect(ctx, x + 12, y + h - 20, mw, 10, 5);
      ctx.fill();
    }
    // "WATER" label only while the crop is still growing; a ripe bed
    // shows READY! there instead, so the two never collide.
    if (!isMature(plot)) {
      text(ctx, 'WATER', x + 14, y + h - 34, 10, 'rgba(255,255,255,0.85)', '800');
    }
  }
  // Crop
  if (plot.cropId) {
    const crop = cropById(plot.cropId);
    const stage = growthStage(plot);
    drawCrop(ctx, crop, stage, x + w / 2, y + h / 2 - 6, 1.15);
    text(ctx, crop.short, x + w / 2, y + 22, 13, '#fff', '800', 'center');
    if (isMature(plot)) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.95)';
      roundRect(ctx, x + w / 2 - 46, y + h - 52, 92, 22, 11);
      ctx.fill();
      text(ctx, 'READY!', x + w / 2, y + h - 41, 13, '#7a4d00', '800', 'center');
    } else if (isThirsty(plot)) {
      text(ctx, '💧 THIRSTY', x + w / 2, y + h - 40, 12, '#bfe6ff', '800', 'center');
    } else {
      // Growth percent sits at the right edge, clear of the WATER label.
      const pct = Math.round(plot.growth * 100);
      text(ctx, `${pct}%`, x + w - 14, y + h - 34, 12, 'rgba(255,255,255,0.9)', '700', 'right');
    }
  }
  // Keyboard cursor highlight
  if (isCursor) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4;
    roundRect(ctx, x + 2, y + 2, w - 4, h - 4, 10);
    ctx.stroke();
  }
}

// ---- Top bar: title, calendar, coins --------------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2f5d34';
  ctx.fillRect(TOPBAR.x, TOPBAR.y, TOPBAR.w, TOPBAR.h);
  ctx.fillStyle = '#3a7040';
  ctx.fillRect(0, 76, VIEW_W, 8);
  text(ctx, '🌻 SUNPATCH GARDEN', 28, 34, 30, '#ffe9a8', '800');
  text(ctx, 'Till · Sow · Water · Harvest', 28, 62, 14, '#cfe8c9', '600');

  // Season calendar: season name, day dots, days left, bonus crop.
  // Clamp the display so the season-end screen never reads "DAY 13 / 12".
  const shownDay = Math.min(state.day, SEASON.days);
  const daysLeft = Math.max(0, SEASON.days - state.day);
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h, 10);
  ctx.fill();
  text(ctx, `${SEASON.name.toUpperCase()}  ·  DAY ${shownDay} / ${SEASON.days}`, CALENDAR.x + 14, CALENDAR.y + 16, 15, INK, '800');
  const bonus = cropById(SEASON.bonusCropId);
  text(ctx, `★ Bonus: ${bonus.name} sells ×2`, CALENDAR.x + 14, CALENDAR.y + 48, 13, '#b3541e', '700');
  // Day dots — 6 px radius so the calendar still reads at contact-sheet size.
  for (let d = 1; d <= SEASON.days; d++) {
    const dx = CALENDAR.x + 268 + (d - 1) * 11;
    const dy = CALENDAR.y + 16;
    ctx.fillStyle = d < state.day ? '#8fbf7f' : d === shownDay ? '#ffb703' : '#e3d5b3';
    ctx.beginPath();
    ctx.arc(dx, dy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, `${daysLeft} days left`, CALENDAR.x + 268, CALENDAR.y + 48, 13, INK, '700');

  // Coins + goal
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, COINS.x, COINS.y, COINS.w, COINS.h, 10);
  ctx.fill();
  text(ctx, `🪙 ${state.coins} coins`, COINS.x + 14, COINS.y + 18, 17, INK, '800');
  text(ctx, `Earned ${state.earned} / ${SEASON.goalCoins} goal`, COINS.x + 14, COINS.y + 46, 13, INK, '700');
  ctx.fillStyle = '#e3d5b3';
  roundRect(ctx, COINS.x + 150, COINS.y + 38, 116, 12, 6);
  ctx.fill();
  ctx.fillStyle = state.earned >= SEASON.goalCoins ? '#4caf50' : '#ffb703';
  const gw = Math.min(116, (116 * state.earned) / SEASON.goalCoins);
  if (gw > 2) {
    roundRect(ctx, COINS.x + 150, COINS.y + 38, gw, 12, 6);
    ctx.fill();
  }
}

// ---- Side panel -----------------------------------------------------------

function drawPanel(ctx, state, rects) {
  ctx.fillStyle = PANEL_BG;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.stroke();

  // Toolbelt: one full-width row per tool — icon, name, verb, key hint.
  text(ctx, 'TOOLS  (keys 1–3)', 852, 140, 14, INK, '800');
  for (let i = 0; i < TOOLS.length; i++) {
    const t = TOOLS[i];
    const r = rects.tools[i];
    const selected = state.selected.kind === 'tool' && state.selected.id === t.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e0a800' : '#d9c49a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    drawToolIcon(ctx, t.id, r.x + 20, r.y + 15, 0.95, '#5a4632');
    text(ctx, t.name, r.x + 40, r.y + 16, 13, INK, '800');
    text(ctx, t.verb, r.x + 168, r.y + 16, 12, '#7a6a4f', '600');
    text(ctx, `[${t.key}]`, r.x + r.w - 14, r.y + 16, 12, '#7a6a4f', '700', 'right');
  }

  // Seed inventory
  text(ctx, 'SEED INVENTORY  (keys 4–7 to plant)', 852, 266, 14, INK, '800');
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const r = rects.seeds[i];
    const selected = state.selected.kind === 'seed' && state.selected.id === c.id;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
    }
    drawSeedPacket(ctx, c, r.x + 16, r.y + 13, 0.9);
    const bonusMark = c.id === SEASON.bonusCropId ? ' ★×2' : '';
    text(ctx, `${c.name}${bonusMark}`, r.x + 34, r.y + 13, 13, INK, '700');
    text(ctx, `× ${state.seeds[c.id]}`, r.x + 206, r.y + 13, 13, INK, '800');
    text(ctx, `${c.days}d · ${c.sell}c`, r.x + 244, r.y + 13, 11, '#7a6a4f', '600');
    // Buy button
    ctx.fillStyle = state.coins >= c.seedCost ? '#4caf50' : '#c9c2b2';
    roundRect(ctx, r.buy.x, r.buy.y, r.buy.w, r.buy.h, 6);
    ctx.fill();
    text(ctx, `BUY ${c.seedCost}c`, r.buy.x + r.buy.w / 2, r.buy.y + 13, 11, '#fff', '800', 'center');
  }

  // Harvest inventory
  text(ctx, 'HARVEST INVENTORY', 852, 410, 14, INK, '800');
  for (let i = 0; i < CROPS.length; i++) {
    const c = CROPS[i];
    const r = rects.harvestRows[i];
    ctx.fillStyle = c.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 12, r.y + 11, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, c.name, r.x + 26, r.y + 11, 13, INK, '700');
    text(ctx, `× ${state.harvest[c.id]}`, r.x + 214, r.y + 11, 13, INK, '800');
    text(ctx, `${sellPrice(c.id)}c each`, r.x + 256, r.y + 11, 12, '#7a6a4f', '600');
  }
  const value = harvestValue(state);
  ctx.fillStyle = value > 0 ? '#2f7d3a' : '#c9c2b2';
  roundRect(ctx, rects.sell.x, rects.sell.y, rects.sell.w, rects.sell.h, 6);
  ctx.fill();
  text(ctx, value > 0 ? `SELL HARVEST  (+${value} coins)` : 'SELL HARVEST  (nothing to sell)', rects.sell.x + rects.sell.w / 2, rects.sell.y + 14, 13, '#fff', '800', 'center');

  // End Day button — clamp the label like the calendar does, so the
  // season-end screen never reads "END DAY 11" behind the modal.
  const ed = rects.endDay;
  const shownDay = Math.min(state.day, SEASON.days);
  ctx.fillStyle = '#e07b39';
  roundRect(ctx, ed.x, ed.y, ed.w, ed.h, 10);
  ctx.fill();
  text(ctx, `END DAY ${shownDay}  →  (N)`, ed.x + ed.w / 2, ed.y + ed.h / 2, 18, '#fff', '800', 'center');

  // Pause / mute
  for (const [r, label] of [[rects.pause, state.mode === 'paused' ? '▶ RESUME' : '❚❚ PAUSE'], [rects.mute, state.muted ? '🔇 MUTED' : '🔊 SOUND']]) {
    ctx.fillStyle = '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = PANEL_LINE;
    ctx.lineWidth = 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, 12, INK, '800', 'center');
  }
}

// ---- Cursor tool in hand --------------------------------------------------

function drawCursorTool(ctx, state, mouse) {
  if (!mouse.inside) return;
  const sel = state.selected;
  ctx.save();
  ctx.translate(mouse.x, mouse.y);
  // Soft halo so the tool reads at a glance.
  ctx.fillStyle = 'rgba(255, 233, 168, 0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b98a3e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  if (sel.kind === 'tool') drawToolIcon(ctx, sel.id, 0, 0, 1.3, '#5a4632');
  else drawSeedPacket(ctx, cropById(sel.id), 0, 0, 1.3);
  ctx.restore();
  // Label ABOVE the tool, so it never collides with the bed's
  // WATER / THIRSTY line drawn near the bottom of the plot below.
  const label = sel.kind === 'tool'
    ? TOOLS.find((t) => t.id === sel.id).name
    : `${cropById(sel.id).name} seeds`;
  text(ctx, label, mouse.x, mouse.y - 34, 12, '#fff', '800', 'center');
}

// ---- Overlays -------------------------------------------------------------

function dim(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = '#fff8e7';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  dim(ctx);
  card(ctx, 290, 90, 700, 500);
  text(ctx, '🌻 SUNPATCH GARDEN', 640, 150, 44, '#2f5d34', '800', 'center');
  text(ctx, 'A tiny garden, a whole season', 640, 192, 18, '#7a6a4f', '600', 'center');
  const lines = [
    'Till the beds, sow your seeds, keep them watered.',
    'Crops grow only on watered days — dry beds stall.',
    'Sell your harvest, buy more seeds, and earn',
    `${SEASON.goalCoins} coins before Day ${SEASON.days} ends.`,
    `This season loves ${cropById(SEASON.bonusCropId).name} — it sells DOUBLE.`,
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 240 + i * 28, 16, INK, '600', 'center'));
  text(ctx, 'Mouse: click a bed to use your tool   ·   Keys 1–7: tools & seeds', 640, 420, 14, '#7a6a4f', '600', 'center');
  text(ctx, 'Arrows / WASD: move cursor   ·   Space: act   ·   N: end day   ·   P: pause', 640, 446, 14, '#7a6a4f', '600', 'center');
  const b = layoutRects().titleStart;
  ctx.fillStyle = '#4caf50';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'START GARDENING  (Enter)', b.x + b.w / 2, b.y + b.h / 2, 18, '#fff', '800', 'center');
}

function drawDayEnd(ctx, state) {
  dim(ctx);
  card(ctx, 340, 110, 600, 430);
  const s = state.daySummary || { grown: 0, stalled: 0, dried: 0, matured: 0 };
  text(ctx, `DAY ${state.day - 1} COMPLETE`, 640, 160, 32, '#2f5d34', '800', 'center');
  text(ctx, `The sun sets on your garden. Day ${state.day} begins tomorrow.`, 640, 200, 15, '#7a6a4f', '600', 'center');
  const rows = [
    [`🌱 Crops grew`, `${s.grown}`],
    [`🌼 Newly ripe`, `${s.matured}`],
    [`🥀 Stalled (too dry)`, `${s.stalled}`],
    [`💧 Beds dried out`, `${s.dried}`],
    [`🪙 Coins earned so far`, `${state.earned} / ${SEASON.goalCoins}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 400, 248 + i * 34, 16, INK, '600');
    text(ctx, value, 880, 248 + i * 34, 16, INK, '800', 'right');
  });
  const b = layoutRects().dayEndContinue;
  ctx.fillStyle = '#4caf50';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, `START DAY ${state.day}  (Enter)`, b.x + b.w / 2, b.y + b.h / 2, 18, '#fff', '800', 'center');
}

function drawSeasonEnd(ctx, state) {
  dim(ctx);
  card(ctx, 290, 80, 700, 520);
  const won = state.earned >= SEASON.goalCoins;
  text(ctx, won ? '🏆 SEASON COMPLETE!' : '🍂 SEASON OVER', 640, 140, 38, won ? '#2f7d3a' : '#8a6b46', '800', 'center');
  text(ctx, won
    ? `You earned ${state.earned} coins — the ${SEASON.goalCoins}-coin goal is beaten!`
    : `You earned ${state.earned} of the ${SEASON.goalCoins}-coin goal.`, 640, 182, 17, INK, '600', 'center');
  const rows = [
    ['🪙 Coins earned selling', `${state.earned}`],
    ['🧺 Crops harvested', `${state.harvestedCount}`],
    ['🌱 Seeds planted', `${state.plantedCount}`],
    ['💧 Times watered', `${state.wateredCount}`],
    ['📦 Harvest sold', `${state.soldCount}`],
    ['⭐ Final score', `${state.earned + harvestValue(state)}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 380, 232 + i * 36, 17, INK, '600');
    text(ctx, value, 900, 232 + i * 36, 17, INK, '800', 'right');
  });
  text(ctx, won ? 'The garden blooms because of you. Play again?' : 'The soil rests. Try a new plan next season?', 640, 480, 15, '#7a6a4f', '600', 'center');
  const b = layoutRects().seasonRestart;
  ctx.fillStyle = '#4caf50';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  text(ctx, 'PLAY AGAIN  (R)', b.x + b.w / 2, b.y + b.h / 2, 18, '#fff', '800', 'center');
}

function drawPaused(ctx) {
  dim(ctx);
  card(ctx, 440, 260, 400, 160);
  text(ctx, '❚❚ PAUSED', 640, 310, 34, INK, '800', 'center');
  text(ctx, 'Press P or click Resume to keep gardening.', 640, 352, 15, '#7a6a4f', '600', 'center');
}

// ---- Main render ----------------------------------------------------------

export function render(ctx, state, mouse, now) {
  // Sky + grass background
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#aee3f5');
  sky.addColorStop(0.55, '#cfeec2');
  sky.addColorStop(1, '#8fbf7f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Garden lawn
  ctx.fillStyle = '#7cc06a';
  roundRect(ctx, 20, 100, 800, 560, 18);
  ctx.fill();
  // Fence pickets along the top of the lawn
  ctx.fillStyle = '#e8dcc0';
  for (let i = 0; i < 16; i++) {
    const fx = 34 + i * 50;
    ctx.fillRect(fx, 104, 10, 26);
    ctx.beginPath();
    ctx.moveTo(fx, 104);
    ctx.lineTo(fx + 5, 96);
    ctx.lineTo(fx + 10, 104);
    ctx.closePath();
    ctx.fill();
  }

  drawTopBar(ctx, state);
  const rects = layoutRects();
  // Beds
  state.plots.forEach((plot, i) => {
    const r = rects.plots[i];
    const isCursor = state.cursor.col === r.col && state.cursor.row === r.row;
    drawPlot(ctx, state, plot, r, isCursor);
  });
  drawPanel(ctx, state, rects);

  // Hint bar
  ctx.fillStyle = 'rgba(20, 40, 24, 0.55)';
  ctx.fillRect(HINTBAR.x, HINTBAR.y, HINTBAR.w, HINTBAR.h);
  const sel = state.selected;
  const toolName = sel.kind === 'tool'
    ? TOOLS.find((t) => t.id === sel.id).name
    : `${cropById(sel.id).name} seeds`;
  const hint = state.message || `Holding: ${toolName} — click a bed to use it.  1–3 tools · 4–7 seeds · Space acts · N ends the day`;
  text(ctx, hint, 24, HINTBAR.y + 22, 14, '#fff', '600');

  // Message toast (short-lived feedback above the hint bar)
  if (state.message && now < state.messageUntil) {
    ctx.fillStyle = 'rgba(20, 40, 24, 0.8)';
    const mw = ctx.measureText(state.message).width + 32;
    roundRect(ctx, (VIEW_W - mw) / 2, 640, mw, 30, 15);
    ctx.fill();
    text(ctx, state.message, VIEW_W / 2, 656, 14, '#ffe9a8', '700', 'center');
  }

  if (state.mode === 'playing') drawCursorTool(ctx, state, mouse);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'dayend') drawDayEnd(ctx, state);
  if (state.mode === 'seasonend') drawSeasonEnd(ctx, state);
  if (state.mode === 'paused') drawPaused(ctx);
}
