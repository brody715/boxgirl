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
      { damage: 10, fireRate: 333, bulletSpeed: 480, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { knockback: 0.55 } },
      { damage: 12, fireRate: 286, bulletSpeed: 480, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { knockback: 0.6 } },
      { damage: 15, fireRate: 250, bulletSpeed: 520, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { knockback: 0.68 } },
      { damage: 18, fireRate: 222, bulletSpeed: 520, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { penetration: 1, knockback: 0.72 } },
      { damage: 22, fireRate: 200, bulletSpeed: 560, bulletsPerShot: 1, spread: 0,      ammoPerPickup: 0,  maxAmmo: -1, bulletLifetime: 1500, color: 0xffdd44, extra: { penetration: 1, knockback: 0.8 } },
    ],
  },
  uzi: {
    key: 'uzi',
    name: 'UZI',
    infiniteAmmo: false,
    unlockWave: 2,
    levels: [
      { damage: 6,  fireRate: 125, bulletSpeed: 480, bulletsPerShot: 1, spread: 0.06,  ammoPerPickup: 40, maxAmmo: 120, bulletLifetime: 1200, color: 0xff8844, extra: { knockback: 0.66 } },
      { damage: 7,  fireRate: 111, bulletSpeed: 480, bulletsPerShot: 1, spread: 0.06,  ammoPerPickup: 50, maxAmmo: 160, bulletLifetime: 1200, color: 0xff8844, extra: { knockback: 0.7 } },
      { damage: 8,  fireRate: 100, bulletSpeed: 520, bulletsPerShot: 1, spread: 0.05,  ammoPerPickup: 60, maxAmmo: 200, bulletLifetime: 1200, color: 0xff8844, extra: { knockback: 0.74 } },
      { damage: 9,  fireRate:  91, bulletSpeed: 520, bulletsPerShot: 1, spread: 0.05,  ammoPerPickup: 70, maxAmmo: 240, bulletLifetime: 1200, color: 0xff8844, extra: { knockback: 0.78 } },
      { damage: 10, fireRate:  83, bulletSpeed: 560, bulletsPerShot: 1, spread: 0.04,  ammoPerPickup: 80, maxAmmo: 300, bulletLifetime: 1200, color: 0xff8844, extra: { knockback: 0.84 } },
    ],
  },
  shotgun: {
    key: 'shotgun',
    name: 'Shotgun',
    infiniteAmmo: false,
    unlockWave: 3,
    levels: [
      { damage: 8,  fireRate: 357, bulletSpeed: 400, bulletsPerShot: 5, spread: 0.35,  ammoPerPickup: 10, maxAmmo: 30,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 0.8 } },
      { damage: 9,  fireRate: 334, bulletSpeed: 400, bulletsPerShot: 6, spread: 0.33,  ammoPerPickup: 10, maxAmmo: 40,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 0.9 } },
      { damage: 10, fireRate: 313, bulletSpeed: 420, bulletsPerShot: 7, spread: 0.31,  ammoPerPickup: 12, maxAmmo: 50,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 1.0 } },
      { damage: 11, fireRate: 294, bulletSpeed: 420, bulletsPerShot: 8, spread: 0.29,  ammoPerPickup: 12, maxAmmo: 60,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 1.1 } },
      { damage: 12, fireRate: 278, bulletSpeed: 440, bulletsPerShot: 9, spread: 0.27,  ammoPerPickup: 14, maxAmmo: 70,  bulletLifetime: 700, color: 0xff4444, extra: { knockback: 1.2 } },
    ],
  },
  grenade: {
    key: 'grenade',
    name: 'Grenade',
    infiniteAmmo: false,
    unlockWave: 1,
    levels: [
      { damage: 95,  fireRate: 650, bulletSpeed: 260, bulletsPerShot: 1, spread: 0, ammoPerPickup: 5, maxAmmo: 18, bulletLifetime: 650, color: 0x9fbd3a, extra: { explosionRadius: 112, explosionDamage: 95 } },
      { damage: 115, fireRate: 620, bulletSpeed: 275, bulletsPerShot: 1, spread: 0, ammoPerPickup: 5, maxAmmo: 22, bulletLifetime: 700, color: 0x9fbd3a, extra: { explosionRadius: 124, explosionDamage: 115 } },
      { damage: 140, fireRate: 580, bulletSpeed: 290, bulletsPerShot: 1, spread: 0, ammoPerPickup: 6, maxAmmo: 26, bulletLifetime: 750, color: 0x9fbd3a, extra: { explosionRadius: 136, explosionDamage: 140 } },
      { damage: 165, fireRate: 540, bulletSpeed: 305, bulletsPerShot: 1, spread: 0, ammoPerPickup: 6, maxAmmo: 30, bulletLifetime: 800, color: 0x9fbd3a, extra: { explosionRadius: 150, explosionDamage: 165 } },
      { damage: 195, fireRate: 500, bulletSpeed: 320, bulletsPerShot: 1, spread: 0, ammoPerPickup: 7, maxAmmo: 36, bulletLifetime: 850, color: 0x9fbd3a, extra: { explosionRadius: 166, explosionDamage: 195 } },
    ],
  },
  barrel: {
    key: 'barrel',
    name: 'Barrel',
    infiniteAmmo: false,
    unlockWave: 4,
    levels: [
      { damage: 80,  fireRate: 120, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 4,  maxAmmo: 10,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 64,  explosionDamage: 80,  fireDuration: 2000 } },
      { damage: 100, fireRate: 110, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 4,  maxAmmo: 14,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 72,  explosionDamage: 100, fireDuration: 2500 } },
      { damage: 120, fireRate: 100, bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 5,  maxAmmo: 18,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 80,  explosionDamage: 120, fireDuration: 3000 } },
      { damage: 150, fireRate: 90,  bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 6,  maxAmmo: 24,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 88,  explosionDamage: 150, fireDuration: 3500 } },
      { damage: 180, fireRate: 80,  bulletSpeed: 0,    bulletsPerShot: 0, spread: 0,     ammoPerPickup: 8,  maxAmmo: 32,  bulletLifetime: 0,    color: 0x888888, extra: { explosionRadius: 100, explosionDamage: 180, fireDuration: 4000 } },
    ],
  },
  rocket: {
    key: 'rocket',
    name: 'Rocket',
    infiniteAmmo: false,
    unlockWave: 8,
    levels: [
      { damage: 220, fireRate: 1250, bulletSpeed: 300, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 4,  maxAmmo: 15,  bulletLifetime: 3000, color: 0xff2a18, extra: { explosionRadius: 108, explosionDamage: 220, fireDuration: 2000 } },
      { damage: 260, fireRate: 1176, bulletSpeed: 300, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 4,  maxAmmo: 20,  bulletLifetime: 3000, color: 0xff2a18, extra: { explosionRadius: 118, explosionDamage: 260, fireDuration: 2500 } },
      { damage: 320, fireRate: 1111, bulletSpeed: 320, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 5,  maxAmmo: 25,  bulletLifetime: 3000, color: 0xff2a18, extra: { explosionRadius: 128, explosionDamage: 320, fireDuration: 3000 } },
      { damage: 390, fireRate: 1053, bulletSpeed: 320, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 5,  maxAmmo: 30,  bulletLifetime: 3500, color: 0xff2a18, extra: { explosionRadius: 140, explosionDamage: 390, fireDuration: 3500 } },
      { damage: 500, fireRate: 1000, bulletSpeed: 350, bulletsPerShot: 1, spread: 0,     ammoPerPickup: 6,  maxAmmo: 40,  bulletLifetime: 3500, color: 0xff2a18, extra: { explosionRadius: 154, explosionDamage: 500, fireDuration: 4000 } },
    ],
  },
  railgun: {
    key: 'railgun',
    name: 'Railgun',
    infiniteAmmo: false,
    unlockWave: 7,
    levels: [
      { damage: 80,  fireRate: 900, bulletSpeed: 850, bulletsPerShot: 1, spread: 0, ammoPerPickup: 5, maxAmmo: 18, bulletLifetime: 850, color: 0x2bdcff, extra: { penetration: 3 } },
      { damage: 95,  fireRate: 850, bulletSpeed: 900, bulletsPerShot: 1, spread: 0, ammoPerPickup: 5, maxAmmo: 22, bulletLifetime: 900, color: 0x2bdcff, extra: { penetration: 4 } },
      { damage: 115, fireRate: 800, bulletSpeed: 950, bulletsPerShot: 1, spread: 0, ammoPerPickup: 6, maxAmmo: 26, bulletLifetime: 950, color: 0x2bdcff, extra: { penetration: 5 } },
      { damage: 140, fireRate: 760, bulletSpeed: 1000, bulletsPerShot: 1, spread: 0, ammoPerPickup: 6, maxAmmo: 30, bulletLifetime: 1000, color: 0x2bdcff, extra: { penetration: 6 } },
      { damage: 170, fireRate: 700, bulletSpeed: 1050, bulletsPerShot: 1, spread: 0, ammoPerPickup: 7, maxAmmo: 36, bulletLifetime: 1050, color: 0x2bdcff, extra: { penetration: 8 } },
    ],
  },
  airstrike: {
    key: 'airstrike',
    name: 'Airstrike',
    infiniteAmmo: false,
    unlockWave: 9,
    levels: [
      { damage: 160, fireRate: 2600, bulletSpeed: 0, bulletsPerShot: 0, spread: 0, ammoPerPickup: 2, maxAmmo: 8,  bulletLifetime: 0, color: 0xffc02e, extra: { explosionRadius: 120, explosionDamage: 160 } },
      { damage: 190, fireRate: 2450, bulletSpeed: 0, bulletsPerShot: 0, spread: 0, ammoPerPickup: 2, maxAmmo: 10, bulletLifetime: 0, color: 0xffc02e, extra: { explosionRadius: 132, explosionDamage: 190 } },
      { damage: 230, fireRate: 2300, bulletSpeed: 0, bulletsPerShot: 0, spread: 0, ammoPerPickup: 3, maxAmmo: 12, bulletLifetime: 0, color: 0xffc02e, extra: { explosionRadius: 146, explosionDamage: 230 } },
      { damage: 280, fireRate: 2150, bulletSpeed: 0, bulletsPerShot: 0, spread: 0, ammoPerPickup: 3, maxAmmo: 14, bulletLifetime: 0, color: 0xffc02e, extra: { explosionRadius: 160, explosionDamage: 280 } },
      { damage: 340, fireRate: 2000, bulletSpeed: 0, bulletsPerShot: 0, spread: 0, ammoPerPickup: 4, maxAmmo: 16, bulletLifetime: 0, color: 0xffc02e, extra: { explosionRadius: 180, explosionDamage: 340 } },
    ],
  },
};
