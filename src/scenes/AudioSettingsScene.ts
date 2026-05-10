import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { MusicManager } from '../systems/MusicManager';
import { getAudioSettings, saveAudioSettings } from '../utils/audioSettings';

export class AudioSettingsScene extends Phaser.Scene {
  constructor() {
    super('AudioSettings');
  }

  create(): void {
    const settings = getAudioSettings();
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x08111a, 0.42);

    const panelX = GAME_WIDTH / 2 - 260;
    const panelY = GAME_HEIGHT / 2 - 178;
    const panelW = 520;
    const panelH = 356;

    const panel = this.add.graphics();
    panel.fillStyle(0x101722, 0.94);
    panel.fillRoundedRect(panelX, panelY, panelW, panelH, 20);
    panel.lineStyle(3, 0xffffff, 0.22);
    panel.strokeRoundedRect(panelX, panelY, panelW, panelH, 20);
    panel.lineStyle(2, 0xffcc33, 0.58);
    panel.strokeRoundedRect(panelX + 12, panelY + 12, panelW - 24, panelH - 24, 16);

    this.add.text(GAME_WIDTH / 2, panelY + 58, 'AUDIO', {
      fontSize: '44px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    this.createVolumeSlider(panelX + 78, panelY + 130, 'BGM', settings.bgmVolume, (value) => {
      MusicManager.setBgmVolume(value);
    });
    this.createVolumeSlider(panelX + 78, panelY + 206, 'SFX', settings.sfxVolume, (value) => {
      saveAudioSettings({ sfxVolume: value });
    });

    this.createConfirmButton(GAME_WIDTH / 2, panelY + 296);
    this.input.keyboard?.once('keydown-ESC', this.confirm, this);
    this.input.keyboard?.once('keydown-ENTER', this.confirm, this);
  }

  private createVolumeSlider(
    x: number,
    y: number,
    label: string,
    initialValue: number,
    onChange: (value: number) => void,
  ): void {
    const trackW = 300;
    const trackH = 12;
    let value = Phaser.Math.Clamp(initialValue, 0, 1);
    let dragging = false;

    const labelText = this.add.text(x, y - 20, label, {
      fontSize: '26px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 5,
    });
    const valueText = this.add.text(x + trackW + 72, y - 20, '', {
      fontSize: '25px',
      color: '#ffe84a',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 5,
    }).setOrigin(1, 0);

    const fill = this.add.graphics();
    const knob = this.add.circle(x + trackW * value, y + 28, 15, 0xffffff, 1);
    knob.setStrokeStyle(4, 0x1a1a1a, 0.75);
    knob.setInteractive({ useHandCursor: true });

    const zone = this.add.zone(x + trackW / 2, y + 28, trackW + 54, 58)
      .setDepth(10)
      .setInteractive({ useHandCursor: true });

    const draw = () => {
      fill.clear();
      fill.fillStyle(0x07101a, 0.9);
      fill.fillRoundedRect(x, y + 22, trackW, trackH, 6);
      fill.fillStyle(0xffcc33, 0.94);
      fill.fillRoundedRect(x, y + 22, trackW * value, trackH, 6);
      fill.lineStyle(2, 0xffffff, 0.22);
      fill.strokeRoundedRect(x, y + 22, trackW, trackH, 6);
      knob.setPosition(x + trackW * value, y + 28);
      valueText.setText(`${Math.round(value * 100)}`);
    };

    const updateFromPointer = (pointer: Phaser.Input.Pointer) => {
      value = Phaser.Math.Clamp((pointer.x - x) / trackW, 0, 1);
      draw();
      onChange(value);
    };

    const startDrag = (
      pointer: Phaser.Input.Pointer,
      _localX: number,
      _localY: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      dragging = true;
      updateFromPointer(pointer);
    };
    zone.on('pointerdown', startDrag);
    knob.on('pointerdown', startDrag);

    const onPointerMove = (pointer: Phaser.Input.Pointer) => {
      if (!dragging || !pointer.isDown) return;
      updateFromPointer(pointer);
    };
    const onPointerUp = () => {
      dragging = false;
    };
    this.input.on('pointermove', onPointerMove);
    this.input.on('pointerup', onPointerUp);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointermove', onPointerMove);
      this.input.off('pointerup', onPointerUp);
    });

    draw();
    labelText.setDepth(2);
    valueText.setDepth(2);
    fill.setDepth(1);
    knob.setDepth(11);
  }

  private createConfirmButton(x: number, y: number): void {
    const button = this.add.graphics();
    const draw = (hovered: boolean) => {
      button.clear();
      button.fillStyle(hovered ? 0x2dd168 : 0x1d9f55, hovered ? 0.96 : 0.88);
      button.fillRoundedRect(x - 108, y - 36, 216, 72, 16);
      button.lineStyle(3, 0xffffff, hovered ? 0.88 : 0.58);
      button.strokeRoundedRect(x - 108, y - 36, 216, 72, 16);
    };
    draw(false);

    this.add.text(x, y, 'OK', {
      fontSize: '29px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 5,
    }).setOrigin(0.5).setDepth(2);

    const zone = this.add.zone(x, y, 230, 84).setDepth(3).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => draw(true));
    zone.on('pointerout', () => draw(false));
    zone.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.confirm();
    });
  }

  private confirm(): void {
    const gameScene = this.scene.get('Game') as unknown as { resumeGame?: () => void };
    gameScene.resumeGame?.();
    this.scene.stop();
  }
}
