import React, { useEffect, useState } from 'react';
import EvosLogo from './components/EvosLogo';
import HeroCarousel from './components/HeroCarousel';
import PaddockStage3D from './components/PaddockStage3D';
import { Reveal, SpotlightCard } from './components/Reveal';
import {
  HERO_SLIDES,
  FLEET_VEHICLES,
  TRACK_RECORDS,
  DIVISIONS_2027,
} from './data/fleetData';

function ArrowUpRight({ className = 'w-3.5 h-3.5' }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function App() {
  const [selectedId, setSelectedId] = useState('oscar');
  const [menuOpen, setMenuOpen] = useState(false);
  const [divisionIdx, setDivisionIdx] = useState(0);
  const [applyOpen, setApplyOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const activeVehicle =
    FLEET_VEHICLES.find((v) => v.id === selectedId) || FLEET_VEHICLES[0];

  const openApplyModal = () => {
    setSubmitted(false);
    setApplyOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#07090E] text-white guide-columns selection:bg-[#2563EB] selection:text-white">
      {/* =====================================================================
          MINIMAL 3-ELEMENT TOP HEADER WITH OFFICIAL EV-OS LOGO
      ====================================================================== */}
      <header
        className={`fixed top-0 inset-x-0 z-40 px-6 sm:px-12 h-20 flex items-center justify-between transition-all duration-500 pointer-events-none ${
          scrolled
            ? 'bg-[#07090E]/85 backdrop-blur-md border-b border-white/[0.06]'
            : 'bg-gradient-to-b from-[#07090E]/80 to-transparent'
        }`}
      >
        {/* Left: Circular Glass Hamburger Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open navigation menu"
          className="pointer-events-auto w-11 h-11 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.12] hover:border-white/35 backdrop-blur-md flex items-center justify-center transition-all duration-300"
        >
          <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 text-white">
            <path
              d="M3.5 6.5H16.5M3.5 10H16.5M3.5 13.5H12.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {/* Center: Official EV-OS Crowned Monogram Logo */}
        <a
          href="#home"
          aria-label="EV-OS Home"
          className="pointer-events-auto text-white hover:opacity-85 transition-opacity duration-300 flex items-center justify-center"
        >
          <EvosLogo className="h-9 sm:h-10 w-auto" variant="white" />
        </a>

        {/* Right: Outlined Pill Action */}
        <button
          type="button"
          onClick={openApplyModal}
          className="group pointer-events-auto rounded-full border border-white/20 bg-white/[0.04] hover:bg-white hover:text-[#07090E] hover:border-white backdrop-blur-md pl-5 pr-2.5 py-2 flex items-center gap-3 text-xs font-medium tracking-wide transition-all duration-300"
        >
          <span>Join 2027</span>
          <span className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-[#07090E]/10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </header>

      {/* =====================================================================
          EDITORIAL 50/50 SPLIT NAVIGATION DRAWER
      ====================================================================== */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-[#07090E] grid grid-cols-1 lg:grid-cols-2 animate-[fadeIn_240ms_ease-out]">
          <div className="p-8 sm:p-14 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <EvosLogo className="h-9 w-auto" variant="gold" />
                <span className="font-['Space_Grotesk'] font-bold tracking-[0.2em] text-sm">
                  EV-OS
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-sm text-white/80 hover:text-white hover:border-white/40 transition"
              >
                ✕
              </button>
            </div>

            <nav className="space-y-5 my-auto py-8">
              {[
                { label: 'Home', href: '#home' },
                { label: '3D Fleet', href: '#fleet' },
                { label: 'About', href: '#about' },
                { label: 'Track Record', href: '#record' },
                { label: 'Recruitment 2027', href: '#recruitment' },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block font-['Space_Grotesk'] text-3xl sm:text-5xl font-semibold text-white/75 hover:text-white hover:translate-x-3 transition-all duration-300"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="text-xs text-[#94A3B8] tracking-wide">
              EV-OS Universitas Airlangga · #VoltsForFuture
            </div>
          </div>

          <div className="hidden lg:block relative overflow-hidden">
            <img
              src="/images/saga-track.jpg"
              alt="EV-OS SAGA on track"
              className="w-full h-full object-cover opacity-80 scale-105 transition-transform duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#07090E] via-[#07090E]/30 to-transparent" />
          </div>
        </div>
      )}

      {/* =====================================================================
          01 // SMOOTH LEFTWARD AUTO-SLIDING HERO CAROUSEL (ANARGYA STYLE)
      ====================================================================== */}
      <HeroCarousel slides={HERO_SLIDES} onOpenApply={openApplyModal} />

      {/* =====================================================================
          02 // PURE 3D VEHICLE SHOWROOM (OSCAR · SAGA · SVARA · ALUNA)
          Zero HUD clutter, zero 4-fact technical spec list next to the 3D model
      ====================================================================== */}
      <section
        id="fleet"
        className="relative h-screen min-h-[600px] max-h-[900px] w-full overflow-hidden flex flex-col justify-between border-t border-white/[0.05]"
      >
        {/* Color-Matched Ambient Royal Cobalt Glow Behind Active 3D Machine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 lg:left-[62%] top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] sm:w-[760px] h-[360px] sm:h-[460px] rounded-full blur-[125px] transition-all duration-700"
          style={{
            background: `radial-gradient(circle, ${activeVehicle.glowColor} 0%, rgba(7, 9, 14, 0) 72%)`,
          }}
        />

        {/* Interactive 3D Vehicle Turntable */}
        <div className="absolute inset-0 lg:left-[24%] z-10">
          <PaddockStage3D vehicle={activeVehicle} />
        </div>

        {/* Left Minimalist Vehicle Identity ONLY (No 4-item technical spec list) */}
        <div className="relative z-20 pointer-events-none max-w-[1380px] w-full mx-auto px-6 sm:px-12 pt-24 my-auto">
          <div key={activeVehicle.id} className="vehicle-copy-enter max-w-sm space-y-4">
            <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#3B82F6]">
              — {activeVehicle.category}
            </p>

            <h2 className="font-['Space_Grotesk'] font-bold text-5xl sm:text-7xl tracking-tight leading-none uppercase">
              <span>{activeVehicle.name}</span>{' '}
              <span className="text-[#3B82F6] font-light">{activeVehicle.accent}</span>
            </h2>

            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed font-normal max-w-xs">
              {activeVehicle.tagline}
            </p>
          </div>
        </div>

        {/* Bottom Bar: 4-Vehicle Selector + Counter */}
        <div className="relative z-20 max-w-[1380px] w-full mx-auto px-6 sm:px-12 pb-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="hidden sm:block w-16" />

          <div
            role="tablist"
            aria-label="Select EV-OS vehicle"
            className="inline-flex items-center p-1.5 rounded-full border border-white/10 bg-[#0B0F1A]/85 backdrop-blur-md"
          >
            {FLEET_VEHICLES.map((veh) => {
              const active = veh.id === selectedId;
              return (
                <button
                  key={veh.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedId(veh.id)}
                  className={`px-5 sm:px-6 py-2 rounded-full text-xs font-semibold tracking-[0.16em] uppercase transition-all duration-300 ${
                    active
                      ? 'bg-[#2563EB] text-white shadow-[0_0_24px_rgba(37,99,235,0.5)]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {veh.name}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-mono tracking-[0.22em] text-[#64748B]">
            <span className="text-white">{activeVehicle.index}</span> / 04
          </div>
        </div>
      </section>

      {/* =====================================================================
          03 // ABOUT — CHOREOGRAPHED 50/50 SPLIT
      ====================================================================== */}
      <section id="about" className="max-w-[1380px] mx-auto px-6 sm:px-12 py-24 sm:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <Reveal className="lg:col-span-6">
            <div className="group rounded-2xl overflow-hidden border border-white/10 bg-[#0D111C] aspect-[16/11] relative">
              <img
                src="/images/oscar-track.jpg"
                alt="EV-OS OSCAR prototype streamliner"
                className="w-full h-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07090E]/60 via-transparent to-transparent" />
            </div>
          </Reveal>

          <div className="lg:col-span-6 space-y-6">
            <Reveal delay={80}>
              <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#3B82F6]">
                — ABOUT
              </p>
            </Reveal>

            <Reveal delay={140}>
              <h2 className="font-['Space_Grotesk'] font-bold text-3xl sm:text-5xl tracking-tight uppercase leading-[1.08]">
                AIRLANGGA EV <span className="text-[#3B82F6]">RESEARCH TEAM</span>
              </h2>
            </Reveal>

            <Reveal delay={200}>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Based at Universitas Airlangga in Surabaya, EV-OS designs, fabricates, and races custom electric vehicles across prototype streamliner, two-wheel performance, and urban micro-EV classes.
              </p>
            </Reveal>

            <Reveal delay={260}>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Every generation brings together engineering and non-technical students to push clean propulsion from CAD concepts onto national podiums.
              </p>
            </Reveal>

            <Reveal delay={320}>
              <div className="pt-2">
                <a
                  href="#recruitment"
                  className="group inline-flex items-center gap-3 rounded-full border border-white/20 hover:border-white hover:bg-white hover:text-[#07090E] pl-6 pr-3 py-2.5 text-xs font-medium tracking-wide transition-all duration-300"
                >
                  <span>Explore 2027 Recruitment</span>
                  <span className="w-7 h-7 rounded-full bg-white/10 group-hover:bg-[#07090E]/10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* =====================================================================
          04 // TRACK RECORD — POINTER-REACTIVE SPOTLIGHT CARDS
      ====================================================================== */}
      <section id="record" className="max-w-[1380px] mx-auto px-6 sm:px-12 py-20 sm:py-28">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-10 border-b border-white/10">
            <h2 className="font-['Space_Grotesk'] font-bold text-4xl sm:text-6xl tracking-tight uppercase leading-none">
              TRACK <span className="text-outline">RECORD</span>
            </h2>
            <p className="text-xs tracking-[0.2em] uppercase text-[#94A3B8]">
              NATIONAL COMPETITION MILESTONES
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
          {TRACK_RECORDS.map((item, idx) => (
            <Reveal key={item.result} delay={idx * 90}>
              <SpotlightCard className="card-chamfer-br h-full bg-[#0C101B] border border-white/[0.08] hover:border-[#3B82F6]/50 p-7 sm:p-8 transition-all duration-300 hover:-translate-y-0.5 flex flex-col justify-between gap-6">
                <div className="relative z-10 text-[11px] font-semibold tracking-[0.22em] uppercase text-[#3B82F6]">
                  {item.event}
                </div>
                <div className="relative z-10">
                  <h3 className="font-['Space_Grotesk'] font-bold text-xl sm:text-2xl text-white">
                    {item.result}
                  </h3>
                  <p className="text-sm text-[#94A3B8] mt-1">{item.note}</p>
                </div>
              </SpotlightCard>
            </Reveal>
          ))}
        </div>
      </section>

      {/* =====================================================================
          05 // RECRUITMENT 2027 — CONCISE & FOCUSED
      ====================================================================== */}
      <section id="recruitment" className="max-w-[1380px] mx-auto px-6 sm:px-12 py-24 sm:py-32">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#0C1530] via-[#0A0E1A] to-[#080B12] p-8 sm:p-14 lg:p-16">
            <div className="max-w-2xl space-y-5">
              <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[#3B82F6]">
                — RECRUITMENT 2027
              </p>
              <h2 className="font-['Space_Grotesk'] font-bold text-3xl sm:text-5xl tracking-tight uppercase leading-[1.08]">
                BUILD THE <span className="text-[#3B82F6]">NEXT CHAPTER</span>
              </h2>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                Open to Universitas Airlangga undergraduates ready to engineer and manage our 2027 fleet across four core divisions.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {DIVISIONS_2027.map((div, idx) => {
                const active = idx === divisionIdx;
                return (
                  <button
                    key={div.name}
                    type="button"
                    onClick={() => setDivisionIdx(idx)}
                    className={`px-5 py-2 rounded-full text-xs font-medium tracking-wide transition-all duration-300 ${
                      active
                        ? 'bg-white text-[#07090E]'
                        : 'border border-white/15 text-[#94A3B8] hover:text-white hover:border-white/35'
                    }`}
                  >
                    {div.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <p
                key={DIVISIONS_2027[divisionIdx].name}
                className="vehicle-copy-enter text-sm sm:text-base text-white/90 max-w-xl"
              >
                {DIVISIONS_2027[divisionIdx].summary}
              </p>

              <button
                type="button"
                onClick={openApplyModal}
                className="group shrink-0 self-start sm:self-auto rounded-full bg-[#2563EB] hover:bg-[#3B82F6] text-white pl-6 pr-3 py-2.5 flex items-center gap-3 text-xs font-semibold tracking-wide transition-all duration-300"
              >
                <span>Apply for 2027</span>
                <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* =====================================================================
          CLEAN 3-COLUMN FOOTER WITH OFFICIAL GOLD/BRONZE CREST
      ====================================================================== */}
      <footer className="border-t border-white/10 py-14 px-6 sm:px-12">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-3.5">
            <div className="flex items-center gap-3">
              <EvosLogo className="h-8 w-auto" variant="gold" />
              <span className="font-['Space_Grotesk'] font-bold tracking-[0.2em] text-sm">
                EV-OS UNAIR
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] max-w-xs leading-relaxed">
              Electric Vehicle Research Team · Faculty of Advanced Technology and Multidiscipline (FTMM), Universitas Airlangga, Surabaya.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-semibold tracking-[0.2em] uppercase text-[#3B82F6]">
              FLEET
            </div>
            <ul className="space-y-2 text-[#94A3B8]">
              {FLEET_VEHICLES.map((v) => (
                <li key={v.id}>
                  <a
                    href="#fleet"
                    onClick={() => setSelectedId(v.id)}
                    className="hover:text-white transition-colors"
                  >
                    {v.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-semibold tracking-[0.2em] uppercase text-[#3B82F6]">
              EXPLORE
            </div>
            <ul className="space-y-2 text-[#94A3B8]">
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#record" className="hover:text-white transition-colors">
                  Track Record
                </a>
              </li>
              <li>
                <a href="#recruitment" className="hover:text-white transition-colors">
                  Recruitment 2027
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-[1380px] mx-auto mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <span>© EV-OS Universitas Airlangga</span>
          <span>@evos.unair</span>
        </div>
      </footer>

      {/* =====================================================================
          MINIMALIST 2027 APPLICATION MODAL
      ====================================================================== */}
      {applyOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0D111C] border border-white/15 p-7 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <EvosLogo className="h-6 w-auto" variant="gold" />
                <h3 className="font-['Space_Grotesk'] font-bold text-xl text-white">
                  Join EV-OS 2027
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setApplyOpen(false)}
                className="w-8 h-8 rounded-full border border-white/15 text-xs text-[#94A3B8] hover:text-white"
              >
                ✕
              </button>
            </div>

            {submitted ? (
              <div className="space-y-5 py-2">
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Thank you—your interest for Cohort 2027 has been recorded.
                </p>
                <button
                  type="button"
                  onClick={() => setApplyOpen(false)}
                  className="w-full py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-semibold tracking-wide"
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    className="block w-full h-11 rounded-xl bg-[#07090E] border border-white/15 focus:border-[#3B82F6] outline-none px-4 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">Faculty / Major</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. FTMM — Electrical Engineering"
                    className="block w-full h-11 rounded-xl bg-[#07090E] border border-white/15 focus:border-[#3B82F6] outline-none px-4 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1.5">Division</label>
                  <select
                    defaultValue={DIVISIONS_2027[divisionIdx].name}
                    className="block w-full h-11 rounded-xl bg-[#07090E] border border-white/15 focus:border-[#3B82F6] outline-none px-4 text-sm text-white"
                  >
                    {DIVISIONS_2027.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs font-semibold tracking-wide py-3 transition-colors mt-2"
                >
                  Submit Interest
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
