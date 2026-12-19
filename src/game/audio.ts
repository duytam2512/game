// Pure Web Audio API procedural sound effects & epic war soundtrack (100% offline, zero external files)

export type MusicMode = 'none' | 'menu' | 'battle';
export type RadioVoiceLang = 'vi' | 'en';
export type RadioBarkKind =
  | 'major_assault'
  | 'capture_node'
  | 'capture_heavy'
  | 'node_lost'
  | 'fighter_launch'
  | 'airlift'
  | 'victory';

const RADIO_BARKS: Record<RadioVoiceLang, Record<RadioBarkKind, string[]>> = {
  en: {
    major_assault: [
      'Command here. All squads, full assault!',
      'Spearhead moving out. Crush that sector!',
      'Armor and infantry, push forward!',
      'Break their line now!',
    ],
    capture_node: [
      'Sector secured. Holding position!',
      'Objective captured. Area clear!',
      'Target taken! Perimeter locked!',
      'Base is ours, moving up!',
    ],
    capture_heavy: [
      'Heavy fortress captured! Keep pushing!',
      'Stronghold breached! Press the advantage!',
      'Strategic hub secured!',
    ],
    node_lost: [
      'Warning! We lost a sector!',
      'Alert! Friendly base has fallen!',
      'Under heavy fire! Retake that node!',
    ],
    fighter_launch: [
      'Falcon Wing airborne. Engaging targets!',
      'Fighters scrambled. Clearing the skies!',
    ],
    airlift: [
      'Transport away. Airborne troops inbound!',
      'Airlift launched. Dropping behind lines!',
    ],
    victory: [
      'All hostile sectors neutralized. Victory is ours!',
    ],
  },
  vi: {
    major_assault: [
      'Chỉ huy đây. Toàn quân tổng công kích!',
      'Mũi nhọn xuất kích. Đánh chiếm mục tiêu!',
      'Các tổ đội tiến công tổng lực!',
      'Ép sát cứ điểm, phá vỡ phòng tuyến!',
    ],
    capture_node: [
      'Đã chiếm cứ điểm. Giữ vững trận địa!',
      'Mục tiêu đã thuộc về ta!',
      'Chiếm nhà thành công, sẵn sàng tiến tiếp!',
      'Cứ điểm an toàn!',
    ],
    capture_heavy: [
      'Đã hạ pháo đài trọng yếu! Thừa thắng xông lên!',
      'Chiếm thành công cứ điểm thép!',
      'Đột phá ngoạn mục! Năng lượng đang dâng cao!',
    ],
    node_lost: [
      'Cảnh báo! Mất một cứ điểm!',
      'Nhà tiền tuyến vừa thất thủ, chi viện ngay!',
      'Báo động! Tập hợp quân phản công!',
    ],
    fighter_launch: [
      'Phi đội tiêm kích cất cánh!',
      'Xuất kích không quân, yểm trợ hỏa lực!',
    ],
    airlift: [
      'Không vận cất cánh, đang thả quân!',
      'Máy bay vận tải bay vượt tuyến!',
    ],
    victory: [
      'Toàn bộ cứ điểm địch đã bị tiêu diệt. Chiến thắng!',
    ],
  },
};

interface MelodyNote {
  freq: number;
  durSteps: number;
  gain?: number;
  doubleOctave?: boolean;
}

// D minor heroic battle fanfare across 128 sixteenth-note steps (8 bars of 4/4 at 120 BPM)
const BATTLE_BRASS_MELODY: Record<number, MelodyNote> = {
  // Bar 1 (Dm): commanding war horn call
  0: { freq: 293.66, durSteps: 4, gain: 0.16, doubleOctave: true }, // D4
  4: { freq: 349.23, durSteps: 2, gain: 0.15 }, // F4
  6: { freq: 440.0, durSteps: 6, gain: 0.18, doubleOctave: true }, // A4
  12: { freq: 392.0, durSteps: 2, gain: 0.14 }, // G4
  14: { freq: 349.23, durSteps: 2, gain: 0.14 }, // F4
  // Bar 2 (Dm/C): noble march answer
  16: { freq: 329.63, durSteps: 4, gain: 0.16, doubleOctave: true }, // E4
  20: { freq: 293.66, durSteps: 4, gain: 0.15 }, // D4
  24: { freq: 261.63, durSteps: 6, gain: 0.15, doubleOctave: true }, // C4
  // Bar 3 (Bb): heavy armored advance
  32: { freq: 466.16, durSteps: 4, gain: 0.17, doubleOctave: true }, // Bb4
  36: { freq: 440.0, durSteps: 2, gain: 0.15 }, // A4
  38: { freq: 392.0, durSteps: 4, gain: 0.16 }, // G4
  42: { freq: 349.23, durSteps: 4, gain: 0.15 }, // F4
  // Bar 4 (Gm -> A7): tension brass climax
  48: { freq: 329.63, durSteps: 3, gain: 0.16 }, // E4
  51: { freq: 349.23, durSteps: 3, gain: 0.15 }, // F4
  54: { freq: 329.63, durSteps: 4, gain: 0.16 }, // E4
  58: { freq: 277.18, durSteps: 5, gain: 0.18, doubleOctave: true }, // C#4
  // Bar 5 (Dm): soaring octave charge
  64: { freq: 587.33, durSteps: 4, gain: 0.19, doubleOctave: true }, // D5
  68: { freq: 523.25, durSteps: 2, gain: 0.16 }, // C5
  70: { freq: 466.16, durSteps: 4, gain: 0.17 }, // Bb4
  74: { freq: 440.0, durSteps: 6, gain: 0.19, doubleOctave: true }, // A4
  // Bar 6 (F): victorious brass push
  80: { freq: 440.0, durSteps: 3, gain: 0.16 }, // A4
  83: { freq: 466.16, durSteps: 3, gain: 0.16 }, // Bb4
  86: { freq: 523.25, durSteps: 4, gain: 0.18, doubleOctave: true }, // C5
  90: { freq: 440.0, durSteps: 5, gain: 0.16 }, // A4
  // Bar 7 (Gm -> Bb): clash of armies
  96: { freq: 392.0, durSteps: 4, gain: 0.17, doubleOctave: true }, // G4
  100: { freq: 349.23, durSteps: 2, gain: 0.15 }, // F4
  102: { freq: 329.63, durSteps: 4, gain: 0.16 }, // E4
  106: { freq: 293.66, durSteps: 4, gain: 0.16 }, // D4
  // Bar 8 (A7): heroic turnaround
  112: { freq: 329.63, durSteps: 6, gain: 0.17, doubleOctave: true }, // E4
  118: { freq: 349.23, durSteps: 3, gain: 0.15 }, // F4
  121: { freq: 277.18, durSteps: 6, gain: 0.19, doubleOctave: true }, // C#4
};

// Strategic war-room French horn call across 32 eighth-note steps (4 bars of 4/4 at 88 BPM)
const MENU_HORN_MELODY: Record<number, MelodyNote> = {
  0: { freq: 293.66, durSteps: 3, gain: 0.13, doubleOctave: true }, // D4
  3: { freq: 220.0, durSteps: 3, gain: 0.12 }, // A3
  6: { freq: 349.23, durSteps: 4, gain: 0.13 }, // F4
  10: { freq: 329.63, durSteps: 4, gain: 0.12 }, // E4
  16: { freq: 233.08, durSteps: 3, gain: 0.12, doubleOctave: true }, // Bb3
  19: { freq: 293.66, durSteps: 3, gain: 0.12 }, // D4
  22: { freq: 261.63, durSteps: 4, gain: 0.12 }, // C4
  26: { freq: 220.0, durSteps: 5, gain: 0.13, doubleOctave: true }, // A3
};

class TacticalAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicMuted = false;
  private musicMode: MusicMode = 'none';
  private musicBus: GainNode | null = null;
  private snareBuffer: AudioBuffer | null = null;
  private crashBuffer: AudioBuffer | null = null;
  private blastBuffer: AudioBuffer | null = null;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private listenersAttached = false;
  private lastTickAt = 0;
  private lastCannonAt = 0;
  private lastBoomAt = 0;
  private lastLaserZapAt = 0;
  private voiceLang: RadioVoiceLang = 'vi';
  private radioMuted = false;
  private lastRadioAt = 0;
  private lastRadioByKind: Partial<Record<RadioBarkKind, number>> = {};
  private barkIndices: Partial<Record<RadioBarkKind, number>> = {};
  private duckTimeoutId: number | null = null;
  private radioFinishTimeoutId: number | null = null;
  private radioSessionId = 0;

  setLanguage(lang: RadioVoiceLang) {
    this.voiceLang = lang;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicMuted(musicMuted: boolean) {
    this.musicMuted = musicMuted;
    this.syncMusicPlayback();
  }

  isMusicMuted(): boolean {
    return this.musicMuted;
  }

  setRadioMuted(radioMuted: boolean) {
    this.radioMuted = radioMuted;
    if (radioMuted) {
      this.stopRadio();
    }
  }

  isRadioMuted(): boolean {
    return this.radioMuted;
  }

  private clearRadioFinishTimeout() {
    if (this.radioFinishTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.radioFinishTimeoutId);
      this.radioFinishTimeoutId = null;
    }
  }

  stopRadio() {
    this.radioSessionId += 1;
    this.clearRadioFinishTimeout();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    this.restoreMusicDuck();
  }

  setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode) {
      this.syncMusicPlayback();
      return;
    }
    this.musicMode = mode;
    this.stepIndex = 0;
    this.attachBrowserHooks();
    this.syncMusicPlayback();
  }

  private attachBrowserHooks() {
    if (this.listenersAttached || typeof window === 'undefined') return;
    this.listenersAttached = true;

    const unlock = () => {
      if (this.muted && this.musicMuted && this.radioMuted) return;
      if (!this.musicMuted && this.musicMode !== 'none') {
        const ctx = this.ensureChannelContext();
        if (ctx) {
          if (ctx.state === 'suspended') {
            ctx.resume().then(() => this.syncMusicPlayback()).catch(() => {});
          } else {
            this.syncMusicPlayback();
          }
        }
      } else if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopScheduler();
          if (this.ctx && this.musicBus) {
            try {
              this.musicBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
            } catch {
              // Ignore
            }
          }
          if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        } else {
          if (
            this.ctx &&
            this.ctx.state === 'suspended' &&
            (!this.muted || !this.musicMuted || !this.radioMuted)
          ) {
            this.ctx.resume().then(() => this.syncMusicPlayback()).catch(() => {});
          } else {
            this.syncMusicPlayback();
          }
        }
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    return this.ensureChannelContext();
  }

  private ensureChannelContext(): AudioContext | null {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && !this.musicBus) {
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-13, this.ctx.currentTime);
        compressor.knee.setValueAtTime(16, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(4.5, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

        const bus = this.ctx.createGain();
        bus.gain.setValueAtTime(0.38, this.ctx.currentTime);
        bus.connect(compressor);
        compressor.connect(this.ctx.destination);
        this.musicBus = bus;
      }
      if (this.ctx && !this.snareBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 0.2);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.55);
        }
        this.snareBuffer = buf;
      }
      if (this.ctx && !this.crashBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 0.9);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.85);
        }
        this.crashBuffer = buf;
      }
      if (this.ctx && !this.blastBuffer) {
        const len = Math.floor(this.ctx.sampleRate * 0.65);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 1.25);
          // Slight crackle texture mixed into dense explosion noise
          const crackle = Math.random() < 0.08 ? 1.35 : 0.9;
          ch[i] = Math.max(-1, Math.min(1, (Math.random() * 2 - 1) * env * crackle));
        }
        this.blastBuffer = buf;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private stopScheduler() {
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private syncMusicPlayback() {
    const shouldPlay =
      !this.musicMuted &&
      this.musicMode !== 'none' &&
      (typeof document === 'undefined' || !document.hidden);

    if (!shouldPlay) {
      this.stopScheduler();
      if (this.ctx && this.musicBus) {
        try {
          this.musicBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
        } catch {
          // Ignore
        }
      }
      return;
    }

    const ctx = this.ensureChannelContext();
    if (!ctx || !this.musicBus) return;

    const targetGain = this.musicMode === 'battle' ? 0.42 : 0.25;
    try {
      this.musicBus.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.12);
    } catch {
      // Ignore
    }

    if (ctx.state === 'suspended') {
      return;
    }

    if (this.schedulerId === null && typeof window !== 'undefined') {
      this.nextNoteTime = ctx.currentTime + 0.05;
      this.schedulerId = window.setInterval(() => {
        this.scheduleMusicLookahead();
      }, 135);
      this.scheduleMusicLookahead();
    }
  }

  private scheduleMusicLookahead() {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || ctx.state !== 'running') return;
    if (this.musicMuted || this.musicMode === 'none') {
      this.stopScheduler();
      return;
    }

    const scheduleAhead = 0.42;
    if (this.nextNoteTime < ctx.currentTime - 0.5) {
      this.nextNoteTime = ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < ctx.currentTime + scheduleAhead) {
      if (this.musicMode === 'battle') {
        const stepDur = 60 / 120 / 4; // 16th-note at 120 BPM (0.125s)
        this.scheduleBattleStep(ctx, bus, this.stepIndex, this.nextNoteTime, stepDur);
        this.stepIndex = (this.stepIndex + 1) % 128;
        this.nextNoteTime += stepDur;
      } else if (this.musicMode === 'menu') {
        const stepDur = 60 / 88 / 2; // 8th-note at 88 BPM (~0.341s)
        this.scheduleMenuStep(ctx, bus, this.stepIndex, this.nextNoteTime, stepDur);
        this.stepIndex = (this.stepIndex + 1) % 32;
        this.nextNoteTime += stepDur;
      } else {
        break;
      }
    }
  }

  private triggerTaikoKick(ctx: AudioContext, bus: GainNode, time: number, volume: number) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.14);

    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + 0.25);

    // Punchy beater attack click
    if (this.snareBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.snareBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, time);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(volume * 0.42, time);
      ng.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
      n.connect(lp);
      lp.connect(ng);
      ng.connect(bus);
      n.start(time);
      n.stop(time + 0.05);
    }
  }

  private triggerCrashCymbal(ctx: AudioContext, bus: GainNode, time: number, volume: number) {
    if (!this.crashBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.crashBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3800, time);
    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.85);
    src.connect(hp);
    hp.connect(g);
    g.connect(bus);
    src.start(time);
    src.stop(time + 0.88);
  }

  private triggerSnare(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    volume: number,
    bright = false
  ) {
    if (!this.snareBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.snareBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(bright ? 2450 : 1550, time);
    filter.Q.setValueAtTime(1.05, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(volume, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + (bright ? 0.13 : 0.095));

    src.connect(filter);
    filter.connect(g);
    g.connect(bus);
    src.start(time);
    src.stop(time + 0.14);

    if (bright) {
      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(195, time);
      body.frequency.exponentialRampToValueAtTime(92, time + 0.075);
      bg.gain.setValueAtTime(volume * 0.52, time);
      bg.gain.exponentialRampToValueAtTime(0.001, time + 0.085);
      body.connect(bg);
      bg.connect(bus);
      body.start(time);
      body.stop(time + 0.09);
    }
  }

  private triggerTimpani(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    freq: number,
    volume: number,
    decay = 0.45
  ) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.24, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.045);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.86, time + decay);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + decay);

    osc.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + decay + 0.02);
  }

  private triggerBrassNote(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    freq: number,
    duration: number,
    volume: number,
    doubleOctave = false
  ) {
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscB.type = 'sawtooth';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq, time);
    oscA.detune.setValueAtTime(-6, time);
    oscB.detune.setValueAtTime(6, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(380, time);
    filter.frequency.exponentialRampToValueAtTime(2250, time + 0.075);
    filter.frequency.exponentialRampToValueAtTime(920, time + duration);
    filter.Q.setValueAtTime(1.6, time);

    const g = ctx.createGain();
    const peak = Math.max(0.01, volume);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.04);
    g.gain.setValueAtTime(peak * 0.88, time + Math.max(0.055, duration * 0.74));
    g.gain.exponentialRampToValueAtTime(0.001, time + duration);

    oscA.connect(filter);
    oscB.connect(filter);

    let subOsc: OscillatorNode | null = null;
    if (doubleOctave) {
      subOsc = ctx.createOscillator();
      subOsc.type = 'sawtooth';
      subOsc.frequency.setValueAtTime(freq * 0.5, time);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.55, time);
      subOsc.connect(subGain);
      subGain.connect(filter);
    }

    filter.connect(g);
    g.connect(bus);

    oscA.start(time);
    oscB.start(time);
    oscA.stop(time + duration + 0.02);
    oscB.stop(time + duration + 0.02);
    if (subOsc) {
      subOsc.start(time);
      subOsc.stop(time + duration + 0.02);
    }
  }

  private triggerStringPulse(
    ctx: AudioContext,
    bus: GainNode,
    time: number,
    freq: number,
    duration: number,
    volume: number
  ) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * 2.4, time);
    filter.Q.setValueAtTime(1.05, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(bus);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private scheduleBattleStep(
    ctx: AudioContext,
    bus: GainNode,
    step: number,
    time: number,
    stepDur: number
  ) {
    const bar = Math.floor(step / 16);
    const inBar = step % 16;

    // 0. Crash cymbal accent at start of major 4-bar phrases
    if (step === 0 || step === 64) {
      this.triggerCrashCymbal(ctx, bus, time, step === 64 ? 0.14 : 0.11);
    }

    // 1. Heavy War Taiko / Bass Drum Pulse (driving heroic march)
    if (inBar === 0 || inBar === 6 || inBar === 8 || inBar === 14) {
      this.triggerTaikoKick(ctx, bus, time, inBar === 0 ? 0.38 : 0.25);
    }

    // 2. Military Snare March Cadence
    const isRollEnd = (bar === 3 || bar === 7) && inBar >= 11;
    if (isRollEnd) {
      const ramp = 0.075 + (inBar - 11) * 0.032;
      this.triggerSnare(ctx, bus, time, ramp, inBar >= 14);
    } else if (inBar === 0 || inBar === 4 || inBar === 8 || inBar === 12) {
      this.triggerSnare(ctx, bus, time, inBar % 8 === 0 ? 0.175 : 0.145, true);
    } else if (inBar === 6 || inBar === 11 || inBar === 14) {
      this.triggerSnare(ctx, bus, time, 0.075, false);
    }

    // 3. Chord Root Bass & Timpani progression (D minor epic march)
    let rootFreq = 73.42; // D2
    if (bar === 1 && inBar >= 8) rootFreq = 65.41; // C2
    else if (bar === 2) rootFreq = 58.27; // Bb1
    else if (bar === 3) rootFreq = inBar < 8 ? 49.0 : 55.0; // G1 -> A1
    else if (bar === 5) rootFreq = 87.31; // F2
    else if (bar === 6) rootFreq = inBar < 8 ? 49.0 : 58.27; // G1 -> Bb1
    else if (bar === 7) {
      rootFreq = inBar < 8 ? 55.0 : inBar < 12 ? 69.3 : 82.41; // A1 -> C#2 -> E2
    }

    // Thunderous Timpani strikes
    if (inBar === 0 || inBar === 6 || inBar === 10) {
      this.triggerTimpani(
        ctx,
        bus,
        time,
        rootFreq,
        inBar === 0 ? 0.42 : 0.27,
        inBar === 0 ? 0.5 : 0.32
      );
    }

    // Driving Low Brass/String Bass Ostinato on 8th-notes
    if (inBar % 2 === 0) {
      const ostFreq = inBar % 4 === 2 ? rootFreq * 1.5 : rootFreq;
      this.triggerStringPulse(ctx, bus, time, ostFreq * 2, stepDur * 1.5, 0.088);
    }

    // Intense upper string staccato drive on bars 4..7 + strong fifth power chord swell
    if (inBar === 0) {
      this.triggerBrassNote(ctx, bus, time, rootFreq * 2, stepDur * 14, 0.068, false);
      this.triggerBrassNote(ctx, bus, time, rootFreq * 3, stepDur * 14, 0.048, false);
    }
    if (bar >= 4 && inBar % 2 === 0) {
      const fifthFreq = rootFreq * 3;
      this.triggerStringPulse(ctx, bus, time, fifthFreq, stepDur * 1.15, 0.05);
    }

    // 4. Heroic Brass Fanfare Lead (with octave power reinforcement)
    const note = BATTLE_BRASS_MELODY[step];
    if (note) {
      this.triggerBrassNote(
        ctx,
        bus,
        time,
        note.freq,
        note.durSteps * stepDur * 0.94,
        note.gain ?? 0.16,
        note.doubleOctave
      );
    }
  }

  private scheduleMenuStep(
    ctx: AudioContext,
    bus: GainNode,
    step: number,
    time: number,
    stepDur: number
  ) {
    const bar = Math.floor(step / 8);
    const inBar = step % 8;

    const roots = [73.42, 58.27, 49.0, 55.0]; // Dm -> Bb -> Gm -> A
    const rootFreq = roots[bar % roots.length];

    // Deep war-room drum & timpani heartbeat
    if (inBar === 0 || inBar === 6) {
      this.triggerTaikoKick(ctx, bus, time, inBar === 0 ? 0.28 : 0.16);
      this.triggerTimpani(ctx, bus, time, rootFreq, inBar === 0 ? 0.32 : 0.18, 0.58);
    }

    // Military snare march brush
    if (inBar === 2 || inBar === 4 || (bar === 3 && inBar >= 6)) {
      this.triggerSnare(ctx, bus, time, inBar === 4 ? 0.065 : 0.04, inBar === 4);
    }

    // Rich dark low-brass power chord pad every bar (root + fifth + third)
    if (inBar === 0) {
      const thirds = [174.61, 146.83, 116.54, 138.59]; // F3, D3, Bb2, C#3
      this.triggerBrassNote(ctx, bus, time, rootFreq * 2, stepDur * 7.6, 0.072, true);
      this.triggerBrassNote(ctx, bus, time, rootFreq * 3, stepDur * 7.6, 0.042, false);
      this.triggerBrassNote(ctx, bus, time, thirds[bar % thirds.length], stepDur * 7.6, 0.05, false);
    }

    // Noble French Horn call
    const horn = MENU_HORN_MELODY[step];
    if (horn) {
      this.triggerBrassNote(
        ctx,
        bus,
        time,
        horn.freq,
        horn.durSteps * stepDur * 0.95,
        horn.gain ?? 0.12,
        horn.doubleOctave
      );
    }
  }

  // --- Weapon & Combat SFX ---

  // Tactical Airstrike whistling bomb drop
  playAirstrikeDrop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Radio trigger chirp
    const chirp = ctx.createOscillator();
    const cg = ctx.createGain();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(1480, now);
    chirp.frequency.setValueAtTime(1860, now + 0.04);
    cg.gain.setValueAtTime(0.06, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    chirp.connect(cg);
    cg.connect(ctx.destination);
    chirp.start(now);
    chirp.stop(now + 0.1);

    // Classic falling bomb whistle sweep
    for (let i = 0; i < 2; i++) {
      const t = now + 0.05 + i * 0.12;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180 - i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.42);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.095, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    }
  }

  // Heavy bomb / mine explosion (deep chest punch + shrapnel crackle + sub rumble)
  playBombExplosion(heavy = true) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastBoomAt < (heavy ? 0.08 : 0.14)) return;
    this.lastBoomAt = now;

    // 1. Sharp mine/detonator snap
    const snap = ctx.createOscillator();
    const sg = ctx.createGain();
    snap.type = 'sawtooth';
    snap.frequency.setValueAtTime(heavy ? 320 : 240, now);
    snap.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.14 : 0.1));
    sg.gain.setValueAtTime(heavy ? 0.24 : 0.16, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.16 : 0.11));
    snap.connect(sg);
    sg.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.17);

    // 2. Deep chest-thumping shockwave sub-boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(heavy ? 125 : 105, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + (heavy ? 0.48 : 0.34));
    subGain.gain.setValueAtTime(heavy ? 0.3 : 0.2, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.52 : 0.36));
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.54);

    // 3. Roaring filtered explosion & shrapnel debris tail
    const buffer =
      this.blastBuffer ??
      (() => {
        const len = Math.floor(ctx.sampleRate * 0.65);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.25);
        }
        return buf;
      })();

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 1450 : 920, now);
    lp.frequency.exponentialRampToValueAtTime(95, now + (heavy ? 0.55 : 0.36));

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.26 : 0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.6 : 0.38));

    noise.connect(lp);
    lp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + (heavy ? 0.62 : 0.4));
  }

  // Orbital Laser Strike: high-energy plasma beam sweep + sizzling ground detonation
  playOrbitalLaser() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Dual sweeping plasma beam oscillators
    const beamA = ctx.createOscillator();
    const beamB = ctx.createOscillator();
    beamA.type = 'sawtooth';
    beamB.type = 'square';
    beamA.frequency.setValueAtTime(1950, now);
    beamA.frequency.exponentialRampToValueAtTime(135, now + 0.52);
    beamB.frequency.setValueAtTime(980, now);
    beamB.frequency.exponentialRampToValueAtTime(68, now + 0.54);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.52);
    bp.Q.setValueAtTime(2.4, now);

    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.001, now);
    bg.gain.linearRampToValueAtTime(0.22, now + 0.025);
    bg.gain.setValueAtTime(0.18, now + 0.24);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    beamA.connect(bp);
    beamB.connect(bp);
    bp.connect(bg);
    bg.connect(ctx.destination);
    beamA.start(now);
    beamB.start(now);
    beamA.stop(now + 0.6);
    beamB.stop(now + 0.6);

    // 2. High-voltage laser sizzle noise
    if (this.crashBuffer) {
      const sizzle = ctx.createBufferSource();
      sizzle.buffer = this.crashBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3600, now);
      hp.frequency.exponentialRampToValueAtTime(950, now + 0.48);
      hp.Q.setValueAtTime(1.5, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.14, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      sizzle.connect(hp);
      hp.connect(sg);
      sg.connect(ctx.destination);
      sizzle.start(now);
      sizzle.stop(now + 0.52);
    }

    // 3. Heavy ground impact boom
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now + 0.03);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.48);
    subG.gain.setValueAtTime(0.26, now + 0.03);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    sub.connect(subG);
    subG.connect(ctx.destination);
    sub.start(now + 0.03);
    sub.stop(now + 0.52);
  }

  // Laser Prism Turret crisp pew
  playLaserZap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastLaserZapAt < 0.095) return;
    this.lastLaserZapAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1520 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.085);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(1.8, now);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  // EMP Freeze Pulse: electromagnetic discharge drop + crisp electric snap
  playEmpBlast() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Electric discharge sweep down
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.42);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2800, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 0.42);
    lp.Q.setValueAtTime(4.5, now);

    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);

    // High-frequency static snap
    if (this.snareBuffer) {
      const zap = ctx.createBufferSource();
      zap.buffer = this.snareBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2600, now);
      const zg = ctx.createGain();
      zg.gain.setValueAtTime(0.14, now);
      zg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      zap.connect(hp);
      hp.connect(zg);
      zg.connect(ctx.destination);
      zap.start(now);
      zap.stop(now + 0.15);
    }
  }

  // Paratroop Drop: transport swoosh + triple chute snap + war reinforcement chime
  playParatroopDeploy() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.snareBuffer) {
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.065;
        const n = ctx.createBufferSource();
        n.buffer = this.snareBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(900 + i * 320, t);
        bp.Q.setValueAtTime(1.4, t);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.095, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        n.connect(bp);
        bp.connect(ng);
        ng.connect(ctx.destination);
        n.start(t);
        n.stop(t + 0.1);
      }
    }

    const notes = [392.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  // Proximity Minefield: sharp metallic arming latch & confirmation ping
  playMinePlant() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(340 + i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.045);
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    }

    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1120, now + 0.18);
    pg.gain.setValueAtTime(0.06, now + 0.18);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    ping.connect(pg);
    pg.connect(ctx.destination);
    ping.start(now + 0.18);
    ping.stop(now + 0.35);
  }

  // War Cry & Iron Shield: rallying brass horn call + metallic shield shimmer
  playWarHorn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination as unknown as GainNode;

    this.triggerBrassNote(ctx, out, now, 293.66, 0.16, 0.14, true); // D4
    this.triggerBrassNote(ctx, out, now + 0.13, 440.0, 0.42, 0.17, true); // A4
    this.triggerBrassNote(ctx, out, now + 0.13, 587.33, 0.42, 0.11, false); // D5

    const shimmer = ctx.createOscillator();
    const sg = ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(880, now + 0.08);
    shimmer.frequency.exponentialRampToValueAtTime(1320, now + 0.38);
    sg.gain.setValueAtTime(0.06, now + 0.08);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    shimmer.connect(sg);
    sg.connect(ctx.destination);
    shimmer.start(now + 0.08);
    shimmer.stop(now + 0.44);
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playSelect() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.06);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playChainLink(step: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const semitones = Math.min(step, 8);
    const baseFreq = 440 * Math.pow(2, semitones / 12);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.06);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playDispatch(unitCount: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const weight = Math.min(1, unitCount / 40);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900 + weight * 600, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.14);

    osc.frequency.setValueAtTime(240 + weight * 70, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.13);

    gain.gain.setValueAtTime(0.055 + weight * 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playSkirmishTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastTickAt < 0.055) return;
    this.lastTickAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(760 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);
    gain.gain.setValueAtTime(0.018, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  playArtilleryFire() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCannonAt < 0.14) return;
    this.lastCannonAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.Q.setValueAtTime(0.9, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.1, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.15);
  }

  playArtilleryImpact() {
    this.playBombExplosion(false);
  }

  playCapture(isPlayer: boolean, heavy: boolean, combo = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    const punch = ctx.createOscillator();
    const punchGain = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(heavy ? 150 : 185, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.25 : 0.15));
    punchGain.gain.setValueAtTime(heavy ? 0.19 : 0.12, now);
    punchGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.27 : 0.17));
    punch.connect(punchGain);
    punchGain.connect(out);
    punch.start(now);
    punch.stop(now + 0.28);

    // Metallic armor gate slam on heavy fortress capture
    if (heavy && this.snareBuffer) {
      const crunch = ctx.createBufferSource();
      crunch.buffer = this.snareBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, now);
      bp.Q.value = 1.2;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.14, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      crunch.connect(bp);
      bp.connect(cg);
      cg.connect(out);
      crunch.start(now);
      crunch.stop(now + 0.17);
    }

    const notes = isPlayer
      ? heavy || combo >= 2
        ? [523.25, 659.25, 783.99, 1046.5]
        : [523.25, 659.25, 783.99]
      : [311.13, 246.94, 196.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isPlayer ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.052;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(isPlayer ? 0.075 : 0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.22);
    });

    // Tactical radio capture confirmation squelch tail
    if (isPlayer) {
      this.playRadioSquelch(false, 0.14);
    }
  }

  playUpgrade() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    // 1. Rapid military timpani + snare crescendo leading into triumph crash
    this.triggerSnare(ctx, out as unknown as GainNode, now, 0.14, true);
    this.triggerSnare(ctx, out as unknown as GainNode, now + 0.11, 0.17, false);
    this.triggerSnare(ctx, out as unknown as GainNode, now + 0.22, 0.22, true);
    this.triggerTimpani(ctx, out as unknown as GainNode, now + 0.0, 98.0, 0.24, 0.24);
    this.triggerTimpani(ctx, out as unknown as GainNode, now + 0.14, 110.0, 0.26, 0.24);
    this.triggerTimpani(ctx, out as unknown as GainNode, now + 0.3, 98.0, 0.42, 0.72);
    this.triggerTaikoKick(ctx, out as unknown as GainNode, now + 0.3, 0.36);
    this.triggerCrashCymbal(ctx, out as unknown as GainNode, now + 0.3, 0.24);

    // 2. Heroic G-Major Brass Trumpet Fanfare: D4 -> G4 -> B4 -> D5 -> G5!
    const fanfare: { freq: number; at: number; dur: number; vol: number; oct?: boolean }[] = [
      { freq: 293.66, at: 0.0, dur: 0.13, vol: 0.15 }, // D4
      { freq: 392.0, at: 0.14, dur: 0.14, vol: 0.17 }, // G4
      { freq: 493.88, at: 0.3, dur: 0.16, vol: 0.18, oct: true }, // B4
      { freq: 587.33, at: 0.48, dur: 0.22, vol: 0.19, oct: true }, // D5
      { freq: 493.88, at: 0.72, dur: 0.14, vol: 0.16 }, // B4
      { freq: 587.33, at: 0.88, dur: 0.2, vol: 0.18, oct: true }, // D5
      { freq: 783.99, at: 1.1, dur: 1.35, vol: 0.22, oct: true }, // G5 heroic hold!
    ];
    for (const n of fanfare) {
      this.triggerBrassNote(
        ctx,
        out as unknown as GainNode,
        now + n.at,
        n.freq,
        n.dur,
        n.vol,
        Boolean(n.oct)
      );
    }

    // 3. Full Orchestral Victory Chord sustaining underneath final G5
    const finalChord = [196.0, 293.66, 392.0, 493.88]; // G3, D4, G4, B4
    for (const freq of finalChord) {
      this.triggerBrassNote(
        ctx,
        out as unknown as GainNode,
        now + 1.1,
        freq,
        1.38,
        0.095,
        freq === 196.0
      );
    }
    this.triggerCrashCymbal(ctx, out as unknown as GainNode, now + 1.1, 0.2);
    this.triggerTimpani(ctx, out as unknown as GainNode, now + 1.1, 98.0, 0.36, 0.85);

    // 4. Shimmering triumph bell sparkles
    const sparkles = [783.99, 987.77, 1174.66, 1567.98];
    sparkles.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + 1.12 + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.88);
    });
  }

  playThreeStarCampaignFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-12, now);
    comp.knee.setValueAtTime(14, now);
    comp.ratio.setValueAtTime(4, now);
    comp.attack.setValueAtTime(0.004, now);
    comp.release.setValueAtTime(0.18, now);

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.92, now);
    bus.connect(comp);
    comp.connect(ctx.destination);

    // 1. Staggered 3-Star Pop Chimes + crisp confetti pop transients synced to CSS star bounces (110ms, 240ms, 370ms)
    const starChimes = [
      { freq: 987.77, fifth: 1479.98, at: 0.11, vol: 0.085 }, // Star 1: B5 + F#6
      { freq: 1174.66, fifth: 1760.0, at: 0.24, vol: 0.095 }, // Star 2: D6 + A6
      { freq: 1567.98, fifth: 2349.32, at: 0.37, vol: 0.115 }, // Star 3: G6 + D7 crown chime
    ];
    for (const chime of starChimes) {
      const t = now + chime.at;

      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(chime.freq, t);
      bodyGain.gain.setValueAtTime(0.001, t);
      bodyGain.gain.linearRampToValueAtTime(chime.vol, t + 0.01);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.56);
      body.connect(bodyGain);
      bodyGain.connect(bus);
      body.start(t);
      body.stop(t + 0.58);

      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(chime.fifth, t);
      shimmerGain.gain.setValueAtTime(0.001, t);
      shimmerGain.gain.linearRampToValueAtTime(chime.vol * 0.48, t + 0.012);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(bus);
      shimmer.start(t);
      shimmer.stop(t + 0.47);

      // Festive confetti pop crackle
      const pop = ctx.createBufferSource();
      pop.buffer = this.createNoiseBuffer(ctx, 0.07);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(2900, t);
      hp.Q.value = 1.6;
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.055, t);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      pop.connect(hp);
      hp.connect(pg);
      pg.connect(bus);
      pop.start(t);
      pop.stop(t + 0.07);
    }

    // 2. Celebratory Snare Roll & Timpani Flourish into Royal 3-Star Brass Coda (1.26s -> 1.44s)
    this.triggerSnare(ctx, bus, now + 1.26, 0.095, false);
    this.triggerSnare(ctx, bus, now + 1.32, 0.115, true);
    this.triggerSnare(ctx, bus, now + 1.38, 0.14, false);
    this.triggerSnare(ctx, bus, now + 1.44, 0.18, true);
    this.triggerTimpani(ctx, bus, now + 1.44, 98.0, 0.3, 0.72);
    this.triggerCrashCymbal(ctx, bus, now + 1.44, 0.17);

    // 3. Triumphant G-Major Royal Brass Coda: D5 -> G5 -> A5 -> B5 -> D6!
    const royalFanfare: { freq: number; at: number; dur: number; vol: number; oct?: boolean }[] = [
      { freq: 587.33, at: 1.44, dur: 0.14, vol: 0.12 }, // D5
      { freq: 783.99, at: 1.59, dur: 0.14, vol: 0.13 }, // G5
      { freq: 880.0, at: 1.75, dur: 0.14, vol: 0.13 }, // A5
      { freq: 987.77, at: 1.91, dur: 0.22, vol: 0.14, oct: true }, // B5
      { freq: 1174.66, at: 2.15, dur: 1.12, vol: 0.15, oct: true }, // D6 soaring climax
    ];
    for (const n of royalFanfare) {
      this.triggerBrassNote(ctx, bus, now + n.at, n.freq, n.dur, n.vol, Boolean(n.oct));
    }

    // 4. Sustaining Golden G-Major Royal Chord underneath D6 climax
    const royalChord = [196.0, 392.0, 493.88, 783.99]; // G3, G4, B4, G5
    for (const freq of royalChord) {
      this.triggerBrassNote(ctx, bus, now + 2.15, freq, 1.15, 0.072, freq === 196.0);
    }
    this.triggerTimpani(ctx, bus, now + 2.15, 98.0, 0.34, 0.9);
    this.triggerCrashCymbal(ctx, bus, now + 2.15, 0.19);

    // 5. Shimmering Golden Carillon Arpeggio Crown
    const carillon = [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2349.32];
    carillon.forEach((freq, idx) => {
      const t = now + 2.16 + idx * 0.068;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.06, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  playDefeat() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    // 1. Heavy battlefield defeat thud + muffled snare hit
    this.triggerTaikoKick(ctx, out as unknown as GainNode, now, 0.36);
    this.triggerTimpani(ctx, out as unknown as GainNode, now, 73.42, 0.36, 0.75);
    this.triggerSnare(ctx, out as unknown as GainNode, now + 0.02, 0.12, false);

    // 2. Somber descending D-minor low brass lament: F4 -> E4 -> D4 -> Bb3 -> A3
    const lament: { freq: number; at: number; dur: number; vol: number }[] = [
      { freq: 349.23, at: 0.05, dur: 0.32, vol: 0.14 }, // F4
      { freq: 329.63, at: 0.4, dur: 0.32, vol: 0.14 }, // E4
      { freq: 293.66, at: 0.75, dur: 0.36, vol: 0.15 }, // D4
      { freq: 233.08, at: 1.14, dur: 0.42, vol: 0.15 }, // Bb3
      { freq: 220.0, at: 1.58, dur: 1.15, vol: 0.17 }, // A3 -> final fall
    ];
    for (const n of lament) {
      this.triggerBrassNote(ctx, out as unknown as GainNode, now + n.at, n.freq, n.dur, n.vol, true);
    }

    // 3. Final tragic D-minor low chord + distant tolling war bell
    const darkChord = [73.42, 110.0, 146.83, 174.61]; // D2, A2, D3, F3
    for (const freq of darkChord) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + 1.58);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 2.7);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(620, now + 1.58);
      filter.frequency.exponentialRampToValueAtTime(170, now + 2.7);
      gain.gain.setValueAtTime(0.001, now + 1.58);
      gain.gain.linearRampToValueAtTime(0.08, now + 1.66);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.72);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(now + 1.58);
      osc.stop(now + 2.75);
    }

    // Tolling bell overtones
    [293.66, 440.0].forEach((freq, idx) => {
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(freq, now + 1.58);
      bg.gain.setValueAtTime(idx === 0 ? 0.09 : 0.045, now + 1.58);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 2.65);
      bell.connect(bg);
      bg.connect(out);
      bell.start(now + 1.58);
      bell.stop(now + 2.68);
    });
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  playAirliftTakeoff() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    // Turboprop spool-up
    const prop = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    prop.type = 'sawtooth';
    prop.frequency.setValueAtTime(74, now);
    prop.frequency.exponentialRampToValueAtTime(126, now + 0.34);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    prop.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    prop.start(now);
    prop.stop(now + 0.44);

    // Propeller air whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.36);
    const bp = ctx.createBiquadFilter();
    const ng = ctx.createGain();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.Q.value = 1.6;
    ng.gain.setValueAtTime(0.055, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    noise.start(now);
    noise.stop(now + 0.38);
  }

  playJetFlyby() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    // Doppler jet turbine sweep
    const jet = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    jet.type = 'sawtooth';
    jet.frequency.setValueAtTime(640, now);
    jet.frequency.exponentialRampToValueAtTime(210, now + 0.42);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.42);
    filter.Q.value = 1.4;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    jet.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    jet.start(now);
    jet.stop(now + 0.46);

    // Afterburner rush
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.44);
    const hp = ctx.createBiquadFilter();
    const ng = ctx.createGain();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1650, now);
    hp.frequency.exponentialRampToValueAtTime(520, now + 0.44);
    hp.Q.value = 0.9;
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.09, now + 0.09);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(out);
    noise.start(now);
    noise.stop(now + 0.46);
  }

  playAntiAirFire() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.055);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.065);
    }
  }

  playCrateDrop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    [523.25, 659.25].forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  playCratePickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    [587.33, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  // Major multi-base / heavy-wave charge SFX: snare roll + war bugle blast + bass impact
  playMajorAssault(unitCount: number, sourceCount: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination as unknown as GainNode;
    const weight = Math.min(1, unitCount / 55 + Math.max(0, sourceCount - 1) * 0.18);

    // 1. Tactical radio squelch + crisp military snare double-tap
    this.playRadioSquelch(true, 0);
    this.triggerTaikoKick(ctx, out, now + 0.02, 0.24 + weight * 0.1);
    this.triggerSnare(ctx, out, now + 0.03, 0.14, false);
    this.triggerSnare(ctx, out, now + 0.11, 0.18, true);

    // 2. Short urgent assault bugle triad (D4 -> F4 -> A4)
    this.triggerBrassNote(ctx, out, now + 0.02, 293.66, 0.1, 0.11, false);
    this.triggerBrassNote(ctx, out, now + 0.11, 349.23, 0.1, 0.12, false);
    this.triggerBrassNote(ctx, out, now + 0.2, 440.0, 0.28, 0.14 + weight * 0.04, true);
  }

  // Sharp mechanical cadence click + command whistle on formation switch
  playFormationSwitch() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    [540, 760].forEach((freq, idx) => {
      const t = now + idx * 0.042;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  // Tactical field-radio waypoint confirmation on Rally line link
  playRallyOrder() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    [940, 1420].forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  // Incoming hostile strike radar double-ping
  playEnemyWarningPing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = ctx.destination;

    [780, 560].forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  // Walkie-talkie PTT squelch open/close burst + Roger chirp
  private playRadioSquelch(open: boolean, delaySec = 0) {
    if (this.radioMuted) return;
    const ctx = this.ensureChannelContext();
    if (!ctx) return;
    const t = ctx.currentTime + delaySec;
    const out = ctx.destination;

    // Bandpass radio static burst
    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = this.createNoiseBuffer(ctx, open ? 0.07 : 0.09);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(open ? 1950 : 1450, t);
    bp.Q.value = 1.8;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(open ? 0.075 : 0.06, t + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.065 : 0.085));
    staticSrc.connect(bp);
    bp.connect(sg);
    sg.connect(out);
    staticSrc.start(t);
    staticSrc.stop(t + 0.095);

    // High telemetry Roger chirp
    const chirp = ctx.createOscillator();
    const cg = ctx.createGain();
    chirp.type = 'sine';
    chirp.frequency.setValueAtTime(open ? 1820 : 1480, t);
    chirp.frequency.setValueAtTime(open ? 2160 : 1120, t + 0.025);
    cg.gain.setValueAtTime(0.045, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    chirp.connect(cg);
    cg.connect(out);
    chirp.start(t);
    chirp.stop(t + 0.065);
  }

  // Procedural formant-vocoder fallback if SpeechSynthesis voices are unavailable
  private playSynthRadioVoice(kind: RadioBarkKind) {
    if (this.radioMuted) return;
    const ctx = this.ensureChannelContext();
    if (!ctx) return;
    const now = ctx.currentTime + 0.06;
    const out = ctx.destination;
    const pattern =
      kind === 'node_lost'
        ? [175, 160, 145]
        : kind === 'capture_heavy' || kind === 'victory'
          ? [165, 190, 210, 235]
          : [160, 175, 195, 180];

    pattern.forEach((pitch, i) => {
      const t = now + i * 0.115;
      const dur = 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.linearRampToValueAtTime(pitch * (i === pattern.length - 1 ? 0.92 : 1.06), t + dur);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 + (i % 2) * 520, t);
      bp.Q.value = 3.2;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);

      osc.connect(bp);
      bp.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    });
    this.playRadioSquelch(false, 0.06 + pattern.length * 0.115);
  }

  private duckMusicForRadio(durationMs = 1750) {
    if (!this.ctx || !this.musicBus || this.musicMuted || this.musicMode === 'none') {
      return;
    }
    try {
      const normalGain = this.musicMode === 'battle' ? 0.42 : 0.25;
      this.musicBus.gain.setTargetAtTime(normalGain * 0.42, this.ctx.currentTime, 0.05);
      if (this.duckTimeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(this.duckTimeoutId);
      }
      if (typeof window !== 'undefined') {
        this.duckTimeoutId = window.setTimeout(() => {
          this.restoreMusicDuck();
        }, durationMs);
      }
    } catch {
      // Ignore
    }
  }

  private restoreMusicDuck() {
    if (this.duckTimeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.duckTimeoutId);
      this.duckTimeoutId = null;
    }
    if (!this.ctx || !this.musicBus || this.musicMuted || this.musicMode === 'none') {
      return;
    }
    try {
      const target = this.musicMode === 'battle' ? 0.42 : 0.25;
      this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.14);
    } catch {
      // Ignore
    }
  }

  playRadioBark(kind: RadioBarkKind) {
    if (this.radioMuted) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const nowMs = Date.now();
    const minGlobalGap = kind === 'victory' || kind === 'node_lost' ? 2100 : 3200;
    const minSameKindGap = kind === 'victory' ? 4000 : 5800;
    if (nowMs - this.lastRadioAt < minGlobalGap) return;
    const prevKindAt = this.lastRadioByKind[kind] ?? 0;
    if (nowMs - prevKindAt < minSameKindGap) return;

    this.lastRadioAt = nowMs;
    this.lastRadioByKind[kind] = nowMs;
    const sessionId = ++this.radioSessionId;
    this.clearRadioFinishTimeout();

    const cursor = this.barkIndices[kind] ?? 0;
    this.barkIndices[kind] = cursor + 1;

    // 1. Immediate walkie-talkie PTT squelch + subtle music duck
    this.playRadioSquelch(true, 0);
    this.duckMusicForRadio(1850);

    // 2. Spoken army radio voice via browser SpeechSynthesis (with clean fallback)
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    ) {
      try {
        const synth = window.speechSynthesis;
        const voices = synth.getVoices ? synth.getVoices() : [];
        let chosenLang: RadioVoiceLang = this.voiceLang;
        let matchedVoice: SpeechSynthesisVoice | undefined;

        if (voices.length > 0) {
          const wantPrefix = chosenLang === 'vi' ? 'vi' : 'en';
          matchedVoice =
            voices.find((v) => v.lang.toLowerCase().startsWith(wantPrefix)) ??
            voices.find((v) => v.lang.toLowerCase().includes(wantPrefix));
          if (!matchedVoice && chosenLang === 'vi') {
            const enVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
            if (enVoice) {
              chosenLang = 'en';
              matchedVoice = enVoice;
            }
          }
        }

        const pool = RADIO_BARKS[chosenLang][kind];
        const line = pool[cursor % pool.length];

        if (voices.length === 0 && !('onvoiceschanged' in synth)) {
          this.playSynthRadioVoice(kind);
          return;
        }

        synth.cancel();
        if (typeof synth.resume === 'function') {
          synth.resume();
        }
        const utter = new SpeechSynthesisUtterance(line);
        utter.lang = chosenLang === 'vi' ? 'vi-VN' : 'en-US';
        if (matchedVoice) {
          utter.voice = matchedVoice;
        }
        utter.pitch = 0.86;
        utter.rate = chosenLang === 'vi' ? 1.12 : 1.15;
        utter.volume = 0.78;

        let finished = false;
        const finishRadio = () => {
          if (finished) return;
          finished = true;
          this.clearRadioFinishTimeout();
          if (sessionId !== this.radioSessionId || this.radioMuted) {
            this.restoreMusicDuck();
            return;
          }
          this.playRadioSquelch(false, 0);
          this.restoreMusicDuck();
        };
        utter.onend = finishRadio;
        utter.onerror = () => {
          if (!finished) {
            finished = true;
            this.clearRadioFinishTimeout();
            if (sessionId === this.radioSessionId && !this.radioMuted) {
              this.playSynthRadioVoice(kind);
            }
            this.restoreMusicDuck();
          }
        };
        if (typeof window !== 'undefined') {
          this.radioFinishTimeoutId = window.setTimeout(finishRadio, 2400);
        }
        synth.speak(utter);
        return;
      } catch {
        // Fall through to synthesized radio cadence
      }
    }

    this.playSynthRadioVoice(kind);
  }
}

export const audio = new TacticalAudio();
