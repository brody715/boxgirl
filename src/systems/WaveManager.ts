import Phaser from 'phaser';
import { generateWave, type WaveDef } from '../config/waves';
import { WORLD, TILE_SIZE, SPAWN } from '../config/constants';
import type { EnemyType } from '../config/enemies';
import type { DoorPosition } from '../utils/mapgen';

export type SpawnType = EnemyType;

export interface SpawnEvent {
  type: SpawnType;
  x: number;
  y: number;
  door: DoorPosition;
}

export class WaveManager {
  private scene: Phaser.Scene;
  private waveNumber: number = 0;
  private enemiesRemaining: number = 0;
  private spawnQueue: SpawnEvent[] = [];
  private spawnTimer: Phaser.Time.TimerEvent | null = null;
  private waveDef: WaveDef | null = null;
  private betweenWaves: boolean = false;
  private doors: DoorPosition[];
  private doorConsecutive: Map<number, number> = new Map();

  public onWaveComplete: (() => void) | null = null;
  public onSpawnReady: ((event: SpawnEvent) => void) | null = null;
  public canSpawn: (() => boolean) | null = null;

  constructor(scene: Phaser.Scene, doors: DoorPosition[]) {
    this.scene = scene;
    this.doors = doors;
  }

  get currentWave(): number {
    return this.waveNumber;
  }

  get enemiesLeft(): number {
    return this.enemiesRemaining;
  }

  get isBetweenWaves(): boolean {
    return this.betweenWaves;
  }

  get onScreenCap(): number {
    return this.waveDef?.onScreenCap ?? 30;
  }

  startFirstWave(): void {
    this.waveNumber = 0;
    this.startNextWave();
  }

  startNextWave(): void {
    this.waveNumber++;
    const def = generateWave(this.waveNumber);
    this.waveDef = def;
    this.enemiesRemaining = def.totalEnemies;
    this.betweenWaves = false;
    this.spawnTimer?.destroy();
    this.spawnTimer = null;

    const allTypes = this.buildSpawnTypes(def.totalEnemies);
    Phaser.Utils.Array.Shuffle(allTypes);

    // Build spawn queue using door positions
    this.spawnQueue = [];
    this.doorConsecutive.clear();

    for (const type of allTypes) {
      const door = this.pickDoor();
      if (door) {
        const doorIdx = this.doors.indexOf(door);
        this.doorConsecutive.set(doorIdx, (this.doorConsecutive.get(doorIdx) || 0) + 1);
      }
      const pos = door
        ? { x: door.px, y: door.py }
        : this.randomEdgePosition();
      this.spawnQueue.push({ type, x: pos.x, y: pos.y, door: door! });
    }

    this.spawnTimer = this.scene.time.addEvent({
      delay: def.spawnInterval,
      callback: this.tickSpawn,
      callbackScope: this,
      loop: true,
    });
  }

  private buildSpawnTypes(total: number): SpawnType[] {
    const types: SpawnType[] = [];
    const add = (type: SpawnType, count: number) => {
      for (let i = 0; i < count; i++) types.push(type);
    };

    const bossCount = this.waveNumber > 0 && this.waveNumber % 5 === 0 ? 1 : 0;
    const pool = Math.max(0, total - bossCount);
    const devilCount = this.waveNumber >= 4 ? Math.floor(pool * Math.min(0.28, 0.08 + this.waveNumber * 0.01)) : 0;
    const fatCount = this.waveNumber >= 3 ? Math.floor(pool * Math.min(0.22, 0.08 + this.waveNumber * 0.008)) : 0;
    const fastCount = this.waveNumber >= 2 ? Math.floor(pool * Math.min(0.32, 0.14 + this.waveNumber * 0.01)) : 0;
    const basicCount = Math.max(0, pool - devilCount - fatCount - fastCount);

    add('bossDevil', bossCount);
    add('devil', devilCount);
    add('fatZombie', fatCount);
    add('fastZombie', fastCount);
    add('zombie', basicCount);
    return types;
  }

  private tickSpawn(): void {
    if (this.spawnQueue.length === 0) {
      this.spawnTimer?.destroy();
      this.spawnTimer = null;
      return;
    }

    const def = this.waveDef;
    const batchMax = def ? Phaser.Math.Between(def.spawnBatchMin, def.spawnBatchMax) : 1;
    for (let i = 0; i < batchMax; i++) {
      if (this.canSpawn && !this.canSpawn()) return;
      const event = this.spawnQueue.shift();
      if (!event) return;
      this.onSpawnReady?.(event);
    }
  }

  /** Pick a door weighted by distance from player, respecting consecutive spawn limit */
  private pickDoor(): DoorPosition | null {
    if (this.doors.length === 0) return null;

    // Weight doors by distance from player (farther = higher priority)
    const player = (this.scene as any).player;
    const px = player?.x ?? WORLD.TILES_X * TILE_SIZE / 2;
    const py = player?.y ?? WORLD.TILES_Y * TILE_SIZE / 2;

    const candidates = this.doors
      .map((door, idx) => {
        const dist = Phaser.Math.Distance.Between(px, py, door.px, door.py);
        const consec = this.doorConsecutive.get(idx) || 0;
        // Disqualify if too close or over consecutive limit
        if (dist < SPAWN.MIN_DISTANCE || consec >= SPAWN.MAX_CONSECUTIVE_DOOR) {
          return { door, idx, weight: -1 };
        }
        // Weight = distance (farther is better)
        return { door, idx, weight: dist };
      })
      .filter(c => c.weight > 0);

    if (candidates.length === 0) {
      // Fallback: pick any door (relax consecutive limit)
      const farEnough = this.doors
        .map((door, idx) => {
          const dist = Phaser.Math.Distance.Between(px, py, door.px, door.py);
          return { door, idx, dist };
        })
        .filter(c => c.dist >= SPAWN.MIN_DISTANCE * 0.7);

      if (farEnough.length > 0) {
        const pick = Phaser.Utils.Array.GetRandom(farEnough);
        return pick.door;
      }
      return Phaser.Utils.Array.GetRandom(this.doors);
    }

    // Weighted random selection by distance
    const totalWeight = candidates.reduce((sum, c) => sum + c.weight, 0);
    let r = Math.random() * totalWeight;
    for (const c of candidates) {
      r -= c.weight;
      if (r <= 0) return c.door;
    }
    return candidates[candidates.length - 1].door;
  }

  private randomEdgePosition(): { x: number; y: number } {
    const pad = 3;
    const edge = Phaser.Math.Between(0, 3);
    const w = WORLD.TILES_X - pad * 2;
    const h = WORLD.TILES_Y - pad * 2;

    let tx: number, ty: number;
    switch (edge) {
      case 0: tx = Phaser.Math.Between(0, w); ty = 0; break;
      case 1: tx = w; ty = Phaser.Math.Between(0, h); break;
      case 2: tx = Phaser.Math.Between(0, w); ty = h; break;
      default: tx = 0; ty = Phaser.Math.Between(0, h); break;
    }

    return {
      x: (tx + pad) * TILE_SIZE + TILE_SIZE / 2,
      y: (ty + pad) * TILE_SIZE + TILE_SIZE / 2,
    };
  }

  onEnemyKilled(): void {
    this.enemiesRemaining = Math.max(0, this.enemiesRemaining - 1);

    if (this.enemiesRemaining <= 0 && this.spawnQueue.length === 0) {
      this.betweenWaves = true;
      const def = generateWave(this.waveNumber + 1);
      this.scene.time.delayedCall(def.prepTime * 1000, () => {
        this.onWaveComplete?.();
      });
    }
  }

  destroy(): void {
    if (this.spawnTimer) {
      this.spawnTimer.destroy();
    }
  }
}
