export interface WaveDef {
  totalEnemies: number;
  zombieRatio: number;       // 0-1, rest is devil (ref1 §14.6)
  spawnInterval: number;     // ms between spawn ticks
  spawnBatchMin: number;     // enemies per spawn tick
  spawnBatchMax: number;
  onScreenCap: number;       // max simultaneous enemies (§14.4)
  prepTime: number;          // seconds between waves (§14.2)
}

// Tuned to match the original first-wave readout while keeping early waves readable.
function totalEnemies(wave: number): number {
  return 13 + wave * 4 + Math.floor(Math.pow(wave, 1.15));
}

// ref1.md §14.6: Enemy composition by wave range
function getZombieRatio(wave: number): number {
  if (wave <= 3) return 1.0;
  if (wave <= 6) return 0.85;
  if (wave <= 9) return 0.75;
  if (wave <= 14) return 0.65;
  if (wave <= 19) return 0.55;
  if (wave <= 29) return 0.45;
  return 0.35;
}

// ref1.md §14.5: Spawn interval
function getSpawnInterval(wave: number): number {
  if (wave <= 3) return 1200;
  if (wave <= 7) return 600;
  if (wave <= 12) return 450;
  if (wave <= 20) return 300;
  return 200;
}

// ref1.md §14.5: Spawn batch size
function getSpawnBatch(wave: number): { min: number; max: number } {
  if (wave <= 3) return { min: 1, max: 2 };
  if (wave <= 10) return { min: 1, max: 3 };
  return { min: 1, max: 4 };
}

// ref1.md §14.4: On-screen enemy cap
function getOnScreenCap(wave: number): number {
  if (wave <= 5) return 28;
  if (wave <= 10) return 42;
  if (wave <= 20) return 64;
  if (wave <= 30) return 82;
  return 96;
}

// ref1.md §14.2: Prep time between waves
function getPrepTime(wave: number): number {
  if (wave <= 5) return 3;
  if (wave <= 10) return 2;
  return 1;
}

export function generateWave(waveNumber: number): WaveDef {
  return {
    totalEnemies: Math.min(totalEnemies(waveNumber), 500),
    zombieRatio: getZombieRatio(waveNumber),
    spawnInterval: getSpawnInterval(waveNumber),
    spawnBatchMin: getSpawnBatch(waveNumber).min,
    spawnBatchMax: getSpawnBatch(waveNumber).max,
    onScreenCap: getOnScreenCap(waveNumber),
    prepTime: getPrepTime(waveNumber),
  };
}
