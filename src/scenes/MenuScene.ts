import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/constants';
import { getHighScore } from '../utils/storage';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    // Title
    this.add.text(cx, 120, 'BOXGIRL', {
      fontSize: '64px',
      color: '#e94560',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(cx, 180, 'The Zombie Wars', {
      fontSize: '18px',
      color: '#888899',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Start button
    const btnY = 350;
    const btn = this.add.rectangle(cx, btnY, 240, 56, 0xe94560);
    btn.setStrokeStyle(2, 0xff6680);
    btn.setInteractive({ useHandCursor: true });

    const btnText = this.add.text(cx, btnY, 'START GAME', {
      fontSize: '22px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    btn.on('pointerover', () => btn.setFillStyle(0xff5570));
    btn.on('pointerout', () => btn.setFillStyle(0xe94560));
    btn.on('pointerdown', () => this.scene.start('Game'));

    // High score
    const hs = getHighScore();
    if (hs > 0) {
      this.add.text(cx, 440, `HIGH SCORE: ${hs.toLocaleString()}`, {
        fontSize: '16px',
        color: '#ffdd44',
        fontFamily: 'monospace',
      }).setOrigin(0.5);
    }

    // Instructions
    const instructions = [
      'LEFT STICK  —  Move',
      'RIGHT STICK —  Aim & Shoot',
      'BOTTOM BAR  —  Switch Weapon',
      '',
      'Kill all enemies to clear each wave.',
      'Collect ammo and health drops.',
    ];
    this.add.text(cx, 560, instructions.join('\n'), {
      fontSize: '13px',
      color: '#666677',
      fontFamily: 'monospace',
      align: 'center',
      lineSpacing: 6,
    }).setOrigin(0.5);
  }
}
