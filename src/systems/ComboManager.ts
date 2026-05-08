import { COMBO_TIERS, COMBO_MAX, COMBO_DECAY_DELAY, COMBO_HIT_PENALTY_DURATION, WEAPON_LEVELS } from '../config/constants';

export class ComboManager {
  combo: number = 1;          // current multiplier (§6.1: starts at 1)
  private decayTimer: number = 0;
  private lastKillTime: number = 0;
  private lastHitTime: number = 0;
  private decayStarted: boolean = false;
  private currentTierIdx: number = 0;

  /** Current decay rate in ms between decrements (Infinity = no decay) */
  get currentDecayRate(): number {
    if (this.combo < 10) return Infinity;
    const hitPenalty = (Date.now() - this.lastHitTime < COMBO_HIT_PENALTY_DURATION) ? 2 : 1;
    return COMBO_TIERS[this.currentTierIdx].decayMs / hitPenalty;
  }

  /** Which weapon level (1-5) the current combo unlocks (§7.2) */
  getWeaponLevel(): number {
    let level = 1;
    for (const wl of WEAPON_LEVELS) {
      if (this.combo >= wl.multiplier) {
        level = wl.level;
      }
    }
    return level;
  }

  /** Progress to next weapon level (0-1) */
  getNextLevelProgress(): number {
    const currentLevel = this.getWeaponLevel();
    if (currentLevel >= WEAPON_LEVELS.length) return 1;

    const next = WEAPON_LEVELS[currentLevel]; // next level's multiplier threshold
    const prev = WEAPON_LEVELS[currentLevel - 1];

    if (!next) return 1;
    const range = next.multiplier - prev.multiplier;
    const progress = (this.combo - prev.multiplier) / range;
    return Math.max(0, Math.min(1, progress));
  }

  /** How much of the decay grace period has elapsed (0=just killed, 1=decay started) */
  getDecayGracePercent(now: number): number {
    const elapsed = now - this.lastKillTime;
    return Math.min(1, elapsed / COMBO_DECAY_DELAY);
  }

  /** How much of current tier's decay timer has elapsed (0-1) */
  getDecayTickPercent(): number {
    if (this.combo < 10) return 1;
    const rate = COMBO_TIERS[this.currentTierIdx].decayMs;
    if (rate === Infinity) return 1;
    return Math.min(1, this.decayTimer / rate);
  }

  /** Is the combo currently decaying? */
  get isDecaying(): boolean {
    return this.decayStarted && this.combo >= 10;
  }

  onKill(time: number): void {
    this.combo = Math.min(this.combo + 1, COMBO_MAX);
    this.lastKillTime = time;
    this.decayStarted = false;
    this.decayTimer = 0;
    this.updateTier();
  }

  onHit(time: number): void {
    this.lastHitTime = time;
    // §6.1: hit penalty — double decay rate for 2 seconds
    // Also accelerates decay start
  }

  /** Calculate score for killing an enemy (§5.2: baseScore × multiplier) */
  calculateScore(baseScore: number): number {
    return baseScore * this.combo;
  }

  update(time: number, delta: number): void {
    // Update tier tracking
    this.updateTier();

    // No decay below 10
    if (this.combo < 10) return;

    // 2-second grace period after kill
    if (time - this.lastKillTime < COMBO_DECAY_DELAY) {
      this.decayStarted = false;
      this.decayTimer = 0;
      return;
    }

    this.decayStarted = true;
    const rate = this.currentDecayRate;
    if (rate === Infinity) return;

    this.decayTimer += delta;
    while (this.decayTimer >= rate && this.combo >= 10) {
      this.decayTimer -= rate;
      this.combo--;
      this.updateTier();
    }
  }

  private updateTier(): void {
    for (let i = 0; i < COMBO_TIERS.length; i++) {
      if (this.combo >= COMBO_TIERS[i].min && this.combo <= COMBO_TIERS[i].max) {
        this.currentTierIdx = i;
        return;
      }
    }
    // Above last tier
    this.currentTierIdx = COMBO_TIERS.length - 1;
  }
}
