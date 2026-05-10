import { WEAPON_DEFS, type WeaponDef, type WeaponLevelDef } from '../config/weapons';
import { WEAPON_KEYS, WEAPON_UNLOCK_WAVE, WEAPON_LEVELS, WEAPON_LEVEL_MAX, type WeaponType } from '../config/constants';

export class WeaponManager {
  public currentIndex: number = 0;
  public ammo: Map<WeaponType, number>;
  public unlocked: Set<WeaponType>;
  public levels: Map<WeaponType, number>; // current level (1-5) per weapon
  private lastFireTime: number = 0;

  constructor() {
    this.ammo = new Map();
    this.unlocked = new Set();
    this.levels = new Map();

    for (const key of WEAPON_KEYS) {
      this.ammo.set(key, 0);
      this.levels.set(key, 1);
    }

    for (const key of WEAPON_KEYS) {
      if (WEAPON_UNLOCK_WAVE[key] <= 1) {
        this.unlocked.add(key);
        const def = WEAPON_DEFS[key];
        this.ammo.set(key, def.infiniteAmmo ? -1 : def.levels[0].maxAmmo);
      }
    }
  }

  get currentWeaponKey(): WeaponType {
    return WEAPON_KEYS[this.currentIndex];
  }

  get currentWeapon(): WeaponDef {
    return WEAPON_DEFS[this.currentWeaponKey];
  }

  getCurrentLevelDef(): WeaponLevelDef {
    const weapon = this.currentWeapon;
    const level = this.getCurrentLevel();
    return weapon.levels[level - 1];
  }

  getCurrentLevel(): number {
    return this.levels.get(this.currentWeaponKey) ?? 1;
  }

  getMaxAmmo(): number {
    const def = this.getCurrentLevelDef();
    return def.maxAmmo;
  }

  getCurrentAmmo(): number {
    const weapon = this.currentWeapon;
    if (weapon.infiniteAmmo) return -1;
    return this.ammo.get(this.currentWeaponKey) ?? 0;
  }

  isWeaponUnlocked(type: WeaponType): boolean {
    return this.unlocked.has(type);
  }

  /** Call when wave advances to potentially unlock new weapons (§7.1) */
  unlockByWave(wave: number): WeaponType[] {
    const newlyUnlocked: WeaponType[] = [];
    for (const key of WEAPON_KEYS) {
      if (!this.unlocked.has(key) && WEAPON_UNLOCK_WAVE[key] <= wave) {
        this.unlocked.add(key);
        // Initialize ammo for the newly unlocked weapon
        const def = WEAPON_DEFS[key];
        if (!def.infiniteAmmo && def.levels[0]) {
          this.ammo.set(key, def.levels[0].maxAmmo);
        }
        newlyUnlocked.push(key);
      }
    }
    return newlyUnlocked;
  }

  /** Update weapon levels based on current combo multiplier (§7.2) */
  updateWeaponLevels(multiplier: number): { weapon: WeaponType; level: number }[] {
    const upgrades: { weapon: WeaponType; level: number }[] = [];

    // Determine what level this multiplier achieves
    let newLevel = 1;
    for (const wl of WEAPON_LEVELS) {
      if (multiplier >= wl.multiplier) {
        newLevel = wl.level;
      }
    }
    newLevel = Math.min(newLevel, WEAPON_LEVEL_MAX);

    // Apply to all unlocked weapons
    for (const key of this.unlocked) {
      const oldLevel = this.levels.get(key) ?? 1;
      if (newLevel > oldLevel) {
        this.levels.set(key, newLevel);
        // Refill ammo to new max when upgrading
        const def = WEAPON_DEFS[key];
        if (!def.infiniteAmmo && def.levels[newLevel - 1]) {
          const newMax = def.levels[newLevel - 1].maxAmmo;
          const current = this.ammo.get(key) ?? 0;
          this.ammo.set(key, Math.max(current, newMax));
        }
        upgrades.push({ weapon: key, level: newLevel });
      }
    }

    return upgrades;
  }

  switchWeapon(index: number): void {
    if (index >= 0 && index < WEAPON_KEYS.length) {
      // Only allow switching to unlocked weapons
      if (this.unlocked.has(WEAPON_KEYS[index])) {
        this.currentIndex = index;
      }
    }
  }

  /**
   * Returns level-specific weapon data if a shot can be fired.
   */
  canFire(time: number): { def: WeaponLevelDef; weaponDef: WeaponDef } | null {
    const weaponDef = this.currentWeapon;
    const levelDef = this.getCurrentLevelDef();

    if (time - this.lastFireTime < levelDef.fireRate) return null;

    if (!weaponDef.infiniteAmmo) {
      const remaining = this.ammo.get(this.currentWeaponKey) ?? 0;
      if (remaining <= 0) return null;
    }

    this.lastFireTime = time;
    return { def: levelDef, weaponDef };
  }

  consumeAmmo(): void {
    const weaponDef = this.currentWeapon;
    if (!weaponDef.infiniteAmmo) {
      const remaining = this.ammo.get(this.currentWeaponKey) ?? 0;
      this.ammo.set(this.currentWeaponKey, Math.max(0, remaining - 1));
    }
  }

  addAmmo(weapon: WeaponType, amount: number): number {
    if (!this.unlocked.has(weapon)) return 0;
    const weaponDef = WEAPON_DEFS[weapon];
    if (weaponDef.infiniteAmmo) return 0;
    const current = this.ammo.get(weapon) ?? 0;
    const level = this.levels.get(weapon) ?? 1;
    const maxAmmo = weaponDef.levels[level - 1]?.maxAmmo ?? 999;
    const next = Math.min(current + amount, maxAmmo);
    this.ammo.set(weapon, next);
    return Math.max(0, next - current);
  }

  /** Get ammo display for HUD */
  getAmmoDisplay(type: WeaponType): string {
    const weaponDef = WEAPON_DEFS[type];
    if (weaponDef.infiniteAmmo) return '∞';
    const ammo = this.ammo.get(type) ?? 0;
    return String(ammo);
  }

  /** Get the unlocked weapon count for HUD */
  get unlockedCount(): number {
    return this.unlocked.size;
  }
}
