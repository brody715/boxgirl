export interface EnemyDef {
  key: string;
  name: string;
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
    name: 'Zombie',
    hp: 30,         // §13.2
    speed: 80,       // 2.0 tiles/sec × 40px
    damage: 10,      // contact damage §4.2
    scoreValue: 10,  // §5.1
    attackRange: 32, // melee contact range
    attackCooldown: 700, // 0.7s §13.2
    color: 0x44aa44,
    size: 28,
  },
  devil: {
    key: 'devil',
    name: 'Devil',
    hp: 150,         // §13.5
    speed: 64,        // 1.6 tiles/sec × 40px
    damage: 20,       // fireball damage §4.2
    scoreValue: 100,  // §5.1
    attackRange: 200, // 5 tiles §13.5
    attackCooldown: 2500, // 2.5s §13.5
    color: 0xcc2222,
    size: 28,
  },
} satisfies Record<string, EnemyDef>;
