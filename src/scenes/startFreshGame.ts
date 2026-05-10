import Phaser from 'phaser';
import { GameScene } from './GameScene';

export function startFreshGame(from: Phaser.Scene): void {
  const manager = from.scene.manager;
  const existingGame = manager.getScene('Game');

  if (existingGame) {
    from.scene.stop('Game');
    manager.remove('Game');
  }

  manager.add('Game', GameScene, true);
  from.scene.stop();
}
