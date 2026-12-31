import React, { useEffect, useMemo, useRef, useState } from 'react';
import LogoEvos from './LogoEvos';
import { putarEvaluasi } from '../utils/bgm';

function potongEmpatKata(kalimat, warna = 'redup') {
  const kata = String(kalimat || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (kata.length === 0) return [];

  const hasil = [];
  for (let i = 0; i < kata.length; i += 4) {
    hasil.push({
      listKata: kata.slice(i, i + 4),
      warna,
    });
  }
  return hasil;
}

const BAIT_MOTIVASI = [
  [
    { teks: 'Thank you for stepping', warna: 'redup' },
    { teks: 'into this arena', warna: 'redup' },
    { teks: 'and giving your all.', warna: 'terang' },
    { teks: 'You’ve done great', warna: 'terang' },
    { teks: 'making it this far.', warna: 'redup' },
  ],
  [
    { teks: 'Every effort and hour', warna: 'redup' },
    { teks: 'you’ve poured in', warna: 'redup' },
    { teks: 'is never wasted,', warna: 'terang' },
    { teks: 'because you’ve already', warna: 'redup' },
    { teks: 'learned and grown', warna: 'terang' },
    { teks: 'from the process.', warna: 'redup' },
  ],
  [
    { teks: 'If today feels heavy,', warna: 'redup' },
    { teks: 'take a quiet breath.', warna: 'terang' },
    { teks: 'One closed door', warna: 'redup' },
    { teks: 'never defines your worth.', warna: 'terang' },
  ],
  [
    { teks: 'Don’t ever give up.', warna: 'terang' },
    { teks: 'Use this moment', warna: 'redup' },
    { teks: 'as a milestone', warna: 'redup' },
    { teks: 'to keep upgrading yourself.', warna: 'terang' },
  ],
  [
    { teks: 'Wash your face,', warna: 'redup' },
    { teks: 'reflect on your growth,', warna: 'terang' },
    { teks: 'and meet tomorrow morning', warna: 'terang' },
    { teks: 'with your head high.', warna: 'terang' },
  ],
];

const WAKTU_VINYL = 2150;
const WAKTU_NAMA = 4350;

export default function GagalView({ data, onBack }) {
  const [layarHitam, setLayarHitam] = useState(false);
  const [munculLagu, setMunculLagu] = useState(false);
  const [munculBack, setMunculBack] = useState(false);

  const refLayar = useRef(null);
  const refTrek = useRef(null);
  const refBaris = useRef([]);

  const jadwal = useMemo(() => {
    const teksNama = (data?.nama || '').trim() || 'Dear Candidate';
    const potonganNama = potongEmpatKata(teksNama.toUpperCase(), 'nama');

    const blokBait = BAIT_MOTIVASI.map((bait) =>
      bait.flatMap((baris) => potongEmpatKata(baris.teks, baris.warna))
    );

    let kursor = WAKTU_NAMA;
    let urutan = 0;

    const barisNama = potonganNama.map((b) => {
      const mulai = kursor;
      const kataJadwal = b.listKata.map((k) => {
        const tunda = kursor;
        kursor += 360;
        return { kata: k, tunda };
      });
      kursor += 200;
      const idx = urutan++;
      return {
        idx,
        tipe: 'nama',
        warna: 'nama',
        mulai,
        listKata: kataJadwal,
      };
    });

    kursor += 1000;

    const listBait = blokBait.map((isiBait) => {
      const grup = isiBait.map((b) => {
        const mulai = kursor;
        const kataJadwal = b.listKata.map((k) => {
          const tunda = kursor;
          kursor += 275;
          return { kata: k, tunda };
        });
        kursor += 205;
        const idx = urutan++;
        return {
          idx,
          tipe: 'isi',
          warna: b.warna,
          mulai,
          listKata: kataJadwal,
        };
      });
      kursor += 680;
      return grup;
    });

    kursor += 900;
    const mulaiAkhir = kursor;
    const idxAkhir = urutan++;

    const jedaAkhir = {
      kartu: mulaiAkhir,
      atas: mulaiAkhir + 420,
      judul: mulaiAkhir + 920,
      pesan: mulaiAkhir + 1500,
      bawah: mulaiAkhir + 2100,
      happy: mulaiAkhir + 2750,
      newKata: mulaiAkhir + 3180,
      year: mulaiAkhir + 3610,
    };

    const semuaMeta = [
      ...barisNama,
      ...listBait.flat(),
      {
        idx: idxAkhir,
        tipe: 'akhir',
        warna: 'akhir',
        mulai: mulaiAkhir,
        listKata: [],
      },
    ];

    return {
      namaTampil: (data?.nama || '').trim(),
      barisNama,
      listBait,
      blokPenutup: {
        idx: idxAkhir,
        mulai: mulaiAkhir,
        jeda: jedaAkhir,
      },
      semuaMeta,
    };
  }, [data?.nama]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    const idRaf = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setLayarHitam(true);
      });
    });

    const tVinyl = setTimeout(() => {
      setMunculLagu(true);
      putarEvaluasi();
    }, WAKTU_VINYL);

    const tBack = setTimeout(() => {
      setMunculBack(true);
    }, 5200);

    return () => {
      cancelAnimationFrame(idRaf);
      clearTimeout(tVinyl);
      clearTimeout(tBack);
    };
  }, []);

  useEffect(() => {
    const elLayar = refLayar.current;
    const elTrek = refTrek.current;
    if (!elLayar || !elTrek) return;

    const awalMount = performance.now();
    let posY = 0;
    let targetManual = 0;
    let modeManual = false;
    let sentuhTerakhir = 0;
    let waktuFrameLama = awalMount;
    let titikAnchor = [];
    let batasScroll = 0;

    const hitungPosisi = () => {
      const vh = elLayar.clientHeight || window.innerHeight || 800;
      const meta = jadwal.semuaMeta;
      const listPos = new Array(meta.length).fill(0);

      for (let i = 0; i < meta.length; i++) {
        const el = refBaris.current[meta[i].idx];
        if (!el) {
          listPos[i] = i > 0 ? listPos[i - 1] : 0;
          continue;
        }
        const tengahY = el.offsetTop + el.offsetHeight * 0.5;
        let target = 0;
        if (meta[i].tipe === 'nama') {
          target = 0;
        } else if (meta[i].tipe === 'akhir') {
          const jarakAman = Math.max(72, (vh - el.offsetHeight) * 0.52);
          target = Math.max(0, el.offsetTop - jarakAman);
        } else {
          target = Math.max(0, tengahY - vh * 0.55);
        }
        listPos[i] = i > 0 ? Math.max(listPos[i - 1], target) : target;
      }

      titikAnchor = listPos;
      batasScroll = listPos.length > 0 ? listPos[listPos.length - 1] : 0;
    };

    hitungPosisi();

    const pantauUkuran = new ResizeObserver(() => {
      hitungPosisi();
      if (modeManual) {
        targetManual = Math.min(batasScroll + 96, Math.max(0, targetManual));
      }
    });
    pantauUkuran.observe(elLayar);
    pantauUkuran.observe(elTrek);

    const cariY = (lewatMs) => {
      const meta = jadwal.semuaMeta;
      if (meta.length === 0 || titikAnchor.length === 0) return 0;

      const idxIsiPertama = meta.findIndex((m) => m.tipe !== 'nama');
      if (idxIsiPertama === -1) return 0;

      const awalGerak = 240;
      if (lewatMs < meta[idxIsiPertama].mulai - awalGerak) {
        return 0;
      }

      const idxTerakhir = meta.length - 1;
      const waktuBerhenti = meta[idxTerakhir].mulai + 1350;
      if (lewatMs >= waktuBerhenti) {
        return titikAnchor[idxTerakhir];
      }

      for (let i = 0; i < idxTerakhir; i++) {
        const t0 =
          i < idxIsiPertama ? meta[idxIsiPertama].mulai - awalGerak : meta[i].mulai - awalGerak;
        const t1 =
          i + 1 === idxTerakhir ? waktuBerhenti : Math.max(t0 + 1, meta[i + 1].mulai - awalGerak);

        if (lewatMs >= t0 && lewatMs <= t1) {
          const p = (lewatMs - t0) / Math.max(1, t1 - t0);
          return titikAnchor[i] + (titikAnchor[i + 1] - titikAnchor[i]) * p;
        }
      }

      return titikAnchor[idxTerakhir];
    };

    const saatWheel = (e) => {
      if (performance.now() - awalMount < WAKTU_NAMA) return;
      if (Math.abs(e.deltaY) < 2) return;
      e.preventDefault();
      if (!modeManual) {
        modeManual = true;
        targetManual = posY;
      }
      targetManual = Math.min(batasScroll + 96, Math.max(0, targetManual + e.deltaY));
    };

    const mulaiSentuh = (e) => {
      if (e.touches && e.touches.length === 1) {
        sentuhTerakhir = e.touches[0].clientY;
      }
    };

    const geserSentuh = (e) => {
      if (performance.now() - awalMount < WAKTU_NAMA) return;
      if (!e.touches || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const dy = sentuhTerakhir - y;
      sentuhTerakhir = y;
      if (Math.abs(dy) < 1.5) return;
      e.preventDefault();
      if (!modeManual) {
        modeManual = true;
        targetManual = posY;
      }
      targetManual = Math.min(batasScroll + 96, Math.max(0, targetManual + dy * 1.15));
    };

    elLayar.addEventListener('wheel', saatWheel, { passive: false });
    elLayar.addEventListener('touchstart', mulaiSentuh, { passive: true });
    elLayar.addEventListener('touchmove', geserSentuh, { passive: false });

    let idFrame;
    const loop = (skrg) => {
      const dt = Math.min(0.064, Math.max(0.001, (skrg - waktuFrameLama) / 1000));
      waktuFrameLama = skrg;

      const lewat = skrg - awalMount;
      const tujuan = modeManual ? targetManual : cariY(lewat);
      const redam = modeManual ? 8.5 : 2.4;
      posY += (tujuan - posY) * (1 - Math.exp(-dt * redam));

      elTrek.style.transform = `translate3d(0, ${(-posY).toFixed(2)}px, 0)`;
      idFrame = requestAnimationFrame(loop);
    };

    idFrame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(idFrame);
      pantauUkuran.disconnect();
      elLayar.removeEventListener('wheel', saatWheel);
      elLayar.removeEventListener('touchstart', mulaiSentuh);
      elLayar.removeEventListener('touchmove', geserSentuh);
    };
  }, [jadwal]);

  const { jeda } = jadwal.blokPenutup;

  return (
    <section
      aria-label="Selection Update"
      className="fixed inset-0 z-50 overflow-hidden select-none"
    >
      <div
        className={`absolute inset-0 bg-black transition-opacity duration-[2000ms] ease-in-out ${
          layarHitam ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div
        className={`fixed top-5 left-5 sm:top-8 sm:left-10 z-30 flex items-center gap-3 sm:gap-3.5 transition-all duration-[1200ms] ease-out ${
          munculLagu
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-1.5 pointer-events-none'
        }`}
      >
        <div className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full shrink-0 ring-1 ring-white/15 shadow-[0_0_24px_rgba(255,255,255,0.08)] overflow-hidden bg-black">
          <img
            src={`${import.meta.env.BASE_URL}images/vinyl-disc.png`}
            alt="Spinning black vinyl record"
            className="w-full h-full object-cover vinyl-putar"
            draggable={false}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-black ring-1 ring-black/40"
          />
        </div>

        <span className="text-[11px] sm:text-xs md:text-[13px] font-normal tracking-[0.04em] text-white/85 whitespace-nowrap">
          Now playing : Hindia - EVALUASI
        </span>
      </div>

      <div
        className={`fixed top-5 right-5 sm:top-8 sm:right-10 z-30 transition-opacity duration-1000 ${
          munculBack ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          className="text-[11px] font-mono tracking-[0.18em] uppercase text-white/25 hover:text-white/85 transition-colors py-1.5 px-2"
        >
          BACK
        </button>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 sm:h-24 bg-gradient-to-b from-black via-black/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 sm:h-24 bg-gradient-to-t from-black via-black/75 to-transparent"
      />

      <div
        ref={refLayar}
        className={`relative z-10 h-full w-full overflow-hidden transition-opacity duration-700 ${
          layarHitam ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          ref={refTrek}
          className="w-full mx-auto px-5 sm:px-8 flex flex-col items-center text-center will-change-transform"
          style={{ transform: 'translate3d(0, 0px, 0)' }}
        >
          <div className="h-[40vh] sm:h-[42vh] shrink-0" />

          <div className="max-w-2xl space-y-2.5 mb-16 sm:mb-20">
            {jadwal.barisNama.map((baris) => (
              <h1
                key={baris.idx}
                ref={(el) => {
                  refBaris.current[baris.idx] = el;
                }}
                className="font-['Space_Grotesk'] font-semibold text-xl sm:text-3xl md:text-[34px] tracking-[0.2em] uppercase text-white leading-snug flex flex-wrap justify-center gap-x-[0.38em]"
              >
                {baris.listKata.map((item, idxKata) => (
                  <span
                    key={`${baris.idx}-${idxKata}`}
                    className="kata-muncul"
                    style={{ animationDelay: `${item.tunda}ms` }}
                  >
                    {item.kata}
                  </span>
                ))}
              </h1>
            ))}
          </div>

          <div className="max-w-2xl space-y-12 sm:space-y-16">
            {jadwal.listBait.map((bait, idxBait) => (
              <div key={idxBait} className="space-y-2.5 sm:space-y-3.5">
                {bait.map((baris) => (
                  <p
                    key={baris.idx}
                    ref={(el) => {
                      refBaris.current[baris.idx] = el;
                    }}
                    className={`text-lg sm:text-2xl md:text-[26px] leading-[1.6] tracking-[-0.01em] flex flex-wrap justify-center gap-x-[0.3em] ${
                      baris.warna === 'terang'
                        ? 'text-white font-normal'
                        : 'text-[#CBD5E1]/85 font-light'
                    }`}
                  >
                    {baris.listKata.map((item, idxKata) => (
                      <span
                        key={`${baris.idx}-${idxKata}`}
                        className="kata-muncul"
                        style={{ animationDelay: `${item.tunda}ms` }}
                      >
                        {item.kata}
                      </span>
                    ))}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <div className="h-28 sm:h-36 shrink-0" />

          <div
            ref={(el) => {
              refBaris.current[jadwal.blokPenutup.idx] = el;
            }}
            className="w-full flex flex-col items-center"
          >
            <div
              style={{ animationDelay: `${jeda.kartu}ms` }}
              className="kartu-gagal potong-pojok w-full max-w-[600px] text-left rounded-2xl border border-white/[0.12] bg-gradient-to-b from-[#0C0E14] via-[#07090D] to-[#040508] p-6 sm:p-9 shadow-[0_32px_100px_rgba(0,0,0,0.92)] relative overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 top-12 opacity-[0.03] select-none"
              >
                <LogoEvos className="w-48 sm:w-56 h-auto text-white" variant="white" />
              </div>

              <div
                style={{ animationDelay: `${jeda.atas}ms` }}
                className="isi-kartu-gagal relative z-10 pb-4 sm:pb-5 border-b border-white/[0.08] flex items-center gap-3.5"
              >
                <LogoEvos className="h-8 sm:h-9 w-auto text-white/90" variant="white" />
                <div>
                  <div className="font-['Space_Grotesk'] font-bold text-[11px] sm:text-xs tracking-[0.2em] uppercase text-white/90">
                    EV-OS 6TH COHORT · 2027
                  </div>
                  <div className="font-mono text-[10.5px] tracking-[0.14em] text-white/45">
                    SELECTION PHASE 2
                  </div>
                </div>
              </div>

              <div
                style={{ animationDelay: `${jeda.judul}ms` }}
                className="isi-kartu-gagal relative z-10 pt-5 space-y-2"
              >
                {jadwal.namaTampil && (
                  <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-white/50">
                    {jadwal.namaTampil}
                  </p>
                )}

                <h2 className="font-['Space_Grotesk'] font-semibold text-xl sm:text-[25px] leading-[1.28] tracking-tight text-white">
                  Sorry, we aren’t able to advance you to the{' '}
                  <span className="whitespace-nowrap">EV-OS</span> 2027 Internship Phase.
                </h2>
              </div>

              <div
                style={{ animationDelay: `${jeda.pesan}ms` }}
                className="isi-kartu-gagal relative z-10 pt-3.5 space-y-3 text-xs sm:text-[14px] text-white/80 leading-relaxed"
              >
                <p>
                  Thank you for the time, courage, and effort you gave throughout Selection Phase 2. Because seats for the 6th Cohort are limited, we had to make difficult choices among many strong candidates.
                </p>
                <p>
                  You truly did great making it this far. Keep building forward, and we are rooting for everything you do next.
                </p>
                {data?.catatan && (
                  <p className="text-white/65 pt-0.5">{data.catatan}</p>
                )}
              </div>

              <div
                style={{ animationDelay: `${jeda.bawah}ms` }}
                className="isi-kartu-gagal relative z-10 mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between"
              >
                <span className="font-['Space_Grotesk'] text-xs sm:text-sm text-white/65 tracking-wide">
                  Sincerely, <span className="text-white/90 font-medium">EV-OS Team</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBack}
              aria-label="Happy New Year"
              className="mt-7 sm:mt-10 group cursor-pointer focus:outline-none font-['Space_Grotesk'] font-bold uppercase text-white hover:text-white/90 transition-colors flex flex-row items-center justify-center gap-x-[0.3em] whitespace-nowrap text-[7vw] sm:text-5xl md:text-6xl lg:text-[68px] leading-none tracking-[0.04em] sm:tracking-[0.03em]"
            >
              <span
                className="kata-akhir inline-block"
                style={{ animationDelay: `${jeda.happy}ms` }}
              >
                HAPPY
              </span>
              <span
                className="kata-akhir inline-block"
                style={{ animationDelay: `${jeda.newKata}ms` }}
              >
                NEW
              </span>
              <span
                className="kata-akhir inline-block"
                style={{ animationDelay: `${jeda.year}ms` }}
              >
                YEAR
              </span>
            </button>
          </div>

          <div className="h-[24vh] sm:h-[26vh] shrink-0" />
        </div>
      </div>
    </section>
  );
}
