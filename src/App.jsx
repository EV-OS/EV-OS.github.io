import React, { useEffect, useRef, useState } from 'react';
import EvosLogo from './components/EvosLogo';
import IntroSequence from './components/IntroSequence';
import ArrivalBackdrop from './components/ArrivalBackdrop';
import RejectedEpilogue from './components/RejectedEpilogue';
import AcceptedAmbientMotes from './components/AcceptedAmbientMotes';
import {
  DEMO_SHORTCUTS,
  INTERVIEW_STEPS,
  IMPORTANT_DATES,
  RECRUITMENT_CONTACTS,
} from './data/recruitmentData';
import { cekHasil, isAppsScriptConfigured } from './utils/recruitmentApi';
import { primeEpilogueMusic } from './utils/epilogueMusic';
import {
  playAcceptedTransitionSound,
  primeAcceptedTransitionSound,
  stopAcceptedTransitionSound,
} from './utils/acceptedTransitionAudio';

function WhatsAppIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.11c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.8-4.18-4.94-4.37-.15-.2-1.18-1.57-1.18-3s.75-2.12 1.01-2.41c.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

export default function App() {
  // Phases: 'intro' -> 'arrival' -> 'identify' -> 'reveal' -> 'result'
  const [phase, setPhase] = useState('intro');
  const [backdropAwake, setBackdropAwake] = useState(false);

  const [nim, setNim] = useState('');
  const [email, setEmail] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [applicant, setApplicant] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [shutterDone, setShutterDone] = useState(false);

  const liveScriptEnabled = isAppsScriptConfigured();
  const cardTiltRef = useRef(null);
  const nimInputRef = useRef(null);

  const isNimReady = /^\d{9,}$/.test(nim.trim());
  const isEmailReady = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (phase !== 'identify') return;
    // Focus NIM field softly after entrance animation on desktop so user can type right away
    const focusTimer = setTimeout(() => {
      if (window.innerWidth >= 768) {
        nimInputRef.current?.focus();
      }
    }, 220);
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isChecking) {
        setPhase('arrival');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [phase, isChecking]);

  useEffect(() => {
    if (phase !== 'result' || applicant?.status !== 'interview') return;
    const timer = setTimeout(() => {
      setShutterDone(true);
    }, 1220);
    return () => clearTimeout(timer);
  }, [phase, applicant]);

  const handleIntroFinished = () => {
    setPhase('arrival');
    requestAnimationFrame(() => {
      setBackdropAwake(true);
    });
  };

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    if (isChecking) return;

    if (!/^\d{9,}$/.test(nim.trim())) {
      setLookupError('NIM must contain numbers only and be at least 9 digits.');
      return;
    }

    // Prime audio engines synchronously on user gesture so delayed playback is never blocked
    primeEpilogueMusic();
    primeAcceptedTransitionSound();

    setLookupError('');
    setIsChecking(true);

    try {
      const res = await cekHasil(nim, email);

      if (!res.found || !res.applicant) {
        setLookupError(
          res.message ||
            'No matching application found for that NIM and E-MAIL. Please verify both fields.'
        );
        setIsChecking(false);
        return;
      }

      setApplicant(res.applicant);
      setShutterDone(false);
      setIsChecking(false);
      setPhase('reveal');

      if (res.applicant.status === 'interview') {
        playAcceptedTransitionSound();
      }

      setTimeout(() => {
        setPhase('result');
      }, 5000);
    } catch (err) {
      console.error('[EV-OS Lookup Error]', err);
      const errMsg = err?.message || '';
      const isDeploymentConfig = /public access|non-JSON|HTTP 401|HTTP 403/i.test(errMsg);
      setLookupError(
        isDeploymentConfig
          ? errMsg
          : 'Unable to verify your credentials right now. Please check your connection and try again.'
      );
      setIsChecking(false);
    }
  };

  const fillDemo = (demo) => {
    setNim(demo.nim);
    setEmail(demo.email);
    setLookupError('');
  };

  const resetToIdentification = () => {
    stopAcceptedTransitionSound(0.15);
    setLookupError('');
    setPhase('identify');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCardMove = (e) => {
    const el = cardTiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transform = `perspective(1100px) rotateY(${(nx * 5).toFixed(2)}deg) rotateX(${(-ny * 5).toFixed(2)}deg)`;
  };

  const resetCardTilt = () => {
    if (cardTiltRef.current) {
      cardTiltRef.current.style.transform = 'perspective(1100px) rotateY(0deg) rotateX(0deg)';
    }
  };

  const isQualified = applicant?.status === 'interview';

  return (
    <div className="min-h-screen bg-[#040509] text-white relative overflow-x-hidden selection:bg-[#2563EB] selection:text-white">
      {/* =====================================================================
          PHASE 0 // IMMEDIATE INTRO ANIMATION + AUDIO -> SLOW FADE TO DARK
      ====================================================================== */}
      {phase === 'intro' && <IntroSequence onFinished={handleIntroFinished} />}

      {/* =====================================================================
          PERSISTENT LIVING ARRIVAL BACKGROUND (FAMILIAR TO LANDING PAGE)
      ====================================================================== */}
      {phase !== 'intro' && (
        <div
          className={`transition-opacity duration-[1500ms] ease-out ${
            backdropAwake ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <ArrivalBackdrop dimmed={phase !== 'arrival'} />
        </div>
      )}

      {/* =====================================================================
          MINIMALIST TOP BAR (HIDDEN ON ARRIVAL LANDING PAGE SO POSTER LOGOS STAND ALONE)
      ====================================================================== */}
      {phase !== 'intro' && phase !== 'arrival' && (
        <header
          className={`fixed top-0 inset-x-0 z-40 h-16 sm:h-24 px-5 sm:px-12 flex items-center justify-between transition-all duration-300 ${
            scrolled
              ? 'bg-[#040509]/88 backdrop-blur-md border-b border-white/[0.06]'
              : 'bg-transparent'
          }`}
        >
          {/* Left: Back link only when past Arrival */}
          <div className="w-20 sm:w-24">
            {(phase === 'identify' || phase === 'result') && (
              <button
                type="button"
                onClick={() => {
                  stopAcceptedTransitionSound(0.15);
                  if (window.location.hash) {
                    window.history.replaceState(null, '', window.location.pathname);
                  }
                  setPhase(phase === 'result' ? 'identify' : 'arrival');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-mono text-[11px] text-[#94A3B8] hover:text-white tracking-[0.18em] uppercase transition-colors"
              >
                BACK
              </button>
            )}
          </div>

          {/* Center: Official EV-OS Crowned Monogram */}
          <button
            type="button"
            onClick={() => {
              if (phase !== 'reveal') {
                stopAcceptedTransitionSound(0.15);
                if (window.location.hash) {
                  window.history.replaceState(null, '', window.location.pathname);
                }
                setPhase('arrival');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            aria-label="EV-OS Recruitment Home"
            className="p-2 text-white hover:opacity-85 transition-opacity cursor-pointer"
          >
            <EvosLogo className="h-9 sm:h-12 md:h-[52px] w-auto pointer-events-none" variant="white" />
          </button>

          {/* Empty balanced right spacer so center emblem stays dead-center */}
          <div className="w-20 sm:w-24" />
        </header>
      )}

      {/* =====================================================================
          PHASE 1 // ARRIVAL
          - PC / Desktop (`md:` >= 768px): Bigger editorial typography centered
            vertically inside the left 2/5 (`md:w-[40%]`) blank zone.
          - Mobile / Phone (`< 768px`): Compact typography anchored cleanly at the
            bottom (`justify-end`) beneath the zoomed right-3/5 design showcase.
      ====================================================================== */}
      {phase === 'arrival' && (
        <main className="relative z-10 min-h-[100dvh] max-w-[1520px] mx-auto px-5 sm:px-12 lg:px-20 flex flex-col justify-end md:justify-center pt-16 pb-[76px] md:py-24 pointer-events-none">
          <div className="phase-enter-delayed pointer-events-none w-full md:w-[44%] md:pl-2 lg:pl-6 space-y-2 md:space-y-5">
            {/* 1. Eyebrow Pill */}
            <div className="inline-flex items-center gap-2 md:gap-2.5 px-3 md:px-4 py-0.5 md:py-1.5 rounded-full border border-white/15 bg-[#070A12]/70 backdrop-blur-md text-[8.5px] md:text-[11px] font-medium tracking-[0.2em] md:tracking-[0.22em] text-white/90">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
              <span>6th COHORT - INTERNSHIP SELECTION</span>
            </div>

            {/* 2. Headline: Compact 24px at bottom on Phone; Bigger 48px-64px in left 2/5 on PC */}
            <h1 className="font-['Space_Grotesk'] font-bold text-[24px] md:text-5xl lg:text-[56px] xl:text-[64px] tracking-tight uppercase leading-[1.04]">
              THE NEXT <span className="text-[#3B82F6]">STEP</span>
            </h1>

            {/* 3. Description: Full width to right margin on Mobile (2-3 lines, keeping button at thumb height) */}
            <p className="w-full text-[11.5px] md:text-[15px] lg:text-base text-[#CBD5E1]/80 md:text-[#CBD5E1]/85 leading-[1.6] md:leading-[1.7] md:max-w-[440px]">
              6th Gen Phase 2 Selection is completed. Enter your registered NIM and{' '}
              <span className="whitespace-nowrap">E-MAIL</span> to see if you advance to the Internship Phase.
            </p>

            {/* 4. Action Pill */}
            <div className="pt-1 md:pt-2">
              <button
                type="button"
                onClick={() => setPhase('identify')}
                className="pointer-events-auto inline-flex items-center justify-center rounded-full bg-white text-[#040509] hover:bg-[#DBEAFE] active:scale-[0.98] px-5 md:px-7 py-2 md:py-3 text-[11.5px] md:text-sm font-semibold tracking-wide transition-all duration-300 shadow-[0_0_36px_rgba(255,255,255,0.16)]"
              >
                <span>Check Your Result</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* =====================================================================
          PHASE 2 // IDENTIFICATION — ARTISAN CREDENTIAL VERIFICATION STAGE
      ====================================================================== */}
      {phase === 'identify' && (
        <main className="relative z-10 min-h-[100dvh] px-5 sm:px-6 flex items-center justify-center pt-24 pb-12">
          {/* Subtle Ambient Royal Cobalt Studio Halo Behind Verification Frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[380px] rounded-full blur-[130px] -z-10"
            style={{
              background:
                'radial-gradient(circle, rgba(37, 99, 235, 0.24) 0%, rgba(4, 5, 9, 0) 72%)',
            }}
          />

          <div className="phase-enter credential-sheen card-chamfer-br w-full max-w-[460px] rounded-2xl border border-white/[0.12] bg-gradient-to-b from-[#0C1326]/92 via-[#080C17]/95 to-[#05070E]/96 backdrop-blur-xl p-6 sm:p-9 shadow-[0_30px_100px_rgba(0,0,0,0.75)]">
            {/* Top Architectural Header Strip */}
            <div className="pb-5 border-b border-white/[0.08]">
              <span className="font-mono text-[10.5px] tracking-[0.22em] uppercase text-[#93C5FD]">
                IDENTIFICATION
              </span>
            </div>

            {/* Editorial Title & Concise Copy */}
            <div className="pt-6 space-y-2">
              <h2 className="font-['Space_Grotesk'] font-bold text-2xl sm:text-[32px] tracking-tight text-white leading-tight">
                Find Your Result
              </h2>
              <p className="text-xs sm:text-[13.5px] text-[#94A3B8] leading-relaxed">
                Enter your registered NIM and E-MAIL to reveal your Selection Phase 2 result.
              </p>
            </div>

            <form onSubmit={handleLookupSubmit} className="mt-7 space-y-5">
              {/* Field: NIM */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="nim-input"
                    className="font-mono text-[10.5px] font-medium tracking-[0.2em] uppercase text-[#94A3B8]"
                  >
                    NIM
                  </label>
                  {isNimReady && (
                    <span className="font-mono text-[10px] tracking-[0.16em] text-[#60A5FA]">
                      ✓ VALID
                    </span>
                  )}
                </div>

                <div className="relative group">
                  <input
                    ref={nimInputRef}
                    id="nim-input"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{9,}"
                    minLength={9}
                    required
                    autoComplete="off"
                    value={nim}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D+/g, '');
                      setNim(digitsOnly);
                      if (lookupError) setLookupError('');
                    }}
                    placeholder="166251047"
                    className="block w-full h-12 rounded-xl bg-[#04060C]/90 border border-white/[0.12] hover:border-white/25 focus:border-[#3B82F6] focus:bg-[#050914] focus:shadow-[0_0_0_3px_rgba(59,130,246,0.14)] outline-none pl-4 pr-10 font-mono text-sm tracking-wider text-white placeholder:text-[#334155] transition-all duration-200"
                  />
                  {nim && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Clear NIM"
                      onClick={() => {
                        setNim('');
                        setLookupError('');
                        nimInputRef.current?.focus();
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-xs text-[#64748B] hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Field: E-MAIL */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="email-input"
                    className="font-mono text-[10.5px] font-medium tracking-[0.2em] uppercase text-[#94A3B8]"
                  >
                    E-MAIL
                  </label>
                  {isEmailReady && (
                    <span className="font-mono text-[10px] tracking-[0.16em] text-[#60A5FA]">
                      ✓ VALID
                    </span>
                  )}
                </div>

                <div className="relative group">
                  <input
                    id="email-input"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (lookupError) setLookupError('');
                    }}
                    placeholder="name@gmail.com"
                    className="block w-full h-12 rounded-xl bg-[#04060C]/90 border border-white/[0.12] hover:border-white/25 focus:border-[#3B82F6] focus:bg-[#050914] focus:shadow-[0_0_0_3px_rgba(59,130,246,0.14)] outline-none pl-4 pr-10 text-sm text-white placeholder:text-[#334155] transition-all duration-200"
                  />
                  {email && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Clear E-MAIL"
                      onClick={() => {
                        setEmail('');
                        setLookupError('');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full text-xs text-[#64748B] hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Architectural Error Notice (replaces clunky yellow box) */}
              {lookupError && (
                <div className="border-l-2 border-amber-400/80 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-100/90 leading-relaxed">
                  {lookupError}
                </div>
              )}

              {/* High-Craft Primary Action Pill matching Arrival & Result aesthetic */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isChecking}
                  className="relative overflow-hidden w-full rounded-full bg-white hover:bg-[#DBEAFE] disabled:bg-[#0F172A] disabled:text-[#93C5FD] disabled:border disabled:border-[#3B82F6]/40 text-[#040509] h-12 px-6 flex items-center justify-center text-xs sm:text-sm font-semibold tracking-wide transition-all duration-300 shadow-[0_0_32px_rgba(255,255,255,0.12)] disabled:shadow-none disabled:cursor-wait"
                >
                  {isChecking && (
                    <span
                      aria-hidden="true"
                      className="checking-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#3B82F6]/25 to-transparent pointer-events-none"
                    />
                  )}
                  <span className="relative z-10">
                    {isChecking ? 'Verifying Credentials...' : 'Reveal Result'}
                  </span>
                </button>
              </div>
            </form>

            {/* Discreet Footer Note */}
            <div className="mt-6 pt-4 border-t border-white/[0.07] flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-[#475569] uppercase">
              <span>EV-OS 6TH COHORT</span>
              <span>SELECTION PHASE 2</span>
            </div>

            {/* Ready-to-Test Demo Quick-Fill Chips (shown automatically until SCRIPT_URL is pasted) */}
            {!liveScriptEnabled && (
              <div className="mt-5 pt-4 border-t border-white/[0.08]">
                <div className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#64748B] mb-2.5">
                  QUICK-FILL DEMO PROFILES
                </div>
                <div className="flex flex-wrap gap-2">
                  {DEMO_SHORTCUTS.map((demo) => (
                    <button
                      key={demo.nim}
                      type="button"
                      onClick={() => fillDemo(demo)}
                      className="rounded-full border border-white/12 bg-white/[0.03] hover:bg-white/[0.09] hover:border-white/30 px-3.5 py-1.5 text-[11px] text-[#CBD5E1] transition-all"
                    >
                      {demo.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* =====================================================================
          PHASE 3 // TRANSITION — THE REVEAL (~2.15s ANTICIPATION SEQUENCE)
      ====================================================================== */}
      {phase === 'reveal' && (
        <main className="fixed inset-0 z-30 bg-[#040509]/92 backdrop-blur-md select-none">
          <div
            className={`absolute left-1/2 bottom-1/2 -translate-x-1/2 pb-8 flex flex-col items-center ${
              isQualified ? 'reveal-meta-lockout' : ''
            }`}
          >
            <EvosLogo className="h-16 w-auto text-white/90 animate-pulse" variant="white" />
          </div>

          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 sm:w-72 h-[2px] bg-white/10 overflow-hidden rounded-full">
            <div className="reveal-beam h-full w-full bg-gradient-to-r from-[#3B82F6] via-white to-[#3B82F6]" />
          </div>
        </main>
      )}

      {/* =====================================================================
          PHASE 4 (NOT SELECTED) // CINEMATIC BLACKOUT & WORD-BY-WORD CREDITS
      ====================================================================== */}
      {phase === 'result' && applicant && !isQualified && (
        <RejectedEpilogue applicant={applicant} onReset={resetToIdentification} />
      )}

      {/* =====================================================================
          PHASE 4 & PHASE 5 (QUALIFIED) // RESULT CARD + NEXT STEPS
      ====================================================================== */}
      {phase === 'result' && applicant && isQualified && (
        <>
          {/* Delicate 60fps Rising Cobalt & Silver Studio Light Motes */}
          <AcceptedAmbientMotes />

          {/* Architectural Horizon-Split Shutter: loading beam slices outward & parts dark studio doors */}
          {!shutterDone && (
            <div
              aria-hidden="true"
              data-testid="accepted-shutter"
              className="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
            >
              <div className="accepted-shutter-top absolute inset-x-0 top-0 h-1/2 bg-[#040509] border-b border-white/[0.08]" />
              <div className="accepted-shutter-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#040509] border-t border-white/[0.08]" />
              <div className="accepted-horizon-seam absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent" />
            </div>
          )}

          <main className="relative z-10 max-w-4xl mx-auto px-6 pt-28 pb-24 space-y-16">
            {/* Ambient Result Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[360px] rounded-full blur-[130px] -z-10"
              style={{
                background:
                  'radial-gradient(circle, rgba(37, 99, 235, 0.34) 0%, rgba(4, 5, 9, 0) 72%)',
              }}
            />

            {/* PHASE 4: LIVING PERSONALIZED RESULT CARD */}
            <section className="accepted-card-unveil">
              <div
                ref={cardTiltRef}
                onMouseMove={handleCardMove}
                onMouseLeave={resetCardTilt}
                className="card-chamfer-br rounded-2xl p-[1.5px] relative overflow-hidden transition-transform duration-200 ease-out shadow-[0_24px_90px_rgba(29,78,216,0.28)]"
              >
                {/* 1. Orbiting 1.5px Chrome-Silver & Royal-Cobalt Specular Rim Beam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 w-[220%] aspect-square -translate-x-1/2 -translate-y-1/2 accepted-rim-orbit"
                  style={{
                    background:
                      'conic-gradient(from 0deg, rgba(59, 130, 246, 0.22) 0deg, rgba(59, 130, 246, 0.14) 235deg, rgba(96, 165, 250, 0.88) 300deg, rgba(255, 255, 255, 1) 332deg, rgba(59, 130, 246, 0.6) 348deg, rgba(59, 130, 246, 0.22) 360deg)',
                  }}
                />

                {/* Inner Solid Dark-Sapphire Card Surface (100% opaque so rim beam stays strictly on the 1.5px border) */}
                <div className="credential-sheen card-chamfer-br relative z-10 rounded-[14.5px] overflow-hidden p-7 sm:p-11 bg-gradient-to-br from-[#0D1838] via-[#0A0F1F] to-[#070A12]">
                  {/* Diagonal Specular Glass Sheen (Bottom-Left Corner -> Top-Right Corner) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14.5px]"
                  >
                    <div className="absolute left-1/2 top-1/2 w-[max(240%,1500px)] aspect-square -translate-x-1/2 -translate-y-1/2 -rotate-45">
                      <div className="accepted-glass-sweep w-full h-full" />
                    </div>
                  </div>

                  {/* Subtle Floating Watermark EV-OS Crest */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 sm:right-6 top-16 sm:top-14 accepted-watermark-float select-none"
                  >
                    <EvosLogo className="w-52 sm:w-64 h-auto" variant="white" />
                  </div>

                  {/* Top Card Header: White Official Crest + Phase 2 Title */}
                  <div className="relative z-10 pb-6">
                    <div
                      className="flex flex-wrap items-center justify-between gap-4 accepted-editorial-item"
                      style={{ animationDelay: '340ms' }}
                    >
                      <div className="flex items-center gap-3.5">
                        <EvosLogo className="h-10 w-auto" variant="white" />
                        <div>
                          <div className="font-['Space_Grotesk'] font-bold text-xs tracking-[0.2em] uppercase text-white">
                            EV-OS 6TH COHORT · 2027
                          </div>
                          <div className="font-mono text-[11px] tracking-[0.14em] text-[#94A3B8]">
                            SELECTION PHASE 2
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className="accepted-rule-draw absolute inset-x-0 bottom-0 h-px bg-white/10"
                      style={{ animationDelay: '400ms' }}
                    />
                  </div>

                  {/* Applicant Identity (NAMA only, no NIM) & Masked Brushed-Chrome Headline */}
                  <div className="relative z-10 py-7 space-y-4">
                    {applicant.name && (
                      <div className="overflow-hidden">
                        <p
                          className="font-mono text-xs tracking-[0.2em] uppercase text-[#94A3B8] accepted-mask-up"
                          style={{ animationDelay: '460ms' }}
                        >
                          {applicant.name}
                        </p>
                      </div>
                    )}

                    <div className="overflow-hidden py-0.5">
                      <h1
                        className="font-['Space_Grotesk'] font-bold text-3xl sm:text-5xl tracking-tight uppercase accepted-mask-up"
                        style={{ animationDelay: '530ms' }}
                      >
                        <span className="accepted-metallic-headline inline-block">
                          ACCEPTED
                        </span>
                      </h1>
                    </div>

                    <div
                      className="space-y-3.5 text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-2xl pt-1 accepted-editorial-item"
                      style={{ animationDelay: '650ms' }}
                    >
                      <p className="text-white font-medium">
                        Warmest greetings from <span className="whitespace-nowrap">EV-OS</span> Team.
                      </p>
                      <p>
                        It is with great pleasure that we extend our heartfelt congratulations to you on behalf of the{' '}
                        <span className="whitespace-nowrap">EV-OS</span> Recruitment Team. You have successfully moved to the next stage of your journey with{' '}
                        <span className="text-white font-semibold">
                          <span className="whitespace-nowrap">EV-OS</span> Team 2027
                        </span>
                        .
                      </p>
                      <p>
                        Your application stood out among many impressive candidates, and we are thrilled to inform you that you have been selected to join{' '}
                        {applicant.division && (
                          <>
                            <span className="text-white font-semibold">
                              ({applicant.division})
                            </span>{' '}
                            as part of the{' '}
                          </>
                        )}
                        <span className="text-white font-semibold">
                          <span className="whitespace-nowrap">EV-OS</span> Team 2027 Internship program
                        </span>
                        . Your accomplishments, experiences, and presentation have truly impressed us.
                      </p>
                      <p>
                        In the next few days, we will share further details regarding orientation and the next selection phase. Until then, please confirm your acceptance by joining the WhatsApp group below.
                      </p>
                    </div>

                    {applicant.customMessage && (
                      <p
                        className="text-xs sm:text-sm text-[#93C5FD]/90 leading-relaxed max-w-2xl pt-1 accepted-editorial-item"
                        style={{ animationDelay: '700ms' }}
                      >
                        {applicant.customMessage}
                      </p>
                    )}
                  </div>

                  {/* Bottom Credential Footer */}
                  <div className="relative z-10 pt-5">
                    <div
                      aria-hidden="true"
                      className="accepted-rule-draw absolute inset-x-0 top-0 h-px bg-white/10"
                      style={{ animationDelay: '700ms' }}
                    />
                    <div
                      className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B] accepted-editorial-item"
                      style={{ animationDelay: '770ms' }}
                    >
                      <span className="font-mono tracking-[0.16em]">
                        REV :: FAUZ//27-100.013
                      </span>

                      <div className="flex flex-wrap items-center gap-4">
                        {applicant.wagUrl && (
                          <a
                            href={applicant.wagUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="accepted-wa-pulse inline-flex items-center justify-center gap-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white px-6 py-3 text-sm font-semibold tracking-wide transition-all"
                          >
                            <WhatsAppIcon className="w-5 h-5 shrink-0" />
                            <span>Join WhatsApp Group</span>
                          </a>
                        )}
                        <a
                          href="#next-steps"
                          className="text-white hover:text-[#93C5FD] font-medium tracking-wide transition-colors"
                        >
                          Proceed to Next Steps
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* =================================================================
                PHASE 5 // NEXT STEPS — WHAT SHOULD I DO NOW? (QUALIFIED APPLICANTS)
            ================================================================== */}
            <section
              id="next-steps"
              className="accepted-editorial-item space-y-8 pt-2"
              style={{ animationDelay: '900ms' }}
            >
              <div className="border-b border-white/10 pb-5">
                <h2 className="font-['Space_Grotesk'] font-bold text-2xl sm:text-3xl tracking-tight text-white">
                  What Should I Do Now?
                </h2>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#090C14]/90 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
                {INTERVIEW_STEPS.map((item, idx) => (
                  <div
                    key={item.title}
                    className="p-6 sm:p-8 flex items-baseline gap-4"
                  >
                    <span className="font-['Space_Grotesk'] text-base sm:text-lg font-medium text-white/35 tabular-nums select-none shrink-0">
                      {idx + 1}.
                    </span>
                    <div className="space-y-2">
                      <h3 className="font-['Space_Grotesk'] font-semibold text-base sm:text-lg text-white tracking-tight">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#090C14]/90 p-6 sm:p-8 space-y-6">
                <h3 className="font-['Space_Grotesk'] font-semibold text-lg tracking-tight text-white">
                  Important Dates
                </h3>

                <div className="divide-y divide-white/[0.08]">
                  {IMPORTANT_DATES.map((d) => {
                    const dateMatch = d.date.match(/^([\d\s–-]+)\s+(.+)$/);
                    return (
                      <div
                        key={d.label}
                        className="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-6"
                      >
                        <div>
                          <div className="font-['Space_Grotesk'] font-medium text-base text-white">
                            {d.label}
                          </div>
                          <div className="text-xs text-[#94A3B8] mt-0.5">{d.note}</div>
                        </div>
                        <div className="font-['Space_Grotesk'] tabular-nums shrink-0 sm:text-right flex items-baseline gap-2 pt-0.5 sm:pt-0">
                          {dateMatch ? (
                            <>
                              <span className="font-bold text-2xl sm:text-[26px] tracking-tight text-white leading-none">
                                {dateMatch[1].trim()}
                              </span>
                              <span className="font-medium text-sm sm:text-base text-[#93C5FD]">
                                {dateMatch[2].trim()}
                              </span>
                            </>
                          ) : (
                            <span className="font-bold text-xl sm:text-2xl tracking-tight text-white">
                              {d.date}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#090C14]/90 p-6 sm:p-8 space-y-6">
                <div className="space-y-1">
                  <h3 className="font-['Space_Grotesk'] font-semibold text-lg tracking-tight text-white">
                    Contact Person
                  </h3>
                  <p className="text-xs sm:text-sm text-[#94A3B8]">
                    {RECRUITMENT_CONTACTS.location}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {RECRUITMENT_CONTACTS.pics.map((pic) => (
                    <a
                      key={pic.name}
                      href={pic.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group w-full min-[460px]:w-auto inline-flex items-center justify-between gap-4 rounded-full border border-white/15 bg-white/[0.04] hover:border-white/30 hover:bg-white/[0.08] p-1 pl-4 transition-all"
                    >
                      <span className="font-['Space_Grotesk'] font-semibold text-sm text-white tracking-tight">
                        {pic.name}
                      </span>

                      <span className="inline-flex items-center justify-center gap-2 rounded-full bg-white group-hover:bg-[#E2E8F0] text-[#05070B] px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors shrink-0 shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                        <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Ask Any Question</span>
                      </span>
                    </a>
                  ))}
                </div>

                <div className="pt-5 border-t border-white/10 flex items-center justify-start sm:justify-end">
                  <button
                    type="button"
                    onClick={resetToIdentification}
                    className="rounded-full border border-white/15 hover:border-white/40 px-5 py-2.5 text-xs text-[#CBD5E1] hover:text-white transition-colors"
                  >
                    Check Another NIM
                  </button>
                </div>
              </div>
            </section>
          </main>
        </>
      )}
    </div>
  );
}
