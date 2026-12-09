import React, { useState } from 'react';
import { Check, Package, ShieldCheck, X } from 'lucide-react';
import {
  DAC_MODULES,
  EDITIONS,
  FINISHES,
  FinishOption,
  STANDS,
} from '../data/sonovaData';

interface RigConfiguratorProps {
  selectedFinish: FinishOption;
  onSelectFinish: (finish: FinishOption) => void;
}

export const RigConfigurator: React.FC<RigConfiguratorProps> = ({
  selectedFinish,
  onSelectFinish,
}) => {
  const [editionId, setEditionId] = useState(EDITIONS[1].id);
  const [standId, setStandId] = useState(STANDS[0].id);
  const [dacId, setDacId] = useState(DAC_MODULES[0].id);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [clientEmail, setClientEmail] = useState('');

  const edition = EDITIONS.find((e) => e.id === editionId) ?? EDITIONS[1];
  const stand = STANDS.find((s) => s.id === standId) ?? STANDS[0];
  const dac = DAC_MODULES.find((d) => d.id === dacId) ?? DAC_MODULES[0];

  const totalPrice =
    edition.price +
    selectedFinish.priceDelta * edition.count +
    stand.price * edition.count +
    dac.price;

  const totalWeight = (edition.weightKg + stand.weightKg * edition.count).toFixed(1);

  return (
    <section id="configure" className="py-20 sm:py-28 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="rounded-[36px] bg-[#E7E3DA] border border-[#121316]/10 p-6 sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Configuration Controls */}
          <div className="lg:col-span-7 space-y-8">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#1A4BFF]">
                BESPOKE STUDIO BUILDER
              </span>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#121316] mt-2">
                Configure Your S-01 Rig
              </h2>
            </div>

            {/* 1. Array Edition */}
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-[#121316]/60 mb-3">
                01 / ACOUSTIC ARRAY
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {EDITIONS.map((ed) => {
                  const active = ed.id === editionId;
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => setEditionId(ed.id)}
                      className={`p-4 rounded-2xl text-left transition-all cursor-pointer border ${
                        active
                          ? 'bg-[#121316] text-white border-[#121316] shadow-lg'
                          : 'bg-[#F3F1EC] text-[#121316] border-[#121316]/10 hover:border-[#121316]/35'
                      }`}
                    >
                      <div className="text-sm font-bold">{ed.label}</div>
                      <div
                        className={`font-mono text-xs mt-1 ${
                          active ? 'text-white/70' : 'text-[#121316]/60'
                        }`}
                      >
                        {ed.watts}W · ${ed.price.toLocaleString()}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Architectural Finish (Synced with Hero 3D Model!) */}
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-[#121316]/60 mb-3">
                02 / CHASSIS FINISH (SYNCED WITH 3D STAGE)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {FINISHES.map((fin) => {
                  const active = fin.id === selectedFinish.id;
                  return (
                    <button
                      key={fin.id}
                      type="button"
                      onClick={() => onSelectFinish(fin)}
                      className={`p-3.5 rounded-2xl text-left transition-all cursor-pointer border flex flex-col gap-2.5 ${
                        active
                          ? 'bg-white border-[#1A4BFF] ring-2 ring-[#1A4BFF]/25 shadow-sm'
                          : 'bg-[#F3F1EC] border-[#121316]/10 hover:border-[#121316]/30'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-[#121316]/15 shadow-inner block"
                        style={{ backgroundColor: fin.swatch }}
                      />
                      <div>
                        <div className="text-xs font-bold text-[#121316]">{fin.name}</div>
                        <div className="font-mono text-[11px] text-[#121316]/55">
                          {fin.priceDelta === 0 ? 'Included' : `+$${fin.priceDelta}/ea`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Mounting & DAC */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-[#121316]/60 mb-3">
                  03 / ISOLATION MOUNT
                </div>
                <div className="space-y-2">
                  {STANDS.map((st) => {
                    const active = st.id === standId;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStandId(st.id)}
                        className={`w-full px-4 py-3 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-medium transition-all cursor-pointer border ${
                          active
                            ? 'bg-[#121316] text-white border-[#121316]'
                            : 'bg-[#F3F1EC] text-[#121316] border-[#121316]/10 hover:border-[#121316]/30'
                        }`}
                      >
                        <span>{st.label}</span>
                        <span className="font-mono opacity-75">
                          {st.price === 0 ? 'STD' : `+$${st.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-[#121316]/60 mb-3">
                  04 / INPUT MODULE
                </div>
                <div className="space-y-2">
                  {DAC_MODULES.map((mod) => {
                    const active = mod.id === dacId;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setDacId(mod.id)}
                        className={`w-full px-4 py-3 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-medium transition-all cursor-pointer border ${
                          active
                            ? 'bg-[#121316] text-white border-[#121316]'
                            : 'bg-[#F3F1EC] text-[#121316] border-[#121316]/10 hover:border-[#121316]/30'
                        }`}
                      >
                        <span>{mod.label}</span>
                        <span className="font-mono opacity-75">
                          {mod.price === 0 ? 'STD' : `+$${mod.price}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Build Summary Card */}
          <div className="lg:col-span-5">
            <div className="h-full rounded-[28px] bg-[#F3F1EC] border border-[#121316]/12 p-7 flex flex-col justify-between shadow-lg">
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#121316]/10">
                  <div>
                    <div className="font-mono text-xs text-[#121316]/55">BUILD SPECIFICATION</div>
                    <div className="text-xl font-bold text-[#121316] mt-0.5">
                      SONOVA S-01 · {selectedFinish.code}
                    </div>
                  </div>
                  <span
                    className="w-10 h-10 rounded-full border-2 border-[#121316]/15 shadow-sm"
                    style={{ backgroundColor: selectedFinish.swatch }}
                  />
                </div>

                <div className="py-6 space-y-3.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#121316]/60">Configuration</span>
                    <span className="font-semibold text-[#121316]">{edition.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#121316]/60">Surface Finish</span>
                    <span className="font-semibold text-[#121316]">{selectedFinish.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#121316]/60">Mounting System</span>
                    <span className="font-semibold text-[#121316]">{stand.label}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#121316]/60">DSP / Input Stage</span>
                    <span className="font-semibold text-[#121316]">{dac.label}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#E7E3DA]/80 mb-6">
                  <div>
                    <div className="font-mono text-[10px] text-[#121316]/55">TOTAL OUTPUT</div>
                    <div className="text-lg font-bold font-mono text-[#121316]">
                      {edition.watts}W RMS
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] text-[#121316]/55">SHIPPING MASS</div>
                    <div className="text-lg font-bold font-mono text-[#121316]">
                      {totalWeight} kg
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between mb-5">
                  <span className="font-mono text-xs text-[#121316]/60">ESTIMATED TOTAL</span>
                  <span className="text-4xl font-bold tracking-tight text-[#121316]">
                    ${totalPrice.toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setModalOpen(true);
                  }}
                  className="w-full py-4 px-6 rounded-full bg-[#1A4BFF] hover:bg-[#1238C7] text-white font-semibold text-sm tracking-wide transition-all shadow-[0_12px_28px_rgba(26,75,255,0.28)] hover:-translate-y-0.5 cursor-pointer"
                >
                  Reserve Custom Studio Build
                </button>

                <div className="mt-4 flex items-center justify-center gap-5 text-[11px] font-mono text-[#121316]/55">
                  <span className="inline-flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" /> Ships in 14 Days
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> 5-Year Calibration Warranty
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Reservation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#121316]/55 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[32px] bg-[#F3F1EC] border border-[#121316]/12 p-7 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#E7E3DA] hover:bg-[#121316] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close reservation dialog"
            >
              <X className="w-4 h-4" />
            </button>

            {!submitted ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubmitted(true);
                }}
                className="space-y-5"
              >
                <div>
                  <span className="font-mono text-xs text-[#1A4BFF] font-semibold">
                    ZURICH ACOUSTIC ATELIER
                  </span>
                  <h3 className="text-2xl font-bold text-[#121316] mt-1">
                    Lock Your Build Slot
                  </h3>
                  <p className="text-sm text-[#121316]/65 mt-1">
                    {edition.label} in {selectedFinish.name} — ${totalPrice.toLocaleString()}
                  </p>
                </div>

                <div>
                  <label className="block font-mono text-xs text-[#121316]/70 mb-2">
                    STUDIO / DELIVERY EMAIL
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="architect@studio.com"
                    className="w-full px-4 py-3.5 rounded-2xl bg-white border border-[#121316]/15 text-sm focus:outline-none focus:border-[#1A4BFF]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full bg-[#121316] hover:bg-[#1A4BFF] text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Confirm Allocation Request
                </button>
              </form>
            ) : (
              <div className="py-4 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#1A4BFF]/15 text-[#1A4BFF] flex items-center justify-center mx-auto">
                  <Check className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-bold text-[#121316]">Build Allocation Reserved</h3>
                <p className="text-sm text-[#121316]/70">
                  Calibration dossier for <strong>{edition.label} ({selectedFinish.name})</strong>{' '}
                  has been queued for <strong>{clientEmail}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-7 py-3 rounded-full bg-[#121316] text-white text-sm font-semibold hover:bg-[#1A4BFF] transition-colors cursor-pointer"
                >
                  Return to Studio
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
