// Sunpatch Garden — entry point.
// One job: wire the canvas, the game loop and the input together, and
// honour the ?shot= presets that stage frozen scenes for screenshots.

import { GRID, VIEW_H, VIEW_W } from './config.js';
import { handleClick, handleKey } from './input.js';
import { render } from './render.js';
import { applyShot, freshState } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = freshState();
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, inside: false };

// Frozen staged scenes (?shot=cover etc.) never advance on their own.
let frozen = false;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  frozen = applyShot(state, shotName);
  // Hide the OS cursor over the canvas so the drawn tool-in-hand is the
  // only cursor the screenshot shows, and park that tool over the
  // keyboard-cursor bed so the can-in-hand reads in every frozen shot.
  if (frozen) {
    canvas.style.cursor = 'none';
    mouse.x = GRID.x + state.cursor.col * (GRID.plotW + GRID.gapX) + GRID.plotW / 2;
    mouse.y = GRID.y + state.cursor.row * (GRID.plotH + GRID.gapY) + GRID.plotH / 2;
    mouse.inside = true;
  }
}

function toCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = toCanvasCoords(e);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = true;
});
canvas.addEventListener('mouseleave', () => {
  mouse.inside = false;
});
canvas.addEventListener('click', (e) => {
  const p = toCanvasCoords(e);
  handleClick(state, p.x, p.y);
});

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  handleKey(state, e);
  setMuted(state.muted);
});

// Expose the live state for play-testing from the browser console.
window.__garden = state;

function frame(now) {
  render(ctx, state, mouse, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
