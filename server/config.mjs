import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));
loadEnvFile(path.join(ROOT_DIR, '.env.local'));

export const FOOD_GROUPS = [
  { id: 'com', labelVi: 'Cơm & xôi', labelEn: 'Rice & sticky rice' },
  { id: 'pho-bun', labelVi: 'Phở, bún & mì', labelEn: 'Pho & noodles' },
  { id: 'lau-nuong', labelVi: 'Lẩu, nướng & thịt', labelEn: 'Hotpot & grilled meat' },
  { id: 'hai-san', labelVi: 'Cá, ốc & hải sản', labelEn: 'Fish & seafood' },
  { id: 'ga-vit', labelVi: 'Gà & vịt', labelEn: 'Chicken & duck' },
  { id: 'banh-an-vat', labelVi: 'Bánh mì & ăn vặt', labelEn: 'Banh mi & street food' },
  { id: 'chay', labelVi: 'Đồ chay & thanh đạm', labelEn: 'Vegetarian & light' },
  { id: 'khac', labelVi: 'Món khác', labelEn: 'Other dishes' },
];

export const ACHIEVEMENTS_CATALOG = [
  {
    id: 'first_scan',
    titleVi: 'Khai hòm lần đầu',
    titleEn: 'First Verified Bite',
    descVi: 'Xác minh thành công món ăn đầu tiên qua AI Food Scanner.',
    descEn: 'Verify your very first meal via AI Food Scanner.',
    bonusXp: 25,
    bonusPoints: 15,
  },
  {
    id: 'dish_collector_5',
    titleVi: 'Thổ địa Mậu A',
    titleEn: 'Dish Collector (5)',
    descVi: 'Xác minh thành công 5 món ăn khác nhau trong bộ sưu tập.',
    descEn: 'Collect 5 distinct verified dishes.',
    bonusXp: 60,
    bonusPoints: 30,
  },
  {
    id: 'group_explorer_4',
    titleVi: 'Gu đa dạng',
    titleEn: 'Group Explorer (4)',
    descVi: 'Trải nghiệm và xác minh đủ 4 nhóm món ăn khác nhau.',
    descEn: 'Verify meals across 4 distinct food groups.',
    bonusXp: 50,
    bonusPoints: 25,
  },
  {
    id: 'place_explorer_3',
    titleVi: 'Check-in quán quen',
    titleEn: 'Local Regular (3)',
    descVi: 'Xác minh bữa ăn tại 3 địa điểm ăn uống khác nhau.',
    descEn: 'Verify meals at 3 distinct local restaurants.',
    bonusXp: 40,
    bonusPoints: 20,
  },
  {
    id: 'level_3_foodie',
    titleVi: 'Sành ăn cấp 3',
    titleEn: 'Level 3 Foodie',
    descVi: 'Đạt cấp độ 3 nhờ các lượt xác minh món ăn hợp lệ.',
    descEn: 'Reach Level 3 through valid meal verifications.',
    bonusXp: 0,
    bonusPoints: 40,
  },
];

export function xpNeededForLevel(level) {
  if (level <= 1) return 0;
  // Smooth progressive curve: Lv2=100, Lv3=250, Lv4=450, Lv5=700...
  return Math.round(50 * (level - 1) * level * 0.5 + 50 * (level - 1));
}

export function levelFromXp(xp) {
  let lvl = 1;
  while (xp >= xpNeededForLevel(lvl + 1) && lvl < 99) {
    lvl += 1;
  }
  return lvl;
}

function intEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadConfig(overrides = {}) {
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const compatKey = (process.env.AI_VISION_API_KEY || '').trim();
  const explicitProvider = (process.env.AI_VISION_PROVIDER || '').trim().toLowerCase();

  let aiProvider = 'local_self_trained';
  if (explicitProvider === 'none') aiProvider = 'none';
  else if (explicitProvider === 'openai' && openaiKey) aiProvider = 'openai';
  else if (explicitProvider === 'gemini' && geminiKey) aiProvider = 'gemini';
  else if (explicitProvider === 'openai_compatible' && (compatKey || openaiKey)) aiProvider = 'openai_compatible';
  else if (openaiKey) aiProvider = 'openai';
  else if (geminiKey) aiProvider = 'gemini';
  else if (compatKey && process.env.AI_VISION_BASE_URL) aiProvider = 'openai_compatible';

  const dbPathRaw = overrides.dbPath || process.env.DB_PATH || path.join(ROOT_DIR, 'server', 'data', 'truanayangi.sqlite');
  const storageDirRaw = overrides.storageDir || process.env.STORAGE_DIR || path.join(ROOT_DIR, 'server', 'storage', 'submissions');

  return {
    port: overrides.port ?? intEnv('PORT', 8787),
    host: overrides.host || process.env.HOST || '127.0.0.1',
    nodeEnv: overrides.nodeEnv || process.env.NODE_ENV || 'development',
    cookieSecure: overrides.cookieSecure || process.env.COOKIE_SECURE || 'auto',
    sessionCookieName: 'truanayangi_sid',
    sessionTtlSeconds: 14 * 24 * 60 * 60,
    resetTtlSeconds: 30 * 60,
    challengeTtlSeconds: 10 * 60,
    dbPath: dbPathRaw === ':memory:' ? ':memory:' : path.resolve(ROOT_DIR, dbPathRaw),
    storageDir: path.resolve(ROOT_DIR, storageDirRaw),
    appOrigin: overrides.appOrigin || process.env.APP_ORIGIN || 'http://127.0.0.1:5173',
    resetWebhookUrl: (overrides.resetWebhookUrl ?? process.env.RESET_WEBHOOK_URL ?? '').trim(),
    googleClientId: (overrides.googleClientId ?? process.env.GOOGLE_CLIENT_ID ?? '').trim(),
    googleClientSecret: (overrides.googleClientSecret ?? process.env.GOOGLE_CLIENT_SECRET ?? '').trim(),
    ai: {
      provider: overrides.aiProvider ?? aiProvider,
      openaiKey: overrides.openaiKey ?? openaiKey,
      geminiKey: overrides.geminiKey ?? geminiKey,
      compatKey: overrides.compatKey ?? (compatKey || openaiKey),
      baseUrl: (overrides.aiBaseUrl ?? process.env.AI_VISION_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, ''),
      model:
        overrides.aiModel ||
        process.env.AI_VISION_MODEL ||
        (aiProvider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'),
    },
    rewards: {
      baseXp: intEnv('REWARD_BASE_XP', 20),
      basePoints: intEnv('REWARD_BASE_POINTS', 10),
      newDishBonusXp: intEnv('REWARD_NEW_DISH_BONUS_XP', 30),
      newDishBonusPoints: intEnv('REWARD_NEW_DISH_BONUS_POINTS', 15),
      dailyCap: overrides.dailyCap ?? intEnv('REWARD_DAILY_CAP', 5),
      ...(overrides.rewards || {}),
    },
    security: {
      hourlySubmissionLimit: overrides.hourlySubmissionLimit ?? intEnv('SUBMISSION_HOURLY_LIMIT', 8),
      ipHourlyLimit: overrides.ipHourlyLimit ?? intEnv('IP_HOURLY_LIMIT', 20),
      maxSameIpAccounts24h: overrides.maxSameIpAccounts24h ?? 3,
      maxImageBytes: 6 * 1024 * 1024,
      minImageWidth: 240,
      minImageHeight: 240,
      dhashMaxDistanceSameUser: 8,
      dhashMaxDistanceCrossAccount: 5,
      loginMaxFailures: 5,
      loginLockoutSeconds: 15 * 60,
      aiConfidenceVerifiedMin: 0.72,
      ...(overrides.security || {}),
    },
  };
}
