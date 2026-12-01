// Sunpatch Garden — staged screenshot presets.
// One job: set up a known-good garden state for each ?shot= scene and
// freeze the simulation, so screenshots are real renders of the game in
// a state that cannot change mid-shot.

import { MODES, makeState, resetInto } from './state.js';

function setPlot(state, col, row, patch) {
  const plot = state.plots[row * 4 + col];
  Object.assign(plot, patch);
  return plot;
}

// Cover: day 6, beds at every growth stage, can in hand, full panels.
export function shotCover(state) {
  resetInto(state);
  state.mode = MODES.PLAYING;
  state.day = 6;
  state.coins = 47;
  state.earned = 62;
  state.seeds = { radish: 3, carrot: 2, tomato: 1, pumpkin: 1 };
  state.harvest = { radish: 2, carrot: 1, tomato: 0, pumpkin: 0 };
  state.selected = { kind: 'tool', id: 'can' };
  setPlot(state, 0, 0, { tilled: true, cropId: 'radish', growth: 1, moisture: 60 });
  setPlot(state, 1, 0, { tilled: true, cropId: 'carrot', growth: 0.7, moisture: 80 });
  setPlot(state, 2, 0, { tilled: true, cropId: 'tomato', growth: 0.4, moisture: 45 });
  setPlot(state, 3, 0, { tilled: true, cropId: 'pumpkin', growth: 0.15, moisture: 90 });
  setPlot(state, 0, 1, { tilled: true, cropId: 'radish', growth: 0.5, moisture: 20 });
  setPlot(state, 1, 1, { tilled: true, cropId: 'carrot', growth: 1, moisture: 55 });
  setPlot(state, 2, 1, { tilled: true, cropId: 'tomato', growth: 0.85, moisture: 70 });
  setPlot(state, 3, 1, { tilled: true, cropId: 'pumpkin', growth: 0.55, moisture: 30 });
  setPlot(state, 0, 2, { tilled: true, moisture: 40 });
  setPlot(state, 1, 2, { tilled: true, cropId: 'radish', growth: 0.25, moisture: 75 });
  setPlot(state, 2, 2, { tilled: true, cropId: 'tomato', growth: 1, moisture: 65 });
  setPlot(state, 3, 2, { tilled: false, moisture: 0 });
  state.cursor = { col: 0, row: 2 };
  state.message = 'Watering can in hand — click a bed to water it.';
  state.messageUntil = Number.MAX_SAFE_INTEGER;
}

// Watering: a thirsty bed being watered, moisture visibly up.
export function shotWatering(state) {
  resetInto(state);
  state.mode = MODES.PLAYING;
  state.day = 3;
  state.coins = 24;
  state.earned = 18;
  state.seeds = { radish: 2, carrot: 3, tomato: 2, pumpkin: 0 };
  state.harvest = { radish: 0, carrot: 0, tomato: 0, pumpkin: 0 };
  state.selected = { kind: 'tool', id: 'can' };
  setPlot(state, 0, 0, { tilled: true, cropId: 'radish', growth: 0.6, moisture: 85 });
  setPlot(state, 1, 0, { tilled: true, cropId: 'carrot', growth: 0.35, moisture: 90 });
  setPlot(state, 2, 0, { tilled: true, cropId: 'tomato', growth: 0.2, moisture: 15 });
  setPlot(state, 3, 0, { tilled: true, cropId: 'pumpkin', growth: 0.1, moisture: 10 });
  setPlot(state, 0, 1, { tilled: true, cropId: 'carrot', growth: 0.65, moisture: 70 });
  setPlot(state, 1, 1, { tilled: true, cropId: 'radish', growth: 1, moisture: 50 });
  setPlot(state, 2, 1, { tilled: true, cropId: 'tomato', growth: 0.5, moisture: 88 });
  setPlot(state, 3, 1, { tilled: true, moisture: 30 });
  setPlot(state, 0, 2, { tilled: false, moisture: 0 });
  setPlot(state, 1, 2, { tilled: true, cropId: 'radish', growth: 0.3, moisture: 25 });
  setPlot(state, 2, 2, { tilled: true, cropId: 'carrot', growth: 0.8, moisture: 60 });
  setPlot(state, 3, 2, { tilled: true, cropId: 'pumpkin', growth: 0.4, moisture: 45 });
  // Cursor parked on the thirsty tomato bed (col 2, row 0): the can-in-hand
  // halo sits over the crop and the tool label now draws ABOVE the icon,
  // clear of the bed's THIRSTY line below it.
  state.cursor = { col: 2, row: 0 };
  state.message = 'Watered! This crop will grow tonight.';
  state.messageUntil = Number.MAX_SAFE_INTEGER;
}

// Harvest: several ripe beds, harvest hand in hand, full harvest panel.
export function shotHarvest(state) {
  resetInto(state);
  state.mode = MODES.PLAYING;
  state.day = 9;
  state.coins = 86;
  state.earned = 118;
  state.seeds = { radish: 1, carrot: 1, tomato: 2, pumpkin: 0 };
  state.harvest = { radish: 4, carrot: 3, tomato: 2, pumpkin: 1 };
  state.selected = { kind: 'tool', id: 'hand' };
  setPlot(state, 0, 0, { tilled: true, cropId: 'radish', growth: 1, moisture: 55 });
  setPlot(state, 1, 0, { tilled: true, cropId: 'carrot', growth: 1, moisture: 60 });
  setPlot(state, 2, 0, { tilled: true, cropId: 'tomato', growth: 1, moisture: 70 });
  setPlot(state, 3, 0, { tilled: true, cropId: 'pumpkin', growth: 1, moisture: 65 });
  setPlot(state, 0, 1, { tilled: true, cropId: 'radish', growth: 1, moisture: 40 });
  setPlot(state, 1, 1, { tilled: true, cropId: 'carrot', growth: 0.9, moisture: 75 });
  setPlot(state, 2, 1, { tilled: true, cropId: 'tomato', growth: 0.6, moisture: 80 });
  setPlot(state, 3, 1, { tilled: true, cropId: 'pumpkin', growth: 0.45, moisture: 35 });
  setPlot(state, 0, 2, { tilled: true, moisture: 50 });
  setPlot(state, 1, 2, { tilled: true, cropId: 'radish', growth: 0.7, moisture: 55 });
  setPlot(state, 2, 2, { tilled: true, cropId: 'tomato', growth: 0.3, moisture: 90 });
  setPlot(state, 3, 2, { tilled: true, cropId: 'carrot', growth: 0.5, moisture: 45 });
  state.cursor = { col: 0, row: 2 };
  state.message = 'Harvested! Sell it from the panel.';
  state.messageUntil = Number.MAX_SAFE_INTEGER;
}

// Season end: the final summary with the goal beaten.
// Staged numbers follow the auto-sell rule: at season end any unsold
// harvest is sold into earned, so the harvest bins are empty, earned
// already includes their value (168 + 6 + 12 = 186), and the final
// score agrees with the verdict.
export function shotSeasonEnd(state) {
  resetInto(state);
  state.mode = MODES.SEASON_END;
  state.day = 11;
  state.coins = 142;
  state.earned = 186;
  state.harvestedCount = 21;
  state.plantedCount = 24;
  state.wateredCount = 38;
  state.soldCount = 21;
  state.harvest = { radish: 0, carrot: 0, tomato: 0, pumpkin: 0 };
  // A lived-in garden behind the dimmed overlay.
  setPlot(state, 0, 0, { tilled: true, cropId: 'radish', growth: 1, moisture: 40 });
  setPlot(state, 1, 0, { tilled: true, cropId: 'carrot', growth: 1, moisture: 45 });
  setPlot(state, 2, 0, { tilled: true, cropId: 'tomato', growth: 0.9, moisture: 60 });
  setPlot(state, 3, 0, { tilled: true, cropId: 'pumpkin', growth: 1, moisture: 50 });
  setPlot(state, 0, 1, { tilled: true, cropId: 'carrot', growth: 0.7, moisture: 55 });
  setPlot(state, 1, 1, { tilled: true, cropId: 'radish', growth: 1, moisture: 35 });
  setPlot(state, 2, 1, { tilled: true, cropId: 'tomato', growth: 1, moisture: 65 });
  setPlot(state, 3, 1, { tilled: true, cropId: 'pumpkin', growth: 0.6, moisture: 30 });
  setPlot(state, 0, 2, { tilled: true, moisture: 40 });
  setPlot(state, 1, 2, { tilled: true, cropId: 'radish', growth: 0.5, moisture: 70 });
  setPlot(state, 2, 2, { tilled: true, cropId: 'tomato', growth: 0.4, moisture: 80 });
  setPlot(state, 3, 2, { tilled: true, cropId: 'carrot', growth: 0.8, moisture: 45 });
  state.message = '';
  state.messageUntil = 0;
}

export const SHOTS = {
  cover: shotCover,
  watering: shotWatering,
  harvest: shotHarvest,
  seasonend: shotSeasonEnd,
};

// Apply a ?shot= preset. Returns true when a preset ran.
export function applyShot(state, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(state);
  return true;
}

// A fresh state for normal play (no preset).
export function freshState() {
  return makeState();
}
