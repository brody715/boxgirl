import Phaser from 'phaser';
import type { WeaponType } from '../config/constants';
import { ASSET_FRAMES, ASSET_KEYS, ASSET_SCALES } from '../resources/ResourceLoader';

export type PickupType = 'health' | 'ammo';

export interface PickupData {
  type: PickupType;
  value: number;
  weapon?: WeaponType;
}

export class Pickup extends Phaser.Physics.Arcade.Sprite {
  public pickupData!: PickupData;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, ASSET_KEYS.placeables, ASSET_FRAMES.placeable.ammo);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    this.setScale(ASSET_SCALES.pickup);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(150, 105);
    body.setOffset((this.frame.width - 150) / 2, this.frame.height - 112);
    this.setDepth(10);
  }

  spawn(x: number, y: number, data: PickupData): void {
    this.setPosition(x, y);
    this.setDepth(y);
    this.pickupData = data;
    this.setActive(true).setVisible(true);
    (this.body as Phaser.Physics.Arcade.Body).enable = true;

    this.setFrame(data.type === 'health' ? ASSET_FRAMES.placeable.health : ASSET_FRAMES.placeable.ammo);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(150, 105);
    body.setOffset((this.frame.width - 150) / 2, this.frame.height - 112);
    this.clearTint();
  }

  preUpdate(time: number, delta: number): void {
    (Phaser.Physics.Arcade.Sprite.prototype as unknown as { preUpdate: Function }).preUpdate.call(this, time, delta);
  }

  deactivate(): void {
    this.setActive(false).setVisible(false);
    (this.body as Phaser.Physics.Arcade.Body).enable = false;
  }
}
