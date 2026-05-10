import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';

export class ExitConfirmScene extends Phaser.Scene {
  constructor() {
    super('ExitConfirm');
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x08111a, 0.45);

    const panel = this.add.graphics();
    const panelX = GAME_WIDTH / 2 - 250;
    const panelY = GAME_HEIGHT / 2 - 142;
    panel.fillStyle(0x101722, 0.94);
    panel.fillRoundedRect(panelX, panelY, 500, 284, 20);
    panel.lineStyle(3, 0xffffff, 0.22);
    panel.strokeRoundedRect(panelX, panelY, 500, 284, 20);
    panel.lineStyle(2, 0xff6a55, 0.58);
    panel.strokeRoundedRect(panelX + 12, panelY + 12, 476, 260, 16);

    this.add.text(GAME_WIDTH / 2, panelY + 62, 'QUIT TO MENU?', {
      fontSize: '36px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, panelY + 116, 'Current run progress will be lost.', {
      fontSize: '20px',
      color: '#ffe7d6',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5);

    this.createButton(GAME_WIDTH / 2 - 112, panelY + 205, 'CANCEL', 0x1d9f55, () => this.cancel());
    this.createButton(GAME_WIDTH / 2 + 112, panelY + 205, 'QUIT', 0xc83f34, () => this.confirm());

    this.input.keyboard?.once('keydown-ESC', this.cancel, this);
    this.input.keyboard?.once('keydown-ENTER', this.confirm, this);
  }

  private createButton(x: number, y: number, label: string, color: number, onClick: () => void): void {
    const button = this.add.graphics();
    const draw = (hovered: boolean) => {
      button.clear();
      button.fillStyle(hovered ? Phaser.Display.Color.ValueToColor(color).brighten(18).color : color, hovered ? 0.96 : 0.88);
      button.fillRoundedRect(x - 92, y - 35, 184, 70, 16);
      button.lineStyle(3, 0xffffff, hovered ? 0.88 : 0.58);
      button.strokeRoundedRect(x - 92, y - 35, 184, 70, 16);
    };
    draw(false);

    this.add.text(x, y, label, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(2);

    const zone = this.add.zone(x, y, 198, 84).setDepth(3).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => draw(true));
    zone.on('pointerout', () => draw(false));
    zone.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      onClick();
    });
  }

  private cancel(): void {
    const gameScene = this.scene.get('Game') as unknown as { resumeGame?: () => void };
    gameScene.resumeGame?.();
    this.scene.stop();
  }

  private confirm(): void {
    const gameScene = this.scene.get('Game') as unknown as { exitToMenu?: () => void };
    gameScene.exitToMenu?.();
  }
}
