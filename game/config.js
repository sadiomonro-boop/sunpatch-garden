// Sunpatch Garden — configuration: crops, season, tools and screen layout.
// One job: every tunable number and every layout rectangle lives here, so
// the renderer and the input handler always agree on where things are.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// ---- Season ---------------------------------------------------------------
export const SEASON = {
  name: 'Sun Season',
  days: 12,
  goalCoins: 150,
  // The crop the season rewards: its sell price doubles all season.
  bonusCropId: 'tomato',
  bonusMultiplier: 2,
  startCoins: 30,
};

// ---- Crops ----------------------------------------------------------------
// days: full days of watering needed to reach maturity.
// seedCost: coins to buy one seed. sell: coins for one harvested crop.
// stageNames describe the four visible growth stages.
export const CROPS = [
  {
    id: 'radish',
    name: 'Ruby Radish',
    short: 'RADISH',
    days: 2,
    seedCost: 3,
    sell: 6,
    leaf: '#3fae5a',
    fruit: '#e5484d',
    blurb: 'Fast and cheap. Ready in 2 days.',
  },
  {
    id: 'carrot',
    name: 'Amber Carrot',
    short: 'CARROT',
    days: 3,
    seedCost: 5,
    sell: 12,
    leaf: '#4caf50',
    fruit: '#f28c28',
    blurb: 'Steady earner. Ready in 3 days.',
  },
  {
    id: 'tomato',
    name: 'Sun Tomato',
    short: 'TOMATO',
    days: 4,
    seedCost: 8,
    sell: 20,
    leaf: '#2e9e4f',
    fruit: '#ff5a3c',
    blurb: 'Season favourite — sells DOUBLE.',
  },
  {
    id: 'pumpkin',
    name: 'Moon Pumpkin',
    short: 'PUMPKIN',
    days: 5,
    seedCost: 12,
    sell: 32,
    leaf: '#3d9950',
    fruit: '#ff9f1c',
    blurb: 'Slow but the richest harvest.',
  },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

// ---- Garden grid ----------------------------------------------------------
export const GRID = {
  cols: 4,
  rows: 3,
  // Plot rectangles are computed from these in layout.js terms:
  x: 36,
  y: 118,
  plotW: 168,
  plotH: 158,
  gapX: 18,
  gapY: 16,
};

// ---- Tools ----------------------------------------------------------------
export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', verb: 'Till the soil' },
  { id: 'can', key: '2', name: 'Watering Can', verb: 'Water the bed' },
  { id: 'hand', key: '3', name: 'Harvest Hand', verb: 'Pick ripe crops' },
];

// Seed tools are the crops themselves: keys 4..7 select a seed packet.
export const SEED_KEYS = ['4', '5', '6', '7'];

// ---- Water / soil ---------------------------------------------------------
export const WATER = {
  perWatering: 45, // moisture added by one watering
  dailyDry: 30, // moisture lost at the end of each day
  thirstyBelow: 35, // below this a planted bed shows "thirsty"
  growthPerWateredDay: 1, // fraction of a full day's growth
};

// ---- Layout rectangles (canvas coordinates) -------------------------------
// Top bar
export const TOPBAR = { x: 0, y: 0, w: VIEW_W, h: 84 };
// Calendar block inside the top bar
export const CALENDAR = { x: 560, y: 10, w: 400, h: 64 };
// Coins + goal block inside the top bar
export const COINS = { x: 980, y: 10, w: 280, h: 64 };
// Right-hand side panel
export const PANEL = { x: 836, y: 100, w: 408, h: 512 };
// Toolbelt rows inside the panel (computed by index in render/input)
export const TOOLBELT = { x: 852, y: 156, w: 376, h: 96, rowH: 32 };
// Seed inventory rows inside the panel
export const SEEDS = { x: 852, y: 290, w: 376, h: 104, rowH: 26 };
// Harvest inventory + sell button inside the panel
export const HARVEST = { x: 852, y: 432, w: 376, h: 88, rowH: 22 };
// End Day button
export const END_DAY = { x: 852, y: 560, w: 376, h: 48 };
// Bottom hint bar
export const HINTBAR = { x: 0, y: 676, w: VIEW_W, h: 44 };
// Pause / mute buttons (top-right of the garden area)
export const PAUSE_BTN = { x: 740, y: 88, w: 76, h: 26 };
export const MUTE_BTN = { x: 652, y: 88, w: 76, h: 26 };
