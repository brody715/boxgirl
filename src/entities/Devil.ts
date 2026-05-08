import { Enemy } from './Enemy';
import { ENEMY_DEFS } from '../config/enemies';

export class Devil extends Enemy {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ENEMY_DEFS.devil, 'devil');
  }

  get isRanged(): boolean {
    return true;
  }
}
