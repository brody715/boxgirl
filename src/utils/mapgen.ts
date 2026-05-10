import { WORLD, TILE_SIZE } from '../config/constants';

export type DoorSide = 'top' | 'bottom' | 'left' | 'right';

export interface DoorPosition {
  x: number;
  y: number;
  px: number;
  py: number;
  side: DoorSide;
}

export interface TileMapData {
  width: number;
  height: number;
  tiles: number[][];
  pickupSlots: { x: number; y: number }[];
  doorPositions: DoorPosition[];
}

const toDoor = (x: number, y: number, side: DoorSide): DoorPosition => ({
  x,
  y,
  px: x * TILE_SIZE + TILE_SIZE / 2,
  py: y * TILE_SIZE + TILE_SIZE / 2,
  side,
});

export function createBoxyMap(): TileMapData {
  const w = WORLD.TILES_X;
  const h = WORLD.TILES_Y;
  const tiles: number[][] = Array.from({ length: h }, () => Array(w).fill(0));

  // The reference arena is mostly open. Barrels provide the repeated cover rhythm.
  const barrelSeeds: { x: number; y: number }[] = [
    { x: 5, y: 3 }, { x: 13, y: 3 }, { x: 21, y: 3 }, { x: 29, y: 3 }, { x: 37, y: 3 },
    { x: 5, y: 10 }, { x: 13, y: 10 }, { x: 21, y: 10 }, { x: 29, y: 10 }, { x: 37, y: 10 },
    { x: 5, y: 17 }, { x: 13, y: 17 }, { x: 21, y: 17 }, { x: 29, y: 17 }, { x: 37, y: 17 },
    { x: 5, y: 24 }, { x: 13, y: 24 }, { x: 21, y: 24 }, { x: 29, y: 24 }, { x: 37, y: 24 },
  ];

  for (const seed of barrelSeeds) {
    if (seed.x >= 0 && seed.x < w && seed.y >= 0 && seed.y < h) {
      tiles[seed.y][seed.x] = 3;
    }
  }

  const pickupSlots = [
    { x: 9, y: 3 }, { x: 25, y: 3 }, { x: 33, y: 3 },
    { x: 9, y: 10 }, { x: 25, y: 10 }, { x: 33, y: 10 },
    { x: 9, y: 17 }, { x: 25, y: 17 }, { x: 33, y: 17 },
    { x: 9, y: 24 }, { x: 25, y: 24 }, { x: 33, y: 24 },
    { x: 17, y: 7 }, { x: 17, y: 20 },
  ].filter((slot) => tiles[slot.y][slot.x] === 0);

  const doorPositions: DoorPosition[] = [
    ...[3, 9, 15, 21, 27, 33, 38].map((x) => toDoor(x, 0, 'top')),
    ...[3, 9, 15, 21, 27, 33, 38].map((x) => toDoor(x, h - 1, 'bottom')),
    ...[4, 9, 14, 19, 24].map((y) => toDoor(0, y, 'left')),
    ...[4, 9, 14, 19, 24].map((y) => toDoor(w - 1, y, 'right')),
  ];

  return { width: w, height: h, tiles, pickupSlots, doorPositions };
}
