import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, TILE_SIZE, WORLD, SPAWN, WEAPON_KEYS, type WeaponType } from '../config/constants';
import { WEAPON_DEFS, type WeaponLevelDef } from '../config/weapons';
import { createBoxyMap } from '../utils/mapgen';
import { DualStickControls } from '../utils/touch';
import { WeaponManager } from '../systems/WeaponManager';
import { WaveManager } from '../systems/WaveManager';
import type { SpawnEvent } from '../systems/WaveManager';
import { ComboManager } from '../systems/ComboManager';
import { SfxManager } from '../systems/SfxManager';
import { MusicManager } from '../systems/MusicManager';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { SlimeEnemy } from '../entities/SlimeEnemy';
import { Bullet } from '../entities/Bullet';
import { Pickup, type PickupData } from '../entities/Pickup';
import { ASSET_FRAMES, ASSET_KEYS, ASSET_SCALES } from '../resources/ResourceLoader';

const HUD_DEPTH = 10000;
const INITIAL_PICKUP_COUNT = 2;
const PICKUP_DROP_CHANCE = 0.22;
const MAX_ACTIVE_PICKUPS = 10;
const GRENADE_CHARGE_MIN_MS = 80;
const GRENADE_CHARGE_MAX_MS = 950;
const GRENADE_THROW_MIN_DISTANCE = 115;
const GRENADE_THROW_MAX_DISTANCE = 360;
const GRENADE_AIRTIME_MIN_MS = 420;
const GRENADE_AIRTIME_MAX_MS = 760;
const GRENADE_FUSE_AFTER_LAND_MS = 260;
const EIGHT_WAY_STEP = Math.PI / 4;
const UPGRADE_POPUP_X = GAME_WIDTH / 2;
const UPGRADE_POPUP_Y = GAME_HEIGHT - 148;
const NO_AMMO_POPUP_INTERVAL_MS = 650;

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private weaponMgr!: WeaponManager;
  private waveMgr!: WaveManager;
  private comboMgr!: ComboManager;
  private sfx!: SfxManager;
  private controls!: DualStickControls;

  private enemies!: Phaser.GameObjects.Group;
  private playerBullets!: Phaser.GameObjects.Group;
  private enemyBullets!: Phaser.GameObjects.Group;
  private pickups!: Phaser.GameObjects.Group;
  private walls!: Phaser.Physics.Arcade.StaticGroup;
  private barrels!: Phaser.Physics.Arcade.StaticGroup;

  private score: number = 0;

  // HUD
  private hudScore!: Phaser.GameObjects.Text;
  private hudWave!: Phaser.GameObjects.Text;
  private hudCombo!: Phaser.GameObjects.Text;
  private hudComboRing!: Phaser.GameObjects.Graphics;
  private hudComboLevel!: Phaser.GameObjects.Text;
  private hudWaveAnnounce!: Phaser.GameObjects.Text;
  private hudUnlockAnnounce!: Phaser.GameObjects.Text;
  private upgradePopup?: Phaser.GameObjects.Text;
  private noAmmoPopup?: Phaser.GameObjects.Text;
  private lastNoAmmoPopupAt = -Infinity;
  private pauseButtonBg!: Phaser.GameObjects.Graphics;
  private pauseButtonText!: Phaser.GameObjects.Text;
  private pauseButtonZone!: Phaser.GameObjects.Zone;
  private settingsButtonBg!: Phaser.GameObjects.Graphics;
  private settingsButtonIcon!: Phaser.GameObjects.Image;
  private settingsButtonZone!: Phaser.GameObjects.Zone;
  private exitButtonBg!: Phaser.GameObjects.Graphics;
  private exitButtonIcon!: Phaser.GameObjects.Image;
  private exitButtonZone!: Phaser.GameObjects.Zone;

  private gameOver: boolean = false;
  private isPaused: boolean = false;
  private fireAngle: number = 0;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd?: Record<'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;
  private spaceKey?: Phaser.Input.Keyboard.Key;
  private weaponHotkeys: Phaser.Input.Keyboard.Key[] = [];
  private fireHeldLastFrame: boolean = false;
  private grenadeChargeStartTime: number | null = null;
  private grenadeChargeAngle: number = 0;
  private grenadeChargeGuide?: Phaser.GameObjects.Graphics;
  private hudPointerHandler?: (pointer: Phaser.Input.Pointer) => void;
  private debugRenderHandler?: () => string;

  constructor() {
    super('Game');
  }

  create(): void {
    this.gameOver = false;
    this.isPaused = false;
    this.score = 0;
    this.fireAngle = 0;
    this.fireHeldLastFrame = false;
    this.grenadeChargeStartTime = null;
    this.grenadeChargeAngle = 0;
    this.lastNoAmmoPopupAt = -Infinity;
    this.weaponHotkeys = [];
    this.physics.world.resume();

    this.weaponMgr = new WeaponManager();
    this.comboMgr = new ComboManager();
    this.sfx = new SfxManager(this);
    this.sfx.unlock();
    this.input.once('pointerdown', () => this.sfx.unlock());
    this.input.keyboard?.once('keydown', () => this.sfx.unlock());
    MusicManager.play(this, ASSET_KEYS.gameBgm);

    this.createGroups();
    this.buildMap();
    this.createPlayer();
    this.createHUD();

    this.waveMgr = new WaveManager(this, this.mapData.doorPositions);
    this.waveMgr.canSpawn = () => this.getActiveGroupChildren(this.enemies).length < this.waveMgr.onScreenCap;
    this.waveMgr.onSpawnReady = (e) => this.spawnEnemy(e);
    this.waveMgr.onWaveComplete = () => {
      this.waveMgr.startNextWave();
      // Check for weapon unlocks by wave number (§7.1)
      const newlyUnlocked = this.weaponMgr.unlockByWave(this.waveMgr.currentWave);
      if (newlyUnlocked.length > 0) {
        this.showUnlockAnnouncement(newlyUnlocked);
        this.controls.updateWeaponBar(this.weaponMgr.unlocked, WEAPON_KEYS);
        this.controls.highlightWeapon(this.weaponMgr.currentIndex);
      }
    };

    this.setupCollisions();
    this.setupControls();
    this.registerShutdownCleanup();

    this.waveMgr.startFirstWave();
    this.showWaveAnnouncement();
    this.installDebugHooks();
  }

  private installDebugHooks(): void {
    const win = window as typeof window & { render_game_to_text?: () => string };
    this.debugRenderHandler = () => JSON.stringify({
      scene: 'Game',
      score: this.score,
      wave: this.waveMgr?.currentWave ?? 0,
      enemiesLeft: this.waveMgr?.enemiesLeft ?? 0,
      gameOver: this.gameOver,
      paused: this.isPaused,
      player: this.player ? {
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        hp: this.player.hp,
        dead: this.player.isDead,
        weapon: this.weaponMgr.currentWeaponKey,
        ammo: this.weaponMgr.getCurrentAmmo(),
        aimDeg: Math.round(Phaser.Math.RadToDeg(this.fireAngle)),
      } : null,
      enemies: this.getActiveGroupChildren(this.enemies)
        .slice(0, 12)
        .map((obj) => {
          const enemy = obj as SlimeEnemy;
          return {
            type: enemy.enemyType,
            x: Math.round(enemy.x),
            y: Math.round(enemy.y),
            hp: enemy.hp,
          };
        }),
      bullets: this.getActiveGroupChildren(this.playerBullets).length,
      enemyBullets: this.getActiveGroupChildren(this.enemyBullets).length,
      pickups: this.getActiveGroupChildren(this.pickups).length,
    debugCounts: {
        displayList: this.children.list.length,
        tweens: this.tweens.getTweens().length,
        updateList: this.sys.updateList.length,
        enemiesTotal: this.enemies?.getChildren().length ?? 0,
        enemiesActive: this.getActiveGroupChildren(this.enemies).length,
        playerBulletsTotal: this.playerBullets?.getChildren().length ?? 0,
        playerBulletsActive: this.getActiveGroupChildren(this.playerBullets).length,
        enemyBulletsTotal: this.enemyBullets?.getChildren().length ?? 0,
        enemyBulletsActive: this.getActiveGroupChildren(this.enemyBullets).length,
        pickupsTotal: this.pickups?.getChildren().length ?? 0,
        pickupsActive: this.getActiveGroupChildren(this.pickups).length,
        barrelsTotal: this.barrels?.getChildren().length ?? 0,
      },
      unlockedWeapons: [...(this.weaponMgr?.unlocked ?? [])],
      note: 'origin top-left, x right, y down',
    });
    win.render_game_to_text = this.debugRenderHandler;
  }

  private getActiveGroupChildren(group?: Phaser.GameObjects.Group): Phaser.GameObjects.GameObject[] {
    try {
      return group?.getChildren().filter((obj) => obj.active) ?? [];
    } catch {
      return [];
    }
  }

  // ─── MAP ────────────────────────────────────

  private mapData!: ReturnType<typeof createBoxyMap>;

  private buildMap(): void {
    const data = createBoxyMap();
    this.mapData = data;

    const worldW = WORLD.TILES_X * TILE_SIZE;
    const worldH = WORLD.TILES_Y * TILE_SIZE;

    this.drawAtlasGround(worldW, worldH);

    this.walls = this.physics.add.staticGroup();
    this.barrels = this.physics.add.staticGroup();

    for (let y = 0; y < data.height; y++) {
      for (let x = 0; x < data.width; x++) {
        const tile = data.tiles[y][x];
        const px = x * TILE_SIZE + TILE_SIZE / 2;
        const py = y * TILE_SIZE + TILE_SIZE / 2;

        if (tile === 1) {
          const w = this.walls.create(px, py + 12, ASSET_KEYS.placeables, ASSET_FRAMES.placeable.mines) as Phaser.Physics.Arcade.Sprite;
          w.setOrigin(0.5, 1).setScale(0.46).setSize(44, 24).setOffset((w.frame.width - 44) / 2, w.frame.height - 30).setDepth(py + 12).refreshBody();
        } else if (tile === 2) {
          this.add.image(px, py + 26, ASSET_KEYS.placeables, ASSET_FRAMES.placeable.firePatch)
            .setOrigin(0.5, 1)
            .setScale(0.34)
            .setAlpha(0.65)
            .setDepth(py + 20);
        } else if (tile === 3) {
          const b = this.barrels.create(px, py, ASSET_KEYS.placeables, ASSET_FRAMES.placeable.barrel) as Phaser.Physics.Arcade.Sprite;
          this.configureBarrel(b, py);
        }
      }
    }

    for (const slot of data.pickupSlots.slice(0, INITIAL_PICKUP_COUNT)) {
      const px = slot.x * TILE_SIZE + TILE_SIZE / 2;
      const py = slot.y * TILE_SIZE + TILE_SIZE / 2;
      const p = new Pickup(this);
      const pickupData: PickupData = slot === data.pickupSlots[0]
        ? { type: 'health', value: 25 }
        : { type: 'ammo', value: 40, weapon: 'uzi' };
      p.spawn(px, py, pickupData);
      this.pickups.add(p);
    }

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
  }

  private drawAtlasGround(worldW: number, worldH: number): void {
    this.add.rectangle(worldW / 2, worldH / 2, worldW + 360, worldH + 360, 0xdfb868, 1).setDepth(-42);

    const stepX = 52;
    const stepY = 20;
    const tileW = 60;
    const tileH = 45;
    const frames = ASSET_FRAMES.ground.base.filter(frame => frame !== 'sand-cracked.png');
    const grassFrames = ASSET_FRAMES.ground.edge;

    for (let y = -stepY * 5; y < worldH + stepY * 6; y += stepY) {
      const row = Math.round((y + stepY) / stepY);
      for (let x = -stepX * 4; x < worldW + stepX * 5; x += stepX) {
        const col = Math.round((x + stepX) / stepX);
        const staggerX = x + (row % 2) * (stepX / 2);
        const edgeBand = Math.min(staggerX, worldW - staggerX, y, worldH - y);
        const nearEdge = edgeBand < 210;
        const edgeGrassScatter = !nearEdge && edgeBand < 380 && this.isEdgeGrassScatter(col, row, edgeBand);
        const centerGrassPatch = !nearEdge && !edgeGrassScatter && this.isCenterGrassPatch(col, row);
        const framePool = nearEdge || edgeGrassScatter || centerGrassPatch ? grassFrames : frames;
        const frame = framePool[Math.abs((col * 3 + row * 5) % framePool.length)];
        this.add.image(staggerX, y, ASSET_KEYS.ground, frame)
          .setDisplaySize(tileW, tileH)
          .setAlpha(nearEdge ? 0.58 : edgeGrassScatter ? 0.38 : centerGrassPatch ? 0.24 : 0.16)
          .setDepth(-30);
      }
    }

    for (let y = 50; y < worldH; y += 210) {
      for (let x = 70; x < worldW; x += 250) {
        if (x > 290 && x < worldW - 290 && y > 210 && y < worldH - 210) continue;
        const decorFrames = ASSET_FRAMES.ground.edgeDecoration;
        const frame = decorFrames[Math.abs((x + y) % decorFrames.length)];
        this.add.image(x, y, ASSET_KEYS.groundDecor, frame)
          .setOrigin(0.5, 1)
          .setScale(0.58 + (Math.abs((x * 7 + y * 11) % 16) / 100))
          .setAlpha(0.9)
          .setDepth(y - 120);
      }
    }

    const centerDecorFrames = ASSET_FRAMES.ground.centerDecoration;
    for (let y = 180; y < worldH - 180; y += 118) {
      for (let x = 210; x < worldW - 210; x += 148) {
        const hash = Math.abs((x * 37 + y * 53 + Math.floor(x / 11) * Math.floor(y / 13)) % 100);
        if (hash > 42) continue;
        const frame = centerDecorFrames[hash % centerDecorFrames.length];
        const jitterX = ((hash % 9) - 4) * 8;
        const jitterY = ((hash % 7) - 3) * 6;
        this.add.image(x + jitterX, y + jitterY, ASSET_KEYS.groundDecor, frame)
          .setOrigin(0.5, 1)
          .setScale(0.34 + (hash % 11) / 100)
          .setAlpha(0.58)
          .setDepth(y - 90);
      }
    }
  }

  private isCenterGrassPatch(col: number, row: number): boolean {
    const clusterA = Math.floor((col + row * 2) / 9);
    const clusterB = Math.floor((row - col) / 7);
    const clusterHash = Math.abs((clusterA * 41 + clusterB * 67) % 100);
    if (clusterHash > 10) return false;

    const localX = Math.abs((col % 9) - 4);
    const localY = Math.abs((row % 7) - 3);
    return localX + localY < 3;
  }

  private isEdgeGrassScatter(col: number, row: number, edgeBand: number): boolean {
    const band = Math.max(0, Math.floor((edgeBand - 210) / 42));
    const hash = Math.abs((col * 53 + row * 97 + band * 29) % 100);
    const local = Math.abs(((col + row * 2) % 7) - 3);
    const threshold = band === 0 ? 46 : band === 1 ? 30 : band === 2 ? 16 : 8;
    return hash < threshold && local < 3;
  }

  // ─── GROUPS ─────────────────────────────────

  private createGroups(): void {
    this.enemies = this.add.group({ runChildUpdate: false });
    this.playerBullets = this.add.group({ runChildUpdate: false });
    this.enemyBullets = this.add.group({ runChildUpdate: false });
    this.pickups = this.add.group({ runChildUpdate: false });
  }

  // ─── PLAYER ─────────────────────────────────

  private createPlayer(): void {
    const cx = WORLD.TILES_X / 2 * TILE_SIZE;
    const cy = WORLD.TILES_Y / 2 * TILE_SIZE;
    this.player = new Player(this, cx, cy);
    this.cameras.main.startFollow(this.player, true, 1, 1);
    this.cameras.main.roundPixels = false;
  }

  // ─── HUD (original style: score top center) ─

  private createHUD(): void {
    this.hudScore = this.add.text(GAME_WIDTH / 2, 0, '000000000000', {
      fontSize: '54px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 5,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(HUD_DEPTH);

    this.hudWave = this.add.text(GAME_WIDTH - 18, 14, '', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(HUD_DEPTH);

    this.hudComboRing = this.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH - 1);
    this.hudCombo = this.add.text(GAME_WIDTH / 2 + 176, 82, '', {
      fontSize: '31px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH);

    this.hudComboLevel = this.add.text(GAME_WIDTH / 2 + 176, 104, '', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH);

    // Wave announcement (center screen)
    this.hudWaveAnnounce = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, '', {
      fontSize: '48px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH + 10).setAlpha(0);

    // Unlock announcement (center screen, below wave announce)
    this.hudUnlockAnnounce = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, '', {
      fontSize: '28px',
      color: '#28ff00',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH + 10).setAlpha(0);

    this.createPauseButton();
    this.createSettingsButton();
    this.createExitButton();
  }

  private createPauseButton(): void {
    const x = 45;
    const y = 45;
    const size = 66;
    this.pauseButtonBg = this.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH + 24);
    this.drawPauseButton(false);

    this.pauseButtonText = this.add.text(x, y, 'II', {
      fontSize: '30px',
      color: '#ffffff',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH + 25);

    this.pauseButtonZone = this.add.zone(x, y, size + 18, size + 18)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 26)
      .setInteractive({ useHandCursor: true });
    this.pauseButtonZone.on('pointerover', () => this.drawPauseButton(true));
    this.pauseButtonZone.on('pointerout', () => this.drawPauseButton(false));
    this.pauseButtonZone.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.pauseGame();
    });
  }

  private drawPauseButton(hovered: boolean): void {
    const x = 12;
    const y = 12;
    const size = 66;
    this.pauseButtonBg.clear();
    this.pauseButtonBg.fillStyle(0x162231, hovered ? 0.78 : 0.62);
    this.pauseButtonBg.fillRoundedRect(x, y, size, size, 14);
    this.pauseButtonBg.lineStyle(2, hovered ? 0xffffff : 0x4cb7ff, hovered ? 0.88 : 0.56);
    this.pauseButtonBg.strokeRoundedRect(x, y, size, size, 14);
    this.pauseButtonBg.lineStyle(1, 0xffffff, 0.16);
    this.pauseButtonBg.strokeRoundedRect(x + 5, y + 5, size - 10, size - 10, 10);
  }

  private createSettingsButton(): void {
    const x = 132;
    const y = 45;
    const size = 66;
    this.settingsButtonBg = this.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH + 24);
    this.drawSettingsButton(false);
    this.settingsButtonIcon = this.add.image(x, y, ASSET_KEYS.settingsIcon)
      .setDisplaySize(40, 40)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 25);

    this.settingsButtonZone = this.add.zone(x, y, size + 18, size + 18)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 26)
      .setInteractive({ useHandCursor: true });
    this.settingsButtonZone.on('pointerover', () => this.drawSettingsButton(true));
    this.settingsButtonZone.on('pointerout', () => this.drawSettingsButton(false));
    this.settingsButtonZone.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.openSettings();
    });
  }

  private drawSettingsButton(hovered: boolean): void {
    const x = 99;
    const y = 12;
    const size = 66;
    this.settingsButtonBg.clear();
    this.settingsButtonBg.fillStyle(0x162231, hovered ? 0.78 : 0.62);
    this.settingsButtonBg.fillRoundedRect(x, y, size, size, 14);
    this.settingsButtonBg.lineStyle(2, hovered ? 0xffffff : 0xffcc33, hovered ? 0.88 : 0.62);
    this.settingsButtonBg.strokeRoundedRect(x, y, size, size, 14);
    this.settingsButtonBg.lineStyle(1, 0xffffff, 0.16);
    this.settingsButtonBg.strokeRoundedRect(x + 5, y + 5, size - 10, size - 10, 10);
  }

  private createExitButton(): void {
    const x = 219;
    const y = 45;
    const size = 66;
    this.exitButtonBg = this.add.graphics().setScrollFactor(0).setDepth(HUD_DEPTH + 24);
    this.drawExitButton(false);
    this.exitButtonIcon = this.add.image(x, y, ASSET_KEYS.exitIcon)
      .setDisplaySize(40, 40)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 25);

    this.exitButtonZone = this.add.zone(x, y, size + 18, size + 18)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 26)
      .setInteractive({ useHandCursor: true });
    this.exitButtonZone.on('pointerover', () => this.drawExitButton(true));
    this.exitButtonZone.on('pointerout', () => this.drawExitButton(false));
    this.exitButtonZone.on('pointerdown', (_pointer: Phaser.Input.Pointer, _lx: number, _ly: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.confirmExitToMenu();
    });
  }

  private drawExitButton(hovered: boolean): void {
    const x = 186;
    const y = 12;
    const size = 66;
    this.exitButtonBg.clear();
    this.exitButtonBg.fillStyle(0x162231, hovered ? 0.78 : 0.62);
    this.exitButtonBg.fillRoundedRect(x, y, size, size, 14);
    this.exitButtonBg.lineStyle(2, hovered ? 0xffffff : 0xff6a55, hovered ? 0.88 : 0.62);
    this.exitButtonBg.strokeRoundedRect(x, y, size, size, 14);
    this.exitButtonBg.lineStyle(1, 0xffffff, 0.16);
    this.exitButtonBg.strokeRoundedRect(x + 5, y + 5, size - 10, size - 10, 10);
  }

  // ─── COLLISIONS ─────────────────────────────

  private setupCollisions(): void {
    // All collide with walls + barrels
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.barrels);
    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.collider(this.enemies, this.barrels);

    // Player bullets vs walls — destroy bullet
    this.physics.add.collider(this.playerBullets, this.walls, (_bullet) => {
      const b = _bullet as Bullet;
      if (b.bulletData?.explosionRadius) this.handleExplosiveImpact(b);
      else b.deactivate();
    });

    // Player bullets vs barrels — explode barrel, destroy bullet
    this.physics.add.overlap(this.playerBullets, this.barrels, (_bullet, _barrel) => {
      const b = _bullet as Bullet;
      const barrel = _barrel as Phaser.Physics.Arcade.Sprite;
      if (!b.active || !barrel.active) return;

      if (b.bulletData?.explosionRadius) {
        this.handleExplosiveImpact(b);
      } else {
        this.explodeBarrel(barrel);
        b.deactivate();
      }
    });

    // Player bullets vs enemies
    this.physics.add.overlap(this.playerBullets, this.enemies, (_bullet, _enemy) => {
      const b = _bullet as Bullet;
      const e = _enemy as SlimeEnemy;
      if (!b.active || !e.active) return;
      this.resolvePlayerBulletHit(b, e);
    });

    // Enemy bullets vs walls & barrels
    this.physics.add.collider(this.enemyBullets, this.walls, (_bullet) => {
      (_bullet as Bullet).deactivate();
    });
    this.physics.add.overlap(this.enemyBullets, this.barrels, (_bullet, _barrel) => {
      const barrel = _barrel as Phaser.Physics.Arcade.Sprite;
      if (!barrel.active) return;
      this.explodeBarrel(barrel);
      (_bullet as Bullet).deactivate();
    });

    // Enemy bullets vs player
    this.physics.add.overlap(this.enemyBullets, this.player, (_bullet) => {
      const b = _bullet as Bullet;
      if (!b.active) return;

      const isDead = this.applyPlayerDamage(b.bulletData.damage, true);
      b.deactivate();

      if (!isDead) this.sfx.playerHurt();
    });

    // Player vs pickups
    this.physics.add.overlap(this.player, this.pickups, (_player, _pickup) => {
      const p = _pickup as Pickup;
      if (!p.active) return;

      const data = p.pickupData;
      if (data.type === 'health') {
        const hpBefore = this.player.hp;
        this.player.heal(data.value);
        const healed = this.player.hp - hpBefore;
        this.showPickupPopup(p.x, p.y, healed > 0 ? `HP +${healed}` : 'HP Full', 0x3dff7a);
      } else if (data.type === 'ammo' && data.weapon) {
        const added = this.weaponMgr.addAmmo(data.weapon, data.value);
        const weaponName = WEAPON_DEFS[data.weapon].name;
        this.showPickupPopup(p.x, p.y, added > 0 ? `${weaponName} +${added}` : `${weaponName} Full`, 0x7fd8ff);
      }

      this.sfx.pickup();
      p.deactivate();
    });

    // Melee contact
    this.physics.add.overlap(this.player, this.enemies, (_player, _enemy) => {
      const e = _enemy as SlimeEnemy;
      if (!e.active || e.isRanged || !e.canAttack()) return;

      this.handleMeleeEnemyAttack(e);
    });
  }

  private applyPlayerDamage(amount: number, applyComboPenalty: boolean): boolean {
    if (this.gameOver || this.player.isDead) {
      if (!this.gameOver) this.onPlayerDeath();
      return true;
    }

    const hpBefore = this.player.hp;
    const isDead = this.player.takeDamage(amount);
    if (isDead) {
      this.onPlayerDeath();
      return true;
    }

    if (applyComboPenalty && this.player.hp < hpBefore) this.comboMgr.onHit(this.time.now);
    return false;
  }

  private handleMeleeEnemyAttack(enemy: SlimeEnemy): void {
    if (!enemy.active || enemy.isRanged || !enemy.canAttack()) return;

    enemy.markAttacked();
    const isDead = this.applyPlayerDamage(enemy.damage, true);
    if (!isDead) this.sfx.playerHurt();
  }

  // ─── BARREL EXPLOSION ───────────────────────

  private explodeBarrel(barrel: Phaser.Physics.Arcade.Sprite): void {
    if (!barrel.active) return;
    const bx = barrel.x;
    const by = barrel.y;
    barrel.setActive(false).setVisible(false);
    (barrel.body as Phaser.Physics.Arcade.Body).enable = false;
    this.sfx.explosion();

    this.showExplosionVisual(bx, by, 96, 0xff6600);

    // Screen shake proportional to distance from player
    const playerDist = Phaser.Math.Distance.Between(bx, by, this.player.x, this.player.y);
    if (playerDist < 200) {
      this.cameras.main.shake(150, 0.005);
    }

    // Barrel explosion stats (§11.2: distance-based damage decay)
    const blastRadius = 96; // 2.4 tiles
    const blastDamage = 50; // base barrel damage (§4.2)
    const ring1 = blastRadius * 0.3; // 0-30%: 100% damage
    const ring2 = blastRadius * 0.7; // 30-70%: 70% damage
    // 70-100%: 40% damage

    [...this.enemies.getChildren()].forEach((obj) => {
      const e = obj as SlimeEnemy;
      if (!e.active) return;
      const dist = Phaser.Math.Distance.Between(bx, by, e.x, e.y);
      if (dist <= blastRadius) {
        let dmgMult = 0.4;
        if (dist <= ring1) dmgMult = 1.0;
        else if (dist <= ring2) dmgMult = 0.7;
        const dead = e.takeDamage(Math.floor(blastDamage * dmgMult));
        if (dead) {
          this.onEnemyKilled(e);
        }
      }
    });

    // Damage player based on distance (§4.2: barrel explosion = 50)
    this.applyExplosionDamageToPlayer(bx, by, blastRadius, blastDamage);

    // Chain explosions — check nearby barrels with 0.1s stagger (§11.3)
    const chainDelay = 100;
    let chainCount = 0;
    [...this.barrels.getChildren()].forEach((obj) => {
      const other = obj as Phaser.Physics.Arcade.Sprite;
      if (!other.active || other === barrel || chainCount >= 20) return;
      const dist = Phaser.Math.Distance.Between(bx, by, other.x, other.y);
      if (dist <= blastRadius * 1.5) {
        chainCount++;
        this.time.delayedCall(chainDelay * chainCount, () => {
          if (other.active) this.explodeBarrel(other);
        });
      }
    });
  }

  private explodeProjectile(bullet: Bullet): void {
    if (!bullet.active) return;
    const x = bullet.x;
    const y = bullet.y;
    const radius = bullet.bulletData.explosionRadius ?? 72;
    const damage = bullet.bulletData.explosionDamage ?? bullet.bulletData.damage;
    const weapon = bullet.bulletData.weapon;
    const isRocket = weapon === 'rocket';
    const color = weapon === 'grenade' ? 0xff6600 : isRocket ? 0xff2a18 : bullet.bulletData.color;
    bullet.deactivate();
    this.sfx.explosion();

    this.showExplosionVisual(x, y, radius, color);

    if (weapon === 'grenade') {
      this.applyExplosionDamageToPlayer(x, y, radius, damage * 0.5);
    }

    [...this.enemies.getChildren()].forEach((obj) => {
      const e = obj as SlimeEnemy;
      if (!e.active) return;
      const dist = Phaser.Math.Distance.Between(x, y, e.x, e.y);
      if (dist > radius) return;
      const falloff = Phaser.Math.Clamp(1 - dist / radius, isRocket ? 0.72 : 0.35, 1);
      const knockbackAngle = Math.atan2(e.y - y, e.x - x);
      const knockbackStrength = isRocket
        ? Phaser.Math.Linear(1.45, 0.65, dist / radius)
        : Phaser.Math.Linear(0.9, 0.3, dist / radius);
      const dead = e.takeDamage(Math.round(damage * falloff));
      if (!dead) e.applyKnockback(knockbackAngle, knockbackStrength);
      if (dead) this.onEnemyKilled(e);
    });

    [...this.barrels.getChildren()].forEach((obj) => {
      const barrel = obj as Phaser.Physics.Arcade.Sprite;
      if (!barrel.active) return;
      if (Phaser.Math.Distance.Between(x, y, barrel.x, barrel.y) <= radius * 0.7) {
        this.explodeBarrel(barrel);
      }
    });
  }

  private showExplosionVisual(x: number, y: number, radius: number, color: number): void {
    const flash = this.add.circle(x, y, Math.max(24, radius * 0.32), color, 0.78).setDepth(y + 70);
    this.tweens.add({
      targets: flash,
      scaleX: 3,
      scaleY: 3,
      alpha: 0,
      duration: 350,
      onComplete: () => flash.destroy(),
    });
  }

  private applyExplosionDamageToPlayer(x: number, y: number, radius: number, damage: number): void {
    const playerDist = Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y);
    if (playerDist > radius) return;

    const ring1 = radius * 0.3;
    const ring2 = radius * 0.7;
    let dmgMult = 0.4;
    if (playerDist <= ring1) dmgMult = 1.0;
    else if (playerDist <= ring2) dmgMult = 0.7;
    this.applyPlayerDamage(Math.floor(damage * dmgMult), true);
  }

  // ─── CONTROLS ───────────────────────────────

  private setupControls(): void {
    this.controls = new DualStickControls(this);
    this.setupKeyboard();
    this.setupHudPointerHandler();
    this.controls.updateWeaponBar(this.weaponMgr.unlocked, WEAPON_KEYS);
    this.controls.onWeaponSwitch = (i) => {
      this.weaponMgr.switchWeapon(i);
      this.controls.highlightWeapon(i);
      this.updatePlacementButton();
      this.cancelGrenadeCharge();
      this.fireHeldLastFrame = false;
    };
    this.controls.highlightWeapon(0);
    this.updatePlacementButton();
  }

  private setupHudPointerHandler(): void {
    this.hudPointerHandler = (pointer: Phaser.Input.Pointer) => {
      if (this.gameOver || this.isPaused) return;
      const x = pointer.x;
      const y = pointer.y;
      if (y < 3 || y > 87) return;

      if (x >= 3 && x <= 87) {
        this.pauseGame();
      } else if (x >= 90 && x <= 174) {
        this.openSettings();
      } else if (x >= 177 && x <= 261) {
        this.confirmExitToMenu();
      }
    };
    this.input.on('pointerdown', this.hudPointerHandler, this);
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    this.cursors = kb.createCursorKeys();
    this.wasd = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.spaceKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.weaponHotkeys = WEAPON_KEYS.map((_, i) => kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE + i));
    kb.on('keydown-P', this.pauseGame, this);
    kb.on('keydown-ESC', this.pauseGame, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      kb.off('keydown-P', this.pauseGame, this);
      kb.off('keydown-ESC', this.pauseGame, this);
    });
  }

  public pauseGame(): void {
    if (this.gameOver || this.isPaused) return;
    this.isPaused = true;
    this.cancelGrenadeCharge();
    this.fireHeldLastFrame = false;
    this.controls.resetInput();
    this.physics.world.pause();
    this.scene.launch('Pause');
    this.scene.bringToTop('Pause');
    this.scene.pause();
  }

  public openSettings(): void {
    if (this.gameOver || this.isPaused) return;
    this.isPaused = true;
    this.cancelGrenadeCharge();
    this.fireHeldLastFrame = false;
    this.controls.resetInput();
    this.physics.world.pause();
    this.scene.launch('AudioSettings');
    this.scene.bringToTop('AudioSettings');
    this.scene.pause();
  }

  public confirmExitToMenu(): void {
    if (this.gameOver || this.isPaused) return;
    this.isPaused = true;
    this.cancelGrenadeCharge();
    this.fireHeldLastFrame = false;
    this.controls.resetInput();
    this.physics.world.pause();
    this.scene.launch('ExitConfirm');
    this.scene.bringToTop('ExitConfirm');
    this.scene.pause();
  }

  public exitToMenu(): void {
    const manager = this.scene.manager;
    this.isPaused = false;
    this.fireHeldLastFrame = false;
    this.cancelGrenadeCharge();
    this.controls?.resetInput();
    this.physics.world.resume();
    this.scene.stop('Pause');
    this.scene.stop('AudioSettings');
    this.scene.stop('ExitConfirm');
    this.scene.stop();
    manager.remove('Game');
    manager.run('Menu');
  }

  public resumeGame(): void {
    if (!this.isPaused || this.gameOver) return;
    this.isPaused = false;
    this.fireHeldLastFrame = false;
    this.physics.world.resume();
    this.scene.resume();
  }

  // ─── ENEMY SPAWNING ─────────────────────────

  private spawnEnemy(event: SpawnEvent): void {
    // Door flash/glow telegraph
    if (event.door) {
      const flash = this.add.circle(event.door.px, event.door.py, 18, 0xff2a16, 0.45).setDepth(event.door.py + 5);
      this.tweens.add({
        targets: flash,
        scaleX: 2, scaleY: 2, alpha: 0,
        duration: SPAWN.SPAWN_ANIM_DELAY,
        onComplete: () => flash.destroy(),
      });
    }

    this.time.delayedCall(SPAWN.SPAWN_ANIM_DELAY, () => {
      const enemy = new SlimeEnemy(this, event.x, event.y, event.type);
      this.enemies.add(enemy);
    });
  }

  // ─── GAME LOOP ──────────────────────────────

  update(time: number, delta: number): void {
    if (this.gameOver || this.isPaused) return;
    this.cameras.main.roundPixels = false;

    this.handleInput();
    this.updateEnemyAI();
    this.updateTimedExplosives();
    this.checkPlayerBulletVisualHits();
    // Update weapon levels based on combo multiplier
    const currentWeapon = this.weaponMgr.currentWeaponKey;
    const prevLevel = this.weaponMgr.getCurrentLevel();
    const prevLevelDef = this.weaponMgr.getCurrentLevelDef();
    this.comboMgr.update(time, delta);
    const upgrades = this.weaponMgr.updateWeaponLevels(this.comboMgr.combo);
    const currentUpgrade = upgrades.find(upgrade => upgrade.weapon === currentWeapon);
    if (currentUpgrade && currentUpgrade.level > prevLevel) {
      this.showUpgradeFlash();
      this.showWeaponUpgradePopup(currentWeapon, prevLevelDef, this.weaponMgr.getCurrentLevelDef());
    }
    this.updateHUD();
  }

  private handleInput(): void {
    const { left } = this.controls;
    const currentWeapon = this.weaponMgr.currentWeaponKey;

    let moveDx = left.active ? left.dx : 0;
    let moveDy = left.active ? left.dy : 0;
    let firePressed = this.controls.isFiring && !this.isPlacementWeapon(currentWeapon);
    let mousePlacePressed = false;
    const placePressed = this.controls.consumePlacePressed();
    let activeAimAngle: number | null = null;
    let movementAimAngle: number | null = left.active && left.force > 0 ? left.angle : null;

    if (this.controls.right.active && this.controls.right.force > 0) {
      activeAimAngle = this.controls.right.angle;
    }

    if (this.cursors && this.wasd) {
      let kdx = 0, kdy = 0;

      if (this.cursors.left.isDown || this.wasd.a.isDown) kdx = -1;
      else if (this.cursors.right.isDown || this.wasd.d.isDown) kdx = 1;
      if (this.cursors.up.isDown || this.wasd.w.isDown) kdy = -1;
      else if (this.cursors.down.isDown || this.wasd.s.isDown) kdy = 1;

      if (kdx !== 0 || kdy !== 0) {
        moveDx = kdx;
        moveDy = kdy;
        movementAimAngle = Math.atan2(kdy, kdx);
      }

      if (this.spaceKey?.isDown) {
        firePressed = true;
      }

      const pointer = this.input.activePointer;
      if (this.isMousePointer(pointer) && pointer.isDown && this.isGameplayMousePointer(pointer)) {
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        activeAimAngle = Math.atan2(worldPoint.y - this.player.y, worldPoint.x - this.player.x);
        if (this.isPlacementWeapon(currentWeapon)) {
          mousePlacePressed = true;
        } else {
          firePressed = true;
        }
      }

      // Weapon switch keys (1-8)
      for (let i = 0; i < WEAPON_KEYS.length; i++) {
        if (this.weaponHotkeys[i] && Phaser.Input.Keyboard.JustDown(this.weaponHotkeys[i])) {
          this.weaponMgr.switchWeapon(i);
          this.controls.highlightWeapon(i);
          this.updatePlacementButton();
          this.cancelGrenadeCharge();
          this.fireHeldLastFrame = false;
        }
      }
    }

    this.player.move(moveDx, moveDy);
    const aimAngle = activeAimAngle ?? (movementAimAngle !== null ? this.quantizeAimAngle(movementAimAngle) : null);
    if (aimAngle !== null) {
      this.fireAngle = aimAngle;
      this.player.updateFacing(aimAngle);
    }

    if ((placePressed || mousePlacePressed) && this.isPlacementWeapon(currentWeapon)) {
      this.fireWeapon();
    }

    this.handleFireIntent(firePressed);
  }

  private isMousePointer(pointer: Phaser.Input.Pointer): boolean {
    const event = pointer.event as PointerEvent | MouseEvent | undefined;
    if (!event) return false;
    if ('pointerType' in event) return event.pointerType === 'mouse';
    return event instanceof MouseEvent;
  }

  private isGameplayMousePointer(pointer: Phaser.Input.Pointer): boolean {
    return !this.controls.isPointerOnWeaponBarDeadZone(pointer.x, pointer.y) && !this.isPointerOnHudControl(pointer.x, pointer.y);
  }

  private isPointerOnHudControl(x: number, y: number): boolean {
    if (x >= 0 && x <= 270 && y >= 0 && y <= 90) return true;
    return false;
  }

  private registerShutdownCleanup(): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      const win = window as typeof window & { render_game_to_text?: () => string };
      if (win.render_game_to_text === this.debugRenderHandler) {
        delete win.render_game_to_text;
      }
      this.debugRenderHandler = undefined;

      if (this.hudPointerHandler) {
        this.input.off('pointerdown', this.hudPointerHandler, this);
        this.hudPointerHandler = undefined;
      }
      this.isPaused = false;
      this.fireHeldLastFrame = false;
      this.grenadeChargeStartTime = null;
      try {
        this.physics?.world?.resume();
      } catch {
        // Phaser may already have torn down Arcade Physics during scene shutdown.
      }
      this.waveMgr?.destroy();
      this.controls?.destroy();
    });
  }

  private quantizeAimAngle(angle: number): number {
    return Phaser.Math.Angle.Wrap(Math.round(angle / EIGHT_WAY_STEP) * EIGHT_WAY_STEP);
  }

  private isPlacementWeapon(weapon: WeaponType): boolean {
    return weapon === 'barrel';
  }

  private updatePlacementButton(): void {
    const weapon = this.weaponMgr.currentWeaponKey;
    this.controls.setPlaceButtonWeapon(this.isPlacementWeapon(weapon) ? weapon : null);
  }

  private handleFireIntent(firePressed: boolean): void {
    if (this.weaponMgr.currentWeaponKey === 'rocket') {
      if (this.grenadeChargeStartTime !== null) this.cancelGrenadeCharge();
      if (!firePressed && this.fireHeldLastFrame) this.fireWeapon();
      this.fireHeldLastFrame = firePressed;
      return;
    }

    if (this.weaponMgr.currentWeaponKey !== 'grenade') {
      if (this.grenadeChargeStartTime !== null) this.cancelGrenadeCharge();
      if (firePressed) this.fireWeapon();
      this.fireHeldLastFrame = firePressed;
      return;
    }

    if (firePressed && !this.fireHeldLastFrame) {
      if (!this.canCurrentWeaponSpendAmmo()) {
        this.showNoAmmoPopup();
        this.fireHeldLastFrame = firePressed;
        return;
      }
      this.startGrenadeCharge();
    }

    if (firePressed && this.grenadeChargeStartTime !== null) {
      this.updateGrenadeChargeGuide();
    }

    if (!firePressed && this.fireHeldLastFrame && this.grenadeChargeStartTime !== null) {
      this.releaseChargedGrenade();
    }

    this.fireHeldLastFrame = firePressed;
  }

  private startGrenadeCharge(): void {
    this.grenadeChargeStartTime = this.time.now;
    this.grenadeChargeAngle = this.fireAngle;
    this.grenadeChargeGuide = this.add.graphics().setDepth(this.player.y + 120);
  }

  private cancelGrenadeCharge(): void {
    this.grenadeChargeStartTime = null;
    this.grenadeChargeGuide?.destroy();
    this.grenadeChargeGuide = undefined;
  }

  private updateGrenadeChargeGuide(): void {
    if (this.grenadeChargeStartTime === null) return;

    this.grenadeChargeAngle = this.fireAngle;
    const throwData = this.getGrenadeThrowData(this.time.now - this.grenadeChargeStartTime, this.grenadeChargeAngle);
    const guide = this.grenadeChargeGuide;
    if (!guide) return;

    guide.clear();
    guide.setDepth(throwData.endY + 90);
    guide.lineStyle(3, 0xffffff, 0.5);
    guide.beginPath();
    guide.moveTo(throwData.startX, throwData.startY);
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      const x = Phaser.Math.Linear(throwData.startX, throwData.endX, t);
      const groundY = Phaser.Math.Linear(throwData.startY, throwData.endY, t);
      const height = throwData.peakHeight * 4 * t * (1 - t);
      guide.lineTo(x, groundY - height);
    }
    guide.strokePath();
    guide.lineStyle(3, 0x9fbd3a, 0.9);
    guide.strokeEllipse(throwData.endX, throwData.endY, 34, 16);
  }

  private releaseChargedGrenade(): void {
    const chargeStart = this.grenadeChargeStartTime;
    const angle = this.grenadeChargeAngle;
    this.cancelGrenadeCharge();
    if (chargeStart === null) return;
    if (!this.canCurrentWeaponSpendAmmo()) {
      this.showNoAmmoPopup();
      return;
    }

    const result = this.weaponMgr.canFire(this.time.now);
    if (!result || result.weaponDef.key !== 'grenade') return;

    const { def } = result;
    this.weaponMgr.consumeAmmo();
    this.sfx.shoot('grenade');
    this.player.updateFacing(angle);

    const throwData = this.getGrenadeThrowData(this.time.now - chargeStart, angle);
    const grenade = this.getPooledBullet(this.playerBullets);
    grenade.fire(throwData.startX, throwData.startY, {
      damage: def.damage,
      speed: 0,
      angle,
      lifetime: throwData.airTime + GRENADE_FUSE_AFTER_LAND_MS,
      color: def.color,
      isEnemy: false,
      weapon: 'grenade',
      explosionRadius: def.extra?.explosionRadius,
      explosionDamage: def.extra?.explosionDamage,
      detonateOnImpact: false,
      arc: throwData,
    });
    grenade.setDepth(throwData.startY + 42);
  }

  private getGrenadeThrowData(chargeMs: number, angle: number): {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    airTime: number;
    peakHeight: number;
  } {
    const pct = Phaser.Math.Clamp(
      (chargeMs - GRENADE_CHARGE_MIN_MS) / (GRENADE_CHARGE_MAX_MS - GRENADE_CHARGE_MIN_MS),
      0,
      1,
    );
    const distance = Phaser.Math.Linear(GRENADE_THROW_MIN_DISTANCE, GRENADE_THROW_MAX_DISTANCE, pct);
    const origin = this.player.getShotOrigin(angle);
    const endX = Phaser.Math.Clamp(
      this.player.x + Math.cos(angle) * distance,
      24,
      WORLD.TILES_X * TILE_SIZE - 24,
    );
    const endY = Phaser.Math.Clamp(
      this.player.y + Math.sin(angle) * distance,
      24,
      WORLD.TILES_Y * TILE_SIZE - 24,
    );

    return {
      startX: origin.x,
      startY: origin.y,
      endX,
      endY,
      airTime: Phaser.Math.Linear(GRENADE_AIRTIME_MIN_MS, GRENADE_AIRTIME_MAX_MS, pct),
      peakHeight: Phaser.Math.Linear(56, 118, pct),
    };
  }

  private fireWeapon(): void {
    if (!this.canCurrentWeaponSpendAmmo()) {
      this.showNoAmmoPopup();
      return;
    }

    const result = this.weaponMgr.canFire(this.time.now);
    if (!result) return;

    const { def } = result;
    if (result.weaponDef.key === 'grenade') return;

    this.weaponMgr.consumeAmmo();
    this.sfx.shoot(result.weaponDef.key);

    // Barrel weapon — place a barrel at player position (not a projectile)
    if (result.weaponDef.key === 'barrel') {
      this.placeBarrel();
      return;
    }

    if (result.weaponDef.key === 'airstrike') {
      this.callAirstrike(def.extra?.explosionRadius ?? 140, def.extra?.explosionDamage ?? def.damage);
      return;
    }

    this.showMuzzleFlash(this.fireAngle, def.color, result.weaponDef.key);

    if (result.weaponDef.key === 'railgun') {
      this.fireRailgun(def);
      return;
    }

    for (let i = 0; i < def.bulletsPerShot; i++) {
      const angle = def.bulletsPerShot === 1
        ? this.fireAngle
        : this.fireAngle + (i - (def.bulletsPerShot - 1) / 2) * def.spread;
      const origin = this.player.getShotOrigin(angle);

      const b = this.getPooledBullet(this.playerBullets);
      b.fire(origin.x, origin.y, {
        damage: def.damage,
        speed: def.bulletSpeed,
        angle,
        lifetime: def.bulletLifetime,
        color: def.color,
        isEnemy: false,
        weapon: result.weaponDef.key,
        explosionRadius: def.extra?.explosionRadius,
        explosionDamage: def.extra?.explosionDamage,
        penetration: def.extra?.penetration,
        knockback: def.extra?.knockback,
        detonateOnImpact: true,
      });
      b.setDepth(this.player.y + 5);
    }

  }

  private showMuzzleFlash(angle: number, color: number, weapon: WeaponType): void {
    const distance = weapon === 'shotgun' ? 48 : 42;
    const origin = this.player.getShotOrigin(angle);
    const x = origin.x + Math.cos(angle) * distance * 0.25;
    const y = origin.y + Math.sin(angle) * distance * 0.25;
    const flash = this.add.circle(x, y, weapon === 'railgun' ? 10 : 7, color, 0.9)
      .setDepth(this.player.y + 90);
    const spark = this.add.triangle(
      x + Math.cos(angle) * 9,
      y + Math.sin(angle) * 9,
      0, -7,
      18, 0,
      0, 7,
      0xffffff,
      0.75,
    ).setRotation(angle).setDepth(this.player.y + 91);

    this.tweens.add({
      targets: [flash, spark],
      scale: 1.9,
      alpha: 0,
      duration: 90,
      onComplete: () => {
        flash.destroy();
        spark.destroy();
      },
    });
  }

  private showRailTrail(angle: number, color: number): void {
    const len = 760;
    const origin = this.player.getShotOrigin(angle);
    const startX = origin.x + Math.cos(angle) * 24;
    const startY = origin.y + Math.sin(angle) * 24;
    const endX = startX + Math.cos(angle) * len;
    const endY = startY + Math.sin(angle) * len;
    const beam = this.add.line(0, 0, startX, startY, endX, endY, color, 0.65)
      .setOrigin(0)
      .setLineWidth(8)
      .setDepth(this.player.y + 85);
    const core = this.add.line(0, 0, startX, startY, endX, endY, 0xffffff, 0.9)
      .setOrigin(0)
      .setLineWidth(3)
      .setDepth(this.player.y + 86);

    this.tweens.add({
      targets: [beam, core],
      alpha: 0,
      duration: 120,
      onComplete: () => {
        beam.destroy();
        core.destroy();
      },
    });
  }

  private fireRailgun(def: WeaponLevelDef): void {
    const angle = this.fireAngle;
    const origin = this.player.getShotOrigin(angle);
    const startX = origin.x + Math.cos(angle) * 24;
    const startY = origin.y + Math.sin(angle) * 24;
    const maxDistance = 760;
    const pierceCount = (def.extra?.penetration ?? 0) + 1;

    this.showRailTrail(angle, def.color);

    const hits = this.enemies.getChildren()
      .map((obj) => {
        const enemy = obj as SlimeEnemy;
        if (!enemy.active) return null;
        const hit = enemy.getBulletHitArea();
        const dx = hit.x - startX;
        const dy = hit.y - startY;
        const along = dx * Math.cos(angle) + dy * Math.sin(angle);
        if (along < 0 || along > maxDistance) return null;
        const closestX = startX + Math.cos(angle) * along;
        const closestY = startY + Math.sin(angle) * along;
        const normalizedX = (hit.x - closestX) / hit.radiusX;
        const normalizedY = (hit.y - closestY) / hit.radiusY;
        if (normalizedX * normalizedX + normalizedY * normalizedY > 1) return null;
        return { enemy, along };
      })
      .filter((hit): hit is { enemy: SlimeEnemy; along: number } => hit !== null)
      .sort((a, b) => a.along - b.along)
      .slice(0, pierceCount);

    hits.forEach(({ enemy }) => {
      const dead = enemy.takeDamage(def.damage);
      enemy.applyKnockback(angle, def.extra?.knockback ?? 0.85);
      this.showHitSpark(enemy.x, enemy.y - 34, def.color);
      this.sfx.hit();
      if (dead) this.onEnemyKilled(enemy);
    });
  }

  private checkPlayerBulletVisualHits(): void {
    this.playerBullets.getChildren().forEach((bulletObj) => {
      const bullet = bulletObj as Bullet;
      if (!bullet.active || bullet.bulletData.detonateOnImpact === false) return;

      this.enemies.getChildren().forEach((enemyObj) => {
        const enemy = enemyObj as SlimeEnemy;
        if (!bullet.active || !enemy.active || bullet.hitTargets.has(enemy)) return;
        if (this.isBulletInsideEnemyVolume(bullet, enemy)) {
          this.resolvePlayerBulletHit(bullet, enemy);
        }
      });
    });
  }

  private isBulletInsideEnemyVolume(bullet: Bullet, enemy: SlimeEnemy): boolean {
    const hit = enemy.getBulletHitArea();
    const radiusPadding = bullet.bulletData.weapon === 'rocket' ? 34 : 0;
    const radiusX = hit.radiusX + radiusPadding;
    const radiusY = hit.radiusY + radiusPadding * 0.75;

    const currentDx = (bullet.x - hit.x) / radiusX;
    const currentDy = (bullet.y - hit.y) / radiusY;
    if (currentDx * currentDx + currentDy * currentDy <= 1) return true;

    const prevX = bullet.previousX;
    const prevY = bullet.previousY;
    if (prevX === bullet.x && prevY === bullet.y) return false;

    const segmentX = bullet.x - prevX;
    const segmentY = bullet.y - prevY;
    const segmentLenSq = segmentX * segmentX + segmentY * segmentY;
    if (segmentLenSq <= 0.0001) return false;

    const t = Phaser.Math.Clamp(((hit.x - prevX) * segmentX + (hit.y - prevY) * segmentY) / segmentLenSq, 0, 1);
    const closestX = prevX + segmentX * t;
    const closestY = prevY + segmentY * t;
    const sweptDx = (closestX - hit.x) / radiusX;
    const sweptDy = (closestY - hit.y) / radiusY;
    return sweptDx * sweptDx + sweptDy * sweptDy <= 1;
  }

  private resolvePlayerBulletHit(bullet: Bullet, enemy: SlimeEnemy): void {
    if (!bullet.active || !enemy.active || bullet.hitTargets.has(enemy)) return;

    if (bullet.bulletData.explosionRadius) {
      if (bullet.bulletData.detonateOnImpact === false) return;
      bullet.hitTargets.add(enemy);
      this.explodeProjectile(bullet);
      return;
    }

    bullet.hitTargets.add(enemy);
    const dead = enemy.takeDamage(bullet.bulletData.damage);
    enemy.applyKnockback(bullet.bulletData.angle, bullet.bulletData.knockback ?? this.getDefaultKnockback(bullet));
    this.showHitSpark(enemy.x, enemy.y - 34, bullet.bulletData.color);
    bullet.hits++;
    this.sfx.hit();

    if (dead) {
      this.onEnemyKilled(enemy);
    }

    if (bullet.hits > (bullet.bulletData.penetration ?? 0)) {
      bullet.deactivate();
    }
  }

  private getDefaultKnockback(bullet: Bullet): number {
    switch (bullet.bulletData.weapon) {
      case 'shotgun':
        return 1.0;
      case 'railgun':
        return 0.85;
      case 'uzi':
        return 0.7;
      default:
        return 0.5;
    }
  }

  private showHitSpark(x: number, y: number, color: number): void {
    const spark = this.add.circle(x, y, 8, color, 0.85).setDepth(y + 90);
    this.tweens.add({
      targets: spark,
      scale: 1.8,
      alpha: 0,
      duration: 130,
      onComplete: () => spark.destroy(),
    });
  }

  private updateTimedExplosives(): void {
    this.playerBullets.getChildren().forEach((obj) => {
      const bullet = obj as Bullet;
      if (!bullet.active || !bullet.bulletData.explosionRadius) return;
      if (bullet.bulletData.detonateOnImpact !== false) return;
      if (bullet.ageMs >= bullet.bulletData.lifetime) {
        this.explodeProjectile(bullet);
      }
    });
  }

  private handleExplosiveImpact(bullet: Bullet): void {
    if (bullet.bulletData.detonateOnImpact === false) {
      bullet.stopMotion();
      return;
    }
    this.explodeProjectile(bullet);
  }

  private callAirstrike(radius: number, damage: number): void {
    const targetX = this.player.x + Math.cos(this.fireAngle) * 180;
    const targetY = this.player.y + Math.sin(this.fireAngle) * 180;
    const marker = this.add.circle(targetX, targetY, radius, 0xffcc33, 0.16).setDepth(targetY + 60);
    marker.setStrokeStyle(4, 0xfff18a, 0.9);

    this.time.delayedCall(420, () => {
      const strikeLine = this.add.line(0, 0, targetX - 90, targetY - 280, targetX + 10, targetY, 0xfff0a4, 0.85)
        .setOrigin(0)
        .setLineWidth(18)
        .setDepth(targetY + 140);
      marker.destroy();
      const fake = this.getPooledBullet(this.playerBullets);
      fake.fire(targetX, targetY, {
        weapon: 'airstrike',
        damage,
        speed: 0,
        angle: 0,
        lifetime: 1,
        color: 0xffc02e,
        isEnemy: false,
        explosionRadius: radius,
        explosionDamage: damage,
      });
      this.explodeProjectile(fake);
      this.tweens.add({
        targets: strikeLine,
        alpha: 0,
        duration: 170,
        onComplete: () => strikeLine.destroy(),
      });
    });
  }

  /** Place a barrel at the player's position (Barrel weapon) */
  private placeBarrel(): void {
    const px = this.player.x;
    const py = this.player.y;
    const barrel = this.getPooledBarrel(px, py);
    this.configureBarrel(barrel, py);
  }

  private getPooledBarrel(x: number, y: number): Phaser.Physics.Arcade.Sprite {
    const existing = this.barrels.getChildren().find((obj) => !obj.active) as Phaser.Physics.Arcade.Sprite | undefined;
    if (existing) {
      existing.setTexture(ASSET_KEYS.placeables, ASSET_FRAMES.placeable.barrel);
      existing.setPosition(x, y);
      existing.setActive(true).setVisible(true);
      (existing.body as Phaser.Physics.Arcade.StaticBody).enable = true;
      return existing;
    }
    return this.barrels.create(x, y, ASSET_KEYS.placeables, ASSET_FRAMES.placeable.barrel) as Phaser.Physics.Arcade.Sprite;
  }

  private configureBarrel(barrel: Phaser.Physics.Arcade.Sprite, depthY: number): void {
    barrel.setOrigin(0.5, 1);
    barrel.setScale(ASSET_SCALES.barrel);
    barrel.setSize(44, 32);
    barrel.setOffset((barrel.frame.width - 44) / 2, barrel.frame.height - 40);
    barrel.setDepth(depthY);
    barrel.refreshBody();
  }

  private updateEnemyAI(): void {
    const px = this.player.x;
    const py = this.player.y;

    this.enemies.getChildren().forEach((obj) => {
      const enemy = obj as SlimeEnemy;
      if (!enemy.active) return;
      if (enemy.aiState === 'hurt') return;

      if (enemy.isRanged) {
        const dx = px - enemy.x;
        const dy = py - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < enemy.attackRange * 0.5) {
          // Retreat
          enemy.setVelocity(
            (-dx / dist) * enemy.speed,
            (-dy / dist) * enemy.speed,
          );
          enemy.setDepth(enemy.y);
        } else {
          enemy.chaseTarget(px, py);
        }

        if (dist <= enemy.attackRange && enemy.canAttack()) {
          this.enemyShoot(enemy, px, py);
          enemy.markAttacked();
        }
      } else {
        const inRange = enemy.chaseTarget(px, py);
        enemy.aiState = inRange ? 'attack' : 'chase';
        if (inRange) {
          this.handleMeleeEnemyAttack(enemy);
        }
      }
    });
  }

  private enemyShoot(enemy: Enemy, tx: number, ty: number): void {
    const angle = Math.atan2(ty - enemy.y, tx - enemy.x);
    const b = this.getPooledBullet(this.enemyBullets);
    b.fire(enemy.x, enemy.y, {
      damage: enemy.damage,
      speed: 300,
      angle,
      lifetime: 2000,
      color: 0xff4400,
      isEnemy: true,
      weapon: 'enemy',
    });
    b.setDepth(enemy.y + 5);
  }

  private getPooledBullet(group: Phaser.GameObjects.Group): Bullet {
    const existing = group.getChildren().find((obj) => obj instanceof Bullet && !obj.active) as Bullet | undefined;
    if (existing) return existing;
    const bullet = new Bullet(this);
    group.add(bullet);
    return bullet;
  }

  // ─── KILL / PICKUP ──────────────────────────

  private onEnemyKilled(e: SlimeEnemy): void {
    this.comboMgr.onKill(this.time.now);

    // §5.2: Score = baseScore × multiplier
    this.score += this.comboMgr.calculateScore(e.scoreValue);

    // Score popup at kill position
    this.showScorePopup(e.x, e.y, e.scoreValue);

    if (Math.random() < PICKUP_DROP_CHANCE && this.getActiveGroupChildren(this.pickups).length < MAX_ACTIVE_PICKUPS) {
      this.spawnPickup(e.x, e.y);
    }

    this.sfx.enemyDeath();
    this.enemies.remove(e, true, true);

    this.waveMgr.onEnemyKilled();

    if (this.waveMgr.isBetweenWaves && this.waveMgr.enemiesLeft <= 0) {
      this.showWaveAnnouncement();
    }
  }

  /** Floating score popup at kill position */
  private showScorePopup(x: number, y: number, baseScore: number): void {
    const actualScore = this.comboMgr.calculateScore(baseScore);
    const color = this.comboMgr.combo >= 25 ? '#ffdd44' : '#ffffff';
    const popup = this.add.text(x, y - 16, `+${actualScore}`, {
      fontSize: '21px',
      color,
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(y + 80);

    this.tweens.add({
      targets: popup,
      y: y - 40,
      alpha: 0,
      duration: 800,
      onComplete: () => popup.destroy(),
    });
  }

  private showPickupPopup(x: number, y: number, text: string, color: number): void {
    const popup = this.add.text(x, y - 42, text, {
      fontSize: '19px',
      color: `#${color.toString(16).padStart(6, '0')}`,
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(y + 90);

    this.tweens.add({
      targets: popup,
      y: y - 72,
      alpha: 0,
      scale: 1.08,
      duration: 900,
      ease: 'Sine.easeOut',
      onComplete: () => popup.destroy(),
    });
  }

  private spawnPickup(x: number, y: number): void {
    const p = this.getPooledPickup();
    const isHealth = Math.random() < 0.35;

    const levelDef = this.weaponMgr.getCurrentLevelDef();
    const data: PickupData = isHealth
      ? { type: 'health', value: 25 }
      : {
          type: 'ammo',
          value: levelDef.ammoPerPickup || 30,
          weapon: this.weaponMgr.currentWeaponKey,
        };

    p.spawn(x, y, data);
  }

  private getPooledPickup(): Pickup {
    const existing = this.pickups.getChildren().find((obj) => obj instanceof Pickup && !obj.active) as Pickup | undefined;
    if (existing) return existing;
    const pickup = new Pickup(this);
    this.pickups.add(pickup);
    return pickup;
  }

  private canCurrentWeaponSpendAmmo(): boolean {
    return this.weaponMgr.currentWeapon.infiniteAmmo || this.weaponMgr.getCurrentAmmo() > 0;
  }

  private showNoAmmoPopup(): void {
    if (this.time.now - this.lastNoAmmoPopupAt < NO_AMMO_POPUP_INTERVAL_MS) return;
    this.lastNoAmmoPopupAt = this.time.now;
    this.noAmmoPopup?.destroy();

    const popup = this.add.text(UPGRADE_POPUP_X, UPGRADE_POPUP_Y, 'No Ammo', {
      fontSize: '27px',
      color: '#ff4d4d',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#4a0000',
      strokeThickness: 5,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH + 21).setAlpha(0).setScale(0.94);

    this.noAmmoPopup = popup;
    this.tweens.add({
      targets: popup,
      y: UPGRADE_POPUP_Y - 48,
      alpha: { from: 0, to: 1 },
      scale: { from: 0.94, to: 1.04 },
      duration: 160,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: popup,
          y: UPGRADE_POPUP_Y - 70,
          alpha: 0,
          duration: 620,
          delay: 360,
          ease: 'Sine.easeIn',
          onComplete: () => {
            if (this.noAmmoPopup === popup) this.noAmmoPopup = undefined;
            popup.destroy();
          },
        });
      },
    });
  }

  private showWaveAnnouncement(): void {
    const wave = this.waveMgr.currentWave;
    this.hudWaveAnnounce.setText(`WAVE ${wave}`);
    this.hudWaveAnnounce.setAlpha(0);
  }

  private showUnlockAnnouncement(weapons: WeaponType[]): void {
    const names = weapons.map(k => WEAPON_DEFS[k].name).join(' + ');
    this.hudUnlockAnnounce.setText(`${names} UNLOCKED!`);
    this.hudUnlockAnnounce.setAlpha(1);
    this.tweens.add({
      targets: this.hudUnlockAnnounce,
      alpha: 0,
      duration: 2000,
      delay: 1500,
    });
  }

  private showUpgradeFlash(): void {
    this.hudComboRing.clear();
    this.hudComboRing.fillStyle(0xffdd44, 0.3);
    this.hudComboRing.fillCircle(GAME_WIDTH / 2, 36, 32);
    this.time.delayedCall(500, () => { /* cleared next frame */ });
  }

  private showWeaponUpgradePopup(weapon: WeaponType, previous: WeaponLevelDef, current: WeaponLevelDef): void {
    this.upgradePopup?.destroy();
    const weaponName = WEAPON_DEFS[weapon].name;
    const bonus = this.getUpgradeBonusLabel(previous, current);
    const popup = this.add.text(UPGRADE_POPUP_X, UPGRADE_POPUP_Y, `${weaponName} + ${bonus}`, {
      fontSize: '27px',
      color: '#45ff5a',
      fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif',
      fontStyle: 'bold',
      stroke: '#0b5f18',
      strokeThickness: 5,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(HUD_DEPTH + 20).setAlpha(0).setScale(0.94);

    this.upgradePopup = popup;
    this.tweens.add({
      targets: popup,
      y: UPGRADE_POPUP_Y - 54,
      alpha: { from: 0, to: 1 },
      scale: { from: 0.94, to: 1.05 },
      duration: 220,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: popup,
          y: UPGRADE_POPUP_Y - 82,
          alpha: 0,
          duration: 850,
          delay: 620,
          ease: 'Sine.easeIn',
          onComplete: () => {
            if (this.upgradePopup === popup) this.upgradePopup = undefined;
            popup.destroy();
          },
        });
      },
    });
  }

  private getUpgradeBonusLabel(previous: WeaponLevelDef, current: WeaponLevelDef): string {
    if (current.bulletsPerShot > previous.bulletsPerShot) return 'More Pellets';
    if (current.fireRate < previous.fireRate) return 'Fast Fire';
    if ((current.extra?.explosionRadius ?? 0) > (previous.extra?.explosionRadius ?? 0)) return 'Blast Radius';
    if ((current.extra?.penetration ?? 0) > (previous.extra?.penetration ?? 0)) return 'Piercing Shot';
    if (current.damage > previous.damage) return 'Damage Up';
    if (current.maxAmmo > previous.maxAmmo) return 'Ammo Up';
    if (current.bulletSpeed > previous.bulletSpeed) return 'Bullet Speed';
    if ((current.extra?.knockback ?? 0) > (previous.extra?.knockback ?? 0)) return 'Knockback';
    return 'Power Up';
  }

  // ─── HUD UPDATE ─────────────────────────────

  private updateHUD(): void {
    this.hudScore.setText(String(this.score).padStart(12, '0'));
    this.hudWave.setText(`WAVE ${this.waveMgr.currentWave} / ${this.waveMgr.enemiesLeft}`);

    // ── Combo ring ──────────────────────────
    const combo = this.comboMgr.combo;
    const level = this.comboMgr.getWeaponLevel();
    const progress = this.comboMgr.getNextLevelProgress();
    const decayPct = this.comboMgr.getDecayTickPercent();
    const isDecaying = this.comboMgr.isDecaying;

    // Level colors
    const levelColors = [0x44cc44, 0xffdd44, 0xff8844, 0xff4444, 0xcc44ff];
    const ringColor = levelColors[level - 1] ?? 0xffdd44;

    this.hudComboRing.clear();
    const cx = GAME_WIDTH / 2 + 176;
    const cy = 72;
    const ringRadius = 50;

    this.hudComboRing.lineStyle(4, 0x000000, 1);
    this.hudComboRing.beginPath();
    this.hudComboRing.arc(cx, cy, ringRadius, -Math.PI * 0.18, Math.PI * 1.12, false);
    this.hudComboRing.strokePath();
    this.hudComboRing.lineStyle(14, 0xffffff, 0.95);
    this.hudComboRing.beginPath();
    this.hudComboRing.arc(cx, cy, ringRadius - 4, Math.PI * 0.28, Math.PI * 0.92, false);
    this.hudComboRing.strokePath();

    if (combo >= 10) {
      this.hudComboRing.lineStyle(13, ringColor, 0.95);
      this.hudComboRing.beginPath();
      this.hudComboRing.arc(cx, cy, ringRadius - 4, Math.PI * 0.28, Math.PI * 0.28 + progress * Math.PI * 0.64, false);
      this.hudComboRing.strokePath();

      if (isDecaying) {
        this.hudComboRing.lineStyle(13, 0xff7177, 0.95);
        this.hudComboRing.beginPath();
        this.hudComboRing.arc(cx, cy, ringRadius - 4, Math.PI * 0.92 - decayPct * Math.PI * 0.64, Math.PI * 0.92, false);
        this.hudComboRing.strokePath();
      }
    }

    // Combo text
    const flashColor = isDecaying && Math.floor(this.time.now / 300) % 2 === 0 ? '#ff4444' : '#ffffff';
    this.hudCombo.setText(`x${combo}`).setColor(flashColor).setVisible(true);

    // Weapon level badge
    this.hudComboLevel.setText(`Lv${level}`).setColor('#' + ringColor.toString(16).padStart(6, '0'));

    // Player overhead
    this.player.updateOverhead(this.weaponMgr.currentWeapon.name, this.weaponMgr.getAmmoDisplay(this.weaponMgr.currentWeaponKey));
    this.controls.updateWeaponAmmo(this.getWeaponAmmoByType());
  }

  private getWeaponAmmoByType(): Record<string, string> {
    const ammoByWeapon: Record<string, string> = {};
    for (const key of WEAPON_KEYS) {
      ammoByWeapon[key] = this.weaponMgr.getAmmoDisplay(key);
    }
    return ammoByWeapon;
  }

  // ─── DEATH ──────────────────────────────────

  private onPlayerDeath(): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.player.setVisible(false);
    this.player.destroyOverhead();

    this.cameras.main.shake(300, 0.02);
    this.cameras.main.flash(500, 255, 0, 0);

    this.time.delayedCall(1500, () => {
      this.controls.destroy();
      this.scene.start('GameOver', { score: this.score, wave: this.waveMgr.currentWave });
    });
  }
}
