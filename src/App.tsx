import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Sliders,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  FINISHES,
  FinishOption,
  HOTSPOTS,
  HotspotInfo,
  PRESS_QUOTES,
  SPEC_CARDS,
} from './data/sonovaData';
import { SpeakerStage3D } from './components/SpeakerStage3D';
import { FrequencyCurve } from './components/FrequencyCurve';
import { RoomSimulator } from './components/RoomSimulator';
import { RigConfigurator } from './components/RigConfigurator';
import { synthEngine } from './utils/synthEngine';

export default function App() {
  const [finish, setFinish] = useState<FinishOption>(FINISHES[0]);
  const [bassDrive, setBassDrive] = useState(0.68);
  const [pulseFreq, setPulseFreq] = useState(64);
  const [exploded, setExploded] = useState(false);
  const [audioActive, setAudioActive] = useState(false);
  const [activeHotspot, setActiveHotspot] = useState<HotspotInfo | null>(null);

  useEffect(() => {
    if (audioActive) {
      synthEngine.update(bassDrive, pulseFreq);
    }
  }, [audioActive, bassDrive, pulseFreq]);

  useEffect(() => {
    return () => synthEngine.stop();
  }, []);

  const toggleAudio = () => {
    if (audioActive) {
      synthEngine.stop();
      setAudioActive(false);
    } else {
      const ok = synthEngine.start(bassDrive, pulseFreq);
      setAudioActive(ok);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F1EC] text-[#121316] overflow-x-hidden">
      {/* Floating Swiss Pill Navigation */}
      <header className="fixed top-4 left-0 right-0 z-40 px-4">
        <div className="max-w-5xl mx-auto h-14 px-3 sm:px-5 rounded-full bg-[#F3F1EC]/85 backdrop-blur-xl border border-[#121316]/12 shadow-[0_8px_30px_rgba(18,19,22,0.06)] flex items-center justify-between">
          <a href="#top" className="flex items-center gap-2.5 pl-1">
            <span className="w-7 h-7 rounded-full bg-[#121316] flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1A4BFF]" />
            </span>
            <span className="font-bold tracking-tight text-sm sm:text-base">
              SONOVA <span className="font-mono font-normal text-xs opacity-55">S-01</span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1">
            {[
              { label: '3D Stage', href: '#top' },
              { label: 'Engineering', href: '#engineering' },
              { label: 'Room Lab', href: '#acoustics' },
              { label: 'Configure', href: '#configure' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#121316]/75 hover:text-[#121316] hover:bg-[#121316]/6 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleAudio}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-mono font-semibold transition-all cursor-pointer ${
                audioActive
                  ? 'bg-[#FF4D28] text-white shadow-sm'
                  : 'bg-[#E7E3DA] text-[#121316] hover:bg-[#DDD8CC]'
              }`}
              title="Toggle live Web Audio sub-bass test tone"
            >
              {audioActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{audioActive ? 'AUDIO ON' : 'TEST TONE'}</span>
            </button>
            <a
              href="#configure"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#121316] hover:bg-[#1A4BFF] text-white text-xs font-semibold transition-colors"
            >
              Build Rig
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* HERO SECTION: Asymmetric Industrial Studio Grid */}
      <main id="top" className="pt-24 sm:pt-28 pb-16 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Swiss Typography & Tactile Controls */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 space-y-7"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#E7E3DA] border border-[#121316]/10 text-xs font-mono font-medium">
              <span className="w-2 h-2 rounded-full bg-[#FF4D28]" />
              ZURICH ACOUSTIC ARCHITECTURE · SERIES 01
            </div>

            <h1 className="text-5xl sm:text-6xl font-bold tracking-[-0.035em] leading-[0.98] text-[#121316]">
              Sculpted for <span className="text-[#1A4BFF]">Physical</span> Sound.
            </h1>

            <p className="text-base sm:text-lg text-[#121316]/70 leading-relaxed max-w-lg">
              A CNC-milled reference monolith engineered with a pure beryllium tweeter, 650W GaN
              bi-amplification, and real-time room wavefront calibration.
            </p>

            {/* Colorway Material Switcher */}
            <div className="p-4 rounded-3xl bg-[#EAE6DD] border border-[#121316]/10 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[#121316]/60">FINISH SELECTOR</span>
                <span className="font-semibold text-[#121316]">{finish.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {FINISHES.map((fin) => {
                  const active = fin.id === finish.id;
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => setFinish(fin)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#121316] text-white shadow-sm'
                          : 'bg-[#F3F1EC] text-[#121316] hover:bg-white'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: fin.swatch }}
                      />
                      {fin.name.split(' ')[1]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Acoustic Drive Sliders (Drives 3D Woofer + GLSL Floor + Web Audio!) */}
            <div className="p-5 rounded-3xl bg-white/80 border border-[#121316]/10 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#121316]">
                  <Sliders className="w-3.5 h-3.5 text-[#1A4BFF]" />
                  LIVE WOOFER EXCURSION
                </span>
                <span className="font-mono text-xs text-[#1A4BFF] font-semibold">
                  {Math.round(bassDrive * 100)}% DRIVE · {pulseFreq} HZ
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#121316]/55 mb-1.5">
                    <span>SUB-BASS AMPLITUDE</span>
                    <span>{(bassDrive * 22).toFixed(1)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.01}
                    value={bassDrive}
                    onChange={(e) => setBassDrive(parseFloat(e.target.value))}
                    className="w-full sonova-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-mono text-[#121316]/55 mb-1.5">
                    <span>RESONANCE FREQUENCY</span>
                    <span>{pulseFreq} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={120}
                    step={1}
                    value={pulseFreq}
                    onChange={(e) => setPulseFreq(parseInt(e.target.value, 10))}
                    className="w-full sonova-slider"
                  />
                </div>
              </div>
            </div>

            {/* Quick Hotspot Jump Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {HOTSPOTS.map((spot) => {
                const active = activeHotspot?.id === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspot(active ? null : spot)}
                    className={`px-3.5 py-2 rounded-full text-xs font-mono transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1A4BFF] text-white'
                        : 'bg-[#E7E3DA] text-[#121316]/75 hover:bg-[#121316] hover:text-white'
                    }`}
                  >
                    {spot.index} {spot.label.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Right Column: Interactive Three.js Speaker Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <SpeakerStage3D
              finish={finish}
              bassDrive={bassDrive}
              pulseFreq={pulseFreq}
              exploded={exploded}
              audioActive={audioActive}
              activeHotspot={activeHotspot}
              onSelectHotspot={setActiveHotspot}
              onToggleExploded={() => setExploded((v) => !v)}
            />
          </motion.div>
        </div>
      </main>

      {/* Press & Engineering Marquee Band */}
      <div className="border-y border-[#121316]/12 bg-[#EAE6DD] py-4 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee gap-12">
          {[...PRESS_QUOTES, ...PRESS_QUOTES].map((quote, idx) => (
            <span
              key={idx}
              className="font-mono text-xs sm:text-sm font-medium tracking-wider text-[#121316]/75 inline-flex items-center gap-4"
            >
              <span className="w-2 h-2 rounded-full bg-[#1A4BFF]" />
              {quote}
            </span>
          ))}
        </div>
      </div>

      {/* ENGINEERING BENTO GRID (Cleanly Aligned, Equal-Height Cards) */}
      <section id="engineering" className="py-20 sm:py-28 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121316]/8 text-[#121316] font-mono text-xs font-semibold tracking-wider mb-4">
              <Activity className="w-3.5 h-3.5 text-[#1A4BFF]" />
              MEASURED ACOUSTIC PHYSICS
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#121316]">
              Precision Without Compromise
            </h2>
          </div>
          <p className="max-w-md text-sm sm:text-base text-[#121316]/68">
            Every cabinet is machined from solid aerospace-grade stock and individually swept inside
            our anechoic chamber in Zurich.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SPEC_CARDS.map((card, i) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="rounded-[28px] bg-white/85 border border-[#121316]/10 p-7 flex flex-col justify-between shadow-sm hover:shadow-md hover:-translate-y-1 transition-all"
            >
              <div>
                <div className="font-mono text-[11px] tracking-widest text-[#1A4BFF] font-semibold mb-6">
                  {card.tag}
                </div>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-5xl font-bold tracking-tight text-[#121316]">
                    {card.value}
                  </span>
                  <span className="font-mono text-sm text-[#121316]/55">{card.unit}</span>
                </div>
                <h3 className="text-lg font-bold text-[#121316] mb-2">{card.title}</h3>
                <p className="text-sm text-[#121316]/68 leading-relaxed">{card.detail}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#121316]/8 font-mono text-[11px] text-[#121316]/45">
                CALIBRATION TOLERANCE: ±0.15 DB
              </div>
            </motion.div>
          ))}
        </div>

        {/* Live Full-Width Oscilloscope Strip */}
        <div className="mt-6 rounded-[28px] bg-white/90 border border-[#121316]/10 p-6 sm:p-8 flex flex-col lg:flex-row items-center gap-6 shadow-sm">
          <div className="lg:w-1/3 space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#1A4BFF]">
              <Waves className="w-4 h-4" />
              REAL-TIME HARMONIC MONITOR
            </div>
            <h3 className="text-xl font-bold text-[#121316]">
              Synced to Your Live Drive Sliders
            </h3>
            <p className="text-xs sm:text-sm text-[#121316]/65">
              Adjust Sub-Bass Amplitude or Resonance Frequency above — both the 3D carbon woofer
              and this harmonic analyzer respond simultaneously.
            </p>
          </div>
          <div className="w-full lg:w-2/3">
            <FrequencyCurve
              bassDrive={bassDrive}
              pulseFreq={pulseFreq}
              accentColor={finish.accentColor}
            />
          </div>
        </div>
      </section>

      {/* INTERACTIVE 2D ROOM WAVEFRONT SIMULATOR */}
      <RoomSimulator />

      {/* MODULAR RIG CONFIGURATOR */}
      <RigConfigurator selectedFinish={finish} onSelectFinish={setFinish} />

      {/* Clean Architectural Footer */}
      <footer className="border-t border-[#121316]/10 py-12 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#121316]/55">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[#121316] text-sm font-sans">SONOVA ACOUSTICS</span>
            <span>·</span>
            <span>ZURICH / TOKYO / NEW YORK</span>
          </div>
          <div>S-01 REFERENCE SERIES · INTERACTIVE WEBGL SHOWCASE</div>
        </div>
      </footer>
    </div>
  );
}
