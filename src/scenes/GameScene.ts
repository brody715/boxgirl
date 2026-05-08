import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, TILE_SIZE, WORLD, SPAWN, type WeaponType } from '../config/constants';
import { WEAPON_DEFS } from '../config/weapons';
import { createBoxyMap } from '../utils/mapgen';
import { DualStickControls } from '../utils/touch';
import { WeaponManager } from '../systems/WeaponManager';
import { WaveManager } from '../systems/WaveManager';
import type { SpawnEvent } from '../systems/WaveManager';
import { ComboManager } from '../systems/ComboManager';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Zombie } from '../entities/Zombie';
import { Devil } from '../entities/Devil';
import { Bullet } from '../entities/Bullet';
import { Pickup, type PickupData } from '../entities/Pickup';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private weaponMgr!: WeaponManager;
  private waveMgr!: WaveManager;
  private comboMgr!: ComboManager;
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

  private gameOver: boolean = false;
  private fireAngle: number = 0;

  constructor() {
    super('Game');
  }

  create(): void {
    this.gameOver = false;
    this.score = 0;

    this.createGroups();
    this.buildMap();
    this.createPlayer();
    this.createHUD();

    this.weaponMgr = new WeaponManager();
    this.comboMgr = new ComboManager();

    this.waveMgr = new WaveManager(this, this.mapData.doorPositions);
    this.waveMgr.onSpawnReady = (e) => this.spawnEnemy(e);
    this.waveMgr.onWaveComplete = () => {
      this.waveMgr.startNextWave();
      // Check for weapon unlocks by wave number (§7.1)
      const newlyUnlocked = this.weaponMgr.unlockByWave(this.waveMgr.currentWave);
      if (newlyUnlocked.length > 0) {
        this.showUnlockAnnouncement(newlyUnlocked);
      }
    };

    this.setupCollisions();
    this.setupControls();

    this.waveMgr.startFirstWave();
    this.showWaveAnnouncement();
  }

  // ─── MAP ────────────────────────────────────

  private mapData!: ReturnType<typeof createBoxyMap>;

  private buildMap(): void {
    const data = createBoxyMap();
    this.mapData = data;

    // Static wall group (border only) + barrel group (explosive obstacles)
    this.walls = this.physics.add.staticGroup();
    this.barrels = this.physics.add.staticGroup();

    for (let y = 0; y < data.height; y++) {
      for (let x = 0; x < data.width; x++) {
        const tile = data.tiles[y][x];
        const px = x * TILE_SIZE + TILE_SIZE / 2;
        const py = y * TILE_SIZE + TILE_SIZE / 2;

        if (tile === 0) {
          // Floor
          this.add.image(px, py, 'tile_floor');
        } else if (tile === 1) {
          // Wall (border or interior)
          this.add.image(px, py, 'tile_wall');
          const w = this.walls.create(px, py, 'tile_wall') as Phaser.Physics.Arcade.Sprite;
          w.setSize(TILE_SIZE, TILE_SIZE).refreshBody();
        } else if (tile === 2) {
          // Door floor — walkable, decorative door sprite
          this.add.image(px, py, 'tile_floor');
          this.add.image(px, py, 'tile_door').setDepth(5);
        } else if (tile === 3) {
          // Barrel — explosive obstacle (physics sprite provides its own visual)
          this.add.image(px, py, 'tile_floor');
          const b = this.barrels.create(px, py, 'tile_wall') as Phaser.Physics.Arcade.Sprite;
          b.setSize(TILE_SIZE, TILE_SIZE).refreshBody();
        }
      }
    }

    // Spawn red cube pickups at designated slots
    for (const slot of data.pickupSlots) {
      const px = slot.x * TILE_SIZE + TILE_SIZE / 2;
      const py = slot.y * TILE_SIZE + TILE_SIZE / 2;
      const p = new Pickup(this);
      const isHealth = Math.random() < 0.3;
      const pickupData: PickupData = isHealth
        ? { type: 'health', value: 20 }
        : { type: 'ammo', value: WEAPON_DEFS.pistol.levels[0].ammoPerPickup || 30, weapon: 'pistol' };
      p.spawn(px, py, pickupData);
      this.pickups.add(p);
    }

    this.physics.world.setBounds(0, 0, WORLD.TILES_X * TILE_SIZE, WORLD.TILES_Y * TILE_SIZE);
    this.cameras.main.setBounds(0, 0, WORLD.TILES_X * TILE_SIZE, WORLD.TILES_Y * TILE_SIZE);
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
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
  }

  // ─── HUD (original style: score top center) ─

  private createHUD(): void {
    // Score — top, left of combo ring, large white numbers
    this.hudScore = this.add.text(GAME_WIDTH / 2, 8, '0', {
      fontSize: '28px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(200);

    // Wave — below score, above combo ring
    this.hudWave = this.add.text(GAME_WIDTH / 2, 40, '', {
      fontSize: '11px',
      color: '#cccccc',
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(200);

    // Combo ring — circular progress bar below score/wave
    this.hudComboRing = this.add.graphics().setScrollFactor(0).setDepth(199);
    this.hudCombo = this.add.text(GAME_WIDTH / 2, 78, '', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(200);

    this.hudComboLevel = this.add.text(GAME_WIDTH / 2, 96, '', {
      fontSize: '10px',
      color: '#ffdd44',
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(200);

    // Wave announcement (center screen)
    this.hudWaveAnnounce = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, '', {
      fontSize: '48px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(210).setAlpha(0);

    // Unlock announcement (center screen, below wave announce)
    this.hudUnlockAnnounce = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, '', {
      fontSize: '28px',
      color: '#ffdd44',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScrollFactor(0).setDepth(210).setAlpha(0);
  }

  // ─── COLLISIONS ─────────────────────────────

  private setupCollisions(): void {
    // All collide with walls + barrels
    this.physics.add.collider(this.player, this.walls);
    this.physics.add.collider(this.player, this.barrels);
    this.physics.add.collider(this.enemies, this.walls);
    this.physics.add.collider(this.enemies, this.barrels);
    this.physics.add.collider(this.enemies, this.enemies);

    // Player bullets vs walls — destroy bullet
    this.physics.add.collider(this.playerBullets, this.walls, (_bullet) => {
      (_bullet as Bullet).deactivate();
    });

    // Player bullets vs barrels — explode barrel, destroy bullet
    this.physics.add.overlap(this.playerBullets, this.barrels, (_bullet, _barrel) => {
      const b = _bullet as Bullet;
      const barrel = _barrel as Phaser.Physics.Arcade.Sprite;
      if (!b.active || !barrel.active) return;

      this.explodeBarrel(barrel);
      b.deactivate();
    });

    // Player bullets vs enemies
    this.physics.add.overlap(this.playerBullets, this.enemies, (_bullet, _enemy) => {
      const b = _bullet as Bullet;
      const e = _enemy as Zombie | Devil;
      if (!b.active || !e.active) return;

      const dead = e.takeDamage(b.bulletData.damage);
      b.deactivate();

      if (dead) {
        this.onEnemyKilled(e);
      }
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
    this.physics.add.overlap(this.enemyBullets, this.player, () => {
      const activeBullets = this.enemyBullets.getChildren().filter(c => c.active);
      for (const obj of activeBullets) {
        const b = obj as Bullet;
        if (!b.active) continue;

        const isDead = this.player.takeDamage(b.bulletData.damage);
        if (!isDead) {
          this.comboMgr.onHit(this.time.now); // §6.1: hit penalty
        }
        b.deactivate();

        if (isDead) {
          this.onPlayerDeath();
          break;
        }
      }
    });

    // Player vs pickups
    this.physics.add.overlap(this.player, this.pickups, () => {
      const activePickups = this.pickups.getChildren().filter(c => c.active);
      for (const obj of activePickups) {
        const p = obj as Pickup;
        if (!p.active) continue;

        const data = p.pickupData;
        if (data.type === 'health') {
          this.player.heal(data.value);
        } else if (data.type === 'ammo' && data.weapon) {
          this.weaponMgr.addAmmo(data.weapon, data.value);
        }

        p.deactivate();
      }
    });

    // Zombie melee contact
    this.physics.add.overlap(this.player, this.enemies, () => {
      const nearbyEnemies = this.enemies.getChildren().filter(
        c => c.active && !(c as Zombie | Devil).isRanged,
      );
      for (const obj of nearbyEnemies) {
        const e = obj as Zombie;
        if (!e.active || !e.canAttack()) continue;

        const isDead = this.player.takeDamage(e.damage);
        if (!isDead) {
          this.comboMgr.onHit(this.time.now); // §6.1: hit penalty
        }
        e.markAttacked();

        if (isDead) {
          this.onPlayerDeath();
          return;
        }
      }
    });
  }

  // ─── BARREL EXPLOSION ───────────────────────

  private explodeBarrel(barrel: Phaser.Physics.Arcade.Sprite): void {
    if (!barrel.active) return;
    const bx = barrel.x;
    const by = barrel.y;
    barrel.setActive(false).setVisible(false);
    (barrel.body as Phaser.Physics.Arcade.Body).enable = false;

    // Visual explosion — expanding circle + particles (§11)
    const flash = this.add.circle(bx, by, 30, 0xff6600, 0.8).setDepth(80);
    this.tweens.add({
      targets: flash,
      scaleX: 3, scaleY: 3, alpha: 0,
      duration: 350,
      onComplete: () => flash.destroy(),
    });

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

    this.enemies.getChildren().forEach((obj) => {
      const e = obj as Zombie | Devil;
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
    if (playerDist <= blastRadius) {
      let dmgMult = 0.4;
      if (playerDist <= ring1) dmgMult = 1.0;
      else if (playerDist <= ring2) dmgMult = 0.7;
      const isDead = this.player.takeDamage(Math.floor(50 * dmgMult));
      if (!isDead) this.comboMgr.onHit(this.time.now);
    }

    // Chain explosions — check nearby barrels with 0.1s stagger (§11.3)
    const chainDelay = 100;
    let chainCount = 0;
    this.barrels.getChildren().forEach((obj) => {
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

  // ─── CONTROLS ───────────────────────────────

  private setupControls(): void {
    this.controls = new DualStickControls(this);
    this.controls.onWeaponSwitch = (i) => {
      this.weaponMgr.switchWeapon(i);
      this.controls.highlightWeapon(i);
    };
    this.controls.highlightWeapon(0);
  }

  // ─── ENEMY SPAWNING ─────────────────────────

  private spawnEnemy(event: SpawnEvent): void {
    // Door flash/glow telegraph
    if (event.door) {
      const flash = this.add.circle(event.door.px, event.door.py, 16, 0xff4444, 0.6).setDepth(80);
      this.tweens.add({
        targets: flash,
        scaleX: 2, scaleY: 2, alpha: 0,
        duration: SPAWN.SPAWN_ANIM_DELAY,
        onComplete: () => flash.destroy(),
      });
    }

    this.time.delayedCall(SPAWN.SPAWN_ANIM_DELAY, () => {
      let enemy: Zombie | Devil;
      if (event.type === 'devil') {
        enemy = new Devil(this, event.x, event.y);
      } else {
        enemy = new Zombie(this, event.x, event.y);
      }
      this.enemies.add(enemy);
    });
  }

  // ─── GAME LOOP ──────────────────────────────

  update(time: number, delta: number): void {
    if (this.gameOver) return;

    this.handleInput();
    this.updateEnemyAI();
    this.comboMgr.update(time, delta);
    this.updateHUD();

    // Update weapon levels based on combo multiplier
    const prevLevel = this.weaponMgr.getCurrentLevel();
    const upgrades = this.weaponMgr.updateWeaponLevels(this.comboMgr.combo);
    if (upgrades.length > 0 && this.weaponMgr.getCurrentLevel() > prevLevel) {
      this.showUpgradeFlash();
    }
  }

  private handleInput(): void {
    const { left } = this.controls;

    this.player.move(left.dx, left.dy);

    // Fire angle follows left stick direction (movement = aim)
    if (this.controls.left.active) {
      this.fireAngle = this.controls.left.angle;
    }

    if (this.controls.isFiring) {
      this.fireWeapon();
    }

    // Keyboard fallback
    const kb = this.input.keyboard;
    if (kb) {
      let kdx = 0, kdy = 0;
      const cursors = kb.createCursorKeys();
      const wasd = {
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };

      if (cursors.left.isDown || wasd.a.isDown) kdx = -1;
      else if (cursors.right.isDown || wasd.d.isDown) kdx = 1;
      if (cursors.up.isDown || wasd.w.isDown) kdy = -1;
      else if (cursors.down.isDown || wasd.s.isDown) kdy = 1;

      if (kdx !== 0 || kdy !== 0) {
        this.player.move(kdx, kdy);
      }

      const pointer = this.input.activePointer;
      if (pointer.isDown) {
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        this.fireAngle = Math.atan2(worldPoint.y - this.player.y, worldPoint.x - this.player.x);
        this.player.updateFacing(this.fireAngle);
        this.fireWeapon();
      }

      // Weapon switch keys (1-5)
      for (let i = 0; i < 5; i++) {
        if (Phaser.Input.Keyboard.JustDown(kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE + i))) {
          this.weaponMgr.switchWeapon(i); this.controls.highlightWeapon(i);
        }
      }
    }
  }

  private fireWeapon(): void {
    const result = this.weaponMgr.canFire(this.time.now);
    if (!result) return;

    const { def } = result;
    this.weaponMgr.consumeAmmo();

    // Barrel weapon — place a barrel at player position (not a projectile)
    if (result.weaponDef.key === 'barrel') {
      this.placeBarrel();
      return;
    }

    for (let i = 0; i < def.bulletsPerShot; i++) {
      const angle = def.bulletsPerShot === 1
        ? this.fireAngle
        : this.fireAngle + (i - (def.bulletsPerShot - 1) / 2) * def.spread;

      const b = new Bullet(this);
      b.fire(this.player.x, this.player.y, {
        damage: def.damage,
        speed: def.bulletSpeed,
        angle,
        lifetime: def.bulletLifetime,
        color: def.color,
        isEnemy: false,
      });
      this.playerBullets.add(b);
    }
  }

  /** Place a barrel at the player's position (Barrel weapon) */
  private placeBarrel(): void {
    const px = this.player.x;
    const py = this.player.y;
    const barrel = this.barrels.create(px, py, 'tile_wall') as Phaser.Physics.Arcade.Sprite;
    barrel.setSize(TILE_SIZE, TILE_SIZE).refreshBody();
  }

  private updateEnemyAI(): void {
    const px = this.player.x;
    const py = this.player.y;

    this.enemies.getChildren().forEach((obj) => {
      const enemy = obj as Zombie | Devil;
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
      }
    });
  }

  private enemyShoot(enemy: Enemy, tx: number, ty: number): void {
    const angle = Math.atan2(ty - enemy.y, tx - enemy.x);
    const b = new Bullet(this);
    b.fire(enemy.x, enemy.y, {
      damage: enemy.damage,
      speed: 300,
      angle,
      lifetime: 2000,
      color: 0xff4400,
      isEnemy: true,
    });
    this.enemyBullets.add(b);
  }

  // ─── KILL / PICKUP ──────────────────────────

  private onEnemyKilled(e: Zombie | Devil): void {
    this.comboMgr.onKill(this.time.now);

    // §5.2: Score = baseScore × multiplier
    this.score += this.comboMgr.calculateScore(e.scoreValue);

    // Score popup at kill position
    this.showScorePopup(e.x, e.y, e.scoreValue);

    if (Math.random() < 0.25) {
      this.spawnPickup(e.x, e.y);
    }

    e.setActive(false).setVisible(false);
    (e.body as Phaser.Physics.Arcade.Body).enable = false;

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
      fontSize: '12px',
      color,
      fontFamily: 'monospace',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5).setDepth(150);

    this.tweens.add({
      targets: popup,
      y: y - 40,
      alpha: 0,
      duration: 800,
      onComplete: () => popup.destroy(),
    });
  }

  private spawnPickup(x: number, y: number): void {
    const p = new Pickup(this);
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
    this.pickups.add(p);
  }

  private showWaveAnnouncement(): void {
    const wave = this.waveMgr.currentWave + 1;
    this.hudWaveAnnounce.setText(`WAVE ${wave}`);
    this.hudWaveAnnounce.setAlpha(1);
    this.tweens.add({
      targets: this.hudWaveAnnounce,
      alpha: 0,
      duration: 2000,
      delay: 1000,
    });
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

  // ─── HUD UPDATE ─────────────────────────────

  private updateHUD(): void {
    this.hudScore.setText(String(this.score));
    this.hudWave.setText(`WAVE ${this.waveMgr.currentWave}  ·  ${this.waveMgr.enemiesLeft} LEFT`);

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
    const cx = GAME_WIDTH / 2;
    const cy = 100;
    const ringRadius = 24;

    // Background ring
    this.hudComboRing.lineStyle(5, 0x222222, 0.5);
    this.hudComboRing.strokeCircle(cx, cy, ringRadius);

    if (combo >= 10) {
      // Progress arc to next weapon level
      this.hudComboRing.lineStyle(5, ringColor, 0.9);
      this.hudComboRing.beginPath();
      this.hudComboRing.arc(cx, cy, ringRadius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2, false);
      this.hudComboRing.strokePath();

      // Decay indicator (inner red arc that shrinks)
      if (isDecaying) {
        this.hudComboRing.lineStyle(2, 0xff4444, 0.8);
        this.hudComboRing.beginPath();
        this.hudComboRing.arc(cx, cy, ringRadius - 4, -Math.PI / 2, -Math.PI / 2 + decayPct * Math.PI * 2, true);
        this.hudComboRing.strokePath();
      }
    }

    // Combo text
    if (combo > 1) {
      const flashColor = isDecaying && Math.floor(this.time.now / 300) % 2 === 0 ? '#ff4444' : '#ffffff';
      this.hudCombo.setText(`x${combo}`).setColor(flashColor).setVisible(true);
    } else {
      this.hudCombo.setText('').setVisible(false);
    }

    // Weapon level badge
    this.hudComboLevel.setText(`Lv${level}`).setColor('#' + ringColor.toString(16).padStart(6, '0'));

    // Player overhead
    this.player.updateOverhead(this.weaponMgr.currentWeapon.name);
  }

  // ─── DEATH ──────────────────────────────────

  private onPlayerDeath(): void {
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
