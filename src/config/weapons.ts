import type { WeaponType } from './constants';

export interface WeaponLevelDef {
  damage: number;
  fireRate: number;       // ms between shots
  bulletSpeed: number;
  bulletsPerShot: number;
  spread: number;          // radians
  ammoPerPickup: number;
  maxAmmo: number;
  bulletLifetime: number;  // ms
  color: number;
  extra?: {               // level-specific bonuses
    penetration?: number;  // enemies pierced
    knockback?: number;    // tile push
    explosionRadius?: number;
    explosionDamage?: number;
    fireDuration?: number;
  };
}

export interface WeaponDef {
  key: WeaponType;
  name: string;
  infiniteAmmo: boolean;
  unlockWave: number;
  levels: WeaponLevelDef[];
}

// ref1.md §§9.1-9.8: Weapon stats per level
// Level index = level-1 (levels[0]=L1, levels[1]=L2, etc.)
export const WEAPON_DEFS: Record<WeaponType, WeaponDef> = {
  pistol: {
    key: 'pistol',
    name: 'Pistol',
    infiniteAmmo: true,
    unlockWave: 1,
    levels: [
      { damage: 10, fireRate: 333, bulletSpeed: 480, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44 },
      { damage: 12, fireRate: 286, bulletSpeed: 480, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44 },
      { damage: 15, fireRate: 250, bulletSpeed: 520, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44 },
      { damage: 18, fireRate: 222, bulletSpeed: 520, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { penetration: 1 } },
      { damage: 22, fireRate: 200, bulletSpeed: 560, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { penetration: 1 } },
    ],
  },
  uzi: {
    key: 'uzi',
    name: 'UZI',
    infiniteAmmo: false,
    unlockWave: 2,
    levels: [
      { damage: 6,  fireRate: 125, bulletSpeed: 480, bulletsPerShot: 1, spread: 0.06,  ammoPerPickup: 40, maxAmmo: 120, bulletLifetime: 1200, color: 0xff8844 },
      { damage: 7,  fireRate: 111, bulletSpeed: 480, bulletsPerShot: 1, spread: 0.06,  ammoPerPickup: 50, maxAmmo: 160, bulletLifetime: 1200, color: 0xff8844 },
      { damage: 8,  fireRate: 100, bulletSpeed: 520, bulletsPerShot: 1, spread: 0.05,  ammoPerPickup: 60, maxAmmo: 200, bulletLifetime: 1200, color: 0xff8844 },
      { damage: 9,  fireRate:  91, bulletSpeed: 520, bulletsPerShot: 1, spread: 0.05,  ammoPerPickup: 70, maxAmmo: 240, bulletLifetime: 1200, color: 0xff8844 },
      { damage: 10, fireRate:  83, bulletSpeed: 560, bulletsPerShot: 1, spread: 0.04,  ammoPerPickup: 80, maxAmmo: 300, bulletLifetime: 1200, color: 0xff8844 },
    ],
  },
  shotgun: {
    key: 'shotgun',
    name: 'Shotgun',
    infiniteAmmo: false,
    unlockWave: 3,
    levels: [
      { damage: 8,  fireRate: 714, bulletSpeed: 400, bulletsPerShot: 5, spread: 0.35,  ammoPerPickup: 10, maxAmmo: 30,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 0.8 } },
      { damage: 9,  fireRate: 667, bulletSpeed: 400, bulletsPerShot: 6, spread: 0.33,  ammoPerPickup: 10, maxAmmo: 40,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 0.9 } },
      { damage: 10, fireRate: 625, bulletSpeed: 420, bulletsPerShot: 7, spread: 0.31,  ammoPerPickup: 12, maxAmmo: 50,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 1.0 } },
      { damage: 11, fireRate: 588, bulletSpeed: 420, bulletsPerShot: 8, spread: 0.29,  ammoPerPickup: 12, maxAmmo: 60,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 1.1 } },
      { damage: 12, fireRate: 556, bulletSpeed: 440, bulletsPerShot: 9, spread: 0.27,  ammoPerPickup: 14, maxAmmo: 70,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 1.2 } },
    ],
  },
  barrel: {
    key: 'barrel',
    name: 'Barrel',
    infiniteAmmo: false,
    unlockWave: 4,
    levels: [
      { damage: 80,  fireRate: 2000, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 4,  maxAmmo: 10,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 64,  explosionDamage: 80,  fireDuration: 2000 } },
      { damage: 100, fireRate: 2000, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 4,  maxAmmo: 14,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 72,  explosionDamage: 100, fireDuration: 2500 } },
      { damage: 120, fireRate: 2000, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 5,  maxAmmo: 18,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 80,  explosionDamage: 120, fireDuration: 3000 } },
      { damage: 150, fireRate: 2000, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 6,  maxAmmo: 24,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 88,  explosionDamage: 150, fireDuration: 3500 } },
      { damage: 180, fireRate: 2000, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 8,  maxAmmo: 32,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 100, explosionDamage: 180, fireDuration: 4000 } },
    ],
  },
  rocket: {
    key: 'rocket',
    name: 'Rocket',
    infiniteAmmo: false,
    unlockWave: 8,
    levels: [
      { damage: 130, fireRate: 1250, bulletSpeed: 300, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 4,  maxAmmo: 15,  bulletLifetime: 3000, color: 0xff6600, extra: { explosionRadius: 80,  explosionDamage: 130, fireDuration: 2000 } },
      { damage: 160, fireRate: 1176, bulletSpeed: 300, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 4,  maxAmmo: 20,  bulletLifetime: 3000, color: 0xff6600, extra: { explosionRadius: 88,  explosionDamage: 160, fireDuration: 2500 } },
      { damage: 200, fireRate: 1111, bulletSpeed: 320, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 5,  maxAmmo: 25,  bulletLifetime: 3000, color: 0xff6600, extra: { explosionRadius: 96,  explosionDamage: 200, fireDuration: 3000 } },
      { damage: 250, fireRate: 1053, bulletSpeed: 320, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 5,  maxAmmo: 30,  bulletLifetime: 3500, color: 0xff6600, extra: { explosionRadius: 108, explosionDamage: 250, fireDuration: 3500 } },
      { damage: 320, fireRate: 1000, bulletSpeed: 350, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 6,  maxAmmo: 40,  bulletLifetime: 3500, color: 0xff6600, extra: { explosionRadius: 120, explosionDamage: 320, fireDuration: 4000 } },
    ],
  },
};
