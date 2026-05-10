import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { ASSET_FRAMES, ASSET_KEYS } from '../resources/ResourceLoader';

export interface StickState {
  active: boolean;
  dx: number;
  dy: number;
  angle: number;
  force: number;
}

const STICK_RADIUS = 92;
const DEAD_ZONE = 16;
const TOUCH_DEPTH = 10000;
const CONTROL_Y = GAME_HEIGHT - 155;
const TOUCH_SIDE_SPLIT_X = GAME_WIDTH / 2;
const STICK_SAFE_MARGIN = STICK_RADIUS + 54;
const RIGHT_STICK_X = GAME_WIDTH - 150;
const RIGHT_STICK_Y = CONTROL_Y;
const PLACE_BUTTON_X = GAME_WIDTH - 116;
const PLACE_BUTTON_Y = GAME_HEIGHT - 304;
const PLACE_BUTTON_RADIUS = 34;
const PLACE_BUTTON_ICON_SIZE = 34;
const HAS_TOUCH_INPUT = navigator.maxTouchPoints > 0;
const WEAPON_BUTTON_W = 96;
const WEAPON_BUTTON_H = 76;
const WEAPON_ICON_SIZE = 42;
const WEAPON_SPACING = 112;
const WEAPON_BAR_Y = GAME_HEIGHT - 82;
const HUD_TOUCH_BLOCK_W = 350;
const HUD_TOUCH_BLOCK_H = 260;

export class DualStickControls {
  private scene: Phaser.Scene;

  // Left stick — movement
  private leftBase!: Phaser.GameObjects.Arc;
  private leftThumb!: Phaser.GameObjects.Arc;
  private leftId: number | null = null;
  public left: StickState = { active: false, dx: 0, dy: 0, angle: 0, force: 0 };

  // Right stick — aim/fire
  private rightBase!: Phaser.GameObjects.Arc;
  private rightThumb!: Phaser.GameObjects.Arc;
  private rightId: number | null = null;
  public right: StickState = { active: false, dx: 0, dy: 0, angle: 0, force: 0 };
  public isFiring: boolean = false;
  private rightReleased: boolean = false;
  private placeBtn!: Phaser.GameObjects.Arc;
  private placeBtnIcon!: Phaser.GameObjects.Image;
  private placeButtonEnabled: boolean = false;
  private placePressed: boolean = false;
  private touchListeners: Array<() => void> = [];

  // Weapon switch
  public onWeaponSwitch: ((index: number) => void) | null = null;
  private weaponButtons: Phaser.GameObjects.Container[] = [];
  private weaponButtonBgs: Phaser.GameObjects.Graphics[] = [];
  private weaponButtonZones: Phaser.GameObjects.Zone[] = [];
  private weaponAmmoTexts: Phaser.GameObjects.Text[] = [];
  private weaponHitZones: Phaser.Geom.Rectangle[] = [];
  private destroyed = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.scene.input.addPointer(2);
    this.createLeftStick();
    this.createRightStick();
    this.createPlaceButton();
    this.createWeaponBar();
    this.bindTouch();
  }

  // ─── LEFT STICK (Move) ──────────────────────

  private createLeftStick(): void {
    const lx = 150;
    const ly = CONTROL_Y;
    this.leftBase = this.scene.add.circle(lx, ly, STICK_RADIUS, 0xffffff, 0.15);
    this.leftThumb = this.scene.add.circle(lx, ly, 34, 0xffffff, 0.35);
    [this.leftBase, this.leftThumb].forEach(o => o.setScrollFactor(0).setDepth(TOUCH_DEPTH));
  }

  // ─── RIGHT STICK (Aim / Fire) ───────────────

  private createRightStick(): void {
    this.rightBase = this.scene.add.circle(RIGHT_STICK_X, RIGHT_STICK_Y, STICK_RADIUS, 0xff6666, 0.14);
    this.rightBase.setStrokeStyle(3, 0xff5555, 0.42);
    this.rightThumb = this.scene.add.circle(RIGHT_STICK_X, RIGHT_STICK_Y, 34, 0xff7777, 0.42);
    [this.rightBase, this.rightThumb].forEach(o => o.setScrollFactor(0).setDepth(TOUCH_DEPTH));
  }

  private setRightPressed(pressed: boolean): void {
    if (pressed) {
      this.rightThumb.setScale(1.12);
      this.rightBase.setStrokeStyle(4, 0xff4444, 0.72);
      this.rightThumb.setFillStyle(0xff4444, 0.62);
    } else {
      this.rightThumb.setScale(1);
      this.rightBase.setStrokeStyle(3, 0xff5555, 0.42);
      this.rightThumb.setFillStyle(0xff7777, 0.42);
    }
  }

  private createPlaceButton(): void {
    this.placeBtn = this.scene.add.circle(PLACE_BUTTON_X, PLACE_BUTTON_Y, PLACE_BUTTON_RADIUS, 0xff4a2b, 0.38);
    this.placeBtn.setStrokeStyle(3, 0xff7b55, 0.72);
    this.placeBtnIcon = this.scene.add.image(PLACE_BUTTON_X, PLACE_BUTTON_Y, ASSET_KEYS.weaponUiIcons, ASSET_FRAMES.weaponUi.barrel)
      .setDisplaySize(PLACE_BUTTON_ICON_SIZE, PLACE_BUTTON_ICON_SIZE);
    [this.placeBtn, this.placeBtnIcon].forEach(o => o.setScrollFactor(0).setDepth(TOUCH_DEPTH + 1));
    this.setPlaceButtonWeapon(null);
  }

  // ─── WEAPON BAR (dynamic, shows only unlocked weapons) ─

  private allLabels = ['PIS', 'UZI', 'SHG', 'GRN', 'BAR', 'RCK', 'RLG', 'AIR'];
  private allColors = [0x4cb7ff, 0x8d67ff, 0xffaa22, 0x80c744, 0xff5555, 0xff6640, 0x31d7ff, 0xffcc33];
  private iconFrameByWeapon: Record<string, string> = {
    pistol: ASSET_FRAMES.weaponUi.pistol,
    uzi: ASSET_FRAMES.weaponUi.uzi,
    shotgun: ASSET_FRAMES.weaponUi.shotgun,
    grenade: ASSET_FRAMES.weaponUi.grenade,
    barrel: ASSET_FRAMES.weaponUi.barrel,
    rocket: ASSET_FRAMES.weaponUi.rocket,
    railgun: ASSET_FRAMES.weaponUi.railgun,
    airstrike: ASSET_FRAMES.weaponUi.airstrike,
  };
  private shownIndices: number[] = []; // which weapon indices are currently shown
  private shownKeys: string[] = [];

  private createWeaponBar(): void {
    // Start empty — will be populated by updateWeaponBar()
  }

  /** Call when unlocked weapons change to rebuild the bar */
  public updateWeaponBar(unlocked: Set<string>, allKeys: readonly string[]): void {
    // Destroy old buttons
    this.weaponButtons.forEach(b => b.destroy());
    this.weaponButtonZones.forEach(z => z.destroy());
    this.weaponButtons = [];
    this.weaponButtonBgs = [];
    this.weaponButtonZones = [];
    this.weaponAmmoTexts = [];
    this.weaponHitZones = [];

    this.shownIndices = [];
    this.shownKeys = [];

    for (let i = 0; i < allKeys.length; i++) {
      if (!unlocked.has(allKeys[i])) continue;
      this.shownIndices.push(i);
      this.shownKeys.push(allKeys[i]);

      const j = this.weaponButtons.length;
      // Center the buttons
      // Recalculate: center the group
      const totalW = (unlocked.size - 1) * WEAPON_SPACING;
      const startX = GAME_WIDTH / 2 - totalW / 2;
      const actualX = startX + j * WEAPON_SPACING;

      const bg = this.scene.add.graphics();
      this.drawWeaponButtonBg(bg, false, this.allColors[i]);
      const children: Phaser.GameObjects.GameObject[] = [bg];
      const iconFrame = this.iconFrameByWeapon[allKeys[i]];
      const icon = this.scene.add.image(-22, -6, ASSET_KEYS.weaponUiIcons, iconFrame).setDisplaySize(WEAPON_ICON_SIZE, WEAPON_ICON_SIZE);
      children.push(icon);

      const txt = this.scene.add.text(25, -18, this.allLabels[i], {
        fontSize: '13px',
        color: '#' + this.allColors[i].toString(16).padStart(6, '0'),
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5);
      children.push(txt);

      const ammo = this.scene.add.text(25, 17, '', {
        fontSize: '17px',
        color: '#ffffff',
        fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
        stroke: '#000000',
        strokeThickness: 3,
      }).setOrigin(0.5);
      children.push(ammo);
      this.weaponAmmoTexts.push(ammo);

      const container = this.scene.add.container(actualX, WEAPON_BAR_Y, children);
      container.setSize(WEAPON_BUTTON_W, WEAPON_BUTTON_H);
      container.setDepth(TOUCH_DEPTH);
      container.setScrollFactor(0);

      const weaponIndex = i;
      const switchWeapon = (_pointer: Phaser.Input.Pointer, _localX: number, _localY: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        this.onWeaponSwitch?.(weaponIndex);
      };

      const hitZone = this.scene.add.zone(actualX, WEAPON_BAR_Y, WEAPON_BUTTON_W, WEAPON_BUTTON_H)
        .setScrollFactor(0)
        .setDepth(TOUCH_DEPTH + 2)
        .setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', switchWeapon);

      this.weaponButtons.push(container);
      this.weaponButtonBgs.push(bg);
      this.weaponButtonZones.push(hitZone);
      this.weaponHitZones.push(new Phaser.Geom.Rectangle(actualX - WEAPON_BUTTON_W / 2, WEAPON_BAR_Y - WEAPON_BUTTON_H / 2, WEAPON_BUTTON_W, WEAPON_BUTTON_H));
    }
  }

  public updateWeaponAmmo(ammoByWeapon: Partial<Record<string, string>>): void {
    this.weaponAmmoTexts.forEach((text, i) => {
      text.setText(ammoByWeapon[this.shownKeys[i]] ?? '');
    });
  }

  public highlightWeapon(index: number): void {
    this.weaponButtons.forEach((btn, i) => {
      const actualIdx = this.shownIndices[i] ?? i;
      const selected = actualIdx === index;
      this.drawWeaponButtonBg(this.weaponButtonBgs[i], selected, this.allColors[actualIdx] ?? 0xffffff);
      btn.setScale(selected ? 1.04 : 1);
    });
  }

  public setPlaceButtonWeapon(weaponKey: string | null): void {
    const frame = weaponKey ? this.iconFrameByWeapon[weaponKey] : undefined;
    this.placeButtonEnabled = Boolean(frame);
    if (frame) {
      this.placeBtnIcon.setFrame(frame);
      this.setPlaceButtonIconPressed(false);
    }
    this.placeBtn.setVisible(this.placeButtonEnabled);
    this.placeBtnIcon.setVisible(this.placeButtonEnabled);
  }

  private drawWeaponButtonBg(bg: Phaser.GameObjects.Graphics, selected: boolean, accentColor: number): void {
    bg.clear();
    const x = -WEAPON_BUTTON_W / 2;
    const y = -WEAPON_BUTTON_H / 2;
    bg.fillStyle(0x162231, selected ? 0.84 : 0.66);
    bg.fillRoundedRect(x, y, WEAPON_BUTTON_W, WEAPON_BUTTON_H, 12);
    bg.fillStyle(accentColor, selected ? 0.26 : 0.16);
    bg.fillRoundedRect(x + 6, y + WEAPON_BUTTON_H - 12, WEAPON_BUTTON_W - 12, 6, 3);
    bg.lineStyle(selected ? 3 : 2, selected ? 0xffffff : accentColor, selected ? 0.92 : 0.48);
    bg.strokeRoundedRect(x, y, WEAPON_BUTTON_W, WEAPON_BUTTON_H, 12);
    bg.lineStyle(1, 0xffffff, selected ? 0.28 : 0.12);
    bg.strokeRoundedRect(x + 4, y + 4, WEAPON_BUTTON_W - 8, WEAPON_BUTTON_H - 8, 9);
  }

  // ─── TOUCH BINDINGS ─────────────────────────

  private bindTouch(): void {
    const target = window;
    const options: AddEventListenerOptions = { passive: false };

    const onTouchStart = (event: TouchEvent) => {
      if (!HAS_TOUCH_INPUT || event.changedTouches.length === 0) return;
      let captured = false;
      for (const touch of Array.from(event.changedTouches)) {
        const point = this.clientToGame(touch.clientX, touch.clientY);
        if (point.x <= HUD_TOUCH_BLOCK_W && point.y <= HUD_TOUCH_BLOCK_H) {
          captured = true;
          continue;
        }

        const weaponIndex = this.getWeaponIndexAt(point.x, point.y);
        if (weaponIndex !== null) {
          this.onWeaponSwitch?.(weaponIndex);
          captured = true;
          continue;
        }

        if (this.isInsidePlaceButton(point.x, point.y)) {
          this.placePressed = true;
          this.setPlacePressed(true);
          captured = true;
          continue;
        }

        if (point.x >= TOUCH_SIDE_SPLIT_X) {
          if (this.rightId === null) {
            this.rightId = touch.identifier;
            this.right.active = true;
            this.isFiring = true;
            this.setRightStickCenter(point.x, point.y);
            this.updateStickFromPoint(this.right, this.rightBase, this.rightThumb, point.x, point.y);
            this.setRightPressed(true);
            captured = true;
          }
          continue;
        }

        if (this.leftId === null) {
          this.leftId = touch.identifier;
          this.left.active = true;
          this.setLeftStickCenter(point.x, point.y);
          this.updateStickFromPoint(this.left, this.leftBase, this.leftThumb, point.x, point.y);
          captured = true;
        }
      }
      if (captured) event.preventDefault();
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!HAS_TOUCH_INPUT || event.changedTouches.length === 0) return;
      let captured = false;
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier === this.leftId) {
          const point = this.clientToGame(touch.clientX, touch.clientY);
          this.updateStickFromPoint(this.left, this.leftBase, this.leftThumb, point.x, point.y);
          captured = true;
        }
        if (touch.identifier === this.rightId) {
          const point = this.clientToGame(touch.clientX, touch.clientY);
          this.updateStickFromPoint(this.right, this.rightBase, this.rightThumb, point.x, point.y);
          captured = true;
        }
      }
      if (captured) event.preventDefault();
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (!HAS_TOUCH_INPUT || event.changedTouches.length === 0) return;
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier === this.leftId) {
          this.releaseLeftStick();
        }
        if (touch.identifier === this.rightId) {
          this.releaseRightStick();
        }
        this.setPlacePressed(false);
      }
    };

    const onTouchCancel = (event: TouchEvent) => {
      if (!HAS_TOUCH_INPUT || event.changedTouches.length === 0) return;
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier === this.leftId) {
          this.releaseLeftStick();
        }
        if (touch.identifier === this.rightId) {
          this.cancelRightStick();
        }
      }
      this.setPlacePressed(false);
    };

    target.addEventListener('touchstart', onTouchStart, options);
    target.addEventListener('touchmove', onTouchMove, options);
    target.addEventListener('touchend', onTouchEnd, options);
    target.addEventListener('touchcancel', onTouchCancel, options);

    this.touchListeners = [
      () => target.removeEventListener('touchstart', onTouchStart, options),
      () => target.removeEventListener('touchmove', onTouchMove, options),
      () => target.removeEventListener('touchend', onTouchEnd, options),
      () => target.removeEventListener('touchcancel', onTouchCancel, options),
    ];
  }

  public consumeRightReleased(): boolean {
    const released = this.rightReleased;
    this.rightReleased = false;
    return released;
  }

  public consumePlacePressed(): boolean {
    const pressed = this.placePressed;
    this.placePressed = false;
    return pressed;
  }

  public resetInput(): void {
    this.releaseLeftStick();
    this.cancelRightStick();
    this.placePressed = false;
    this.setPlacePressed(false);
  }

  public isPointerOnWeaponBarDeadZone(x: number, y: number): boolean {
    return this.getWeaponIndexAt(x, y) !== null;
  }

  private getWeaponIndexAt(x: number, y: number): number | null {
    for (let i = 0; i < this.weaponHitZones.length; i++) {
      if (this.weaponHitZones[i].contains(x, y)) {
        return this.shownIndices[i] ?? null;
      }
    }
    return null;
  }

  private setLeftStickCenter(x: number, y: number): void {
    const safeX = Phaser.Math.Clamp(x, STICK_SAFE_MARGIN, TOUCH_SIDE_SPLIT_X - STICK_SAFE_MARGIN);
    const safeY = Phaser.Math.Clamp(y, STICK_SAFE_MARGIN, GAME_HEIGHT - STICK_SAFE_MARGIN);
    this.leftBase.setPosition(safeX, safeY);
    this.leftThumb.setPosition(safeX, safeY);
  }

  private setRightStickCenter(x: number, y: number): void {
    const safeX = Phaser.Math.Clamp(x, TOUCH_SIDE_SPLIT_X + STICK_SAFE_MARGIN, GAME_WIDTH - STICK_SAFE_MARGIN);
    const safeY = Phaser.Math.Clamp(y, STICK_SAFE_MARGIN, GAME_HEIGHT - STICK_SAFE_MARGIN);
    this.rightBase.setPosition(safeX, safeY);
    this.rightThumb.setPosition(safeX, safeY);
  }

  private updateStickFromPoint(
    stick: StickState,
    base: Phaser.GameObjects.Arc,
    thumb: Phaser.GameObjects.Arc,
    pointerX: number,
    pointerY: number,
  ): void {
    const bx = base.x;
    const by = base.y;

    const dx = pointerX - bx;
    const dy = pointerY - by;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < DEAD_ZONE) {
      stick.dx = 0;
      stick.dy = 0;
      stick.force = 0;
      thumb.setPosition(bx, by);
      return;
    }

    const clamped = Math.min(dist, STICK_RADIUS);
    const nx = dx / dist;
    const ny = dy / dist;

    stick.dx = nx;
    stick.dy = ny;
    stick.force = (clamped - DEAD_ZONE) / (STICK_RADIUS - DEAD_ZONE);
    stick.angle = Math.atan2(ny, nx);

    thumb.setPosition(bx + nx * clamped, by + ny * clamped);
  }

  private clientToGame(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.scene.game.canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? GAME_WIDTH / rect.width : 1;
    const scaleY = rect.height > 0 ? GAME_HEIGHT / rect.height : 1;
    return {
      x: Phaser.Math.Clamp((clientX - rect.left) * scaleX, 0, GAME_WIDTH),
      y: Phaser.Math.Clamp((clientY - rect.top) * scaleY, 0, GAME_HEIGHT),
    };
  }

  private releaseLeftStick(): void {
    this.leftId = null;
    this.left.active = false;
    this.left.dx = 0;
    this.left.dy = 0;
    this.left.force = 0;
    this.resetStickVisuals(this.leftBase, this.leftThumb);
  }

  private releaseRightStick(): void {
    this.rightId = null;
    this.right.active = false;
    this.right.dx = 0;
    this.right.dy = 0;
    this.right.force = 0;
    this.isFiring = false;
    this.rightReleased = true;
    this.setRightPressed(false);
    this.resetStickVisuals(this.rightBase, this.rightThumb);
  }

  private cancelRightStick(): void {
    this.rightId = null;
    this.right.active = false;
    this.right.dx = 0;
    this.right.dy = 0;
    this.right.force = 0;
    this.isFiring = false;
    this.setRightPressed(false);
    this.resetStickVisuals(this.rightBase, this.rightThumb);
  }

  private isInsidePlaceButton(x: number, y: number): boolean {
    if (!this.placeButtonEnabled) return false;
    return Phaser.Math.Distance.Between(x, y, PLACE_BUTTON_X, PLACE_BUTTON_Y) <= PLACE_BUTTON_RADIUS + 12;
  }

  private setPlacePressed(pressed: boolean): void {
    this.placeBtn.setScale(pressed ? 1.12 : 1);
    this.setPlaceButtonIconPressed(pressed);
    this.placeBtn.setFillStyle(pressed ? 0xff2e22 : 0xff4a2b, pressed ? 0.64 : 0.38);
  }

  private setPlaceButtonIconPressed(pressed: boolean): void {
    const size = PLACE_BUTTON_ICON_SIZE * (pressed ? 1.08 : 1);
    this.placeBtnIcon.setDisplaySize(size, size);
  }

  private resetStickVisuals(base: Phaser.GameObjects.Arc, thumb: Phaser.GameObjects.Arc): void {
    thumb.setPosition(base.x, base.y);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.touchListeners.forEach(remove => remove());
    this.touchListeners = [];
    this.leftBase.destroy();
    this.leftThumb.destroy();
    this.rightBase.destroy();
    this.rightThumb.destroy();
    this.placeBtn.destroy();
    this.placeBtnIcon.destroy();
    this.weaponButtons.forEach(b => b.destroy());
    this.weaponButtonZones.forEach(z => z.destroy());
  }
}
