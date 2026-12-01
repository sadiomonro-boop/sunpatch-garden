// Sunpatch Garden — game state.
// One job: the pure model of the garden. No drawing, no input, no sound.
// Every rule that decides growth, water, money and the season lives here.

import { CROPS, GRID, SEASON, WATER, cropById } from './config.js';

export const MODES = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  DAY_END: 'dayend',
  SEASON_END: 'seasonend',
};

// A plot is one bed in the grid.
export function makePlot() {
  return {
    tilled: false,
    cropId: null, // id of the planted crop, or null
    growth: 0, // 0..1, 1 = mature and ready to harvest
    moisture: 0, // 0..100
    wateredToday: false,
  };
}

export function makeState() {
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i++) plots.push(makePlot());
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = 0;
  seeds.radish = 4;
  seeds.carrot = 2;
  const harvest = {};
  for (const c of CROPS) harvest[c.id] = 0;
  return {
    mode: MODES.TITLE,
    day: 1,
    coins: SEASON.startCoins,
    earned: 0, // coins earned from selling, all season (the score)
    soldCount: 0,
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    plots,
    seeds,
    harvest,
    selected: { kind: 'tool', id: 'can' }, // tool or seed
    cursor: { col: 0, row: 0 }, // keyboard cursor cell
    muted: false,
    message: '',
    messageUntil: 0,
    daySummary: null, // { grown, harvested, dried, earnedToday }
    best: 0,
  };
}

// ---- Plot helpers ---------------------------------------------------------

export function plotAt(state, col, row) {
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
  return state.plots[row * GRID.cols + col];
}

export function growthStage(plot) {
  if (!plot.cropId) return 'empty';
  if (plot.growth >= 1) return 'mature';
  if (plot.growth >= 0.66) return 'growing';
  if (plot.growth >= 0.33) return 'sprout';
  return 'seed';
}

export function isMature(plot) {
  return plot.cropId !== null && plot.growth >= 1;
}

export function isThirsty(plot) {
  return plot.cropId !== null && !isMature(plot) && plot.moisture < WATER.thirstyBelow;
}

// ---- Player actions -------------------------------------------------------
// Each returns a short result string the HUD can show: 'ok', or a reason
// why nothing happened ('need-till', 'no-seed', 'not-ready', 'dry', ...).

export function tillPlot(state, plot) {
  if (plot.tilled) return 'already-tilled';
  if (plot.cropId) return 'planted';
  plot.tilled = true;
  plot.moisture = 20;
  return 'ok';
}

export function plantSeed(state, plot, cropId) {
  if (!plot.tilled) return 'need-till';
  if (plot.cropId) return 'planted';
  if (state.seeds[cropId] <= 0) return 'no-seed';
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.wateredToday = false;
  state.plantedCount += 1;
  return 'ok';
}

export function waterPlot(state, plot) {
  if (!plot.tilled) return 'need-till';
  if (!plot.cropId) return 'empty';
  if (plot.moisture >= 100) return 'soaked';
  plot.moisture = Math.min(100, plot.moisture + WATER.perWatering);
  plot.wateredToday = true;
  state.wateredCount += 1;
  return 'ok';
}

export function harvestPlot(state, plot) {
  if (!plot.cropId) return 'empty';
  if (!isMature(plot)) return 'not-ready';
  state.harvest[plot.cropId] += 1;
  state.harvestedCount += 1;
  plot.cropId = null;
  plot.growth = 0;
  plot.moisture = 25; // the bed keeps some moisture after harvest
  plot.tilled = true;
  return 'ok';
}

// ---- Economy --------------------------------------------------------------

export function sellPrice(cropId) {
  const crop = cropById(cropId);
  if (!crop) return 0;
  const bonus = cropId === SEASON.bonusCropId ? SEASON.bonusMultiplier : 1;
  return crop.sell * bonus;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return 'unknown';
  if (state.coins < crop.seedCost) return 'no-coins';
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  return 'ok';
}

export function sellAllHarvest(state) {
  let earned = 0;
  let count = 0;
  for (const c of CROPS) {
    const n = state.harvest[c.id];
    if (n > 0) {
      earned += n * sellPrice(c.id);
      count += n;
      state.harvest[c.id] = 0;
    }
  }
  if (count === 0) return { earned: 0, count: 0 };
  state.coins += earned;
  state.earned += earned;
  state.soldCount += count;
  return { earned, count };
}

export function harvestValue(state) {
  let value = 0;
  for (const c of CROPS) value += state.harvest[c.id] * sellPrice(c.id);
  return value;
}

export function goalReached(state) {
  return state.earned >= SEASON.goalCoins;
}

// ---- Day advance ----------------------------------------------------------
// Called when the player ends the day. Water and soil carry over: moisture
// drops, watered crops grow, dry crops stall. Returns a summary for the
// day-end screen.

export function endDay(state) {
  const summary = { grown: 0, stalled: 0, dried: 0, matured: 0 };
  for (const plot of state.plots) {
    if (!plot.cropId) {
      if (plot.tilled && plot.moisture > 0) {
        plot.moisture = Math.max(0, plot.moisture - WATER.dailyDry);
      }
      continue;
    }
    const crop = cropById(plot.cropId);
    const wasMature = isMature(plot);
    if (plot.moisture >= WATER.thirstyBelow) {
      const before = plot.growth;
      plot.growth = Math.min(1, plot.growth + 1 / crop.days);
      if (plot.growth > before) summary.grown += 1;
      if (!wasMature && isMature(plot)) summary.matured += 1;
    } else {
      summary.stalled += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - WATER.dailyDry);
    if (plot.moisture === 0 && plot.cropId) summary.dried += 1;
    plot.wateredToday = false;
  }
  state.day += 1;
  state.daySummary = summary;
  if (state.day > SEASON.days) {
    state.mode = MODES.SEASON_END;
    if (state.earned > state.best) state.best = state.earned;
  } else {
    state.mode = MODES.DAY_END;
  }
  return summary;
}

// Season score: coins earned selling, plus the value of unharvested stock.
export function finalScore(state) {
  return state.earned + harvestValue(state);
}

// Reset an existing state object in place, so the main loop keeps its
// reference. Starts a fresh season in playing mode.
export function resetInto(state) {
  const fresh = makeState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.mode = MODES.PLAYING;
}
