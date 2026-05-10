import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { getHighScore } from '../utils/storage';
import { ASSET_FRAMES, ASSET_KEYS } from '../resources/ResourceLoader';
import { MusicManager } from '../systems/MusicManager';
import { startFreshGame } from './startFreshGame';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const open = ASSET_FRAMES.ui.open;
    MusicManager.play(this, ASSET_KEYS.titleBgm);

    this.add.image(cx, cy, ASSET_KEYS.menuBg)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setInteractive()
      .on('pointerdown', () => MusicManager.play(this, ASSET_KEYS.titleBgm));

    this.add.image(cx, 104, ASSET_KEYS.ui, open.title)
      .setScale(0.78)
      .setDepth(2);

    this.add.image(cx, 214, ASSET_KEYS.ui, open.subtitle)
      .setScale(0.76)
      .setDepth(2);

    this.createImageButton(cx, 410, open.startPrimary, 1, () => startFreshGame(this));

    const highScore = getHighScore();
    this.add.image(cx, 570, ASSET_KEYS.ui, open.highScore)
      .setScale(0.82)
      .setDepth(2);

    if (highScore > 0) {
      this.add.text(cx, 608, String(highScore).padStart(8, '0'), {
        fontSize: '20px',
        color: '#ffe84a',
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        fontStyle: 'bold',
        stroke: '#19131d',
        strokeThickness: 5,
      }).setOrigin(0.5).setDepth(3);
    }
  }

  private createImageButton(
    x: number,
    y: number,
    frame: string,
    scale: number,
    onClick: () => void,
  ): void {
    const button = this.add.image(x, y, ASSET_KEYS.ui, frame)
      .setScale(scale)
      .setDepth(3)
      .setInteractive({ useHandCursor: true });

    button.on('pointerover', () => button.setScale(scale * 1.035));
    button.on('pointerout', () => button.setScale(scale));
    button.on('pointerdown', onClick);
  }

}
