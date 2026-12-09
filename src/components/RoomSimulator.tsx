import React, { useEffect, useRef, useState } from 'react';
import { ROOM_PRESETS, RoomPreset } from '../data/sonovaData';
import { Crosshair, Radio } from 'lucide-react';

export const RoomSimulator: React.FC = () => {
  const [preset, setPreset] = useState<RoomPreset>(ROOM_PRESETS[0]);
  // Normalized listener position inside the floorplan (0.12..0.88)
  const [listener, setListener] = useState({ x: 0.5, y: 0.64 });
  const draggingRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ preset, listener });
  stateRef.current = { preset, listener };

  // Speaker positions (normalized stereo pair near top architectural wall)
  const leftSpk = { x: 0.28, y: 0.18 };
  const rightSpk = { x: 0.72, y: 0.18 };

  const distL = Math.hypot(listener.x - leftSpk.x, listener.y - leftSpk.y);
  const distR = Math.hypot(listener.x - rightSpk.x, listener.y - rightSpk.y);
  const symmetry = Math.max(0, 1 - Math.abs(distL - distR) * 3.1);
  const idealDepth = Math.max(0, 1 - Math.abs(listener.y - 0.6) * 2.1);
  const phaseLock = Math.round(Math.min(99.8, (symmetry * 0.7 + idealDepth * 0.3) * 100));
  const avgDistMeters = (((distL + distR) / 2) * 6.5).toFixed(2);
  const deltaMs = (Math.abs(distL - distR) * 6.5 / 0.343).toFixed(1);
  const splEstimate = Math.round(104 - parseFloat(avgDistMeters) * 2.4 - preset.absorption * 3);

  const updatePosFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.1, Math.min(0.9, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.28, Math.min(0.88, (e.clientY - rect.top) / rect.height));
    setListener({ x: nx, y: ny });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const render = () => {
      rafId = requestAnimationFrame(render);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 380;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const { preset: curPreset, listener: curL } = stateRef.current;
      const t = (performance.now() - startTime) * 0.001;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Architectural floor grid
      ctx.strokeStyle = 'rgba(18, 19, 22, 0.065)';
      ctx.lineWidth = 1;
      const step = 32;
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Room outer architectural walls
      const pad = 18;
      ctx.strokeStyle = '#121316';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      const lx = leftSpk.x * w;
      const ly = leftSpk.y * h;
      const rx = rightSpk.x * w;
      const ry = rightSpk.y * h;
      const px = curL.x * w;
      const py = curL.y * h;

      // Sweet-spot triangle shading
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fillStyle = 'rgba(26, 75, 255, 0.065)';
      ctx.fill();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(26, 75, 255, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);

      // Expanding acoustic wavefront rings from both speakers
      const ringCount = 7;
      const maxRadius = Math.max(w, h) * 0.78;
      const speed = 78;
      [
        { x: lx, y: ly },
        { x: rx, y: ry },
      ].forEach((spk) => {
        for (let i = 0; i < ringCount; i++) {
          const r = ((t * speed + (i * maxRadius) / ringCount) % maxRadius);
          const fade = Math.max(0, 1 - r / maxRadius) * (1 - curPreset.absorption * 0.45);
          ctx.beginPath();
          ctx.arc(spk.x, spk.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = curPreset.wallsColor;
          ctx.globalAlpha = fade * 0.45;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;

      // Draw Left & Right S-01 Speaker Units
      [
        { x: lx, y: ly, label: 'S-01 L' },
        { x: rx, y: ry, label: 'S-01 R' },
      ].forEach((spk) => {
        ctx.fillStyle = '#121316';
        ctx.beginPath();
        ctx.roundRect(spk.x - 16, spk.y - 12, 32, 24, 6);
        ctx.fill();

        ctx.fillStyle = '#1A4BFF';
        ctx.beginPath();
        ctx.arc(spk.x, spk.y + 4, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#121316';
        ctx.textAlign = 'center';
        ctx.fillText(spk.label, spk.x, spk.y - 18);
      });

      // Draw Draggable Listener Node
      ctx.beginPath();
      ctx.arc(px, py, 24 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(26, 75, 255, 0.14)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#1A4BFF';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#F3F1EC';
      ctx.stroke();

      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#121316';
      ctx.textAlign = 'center';
      ctx.fillText('LISTENER (DRAG)', px, py + 32);

      ctx.restore();
    };

    render();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section id="acoustics" className="py-20 sm:py-28 px-4 sm:px-8 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1A4BFF]/10 text-[#1A4BFF] font-mono text-xs font-semibold tracking-wider mb-4">
            <Radio className="w-3.5 h-3.5" />
            INTERACTIVE ACOUSTIC DISPERSION LAB
          </span>
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#121316]">
            Adaptive Room Wavefront Engine
          </h2>
        </div>
        <p className="max-w-md text-sm sm:text-base text-[#121316]/68 leading-relaxed">
          Drag the listener dot anywhere inside the architectural floorplan to simulate real-time
          beam-forming, stereo phase lock, and DSP time-alignment.
        </p>
      </div>

      {/* Room Preset Pill Switcher */}
      <div className="flex flex-wrap gap-2.5 mb-6">
        {ROOM_PRESETS.map((r) => {
          const active = preset.id === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setPreset(r)}
              className={`px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#121316] text-white shadow-md'
                  : 'bg-[#E7E3DA] text-[#121316]/80 hover:bg-[#DDD8CC]'
              }`}
            >
              {r.name} · <span className="font-mono opacity-75">{r.dimensions}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Canvas Floorplan */}
        <div className="lg:col-span-8 rounded-[28px] bg-[#EAE6DD] border border-[#121316]/10 p-3 sm:p-4 shadow-sm flex flex-col">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              draggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updatePosFromEvent(e);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updatePosFromEvent(e);
            }}
            onPointerUp={(e) => {
              draggingRef.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            className="w-full h-[340px] sm:h-[390px] rounded-2xl bg-[#F7F5F0] cursor-crosshair touch-none block"
          />
        </div>

        {/* Live Telemetry Readout Card */}
        <div className="lg:col-span-4 rounded-[28px] bg-[#121316] text-[#F3F1EC] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <span className="font-mono text-xs uppercase tracking-widest text-[#F3F1EC]/55">
                LIVE DSP TELEMETRY
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1A4BFF] text-white font-mono text-[11px] font-semibold">
                <Crosshair className="w-3 h-3" />
                {phaseLock > 85 ? 'SWEET SPOT' : 'COMPENSATING'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-white/6 border border-white/10">
                <div className="font-mono text-[11px] text-white/50 mb-1">PHASE LOCK</div>
                <div className="text-3xl font-bold text-white">{phaseLock}%</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/6 border border-white/10">
                <div className="font-mono text-[11px] text-white/50 mb-1">EST. SPL</div>
                <div className="text-3xl font-bold text-[#60A5FA]">{splEstimate} dB</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/6 border border-white/10">
                <div className="font-mono text-[11px] text-white/50 mb-1">TIME DELTA</div>
                <div className="text-2xl font-bold font-mono text-white">{deltaMs} ms</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/6 border border-white/10">
                <div className="font-mono text-[11px] text-white/50 mb-1">ROOM RT60</div>
                <div className="text-2xl font-bold font-mono text-white">{preset.reverbRt60}</div>
              </div>
            </div>

            <p className="text-sm text-white/70 leading-relaxed">{preset.description}</p>
          </div>

          <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs font-mono text-white/55">
            <span>LISTENING AXIS</span>
            <span>{avgDistMeters}m AVG PATH</span>
          </div>
        </div>
      </div>
    </section>
  );
};
