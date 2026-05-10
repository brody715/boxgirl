import Phaser from 'phaser';
import { PLAYER } from '../config/constants';
import { ASSET_FRAMES, ASSET_KEYS, ASSET_SCALES } from '../resources/ResourceLoader';

const PLAYER_DIRECTIONS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'] as const;
const FACING_STEP = Math.PI / 4;
const NAME_OFFSET_Y = -116;
const HP_OFFSET_Y = -100;
const HP_BAR_W = 68;
const HP_BAR_H = 10;
const SHADOW_W = 52;
const SHADOW_H = 14;
const BODY_W = 112;
const BODY_H = 60;
const BODY_FOOT_OFFSET = 18;

export class Player extends Phaser.Physics.Arcade.Sprite {
  public hp: number;
  public maxHp: number;
  public speed: number;
  public invincibleUntil: number = 0;
  private facingKey: PlayerDirection = 'e';
  private readonly baseScale: number = ASSET_SCALES.player;
  private shadow!: Phaser.GameObjects.Ellipse;
  private hurtUntil: number = 0;

  // Overhead HUD
  private overheadName!: Phaser.GameObjects.Text;
  private overheadHpBg!: Phaser.GameObjects.Rectangle;
  private overheadHpBar!: Phaser.GameObjects.Rectangle;
  private overheadDestroyed = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, ASSET_KEYS.player, ASSET_FRAMES.player.e);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setScale(this.baseScale);
    this.setOrigin(0.5, 0.95);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    this.alignBodyToFeet();

    this.hp = PLAYER.MAX_HP;
    this.maxHp = PLAYER.MAX_HP;
    this.speed = PLAYER.SPEED;
    this.setDepth(y);

    this.shadow = scene.add.ellipse(x, y, SHADOW_W, SHADOW_H, 0x000000, 0.22).setDepth(y - 2);

    // Overhead HUD — follows player
    this.overheadName = scene.add.text(x, y + NAME_OFFSET_Y, 'Pistol', {
      fontSize: '19px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(y + 40);

    this.overheadHpBg = scene.add.rectangle(x, y + HP_OFFSET_Y, HP_BAR_W + 2, HP_BAR_H + 2, 0x9b9b9b).setDepth(y + 40);
    this.overheadHpBg.setStrokeStyle(2, 0x000000);
    this.overheadHpBar = scene.add.rectangle(x - HP_BAR_W / 2, y + HP_OFFSET_Y, HP_BAR_W, HP_BAR_H, 0x16f000).setOrigin(0, 0.5).setDepth(y + 41);

    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.syncOverheadPosition, this);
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
  }

  /** Swap to 8-directional texture based on angle. */
  updateFacing(angle: number): void {
    const rawIndex = Math.round(Phaser.Math.Angle.Wrap(angle) / FACING_STEP);
    const index = Phaser.Math.Wrap(rawIndex, 0, PLAYER_DIRECTIONS.length);
    const next = PLAYER_DIRECTIONS[index];
    if (next !== this.facingKey) {
      this.facingKey = next;
      this.showGunFrame();
    }
  }

  takeDamage(amount: number): boolean {
    if (this.hp <= 0) return true;
    if (this.scene.time.now < this.invincibleUntil) return false;

    this.hp = Math.max(0, this.hp - amount);
    this.invincibleUntil = this.scene.time.now + PLAYER.INVINCIBLE_MS;
    this.hurtUntil = this.scene.time.now + 180;
    this.setTint(0xffd7d7);

    this.scene.tweens.add({
      targets: this,
      alpha: { from: 0.3, to: 1 },
      duration: 100,
      repeat: 4,
    });

    this.scene.time.delayedCall(180, () => {
      if (this.active && this.scene.time.now >= this.hurtUntil) {
        this.clearTint();
        this.showGunFrame();
      }
    });

    return this.hp <= 0;
  }

  heal(amount: number): void {
    this.hp = Math.min(this.hp + amount, this.maxHp);
  }

  get isDead(): boolean {
    return this.hp <= 0;
  }

  updateOverhead(weaponName: string, ammoText: string): void {
    if (this.overheadDestroyed) return;
    this.overheadName.setText(ammoText ? `${weaponName}  ${ammoText}` : weaponName);

    const hpPct = Math.max(0, this.hp / this.maxHp);
    this.overheadHpBar.displayWidth = HP_BAR_W * hpPct;
    this.overheadHpBar.setFillStyle(
      hpPct > 0.5 ? 0x16f000 : hpPct > 0.25 ? 0xf3c600 : 0xcc2222,
    );
    this.syncOverheadPosition();
  }

  private syncOverheadPosition(): void {
    if (this.overheadDestroyed || !this.active) return;

    const depth = this.y;
    this.setDepth(depth);
    this.overheadName.setPosition(this.x, this.y + NAME_OFFSET_Y);
    this.overheadHpBg.setPosition(this.x, this.y + HP_OFFSET_Y);
    this.overheadHpBar.setPosition(this.x - HP_BAR_W / 2, this.y + HP_OFFSET_Y);
    this.shadow.setPosition(this.x, this.y);
    this.shadow.setDepth(depth - 2);
    this.overheadName.setDepth(depth + 40);
    this.overheadHpBg.setDepth(depth + 40);
    this.overheadHpBar.setDepth(depth + 41);
  }

  destroyOverhead(): void {
    if (this.overheadDestroyed) return;
    this.overheadDestroyed = true;
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.syncOverheadPosition, this);
    this.shadow?.destroy();
    this.overheadName?.destroy();
    this.overheadHpBg?.destroy();
    this.overheadHpBar?.destroy();
  }

  override destroy(fromScene?: boolean): void {
    this.destroyOverhead();
    super.destroy(fromScene);
  }

  private showGunFrame(): void {
    if (this.scene.time.now < this.hurtUntil) return;
    this.setFrame(ASSET_FRAMES.player[this.facingKey]);
    this.alignBodyToFeet();
  }

  private alignBodyToFeet(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | undefined;
    if (!body) return;
    body.setSize(BODY_W, BODY_H);
    body.setOffset((this.frame.width - BODY_W) / 2, this.frame.height - BODY_H - BODY_FOOT_OFFSET);
  }

  getShotOrigin(angle: number): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(
      this.x + Math.cos(angle) * 37,
      this.y - 54 + Math.sin(angle) * 11,
    );
  }
}

type PlayerDirection = 'e' | 'se' | 's' | 'sw' | 'w' | 'nw' | 'n' | 'ne';
