/**
 * Procedural Web Audio API synthesizer & adaptive BGM sequencer for Derby Hewan 5 Layar.
 * Zero external audio assets — works 100% offline in web browsers and Android APK WebView.
 * Respects mute toggles, volume slider (0–100%), browser autoplay policies, and tab visibility.
 */

export type MusicMode = 'none' | 'menu' | 'race';

interface SequencerStep {
  melody: number | null; // Hz (null = rest)
  bass: number | null; // Hz (null = rest)
  kick?: boolean;
  snare?: boolean;
  hat?: boolean;
}

// Note frequency helpers (Hz)
const N = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
} as const;

// Sunny cartoon stadium promenade loop (32 eighth-note steps, ~120 BPM)
const MENU_PATTERN: readonly SequencerStep[] = [
  { melody: N.E5, bass: N.C3, kick: true, hat: true },
  { melody: null, bass: null, hat: true },
  { melody: N.G5, bass: N.G3, snare: true },
  { melody: N.E5, bass: null, hat: true },
  { melody: N.C5, bass: N.C3, kick: true },
  { melody: N.D5, bass: null, hat: true },
  { melody: N.E5, bass: N.G3, snare: true },
  { melody: null, bass: null, hat: true },

  { melody: N.F5, bass: N.F3, kick: true, hat: true },
  { melody: N.E5, bass: null, hat: true },
  { melody: N.D5, bass: N.C3, snare: true },
  { melody: N.C5, bass: null, hat: true },
  { melody: N.D5, bass: N.G3, kick: true },
  { melody: null, bass: null, hat: true },
  { melody: N.G4, bass: N.D3, snare: true },
  { melody: null, bass: null, hat: true },

  { melody: N.E5, bass: N.A3, kick: true, hat: true },
  { melody: null, bass: null, hat: true },
  { melody: N.G5, bass: N.E3, snare: true },
  { melody: N.A5, bass: null, hat: true },
  { melody: N.G5, bass: N.F3, kick: true },
  { melody: N.E5, bass: null, hat: true },
  { melody: N.D5, bass: N.C3, snare: true },
  { melody: N.C5, bass: null, hat: true },

  { melody: N.D5, bass: N.G3, kick: true, hat: true },
  { melody: N.E5, bass: null, hat: true },
  { melody: N.D5, bass: N.D3, snare: true },
  { melody: N.B4, bass: null, hat: true },
  { melody: N.C5, bass: N.C3, kick: true },
  { melody: null, bass: null, hat: true },
  { melody: null, bass: N.G3, snare: true },
  { melody: null, bass: null, hat: true },
];

// High-energy galloping derby race loop (32 eighth-note steps, ~152 BPM)
const RACE_PATTERN: readonly SequencerStep[] = [
  { melody: N.C5, bass: N.C3, kick: true, hat: true },
  { melody: N.E5, bass: N.C3, hat: true },
  { melody: N.G5, bass: N.G3, snare: true, hat: true },
  { melody: N.E5, bass: N.C3, kick: true, hat: true },
  { melody: N.C5, bass: N.C3, kick: true, hat: true },
  { melody: N.G5, bass: N.G3, hat: true },
  { melody: N.A5, bass: N.C3, snare: true, hat: true },
  { melody: N.G5, bass: N.G3, hat: true },

  { melody: N.F5, bass: N.F3, kick: true, hat: true },
  { melody: N.A5, bass: N.F3, hat: true },
  { melody: N.G5, bass: N.C3, snare: true, hat: true },
  { melody: N.F5, bass: N.F3, kick: true, hat: true },
  { melody: N.E5, bass: N.C3, kick: true, hat: true },
  { melody: N.D5, bass: N.G3, hat: true },
  { melody: N.C5, bass: N.G3, snare: true, hat: true },
  { melody: N.D5, bass: N.G3, hat: true },

  { melody: N.E5, bass: N.A3, kick: true, hat: true },
  { melody: N.G5, bass: N.A3, hat: true },
  { melody: N.A5, bass: N.E3, snare: true, hat: true },
  { melody: N.G5, bass: N.A3, kick: true, hat: true },
  { melody: N.F5, bass: N.F3, kick: true, hat: true },
  { melody: N.E5, bass: N.F3, hat: true },
  { melody: N.D5, bass: N.D3, snare: true, hat: true },
  { melody: N.E5, bass: N.G3, hat: true },

  { melody: N.G5, bass: N.G3, kick: true, hat: true },
  { melody: N.F5, bass: N.G3, hat: true },
  { melody: N.E5, bass: N.D3, snare: true, hat: true },
  { melody: N.D5, bass: N.G3, kick: true, hat: true },
  { melody: N.C5, bass: N.C3, kick: true, hat: true },
  { melody: N.E5, bass: N.G3, hat: true },
  { melody: N.G5, bass: N.C3, snare: true, hat: true },
  { melody: null, bass: N.G3, hat: true },
];

class DerbyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private volume = 1.0;
  private musicMode: MusicMode = 'none';
  private pageHidden = false;

  private bgmTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncMasterGain();
    if (muted) {
      this.stopScheduler();
    } else if (this.musicMode !== 'none' && !this.pageHidden && this.ctx) {
      this.startScheduler();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(volumePercent: number): void {
    const clamped = Math.max(0, Math.min(100, volumePercent));
    this.volume = clamped / 100;
    this.syncMasterGain();
    if (this.volume <= 0.001) {
      this.stopScheduler();
    } else if (!this.muted && this.musicMode !== 'none' && !this.pageHidden && this.ctx) {
      this.startScheduler();
    }
  }

  public getVolume(): number {
    return Math.round(this.volume * 100);
  }

  public getMusicMode(): MusicMode {
    return this.musicMode;
  }

  public setPageHidden(hidden: boolean): void {
    this.pageHidden = hidden;
    if (hidden) {
      this.stopScheduler();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (!this.muted && this.volume > 0.001) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.musicMode !== 'none' && this.ctx) {
        this.startScheduler();
      }
    }
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.musicMode === mode) {
      if (mode !== 'none' && this.bgmTimer === null && this.ctx && !this.muted && !this.pageHidden) {
        this.startScheduler();
      }
      return;
    }
    this.musicMode = mode;
    this.stepIndex = 0;
    this.stopScheduler();
    if (mode !== 'none' && !this.muted && this.volume > 0.001 && !this.pageHidden && this.ctx) {
      this.startScheduler();
    }
  }

  private syncMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001 || this.pageHidden || typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && this.musicMode !== 'none' && this.bgmTimer === null && !this.pageHidden) {
      this.startScheduler();
    }
  }

  // --- Adaptive BGM Sequencer ---
  private startScheduler(): void {
    if (typeof window === 'undefined' || this.bgmTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx || this.musicMode === 'none') return;

    this.nextNoteTime = ctx.currentTime + 0.06;
    this.bgmTimer = window.setInterval(() => {
      this.schedulePendingNotes();
    }, 40);
  }

  private stopScheduler(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private schedulePendingNotes(): void {
    if (!this.ctx || !this.bgmGain || this.muted || this.volume <= 0.001 || this.pageHidden) {
      return;
    }
    if (this.ctx.state !== 'running') return;
    if (this.musicMode === 'none') return;

    const pattern = this.musicMode === 'race' ? RACE_PATTERN : MENU_PATTERN;
    const bpm = this.musicMode === 'race' ? 152 : 118;
    const stepDuration = 60 / bpm / 2; // eighth-note step
    const lookahead = 0.14;

    // Catch up cleanly if the browser throttled timers
    if (this.nextNoteTime < this.ctx.currentTime - 0.25) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      const step = pattern[this.stepIndex % pattern.length];
      this.playBgmStep(this.ctx, this.bgmGain, step, this.nextNoteTime, stepDuration, this.musicMode);
      this.nextNoteTime += stepDuration;
      this.stepIndex = (this.stepIndex + 1) % pattern.length;
    }
  }

  private playBgmStep(
    ctx: AudioContext,
    dest: AudioNode,
    step: SequencerStep,
    time: number,
    stepDuration: number,
    mode: MusicMode,
  ): void {
    const isRace = mode === 'race';

    // Lead melody voice
    if (step.melody !== null) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isRace ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(step.melody, time);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isRace ? 2400 : 1900, time);

      const peak = isRace ? 0.11 : 0.15;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + stepDuration * 0.88);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + stepDuration * 0.92);
    }

    // Warm walking bass voice
    if (step.bass !== null) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(step.bass, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(isRace ? 0.19 : 0.16, time + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, time + stepDuration * 0.9);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + stepDuration * 0.94);
    }

    // Soft punchy kick drum
    if (step.kick) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isRace ? 145 : 120, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.085);
      gain.gain.setValueAtTime(isRace ? 0.22 : 0.15, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + 0.1);
    }

    // Crisp stadium snare / rim
    if (step.snare) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1600, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(isRace ? 0.11 : 0.07, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.075);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.08);
    }

    // Light hi-hat shimmer
    if (step.hat) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(7500, time);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(isRace ? 0.045 : 0.028, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.032);
      noise.connect(hp);
      hp.connect(gain);
      gain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.036);
    }
  }

  // --- Sound Effects (SFX) ---
  private sfxDest(ctx: AudioContext): AudioNode {
    return this.sfxGain ?? ctx.destination;
  }

  public playCountdownBeep(isGo: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isGo ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(isGo ? 880 : 520, now);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.16);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isGo ? 3200 : 1800, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isGo ? 0.22 : 0.15, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.4 : 0.18));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + (isGo ? 0.42 : 0.2));
  }

  public playGateClang(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    // Metallic starting bell + gate snap
    [660, 990, 1320].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + idx * 0.025;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.3);
    });

    // Short stadium crowd cheer burst at race launch
    this.playCrowdCheer(ctx, dest, now + 0.04, 0.55, 0.09);
  }

  private playCrowdCheer(
    ctx: AudioContext,
    dest: AudioNode,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    noise.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, startTime);
    bp.frequency.linearRampToValueAtTime(1450, startTime + duration * 0.5);
    bp.Q.setValueAtTime(0.9, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.12, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    noise.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    noise.start(startTime);
    noise.stop(startTime + duration + 0.02);
  }

  public playSprintTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.92 + Math.random() * 0.16;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(340 * jitter, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playSkillBurst(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.21);
    });
  }

  public playDopingPowerup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    // Rising turbo whoosh
    const sweep = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(240, now);
    sweep.frequency.exponentialRampToValueAtTime(1280, now + 0.28);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, now);
    sweepGain.gain.setValueAtTime(0.001, now);
    sweepGain.gain.linearRampToValueAtTime(0.11, now + 0.05);
    sweepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sweep.connect(lp);
    lp.connect(sweepGain);
    sweepGain.connect(dest);
    sweep.start(now);
    sweep.stop(now + 0.34);

    // Electric diamond sparkle notes
    [880, 1174.66, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.08 + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playTrainUpgrade(barNumber: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    // Rising pitch rewards higher bar progress (Bar 2..9)
    const baseFreq = 420 + Math.max(0, Math.min(9, barNumber)) * 55;
    [baseFreq, baseFreq * 1.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playEvolutionFanfare(tier: 1 | 2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    // Tier 1 (Elite Perak): bright silver shimmer; Tier 2 (Master Merah): grand heroic fanfare
    const notes =
      tier === 2
        ? [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 2 ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(tier === 2 ? 2600 : 3200, now);

      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(tier === 2 ? 0.13 : 0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.38);
    });

    this.playCrowdCheer(ctx, dest, now + 0.15, 0.75, 0.08);
  }

  public playCoinChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    [987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playExhaustedSigh(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.3);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playHappening(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.28);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playPhotoShutter(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.095);
  }

  public playTrophyUnlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.38);
    });

    this.playCrowdCheer(ctx, dest, now + 0.1, 1.0, 0.11);
  }

  public playFinishFanfare(won: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const melody = won
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 392, 349.23, 329.63];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = won ? 'triangle' : 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + 0.36);
    });

    if (won) {
      this.playCrowdCheer(ctx, dest, now + 0.08, 0.9, 0.1);
    }
  }

  public playSelectClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dest = this.sfxDest(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.048);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  }
}

export const audioEngine = new DerbyAudioEngine();
