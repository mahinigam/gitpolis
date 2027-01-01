import type { WeatherMode } from '../../domain/city/types';

/**
 * Zero-dependency procedural Web Audio soundscape for GitPolis.
 * Generates gentle harbor surf, rain hiss, warm twilight harmonic pad,
 * and subtle architectural glass chimes on selection/milestones.
 * Muted by default until explicitly enabled by the user.
 */
export class CitySoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private nightGain: GainNode | null = null;
  private breeze?: StereoPannerNode;
  private rail?: GainNode;
  private railPan?: StereoPannerNode;
  private nextUpdate = 0;
  private enabled = false;
  private initialized = false;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled && !this.initialized) {
      this.init();
    }
    if (!this.ctx || !this.masterGain) return;
    if (enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(enabled ? 0.34 : 0.0001, now, 0.25);
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  private init() {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Shared 2-second soft noise buffer for ocean & rain textures
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.55;
      }

      // 1. Harbor breeze / distant surf
      const oceanSrc = ctx.createBufferSource();
      oceanSrc.buffer = noiseBuffer;
      oceanSrc.loop = true;
      const oceanFilter = ctx.createBiquadFilter();
      oceanFilter.type = 'lowpass';
      oceanFilter.frequency.value = 340;
      const oceanGain = ctx.createGain();
      oceanGain.gain.value = 0.14;
      this.breeze = ctx.createStereoPanner();
      oceanSrc.connect(oceanFilter).connect(oceanGain).connect(this.breeze).connect(master);
      const wheel = ctx.createBiquadFilter();
      wheel.type = 'bandpass';
      wheel.frequency.value = 190;
      wheel.Q.value = 3;
      this.rail = ctx.createGain();
      this.rail.gain.value = 0;
      this.railPan = ctx.createStereoPanner();
      oceanSrc.connect(wheel).connect(this.rail).connect(this.railPan).connect(master);
      oceanSrc.start();
      this.oceanGain = oceanGain;

      // 2. Rain shower layer
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1850;
      rainFilter.Q.value = 0.7;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;
      rainSrc.connect(rainFilter).connect(rainGain).connect(master);
      rainSrc.start();
      this.rainGain = rainGain;

      // 3. Soft nocturnal city harmonic drone (C3 + G3)
      const nightGain = ctx.createGain();
      nightGain.gain.value = 0.0001;
      const nightFilter = ctx.createBiquadFilter();
      nightFilter.type = 'lowpass';
      nightFilter.frequency.value = 420;
      nightGain.connect(nightFilter).connect(master);

      for (const freq of [130.81, 196.0, 293.66]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = freq > 200 ? 0.015 : 0.024;
        osc.connect(g).connect(nightGain);
        osc.start();
      }
      this.nightGain = nightGain;
      this.initialized = true;
    } catch {
      this.initialized = false;
    }
  }

  update(weather: WeatherMode, nightFactor: number, x = 0, z = 0, canal = 13, train = 0) {
    if (!this.enabled || !this.ctx || !this.rainGain || !this.nightGain || !this.oceanGain) return;
    const now = this.ctx.currentTime;
    if (now < this.nextUpdate) return;
    this.nextUpdate = now + 0.12;
    const water = 1 / (1 + Math.abs(z - canal) * 0.14);
    this.breeze?.pan.setTargetAtTime(Math.tanh((canal - z) / 8) * 0.55, now, 0.35);
    this.railPan?.pan.setTargetAtTime(Math.tanh((train - x) / 6), now, 0.16);
    this.rail?.gain.setTargetAtTime(
      0.28 / (1 + Math.hypot(x - train, z - canal + 3) * 0.25),
      now,
      0.21
    );
    const rainTarget = weather === 'rain' ? 0.24 : weather === 'mist' ? 0.03 : 0.0001;
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.45);
    this.nightGain.gain.setTargetAtTime(0.02 + nightFactor * 0.32, now, 0.5);
    this.oceanGain.gain.setTargetAtTime(weather === 'rain' ? 0.09 : 0.07 + 0.17 * water, now, 0.5);
  }

  playChime(kind: 'select' | 'celebration' | 'tour' = 'select') {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes =
      kind === 'celebration'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'tour'
          ? [392.0, 523.25]
          : [587.33, 880.0];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + idx * 0.065;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(kind === 'celebration' ? 0.08 : 0.055, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(gain).connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.oceanGain = null;
    this.rainGain = null;
    this.nightGain = null;
    this.initialized = false;
  }
}
