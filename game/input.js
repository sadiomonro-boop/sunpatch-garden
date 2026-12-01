// Sunpatch Garden — input.
// One job: turn mouse clicks and key presses into game actions.
// Keys are matched on e.code (layout-independent), never on e.key.

import { CROPS, GRID, SEED_KEYS, TOOLS } from './config.js';
import { hitTest, layoutRects } from './render.js';
import {
  MODES, buySeed, endDay, harvestPlot, plantSeed, resetInto, sellAllHarvest,
  tillPlot, waterPlot,
} from './state.js';
import {
  playBuy, playClick, playCoin, playDayEnd, playError, playHarvest,
  playPlant, playSeasonEnd, playTill, playWater, setMuted,
} from './audio.js';

// Short feedback shown in the hint bar / toast.
function say(state, msg, ms = 2200) {
  state.message = msg;
  state.messageUntil = performance.now() + ms;
}

function selectTool(state, id) {
  state.selected = { kind: 'tool', id };
  playClick();
}

function selectSeed(state, id) {
  state.selected = { kind: 'seed', id };
  playClick();
}

// Use the currently selected tool/seed on one plot.
export function actOnPlot(state, col, row) {
  const plot = state.plots[row * GRID.cols + col];
  if (!plot) return;
  const sel = state.selected;
  if (sel.kind === 'tool') {
    if (sel.id === 'hoe') {
      const r = tillPlot(state, plot);
      if (r === 'ok') { playTill(); say(state, 'Bed tilled — ready for seeds.'); }
      else if (r === 'already-tilled') { playError(); say(state, 'Already tilled. Sow a seed here.'); }
      else { playError(); say(state, 'That bed already has a crop.'); }
    } else if (sel.id === 'can') {
      const r = waterPlot(state, plot);
      if (r === 'ok') { playWater(); say(state, 'Watered! This crop will grow tonight.'); }
      else if (r === 'need-till') { playError(); say(state, 'Till the bed first (Hoe, key 1).'); }
      else if (r === 'empty') { playError(); say(state, 'Nothing planted here yet.'); }
      else { playError(); say(state, 'Already soaked — no more water needed.'); }
    } else if (sel.id === 'hand') {
      const r = harvestPlot(state, plot);
      if (r === 'ok') { playHarvest(); say(state, 'Harvested! Sell it from the panel.'); }
      else if (r === 'empty') { playError(); say(state, 'Nothing to harvest here.'); }
      else { playError(); say(state, 'Not ripe yet — keep it watered.'); }
    }
  } else {
    const crop = CROPS.find((c) => c.id === sel.id);
    const r = plantSeed(state, plot, sel.id);
    if (r === 'ok') { playPlant(); say(state, `${crop.name} planted — water it today!`); }
    else if (r === 'need-till') { playError(); say(state, 'Till the bed first (Hoe, key 1).'); }
    else if (r === 'planted') { playError(); say(state, 'Something already grows here.'); }
    else { playError(); say(state, `No ${crop.name} seeds left — buy more.`); }
  }
}

function doEndDay(state) {
  const summary = endDay(state);
  if (state.mode === MODES.SEASON_END) {
    // The season is over: the longer season-end jingle, not the day one.
    playSeasonEnd();
    say(state, 'The season has ended!', 4000);
  } else {
    playDayEnd();
    say(state, `Day ${state.day - 1} done — ${summary.grown} crops grew, ${summary.matured} ripened.`, 4000);
  }
}

function doSell(state) {
  const { earned, count } = sellAllHarvest(state);
  if (count === 0) { playError(); say(state, 'Nothing to sell yet — harvest a ripe crop first.'); }
  else { playCoin(); say(state, `Sold ${count} crops for ${earned} coins!`); }
}

function doBuy(state, cropId) {
  const crop = CROPS.find((c) => c.id === cropId);
  const r = buySeed(state, cropId);
  if (r === 'ok') { playBuy(); say(state, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`); }
  else { playError(); say(state, `Not enough coins for ${crop.name} seeds.`); }
}

// ---- Mouse ---------------------------------------------------------------

export function handleClick(state, x, y) {
  const rects = layoutRects();
  const hit = hitTest(rects, x, y);
  if (state.mode === MODES.TITLE) {
    if (hit && hit.type === 'title-start') {
      state.mode = MODES.PLAYING;
      playClick();
    }
    return;
  }
  if (state.mode === MODES.DAY_END) {
    if (hit && hit.type === 'dayend-continue') {
      state.mode = MODES.PLAYING;
      playClick();
    }
    return;
  }
  if (state.mode === MODES.SEASON_END) {
    if (hit && hit.type === 'season-restart') {
      restart(state);
    }
    return;
  }
  if (!hit) return;
  if (hit.type === 'mute') {
    state.muted = !state.muted;
    // Sync the audio module at once — the keydown path in main.js only
    // syncs on key presses, so a mouse click alone never muted anything.
    setMuted(state.muted);
    return;
  }
  if (hit.type === 'pause') {
    state.mode = state.mode === MODES.PAUSED ? MODES.PLAYING : MODES.PAUSED;
    playClick();
    return;
  }
  if (state.mode === MODES.PAUSED) return;
  if (state.mode !== MODES.PLAYING) return;
  if (hit.type === 'plot') {
    state.cursor = { col: hit.col, row: hit.row };
    actOnPlot(state, hit.col, hit.row);
  } else if (hit.type === 'tool') {
    selectTool(state, hit.id);
  } else if (hit.type === 'seed') {
    selectSeed(state, hit.id);
  } else if (hit.type === 'buy') {
    doBuy(state, hit.id);
  } else if (hit.type === 'sell') {
    doSell(state);
  } else if (hit.type === 'endday') {
    doEndDay(state);
  }
}

export function restart(state) {
  resetInto(state);
  playClick();
}

// ---- Keyboard ------------------------------------------------------------

export function handleKey(state, e) {
  const code = e.code;
  if (code === 'KeyM') {
    state.muted = !state.muted;
    return;
  }
  if (state.mode === MODES.TITLE) {
    if (code === 'Enter' || code === 'Space') {
      state.mode = MODES.PLAYING;
      playClick();
    }
    return;
  }
  if (state.mode === MODES.DAY_END) {
    if (code === 'Enter' || code === 'Space') {
      state.mode = MODES.PLAYING;
      playClick();
    }
    return;
  }
  if (state.mode === MODES.SEASON_END) {
    if (code === 'KeyR' || code === 'Enter' || code === 'Space') {
      restart(state);
    }
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    state.mode = state.mode === MODES.PAUSED ? MODES.PLAYING : MODES.PAUSED;
    playClick();
    return;
  }
  if (state.mode === MODES.PAUSED) return;
  if (state.mode !== MODES.PLAYING) return;

  // Tool selection: 1 hoe, 2 can, 3 hand (matched on e.code, layout-safe).
  const toolIndex = TOOLS.findIndex((t) => `Digit${t.key}` === code);
  if (toolIndex >= 0) {
    selectTool(state, TOOLS[toolIndex].id);
    return;
  }
  // Seed selection: 4..7.
  const seedIndex = SEED_KEYS.indexOf(code.replace('Digit', ''));
  if (seedIndex >= 0 && code.startsWith('Digit')) {
    selectSeed(state, CROPS[seedIndex].id);
    return;
  }
  // Cursor movement.
  const cur = state.cursor;
  if (code === 'ArrowLeft' || code === 'KeyA') cur.col = Math.max(0, cur.col - 1);
  else if (code === 'ArrowRight' || code === 'KeyD') cur.col = Math.min(GRID.cols - 1, cur.col + 1);
  else if (code === 'ArrowUp' || code === 'KeyW') cur.row = Math.max(0, cur.row - 1);
  else if (code === 'ArrowDown' || code === 'KeyS') cur.row = Math.min(GRID.rows - 1, cur.row + 1);
  else if (code === 'Space' || code === 'Enter') actOnPlot(state, cur.col, cur.row);
  else if (code === 'KeyN') doEndDay(state);
  else if (code === 'KeyB') doBuy(state, state.selected.kind === 'seed' ? state.selected.id : 'radish');
  else if (code === 'KeyX') doSell(state);
}
