import Phaser from 'phaser';
import type { WeaponType } from '../config/constants';
import { ASSET_KEYS } from '../resources/ResourceLoader';

export interface BulletData {
  weapon?: WeaponType | 'enemy';
  damage: number;
  speed: number;
  angle: number;
  lifetime: number;
  color: number;
  isEnemy: boolean;
  explosionRadius?: number;
  explosionDamage?: number;
  penetration?: number;
  knockback?: number;
  detonateOnImpact?: boolean;
  arc?: {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    airTime: number;
    peakHeight: number;
  };
}

export class Bullet extends Phaser.Physics.Arcade.Sprite {
  public bulletData!: BulletData;
  public hits: number = 0;
  public hitTargets = new Set<Phaser.GameObjects.GameObject>();
  public previousX: number = 0;
  public previousY: number = 0;
  private elapsed: number = 0;
  private arcLanded: boolean = false;

  get ageMs(): number {
    return this.elapsed;
  }

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, ASSET_KEYS.bullet);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setSize(8, 4);
  }

  fire(x: number, y: number, data: BulletData): void {
    this.setPosition(x, y);
    this.previousX = x;
    this.previousY = y;
    this.bulletData = data;
    this.hits = 0;
    this.hitTargets.clear();
    this.elapsed = 0;
    this.arcLanded = false;
    this.setRotation(data.angle);
    this.setActive(true).setVisible(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    this.setScale(1);
    let bodyW = 8;
    let bodyH = 4;

    if (data.isEnemy) {
      this.setTexture(ASSET_KEYS.fireball);
      this.setTint(data.color);
    } else if (data.weapon === 'grenade') {
      this.setTexture(ASSET_KEYS.fireball);
      this.setTint(0x9fbd3a);
    } else if (data.weapon === 'rocket') {
      this.setTexture(ASSET_KEYS.fireball);
      this.setTint(0xff1f18);
      this.setScale(1.85);
      bodyW = 34;
      bodyH = 34;
    } else if (data.weapon === 'railgun') {
      this.setTexture(ASSET_KEYS.bullet);
      this.setTint(0x2bdcff);
    } else {
      this.setTexture(ASSET_KEYS.bullet);
      this.clearTint();
    }
    body.setSize(bodyW, bodyH);
    body.setOffset((this.frame.width - bodyW) / 2, (this.frame.height - bodyH) / 2);

    body.enable = !data.arc;
    if (data.arc) {
      body.setVelocity(0, 0);
      this.setPosition(data.arc.startX, data.arc.startY);
      this.setScale(1.05);
      return;
    }

    body.setVelocity(Math.cos(data.angle) * data.speed, Math.sin(data.angle) * data.speed);
  }

  preUpdate(time: number, delta: number): void {
    this.previousX = this.x;
    this.previousY = this.y;
    (Phaser.Physics.Arcade.Sprite.prototype as unknown as { preUpdate: Function }).preUpdate.call(this, time, delta);
    this.elapsed += delta;

    if (this.bulletData.arc) {
      this.updateArcMotion(delta);
    }

    if (this.elapsed >= this.bulletData.lifetime) {
      if (this.bulletData.explosionRadius && this.bulletData.detonateOnImpact === false) return;
      this.deactivate();
    }
  }

  stopMotion(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
  }

  private updateArcMotion(delta: number): void {
    const arc = this.bulletData.arc;
    if (!arc) return;

    const t = Phaser.Math.Clamp(this.elapsed / arc.airTime, 0, 1);
    const groundX = Phaser.Math.Linear(arc.startX, arc.endX, t);
    const groundY = Phaser.Math.Linear(arc.startY, arc.endY, t);
    const height = arc.peakHeight * 4 * t * (1 - t);
    this.setPosition(groundX, groundY - height);
    this.setDepth(groundY + 42);
    this.setRotation(this.rotation + delta * 0.012);

    if (t >= 1 && !this.arcLanded) {
      this.arcLanded = true;
      this.setPosition(arc.endX, arc.endY);
      this.setScale(0.96);
      this.setRotation(0);
    }
  }

  deactivate(): void {
    this.setActive(false).setVisible(false);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.setVelocity(0, 0);
  }
}
