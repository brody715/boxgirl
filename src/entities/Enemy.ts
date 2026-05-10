import Phaser from 'phaser';
import type { EnemyDef } from '../config/enemies';
import { ASSET_FRAMES } from '../resources/ResourceLoader';

export type AIState = 'idle' | 'chase' | 'attack' | 'hurt';

export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public speed: number;
  public damage: number;
  public scoreValue: number;
  public attackRange: number;
  public attackCooldown: number;
  protected lastAttackTime: number = 0;
  public aiState: AIState = 'idle';
  protected def: EnemyDef;
  private facing: EnemyDirection = 's';

  constructor(scene: Phaser.Scene, x: number, y: number, def: EnemyDef, texture: string) {
    super(scene, x, y, texture, ASSET_FRAMES.slime.s);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);

    this.def = def;
    this.hp = def.hp;
    this.speed = def.speed;
    this.damage = def.damage;
    this.scoreValue = def.scoreValue;
    this.attackRange = def.attackRange;
    this.attackCooldown = def.attackCooldown;

    const body = this.body as Phaser.Physics.Arcade.Body;
    this.alignBodyToFeet();
    body.setCollideWorldBounds(true);

    this.setDepth(y);
  }

  takeDamage(amount: number): boolean {
    this.hp -= amount;

    // Flash white
    this.setTint(0xffffff);
    this.scene.time.delayedCall(60, () => {
      if (this.active) this.clearTint();
    });

    // Knockback
    this.aiState = 'hurt';
    this.scene.time.delayedCall(200, () => {
      if (this.active) this.aiState = 'chase';
    });

    return this.hp <= 0;
  }

  applyKnockback(angle: number, strength: number): void {
    if (strength <= 0 || !this.active) return;
    const body = this.body as Phaser.Physics.Arcade.Body | undefined;
    if (!body?.enable) return;

    const force = 180 * strength;
    this.aiState = 'hurt';
    this.setVelocity(Math.cos(angle) * force, Math.sin(angle) * force);
    this.scene.time.delayedCall(95 + strength * 45, () => {
      if (!this.active) return;
      this.setVelocity(0, 0);
      this.aiState = 'chase';
    });
  }

  getBulletHitArea(): { x: number; y: number; radiusX: number; radiusY: number } {
    const radiusX = Math.max(72, Math.min(135, this.def.size * 3.0));
    const radiusY = Math.max(52, Math.min(105, this.def.size * 2.25));
    return {
      x: this.x,
      y: this.y - radiusY * 0.68,
      radiusX,
      radiusY,
    };
  }

  canAttack(): boolean {
    return this.scene.time.now - this.lastAttackTime >= this.attackCooldown;
  }

  markAttacked(): void {
    this.lastAttackTime = this.scene.time.now;
  }

  chaseTarget(targetX: number, targetY: number): boolean {
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= this.attackRange) {
      this.setVelocity(0, 0);
      return true;
    }

    const vx = (dx / dist) * this.speed;
    const vy = (dy / dist) * this.speed;
    this.setVelocity(vx, vy);
    this.setDepth(this.y);
    this.updateFacing(Math.atan2(dy, dx));

    return false;
  }

  idle(): void {
    this.setVelocity(0, 0);
  }

  abstract get isRanged(): boolean;

  protected alignBodyToFeet(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | undefined;
    if (!body) return;
    const footWidth = Math.max(44, Math.min(96, this.def.size * 2.05));
    const footHeight = Math.max(26, Math.min(56, this.def.size * 1.0));
    body.setSize(footWidth, footHeight);
    body.setOffset((this.frame.width - footWidth) / 2, this.frame.height - footHeight - 22);
  }

  private updateFacing(angle: number): void {
    const normalized = Phaser.Math.Angle.Normalize(angle);
    const index = Math.round(normalized / (Math.PI / 4)) % 8;
    const dirs: EnemyDirection[] = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
    const next = dirs[index];
    if (next === this.facing) return;
    this.facing = next;
    this.setFrame(ASSET_FRAMES.slime[next]);
    this.alignBodyToFeet();
  }
}

type EnemyDirection = 'e' | 'se' | 's' | 'sw' | 'w' | 'nw' | 'n' | 'ne';
