/**
 * src/engine/audioManager.ts
 * Multi-track Web Audio Synthesizer phong cách hoạt hình phiêu lưu (Mario / Celeste vibe):
 * - Lobby: Marimba ấm + Hợp âm đệm + Bass nhún nhảy (C Major tươi sáng, 114 BPM)
 * - Arena: Giai điệu phiêu lưu giải đố + Bass + Kick/Hi-hat êm (124 BPM)
 * - Qua bộ lọc Low-Pass + DynamicsCompressor để âm thanh mượt, ấm, không chói hay rè.
 */

export type BgmScene = 'lobby' | 'arena' | 'none';
export type SfxKind =
  | 'jump'
  | 'tick'
  | 'rewind'
  | 'gravity'
  | 'friction'
  | 'switch'
  | 'laser'
  | 'hurt'
  | 'victory';

// Tần số nốt nhạc (Hz), 0 = nghỉ (rest)
const N = {
  _: 0,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
} as const;

// Giai điệu Lobby: 32 bước (eighth notes), vòng hòa âm C - G - Am - F tươi sáng, dễ thương
const LOBBY_MELODY: number[] = [
  N.E5, N._,  N.G5, N.E5, N.D5, N._,  N.C5, N._,
  N.D5, N.E5, N.G5, N._,  N.E5, N._,  N.D5, N._,
  N.C5, N._,  N.E5, N.G5, N.A5, N.G5, N.E5, N._,
  N.F5, N.E5, N.D5, N.C5, N.D5, N._,  N.G4, N._,
];

const LOBBY_BASS: number[] = [
  N.C3, N._, N.G3, N._, N.C3, N._, N.G3, N._,
  N.G3, N._, N.D3, N._, N.G3, N._, N.B3, N._,
  N.A3, N._, N.E3, N._, N.A3, N._, N.E3, N._,
  N.F3, N._, N.C3, N._, N.G3, N._, N.D3, N._,
];

const LOBBY_CHORDS: number[][] = [
  [N.C4, N.E4, N.G4], // bar 1: C
  [N.G3, N.B3, N.D4], // bar 2: G
  [N.A3, N.C4, N.E4], // bar 3: Am
  [N.F3, N.A3, N.C4], // bar 4: F
];

// Giai điệu Arena: 32 bước năng động, tinh nghịch kiểu đi cảnh giải đố (Am - F - C - G)
const ARENA_MELODY: number[] = [
  N.A4, N.C5, N.E5, N._,  N.D5, N.C5, N.E5, N._,
  N.F5, N.E5, N.D5, N.C5, N.A4, N._,  N.C5, N._,
  N.G5, N._,  N.E5, N.C5, N.D5, N.E5, N.G5, N._,
  N.E5, N.D5, N.C5, N.B4, N.A4, N._,  N.E4, N._,
];

const ARENA_BASS: number[] = [
  N.A3, N._, N.E3, N.A3, N.A3, N._, N.E3, N._,
  N.F3, N._, N.C3, N.F3, N.F3, N._, N.C3, N._,
  N.C3, N._, N.G3, N.C3, N.C3, N._, N.G3, N._,
  N.G3, N._, N.D3, N.G3, N.E3, N._, N.G3, N._,
];

const ARENA_CHORDS: number[][] = [
  [N.A3, N.C4, N.E4], // Am
  [N.F3, N.A3, N.C4], // F
  [N.C4, N.E4, N.G4], // C
  [N.G3, N.B3, N.D4], // G
];

class ChronoAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private bgmVolume = 70;
  private sfxVolume = 85;
  private currentScene: BgmScene = 'none';
  private schedulerId: number | null = null;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private lastSfxTime = new Map<SfxKind, number>();
  private unlocked = false;

  public initAutoUnlock(): () => void {
    const unlock = () => {
      this.ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      this.unlocked = true;
      if (this.currentScene !== 'none' && this.schedulerId === null) {
        this.startBgmLoop();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    // Master limiter/compressor so layers stay warm and never clip
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;

    // Warm low-pass filter for BGM bus (removes harsh digital highs)
    const bgmFilter = this.ctx.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.value = 2600;
    bgmFilter.Q.value = 0.7;

    this.masterGain = this.ctx.createGain();
    this.bgmGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.bgmGain.connect(bgmFilter);
    bgmFilter.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(compressor);
    compressor.connect(this.ctx.destination);

    // Pre-generate short white noise buffer for soft hi-hat / shaker
    const bufLen = Math.floor(this.ctx.sampleRate * 0.08);
    this.noiseBuffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.applyVolumes();
  }

  public configure(opts: { muted: boolean; bgmVolume: number; sfxVolume: number }): void {
    this.muted = opts.muted;
    this.bgmVolume = Math.max(0, Math.min(1, opts.bgmVolume / 100));
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume / 100));
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.bgmGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.82, now, 0.025);
    this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.34, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume * 0.45, now, 0.02);
  }

  public setScene(scene: BgmScene): void {
    if (this.currentScene === scene) return;
    this.currentScene = scene;
    this.stopBgmLoop();
    this.stepIndex = 0;
    if (scene !== 'none' && this.unlocked) {
      this.startBgmLoop();
    }
  }

  public setSuspended(suspended: boolean): void {
    if (!this.ctx) return;
    if (suspended && this.ctx.state === 'running') {
      void this.ctx.suspend();
    } else if (!suspended && this.ctx.state === 'suspended' && this.unlocked) {
      void this.ctx.resume();
    }
  }

  private startBgmLoop(): void {
    this.stopBgmLoop();
    if (this.currentScene === 'none' || !this.ctx) return;

    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      const stepDur = this.currentScene === 'lobby' ? 0.26 : 0.23; // ~115 BPM / ~130 BPM 8th notes
      while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
        this.scheduleMusicStep(this.stepIndex, this.nextNoteTime, stepDur);
        this.nextNoteTime += stepDur;
        this.stepIndex = (this.stepIndex + 1) % 32;
      }
    }, 45);
  }

  private stopBgmLoop(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleMusicStep(step: number, time: number, dur: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const isLobby = this.currentScene === 'lobby';
    const melody = isLobby ? LOBBY_MELODY : ARENA_MELODY;
    const bass = isLobby ? LOBBY_BASS : ARENA_BASS;
    const chords = isLobby ? LOBBY_CHORDS : ARENA_CHORDS;

    // 1. Warm Marimba Pluck Lead
    const mFreq = melody[step];
    if (mFreq > 0) {
      this.playMarimbaNote(mFreq, time, dur * 0.92, isLobby ? 0.32 : 0.36);
    }

    // 2. Bouncy Warm Bass
    const bFreq = bass[step];
    if (bFreq > 0) {
      this.playBassNote(bFreq, time, dur * 1.15, isLobby ? 0.28 : 0.34);
    }

    // 3. Soft Pad Chord on each bar (every 8 steps)
    if (step % 8 === 0) {
      const chord = chords[Math.floor(step / 8) % chords.length];
      for (const cFreq of chord) {
        this.playPadNote(cFreq, time, dur * 7.5, isLobby ? 0.095 : 0.075);
      }
    }

    // 4. Soft Percussion Groove
    if (!isLobby) {
      if (step % 4 === 0) {
        this.playKick(time, 0.34);
      }
      if (step % 2 === 1) {
        this.playHiHat(time, 0.075);
      }
    } else if (step % 4 === 2) {
      this.playHiHat(time, 0.04);
    }
  }

  private playMarimbaNote(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, time);

    env.gain.setValueAtTime(0.001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.014);
    env.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc1.connect(env);
    osc2.connect(harmGain);
    harmGain.connect(env);
    env.connect(this.bgmGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.02);
    osc2.stop(time + dur + 0.02);
  }

  private playBassNote(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    env.gain.setValueAtTime(0.001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playPadNote(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    env.gain.setValueAtTime(0.001, time);
    env.gain.linearRampToValueAtTime(vol, time + 0.22);
    env.gain.setValueAtTime(vol * 0.85, time + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playKick(time: number, vol: number): void {
    if (!this.ctx || !this.bgmGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.11);

    env.gain.setValueAtTime(vol, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    osc.connect(env);
    env.connect(this.bgmGain);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playHiHat(time: number, vol: number): void {
    if (!this.ctx || !this.bgmGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(vol, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.bgmGain);
    src.start(time);
    src.stop(time + 0.05);
  }

  public playSfx(kind: SfxKind): void {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;

    const nowMs = performance.now();
    const prev = this.lastSfxTime.get(kind) ?? 0;
    if (nowMs - prev < 55) return;
    this.lastSfxTime.set(kind, nowMs);

    const t = this.ctx.currentTime;

    const tone = (
      type: OscillatorType,
      fStart: number,
      fEnd: number,
      dur: number,
      delay = 0,
      vol = 0.45
    ) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, t + delay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + delay + dur);
      env.gain.setValueAtTime(vol, t + delay);
      env.gain.exponentialRampToValueAtTime(0.001, t + delay + dur);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.01);
    };

    switch (kind) {
      case 'jump':
        tone('sine', 280, 580, 0.12, 0, 0.4);
        break;
      case 'tick':
        tone('triangle', 980, 720, 0.04, 0, 0.18);
        break;
      case 'rewind':
        tone('triangle', 760, 260, 0.2, 0, 0.36);
        tone('sine', 420, 880, 0.16, 0.07, 0.34);
        break;
      case 'gravity':
        tone('sine', 190, 540, 0.2, 0, 0.42);
        break;
      case 'friction':
        tone('triangle', 620, 340, 0.13, 0, 0.32);
        break;
      case 'switch':
        tone('triangle', 523.25, 783.99, 0.09, 0, 0.32);
        tone('sine', 783.99, 1046.5, 0.1, 0.07, 0.28);
        break;
      case 'laser':
        tone('sine', 840, 1280, 0.09, 0, 0.24);
        break;
      case 'hurt':
        tone('triangle', 240, 95, 0.22, 0, 0.45);
        break;
      case 'victory':
        tone('triangle', 523.25, 523.25, 0.12, 0, 0.42);
        tone('triangle', 659.25, 659.25, 0.12, 0.11, 0.42);
        tone('triangle', 783.99, 783.99, 0.14, 0.22, 0.45);
        tone('sine', 1046.5, 1046.5, 0.34, 0.34, 0.48);
        break;
    }
  }
}

export const audioManager = new ChronoAudioManager();
