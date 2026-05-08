import Phaser from 'phaser';
import type { EnemyDef } from '../config/enemies';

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
  private stuckTimer: number = 0;  // frames stuck at near-zero velocity

  constructor(scene: Phaser.Scene, x: number, y: number, def: EnemyDef, texture: string) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.def = def;
    this.hp = def.hp;
    this.speed = def.speed;
    this.damage = def.damage;
    this.scoreValue = def.scoreValue;
    this.attackRange = def.attackRange;
    this.attackCooldown = def.attackCooldown;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(20, 20);
    body.setOffset(6, 8);
    body.setCollideWorldBounds(true);

    this.setDepth(20);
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

    // Flip to face player
    this.setFlipX(dx < 0);

    return false;
  }

  idle(): void {
    this.setVelocity(0, 0);
  }

  abstract get isRanged(): boolean;
}
