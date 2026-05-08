import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/constants';
import { setHighScore, getHighScore } from '../utils/storage';

interface GameOverData {
  score: number;
  wave: number;
}

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(data: GameOverData): void {
    const score = data.score ?? 0;
    const wave = data.wave ?? 1;

    setHighScore(score);
    const cx = GAME_WIDTH / 2;

    // Background
    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.85);

    // Title
    this.add.text(cx, 140, 'GAME OVER', {
      fontSize: '52px',
      color: '#e94560',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    // Stats
    this.add.text(cx, 260, `SCORE: ${score.toLocaleString()}`, {
      fontSize: '28px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.add.text(cx, 310, `WAVE: ${wave}`, {
      fontSize: '20px',
      color: '#aaaacc',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.add.text(cx, 350, `BEST: ${getHighScore().toLocaleString()}`, {
      fontSize: '18px',
      color: '#ffdd44',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Retry button
    const btnY = 460;
    const btn = this.add.rectangle(cx, btnY, 220, 50, 0xe94560);
    btn.setStrokeStyle(2, 0xff6680);
    btn.setInteractive({ useHandCursor: true });

    this.add.text(cx, btnY, 'RETRY', {
      fontSize: '22px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0xff5570));
    btn.on('pointerout', () => btn.setFillStyle(0xe94560));
    btn.on('pointerdown', () => this.scene.start('Game'));

    // Menu button
    const menuBtnY = 530;
    const menuBtn = this.add.rectangle(cx, menuBtnY, 220, 44, 0x333344);
    menuBtn.setStrokeStyle(1, 0x555566);
    menuBtn.setInteractive({ useHandCursor: true });

    this.add.text(cx, menuBtnY, 'MENU', {
      fontSize: '18px',
      color: '#aaaacc',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    menuBtn.on('pointerover', () => menuBtn.setFillStyle(0x444466));
    menuBtn.on('pointerout', () => menuBtn.setFillStyle(0x333344));
    menuBtn.on('pointerdown', () => this.scene.start('Menu'));
  }
}
