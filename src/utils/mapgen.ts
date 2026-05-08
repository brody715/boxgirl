import { WORLD, TILE_SIZE } from '../config/constants';

/** Which side of the map a door is on */
export type DoorSide = 'top' | 'bottom' | 'left' | 'right';

export interface DoorPosition {
  x: number;    // tile x
  y: number;    // tile y
  px: number;   // pixel x (center of tile)
  py: number;   // pixel y (center of tile)
  side: DoorSide;
}

export interface TileMapData {
  width: number;
  height: number;
  tiles: number[][];              // 0=floor, 1=wall, 2=door-floor, 3=barrel
  pickupSlots: { x: number; y: number }[];
  doorPositions: DoorPosition[];
}

interface Rect {
  x: number; y: number; w: number; h: number;
}

/**
 * Structured room map — 40×28 total with 2-tile border walls,
 * interior open areas, corridors, internal walls, barrel clusters,
 * and door spawn points at map edges.
 * ref1.md §16: 28×18 standard room interior, with open areas + corridors + corners.
 */
export function createBoxyMap(): TileMapData {
  const w = WORLD.TILES_X;
  const h = WORLD.TILES_Y;
  const tiles: number[][] = Array.from({ length: h }, () => Array(w).fill(0));
  const pickupSlots: { x: number; y: number }[] = [];
  const doorPositions: DoorPosition[] = [];

  // ── 1. Border walls (2-tile thick) ─────────────────
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < 2 || x >= w - 2 || y < 2 || y >= h - 2) {
        tiles[y][x] = 1; // wall
      }
    }
  }

  // ── 2. Punch door holes in the border ──────────────
  // Top edge doors — gaps at y=1 (outer wall) and y=0 (fill with door floor)
  const topDoors = [4, 10, 17, 24, 31, 36];
  const bottomDoors = [4, 10, 17, 24, 31, 36];
  const leftDoors = [3, 9, 15, 21, 25];
  const rightDoors = [3, 9, 15, 21, 25];

  for (const dx of topDoors) {
    if (dx >= w - 2) continue;
    tiles[0][dx] = 2;
    tiles[1][dx] = 2;
    doorPositions.push({ x: dx, y: 0, px: dx * TILE_SIZE + TILE_SIZE / 2, py: TILE_SIZE / 2, side: 'top' });
  }
  for (const dx of bottomDoors) {
    if (dx >= w - 2) continue;
    tiles[h - 1][dx] = 2;
    tiles[h - 2][dx] = 2;
    doorPositions.push({ x: dx, y: h - 1, px: dx * TILE_SIZE + TILE_SIZE / 2, py: (h - 1) * TILE_SIZE + TILE_SIZE / 2, side: 'bottom' });
  }
  for (const dy of leftDoors) {
    if (dy >= h - 2) continue;
    tiles[dy][0] = 2;
    tiles[dy][1] = 2;
    doorPositions.push({ x: 0, y: dy, px: TILE_SIZE / 2, py: dy * TILE_SIZE + TILE_SIZE / 2, side: 'left' });
  }
  for (const dy of rightDoors) {
    if (dy >= h - 2) continue;
    tiles[dy][w - 1] = 2;
    tiles[dy][w - 2] = 2;
    doorPositions.push({ x: w - 1, y: dy, px: (w - 1) * TILE_SIZE + TILE_SIZE / 2, py: dy * TILE_SIZE + TILE_SIZE / 2, side: 'right' });
  }

  // ── 3. Interior walls — create pockets and corridors ─
  // Define wall clusters as rectangles (tile coords, within interior 2..w-3, 2..h-3)
  const interiorWalls: Rect[] = [
    // Top-left pocket
    { x: 5, y: 5, w: 3, h: 1 },
    // Top-center divider
    { x: 18, y: 4, w: 4, h: 1 },
    // Top-right barriers
    { x: 30, y: 5, w: 2, h: 2 },
    // Left side corridor walls
    { x: 4, y: 12, w: 3, h: 1 },
    { x: 6, y: 10, w: 1, h: 3 },
    // Center obstacles
    { x: 17, y: 10, w: 1, h: 4 },
    { x: 22, y: 10, w: 1, h: 4 },
    { x: 19, y: 10, w: 2, h: 1 },
    // Right side walls
    { x: 32, y: 12, w: 2, h: 1 },
    { x: 33, y: 9, w: 1, h: 3 },
    // Bottom-left walls
    { x: 6, y: 18, w: 2, h: 2 },
    { x: 9, y: 17, w: 3, h: 1 },
    // Bottom-center wall
    { x: 16, y: 20, w: 8, h: 1 },
    { x: 19, y: 18, w: 2, h: 2 },
    // Bottom-right barriers
    { x: 31, y: 17, w: 3, h: 1 },
    { x: 30, y: 20, w: 1, h: 3 },
    // Mid-left vertical
    { x: 4, y: 16, w: 1, h: 3 },
    // Extra cover
    { x: 12, y: 7, w: 1, h: 2 },
    { x: 27, y: 7, w: 1, h: 2 },
    { x: 13, y: 19, w: 1, h: 2 },
    { x: 26, y: 19, w: 1, h: 2 },
    // Center pillars
    { x: 12, y: 13, w: 1, h: 1 },
    { x: 27, y: 13, w: 1, h: 1 },
  ];

  for (const wall of interiorWalls) {
    for (let dy = 0; dy < wall.h; dy++) {
      for (let dx = 0; dx < wall.w; dx++) {
        const tx = wall.x + dx;
        const ty = wall.y + dy;
        if (tx >= 2 && tx < w - 2 && ty >= 2 && ty < h - 2) {
          tiles[ty][tx] = 1;
        }
      }
    }
  }

  // ── 4. Barrel clusters (near walls, not blocking paths) ─
  const barrelSeeds: { x: number; y: number }[] = [
    // Near top-left pocket
    { x: 6, y: 6 }, { x: 7, y: 6 },
    // Near top-right
    { x: 31, y: 7 }, { x: 32, y: 6 },
    // Mid-left
    { x: 5, y: 11 }, { x: 5, y: 13 },
    // Mid-right
    { x: 34, y: 14 }, { x: 33, y: 15 },
    // Center pocket
    { x: 18, y: 11 }, { x: 21, y: 11 },
    // Bottom-left cluster
    { x: 7, y: 19 },
    // Bottom-right
    { x: 32, y: 18 }, { x: 32, y: 21 },
    // Near bottom-center
    { x: 17, y: 21 }, { x: 22, y: 21 },
    // Edge barrels
    { x: 10, y: 3 }, { x: 28, y: 3 },
    { x: 3, y: 8 }, { x: 3, y: 20 },
    { x: 36, y: 8 }, { x: 36, y: 20 },
    { x: 10, y: 24 }, { x: 28, y: 24 },
  ];

  for (const seed of barrelSeeds) {
    if (seed.x >= 2 && seed.x < w - 2 && seed.y >= 2 && seed.y < h - 2) {
      if (tiles[seed.y][seed.x] === 0) {
        tiles[seed.y][seed.x] = 3; // barrel
      }
    }
  }

  // ── 5. Pickup slots (open floor areas) ────────────
  const pickupSeeds = [
    // Near open areas
    { x: 14, y: 6 }, { x: 25, y: 6 },
    { x: 10, y: 10 }, { x: 29, y: 10 },
    { x: 14, y: 14 }, { x: 25, y: 14 },
    { x: 10, y: 18 }, { x: 29, y: 18 },
    { x: 14, y: 22 }, { x: 25, y: 22 },
    // Central open area
    { x: 19, y: 14 }, { x: 20, y: 14 },
  ];

  for (const seed of pickupSeeds) {
    if (tiles[seed.y][seed.x] === 0) {
      pickupSlots.push({ x: seed.x, y: seed.y });
    }
  }

  return { width: w, height: h, tiles, pickupSlots, doorPositions };
}
