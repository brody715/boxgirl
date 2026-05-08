import { Enemy } from './Enemy';
import { ENEMY_DEFS } from '../config/enemies';

export class Zombie extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ENEMY_DEFS.zombie, 'zombie');
  }

  get isRanged(): boolean {
    return false;
  }
}
