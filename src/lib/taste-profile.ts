import { createFoodSelector } from './case-mechanics';
import type { Food } from './foods';

export type TasteBranchId = 'noodle' | 'rice' | 'grill' | 'seafood' | 'light' | 'street';
export type TastePriority = 'light' | 'balanced' | 'strong';

export const TASTE_PRIORITY_BETA: Record<TastePriority, number> = {
  light: 0.9,
  balanced: 1.75,
  strong: 2.65,
};

export type TasteBranchMeta = {
  id: TasteBranchId;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  color: string;
};

export const TASTE_BRANCHES: TasteBranchMeta[] = [
  {
    id: 'noodle',
    nameVi: 'Nước dùng nóng',
    nameEn: 'Hot Noodles & Broths',
    descVi: 'Phở, bún, mì, miến, cháo, lẩu',
    descEn: 'Pho, bun, noodles, porridge, hotpot',
    color: '#38bdf8',
  },
  {
    id: 'rice',
    nameVi: 'Cơm & Xôi chắc bụng',
    nameEn: 'Hearty Rice',
    descVi: 'Cơm thố, cơm rang, cơm tấm, xôi',
    descEn: 'Claypot rice, fried rice, sticky rice',
    color: '#fbbf24',
  },
  {
    id: 'grill',
    nameVi: 'Thịt đậm · Quay nướng',
    nameEn: 'Grilled & Rich Meats',
    descVi: 'Gà đồi, vịt quay, dê núi, lợn mán, bò',
    descEn: 'Hill chicken, duck, mountain goat, pork',
    color: '#f87171',
  },
  {
    id: 'seafood',
    nameVi: 'Cá sông & Hải sản',
    nameEn: 'River Fish & Seafood',
    descVi: 'Cá sông, lẩu cá, bún cá, ốc, tôm',
    descEn: 'River fish, fish hotpot, snails, shrimp',
    color: '#22d3ee',
  },
  {
    id: 'light',
    nameVi: 'Thanh đạm · Chay',
    nameEn: 'Light & Vegetarian',
    descVi: 'Món chay, gỏi cuốn, rau, nộm, salad',
    descEn: 'Vegetarian, fresh rolls, greens, salads',
    color: '#34d399',
  },
  {
    id: 'street',
    nameVi: 'Ăn nhanh · Đổi vị',
    nameEn: 'Quick Bites & Street',
    descVi: 'Bánh mì, bánh cuốn, pizza, đồ cuốn',
    descEn: 'Banh mi, rolled cakes, pizza, snacks',
    color: '#f97316',
  },
];

export const MAX_BRANCH_POINTS = 50;
const LEVEL_THRESHOLDS = [0, 4, 10, 18, 30];

const BRANCH_KEYWORDS: Record<TasteBranchId, string[]> = {
  noodle: ['phở', 'bún', 'mì', 'miến', 'hủ tiếu', 'cháo', 'bánh đa', 'lẩu', 'udon', 'ramen', 'hoành thánh', 'canh'],
  rice: ['cơm', 'xôi', 'bánh chưng', 'risotto'],
  grill: ['gà', 'vịt', 'dê', 'lợn', 'heo', 'bò', 'thịt', 'sườn', 'nướng', 'quay', 'chả', 'trâu', 'bít tết', 'bê', 'ngan', 'chim'],
  seafood: ['cá', 'tôm', 'cua', 'mực', 'ốc', 'hải sản', 'lươn', 'ngao', 'sò', 'hàu', 'bạch tuộc'],
  light: ['chay', 'rau', 'salad', 'gỏi', 'nộm', 'đậu', 'nấm', 'cuốn'],
  street: ['bánh mì', 'bánh cuốn', 'bánh xèo', 'bánh giò', 'bánh bột lọc', 'bánh tráng', 'bánh bao', 'pizza', 'burger', 'sandwich', 'nem', 'mẹt'],
};

export type TasteProfile = {
  enabled: boolean;
  priority: TastePriority;
  points: Record<TasteBranchId, number>;
  learnedCount: number;
};

export function emptyTasteProfile(): TasteProfile {
  return {
    enabled: true,
    priority: 'balanced',
    points: {
      noodle: 0,
      rice: 0,
      grill: 0,
      seafood: 0,
      light: 0,
      street: 0,
    },
    learnedCount: 0,
  };
}

export function validateTasteProfile(input: unknown): TasteProfile {
  const base = emptyTasteProfile();
  if (!input || typeof input !== 'object') return base;
  const raw = input as Record<string, unknown>;
  const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : true;
  const priority: TastePriority =
    raw.priority === 'light' || raw.priority === 'balanced' || raw.priority === 'strong'
      ? raw.priority
      : 'balanced';
  const learnedCount =
    typeof raw.learnedCount === 'number' && Number.isInteger(raw.learnedCount) && raw.learnedCount >= 0
      ? Math.min(raw.learnedCount, 100000)
      : 0;
  const pts = raw.points && typeof raw.points === 'object' ? (raw.points as Record<string, unknown>) : {};
  for (const branch of TASTE_BRANCHES) {
    const val = pts[branch.id];
    if (typeof val === 'number' && Number.isInteger(val) && val >= 0) {
      base.points[branch.id] = Math.min(val, MAX_BRANCH_POINTS);
    }
  }
  base.enabled = enabled;
  base.priority = priority;
  base.learnedCount = learnedCount;
  return base;
}

export function classifyFoodBranches(food: Pick<Food, 'name' | 'veg'>): TasteBranchId[] {
  const text = food.name.normalize('NFC').toLocaleLowerCase('vi');
  const matches: TasteBranchId[] = [];
  if (food.veg) matches.push('light');

  for (const branch of TASTE_BRANCHES) {
    if (matches.includes(branch.id)) continue;
    if (BRANCH_KEYWORDS[branch.id].some((kw) => text.includes(kw))) {
      matches.push(branch.id);
    }
  }
  if (!matches.length) {
    matches.push('street');
  }
  return matches.slice(0, 3);
}

export function addTastePoints(
  profile: TasteProfile,
  branches: TasteBranchId[],
  delta: number,
  recordLearn = false,
): TasteProfile {
  const nextPoints = { ...profile.points };
  for (const id of branches) {
    nextPoints[id] = Math.max(0, Math.min(MAX_BRANCH_POINTS, nextPoints[id] + delta));
  }
  return {
    enabled: profile.enabled,
    priority: profile.priority,
    points: nextPoints,
    learnedCount: profile.learnedCount + (recordLearn && delta > 0 ? 1 : 0),
  };
}

export function branchLevel(points: number): { level: number; progressPct: number } {
  let level = 1;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (points >= LEVEL_THRESHOLDS[i]) level = i + 1;
  }
  if (level >= LEVEL_THRESHOLDS.length) {
    return { level, progressPct: 100 };
  }
  const curMin = LEVEL_THRESHOLDS[level - 1];
  const nextMin = LEVEL_THRESHOLDS[level];
  const progressPct = Math.round(((points - curMin) / Math.max(1, nextMin - curMin)) * 100);
  return { level, progressPct };
}

export function totalTastePoints(profile: TasteProfile): number {
  return Object.values(profile.points).reduce((s, n) => s + n, 0);
}

export function topTasteBranch(profile: TasteProfile): TasteBranchMeta | null {
  let best: TasteBranchMeta | null = null;
  let bestPts = 0;
  for (const branch of TASTE_BRANCHES) {
    const pts = profile.points[branch.id];
    if (pts > bestPts) {
      bestPts = pts;
      best = branch;
    }
  }
  return best;
}

export function tasteScoreForFood(food: Pick<Food, 'name' | 'veg'>, profile: TasteProfile): number {
  const branches = classifyFoodBranches(food);
  const minPts = Math.min(...TASTE_BRANCHES.map((b) => profile.points[b.id]));
  const sum = branches.reduce((acc, b) => acc + Math.min(1, Math.max(0, profile.points[b] - minPts) / 16), 0);
  return sum / branches.length;
}

/**
 * Computes per-item log-odds taste boosts derived from the user's learned branch points
 * and chosen priority level. Always returns 0s when Taste Profile is disabled or empty.
 */
export function computeTasteBoosts(population: Food[], profile: TasteProfile): number[] {
  if (!profile.enabled || totalTastePoints(profile) <= 0) {
    return population.map(() => 0);
  }
  const beta = TASTE_PRIORITY_BETA[profile.priority] ?? TASTE_PRIORITY_BETA.balanced;
  return population.map((food) => tasteScoreForFood(food, profile) * beta);
}

/**
 * Builds an exact target-mean food selector tilted in log-odds space by the user's Taste Profile.
 * Exponential tilt preserves `expectedPrice === feasibleTarget` while boosting preferred categories.
 */
export function createPersonalizedSelector(population: Food[], target: number, profile: TasteProfile) {
  if (!population.length) return null;
  const prices = population.map((f) => f.price);
  const uniquePrices = [...new Set(prices)].sort((a, b) => a - b);
  const min = uniquePrices[0];
  const max = uniquePrices[uniquePrices.length - 1];
  let feasible = Math.max(min, Math.min(target, max));
  if (uniquePrices.length >= 2) {
    if (feasible <= min) {
      feasible = min + Math.min(2, (uniquePrices[1] - min) * 0.25);
    } else if (feasible >= max) {
      feasible = max - Math.min(2, (max - uniquePrices[uniquePrices.length - 2]) * 0.25);
    }
  }
  const boosts = computeTasteBoosts(population, profile);
  return createFoodSelector(population, feasible, boosts);
}
