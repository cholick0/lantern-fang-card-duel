// audio.js — tiny WebAudio synth: card snaps, hits, heals, win/loss stingers.
// No audio files, created lazily on first user gesture; M mutes.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.09, 'triangle', 0.12, 780); },
  hit() { tone(180, 0.16, 'sawtooth', 0.14, 70); },
  block() { tone(320, 0.12, 'square', 0.07, 240); },
  heal() { tone(660, 0.22, 'sine', 0.12, 990); },
  hurt() { tone(140, 0.2, 'sawtooth', 0.13, 60); },
  resonance() { tone(880, 0.18, 'sine', 0.12, 1320); },
  turn() { tone(440, 0.08, 'triangle', 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.14), i * 130)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.13), i * 160)); },
};
