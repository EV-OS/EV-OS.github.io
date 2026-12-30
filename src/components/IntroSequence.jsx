import React, { useEffect, useRef, useState } from 'react';
import { INTRO_CONFIG } from '../data/recruitmentData';

const INTRO_AUDIO_SRC = `${import.meta.env.BASE_URL}audio/intro-car-accelerating.mp4`;
const INTRO_BOOST_GAIN = 1.15; // 115% volume via Web Audio GainNode
const INTRO_AUDIO_START_OFFSET = 0.55; // Skips initial 0.55s low-idle approach so throttle matches stroke start
// Measured PCM climax is at 3.45s of file -> 3.45 - 0.55 = 2.90s of visual timeline (exact 94% logoFillBloom peak!)

let cachedDecodedBuffer = null;
let pendingDecodePromise = null;

function getIntroAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!window._evosIntroAudioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      window._evosIntroAudioCtx = new AudioCtx();
    }
  }
  return window._evosIntroAudioCtx;
}

function loadAndDecodeIntroBuffer(ctx) {
  if (cachedDecodedBuffer) {
    return Promise.resolve(cachedDecodedBuffer);
  }
  if (pendingDecodePromise) {
    return pendingDecodePromise;
  }
  pendingDecodePromise = fetch(INTRO_AUDIO_SRC)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((ab) => ctx.decodeAudioData(ab))
    .then((decoded) => {
      cachedDecodedBuffer = decoded;
      pendingDecodePromise = null;
      return decoded;
    })
    .catch((err) => {
      pendingDecodePromise = null;
      throw err;
    });

  return pendingDecodePromise;
}

/**
 * Phase 0 (First Loading Screen Only):
 * Frame-locked Web Audio PCM playback (115% gain, 1.0x natural pitch/timbre, 0.55s start offset)
 * synchronized directly to the EV-OS logo stroke trace, 2.90s engine climax bloom, and 3.25s->4.40s Doppler fade.
 */
export default function IntroSequence({ onFinished }) {
  const [stage, setStage] = useState('playing');
  const [animActive, setAnimActive] = useState(false);
  const [audioDiag, setAudioDiag] = useState('init');

  const videoRef = useRef(null);
  const completedRef = useRef(false);
  const animStartWallRef = useRef(0);
  const activeSourceRef = useRef(null);
  const activeGainRef = useRef(null);
  const gestureCleanupRef = useRef(() => {});

  const stopActiveAudio = (fadeSec = 0) => {
    const src = activeSourceRef.current;
    const gain = activeGainRef.current;
    const ctx = getIntroAudioCtx();
    if (!src || !gain || !ctx) return;

    try {
      if (fadeSec > 0 && ctx.state === 'running') {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
        src.stop(now + fadeSec + 0.02);
      } else {
        src.stop();
      }
    } catch {
      // Ignore if already stopped
    }
    activeSourceRef.current = null;
    activeGainRef.current = null;
  };

  useEffect(() => {
    let cancelled = false;
    let dissolveTimer;
    let finishTimer;
    let safetyStartTimer;
    let diagInterval;

    const triggerSlowDarkTransition = () => {
      if (completedRef.current || cancelled) return;
      completedRef.current = true;
      gestureCleanupRef.current();
      setStage('fading');

      // Smooth acoustic fade-out matching the visual dark dissolve
      stopActiveAudio((INTRO_CONFIG.fadeOutToDarkMs + 100) / 1000);

      finishTimer = setTimeout(() => {
        if (!cancelled) {
          onFinished();
        }
      }, INTRO_CONFIG.fadeOutToDarkMs + 250);
    };

    const launchVisualTimeline = () => {
      if (cancelled || animStartWallRef.current > 0) return;
      animStartWallRef.current = performance.now();
      setAnimActive(true);
      dissolveTimer = setTimeout(() => {
        triggerSlowDarkTransition();
      }, INTRO_CONFIG.fallbackDurationMs);
    };

    if (INTRO_CONFIG.videoSrc && videoRef.current) {
      launchVisualTimeline();
      const vid = videoRef.current;
      vid.muted = false;
      vid.volume = 1.0;
      vid.play().catch(() => {
        if (cancelled) return;
        vid.muted = true;
        vid.play().catch(() => {});
      });
    } else {
      // Safety fallback: never delay visuals by more than 160ms even on slow disk
      safetyStartTimer = setTimeout(() => {
        launchVisualTimeline();
      }, 160);

      const ctx = getIntroAudioCtx();
      if (!ctx) {
        launchVisualTimeline();
      } else {
        const startSyncedSource = (buffer, elapsedVisualSec = 0) => {
          if (cancelled || completedRef.current || activeSourceRef.current) return;
          const offset = Math.min(
            buffer.duration - 0.1,
            INTRO_AUDIO_START_OFFSET + Math.max(0, elapsedVisualSec)
          );
          const source = ctx.createBufferSource();
          source.buffer = buffer;

          const gainNode = ctx.createGain();
          // Smooth 35ms micro-ramp to 1.15 (115% volume) prevents click transient at 0.55s offset
          const now = ctx.currentTime;
          gainNode.gain.setValueAtTime(0.01, now);
          gainNode.gain.linearRampToValueAtTime(INTRO_BOOST_GAIN, now + 0.035);

          source.connect(gainNode);
          gainNode.connect(ctx.destination);
          source.start(now, offset);

          activeSourceRef.current = source;
          activeGainRef.current = gainNode;

          const playStartCtxTime = now;
          const updateDiag = () => {
            if (cancelled) return;
            const cur = offset + (ctx.currentTime - playStartCtxTime);
            setAudioDiag(
              `playing|t=${cur.toFixed(2)}|offset=${offset.toFixed(2)}|gain=${INTRO_BOOST_GAIN.toFixed(2)}|err=none`
            );
          };
          updateDiag();
          diagInterval = setInterval(updateDiag, 250);
        };

        // Defer 16ms past React 18 StrictMode synthetic unmount before starting AudioContext source
        const strictTimer = setTimeout(() => {
          if (cancelled) return;
          loadAndDecodeIntroBuffer(ctx)
            .then(async (buffer) => {
              if (cancelled || completedRef.current) return;
              clearTimeout(safetyStartTimer);

              try {
                if (ctx.state === 'suspended') {
                  await ctx.resume();
                }
              } catch {
                // Handled below if still suspended
              }

              if (cancelled || completedRef.current) return;

              // Lock visual frame 0 directly to audio start!
              launchVisualTimeline();

              if (ctx.state === 'running') {
                const elapsedSec = (performance.now() - animStartWallRef.current) / 1000;
                startSyncedSource(buffer, elapsedSec);
              } else {
                setAudioDiag(`blocked|t=0.55|gain=${INTRO_BOOST_GAIN.toFixed(2)}|err=Suspended`);
                const unlockOnGesture = () => {
                  cleanup();
                  if (cancelled || completedRef.current) return;
                  ctx
                    .resume()
                    .then(() => {
                      if (cancelled || completedRef.current) return;
                      const elapsedSec =
                        animStartWallRef.current > 0
                          ? (performance.now() - animStartWallRef.current) / 1000
                          : 0;
                      startSyncedSource(buffer, elapsedSec);
                    })
                    .catch(() => {});
                };
                const cleanup = () => {
                  window.removeEventListener('pointerdown', unlockOnGesture);
                  window.removeEventListener('keydown', unlockOnGesture);
                  window.removeEventListener('touchstart', unlockOnGesture);
                  window.removeEventListener('click', unlockOnGesture);
                };
                window.addEventListener('pointerdown', unlockOnGesture, { once: true });
                window.addEventListener('keydown', unlockOnGesture, { once: true });
                window.addEventListener('touchstart', unlockOnGesture, { once: true });
                window.addEventListener('click', unlockOnGesture, { once: true });
                gestureCleanupRef.current = cleanup;
              }
            })
            .catch((err) => {
              if (!cancelled) {
                setAudioDiag(`error|err=${String(err?.message || 'DecodeError')}`);
                launchVisualTimeline();
              }
            });
        }, 16);

        return () => {
          cancelled = true;
          clearTimeout(strictTimer);
          clearTimeout(safetyStartTimer);
          clearTimeout(dissolveTimer);
          clearTimeout(finishTimer);
          clearInterval(diagInterval);
          gestureCleanupRef.current();
          stopActiveAudio(0);
        };
      }
    }

    return () => {
      cancelled = true;
      clearTimeout(safetyStartTimer);
      clearTimeout(dissolveTimer);
      clearTimeout(finishTimer);
      clearInterval(diagInterval);
      gestureCleanupRef.current();
      stopActiveAudio(0);
    };
  }, []);

  return (
    <div
      data-intro-audio={audioDiag}
      className={`fixed inset-0 z-50 bg-[#020306] flex items-center justify-center overflow-hidden select-none ${
        animActive ? 'intro-active' : ''
      }`}
    >
      <div
        style={{
          transitionDuration: `${INTRO_CONFIG.fadeOutToDarkMs}ms`,
        }}
        className={`relative w-full h-full flex flex-col items-center justify-center transition-opacity ease-[cubic-bezier(0.4,0,0.2,1)] ${
          stage === 'fading' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {INTRO_CONFIG.videoSrc ? (
          <video
            ref={videoRef}
            src={INTRO_CONFIG.videoSrc}
            playsInline
            onEnded={() => onFinished()}
            onError={() => onFinished()}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="relative flex flex-col items-center justify-center px-6">
            {/* Ambient Cobalt Ignition Halo (swells with engine RPM peak at 2.90s) */}
            <div
              aria-hidden="true"
              className="intro-halo absolute w-[340px] h-[340px] rounded-full blur-[95px] pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(37, 99, 235, 0.46) 0%, rgba(2, 3, 6, 0) 70%)',
              }}
            />

            {/* Animated Laser-Traced Official EV-OS Crowned Monogram */}
            <svg
              viewBox="0 0 200 190"
              fill="none"
              className="w-32 h-32 sm:w-36 sm:h-36 relative z-10"
              aria-label="EV-OS Ignition Animation"
            >
              <defs>
                <linearGradient
                  id="introGold"
                  x1="12"
                  y1="10"
                  x2="175"
                  y2="182"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#F8FAFC" />
                  <stop offset="50%" stopColor="#CBD5E1" />
                  <stop offset="100%" stopColor="#60A5FA" />
                </linearGradient>
              </defs>

              {/* Precision Stroke Trace Layer */}
              <g stroke="#93C5FD" strokeWidth="2.2" className="intro-logo-stroke">
                <path d="M23 10 H52 L60 22 H84.5 V14.5 H116.5 V22 H141 L149 10 H178 L163 33.5 H38.5 Z" />
                <path d="M0 39 H38 L99 130 L80 158.5 L0 39 Z M27 53.5 H32.2 L80.2 125.5 H75 L27 53.5 Z" />
                <path d="M43 39 H159 L149.5 53.5 H79.5 L83.5 59 H146 L101 126.5 L73 84 H99.5 L104.8 92.5 L115 78.5 H69 Z" />
                <path d="M164 39 H200 L100 188.5 L82.5 162.5 Z" />
              </g>

              {/* Solid Metallic Fill Layer Blooming In at Peak RPM */}
              <g fill="url(#introGold)" className="intro-logo-fill">
                <path d="M23 10 H52 L60 22 H84.5 V14.5 H116.5 V22 H141 L149 10 H178 L163 33.5 H38.5 Z" />
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M0 39 H38 L99 130 L80 158.5 L0 39 Z M27 53.5 H32.2 L80.2 125.5 H75 L27 53.5 Z"
                />
                <path d="M43 39 H159 L149.5 53.5 H79.5 L83.5 59 H146 L101 126.5 L73 84 H99.5 L104.8 92.5 L115 78.5 H69 Z" />
                <path d="M164 39 H200 L100 188.5 L82.5 162.5 Z" />
              </g>
            </svg>

            {/* Razor-Thin Electric Horizon Sweep Line (locks to 100% right at 2.90s peak roar) */}
            <div className="mt-8 w-44 sm:w-56 h-[1px] bg-white/10 overflow-hidden relative z-10">
              <div className="intro-line-fill h-full bg-gradient-to-r from-transparent via-white to-[#3B82F6]" />
            </div>

            <p className="intro-caption mt-4 font-['Space_Grotesk'] text-[11px] tracking-[0.34em] uppercase text-white/60">
              EV-OS · UNIVERSITAS AIRLANGGA
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
