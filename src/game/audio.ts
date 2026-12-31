import type {AttackBehavior, SpecialBehavior} from './characters';

class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playAttack(behavior: AttackBehavior, volumeScale = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.14 * volumeScale;

    switch (behavior) {
      case 'tennis_smash': {
        // Crisp tennis racket THWACK!
        this.tone(ctx, 'triangle', 290, 95, 0.11, vol * 1.4, now);
        this.noiseBurst(ctx, 0.06, 1800, vol * 0.9, now);
        break;
      }
      case 'siren_pulse': {
        // Chirpy police strobe pulse
        this.tone(ctx, 'square', 680, 960, 0.09, vol * 0.7, now);
        break;
      }
      case 'venom_dart': {
        // Acid hiss + zip
        this.tone(ctx, 'sawtooth', 740, 260, 0.12, vol * 0.75, now);
        this.noiseBurst(ctx, 0.08, 3200, vol * 0.5, now);
        break;
      }
      case 'spit_glob': {
        // Bubbly camel spit pop
        this.tone(ctx, 'sine', 240, 520, 0.1, vol * 1.2, now);
        this.tone(ctx, 'triangle', 460, 170, 0.08, vol * 0.9, now + 0.04);
        break;
      }
      case 'spore_lob': {
        // Soft bouncy mushroom poof
        this.tone(ctx, 'sine', 330, 160, 0.14, vol * 1.1, now);
        this.noiseBurst(ctx, 0.09, 900, vol * 0.6, now);
        break;
      }
      case 'maple_shuriken': {
        // Crisp slicing whoosh
        this.tone(ctx, 'triangle', 880, 420, 0.09, vol * 0.85, now);
        this.noiseBurst(ctx, 0.07, 2600, vol * 0.55, now);
        break;
      }
      case 'shell_ricochet': {
        // Clacky armored disc zip
        this.tone(ctx, 'square', 520, 240, 0.08, vol * 0.75, now);
        break;
      }
      case 'seismic_slab': {
        // Deep rhino stomp boom
        this.tone(ctx, 'sawtooth', 145, 52, 0.19, vol * 1.35, now);
        this.noiseBurst(ctx, 0.11, 520, vol * 0.9, now);
        break;
      }
      case 'sonar_pierce': {
        // Bright dolphin sonar ping
        this.tone(ctx, 'sine', 1120, 620, 0.13, vol * 0.95, now);
        break;
      }
      case 'pebble_gatling': {
        // Tight slingshot snap
        this.tone(ctx, 'triangle', 620, 290, 0.055, vol * 0.75, now);
        break;
      }
      case 'needle_spread': {
        // Pufferfish puff + sharp dart zip
        this.tone(ctx, 'sine', 380, 680, 0.08, vol * 0.95, now);
        this.noiseBurst(ctx, 0.06, 2800, vol * 0.6, now);
        break;
      }
    }
  }

  public playSpecial(behavior: SpecialBehavior) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = 0.2;

    if (behavior === 'siren_flash') {
      this.tone(ctx, 'square', 660, 990, 0.12, vol * 0.65, now);
      this.tone(ctx, 'square', 990, 660, 0.12, vol * 0.65, now + 0.12);
      return;
    }
    if (behavior === 'mega_puff' || behavior === 'spore_nova') {
      this.tone(ctx, 'sine', 180, 620, 0.14, vol, now);
      this.tone(ctx, 'sawtooth', 320, 75, 0.22, vol * 0.9, now + 0.12);
      this.noiseBurst(ctx, 0.16, 1200, vol * 0.8, now + 0.1);
      return;
    }
    if (behavior === 'rhino_charge' || behavior === 'roly_roll') {
      this.tone(ctx, 'sawtooth', 120, 220, 0.24, vol * 1.1, now);
      this.noiseBurst(ctx, 0.22, 650, vol * 0.7, now);
      return;
    }
    this.tone(ctx, 'triangle', 420, 880, 0.14, vol * 0.9, now);
    this.tone(ctx, 'sine', 880, 520, 0.16, vol * 0.75, now + 0.1);
  }

  public playHit(isKill = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (isKill) {
      this.tone(ctx, 'triangle', 440, 660, 0.09, 0.18, now);
      this.tone(ctx, 'triangle', 660, 990, 0.14, 0.2, now + 0.08);
    } else {
      this.tone(ctx, 'triangle', 520, 260, 0.06, 0.12, now);
    }
  }

  public playBounce() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.tone(ctx, 'sine', 420, 700, 0.07, 0.1, ctx.currentTime);
  }

  public playHurt() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.tone(ctx, 'sawtooth', 190, 95, 0.12, 0.15, ctx.currentTime);
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 'sine', 523, 784, 0.09, 0.14, now);
    this.tone(ctx, 'sine', 784, 1046, 0.12, 0.14, now + 0.08);
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep sub-bass detonation thump + crackling fiery shockwave
    this.tone(ctx, 'sawtooth', 140, 32, 0.42, 0.34, now);
    this.tone(ctx, 'triangle', 95, 28, 0.52, 0.38, now);
    this.noiseBurst(ctx, 0.48, 380, 0.34, now);
    this.noiseBurst(ctx, 0.24, 1450, 0.22, now + 0.02);
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainVal: number,
    startTime: number,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(30, endFreq),
      startTime + duration,
    );

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(gainVal, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    duration: number,
    cutoffHz: number,
    gainVal: number,
    startTime: number,
  ) {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
    source.stop(startTime + duration + 0.02);
  }
}

export const arcadeAudio = new ArcadeAudioEngine();
