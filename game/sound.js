// Bunyi WebAudio yang disintesis — tanpa berkas suara.
let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator(), gain = a.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.1, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const gain = a.createGain(); gain.gain.value = vol;
  const filter = a.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t0);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.08),
  move: () => { tone(220, 0.08, 'triangle', 0.05); tone(196, 0.08, 'triangle', 0.05, null, 0.09); },
  slash: () => { noise(0.14, 0.14); tone(880, 0.12, 'sawtooth', 0.05, 220); },
  bow: () => tone(1200, 0.16, 'sine', 0.09, 300),
  hit: () => { noise(0.1, 0.16); tone(140, 0.14, 'square', 0.08, 70); },
  crit: () => { tone(1046, 0.1, 'square', 0.09); tone(1568, 0.16, 'square', 0.09, null, 0.08); noise(0.16, 0.14); },
  heal: () => { tone(523, 0.16, 'sine', 0.09); tone(659, 0.16, 'sine', 0.09, null, 0.1); tone(784, 0.24, 'sine', 0.09, null, 0.2); },
  skill: () => { tone(392, 0.12, 'triangle', 0.11); tone(587, 0.12, 'triangle', 0.11, null, 0.1); tone(880, 0.26, 'triangle', 0.11, null, 0.2); },
  death: () => tone(320, 0.4, 'sawtooth', 0.07, 60),
  stun: () => { tone(988, 0.1, 'sine', 0.09); tone(988, 0.1, 'sine', 0.09, null, 0.14); },
  turn: () => tone(494, 0.09, 'triangle', 0.07),
  enemyTurn: () => tone(262, 0.14, 'triangle', 0.08, 196),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.1, null, i * 0.17)),
};
