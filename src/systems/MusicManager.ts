import Phaser from 'phaser';
import { getAudioSettings, saveAudioSettings } from '../utils/audioSettings';

export class MusicManager {
  private static currentKey: string | null = null;
  private static currentSound: Phaser.Sound.BaseSound | null = null;
  private static pendingKey: string | null = null;

  static play(scene: Phaser.Scene, key: string): void {
    if (this.currentKey === key && this.currentSound?.isPlaying) {
      this.applyVolume();
      return;
    }

    if (scene.sound.locked) {
      this.pendingKey = key;
      scene.input.once('pointerdown', () => {
        const pending = this.pendingKey;
        this.pendingKey = null;
        if (pending) this.play(scene, pending);
      });
      return;
    }

    this.stop();
    this.currentKey = key;
    this.currentSound = scene.sound.add(key, {
      loop: true,
      volume: getAudioSettings().bgmVolume,
    });
    this.currentSound.play();
  }

  static stop(): void {
    this.pendingKey = null;
    if (this.currentSound) {
      this.currentSound.stop();
      this.currentSound.destroy();
    }
    this.currentSound = null;
    this.currentKey = null;
  }

  static setBgmVolume(value: number): void {
    saveAudioSettings({ bgmVolume: value });
    this.applyVolume();
  }

  private static applyVolume(): void {
    const sound = this.currentSound as (Phaser.Sound.BaseSound & { setVolume?: (volume: number) => void; volume?: number }) | null;
    if (!sound) return;
    const volume = getAudioSettings().bgmVolume;
    if (sound.setVolume) sound.setVolume(volume);
    else sound.volume = volume;
  }
}
