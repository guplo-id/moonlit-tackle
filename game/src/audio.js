// Synthesised sound: no assets, everything is oscillators and filtered noise.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  cast()    { noise(0.35, 0.06, 1600); tone(700, 0.3, 'sine', 0.03, 240); },
  splash()  { noise(0.28, 0.16, 700); noise(0.18, 0.08, 1400, 0.05); },
  nibble()  { tone(880, 0.07, 'triangle', 0.06); },
  bite()    { tone(1180, 0.12, 'square', 0.07); tone(1560, 0.16, 'square', 0.06, null, 0.09); },
  hook()    { tone(320, 0.18, 'triangle', 0.14, 640); noise(0.2, 0.12, 900); },
  reel()    { tone(1500 + Math.random() * 300, 0.03, 'square', 0.015); },
  surge()   { tone(180, 0.35, 'sawtooth', 0.07, 90); },
  snap()    { noise(0.12, 0.2, 2600); tone(900, 0.3, 'sine', 0.1, 120); },
  catch()   { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, null, i * 0.09)); noise(0.4, 0.1, 800); },
  rare()    { [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.3, 'sine', 0.11, null, i * 0.1)); },
  coin()    { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.14, 'square', 0.05, null, 0.07); },
  buy()     { tone(660, 0.1, 'triangle', 0.1); tone(990, 0.16, 'triangle', 0.1, null, 0.08); },
  deny()    { tone(220, 0.16, 'square', 0.06, 170); },
  dayEnd()  { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.1, null, i * 0.14)); },
};
