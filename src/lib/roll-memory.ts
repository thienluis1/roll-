import type { Food } from './foods';

export type FoodKey = string | number;

const RECENT_ROLLS_KEY = 'truanayangi.recentRolls';
const SKIPPED_TODAY_KEY = 'truanayangi.skippedToday';
const MAX_RECENT_ROLLS = 8;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function isValidFoodKey(value: unknown): value is FoodKey {
  return (typeof value === 'string' && value.length > 0) || (typeof value === 'number' && Number.isFinite(value));
}

export function foodKey(food: Pick<Food, 'customId' | 'image'>): FoodKey {
  return food.customId ?? food.image;
}

/**
 * Formats a local calendar date key (YYYY-MM-DD) so daily skips expire at local midnight.
 */
export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadRecentRolls(storage: StorageLike | null = defaultStorage()): FoodKey[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_ROLLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidFoodKey).slice(-MAX_RECENT_ROLLS);
  } catch {
    return [];
  }
}

export function saveRecentRolls(history: FoodKey[], storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(RECENT_ROLLS_KEY, JSON.stringify(history.slice(-MAX_RECENT_ROLLS)));
  } catch {
    // Ignore quota or storage restriction errors.
  }
}

export function recordRecentRoll(history: FoodKey[], key: FoodKey, maxEntries = MAX_RECENT_ROLLS): FoodKey[] {
  return [...history.filter((entry) => entry !== key), key].slice(-maxEntries);
}

export function loadSkippedToday(
  storage: StorageLike | null = defaultStorage(),
  date = new Date(),
): FoodKey[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SKIPPED_TODAY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { date?: unknown; keys?: unknown };
    if (!parsed || typeof parsed !== 'object' || parsed.date !== localDateKey(date)) {
      storage.removeItem(SKIPPED_TODAY_KEY);
      return [];
    }
    if (!Array.isArray(parsed.keys)) return [];
    const seen = new Set<FoodKey>();
    const valid: FoodKey[] = [];
    for (const k of parsed.keys) {
      if (isValidFoodKey(k) && !seen.has(k)) {
        seen.add(k);
        valid.push(k);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveSkippedToday(
  keys: FoodKey[],
  storage: StorageLike | null = defaultStorage(),
  date = new Date(),
): void {
  if (!storage) return;
  try {
    if (!keys.length) {
      storage.removeItem(SKIPPED_TODAY_KEY);
      return;
    }
    storage.setItem(SKIPPED_TODAY_KEY, JSON.stringify({ date: localDateKey(date), keys }));
  } catch {
    // Ignore quota or storage restriction errors.
  }
}

/**
 * Selects a non-repeating candidate subset from positive-probability eligible dishes.
 * Always falls back cleanly if the pool is small so choosing never fails.
 */
export function pickCandidatePool<T extends Pick<Food, 'customId' | 'image'>>(
  eligible: T[],
  probabilities: Map<T, number>,
  recentHistory: FoodKey[],
  currentKey: FoodKey | null,
  maxAvoid = 5,
): T[] {
  const positiveEligible = eligible.filter((food) => (probabilities.get(food) ?? 0) > 0);
  if (positiveEligible.length <= 1) {
    return positiveEligible.length ? positiveEligible : eligible;
  }
  const avoidCount = Math.max(0, Math.min(maxAvoid, positiveEligible.length - 1));
  const recentKeys = new Set<FoodKey>(avoidCount > 0 ? recentHistory.slice(-avoidCount) : []);
  if (currentKey !== null) {
    recentKeys.add(currentKey);
  }
  const filtered = positiveEligible.filter((food) => !recentKeys.has(foodKey(food)));
  if (filtered.length > 0) return filtered;
  if (currentKey !== null) {
    const withoutCurrent = positiveEligible.filter((food) => foodKey(food) !== currentKey);
    if (withoutCurrent.length > 0) return withoutCurrent;
  }
  return positiveEligible;
}
