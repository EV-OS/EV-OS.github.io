/**
 * 5.00-Second Reveal Choreography + Gentle 3.00s Fade-In Motorsport Climax (Accepted Only)
 * Source: /audio/accepted-race.mp3?v=3 (3.15s sample-shaped from race.mp4, 44.1kHz 192kbps)
 *
 * Exact Wall-Clock Timeline from clicking "Reveal Result" (when ACCEPTED):
 * - 0.00s -> 3.00s: Silent VERIFYING CREDENTIALS loading sweep (zero startling noise).
 * - 3.00s -> 4.95s: Starts at 0% volume at the 3.00s mark, fading in lightly (u^1.9 perceptual curve)
 *                   as the engine climbs through its gears toward redline.
 * - 4.95s -> 5.55s: Reaches 100% loud peak roar + upshift right at 5.00s while the horizon splits
 *                   and the dark shutter doors throw open the ACCEPTED card.
 * - 5.55s -> 6.15s: Smooth 0.60s cosine fade-out as the ACCEPTED card settles into place.
 */

const RACE_AUDIO_SRC = `${import.meta.env.BASE_URL}audio/accepted-race.mp3?v=7`;
const START_AT_REVEAL_SEC = 3.0;
const PLAYBACK_GAIN = 0.94;

let sharedCtx = null;
let decodedRaceBuffer = null;
let decodePromise = null;
let activeSource = null;
let activeGain = null;

function getRaceAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      sharedCtx = new AudioCtx();
    }
  }
  return sharedCtx;
}

function ensureBufferLoaded(ctx) {
  if (decodedRaceBuffer) {
    return Promise.resolve(decodedRaceBuffer);
  }
  if (decodePromise) {
    return decodePromise;
  }
  decodePromise = fetch(RACE_AUDIO_SRC)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((ab) => ctx.decodeAudioData(ab))
    .then((buf) => {
      decodedRaceBuffer = buf;
      decodePromise = null;
      return buf;
    })
    .catch((err) => {
      decodePromise = null;
      throw err;
    });

  return decodePromise;
}

/**
 * Call synchronously inside the user's "Reveal Result" submit handler
 * so AudioContext unlocks on the user gesture and the 77KB buffer pre-decodes
 * while Google Apps Script verifies credentials.
 */
export function primeAcceptedTransitionSound() {
  const ctx = getRaceAudioCtx();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore
  }

  ensureBufferLoaded(ctx).catch(() => {});
}

/**
 * Stops any scheduled or currently playing accepted transition sound cleanly.
 */
export function stopAcceptedTransitionSound(fadeSec = 0.15) {
  const src = activeSource;
  const gain = activeGain;
  const ctx = sharedCtx;
  activeSource = null;
  activeGain = null;

  if (!src || !gain || !ctx) return;

  try {
    if (fadeSec > 0 && ctx.state === 'running') {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      src.stop(now + fadeSec + 0.02);
    } else {
      src.stop();
    }
  } catch {
    // Ignore if not started or already stopped
  }
}

/**
 * Schedules the gently fading-in race car sound to begin precisely at the 3.00-second mark
 * of the 5.00-second `reveal` loading screen for ACCEPTED candidates (`status === 'interview'`).
 */
export function playAcceptedTransitionSound() {
  const ctx = getRaceAudioCtx();
  if (!ctx) return;

  stopAcceptedTransitionSound(0);
  const revealWallStart = performance.now();

  ensureBufferLoaded(ctx)
    .then(async (buffer) => {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
      } catch {
        // Ignore
      }
      if (ctx.state !== 'running') return;

      const elapsedSec = (performance.now() - revealWallStart) / 1000;
      const remainingDelay = START_AT_REVEAL_SEC - elapsedSec;

      const startCtxTime = ctx.currentTime + Math.max(0, remainingDelay);
      const offset = remainingDelay < 0 ? Math.min(buffer.duration - 0.15, -remainingDelay) : 0;

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(PLAYBACK_GAIN, startCtxTime);

      source.connect(gainNode);
      gainNode.connect(ctx.destination);

      source.start(startCtxTime, offset);
      activeSource = source;
      activeGain = gainNode;

      source.onended = () => {
        if (activeSource === source) {
          activeSource = null;
          activeGain = null;
        }
      };
    })
    .catch(() => {});
}
