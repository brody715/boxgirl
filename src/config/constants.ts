export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const TILE_SIZE = 40;

// ref1.md §3.2: 100 HP, 4.2 tiles/sec, 0.35s invincibility
export const PLAYER = {
  SPEED: 220,
  MAX_HP: 100,
  SIZE: 28,
  INVINCIBLE_MS: 350,
};

export const WEAPON_KEYS = [
  'pistol', 'uzi', 'shotgun', 'grenade', 'barrel', 'rocket', 'railgun', 'airstrike',
] as const;

export type WeaponType = (typeof WEAPON_KEYS)[number];

// ref1.md §7.1: Weapon unlock by wave (adjusted for earlier variety)
export const WEAPON_UNLOCK_WAVE: Record<WeaponType, number> = {
  pistol: 1,
  uzi: 1,
  shotgun: 1,
  grenade: 1,
  barrel: 3,
  rocket: 5,
  railgun: 7,
  airstrike: 9,
};

// ref1.md §7.2: Weapon level by multiplier
export const WEAPON_LEVELS = [
  { level: 1, multiplier: 1 },
  { level: 2, multiplier: 25 },
  { level: 3, multiplier: 50 },
  { level: 4, multiplier: 100 },
  { level: 5, multiplier: 200 },
] as const;

export const WEAPON_LEVEL_MAX = 5;

// ref1.md §6.2: Tiered combo decay
export const COMBO_TIERS = [
  { min: 1, max: 9, decayMs: Infinity },
  { min: 10, max: 24, decayMs: 2000 },
  { min: 25, max: 49, decayMs: 1500 },
  { min: 50, max: 99, decayMs: 1000 },
  { min: 100, max: 199, decayMs: 650 },
  { min: 200, max: 399, decayMs: 450 },
  { min: 400, max: 699, decayMs: 300 },
  { min: 700, max: 999, decayMs: 200 },
] as const;

export const COMBO_MAX = 999;
export const COMBO_DECAY_DELAY = 2000; // ms grace period after kill §6.1
export const COMBO_HIT_PENALTY_DURATION = 2000; // §6.1: double decay for 2s after hit

// ref1.md §10.2: Ammo box system
export const PICKUP_AMMO = {
  MAX_ON_MAP: 5,
  RESPAWN_INTERVAL: 8000,
  RESPAWN_DELAY: 10000, // after being picked up
};

// ref1.md §17.2: Health pack system
export const PICKUP_HEALTH = {
  VALUE: 25,
  MAX_ON_MAP: 1,
  RESPAWN_INTERVAL: 25000,
  LOW_HP_THRESHOLD: 60, // higher spawn chance below this
};

// ref1.md §15.2: Spawn rules
export const SPAWN = {
  MIN_DISTANCE: 240, // 6 tiles × 40px
  DOOR_COUNT_MIN: 8,
  DOOR_COUNT_MAX: 16,
  MAX_CONSECUTIVE_DOOR: 3,
  SPAWN_ANIM_DELAY: 150, // ms door glow before enemy appears
};

// ref1.md §14.4: On-screen enemy caps
export const ENEMY_CAPS = [
  { waveMin: 1, waveMax: 5, cap: 28 },
  { waveMin: 6, waveMax: 10, cap: 42 },
  { waveMin: 11, waveMax: 20, cap: 64 },
  { waveMin: 21, waveMax: 30, cap: 82 },
  { waveMin: 31, waveMax: Infinity, cap: 96 },
];

// ref1.md §16.1: Map dimensions (40×28 total with 28×18 interior room)
export const WORLD = {
  TILES_X: 40,
  TILES_Y: 28,
  ROOM_TILES_X: 28, // interior room (excluding outer walls)
  ROOM_TILES_Y: 18,
};

export const PICKUP = {
  LIFETIME: 15000,
  FLASH_START: 5000,
  SIZE: 16,
};
