import Phaser from 'phaser';
import type { WeaponType } from '../config/constants';

export type PickupType = 'health' | 'ammo';

export interface PickupData {
  type: PickupType;
  value: number;
  weapon?: WeaponType;
}

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  public pickupData!: PickupData;
  private lifetime: number = 15000;
  private elapsed: number = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, 'pickup');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(12, 12);
    this.setDepth(10);
  }

  spawn(x: number, y: number, data: PickupData): void {
    this.setPosition(x, y);
    this.pickupData = data;
    this.elapsed = 0;
    this.setActive(true).setVisible(true);
    (this.body as Phaser.Physics.Arcade.Body).enable = true;

    // Tint by type: green = health, gold = ammo
    if (data.type === 'health') {
      this.setTint(0x44dd44);
    } else {
      this.setTint(0xffaa00);
    }
  }

  preUpdate(time: number, delta: number): void {
    (Phaser.Physics.Arcade.Sprite.prototype as unknown as { preUpdate: Function }).preUpdate.call(this, time, delta);
    this.elapsed += delta;

    // Flash when about to expire
    if (this.elapsed > this.lifetime - 5000) {
      this.setVisible(Math.floor(this.elapsed / 200) % 2 === 0);
    }

    if (this.elapsed >= this.lifetime) {
      this.deactivate();
    }
  }

  deactivate(): void {
    this.setActive(false).setVisible(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }
}
