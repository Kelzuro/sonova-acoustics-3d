// Minimalist real-time Web Audio ambient acoustic test synthesizer.
// Runs only when explicitly toggled ON by the user; falls back gracefully if blocked.

class SonovaSynthEngine {
  private ctx: AudioContext | null = null;
  private oscLow: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private running = false;

  start(bassDrive: number, freqHz: number): boolean {
    if (this.running) return true;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.oscLow = this.ctx.createOscillator();
      this.oscLow.type = 'sine';
      this.oscLow.frequency.value = Math.max(36, Math.min(140, freqHz));

      this.oscHarmonic = this.ctx.createOscillator();
      this.oscHarmonic.type = 'triangle';
      this.oscHarmonic.frequency.value = Math.max(72, Math.min(280, freqHz * 2));

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 260 + bassDrive * 420;
      this.filter.Q.value = 3.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.001;

      const harmonicGain = this.ctx.createGain();
      harmonicGain.gain.value = 0.25;

      // Gentle rhythmic sub-pulse LFO (1.5 Hz)
      this.lfo = this.ctx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.value = 1.6;
      this.lfoGain = this.ctx.createGain();
      this.lfoGain.gain.value = 0.045 * (0.4 + bassDrive * 0.6);

      this.oscLow.connect(this.filter);
      this.oscHarmonic.connect(harmonicGain);
      harmonicGain.connect(this.filter);
      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.lfo.connect(this.lfoGain);
      this.lfoGain.connect(this.masterGain.gain);

      const now = this.ctx.currentTime;
      this.masterGain.gain.linearRampToValueAtTime(0.08 + bassDrive * 0.08, now + 0.35);

      this.oscLow.start();
      this.oscHarmonic.start();
      this.lfo.start();
      this.running = true;
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  update(bassDrive: number, freqHz: number): void {
    if (!this.running || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.oscLow?.frequency.setTargetAtTime(Math.max(36, Math.min(140, freqHz)), now, 0.06);
    this.oscHarmonic?.frequency.setTargetAtTime(Math.max(72, Math.min(280, freqHz * 2)), now, 0.06);
    this.filter?.frequency.setTargetAtTime(240 + bassDrive * 460, now, 0.06);
    this.masterGain?.gain.setTargetAtTime(0.06 + bassDrive * 0.09, now, 0.08);
    this.lfoGain?.gain.setTargetAtTime(0.035 + bassDrive * 0.045, now, 0.08);
  }

  stop(): void {
    if (!this.running) return;
    try {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
      }
      const ctxRef = this.ctx;
      const o1 = this.oscLow;
      const o2 = this.oscHarmonic;
      const lfo = this.lfo;
      setTimeout(() => {
        try {
          o1?.stop();
          o2?.stop();
          lfo?.stop();
          ctxRef?.close();
        } catch {
          // ignore close errors
        }
      }, 150);
    } catch {
      // ignore
    } finally {
      this.ctx = null;
      this.oscLow = null;
      this.oscHarmonic = null;
      this.lfo = null;
      this.lfoGain = null;
      this.masterGain = null;
      this.filter = null;
      this.running = false;
    }
  }
}

export const synthEngine = new SonovaSynthEngine();
