import React, { useEffect, useRef } from 'react';

interface FrequencyCurveProps {
  bassDrive: number;
  pulseFreq: number;
  accentColor: string;
}

export const FrequencyCurve: React.FC<FrequencyCurveProps> = ({
  bassDrive,
  pulseFreq,
  accentColor,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propsRef = useRef({ bassDrive, pulseFreq, accentColor });
  propsRef.current = { bassDrive, pulseFreq, accentColor };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || 120;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const t = (performance.now() - start) * 0.001;
      const { bassDrive: drive, pulseFreq: freq, accentColor: color } = propsRef.current;

      // Subtle reference grid
      ctx.strokeStyle = 'rgba(18, 19, 22, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = (h / 4) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Secondary harmonic wave
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(18, 19, 22, 0.22)';
      ctx.lineWidth = 1.5;
      const freqFactor = (freq / 52) * Math.PI * 2;
      for (let x = 0; x <= w; x += 3) {
        const nx = x / w;
        const env = Math.sin(nx * Math.PI);
        const y =
          h * 0.5 +
          Math.sin(nx * freqFactor * 2.1 - t * 4.2) * (12 + drive * 22) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Primary acoustic pressure curve
      ctx.beginPath();
      ctx.strokeStyle = color === '#F3F1EC' ? '#C95D3A' : color;
      ctx.lineWidth = 2.6;
      for (let x = 0; x <= w; x += 2) {
        const nx = x / w;
        const env = Math.pow(Math.sin(nx * Math.PI), 0.75);
        const y =
          h * 0.5 +
          Math.sin(nx * freqFactor * 1.4 - t * 5.2) * (14 + drive * 30) * env +
          Math.cos(nx * freqFactor * 3.1 + t * 2.8) * (4 + drive * 8) * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-28 rounded-2xl bg-[#F3F1EC] border border-[#121316]/8 block"
    />
  );
};
