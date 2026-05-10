import Phaser from 'phaser';
import { ASSET_KEYS, ResourceLoader } from '../resources/ResourceLoader';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const { width, height } = this.cameras.main;

    const barBg = this.add.rectangle(width / 2, height / 2, 300, 20, 0xd8d8d8);
    barBg.setStrokeStyle(2, 0x999999);
    const barFill = this.add.rectangle(width / 2 - 148, height / 2, 0, 16, 0xec1a12);
    barFill.setOrigin(0, 0.5);

    this.add.text(width / 2, height / 2 - 42, 'LOADING...', {
      fontSize: '22px',
      color: '#111111',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      stroke: '#ffffff',
      strokeThickness: 4,
    }).setOrigin(0.5);

    ResourceLoader.preload(this);

    this.load.on('progress', (v: number) => {
      barFill.width = 296 * v;
    });
  }

  create(): void {
    this.createTextures();
    this.scene.start('Menu');
  }

  private createTextures(): void {
    this.createProjectileTextures();
    this.createExplosionParticleTexture();
  }

  private createProjectileTextures(): void {
    const g = this.add.graphics();
    g.fillStyle(0x111111);
    g.fillRect(0, 2, 14, 3);
    g.fillStyle(0xffec76);
    g.fillRect(3, 0, 13, 7);
    g.generateTexture(ASSET_KEYS.bullet, 18, 8);
    g.destroy();

    const f = this.add.graphics();
    f.fillStyle(0xff4b00);
    f.fillCircle(7, 7, 7);
    f.fillStyle(0xffdb31);
    f.fillCircle(5, 5, 3);
    f.generateTexture(ASSET_KEYS.fireball, 14, 14);
    f.destroy();
  }

  private createExplosionParticleTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xff7400);
    g.fillCircle(5, 5, 5);
    g.fillStyle(0xffe345);
    g.fillCircle(4, 4, 2);
    g.generateTexture(ASSET_KEYS.explosionParticle, 10, 10);
    g.destroy();
  }

}
