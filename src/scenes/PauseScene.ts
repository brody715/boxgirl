import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x08111a, 0.42)
      .setDepth(0);

    const panel = this.add.graphics().setDepth(1);
    panel.fillStyle(0x162231, 0.88);
    panel.fillRoundedRect(GAME_WIDTH / 2 - 190, GAME_HEIGHT / 2 - 118, 380, 236, 18);
    panel.lineStyle(3, 0xffffff, 0.22);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - 190, GAME_HEIGHT / 2 - 118, 380, 236, 18);
    panel.lineStyle(2, 0x4cb7ff, 0.48);
    panel.strokeRoundedRect(GAME_WIDTH / 2 - 178, GAME_HEIGHT / 2 - 106, 356, 212, 14);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 58, 'PAUSED', {
      fontSize: '48px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(2);

    const button = this.add.graphics().setDepth(2);
    this.drawResumeButton(button, false);

    const label = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 45, 'RESUME', {
      fontSize: '27px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(3);

    const zone = this.add.zone(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 45, 214, 74)
      .setDepth(4)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => this.drawResumeButton(button, true));
    zone.on('pointerout', () => this.drawResumeButton(button, false));
    zone.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.resumeGame();
    });

    this.input.keyboard?.on('keydown-P', this.resumeGame, this);
    this.input.keyboard?.on('keydown-ESC', this.resumeGame, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard?.off('keydown-P', this.resumeGame, this);
      this.input.keyboard?.off('keydown-ESC', this.resumeGame, this);
    });

    label.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.resumeGame());
  }

  private drawResumeButton(target: Phaser.GameObjects.Graphics, hovered: boolean): void {
    const x = GAME_WIDTH / 2 - 107;
    const y = GAME_HEIGHT / 2 + 8;
    target.clear();
    target.fillStyle(hovered ? 0x2dd168 : 0x1d9f55, hovered ? 0.96 : 0.88);
    target.fillRoundedRect(x, y, 214, 74, 16);
    target.lineStyle(3, 0xffffff, hovered ? 0.88 : 0.58);
    target.strokeRoundedRect(x, y, 214, 74, 16);
    target.lineStyle(1, 0x10351c, 0.42);
    target.strokeRoundedRect(x + 5, y + 5, 204, 64, 12);
  }

  private resumeGame(): void {
    const gameScene = this.scene.get('Game') as unknown as { resumeGame?: () => void };
    gameScene.resumeGame?.();
    this.scene.stop();
  }
}
