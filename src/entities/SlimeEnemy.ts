import Phaser from 'phaser';
import { Enemy } from './Enemy';
import { ENEMY_DEFS, type EnemyType } from '../config/enemies';
import { ASSET_SCALES } from '../resources/ResourceLoader';

export class SlimeEnemy extends Enemy {
  public enemyType: EnemyType;
  private readonly baseScale: number;
  private shadow: Phaser.GameObjects.Ellipse;
  private breatheTween?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, x: number, y: number, type: EnemyType) {
    const def = ENEMY_DEFS[type];
    super(scene, x, y, def, def.texture);
    this.enemyType = type;
    this.baseScale = ASSET_SCALES.slime[type];
    this.setScale(this.baseScale);
    this.shadow = scene.add.ellipse(x, y, def.size + 24, 14, 0x000000, 0.18).setDepth(y - 2);

    this.breatheTween = scene.tweens.add({
      targets: this,
      scaleX: this.baseScale * 1.04,
      scaleY: this.baseScale * 0.96,
      duration: type === 'fastZombie' ? 360 : type === 'bossDevil' ? 760 : 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: Math.floor(Math.random() * 160),
    });
  }

  get isRanged(): boolean {
    return this.enemyType === 'devil' || this.enemyType === 'bossDevil';
  }

  deactivate(): void {
    this.breatheTween?.stop();
    this.breatheTween = undefined;
    this.shadow?.setVisible(false);
    this.setActive(false).setVisible(false);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.shadow) return;
    this.shadow.setPosition(this.x, this.y);
    this.shadow.setDepth(this.y - 2);
    this.setDepth(this.y);
  }

  override destroy(fromScene?: boolean): void {
    this.breatheTween?.stop();
    this.breatheTween = undefined;
    this.shadow?.destroy();
    super.destroy(fromScene);
  }
}
