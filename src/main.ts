import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { AudioSettingsScene } from './scenes/AudioSettingsScene';
import { ExitConfirmScene } from './scenes/ExitConfirmScene';
import { GameOverScene } from './scenes/GameOverScene';

// 16:9 landscape for mobile
const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.CANVAS,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#1a1a2e',
  pixelArt: false,
  roundPixels: false,
  antialias: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      debug: false,
    },
  },
  scene: [BootScene, MenuScene, PauseScene, AudioSettingsScene, ExitConfirmScene, GameOverScene],
};

const game = new Phaser.Game(config);

(window as typeof window & { game?: Phaser.Game }).game = game;
