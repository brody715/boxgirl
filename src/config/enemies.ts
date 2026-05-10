import { ASSET_KEYS } from '../resources/ResourceLoader';

export interface EnemyDef {
  key: string;
  name: string;
  texture: string;
  hp: number;
  speed: number;
  damage: number;
  scoreValue: number;
  attackRange: number; // 0 = melee, >0 = ranged
  attackCooldown: number; // ms between attacks
  color: number;
  size: number;
}

// ref1.md §13: Enemy stats
export const ENEMY_DEFS = {
  zombie: {
    key: 'zombie',
    name: 'Basic Slime',
    texture: ASSET_KEYS.slimeBasic,
    hp: 30,         // §13.2
    speed: 55,
    damage: 6,
    scoreValue: 10,  // §5.1
    attackRange: 32, // melee contact range
    attackCooldown: 900,
    color: 0x44aa44,
    size: 28,
  },
  fastZombie: {
    key: 'fastZombie',
    name: 'Gale Slime',
    texture: ASSET_KEYS.slimeSwift,
    hp: 22,
    speed: 112,
    damage: 5,
    scoreValue: 15,
    attackRange: 30,
    attackCooldown: 650,
    color: 0x21c8ee,
    size: 26,
  },
  fatZombie: {
    key: 'fatZombie',
    name: 'Armor Slime',
    texture: ASSET_KEYS.slimeBulwark,
    hp: 95,
    speed: 42,
    damage: 14,
    scoreValue: 35,
    attackRange: 36,
    attackCooldown: 950,
    color: 0xe0b521,
    size: 34,
  },
  devil: {
    key: 'devil',
    name: 'Fire Slime',
    texture: ASSET_KEYS.slimeEmber,
    hp: 150,         // §13.5
    speed: 64,        // 1.6 tiles/sec × 40px
    damage: 20,       // fireball damage §4.2
    scoreValue: 100,  // §5.1
    attackRange: 200, // 5 tiles §13.5
    attackCooldown: 2500, // 2.5s §13.5
    color: 0xcc2222,
    size: 28,
  },
  bossDevil: {
    key: 'bossDevil',
    name: 'Slime King',
    texture: ASSET_KEYS.slimeKing,
    hp: 650,
    speed: 38,
    damage: 26,
    scoreValue: 500,
    attackRange: 240,
    attackCooldown: 1700,
    color: 0xff6f96,
    size: 46,
  },
} satisfies Record<string, EnemyDef>;

export type EnemyType = keyof typeof ENEMY_DEFS;
