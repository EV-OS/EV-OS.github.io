import React, { useEffect, useRef, useState } from 'react';
import { ARRIVAL_BACKGROUNDS } from '../data/recruitmentData';

const SLIDE_INTERVAL_MS = 5600;

/**
 * Responsive Seamless Living Background for Phase 1 Arrival:
 * - Supports high-information vertical/3:5 graphics (`mode: 'poster-stage'`, like TIMELINE)
 *   so 100% of every row from top logos down to `30 FINAL ANNOUNCEMENT` fits uncropped
 *   inside the right 3/5 on PC and full horizontal width above the bottom text on Mobile,
 *   seamlessly blended into `#040509` via Royal Cobalt ambient studio lighting.
 * - Also supports full 16:9 `2/5 + 3/5` landscape slides automatically.
 */
export default function ArrivalBackdrop({ dimmed = false }) {
  const slides = ARRIVAL_BACKGROUNDS;
  const total = slides.length;
  const hasMultiple = total > 1;

  const [trackIdx, setTrackIdx] = useState(0);
  const [instantJump, setInstantJump] = useState(false);
  const [progressKey, setProgressKey] = useState(0);
  const parallaxRef = useRef(null);

  const activeLogicalIdx = trackIdx % total;

  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let raf;

    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = nx * -12;
      targetY = ny * -9;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.055;
      curY += (targetY - curY) * 0.055;
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!instantJump) return;
    let r1;
    let r2;
    r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setInstantJump(false));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [instantJump]);

  useEffect(() => {
    if (!hasMultiple || dimmed || instantJump) return;
    const timer = setTimeout(() => {
      setTrackIdx((prev) => (prev >= total ? prev : prev + 1));
      setProgressKey((k) => k + 1);
    }, SLIDE_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [trackIdx, hasMultiple, dimmed, instantJump, total]);

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget) return;
    if (trackIdx === total) {
      setInstantJump(true);
      setTrackIdx(0);
    }
  };

  const extendedSlides = hasMultiple ? [...slides, { ...slides[0], isClone: true }] : slides;

  return (
    <>
      <div
        className={`fixed inset-0 z-0 overflow-hidden select-none transition-all duration-1000 ease-out ${
          dimmed ? 'opacity-20 scale-[1.01] blur-[4px]' : 'opacity-100 scale-100 blur-0'
        }`}
      >
        {/* 1. Atmospheric Dark-Studio Photographic Underlay (PC Left & Center Canvas)
               Eliminates the flat dead-black void by infusing subtle dark-cobalt automotive depth
               (like Anargya ITS's dark composite hero) without competing with typography! */}
        <div aria-hidden="true" className="hidden md:block pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={`${import.meta.env.BASE_URL}images/oscar-track.jpg`}
            alt=""
            className="absolute -left-[6%] bottom-[-6%] w-[64%] h-[78%] object-cover object-center opacity-[0.17] saturate-125 contrast-110 mix-blend-screen"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 78% 72% at 36% 62%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 54%, transparent 86%)',
              maskImage:
                'radial-gradient(ellipse 78% 72% at 36% 62%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 54%, transparent 86%)',
            }}
          />
          {/* Continuous Studio Cobalt Light Bridge connecting Left Typography Zone & Right Poster Stage */}
          <div
            className="absolute inset-0"
            style={{
              background: `
                radial-gradient(ellipse 52% 76% at 68% 50%, rgba(25, 58, 175, 0.50) 0%, rgba(12, 28, 96, 0.25) 55%, rgba(4, 5, 9, 0) 88%),
                radial-gradient(ellipse 46% 58% at 22% 52%, rgba(29, 78, 216, 0.19) 0%, rgba(10, 24, 78, 0.09) 55%, rgba(4, 5, 9, 0) 85%),
                radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.14) 0%, transparent 52%)
              `,
            }}
          />
        </div>

        {/* Mobile Ambient Royal Cobalt Glow */}
        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 88% 48% at 50% 38%, rgba(22, 52, 165, 0.44) 0%, rgba(10, 22, 78, 0.20) 58%, rgba(4, 5, 9, 0) 88%)',
          }}
        />

        {/* 2. Architectural Geometric Vector Matrix & Framing Hairlines (Anargya-Inspired Depth) */}
        <div
          ref={parallaxRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 z-10 opacity-55"
        >
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="arrivalTriGrid" width="42" height="42" patternUnits="userSpaceOnUse">
                <path
                  d="M13 13 H29 L21 27 Z"
                  fill="none"
                  stroke="rgba(147, 197, 253, 0.18)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="arrivalTriFade" cx="20%" cy="26%" r="46%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="65%" stopColor="white" stopOpacity="0.45" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id="arrivalTriMask">
                <rect width="100%" height="100%" fill="url(#arrivalTriFade)" />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="url(#arrivalTriGrid)" mask="url(#arrivalTriMask)" />
            {/* Subtle architectural framing vectors bridging the upper-left & center-bottom space */}
            <path
              d="M 0 116 L 430 116 L 348 0"
              fill="none"
              stroke="rgba(147, 197, 253, 0.11)"
              strokeWidth="1"
            />
            <path
              d="M 520 0 L 660 220 L 660 960"
              fill="none"
              stroke="rgba(59, 130, 246, 0.07)"
              strokeWidth="1"
            />
            <path
              d="M 140 1000 L 310 760 L 640 760"
              fill="none"
              stroke="rgba(255, 255, 255, 0.05)"
              strokeWidth="1"
            />
          </svg>
        </div>

        {/* ===================================================================
            PC / DESKTOP STAGE (`md:block`, >= 768px)
            Anchored inside the same max-w-[1520px] studio container so on wide
            1080p/1440p monitors the poster stays closely paired with the left
            headline instead of drifting far right and leaving a center void!
        ==================================================================== */}
        <div className="hidden md:block absolute inset-0 pointer-events-none">
          <div className="relative h-full w-full max-w-[1520px] mx-auto">
            <div
              style={{
                WebkitMaskImage:
                  'linear-gradient(to right, transparent 0%, black 8%, black 100%)',
                maskImage:
                  'linear-gradient(to right, transparent 0%, black 8%, black 100%)',
              }}
              className="absolute left-[46%] xl:left-[43%] right-4 inset-y-0 pt-5 pb-1 overflow-hidden"
            >
              <div
                onTransitionEnd={handleTransitionEnd}
                style={{
                  transform: `translate3d(-${trackIdx * 100}%, 0, 0)`,
                  transition: instantJump
                    ? 'none'
                    : 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="flex h-full w-full will-change-transform"
              >
                {extendedSlides.map((bg, idx) => (
                  <div
                    key={`desk-${bg.id}-${idx}`}
                    className="relative h-full w-full shrink-0 flex items-center justify-center"
                  >
                    {bg.mode === 'poster-stage' ? (
                      <img
                        src={bg.image}
                        alt="EV-OS Recruitment Announcement"
                        className="max-h-full max-w-full w-auto h-full object-contain"
                      />
                    ) : (
                      <img
                        src={bg.image}
                        alt=""
                        className="w-full h-full object-cover object-right opacity-90"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================
            MOBILE / PHONE STAGE (`md:hidden`, < 768px)
            Maximizes poster width almost bezel-to-bezel (`124%–136%` compensating
            for the feathered PNG studio margin) so every detail of TIMELINE and
            DOUBLE TROPHY reads large and crystal-clear on phone screens!
        ==================================================================== */}
        <div className="md:hidden absolute inset-0 pt-[26px] pb-[214px] overflow-hidden pointer-events-none">
          <div
            onTransitionEnd={handleTransitionEnd}
            style={{
              transform: `translate3d(-${trackIdx * 100}%, 0, 0)`,
              transition: instantJump
                ? 'none'
                : 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="flex w-full h-full items-center will-change-transform"
          >
            {extendedSlides.map((bg, idx) => (
              <div
                key={`mob-${bg.id}-${idx}`}
                className="relative w-full h-full shrink-0 overflow-visible flex items-center justify-center"
              >
                {bg.mode === 'poster-stage' ? (
                  <img
                    src={bg.mobileImage || bg.image}
                    alt="EV-OS Recruitment Announcement"
                    style={{
                      width: bg.mobileWidth || '126%',
                    }}
                    className="max-w-none max-h-[112%] h-auto object-contain"
                  />
                ) : (
                  <img
                    src={bg.mobileImage || bg.image}
                    alt=""
                    style={{
                      width: bg.mobileImage ? '100%' : '166.6667%',
                      maxWidth: 'none',
                      marginLeft: bg.mobileImage ? '0%' : '-66.6667%',
                    }}
                    className="block h-auto opacity-92"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Slide Progress Dots + Counter:
          - Mobile: bottom-right aligned across from `Check Your Result`
          - PC: bottom-left inside the dark 2/5 column so right 3/5 posters stay 100% clear! */}
      {!dimmed && hasMultiple && (
        <div className="fixed inset-x-0 bottom-[84px] md:bottom-10 z-30 pointer-events-none">
          <div className="max-w-[1520px] mx-auto px-5 sm:px-12 lg:px-20 flex justify-end md:justify-start">
            <div className="pointer-events-auto flex items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2 sm:gap-2.5">
                {slides.map((s, idx) => {
                  const active = idx === activeLogicalIdx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Background slide ${idx + 1}`}
                      onClick={() => {
                        setInstantJump(false);
                        setTrackIdx(idx);
                        setProgressKey((k) => k + 1);
                      }}
                      className={`relative h-1.5 sm:h-2 rounded-full overflow-hidden transition-all duration-500 ${
                        active
                          ? 'w-6 sm:w-7 bg-white/20 border border-white/40'
                          : 'w-1.5 sm:w-2 border border-white/35 bg-transparent hover:border-white/80'
                      }`}
                    >
                      {active && (
                        <span
                          key={progressKey}
                          style={{ animationDuration: `${SLIDE_INTERVAL_MS}ms` }}
                          className="arrival-progress-fill absolute inset-y-0 left-0 bg-white rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.2em] text-white/50">
                <span className="text-white/90">0{activeLogicalIdx + 1}</span> / 0{total}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
