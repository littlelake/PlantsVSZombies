// 使用 WebAudio 合成的音效与背景音乐（不依赖任何版权素材）

type SfxName =
  | 'click' | 'plant' | 'shoot' | 'hit' | 'metal' | 'sun' | 'explode' | 'chomp'
  | 'groan' | 'mower' | 'siren' | 'win' | 'lose' | 'pick' | 'deny' | 'shovel' | 'bite' | 'freeze' | 'reward';

class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  sfxVolume = 0.7;
  musicVolume = 0.35;
  private musicOn = false;
  private musicTimer = 0;
  private musicStep = 0;
  private musicMode: 'menu' | 'battle' = 'menu';
  private lastPlay: Record<string, number> = {};

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain();
    this.musicGain.connect(this.master);
    this.applyVolumes();
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.musicOn) this.scheduleMusic();
  }

  setVolumes(sfx: number, music: number): void {
    this.sfxVolume = sfx;
    this.musicVolume = music;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxVolume;
    if (this.musicGain) this.musicGain.gain.value = this.musicVolume * 0.5;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0, dest?: AudioNode): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest ?? this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, vol: number, filterFreq: number, delay = 0, type: BiquadFilterType = 'lowpass'): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  play(name: SfxName): void {
    if (!this.ctx) return;
    // 同类音效节流，避免大量叠加爆音
    const now = this.ctx.currentTime;
    const minGap = name === 'shoot' || name === 'hit' || name === 'bite' ? 0.05 : 0.02;
    if (now - (this.lastPlay[name] ?? 0) < minGap) return;
    this.lastPlay[name] = now;
    switch (name) {
      case 'click': this.tone(660, 0.08, 'square', 0.15, 880); break;
      case 'pick': this.tone(520, 0.08, 'triangle', 0.25, 700); break;
      case 'deny': this.tone(180, 0.15, 'square', 0.15, 120); break;
      case 'plant': this.noise(0.18, 0.5, 600); this.tone(140, 0.15, 'sine', 0.4, 70); break;
      case 'shovel': this.noise(0.25, 0.4, 1200); break;
      case 'shoot': this.tone(300, 0.07, 'sine', 0.25, 600); break;
      case 'hit': this.noise(0.08, 0.35, 1800); this.tone(200, 0.06, 'sine', 0.2, 120); break;
      case 'metal': this.tone(1200, 0.12, 'square', 0.08, 900); this.tone(1800, 0.1, 'triangle', 0.1); break;
      case 'freeze': this.tone(1500, 0.15, 'triangle', 0.08, 2200); break;
      case 'bite': this.noise(0.06, 0.25, 900); break;
      case 'sun':
        this.tone(880, 0.1, 'sine', 0.2);
        this.tone(1320, 0.18, 'sine', 0.18, undefined, 0.07);
        break;
      case 'explode':
        this.noise(0.9, 0.9, 400);
        this.tone(90, 0.7, 'sine', 0.6, 30);
        break;
      case 'chomp':
        this.noise(0.12, 0.5, 700);
        this.noise(0.12, 0.4, 700, 0.18);
        break;
      case 'groan': {
        const base = 90 + Math.random() * 40;
        this.tone(base, 0.8, 'sawtooth', 0.06, base * 0.7);
        this.tone(base * 1.5, 0.7, 'sawtooth', 0.03, base);
        break;
      }
      case 'mower':
        this.tone(70, 1.0, 'sawtooth', 0.15, 90);
        this.noise(1.0, 0.2, 300);
        break;
      case 'siren':
        for (let i = 0; i < 3; i++) {
          this.tone(500, 0.35, 'sawtooth', 0.08, 800, i * 0.4);
        }
        break;
      case 'reward':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.2, undefined, i * 0.1));
        break;
      case 'win':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.22, undefined, i * 0.14));
        break;
      case 'lose':
        [392, 370, 349, 262].forEach((f, i) => this.tone(f, 0.5, 'sawtooth', 0.12, undefined, i * 0.35));
        break;
    }
  }

  // ---------------- 背景音乐（简单的步进音序器） ----------------
  startMusic(mode: 'menu' | 'battle'): void {
    if (this.musicOn && this.musicMode === mode) return;
    this.musicMode = mode;
    this.musicStep = 0;
    if (!this.musicOn) {
      this.musicOn = true;
      this.scheduleMusic();
    }
  }

  stopMusic(): void {
    this.musicOn = false;
    if (this.musicTimer) window.clearTimeout(this.musicTimer);
    this.musicTimer = 0;
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.musicOn) return;
    if (this.musicTimer) window.clearTimeout(this.musicTimer);
    const menuMelody = [
      72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 69, 0, 67, 0, 0, 0,
      69, 0, 72, 0, 74, 0, 72, 69, 67, 0, 64, 0, 67, 0, 0, 0,
    ];
    const battleMelody = [
      64, 0, 67, 64, 0, 62, 60, 0, 62, 0, 64, 0, 67, 0, 69, 0,
      67, 0, 64, 62, 0, 60, 57, 0, 60, 0, 62, 0, 60, 0, 0, 0,
    ];
    const menuBass = [48, 48, 43, 43, 45, 45, 43, 43];
    const battleBass = [45, 45, 41, 41, 43, 43, 40, 40];
    const melody = this.musicMode === 'menu' ? menuMelody : battleMelody;
    const bass = this.musicMode === 'menu' ? menuBass : battleBass;
    const stepDur = this.musicMode === 'menu' ? 0.24 : 0.2;
    const s = this.musicStep % melody.length;
    const m = melody[s];
    const toHz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
    if (m && this.musicGain) this.tone(toHz(m), stepDur * 1.6, 'triangle', 0.18, undefined, 0, this.musicGain);
    if (s % 4 === 0 && this.musicGain) {
      const b = bass[(s / 4) % bass.length];
      this.tone(toHz(b), stepDur * 3.5, 'sine', 0.25, undefined, 0, this.musicGain);
    }
    this.musicStep++;
    this.musicTimer = window.setTimeout(() => this.scheduleMusic(), stepDur * 1000);
  }
}

export const audio = new AudioManager();
