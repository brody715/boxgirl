import Phaser from 'phaser';
import { GameScene } from './GameScene';

export function startFreshGame(from: Phaser.Scene): void {
  const manager = from.scene.manager;
  from.input.enabled = false;

  if (manager.getScene('Game')) {
    from.scene.stop('Game');
    manager.remove('Game');
  }

  const addGameWhenKeyIsFree = () => {
    if (manager.getScene('Game')) {
      from.time.delayedCall(0, addGameWhenKeyIsFree);
      return;
    }

    manager.add('Game', GameScene, true);
    from.scene.stop();
  };

  from.time.delayedCall(0, addGameWhenKeyIsFree);
}
