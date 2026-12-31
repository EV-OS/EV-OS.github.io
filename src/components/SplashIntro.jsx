import React, { useEffect, useRef, useState } from 'react';
import { CFG_INTRO } from '../utils/config';

const SUARA_INTRO = `${import.meta.env.BASE_URL}audio/intro-car-accelerating.mp4`;
const VOL_INTRO = 1.15;
const OFFSET_AWAL = 0.55;

let bufCache = null;
let prosesDecode = null;

function ambilAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!window._ctxIntroEvos) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      window._ctxIntroEvos = new Ctx();
    }
  }
  return window._ctxIntroEvos;
}

function decodeSuaraIntro(ctx) {
  if (bufCache) return Promise.resolve(bufCache);
  if (prosesDecode) return prosesDecode;

  prosesDecode = fetch(SUARA_INTRO)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((ab) => ctx.decodeAudioData(ab))
    .then((hasil) => {
      bufCache = hasil;
      prosesDecode = null;
      return hasil;
    })
    .catch((err) => {
      prosesDecode = null;
      throw err;
    });

  return prosesDecode;
}

export default function SplashIntro({ onDone }) {
  const [tahap, setTahap] = useState('jalan');
  const [jalanAnim, setJalanAnim] = useState(false);

  const refVideo = useRef(null);
  const udahBeres = useRef(false);
  const waktuMulaiRef = useRef(0);
  const srcRef = useRef(null);
  const gainRef = useRef(null);
  const bersihListener = useRef(() => {});

  const stopSuara = (fadeDetik = 0) => {
    const src = srcRef.current;
    const gain = gainRef.current;
    const ctx = ambilAudioCtx();
    if (!src || !gain || !ctx) return;

    try {
      if (fadeDetik > 0 && ctx.state === 'running') {
        const skrg = ctx.currentTime;
        gain.gain.cancelScheduledValues(skrg);
        gain.gain.setValueAtTime(gain.gain.value, skrg);
        gain.gain.linearRampToValueAtTime(0.0001, skrg + fadeDetik);
        src.stop(skrg + fadeDetik + 0.02);
      } else {
        src.stop();
      }
    } catch {}
    srcRef.current = null;
    gainRef.current = null;
  };

  useEffect(() => {
    let batal = false;
    let timerFade;
    let timerSelesai;
    let timerAman;

    const masukGelap = () => {
      if (udahBeres.current || batal) return;
      udahBeres.current = true;
      bersihListener.current();
      setTahap('gelap');

      stopSuara((CFG_INTRO.fadeGelapMs + 100) / 1000);

      timerSelesai = setTimeout(() => {
        if (!batal) {
          onDone();
        }
      }, CFG_INTRO.fadeGelapMs + 250);
    };

    const nyalakanVisual = () => {
      if (batal || waktuMulaiRef.current > 0) return;
      waktuMulaiRef.current = performance.now();
      setJalanAnim(true);
      timerFade = setTimeout(() => {
        masukGelap();
      }, CFG_INTRO.durasiMs);
    };

    if (CFG_INTRO.videoSrc && refVideo.current) {
      nyalakanVisual();
      const vid = refVideo.current;
      vid.muted = false;
      vid.volume = 1.0;
      vid.play().catch(() => {
        if (batal) return;
        vid.muted = true;
        vid.play().catch(() => {});
      });
    } else {
      timerAman = setTimeout(() => {
        nyalakanVisual();
      }, 160);

      const ctx = ambilAudioCtx();
      if (!ctx) {
        nyalakanVisual();
      } else {
        const putarSinkron = (buffer, lewatDetik = 0) => {
          if (batal || udahBeres.current || srcRef.current) return;
          const offset = Math.min(
            buffer.duration - 0.1,
            OFFSET_AWAL + Math.max(0, lewatDetik)
          );
          const source = ctx.createBufferSource();
          source.buffer = buffer;

          const gainNode = ctx.createGain();
          const skrg = ctx.currentTime;
          gainNode.gain.setValueAtTime(0.01, skrg);
          gainNode.gain.linearRampToValueAtTime(VOL_INTRO, skrg + 0.035);

          source.connect(gainNode);
          gainNode.connect(ctx.destination);
          source.start(skrg, offset);

          srcRef.current = source;
          gainRef.current = gainNode;
        };

        const tStrict = setTimeout(() => {
          if (batal) return;
          decodeSuaraIntro(ctx)
            .then(async (buffer) => {
              if (batal || udahBeres.current) return;
              clearTimeout(timerAman);

              try {
                if (ctx.state === 'suspended') {
                  await ctx.resume();
                }
              } catch {}

              if (batal || udahBeres.current) return;
              nyalakanVisual();

              if (ctx.state === 'running') {
                const lewat = (performance.now() - waktuMulaiRef.current) / 1000;
                putarSinkron(buffer, lewat);
              } else {
                const bukaSaatKlik = () => {
                  lepas();
                  if (batal || udahBeres.current) return;
                  ctx
                    .resume()
                    .then(() => {
                      if (batal || udahBeres.current) return;
                      const lewat =
                        waktuMulaiRef.current > 0
                          ? (performance.now() - waktuMulaiRef.current) / 1000
                          : 0;
                      putarSinkron(buffer, lewat);
                    })
                    .catch(() => {});
                };
                const lepas = () => {
                  window.removeEventListener('pointerdown', bukaSaatKlik);
                  window.removeEventListener('keydown', bukaSaatKlik);
                  window.removeEventListener('touchstart', bukaSaatKlik);
                  window.removeEventListener('click', bukaSaatKlik);
                };
                window.addEventListener('pointerdown', bukaSaatKlik, { once: true });
                window.addEventListener('keydown', bukaSaatKlik, { once: true });
                window.addEventListener('touchstart', bukaSaatKlik, { once: true });
                window.addEventListener('click', bukaSaatKlik, { once: true });
                bersihListener.current = lepas;
              }
            })
            .catch(() => {
              if (!batal) {
                nyalakanVisual();
              }
            });
        }, 16);

        return () => {
          batal = true;
          clearTimeout(tStrict);
          clearTimeout(timerAman);
          clearTimeout(timerFade);
          clearTimeout(timerSelesai);
          bersihListener.current();
          stopSuara(0);
        };
      }
    }

    return () => {
      batal = true;
      clearTimeout(timerAman);
      clearTimeout(timerFade);
      clearTimeout(timerSelesai);
      bersihListener.current();
      stopSuara(0);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#020306] flex items-center justify-center overflow-hidden select-none ${
        jalanAnim ? 'mulai-intro' : ''
      }`}
    >
      <div
        style={{
          transitionDuration: `${CFG_INTRO.fadeGelapMs}ms`,
        }}
        className={`relative w-full h-full flex flex-col items-center justify-center transition-opacity ease-[cubic-bezier(0.4,0,0.2,1)] ${
          tahap === 'gelap' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {CFG_INTRO.videoSrc ? (
          <video
            ref={refVideo}
            src={CFG_INTRO.videoSrc}
            playsInline
            onEnded={() => onDone()}
            onError={() => onDone()}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="relative flex flex-col items-center justify-center px-6">
            <div
              aria-hidden="true"
              className="glow-intro absolute w-[340px] h-[340px] rounded-full blur-[95px] pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(37, 99, 235, 0.46) 0%, rgba(2, 3, 6, 0) 70%)',
              }}
            />

            <svg
              viewBox="0 0 200 190"
              fill="none"
              className="w-32 h-32 sm:w-36 sm:h-36 relative z-10"
              aria-label="EV-OS Ignition Animation"
            >
              <defs>
                <linearGradient
                  id="gradSilverIntro"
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

              <g stroke="#93C5FD" strokeWidth="2.2" className="logo-garis">
                <path d="M23 10 H52 L60 22 H84.5 V14.5 H116.5 V22 H141 L149 10 H178 L163 33.5 H38.5 Z" />
                <path d="M0 39 H38 L99 130 L80 158.5 L0 39 Z M27 53.5 H32.2 L80.2 125.5 H75 L27 53.5 Z" />
                <path d="M43 39 H159 L149.5 53.5 H79.5 L83.5 59 H146 L101 126.5 L73 84 H99.5 L104.8 92.5 L115 78.5 H69 Z" />
                <path d="M164 39 H200 L100 188.5 L82.5 162.5 Z" />
              </g>

              <g fill="url(#gradSilverIntro)" className="logo-isi">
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

            <div className="mt-8 w-44 sm:w-56 h-[1px] bg-white/10 overflow-hidden relative z-10">
              <div className="garis-intro h-full bg-gradient-to-r from-transparent via-white to-[#3B82F6]" />
            </div>

            <p className="teks-intro mt-4 font-['Space_Grotesk'] text-[11px] tracking-[0.34em] uppercase text-white/60">
              EV-OS · UNIVERSITAS AIRLANGGA
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
