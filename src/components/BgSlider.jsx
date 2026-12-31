import React, { useEffect, useRef, useState } from 'react';
import { LIST_SLIDE } from '../utils/config';

const JEDA_SLIDE = 5600;

export default function BgSlider({ redup = false }) {
  const daftar = LIST_SLIDE;
  const total = daftar.length;
  const banyakSlide = total > 1;

  const [posisi, setPosisi] = useState(0);
  const [loncatLangsung, setLoncatLangsung] = useState(false);
  const [kunciBar, setKunciBar] = useState(0);
  const refParallax = useRef(null);

  const idxAktif = posisi % total;

  useEffect(() => {
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let idRaf;

    const gerakMouse = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      tx = nx * -12;
      ty = ny * -9;
    };

    const update = () => {
      cx += (tx - cx) * 0.055;
      cy += (ty - cy) * 0.055;
      if (refParallax.current) {
        refParallax.current.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      }
      idRaf = requestAnimationFrame(update);
    };

    window.addEventListener('mousemove', gerakMouse, { passive: true });
    idRaf = requestAnimationFrame(update);
    return () => {
      window.removeEventListener('mousemove', gerakMouse);
      cancelAnimationFrame(idRaf);
    };
  }, []);

  useEffect(() => {
    if (!loncatLangsung) return;
    let f1;
    let f2;
    f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => setLoncatLangsung(false));
    });
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
    };
  }, [loncatLangsung]);

  useEffect(() => {
    if (!banyakSlide || redup || loncatLangsung) return;
    const t = setTimeout(() => {
      setPosisi((sblm) => (sblm >= total ? sblm : sblm + 1));
      setKunciBar((k) => k + 1);
    }, JEDA_SLIDE);
    return () => clearTimeout(t);
  }, [posisi, banyakSlide, redup, loncatLangsung, total]);

  const selesaiGeser = (e) => {
    if (e.target !== e.currentTarget) return;
    if (posisi === total) {
      setLoncatLangsung(true);
      setPosisi(0);
    }
  };

  const listRender = banyakSlide ? [...daftar, { ...daftar[0], duplikat: true }] : daftar;

  return (
    <>
      <div
        className={`fixed inset-0 z-0 overflow-hidden select-none transition-all duration-1000 ease-out ${
          redup ? 'opacity-20 scale-[1.01] blur-[4px]' : 'opacity-100 scale-100 blur-0'
        }`}
      >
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

        <div
          aria-hidden="true"
          className="md:hidden pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 88% 48% at 50% 38%, rgba(22, 52, 165, 0.44) 0%, rgba(10, 22, 78, 0.20) 58%, rgba(4, 5, 9, 0) 88%)',
          }}
        />

        <div
          ref={refParallax}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 z-10 opacity-55"
        >
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="polaSegitiga" width="42" height="42" patternUnits="userSpaceOnUse">
                <path
                  d="M13 13 H29 L21 27 Z"
                  fill="none"
                  stroke="rgba(147, 197, 253, 0.18)"
                  strokeWidth="1"
                />
              </pattern>
              <radialGradient id="fadeSegitiga" cx="20%" cy="26%" r="46%">
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="65%" stopColor="white" stopOpacity="0.45" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask id="maskSegitiga">
                <rect width="100%" height="100%" fill="url(#fadeSegitiga)" />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="url(#polaSegitiga)" mask="url(#maskSegitiga)" />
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
                onTransitionEnd={selesaiGeser}
                style={{
                  transform: `translate3d(-${posisi * 100}%, 0, 0)`,
                  transition: loncatLangsung
                    ? 'none'
                    : 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="flex h-full w-full will-change-transform"
              >
                {listRender.map((item, idx) => (
                  <div
                    key={`pc-${item.id}-${idx}`}
                    className="relative h-full w-full shrink-0 flex items-center justify-center"
                  >
                    {item.mode === 'poster' ? (
                      <img
                        src={item.img}
                        alt="EV-OS Recruitment Announcement"
                        className="max-h-full max-w-full w-auto h-full object-contain"
                      />
                    ) : (
                      <img
                        src={item.img}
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

        <div className="md:hidden absolute inset-0 pt-[26px] pb-[214px] overflow-hidden pointer-events-none">
          <div
            onTransitionEnd={selesaiGeser}
            style={{
              transform: `translate3d(-${posisi * 100}%, 0, 0)`,
              transition: loncatLangsung
                ? 'none'
                : 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="flex w-full h-full items-center will-change-transform"
          >
            {listRender.map((item, idx) => (
              <div
                key={`hp-${item.id}-${idx}`}
                className="relative w-full h-full shrink-0 overflow-visible flex items-center justify-center"
              >
                {item.mode === 'poster' ? (
                  <img
                    src={item.imgHp || item.img}
                    alt="EV-OS Recruitment Announcement"
                    style={{
                      width: item.lebarHp || '126%',
                    }}
                    className="max-w-none max-h-[112%] h-auto object-contain"
                  />
                ) : (
                  <img
                    src={item.imgHp || item.img}
                    alt=""
                    style={{
                      width: item.imgHp ? '100%' : '166.6667%',
                      maxWidth: 'none',
                      marginLeft: item.imgHp ? '0%' : '-66.6667%',
                    }}
                    className="block h-auto opacity-92"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {!redup && banyakSlide && (
        <div className="fixed inset-x-0 bottom-[84px] md:bottom-10 z-30 pointer-events-none">
          <div className="max-w-[1520px] mx-auto px-5 sm:px-12 lg:px-20 flex justify-end md:justify-start">
            <div className="pointer-events-auto flex items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2 sm:gap-2.5">
                {daftar.map((s, idx) => {
                  const aktif = idx === idxAktif;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => {
                        setLoncatLangsung(false);
                        setPosisi(idx);
                        setKunciBar((k) => k + 1);
                      }}
                      className={`relative h-1.5 sm:h-2 rounded-full overflow-hidden transition-all duration-500 ${
                        aktif
                          ? 'w-6 sm:w-7 bg-white/20 border border-white/40'
                          : 'w-1.5 sm:w-2 border border-white/35 bg-transparent hover:border-white/80'
                      }`}
                    >
                      {aktif && (
                        <span
                          key={kunciBar}
                          style={{ animationDuration: `${JEDA_SLIDE}ms` }}
                          className="isi-bar-slide absolute inset-y-0 left-0 bg-white rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.2em] text-white/50">
                <span className="text-white/90">0{idxAktif + 1}</span> / 0{total}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
