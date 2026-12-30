/**
 * Persistent Singleton Audio Controller for Rejected Candidate Epilogue
 * Track: Hindia - Evaluasi (/audio/hindia-evaluasi.mp3)
 *
 * Requirements:
 * 1. Primed synchronously on user submit gesture so delayed playback after fade-to-black
 *    is never blocked by mobile/desktop browser autoplay policies.
 * 2. Starts playing right as the black vinyl disc appears, skipping directly to 00:15.
 * 3. Stays playing across phase navigation until the user leaves the website or the track ends.
 */

const TRACK_SRC = `${import.meta.env.BASE_URL}audio/hindia-evaluasi.mp3`;
const START_OFFSET_SECONDS = 15;
const TARGET_VOLUME = 0.88;

let sharedAudio = null;
let isPrimed = false;
let activePlayRequested = false;
let fadeRafId = null;
let unlockFallbackBound = false;

function getOrCreateAudio() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  if (!sharedAudio) {
    const existing = document.getElementById('evos-epilogue-audio');
    if (existing) {
      sharedAudio = existing;
      return sharedAudio;
    }
    const audio = document.createElement('audio');
    audio.id = 'evos-epilogue-audio';
    audio.src = TRACK_SRC;
    audio.preload = 'auto';
    audio.loop = false;
    audio.playsInline = true;
    audio.style.display = 'none';
    const syncAttrs = () => {
      audio.dataset.playing = String(!audio.paused && !audio.ended);
      audio.dataset.currentTime = Number(audio.currentTime || 0).toFixed(2);
    };
    audio.addEventListener('play', syncAttrs);
    audio.addEventListener('pause', syncAttrs);
    audio.addEventListener('ended', syncAttrs);
    audio.addEventListener('timeupdate', syncAttrs);
    audio.addEventListener('seeked', syncAttrs);
    document.body.appendChild(audio);
    sharedAudio = audio;
  }
  return sharedAudio;
}

function cancelVolumeFade() {
  if (fadeRafId !== null) {
    cancelAnimationFrame(fadeRafId);
    fadeRafId = null;
  }
}

function fadeVolumeIn(audio, durationMs = 900) {
  cancelVolumeFade();
  const startTime = performance.now();
  audio.volume = 0.02;

  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / durationMs);
    // Smooth ease-out curve
    const eased = 1 - Math.pow(1 - progress, 2);
    audio.volume = Math.min(1, 0.02 + (TARGET_VOLUME - 0.02) * eased);
    if (progress < 1 && !audio.paused) {
      fadeRafId = requestAnimationFrame(step);
    } else {
      fadeRafId = null;
    }
  };

  fadeRafId = requestAnimationFrame(step);
}

function seekToStartOffset(audio) {
  const applySeek = () => {
    try {
      if (audio.duration && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(START_OFFSET_SECONDS, Math.max(0, audio.duration - 1));
      } else {
        audio.currentTime = START_OFFSET_SECONDS;
      }
    } catch {
      // Ignore transient seek errors before metadata is ready
    }
  };

  if (audio.readyState >= 1) {
    applySeek();
  } else {
    audio.addEventListener('loadedmetadata', applySeek, { once: true });
    audio.load();
  }
}

/**
 * Call synchronously inside a click/submit event handler ("Reveal Result")
 * to unlock HTMLAudioElement playback across iOS Safari / Android / Desktop Chrome
 * without interrupting the song if it is already playing from an earlier view.
 */
export function primeEpilogueMusic() {
  const audio = getOrCreateAudio();
  if (!audio) return;

  // Never interrupt if the song is already actively playing
  if (!audio.paused && !audio.ended && activePlayRequested) {
    isPrimed = true;
    return;
  }

  if (isPrimed) return;

  try {
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        isPrimed = true;
        if (!activePlayRequested) {
          audio.pause();
          audio.muted = false;
          seekToStartOffset(audio);
        } else {
          audio.muted = false;
        }
      }).catch(() => {
        audio.muted = false;
      });
    } else {
      audio.muted = false;
    }
  } catch {
    audio.muted = false;
  }
}

/**
 * Starts Hindia - Evaluasi at 00:15 when the black vinyl disc appears.
 * Deliberately never paused on component unmount so playback continues until
 * the track finishes naturally or the user closes/leaves the website.
 */
export function startEpilogueMusicAt15() {
  const audio = getOrCreateAudio();
  if (!audio) return;

  activePlayRequested = true;
  audio.muted = false;
  seekToStartOffset(audio);

  const attemptPlay = () => {
    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            // Re-verify 15s offset in case browser reset to 0 on initial play
            if (audio.currentTime < START_OFFSET_SECONDS - 0.5) {
              seekToStartOffset(audio);
            }
            fadeVolumeIn(audio, 950);
          })
          .catch(() => {
            bindGestureFallback(audio);
          });
      } else {
        fadeVolumeIn(audio, 950);
      }
    } catch {
      bindGestureFallback(audio);
    }
  };

  if (audio.readyState >= 1) {
    attemptPlay();
  } else {
    audio.addEventListener(
      'canplay',
      () => {
        if (activePlayRequested && audio.paused) {
          seekToStartOffset(audio);
          attemptPlay();
        }
      },
      { once: true }
    );
    attemptPlay();
  }
}

function bindGestureFallback(audio) {
  if (unlockFallbackBound || typeof window === 'undefined') return;
  unlockFallbackBound = true;

  const resumeOnGesture = () => {
    unlockFallbackBound = false;
    window.removeEventListener('pointerdown', resumeOnGesture);
    window.removeEventListener('keydown', resumeOnGesture);
    window.removeEventListener('touchstart', resumeOnGesture);

    if (!activePlayRequested || !audio.paused) return;
    audio.muted = false;
    seekToStartOffset(audio);
    audio
      .play()
      .then(() => {
        if (audio.currentTime < START_OFFSET_SECONDS - 0.5) {
          seekToStartOffset(audio);
        }
        fadeVolumeIn(audio, 950);
      })
      .catch(() => {});
  };

  window.addEventListener('pointerdown', resumeOnGesture, { once: true });
  window.addEventListener('keydown', resumeOnGesture, { once: true });
  window.addEventListener('touchstart', resumeOnGesture, { once: true });
}
