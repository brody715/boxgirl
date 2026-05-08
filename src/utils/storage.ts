const HIGHSCORE_KEY = 'boxgirl_highscore';

export function getHighScore(): number {
  const val = localStorage.getItem(HIGHSCORE_KEY);
  return val ? parseInt(val, 10) : 0;
}

export function setHighScore(score: number): void {
  const current = getHighScore();
  if (score > current) {
    localStorage.setItem(HIGHSCORE_KEY, String(score));
  }
}
