import type { WeaponType } from '../config/constants';
import { getAudioSettings } from '../utils/audioSettings';

export class SfxManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  constructor(private scene?: Phaser.Scene) {}

  private get audio(): AudioContext | null {
    const sceneContext = (this.scene?.sound as unknown as { context?: AudioContext }).context;
    if (sceneContext) return sceneContext;

    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!this.ctx) this.ctx = new AudioCtor();
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.audio;
    if (ctx?.state === 'suspended') {
      void ctx.resume();
    }
  }

  shoot(weapon: WeaponType): void {
    const config: Record<WeaponType, [number, number, number]> = {
      pistol: [360, 0.055, 0.18],
      uzi: [420, 0.035, 0.12],
      shotgun: [210, 0.12, 0.28],
      grenade: [190, 0.11, 0.22],
      barrel: [140, 0.09, 0.18],
      rocket: [170, 0.16, 0.28],
      railgun: [680, 0.13, 0.2],
      airstrike: [340, 0.2, 0.2],
    };
    const [freq, duration, gain] = config[weapon];
    const type: OscillatorType = weapon === 'rocket' || weapon === 'shotgun' ? 'sawtooth' : 'triangle';
    this.beep(freq, duration, gain, type);
    this.noiseBurst(weapon === 'uzi' ? 0.022 : 0.035, weapon === 'shotgun' ? 0.16 : 0.08);
    if (weapon === 'shotgun') this.beep(105, 0.09, 0.14, 'triangle');
  }

  hit(): void {
    this.beep(180, 0.045, 0.12, 'triangle');
  }

  pickup(): void {
    this.beep(740, 0.06, 0.13, 'sine');
    setTimeout(() => this.beep(980, 0.07, 0.1, 'sine'), 45);
  }

  explosion(): void {
    this.beep(86, 0.24, 0.28, 'sawtooth');
  }

  enemyDeath(): void {
    this.beep(120, 0.09, 0.14, 'triangle');
  }

  playerHurt(): void {
    this.beep(110, 0.14, 0.2, 'sawtooth');
  }

  private beep(freq: number, duration: number, volume: number, type: OscillatorType): void {
    const ctx = this.audio;
    if (!ctx) return;
    const finalVolume = volume * getAudioSettings().sfxVolume;
    if (finalVolume <= 0) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => this.beep(freq, duration, volume, type));
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const master = this.getMasterGain(ctx);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), ctx.currentTime + duration);
    gain.gain.setValueAtTime(Math.min(1, finalVolume * 1.8), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  private noiseBurst(duration: number, volume: number): void {
    const ctx = this.audio;
    if (!ctx) return;
    const finalVolume = volume * getAudioSettings().sfxVolume;
    if (finalVolume <= 0) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => this.noiseBurst(duration, volume));
      return;
    }

    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const master = this.getMasterGain(ctx);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, ctx.currentTime);
    gain.gain.setValueAtTime(Math.min(1, finalVolume * 1.6), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    source.stop(ctx.currentTime + duration);
  }

  private getMasterGain(ctx: AudioContext): GainNode {
    if (!this.masterGain) {
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(1, ctx.currentTime);
      this.masterGain.connect(ctx.destination);
    }
    return this.masterGain;
  }
}
