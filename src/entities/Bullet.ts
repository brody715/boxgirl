import Phaser from 'phaser';

export interface BulletData {
  damage: number;
  speed: number;
  angle: number;
  lifetime: number;
  color: number;
  isEnemy: boolean;
}

export class Bullet extends Phaser.Physics.Arcade.Sprite {
  public bulletData!: BulletData;
  private elapsed: number = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, 'bullet');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setSize(8, 4);
  }

  fire(x: number, y: number, data: BulletData): void {
    this.setPosition(x, y);
    this.bulletData = data;
    this.elapsed = 0;
    this.setRotation(data.angle);
    this.setActive(true).setVisible(true);

    if (data.isEnemy) {
      this.setTexture('fireball');
      this.setTint(data.color);
    } else {
      this.setTexture('bullet');
      this.clearTint();
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setVelocity(
      Math.cos(data.angle) * data.speed,
      Math.sin(data.angle) * data.speed,
    );
  }

  preUpdate(time: number, delta: number): void {
    (Phaser.Physics.Arcade.Sprite.prototype as unknown as { preUpdate: Function }).preUpdate.call(this, time, delta);
    this.elapsed += delta;
    if (this.elapsed >= this.bulletData.lifetime) {
      this.deactivate();
    }
  }

  deactivate(): void {
    this.setActive(false).setVisible(false);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);
  }
}
