import React, { useEffect, useRef, useState } from 'react';

const SLIDE_DURATION_MS = 5200;

export default function HeroCarousel({ slides, onOpenApply }) {
  // trackIdx 0..slides.length-1 are real slides; trackIdx === slides.length is seamless clone of slide 0
  const [trackIdx, setTrackIdx] = useState(0);
  const [instantJump, setInstantJump] = useState(false);
  const [paused, setPaused] = useState(false);
  const [progressKey, setProgressKey] = useState(0);

  const parallaxRef = useRef(null);
  const dragStartX = useRef(null);
  const total = slides.length;
  const activeLogicalIdx = trackIdx % total;

  // Smooth 60fps lerped mouse parallax on ambient geometric overlay (zero React re-renders)
  useEffect(() => {
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let raf;

    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = nx * -16;
      targetY = ny * -12;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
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

  // Re-enable CSS transition smoothly on next double-RAF after an instant loop wrap
  useEffect(() => {
    if (!instantJump) return;
    let raf1;
    let raf2;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setInstantJump(false);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [instantJump]);

  // Automatic leftward advance every SLIDE_DURATION_MS
  useEffect(() => {
    if (paused || instantJump) return;
    const timer = setTimeout(() => {
      setTrackIdx((prev) => {
        // Safety guard against tab-background buildup
        if (prev >= total) return prev;
        return prev + 1;
      });
      setProgressKey((k) => k + 1);
    }, SLIDE_DURATION_MS);

    return () => clearTimeout(timer);
  }, [trackIdx, paused, instantJump, total]);

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget) return;
    if (trackIdx === total) {
      setInstantJump(true);
      setTrackIdx(0);
    }
  };

  const goToSlide = (idx) => {
    setInstantJump(false);
    setTrackIdx(idx);
    setProgressKey((k) => k + 1);
  };

  const handlePointerDown = (e) => {
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) < 48) return;

    if (delta < 0) {
      // Swipe left -> next slide
      if (trackIdx < total) {
        setInstantJump(false);
        setTrackIdx((p) => p + 1);
        setProgressKey((k) => k + 1);
      }
    } else {
      // Swipe right -> previous slide
      setInstantJump(false);
      setTrackIdx((p) => (p <= 0 ? total - 1 : p - 1));
      setProgressKey((k) => k + 1);
    }
  };

  const extendedSlides = [...slides, { ...slides[0], isClone: true }];

  return (
    <section
      id="home"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="relative h-screen min-h-[620px] max-h-[980px] w-full overflow-hidden bg-[#06080D] select-none"
    >
      {/* Subtle Ambient Geometric Triangle Matrix & Hairlines (Parallax Layer) */}
      <div
        ref={parallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 z-10 opacity-30"
      >
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="evosTriGrid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path
                d="M14 14 H30 L22 28 Z"
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="1"
              />
            </pattern>
            <radialGradient id="triFade" cx="18%" cy="28%" r="48%">
              <stop offset="0%" stopColor="white" stopOpacity="1" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </radialGradient>
            <mask id="triMask">
              <rect width="100%" height="100%" fill="url(#triFade)" />
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="url(#evosTriGrid)" mask="url(#triMask)" />
          <path
            d="M 0 110 L 420 110 L 340 0"
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="1"
          />
          <path
            d="M 1050 0 L 1050 160 L 940 0"
            fill="none"
            stroke="rgba(59,130,246,0.12)"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* Horizontal Sliding Track (GPU-Accelerated Smooth Leftward Glide) */}
      <div
        onTransitionEnd={handleTransitionEnd}
        style={{
          transform: `translate3d(-${trackIdx * 100}%, 0, 0)`,
          transition: instantJump
            ? 'none'
            : 'transform 1050ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="flex h-full w-full will-change-transform"
      >
        {extendedSlides.map((slide, idx) => {
          const isCurrent = idx === trackIdx || (trackIdx === total && idx === total);
          return (
            <div
              key={`${slide.id}-${idx}`}
              className="relative h-full w-full shrink-0 overflow-hidden flex items-center justify-center"
            >
              {/* Cinematic Ken Burns Background Photo */}
              <div className="absolute inset-0 overflow-hidden">
                <img
                  src={slide.image}
                  alt={slide.titlePlain}
                  style={{
                    objectPosition: slide.objectPosition || 'center center',
                  }}
                  className={`w-full h-full object-cover transition-transform duration-[6500ms] ease-out will-change-transform ${
                    isCurrent ? 'scale-[1.07]' : 'scale-100'
                  } opacity-45`}
                />
                {/* Deep Automotive Studio Dark Overlays for High Typography Contrast */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#06080D]/85 via-[#06080D]/55 to-[#07090E]" />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 48%, rgba(29, 78, 216, 0.18) 0%, rgba(7, 9, 14, 0.78) 72%)',
                  }}
                />
              </div>

              {/* Centered Editorial Slide Copy with Staggered Entrance */}
              <div className="relative z-20 max-w-3xl mx-auto px-6 text-center flex flex-col items-center">
                {/* Pill Eyebrow */}
                <div
                  className={`inline-flex items-center px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md text-[10px] sm:text-[11px] font-medium tracking-[0.22em] uppercase text-white/85 transition-all duration-700 delay-100 ${
                    isCurrent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                  }`}
                >
                  {slide.eyebrow}
                </div>

                {/* Bold All-Caps Display Headline */}
                <h1
                  className={`mt-5 font-['Space_Grotesk'] font-bold text-4xl sm:text-6xl md:text-7xl tracking-tight uppercase leading-[1.02] transition-all duration-700 delay-150 ${
                    isCurrent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
                  }`}
                >
                  <span>{slide.titleLead}</span>
                  {slide.titleAccent && (
                    <>
                      {' '}
                      <span className="text-[#3B82F6]">{slide.titleAccent}</span>
                    </>
                  )}
                </h1>

                {/* Concise 2-Line Subtitle */}
                <p
                  className={`mt-5 text-sm sm:text-base md:text-[17px] text-[#CBD5E1]/85 leading-relaxed max-w-xl transition-all duration-700 delay-200 ${
                    isCurrent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
                  }`}
                >
                  {slide.hashtag && (
                    <span className="font-semibold text-white">{slide.hashtag} </span>
                  )}
                  {slide.subtitle}
                </p>

                {/* Translucent Dark Pill CTA with Circular Directional Arrow */}
                <div
                  onMouseEnter={() => setPaused(true)}
                  onMouseLeave={() => setPaused(false)}
                  className={`mt-8 transition-all duration-700 delay-300 ${
                    isCurrent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
                  }`}
                >
                  {slide.actionType === 'apply' ? (
                    <button
                      type="button"
                      onClick={onOpenApply}
                      className="group inline-flex items-center gap-3.5 rounded-full border border-white/25 bg-[#0B0F1A]/75 hover:bg-white hover:text-[#07090E] hover:border-white backdrop-blur-md pl-6 pr-2.5 py-2.5 text-xs sm:text-sm font-medium tracking-wide transition-all duration-300"
                    >
                      <span>{slide.ctaLabel}</span>
                      <span className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-[#07090E]/10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                        <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
                          <path
                            d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </button>
                  ) : (
                    <a
                      href={slide.href}
                      className="group inline-flex items-center gap-3.5 rounded-full border border-white/25 bg-[#0B0F1A]/75 hover:bg-white hover:text-[#07090E] hover:border-white backdrop-blur-md pl-6 pr-2.5 py-2.5 text-xs sm:text-sm font-medium tracking-wide transition-all duration-300"
                    >
                      <span>{slide.ctaLabel}</span>
                      <span className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-[#07090E]/10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5">
                        <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
                          <path
                            d="M4.5 4.5L11.5 11.5M11.5 11.5H5.5M11.5 11.5V5.5"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Pagination Dots (with Live Progress Fill) & 01 / 04 Counter */}
      <div className="absolute bottom-8 inset-x-0 z-30 max-w-[1380px] mx-auto px-6 sm:px-12 flex items-center justify-between pointer-events-none">
        <div className="hidden sm:block w-16" />

        {/* Interactive Progress Dots */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="pointer-events-auto flex items-center gap-3"
        >
          {slides.map((s, idx) => {
            const active = idx === activeLogicalIdx;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => goToSlide(idx)}
                className={`relative h-2.5 rounded-full overflow-hidden transition-all duration-500 ${
                  active
                    ? 'w-9 bg-white/20 border border-white/40'
                    : 'w-2.5 border border-white/35 bg-transparent hover:border-white/80'
                }`}
              >
                {active && (
                  <span
                    key={`${progressKey}-${paused}`}
                    style={{
                      animationDuration: `${SLIDE_DURATION_MS}ms`,
                      animationPlayState: paused ? 'paused' : 'running',
                    }}
                    className="hero-progress-fill absolute inset-y-0 left-0 bg-white rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom-Right Slide Counter */}
        <div className="font-mono text-xs tracking-[0.22em] text-white/45">
          <span className="text-white/90">0{activeLogicalIdx + 1}</span> / 0{total}
        </div>
      </div>
    </section>
  );
}
