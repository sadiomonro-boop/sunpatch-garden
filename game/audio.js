// Sunpatch Garden — sound.
// One job: every sound the game makes, synthesised with WebAudio.
// No audio files, no network. A mute flag silences everything.

let ctx = null;
let muted = false;

// The single mute switch. Every sound checks this flag before playing;
// input.js and main.js call setMuted whenever the player toggles mute,
// by button click or by the M key.
export function setMuted(value) {
  muted = value;
}

// Lazily create the context on the first user gesture, so browsers that
// block autoplay never throw. A context created while muted stays silent
// because every tone/noise helper returns early while muted is true.
function audioCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t0);
}

// ---- Named sounds, one per game event -------------------------------------

export function playTill() {
  tone(140, 0.12, 'triangle', 0.22, 0, 90);
  noiseBurst(0.08, 0.12, 900);
}

export function playPlant() {
  tone(520, 0.1, 'sine', 0.2, 0, 340);
  tone(780, 0.12, 'sine', 0.14, 0.06, 520);
}

export function playWater() {
  noiseBurst(0.45, 0.18, 2400);
  tone(900, 0.4, 'sine', 0.05, 0, 420);
}

export function playHarvest() {
  tone(660, 0.1, 'triangle', 0.2);
  tone(880, 0.1, 'triangle', 0.2, 0.08);
  tone(990, 0.16, 'triangle', 0.2, 0.16);
}

export function playCoin() {
  tone(1180, 0.09, 'square', 0.08);
  tone(1560, 0.18, 'square', 0.08, 0.07);
}

export function playBuy() {
  tone(440, 0.08, 'sine', 0.16);
  tone(660, 0.12, 'sine', 0.16, 0.06);
}

export function playError() {
  tone(180, 0.16, 'sawtooth', 0.1, 0, 120);
}

export function playDayEnd() {
  tone(523, 0.14, 'triangle', 0.18);
  tone(659, 0.14, 'triangle', 0.18, 0.12);
  tone(784, 0.22, 'triangle', 0.18, 0.24);
}

export function playSeasonEnd() {
  const notes = [523, 659, 784, 1046, 784, 1046];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.14));
}

export function playClick() {
  tone(700, 0.05, 'sine', 0.1);
}
