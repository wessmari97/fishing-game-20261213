// audio.js — every sound is synthesised here: plips, splashes, reel clicks,
// a small catch arpeggio. No audio files, nothing to download.

let ctx = null, muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const a = ac(), t0 = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.15, freq = 900, delay = 0) {
  if (muted) return;
  const a = ac(), t0 = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}

export function playEvent(ev) {
  try {
    switch (ev) {
      case 'start': tone(392, 0.18, 'triangle', 0.1); tone(587, 0.24, 'triangle', 0.1, null, 0.1); break;
      case 'cast': noise(0.28, 0.05, 2400); break;
      case 'splash': noise(0.32, 0.16, 800); tone(320, 0.14, 'sine', 0.06, 140); break;
      case 'bite': tone(880, 0.1, 'square', 0.07); tone(1175, 0.16, 'square', 0.07, null, 0.09); noise(0.2, 0.12, 1000); break;
      case 'hook': tone(220, 0.2, 'sawtooth', 0.06, 440); noise(0.3, 0.14, 900); break;
      case 'leap': noise(0.36, 0.15, 1100); tone(500, 0.2, 'sine', 0.05, 900); break;
      case 'catch': [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09)); break;
      case 'rare': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.1)); break;
      case 'snap': noise(0.12, 0.2, 3200); tone(1200, 0.25, 'sawtooth', 0.05, 200, 0.03); break;
      case 'miss': case 'scare': case 'escape': tone(330, 0.25, 'sine', 0.08, 196); break;
      case 'buy': tone(988, 0.12, 'triangle', 0.1); tone(1319, 0.18, 'triangle', 0.1, null, 0.08); break;
      case 'deny': tone(185, 0.18, 'square', 0.05); break;
    }
  } catch { /* audio is garnish; never break the game for it */ }
}
