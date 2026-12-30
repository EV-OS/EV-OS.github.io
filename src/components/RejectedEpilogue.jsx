import React, { useEffect, useMemo, useRef, useState } from 'react';
import { startEpilogueMusicAt15 } from '../utils/epilogueMusic';

/**
 * Splits any arbitrary phrase into lines of AT MOST 4 words so dynamic fields
 * (like long candidate names or custom notes) strictly obey the 4-word centered rule.
 */
function splitMaxFourWords(text, tone = 'soft') {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return [];

  const lines = [];
  for (let i = 0; i < words.length; i += 4) {
    lines.push({
      words: words.slice(i, i + 4),
      tone,
    });
  }
  return lines;
}

// Extended motivational narrative (every line strictly <= 4 words, centered)
const MOTIVATION_STANZAS = [
  [
    { text: 'Thank you for stepping', tone: 'soft' },
    { text: 'into this arena', tone: 'soft' },
    { text: 'and giving your all.', tone: 'bright' },
  ],
  [
    { text: 'We know the hours', tone: 'soft' },
    { text: 'you spent preparing,', tone: 'soft' },
    { text: 'the hopes you carried,', tone: 'soft' },
    { text: 'and the courage', tone: 'bright' },
    { text: 'it took to try.', tone: 'bright' },
  ],
  [
    { text: 'You’ve done great', tone: 'bright' },
    { text: 'making it through', tone: 'soft' },
    { text: 'this selection stage.', tone: 'soft' },
  ],
  [
    { text: 'Every effort and time', tone: 'soft' },
    { text: 'you’ve poured in', tone: 'soft' },
    { text: 'until now', tone: 'soft' },
    { text: 'is never wasted,', tone: 'bright' },
    { text: 'because you’ve already', tone: 'soft' },
    { text: 'learned and grown', tone: 'bright' },
    { text: 'from the process.', tone: 'soft' },
  ],
  [
    { text: 'If today feels heavy,', tone: 'soft' },
    { text: 'take a quiet breath.', tone: 'bright' },
    { text: 'It is completely okay', tone: 'soft' },
    { text: 'to pause and rest', tone: 'soft' },
    { text: 'for a little while.', tone: 'soft' },
  ],
  [
    { text: 'One closed door', tone: 'soft' },
    { text: 'never defines your worth', tone: 'bright' },
    { text: 'or limits how far', tone: 'soft' },
    { text: 'you can still go.', tone: 'bright' },
  ],
  [
    { text: 'Don’t ever give up.', tone: 'bright' },
    { text: 'Use this moment', tone: 'soft' },
    { text: 'as a milestone', tone: 'soft' },
    { text: 'to keep upgrading yourself', tone: 'bright' },
    { text: 'and come back', tone: 'soft' },
    { text: 'even stronger.', tone: 'bright' },
  ],
  [
    { text: 'Every great breakthrough', tone: 'soft' },
    { text: 'and every fast machine', tone: 'soft' },
    { text: 'is built upon', tone: 'soft' },
    { text: 'countless unseen trials', tone: 'bright' },
    { text: 'that came before it.', tone: 'soft' },
  ],
  [
    { text: 'Wash your face,', tone: 'soft' },
    { text: 'reflect on your growth,', tone: 'bright' },
    { text: 'and meet tomorrow morning', tone: 'bright' },
    { text: 'with your head high.', tone: 'bright' },
  ],
  [
    { text: 'Your road ahead', tone: 'soft' },
    { text: 'is still wide open.', tone: 'bright' },
    { text: 'We are rooting', tone: 'soft' },
    { text: 'for your next chapter.', tone: 'soft' },
    { text: 'Keep building forward.', tone: 'bright' },
  ],
];

// Closing finale lines at the very bottom:
// 1. Monumental hero statement: "YOU DID GREAT"
// 2. Warm sign-off beneath: "Sincerely, EV-OS team"
const FINALE_HERO_WORDS = ['YOU', 'DID', 'GREAT'];
const FINALE_SIGNOFF_WORDS = ['Sincerely,', 'EV-OS', 'team'];

// Timing milestones:
// 0ms -> 2000ms: Full website slowly fades out to pure black (#000000)
// 2150ms: Top-left spinning black vinyl disc + "Now playing : Hindia - EVALUASI" fades in & music starts at 00:15
// 4350ms: Candidate's Name begins fading in slowly word-by-word
const VINYL_ENTRANCE_MS = 2150;
const NAME_START_MS = 4350;

export default function RejectedEpilogue({ applicant, onReset }) {
  const [curtainOpaque, setCurtainOpaque] = useState(false);
  const [showNowPlaying, setShowNowPlaying] = useState(false);
  const [showEarlyBack, setShowEarlyBack] = useState(false);
  const [showBottomReset, setShowBottomReset] = useState(false);

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const lineElsRef = useRef([]);

  // Build deterministic word-by-word reveal timeline (strictly <= 4 words per body line)
  const timeline = useMemo(() => {
    const rawName = (applicant?.name || '').trim() || 'Dear Candidate';
    const nameLines = splitMaxFourWords(rawName.toUpperCase(), 'name');

    const stanzaBlocks = MOTIVATION_STANZAS.map((stanza) =>
      stanza.flatMap((entry) => splitMaxFourWords(entry.text, entry.tone))
    );

    if (applicant?.customMessage) {
      const customLines = splitMaxFourWords(applicant.customMessage, 'soft');
      if (customLines.length > 0) {
        stanzaBlocks.push(customLines);
      }
    }

    // Begin showing candidate's Name AFTER blackout completes AND vinyl disc + music have entered
    let cursorMs = NAME_START_MS;
    let flatLineIndex = 0;

    const scheduledNameLines = nameLines.map((line) => {
      const lineStartMs = cursorMs;
      const scheduledWords = line.words.map((word) => {
        const delayMs = cursorMs;
        cursorMs += 360;
        return { word, delayMs };
      });
      cursorMs += 200;
      const idx = flatLineIndex++;
      return {
        idx,
        kind: 'name',
        tone: 'name',
        startMs: lineStartMs,
        words: scheduledWords,
      };
    });

    // Dramatic stillness after candidate's name appears
    cursorMs += 1050;

    const scheduledStanzas = stanzaBlocks.map((stanzaLines) => {
      const lines = stanzaLines.map((line) => {
        const lineStartMs = cursorMs;
        const scheduledWords = line.words.map((word) => {
          const delayMs = cursorMs;
          cursorMs += 275;
          return { word, delayMs };
        });
        cursorMs += 210;
        const idx = flatLineIndex++;
        return {
          idx,
          kind: 'body',
          tone: line.tone,
          startMs: lineStartMs,
          words: scheduledWords,
        };
      });
      // Unhurried breath between stanzas
      cursorMs += 700;
      return lines;
    });

    // Breath before final bottom signature
    cursorMs += 950;
    const hairlineDelayMs = cursorMs - 340;
    const finaleStartMs = cursorMs;
    const finaleIdx = flatLineIndex++;

    const finaleHeroWords = FINALE_HERO_WORDS.map((word) => {
      const delayMs = cursorMs;
      cursorMs += 390;
      return { word, delayMs };
    });

    // Gentle pause after "YOU DID GREAT" before "Sincerely, EV-OS team" fades in word-by-word
    cursorMs += 540;
    const finaleSignoffWords = FINALE_SIGNOFF_WORDS.map((word) => {
      const delayMs = cursorMs;
      cursorMs += 330;
      return { word, delayMs };
    });

    const totalCompleteMs = cursorMs + 1650;

    const allLinesMeta = [
      ...scheduledNameLines,
      ...scheduledStanzas.flat(),
      {
        idx: finaleIdx,
        kind: 'finale',
        tone: 'finale',
        startMs: finaleStartMs,
        words: [...finaleHeroWords, ...finaleSignoffWords],
      },
    ];

    return {
      scheduledNameLines,
      scheduledStanzas,
      hairlineDelayMs,
      finaleLine: {
        idx: finaleIdx,
        startMs: finaleStartMs,
        heroWords: finaleHeroWords,
        signoffWords: finaleSignoffWords,
      },
      allLinesMeta,
      totalCompleteMs,
    };
  }, [applicant?.name, applicant?.customMessage]);

  // Sequence orchestration:
  // 1) Fade entire website to pitch black (0 -> 2000ms)
  // 2) Reveal top-left spinning black disc + "Now playing : Hindia - EVALUASI" & start music at 00:15 (2150ms)
  //    Note: music deliberately stays playing on unmount until user leaves the website or song ends!
  // 3) Reveal candidate name at 4350ms, then scroll through motivational credits
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    const rafId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setCurtainOpaque(true);
      });
    });

    const vinylTimer = setTimeout(() => {
      setShowNowPlaying(true);
      startEpilogueMusicAt15();
    }, VINYL_ENTRANCE_MS);

    const earlyBackTimer = setTimeout(() => {
      setShowEarlyBack(true);
    }, 5200);

    const resetTimer = setTimeout(() => {
      setShowBottomReset(true);
    }, timeline.totalCompleteMs + 400);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(vinylTimer);
      clearTimeout(earlyBackTimer);
      clearTimeout(resetTimer);
    };
  }, [timeline.totalCompleteMs]);

  // Smooth GPU sub-pixel movie end-credit auto-scroll + optional manual wheel/touch control
  useEffect(() => {
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!viewportEl || !trackEl) return;

    const mountTime = performance.now();
    let currentY = 0;
    let manualTargetY = 0;
    let manualMode = false;
    let touchLastY = 0;
    let lastFrameTime = mountTime;
    let cachedAnchors = [];
    let maxScroll = 0;

    const computeAnchors = () => {
      const vh = viewportEl.clientHeight || window.innerHeight || 800;
      const meta = timeline.allLinesMeta;
      const anchors = new Array(meta.length).fill(0);

      for (let i = 0; i < meta.length; i++) {
        const el = lineElsRef.current[meta[i].idx];
        if (!el) {
          anchors[i] = i > 0 ? anchors[i - 1] : 0;
          continue;
        }
        const centerY = el.offsetTop + el.offsetHeight * 0.5;
        let desired = 0;
        if (meta[i].kind === 'name') {
          desired = 0;
        } else if (meta[i].kind === 'finale') {
          // Bring "YOU DID GREAT" + "Sincerely, EV-OS team" cleanly to center stage at end of credits
          desired = Math.max(0, centerY - vh * 0.45);
        } else {
          // Keep currently emerging words right in the cinema reading sweet spot
          desired = Math.max(0, centerY - vh * 0.55);
        }
        anchors[i] = i > 0 ? Math.max(anchors[i - 1], desired) : desired;
      }

      cachedAnchors = anchors;
      maxScroll = anchors.length > 0 ? anchors[anchors.length - 1] : 0;
    };

    computeAnchors();

    const resizeObserver = new ResizeObserver(() => {
      computeAnchors();
      if (manualMode) {
        manualTargetY = Math.min(maxScroll, Math.max(0, manualTargetY));
      }
    });
    resizeObserver.observe(viewportEl);
    resizeObserver.observe(trackEl);

    const getAutoTargetY = (elapsedMs) => {
      const meta = timeline.allLinesMeta;
      if (meta.length === 0 || cachedAnchors.length === 0) return 0;

      // Hold camera steady while screen fades to black, vinyl disc enters, and candidate's name blooms
      const firstBodyIdx = meta.findIndex((m) => m.kind !== 'name');
      if (firstBodyIdx === -1) return 0;

      const leadMs = 240;
      if (elapsedMs < meta[firstBodyIdx].startMs - leadMs) {
        return 0;
      }

      const lastIdx = meta.length - 1;
      const finaleSettleMs = meta[lastIdx].startMs + 1100;
      if (elapsedMs >= finaleSettleMs) {
        return cachedAnchors[lastIdx];
      }

      // Piecewise-linear cinema crawl across line timestamps (zero staircase stepping)
      for (let i = 0; i < lastIdx; i++) {
        const t0 = i < firstBodyIdx ? meta[firstBodyIdx].startMs - leadMs : meta[i].startMs - leadMs;
        const t1 =
          i + 1 === lastIdx ? finaleSettleMs : Math.max(t0 + 1, meta[i + 1].startMs - leadMs);

        if (elapsedMs >= t0 && elapsedMs <= t1) {
          const progress = (elapsedMs - t0) / Math.max(1, t1 - t0);
          return cachedAnchors[i] + (cachedAnchors[i + 1] - cachedAnchors[i]) * progress;
        }
      }

      return cachedAnchors[lastIdx];
    };

    const onWheel = (e) => {
      if (performance.now() - mountTime < NAME_START_MS) return;
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      if (!manualMode) {
        manualMode = true;
        manualTargetY = currentY;
      }
      manualTargetY = Math.min(maxScroll + 48, Math.max(0, manualTargetY + e.deltaY));
    };

    const onTouchStart = (e) => {
      if (e.touches && e.touches.length === 1) {
        touchLastY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e) => {
      if (performance.now() - mountTime < NAME_START_MS) return;
      if (!e.touches || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const dy = touchLastY - y;
      touchLastY = y;
      if (Math.abs(dy) < 1.5) return;
      e.preventDefault();
      if (!manualMode) {
        manualMode = true;
        manualTargetY = currentY;
      }
      manualTargetY = Math.min(maxScroll + 48, Math.max(0, manualTargetY + dy * 1.15));
    };

    viewportEl.addEventListener('wheel', onWheel, { passive: false });
    viewportEl.addEventListener('touchstart', onTouchStart, { passive: true });
    viewportEl.addEventListener('touchmove', onTouchMove, { passive: false });

    let frameId;
    const tick = (now) => {
      const dt = Math.min(0.064, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const elapsed = now - mountTime;
      const targetY = manualMode ? manualTargetY : getAutoTargetY(elapsed);
      const damping = manualMode ? 8.5 : 2.4;
      currentY += (targetY - currentY) * (1 - Math.exp(-dt * damping));

      trackEl.style.transform = `translate3d(0, ${(-currentY).toFixed(2)}px, 0)`;
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      viewportEl.removeEventListener('wheel', onWheel);
      viewportEl.removeEventListener('touchstart', onTouchStart);
      viewportEl.removeEventListener('touchmove', onTouchMove);
    };
  }, [timeline]);

  return (
    <section
      aria-label="Selection Update Epilogue"
      className="fixed inset-0 z-50 overflow-hidden select-none"
    >
      {/* Slow Fade-to-Black Curtain over the entire EV-OS website */}
      <div
        className={`absolute inset-0 bg-black transition-opacity duration-[2000ms] ease-in-out ${
          curtainOpaque ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Top-Left Spinning Black Vinyl Disc + "Now playing : Hindia - EVALUASI" */}
      <div
        className={`fixed top-5 left-5 sm:top-8 sm:left-10 z-30 flex items-center gap-3 sm:gap-3.5 transition-all duration-[1200ms] ease-out ${
          showNowPlaying
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-1.5 pointer-events-none'
        }`}
      >
        <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full shrink-0 ring-1 ring-white/15 shadow-[0_0_24px_rgba(255,255,255,0.08)] overflow-hidden bg-black">
          <img
            src={`${import.meta.env.BASE_URL}images/vinyl-disc.png`}
            alt="Spinning black vinyl record"
            className="w-full h-full object-cover vinyl-disc-spin"
            draggable={false}
          />
          {/* Tiny center turntable spindle hole */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-black ring-1 ring-black/40"
          />
        </div>

        <span className="text-[11px] sm:text-xs md:text-[13px] font-normal tracking-[0.04em] text-white/85 whitespace-nowrap">
          Now playing : Hindia - EVALUASI
        </span>
      </div>

      {/* Discreet Top-Right Escape Link (moved right so top-left vinyl player owns top-left cleanly) */}
      <div
        className={`fixed top-5 right-5 sm:top-8 sm:right-10 z-30 transition-opacity duration-1000 ${
          showEarlyBack ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] font-mono tracking-[0.18em] uppercase text-white/25 hover:text-white/85 transition-colors py-1.5 px-2"
        >
          BACK
        </button>
      </div>

      {/* Top & Bottom Cinema Vignette Masks for Film End-Credit Dissolve */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 sm:h-36 bg-gradient-to-b from-black via-black/85 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 sm:h-36 bg-gradient-to-t from-black via-black/85 to-transparent"
      />

      {/* Rolling End-Credits Viewport */}
      <div
        ref={viewportRef}
        className={`relative z-10 h-full w-full overflow-hidden transition-opacity duration-700 ${
          curtainOpaque ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          ref={trackRef}
          className="w-full max-w-5xl mx-auto px-5 sm:px-8 flex flex-col items-center text-center will-change-transform"
          style={{ transform: 'translate3d(0, 0px, 0)' }}
        >
          {/* Opening Focal Spacer: Positions Candidate Name at center stage */}
          <div className="h-[40vh] sm:h-[42vh] shrink-0" />

          {/* 1. Candidate Name (Max 4 words per line, centered, word-by-word slow fade) */}
          <div className="max-w-2xl space-y-2.5 mb-16 sm:mb-20">
            {timeline.scheduledNameLines.map((line) => (
              <h1
                key={line.idx}
                ref={(el) => {
                  lineElsRef.current[line.idx] = el;
                }}
                className="font-['Space_Grotesk'] font-semibold text-xl sm:text-3xl md:text-[34px] tracking-[0.2em] uppercase text-white leading-snug flex flex-wrap justify-center gap-x-[0.38em]"
              >
                {line.words.map((item, wIdx) => (
                  <span
                    key={`${line.idx}-${wIdx}`}
                    className="epilogue-word"
                    style={{ animationDelay: `${item.delayMs}ms` }}
                  >
                    {item.word}
                  </span>
                ))}
              </h1>
            ))}
          </div>

          {/* 2. Motivational Narrative Stanzas (Strictly max 4 words per line, centered) */}
          <div className="max-w-2xl space-y-12 sm:space-y-16">
            {timeline.scheduledStanzas.map((stanza, sIdx) => (
              <div key={sIdx} className="space-y-2.5 sm:space-y-3.5">
                {stanza.map((line) => (
                  <p
                    key={line.idx}
                    ref={(el) => {
                      lineElsRef.current[line.idx] = el;
                    }}
                    className={`text-lg sm:text-2xl md:text-[26px] leading-[1.6] tracking-[-0.01em] flex flex-wrap justify-center gap-x-[0.3em] ${
                      line.tone === 'bright'
                        ? 'text-white font-normal'
                        : 'text-[#CBD5E1]/85 font-light'
                    }`}
                  >
                    {line.words.map((item, wIdx) => (
                      <span
                        key={`${line.idx}-${wIdx}`}
                        className="epilogue-word"
                        style={{ animationDelay: `${item.delayMs}ms` }}
                      >
                        {item.word}
                      </span>
                    ))}
                  </p>
                ))}
              </div>
            ))}
          </div>

          {/* 3. Most Bottom Closing Finale: Huge "YOU DID GREAT" + "Sincerely, EV-OS team" + "HAPPY NEW YEAR" */}
          <div
            ref={(el) => {
              lineElsRef.current[timeline.finaleLine.idx] = el;
            }}
            className="pt-28 sm:pt-36 flex flex-col items-center text-center"
          >
            <div
              className="epilogue-hairline w-12 h-px bg-white/25 mb-10 sm:mb-12"
              style={{ animationDelay: `${timeline.hairlineDelayMs}ms` }}
            />

            <h2 className="font-['Space_Grotesk'] font-bold text-[36px] sm:text-6xl md:text-7xl lg:text-[84px] leading-[1.05] tracking-[0.06em] uppercase text-white flex flex-wrap justify-center items-center gap-x-[0.28em]">
              {timeline.finaleLine.heroWords.map((item, wIdx) => (
                <span
                  key={`finale-hero-${wIdx}`}
                  className="epilogue-word-finale whitespace-nowrap"
                  style={{ animationDelay: `${item.delayMs}ms` }}
                >
                  {item.word}
                </span>
              ))}
            </h2>

            <p className="mt-5 sm:mt-7 text-sm sm:text-lg md:text-xl font-light tracking-[0.06em] text-[#CBD5E1]/85 flex flex-wrap justify-center items-center gap-x-[0.32em]">
              {timeline.finaleLine.signoffWords.map((item, wIdx) => (
                <span
                  key={`finale-signoff-${wIdx}`}
                  className="epilogue-word-finale whitespace-nowrap"
                  style={{ animationDelay: `${item.delayMs}ms` }}
                >
                  {item.word}
                </span>
              ))}
            </p>

            {/* Quiet Post-Credits Closing Badge */}
            <div
              className={`mt-12 transition-opacity duration-1000 ${
                showBottomReset ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <button
                type="button"
                onClick={onReset}
                className="rounded-full border border-white/15 hover:border-white/40 px-5 py-2 text-[11px] font-mono tracking-[0.16em] uppercase text-white/50 hover:text-white transition-all"
              >
                HAPPY NEW YEAR
              </button>
            </div>
          </div>

          {/* Closing Spacer so Finale settles comfortably in center-lower frame */}
          <div className="h-[36vh] sm:h-[38vh] shrink-0" />
        </div>
      </div>
    </section>
  );
}
