import type { Food } from './foods';
import { localDateKey } from './roll-memory';
import { classifyFoodBranches } from './taste-profile';

export type CaseId = 'all' | 'noodle' | 'hearty' | 'prime';
export type QuestId = 'checkin' | 'places' | 'taste' | 'unbox' | 'inspect';

export type CaseDefinition = {
  id: CaseId;
  keyCost: number;
  accent: string;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  match: (food: Food) => boolean;
};

export type QuestDefinition = {
  id: QuestId;
  target: number;
  rewardKeys: number;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
};

export type QuestProgress = {
  progress: number;
  claimed: boolean;
};

export type CaseDropEntry = {
  id: string;
  name: string;
  price: number;
  rarity: Food['rarity'];
  image: number;
  customId?: string;
  caseId: CaseId;
  droppedAt: number;
};

export type CaseEconomyState = {
  keys: number;
  totalOpened: number;
  blindMode: boolean;
  questDate: string;
  quests: Record<QuestId, QuestProgress>;
  drops: CaseDropEntry[];
};

export const INITIAL_KEYS = 2;
const STORAGE_KEY = 'truanayangi.caseEconomy';
const MAX_DROPS = 24;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export const CSGO_CASES: CaseDefinition[] = [
  {
    id: 'all',
    keyCost: 1,
    accent: '#3b82f6',
    nameVi: 'Hòm Tổng Hợp Mậu A',
    nameEn: 'Mau A Weapon Case',
    subtitleVi: 'Đầy đủ món hợp lệ · 1 chìa khóa',
    subtitleEn: 'All eligible dishes · 1 key',
    match: () => true,
  },
  {
    id: 'noodle',
    keyCost: 1,
    accent: '#38bdf8',
    nameVi: 'Hòm Nước Dùng & Sợi',
    nameEn: 'Chroma Broth Case',
    subtitleVi: 'Phở, bún, mì, miến, lẩu · 1 chìa khóa',
    subtitleEn: 'Pho, bun, noodles, hotpot · 1 key',
    match: (food) => classifyFoodBranches(food).includes('noodle'),
  },
  {
    id: 'hearty',
    keyCost: 1,
    accent: '#f59e0b',
    nameVi: 'Hòm Cơm & Thịt Đậm',
    nameEn: 'Bravo Hearty Case',
    subtitleVi: 'Cơm, xôi, đồ quay nướng · 1 chìa khóa',
    subtitleEn: 'Rice, sticky rice, grills · 1 key',
    match: (food) => {
      const branches = classifyFoodBranches(food);
      return branches.includes('rice') || branches.includes('grill');
    },
  },
  {
    id: 'prime',
    keyCost: 2,
    accent: '#eab308',
    nameVi: 'Hòm Hoàng Kim Xịn Xò',
    nameEn: 'Kilowatt Prime Case',
    subtitleVi: 'Chỉ hạng Xịn xò trở lên · 2 chìa khóa',
    subtitleEn: 'Treat tier & above only · 2 keys',
    match: (food) => food.rarity >= 2,
  },
];

export const CSGO_QUESTS: QuestDefinition[] = [
  {
    id: 'checkin',
    target: 1,
    rewardKeys: 1,
    titleVi: 'Điểm danh giờ trưa',
    titleEn: 'Lunch Roll-Call',
    descVi: 'Nhận ngay 1 chìa khóa tiếp tế miễn phí mỗi ngày.',
    descEn: 'Claim your free daily supply key.',
  },
  {
    id: 'places',
    target: 2,
    rewardKeys: 1,
    titleVi: 'Trinh sát quán Mậu A',
    titleEn: 'Mau A Scout',
    descVi: 'Lọc khu vực hoặc bấm Gọi / Chỉ đường 2 lần ở danh sách quán.',
    descEn: 'Filter areas or open Call / Directions twice in the places list.',
  },
  {
    id: 'taste',
    target: 1,
    rewardKeys: 1,
    titleVi: 'Đọc vị khẩu vị',
    titleEn: 'Calibrate Taste',
    descVi: 'Mở bảng Khẩu vị hoặc bấm Hợp gu (+2đ) cho một món.',
    descEn: 'Adjust your Taste panel or boost a dish you like.',
  },
  {
    id: 'inspect',
    target: 1,
    rewardKeys: 1,
    titleVi: 'Thẩm định thực đơn',
    titleEn: 'Inspect Inventory',
    descVi: 'Xem chi tiết 1 món trong hòm hoặc mở Quét AI / Món của tôi.',
    descEn: 'Preview a dish in the pool or open AI Scan / My Dishes.',
  },
  {
    id: 'unbox',
    target: 2,
    rewardKeys: 2,
    titleVi: 'Đặc vụ Mở Hòm',
    titleEn: 'Case Unboxer',
    descVi: 'Mở thành công 2 hòm CS:GO trong ngày để nhận thưởng hoàn chìa.',
    descEn: 'Unbox 2 CS:GO cases today for a 2-key bonus.',
  },
];

export function getCaseDefinition(id: CaseId): CaseDefinition {
  return CSGO_CASES.find((c) => c.id === id) ?? CSGO_CASES[0];
}

export function createDailyQuests(): Record<QuestId, QuestProgress> {
  return {
    checkin: { progress: 1, claimed: false },
    places: { progress: 0, claimed: false },
    taste: { progress: 0, claimed: false },
    inspect: { progress: 0, claimed: false },
    unbox: { progress: 0, claimed: false },
  };
}

export function createInitialCaseEconomy(date = new Date()): CaseEconomyState {
  return {
    keys: INITIAL_KEYS,
    totalOpened: 0,
    blindMode: false,
    questDate: localDateKey(date),
    quests: createDailyQuests(),
    drops: [],
  };
}

export function rolloverEconomyDate(state: CaseEconomyState, date = new Date()): CaseEconomyState {
  const today = localDateKey(date);
  if (state.questDate === today) return state;
  return {
    ...state,
    questDate: today,
    quests: createDailyQuests(),
  };
}

function sanitizeQuests(raw: unknown): Record<QuestId, QuestProgress> {
  const defaults = createDailyQuests();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;
  for (const def of CSGO_QUESTS) {
    const entry = obj[def.id];
    if (entry && typeof entry === 'object') {
      const p = (entry as { progress?: unknown }).progress;
      const c = (entry as { claimed?: unknown }).claimed;
      const safeProgress =
        typeof p === 'number' && Number.isFinite(p) ? Math.max(0, Math.min(def.target, Math.floor(p))) : 0;
      defaults[def.id] = {
        progress: def.id === 'checkin' ? Math.max(1, safeProgress) : safeProgress,
        claimed: Boolean(c),
      };
    }
  }
  return defaults;
}

function sanitizeDrops(raw: unknown): CaseDropEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: CaseDropEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const d = item as Record<string, unknown>;
    if (
      typeof d.id === 'string' &&
      typeof d.name === 'string' &&
      typeof d.price === 'number' &&
      Number.isFinite(d.price) &&
      typeof d.rarity === 'number' &&
      d.rarity >= 0 &&
      d.rarity <= 4 &&
      typeof d.image === 'number' &&
      Number.isFinite(d.image) &&
      typeof d.droppedAt === 'number'
    ) {
      const cid = d.caseId;
      const safeCaseId: CaseId =
        cid === 'all' || cid === 'noodle' || cid === 'hearty' || cid === 'prime' ? cid : 'all';
      valid.push({
        id: d.id,
        name: d.name,
        price: d.price,
        rarity: d.rarity as Food['rarity'],
        image: d.image,
        ...(typeof d.customId === 'string' ? { customId: d.customId } : {}),
        caseId: safeCaseId,
        droppedAt: d.droppedAt,
      });
    }
    if (valid.length >= MAX_DROPS) break;
  }
  return valid;
}

export function loadCaseEconomy(
  storage: StorageLike | null = defaultStorage(),
  date = new Date(),
): CaseEconomyState {
  const base = createInitialCaseEconomy(date);
  if (!storage) return base;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return base;
    const today = localDateKey(date);
    const sameDay = parsed.questDate === today;
    const keys =
      typeof parsed.keys === 'number' && Number.isFinite(parsed.keys)
        ? Math.max(0, Math.floor(parsed.keys))
        : INITIAL_KEYS;
    const totalOpened =
      typeof parsed.totalOpened === 'number' && Number.isFinite(parsed.totalOpened)
        ? Math.max(0, Math.floor(parsed.totalOpened))
        : 0;
    return {
      keys,
      totalOpened,
      blindMode: Boolean(parsed.blindMode),
      questDate: today,
      quests: sameDay ? sanitizeQuests(parsed.quests) : createDailyQuests(),
      drops: sanitizeDrops(parsed.drops),
    };
  } catch {
    return base;
  }
}

export function saveCaseEconomy(
  state: CaseEconomyState,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function advanceQuest(
  state: CaseEconomyState,
  questId: QuestId,
  amount = 1,
  date = new Date(),
): CaseEconomyState {
  const rolled = rolloverEconomyDate(state, date);
  const def = CSGO_QUESTS.find((q) => q.id === questId);
  if (!def) return rolled;
  const current = rolled.quests[questId];
  const nextProgress = Math.max(current.progress, Math.min(def.target, current.progress + Math.max(1, amount)));
  if (nextProgress === current.progress && rolled === state) return state;
  return {
    ...rolled,
    quests: {
      ...rolled.quests,
      [questId]: {
        ...current,
        progress: nextProgress,
      },
    },
  };
}

export function claimQuest(
  state: CaseEconomyState,
  questId: QuestId,
  date = new Date(),
): { claimed: boolean; next: CaseEconomyState } {
  const rolled = rolloverEconomyDate(state, date);
  const def = CSGO_QUESTS.find((q) => q.id === questId);
  if (!def) return { claimed: false, next: rolled };
  const current = rolled.quests[questId];
  if (current.claimed || current.progress < def.target) {
    return { claimed: false, next: rolled };
  }
  return {
    claimed: true,
    next: {
      ...rolled,
      keys: rolled.keys + def.rewardKeys,
      quests: {
        ...rolled.quests,
        [questId]: {
          ...current,
          claimed: true,
        },
      },
    },
  };
}

export function countClaimableQuests(state: CaseEconomyState, date = new Date()): number {
  const rolled = rolloverEconomyDate(state, date);
  return CSGO_QUESTS.reduce((sum, def) => {
    const q = rolled.quests[def.id];
    return sum + (!q.claimed && q.progress >= def.target ? 1 : 0);
  }, 0);
}

/**
 * Prevents permanent soft-lock when keys hit 0 and all daily quests are already claimed.
 */
export function canClaimEmergencyKey(state: CaseEconomyState, date = new Date()): boolean {
  const rolled = rolloverEconomyDate(state, date);
  return rolled.keys === 0 && countClaimableQuests(rolled, date) === 0;
}

export function claimEmergencyKey(
  state: CaseEconomyState,
  date = new Date(),
): { granted: boolean; next: CaseEconomyState } {
  const rolled = rolloverEconomyDate(state, date);
  if (!canClaimEmergencyKey(rolled, date)) {
    return { granted: false, next: rolled };
  }
  return {
    granted: true,
    next: {
      ...rolled,
      keys: 1,
    },
  };
}

export function spendKeysForCase(
  state: CaseEconomyState,
  caseId: CaseId,
): { ok: boolean; next: CaseEconomyState } {
  const def = getCaseDefinition(caseId);
  if (state.keys < def.keyCost) {
    return { ok: false, next: state };
  }
  return {
    ok: true,
    next: {
      ...state,
      keys: state.keys - def.keyCost,
    },
  };
}

export function recordCaseDrop(
  state: CaseEconomyState,
  caseId: CaseId,
  food: Food,
  now = Date.now(),
  date = new Date(now),
): CaseEconomyState {
  const drop: CaseDropEntry = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: food.name,
    price: food.price,
    rarity: food.rarity,
    image: food.image,
    ...(food.customId !== undefined ? { customId: food.customId } : {}),
    caseId,
    droppedAt: now,
  };
  const withDrop: CaseEconomyState = {
    ...rolloverEconomyDate(state, date),
    totalOpened: state.totalOpened + 1,
    drops: [drop, ...state.drops].slice(0, MAX_DROPS),
  };
  return advanceQuest(withDrop, 'unbox', 1, date);
}

export function computeRarityOdds(
  eligible: Food[],
  probabilities: Map<Food, number> | undefined,
): number[] {
  const totals = [0, 0, 0, 0, 0];
  if (!eligible.length || !probabilities) return totals;
  let sum = 0;
  for (const food of eligible) {
    const p = probabilities.get(food) ?? 0;
    if (p > 0) {
      totals[food.rarity] += p;
      sum += p;
    }
  }
  if (sum <= 0) return totals;
  return totals.map((v) => (v / sum) * 100);
}
