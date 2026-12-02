// sound.js: every sound is synthesized with WebAudio — no audio files, no
// network. Sounds stay silent until the first user gesture creates the
// AudioContext, and M (or the speaker button) mutes them.
let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (context === null) context = new (window.AudioContext ?? window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, start, duration, type = 'sine', volume = 0.08) {
  const ctx = audio();
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration);
}

export const sfx = {
  /** A tile joins the path. */
  pick() { tone(520, 0, 0.07, 'triangle', 0.05); },
  /** A word is accepted: a little rising arpeggio, higher with the chain. */
  good(chain = 1) {
    const base = 440 + Math.min(chain, 8) * 30;
    tone(base, 0, 0.09, 'triangle', 0.07);
    tone(base * 1.25, 0.08, 0.09, 'triangle', 0.07);
    tone(base * 1.5, 0.16, 0.14, 'triangle', 0.07);
  },
  /** A word is rejected: a short low buzz. */
  bad() { tone(140, 0, 0.16, 'sawtooth', 0.05); },
  /** Level up: a quick fanfare. */
  level() {
    tone(523, 0, 0.1, 'triangle', 0.07);
    tone(659, 0.09, 0.1, 'triangle', 0.07);
    tone(784, 0.18, 0.16, 'triangle', 0.07);
  },
  /** The clock is nearly out. */
  tick() { tone(880, 0, 0.05, 'square', 0.03); },
  /** The round is over. */
  over() {
    tone(392, 0, 0.14, 'triangle', 0.07);
    tone(330, 0.13, 0.14, 'triangle', 0.07);
    tone(262, 0.26, 0.26, 'triangle', 0.07);
  },
};
