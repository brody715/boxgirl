import Phaser from 'phaser';
import { PLAYER } from '../config/constants';

export class Player extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public maxHp: number;
  public speed: number;
  public invincibleUntil: number = 0;

  // Overhead HUD
  private overheadName!: Phaser.GameObjects.Text;
  private overheadHpBg!: Phaser.GameObjects.Rectangle;
  private overheadHpBar!: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player_right');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setSize(20, 20);
    body.setOffset(6, 8);

    this.hp = PLAYER.MAX_HP;
    this.maxHp = PLAYER.MAX_HP;
    this.speed = PLAYER.SPEED;
    this.setDepth(50);

    // Overhead HUD — follows player
    this.overheadName = scene.add.text(x, y - 28, 'Pistol', {
      fontSize: '10px',
      color: '#ffffff',
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(60);

    this.overheadHpBg = scene.add.rectangle(x, y - 18, 24, 3, 0x333333).setDepth(60);
    this.overheadHpBar = scene.add.rectangle(x, y - 18, 24, 3, 0x44cc44).setOrigin(0, 0.5).setDepth(61);
  }

  move(dx: number, dy: number): void {
    if (dx === 0 && dy === 0) {
      this.setVelocity(0, 0);
      return;
    }

    const len = Math.sqrt(dx * dx + dy * dy);
    this.setVelocity(
      (dx / len) * this.speed,
      (dy / len) * this.speed,
    );

    // Update facing based on movement direction
    this.updateFacing(Math.atan2(dy, dx));
  }

  /** Swap to 4-directional texture based on angle */
  updateFacing(angle: number): void {
    // Quantize to 4 directions: right (default), down, left, up
    if (angle >= -Math.PI / 4 && angle < Math.PI / 4) {
      this.setTexture('player_right');
    } else if (angle >= Math.PI / 4 && angle < (3 * Math.PI) / 4) {
      this.setTexture('player_down');
    } else if (angle >= (-3 * Math.PI) / 4 && angle < -Math.PI / 4) {
      this.setTexture('player_up');
    } else {
      this.setTexture('player_left');
    }
  }

  takeDamage(amount: number): boolean {
    if (this.scene.time.now < this.invincibleUntil) return false;

    this.hp -= amount;
    this.invincibleUntil = this.scene.time.now + PLAYER.INVINCIBLE_MS;

    this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.3, to: 1 },
      duration: 100,
      repeat: 4,
    });

    return this.hp <= 0;
  }

  heal(amount: number): void {
    this.hp = Math.min(this.hp + amount, this.maxHp);
  }

  get isDead(): boolean {
    return this.hp <= 0;
  }

  updateOverhead(weaponName: string): void {
    this.overheadName.setText(weaponName);
    this.overheadName.setPosition(this.x, this.y - 28);

    const hpPct = Math.max(0, this.hp / this.maxHp);
    this.overheadHpBg.setPosition(this.x, this.y - 18);
    this.overheadHpBar.setPosition(this.x - 12, this.y - 18);
    this.overheadHpBar.width = 24 * hpPct;
    this.overheadHpBar.setFillStyle(
      hpPct > 0.5 ? 0x44cc44 : hpPct > 0.25 ? 0xccaa00 : 0xcc2222,
    );
  }

  destroyOverhead(): void {
    this.overheadName?.destroy();
    this.overheadHpBg?.destroy();
    this.overheadHpBar?.destroy();
  }
}
