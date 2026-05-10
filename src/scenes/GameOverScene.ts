import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/constants';
import { setHighScore, getHighScore } from '../utils/storage';
import { ASSET_FRAMES, ASSET_KEYS } from '../resources/ResourceLoader';
import { MusicManager } from '../systems/MusicManager';
import { startFreshGame } from './startFreshGame';

interface GameOverData {
  score: number;
  wave: number;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data: GameOverData): void {
    MusicManager.stop();

    const score = data.score ?? 0;
    const wave = data.wave ?? 1;

    setHighScore(score);
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const best = getHighScore();

    this.add.image(cx, cy, ASSET_KEYS.gameOverBg)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.08);

    this.add.image(cx, 118, ASSET_KEYS.ui, ASSET_FRAMES.ui.gameOver.title)
      .setScale(0.8)
      .setDepth(2);

    this.addStatRow(cx, 248, ASSET_FRAMES.ui.gameOver.labelScore, score);
    this.addStatRow(cx, 318, ASSET_FRAMES.ui.gameOver.labelWave, wave);
    this.addStatRow(cx, 388, ASSET_FRAMES.ui.gameOver.labelBest, best);

    this.createImageButton(cx, 480, ASSET_FRAMES.ui.gameOver.retry, () => startFreshGame(this), 1);
    this.createImageButton(cx, 586, ASSET_FRAMES.ui.gameOver.menu, () => this.scene.start('Menu'), 0.86);
  }

  private addStatRow(x: number, y: number, frame: string, value: number): void {
    this.add.image(x, y, ASSET_KEYS.ui, frame)
      .setScale(0.92)
      .setDepth(2);

    const valueText = String(value).padStart(6, '0');
    const fontSize = valueText.length > 6 ? Math.max(20, 28 - (valueText.length - 6) * 2) : 28;

    this.add.text(x + 146, y - 1, valueText, {
      fontSize: `${fontSize}px`,
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#221823',
      strokeThickness: 4,
      letterSpacing: 1,
    }).setOrigin(1, 0.5).setDepth(3);
  }

  private createImageButton(
    x: number,
    y: number,
    frame: string,
    onClick: () => void,
    scale: number,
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
