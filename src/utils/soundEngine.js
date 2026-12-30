/**
 * Minimalist Motorsport Web Audio Synthesizer
 * - Plays atmospheric EV turbine/harmonic ignition audio without external MP3 dependencies
 * - Attempts immediate unmuted playback on load; if blocked by cold-tab browser autoplay rules,
 *   seamlessly unlocks on the earliest pointer/touch/key gesture with zero permission prompts.
 */

let sharedCtx = null;
let mutedPref = false;

function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      sharedCtx = new AudioCtx();
    }
  }
  return sharedCtx;
}

export function setSoundMuted(muted) {
  mutedPref = muted;
}

export function isSoundMuted() {
  return mutedPref;
}

/**
 * Plays a deep cinematic EV ignition & metallic shimmer for the intro animation (~3.2s)
 * Returns true if audio started unmuted immediately, false if browser deferred until gesture.
 */
export async function playIntroIgnitionSound() {
  if (mutedPref) return false;
  const ctx = getAudioCtx();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  } catch {
    return false;
  }

  if (ctx.state !== 'running') {
    return false;
  }

  const now = ctx.currentTime;

  // Master gentle compressor/gain
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(0.22, now + 0.45);
  master.gain.setValueAtTime(0.22, now + 1.9);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
  master.connect(ctx.destination);

  // Lowpass filter opening smoothly like a dark studio door / electric inverter spooling up
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(140, now);
  filter.frequency.exponentialRampToValueAtTime(1450, now + 1.8);
  filter.frequency.exponentialRampToValueAtTime(220, now + 3.3);
  filter.Q.setValueAtTime(1.8, now);
  filter.connect(master);

  // Layer 1: Warm sub-bass drone (55Hz -> 82.4Hz E2)
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(55, now);
  sub.frequency.exponentialRampToValueAtTime(82.41, now + 2.1);
  sub.connect(filter);
  sub.start(now);
  sub.stop(now + 3.45);

  // Layer 2: Silky sawtooth harmonic (110Hz -> 164.81Hz E3)
  const harm = ctx.createOscillator();
  const harmGain = ctx.createGain();
  harm.type = 'sawtooth';
  harm.frequency.setValueAtTime(110, now);
  harm.frequency.exponentialRampToValueAtTime(164.81, now + 2.1);
  harmGain.gain.setValueAtTime(0.32, now);
  harm.connect(harmGain);
  harmGain.connect(filter);
  harm.start(now);
  harm.stop(now + 3.45);

  // Layer 3: High crystalline fifth chime at logo lock-in (t + 1.15s)
  const chime = ctx.createOscillator();
  const chimeGain = ctx.createGain();
  chime.type = 'triangle';
  chime.frequency.setValueAtTime(493.88, now + 1.1); // B4
  chimeGain.gain.setValueAtTime(0.0001, now + 1.1);
  chimeGain.gain.exponentialRampToValueAtTime(0.09, now + 1.35);
  chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
  chime.connect(chimeGain);
  chimeGain.connect(ctx.destination);
  chime.start(now + 1.1);
  chime.stop(now + 3.25);

  return true;
}

/**
 * Plays a subtle 2.0-second heartbeat anticipation swell during Phase 3 (Transition — The Reveal)
 */
export async function playRevealTransitionSound(isQualified = true) {
  if (mutedPref) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') await ctx.resume();
  } catch {
    return;
  }
  if (ctx.state !== 'running') return;

  const now = ctx.currentTime;

  const sweep = ctx.createOscillator();
  const sweepFilter = ctx.createBiquadFilter();
  const sweepGain = ctx.createGain();

  sweep.type = 'sawtooth';
  sweep.frequency.setValueAtTime(73.42, now); // D2
  sweep.frequency.exponentialRampToValueAtTime(146.83, now + 1.85); // D3

  sweepFilter.type = 'lowpass';
  sweepFilter.frequency.setValueAtTime(160, now);
  sweepFilter.frequency.exponentialRampToValueAtTime(1200, now + 1.8);

  sweepGain.gain.setValueAtTime(0.0001, now);
  sweepGain.gain.exponentialRampToValueAtTime(0.14, now + 1.5);
  sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.05);

  sweep.connect(sweepFilter);
  sweepFilter.connect(sweepGain);
  sweepGain.connect(ctx.destination);
  sweep.start(now);
  sweep.stop(now + 2.1);

  const notes = isQualified ? [293.66, 369.99, 440.0, 587.33] : [220.0, 261.63, 329.63];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + 1.88);
    g.gain.setValueAtTime(0.0001, now + 1.88);
    g.gain.exponentialRampToValueAtTime(0.055 / (i * 0.4 + 1), now + 1.98);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + 1.88);
    osc.stop(now + 3.45);
  });
}
