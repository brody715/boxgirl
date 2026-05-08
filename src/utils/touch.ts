import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';

export interface StickState {
  active: boolean;
  dx: number;
  dy: number;
  angle: number;
  force: number;
}

const STICK_RADIUS = 70;
const DEAD_ZONE = 12;

export class DualStickControls {
  private scene: Phaser.Scene;

  // Left stick — movement
  private leftBase!: Phaser.GameObjects.Arc;
  private leftThumb!: Phaser.GameObjects.Arc;
  private leftId: number | null = null;
  public left: StickState = { active: false, dx: 0, dy: 0, angle: 0, force: 0 };

  // Fire button — tap/hold to shoot
  private fireBtn!: Phaser.GameObjects.Arc;
  private fireBtnRing!: Phaser.GameObjects.Arc;
  private fireId: number | null = null;
  public isFiring: boolean = false;

  // Weapon switch
  public onWeaponSwitch: ((index: number) => void) | null = null;
  private weaponButtons: Phaser.GameObjects.Container[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.createLeftStick();
    this.createFireButton();
    this.createWeaponBar();
    this.bindTouch();
  }

  // ─── LEFT STICK (Move) ──────────────────────

  private createLeftStick(): void {
    const lx = 120;
    const ly = GAME_HEIGHT - 120;
    this.leftBase = this.scene.add.circle(lx, ly, STICK_RADIUS, 0xffffff, 0.15);
    this.leftThumb = this.scene.add.circle(lx, ly, 26, 0xffffff, 0.35);
    [this.leftBase, this.leftThumb].forEach(o => o.setScrollFactor(0).setDepth(100));
  }

  // ─── FIRE BUTTON (large, right-thumb accessible) ─

  private createFireButton(): void {
    // Big prominent fire button, centered on the right side
    const fx = GAME_WIDTH - 80;
    const fy = GAME_HEIGHT - 100;

    // Outer ring — larger
    this.fireBtnRing = this.scene.add.circle(fx, fy, 36, 0xff4444, 0.25);
    this.fireBtnRing.setStrokeStyle(3, 0xff4444, 0.5);
    // Inner — larger
    this.fireBtn = this.scene.add.circle(fx, fy, 28, 0xff6666, 0.5);
    [this.fireBtnRing, this.fireBtn].forEach(o => o.setScrollFactor(0).setDepth(100));
  }

  private setFirePressed(pressed: boolean): void {
    if (pressed) {
      this.fireBtn.setScale(1.15);
      this.fireBtnRing.setScale(1.15);
      this.fireBtn.setFillStyle(0xff2222, 0.7);
    } else {
      this.fireBtn.setScale(1);
      this.fireBtnRing.setScale(1);
      this.fireBtn.setFillStyle(0xff6666, 0.5);
    }
  }

  // ─── WEAPON BAR (dynamic, shows only unlocked weapons) ─

  private allLabels = ['PIS', 'UZI', 'SHG', 'BAR', 'RCK'];
  private allColors = [0xffdd44, 0xff8844, 0xff4444, 0x888888, 0xff6600];
  private shownIndices: number[] = []; // which weapon indices are currently shown

  private createWeaponBar(): void {
    // Start empty — will be populated by updateWeaponBar()
  }

  /** Call when unlocked weapons change to rebuild the bar */
  public updateWeaponBar(unlocked: Set<string>, allKeys: readonly string[]): void {
    // Destroy old buttons
    this.weaponButtons.forEach(b => b.destroy());
    this.weaponButtons = [];

    this.shownIndices = [];
    const barY = GAME_HEIGHT - 22;
    const spacing = 70;

    for (let i = 0; i < allKeys.length; i++) {
      if (!unlocked.has(allKeys[i])) continue;
      this.shownIndices.push(i);

      const j = this.weaponButtons.length;
      const btnX = GAME_WIDTH / 2 + (j - Math.min(unlocked.size - 1, 2)) * spacing / 2;
      // Center the buttons
      // Recalculate: center the group
      const totalW = (unlocked.size - 1) * spacing;
      const startX = GAME_WIDTH / 2 - totalW / 2;
      const actualX = startX + j * spacing;

      const bg = this.scene.add.rectangle(0, 0, 60, 30, 0x222222, 0.7).setStrokeStyle(1, 0x555555);
      const txt = this.scene.add.text(0, 0, this.allLabels[i], {
        fontSize: '12px',
        color: '#' + this.allColors[i].toString(16).padStart(6, '0'),
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      const container = this.scene.add.container(actualX, barY, [bg, txt]);
      container.setSize(60, 30);
      container.setInteractive();
      container.setDepth(100);
      container.setScrollFactor(0);

      const weaponIndex = i;
      container.on('pointerdown', () => {
        this.onWeaponSwitch?.(weaponIndex);
      });

      this.weaponButtons.push(container);
    }
  }

  public highlightWeapon(index: number): void {
    this.weaponButtons.forEach((btn, i) => {
      const actualIdx = this.shownIndices[i] ?? i;
      const bg = btn.getAt(0) as Phaser.GameObjects.Rectangle;
      bg.setStrokeStyle(2, actualIdx === index ? 0xffffff : 0x555555);
    });
  }

  // ─── TOUCH BINDINGS ─────────────────────────

  private bindTouch(): void {
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const { x, y } = pointer;

      // Fire button (check first — large target on right side)
      const fireCenter = this.fireBtnRing;
      const fdx = x - fireCenter.x;
      const fdy = y - fireCenter.y;
      if (Math.sqrt(fdx * fdx + fdy * fdy) < 48) {
        if (this.fireId === null) {
          this.fireId = pointer.id;
          this.isFiring = true;
          this.setFirePressed(true);
        }
        return;
      }

      // Left stick — left third for movement
      if (x < GAME_WIDTH / 3) {
        if (this.leftId === null) {
          this.leftId = pointer.id;
          this.left.active = true;
          this.updateStick(pointer);
        }
        return;
      }
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.leftId) this.updateStick(pointer);
    });

    this.scene.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pointer.id === this.leftId) {
        this.leftId = null;
        this.left.active = false;
        this.left.dx = 0;
        this.left.dy = 0;
        this.left.force = 0;
        this.resetStickVisuals();
      }
      if (pointer.id === this.fireId) {
        this.fireId = null;
        this.isFiring = false;
        this.setFirePressed(false);
      }
    });
  }

  private updateStick(pointer: Phaser.Input.Pointer): void {
    const bx = this.leftBase.x;
    const by = this.leftBase.y;

    const dx = pointer.x - bx;
    const dy = pointer.y - by;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < DEAD_ZONE) {
      this.left.dx = 0;
      this.left.dy = 0;
      this.left.force = 0;
      this.left.angle = 0;
      this.leftThumb.setPosition(bx, by);
      return;
    }

    const clamped = Math.min(dist, STICK_RADIUS);
    const nx = dx / dist;
    const ny = dy / dist;

    this.left.dx = nx;
    this.left.dy = ny;
    this.left.force = (clamped - DEAD_ZONE) / (STICK_RADIUS - DEAD_ZONE);
    this.left.angle = Math.atan2(ny, nx);

    this.leftThumb.setPosition(bx + nx * clamped, by + ny * clamped);
  }

  private resetStickVisuals(): void {
    this.leftThumb.setPosition(this.leftBase.x, this.leftBase.y);
  }

  destroy(): void {
    this.leftBase.destroy();
    this.leftThumb.destroy();
    this.fireBtn.destroy();
    this.fireBtnRing.destroy();
    this.weaponButtons.forEach(b => b.destroy());
  }
}
