export const XP_PER_LEVEL = 100;
export const QUESTION_BASE_XP = 15;
export const QUESTION_SPEED_BONUS_XP = 10;
export const DAILY_GAME_XP_CAP = 60;

export function calculateLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1);
}

export function getTodayUtcDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getYesterdayUtcDate(now: Date = new Date()): string {
  const prev = new Date(now.getTime() - 86_400_000);
  return prev.toISOString().slice(0, 10);
}

export function computeNextStreak(
  currentStreak: number,
  lastStudiedAt: string | null,
  now: Date = new Date(),
): number {
  const today = getTodayUtcDate(now);
  if (!lastStudiedAt) return 1;
  const lastDate = lastStudiedAt.slice(0, 10);
  if (lastDate === today) return Math.max(1, currentStreak);
  if (lastDate === getYesterdayUtcDate(now)) return currentStreak + 1;
  return 1;
}
