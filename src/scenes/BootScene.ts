import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const { width, height } = this.cameras.main;

    const barBg = this.add.rectangle(width / 2, height / 2, 300, 20, 0x333333);
    barBg.setStrokeStyle(1, 0x666666);
    const barFill = this.add.rectangle(width / 2 - 148, height / 2, 0, 16, 0xe94560);
    barFill.setOrigin(0, 0.5);

    this.add.text(width / 2, height / 2 - 40, 'LOADING...', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.load.on('progress', (v: number) => {
      barFill.width = 296 * v;
    });
  }

  create(): void {
    this.createPlaceholderTextures();
    this.scene.start('Menu');
  }

  // ─── textures matching original Boxhead voxel style ───

  private createPlaceholderTextures(): void {
    this.createPlayerTextures();
    this.createZombieTexture();
    this.createDevilTexture();
    this.createBulletTexture();
    this.createFireballTexture();
    this.createPickupTexture();
    this.createTiles();
    this.createDoorTexture();
    this.createExplosionParticleTexture();
  }

  private createPlayerTextures(): void {
    // Generate 4 directional textures: player_up, player_down, player_left, player_right
    // Each has a bright "visor/gun" indicator on the facing side
    const dirs: { key: string; indicator: (g: Phaser.GameObjects.Graphics) => void }[] = [
      {
        key: 'player_up',
        indicator: (g) => {
          g.fillStyle(0xffff88);
          g.fillRect(12, 2, 8, 3);
        },
      },
      {
        key: 'player_down',
        indicator: (g) => {
          g.fillStyle(0xffff88);
          g.fillRect(12, 27, 8, 3);
        },
      },
      {
        key: 'player_left',
        indicator: (g) => {
          g.fillStyle(0xffff88);
          g.fillRect(2, 12, 5, 8);
        },
      },
      {
        key: 'player_right',
        indicator: (g) => {
          g.fillStyle(0xffff88);
          g.fillRect(25, 12, 5, 8);
        },
      },
    ];

    for (const dir of dirs) {
      const g = this.add.graphics();
      // Body — tan shirt
      g.fillStyle(0xc8a870);
      g.fillRect(6, 8, 20, 18);
      // Head — tan skin
      g.fillStyle(0xd4b896);
      g.fillRect(10, 2, 12, 10);
      // Hair — black
      g.fillStyle(0x1a1a1a);
      g.fillRect(10, 2, 12, 5);
      // Pants — dark grey
      g.fillStyle(0x3a3a3a);
      g.fillRect(8, 24, 8, 6);
      g.fillRect(16, 24, 8, 6);
      // Drop shadow
      g.fillStyle(0x000000, 0.25);
      g.fillRect(8, 30, 18, 4);
      // Directional indicator (bright visor/gun barrel)
      dir.indicator(g);
      g.generateTexture(dir.key, 32, 36);
      g.destroy();
    }
  }

  private createZombieTexture(): void {
    const g = this.add.graphics();
    // Body — light grey/white jumpsuit
    g.fillStyle(0xc8c8c8);
    g.fillRect(6, 8, 20, 18);
    // Head — dark grey/black
    g.fillStyle(0x2a2a2a);
    g.fillRect(10, 2, 12, 10);
    // Arms reaching forward
    g.fillStyle(0xb0b0b0);
    g.fillRect(2, 12, 6, 6);
    g.fillRect(24, 12, 6, 6);
    // Drop shadow
    g.fillStyle(0x000000, 0.25);
    g.fillRect(8, 30, 18, 4);
    g.generateTexture('zombie', 32, 36);
    g.destroy();
  }

  private createDevilTexture(): void {
    const g = this.add.graphics();
    // Body — dark red
    g.fillStyle(0x992222);
    g.fillRect(6, 10, 20, 16);
    // Head — bright red
    g.fillStyle(0xcc3333);
    g.fillRect(10, 2, 12, 10);
    // Horns
    g.fillStyle(0x661111);
    g.fillRect(8, 0, 4, 4);
    g.fillRect(20, 0, 4, 4);
    // Eyes — yellow
    g.fillStyle(0xffcc00);
    g.fillRect(11, 5, 3, 3);
    g.fillRect(18, 5, 3, 3);
    // Drop shadow
    g.fillStyle(0x000000, 0.25);
    g.fillRect(8, 30, 18, 4);
    g.generateTexture('devil', 32, 36);
    g.destroy();
  }

  private createBulletTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xffff88);
    g.fillRect(0, 1, 8, 2);
    g.fillRect(1, 0, 6, 4);
    g.generateTexture('bullet', 8, 4);
    g.destroy();
  }

  private createFireballTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0xff6600);
    g.fillCircle(5, 5, 5);
    g.fillStyle(0xffcc00);
    g.fillCircle(4, 4, 2);
    g.generateTexture('fireball', 10, 10);
    g.destroy();
  }

  private createPickupTexture(): void {
    const g = this.add.graphics();
    // Small red cube like original
    g.fillStyle(0xcc3333);
    g.fillRect(1, 1, 12, 12);
    g.fillStyle(0xff5555);
    g.fillRect(2, 2, 4, 4);
    g.generateTexture('pickup', 14, 14);
    g.destroy();
  }

  private createTiles(): void {
    // Floor — tan/beige sand with slight variation
    let g = this.add.graphics();
    g.fillStyle(0xd4c5a0);
    g.fillRect(0, 0, 40, 40);
    g.fillStyle(0xc8b888);
    g.fillRect(0, 0, 8, 12);
    g.fillRect(20, 24, 12, 8);
    g.fillRect(30, 2, 6, 10);
    g.generateTexture('tile_floor', 40, 40);
    g.destroy();

    // Wall — white/light blocks like original Boxhead
    g = this.add.graphics();
    // Main block
    g.fillStyle(0xd8d8d8);
    g.fillRect(2, 2, 36, 36);
    // Highlight (top-left light)
    g.fillStyle(0xeeeeee);
    g.fillRect(2, 2, 8, 36);
    g.fillRect(2, 2, 36, 8);
    // Shadow (bottom-right darker)
    g.fillStyle(0xb0b0b0);
    g.fillRect(30, 2, 8, 36);
    g.fillRect(2, 30, 36, 8);
    // Outline
    g.fillStyle(0x999999);
    g.fillRect(0, 0, 40, 2);
    g.fillRect(0, 0, 2, 40);
    g.fillRect(38, 0, 2, 40);
    g.fillRect(0, 38, 40, 2);
    g.generateTexture('tile_wall', 40, 40);
    g.destroy();

    // Crate — small red block from original
    g = this.add.graphics();
    g.fillStyle(0xcc4444);
    g.fillRect(2, 2, 36, 36);
    g.fillStyle(0xee5555);
    g.fillRect(2, 2, 10, 10);
    g.fillStyle(0x000000, 0.2);
    g.fillRect(6, 36, 32, 4);
    g.generateTexture('tile_crate', 40, 42);
    g.destroy();
  }

  private createDoorTexture(): void {
    // Dark doorway with lighter opening — used at map edge spawn points
    const g = this.add.graphics();
    // Dark outer frame
    g.fillStyle(0x333333);
    g.fillRect(0, 0, 40, 40);
    // Darker opening in center
    g.fillStyle(0x111111);
    g.fillRect(6, 4, 28, 32);
    // Slightly lighter "door" panels on sides
    g.fillStyle(0x444444);
    g.fillRect(8, 6, 10, 28);
    g.fillRect(22, 6, 10, 28);
    // Red glow at bottom (like a sinister light)
    g.fillStyle(0x661111, 0.6);
    g.fillRect(8, 28, 24, 6);
    g.generateTexture('tile_door', 40, 40);
    g.destroy();
  }

  private createExplosionParticleTexture(): void {
    // Small orange/yellow circle for explosion particles
    const g = this.add.graphics();
    g.fillStyle(0xff8800);
    g.fillCircle(4, 4, 4);
    g.fillStyle(0xffcc00);
    g.fillCircle(3, 3, 2);
    g.generateTexture('explosion_particle', 8, 8);
    g.destroy();
  }
}
