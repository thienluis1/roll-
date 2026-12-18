import type { CollectionPayload, SubmissionRecord, UserAccount } from './api-client';

const ACCOUNTS_KEY = 'truanayangi.staticAccounts.v1';
const SESSION_KEY = 'truanayangi.staticSession.v1';
// SHA-256("truanayangi-static:taolathen132")
const ADMIN_PASS_HASH = '8188bd610e90db4141a2f54a0289899f4594accc957c80a9f2f4766563ab3a8a';

type StoredStaticUser = {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarId: string;
  role: 'user' | 'admin';
  status: 'active' | 'locked';
  passwordHash: string;
  xp: number;
  level: number;
  rewardPoints: number;
  tasteProfile: Record<string, unknown>;
  createdAt: number;
};

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function levelFromXp(xp: number): number {
  let lvl = 1;
  while (lvl < 99) {
    const next = Math.round(50 * lvl * (lvl + 1) * 0.5 + 50 * lvl);
    if (xp < next) break;
    lvl += 1;
  }
  return lvl;
}

function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(50 * (level - 1) * level * 0.5 + 50 * (level - 1));
}

function toUserAccount(u: StoredStaticUser): UserAccount {
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    username: u.username,
    avatarId: u.avatarId || 'bowl',
    role: u.role,
    status: u.status,
    hasPassword: true,
    xp: u.xp,
    level: u.level,
    currentLevelXp: xpForLevel(u.level),
    nextLevelXp: xpForLevel(Math.min(99, u.level + 1)),
    rewardPoints: u.rewardPoints,
    tasteProfile: u.tasteProfile || {},
    dailyRewardsUsed: 0,
    dailyRewardCap: 6,
    createdAt: u.createdAt,
  };
}

function defaultAdmin(): StoredStaticUser {
  return {
    id: 'static-admin',
    email: 'admin@truanayangi.local',
    username: 'admin',
    displayName: 'Admin',
    avatarId: 'crown',
    role: 'admin',
    status: 'active',
    passwordHash: ADMIN_PASS_HASH,
    xp: 0,
    level: 1,
    rewardPoints: 0,
    tasteProfile: {},
    createdAt: Math.floor(Date.now() / 1000),
  };
}

function loadUsers(): StoredStaticUser[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const list: StoredStaticUser[] = raw ? JSON.parse(raw) : [];
    const safe = Array.isArray(list) ? list : [];
    const idx = safe.findIndex((u) => u.username === 'admin');
    if (idx < 0) {
      safe.unshift(defaultAdmin());
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(safe));
    } else if (safe[idx].passwordHash !== ADMIN_PASS_HASH) {
      safe[idx].passwordHash = ADMIN_PASS_HASH;
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(safe));
    }
    return safe;
  } catch {
    return [defaultAdmin()];
  }
}

function saveUsers(users: StoredStaticUser[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(users));
  } catch {}
}

function getSessionUser(): StoredStaticUser | null {
  try {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const u = loadUsers().find((x) => x.id === id && x.status === 'active');
    return u ?? null;
  } catch {
    return null;
  }
}

export async function handleStaticApiFallback<T>(url: string, init?: RequestInit): Promise<T | null> {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  const method = (init?.method || 'GET').toUpperCase();
  const body =
    typeof init?.body === 'string'
      ? (JSON.parse(init.body) as Record<string, unknown>)
      : {};

  if (url === '/api/config/public' && method === 'GET') {
    return {
      aiConfigured: false,
      aiProvider: 'static',
      aiModel: '',
      googleOAuthConfigured: false,
      smtpConfigured: false,
      rewards: { baseXp: 25, basePoints: 10, newDishBonusXp: 15, newDishBonusPoints: 10, dailyCap: 6 },
      foodGroups: [],
      achievementsCatalog: [],
    } as T;
  }

  if (url === '/api/me' && method === 'GET') {
    const u = getSessionUser();
    if (!u) {
      const err = new Error('Chưa đăng nhập.') as Error & { status?: number };
      err.status = 401;
      throw err;
    }
    return { user: toUserAccount(u) } as T;
  }

  if (url === '/api/auth/login' && method === 'POST') {
    const ident = String(body.email || '').trim().toLowerCase();
    const pass = String(body.password || '');
    const passHash = await sha256Hex(`truanayangi-static:${pass}`);
    const users = loadUsers();
    const found = users.find(
      (u) => u.email.toLowerCase() === ident || u.username.toLowerCase() === ident,
    );
    if (!found || found.passwordHash !== passHash) {
      throw new Error('Email/tên đăng nhập hoặc mật khẩu không đúng.');
    }
    if (found.status !== 'active') {
      throw new Error('Tài khoản này đã bị quản trị viên khóa.');
    }
    localStorage.setItem(SESSION_KEY, found.id);
    return { user: toUserAccount(found) } as T;
  }

  if (url === '/api/auth/register' && method === 'POST') {
    const displayName = String(body.displayName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const pass = String(body.password || '');
    if (displayName.length < 2) throw new Error('Tên hiển thị cần tối thiểu 2 ký tự.');
    if (!email.includes('@')) throw new Error('Email không hợp lệ.');
    if (pass.length < 8) throw new Error('Mật khẩu cần từ 8 đến 128 ký tự.');
    const users = loadUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('Email này đã được đăng ký.');
    }
    const created: StoredStaticUser = {
      id: `user-${Date.now()}`,
      email,
      username: email.split('@')[0].replace(/[^a-z0-9_]/g, '') || `user${Date.now()}`,
      displayName,
      avatarId: 'bowl',
      role: 'user',
      status: 'active',
      passwordHash: await sha256Hex(`truanayangi-static:${pass}`),
      xp: 0,
      level: 1,
      rewardPoints: 0,
      tasteProfile: {},
      createdAt: Math.floor(Date.now() / 1000),
    };
    users.push(created);
    saveUsers(users);
    localStorage.setItem(SESSION_KEY, created.id);
    return { user: toUserAccount(created) } as T;
  }

  if (url === '/api/auth/logout' && method === 'POST') {
    localStorage.removeItem(SESSION_KEY);
    return { ok: true } as T;
  }

  if (url === '/api/me' && method === 'PATCH') {
    const current = getSessionUser();
    if (!current) throw new Error('Vui lòng đăng nhập.');
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx >= 0) {
      if (typeof body.displayName === 'string' && body.displayName.trim().length >= 2) {
        users[idx].displayName = body.displayName.trim().slice(0, 40);
      }
      if (typeof body.avatarId === 'string') {
        users[idx].avatarId = body.avatarId;
      }
      saveUsers(users);
      return { user: toUserAccount(users[idx]) } as T;
    }
  }

  if (url === '/api/me/taste' && method === 'PUT') {
    const current = getSessionUser();
    if (!current) throw new Error('Vui lòng đăng nhập.');
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === current.id);
    if (idx >= 0) {
      users[idx].tasteProfile = (body.tasteProfile as Record<string, unknown>) || {};
      saveUsers(users);
      return { user: toUserAccount(users[idx]) } as T;
    }
  }

  if (url === '/api/submissions' && method === 'GET') {
    return { submissions: [] as SubmissionRecord[] } as T;
  }

  if (url === '/api/collection' && method === 'GET') {
    return { collection: [], achievements: [], achievementsCatalog: [], ledger: [] } as unknown as CollectionPayload as T;
  }

  if (url === '/api/admin/overview' && method === 'GET') {
    const current = getSessionUser();
    if (!current || current.role !== 'admin') {
      throw new Error('Chỉ quản trị viên mới có quyền truy cập.');
    }
    const users = loadUsers();
    return {
      stats: {
        totalUsers: users.length,
        adminCount: users.filter((u) => u.role === 'admin').length,
        totalSubmissions: 0,
        pendingReviewCount: 0,
        totalXp: users.reduce((s, u) => s + u.xp, 0),
      },
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        displayName: u.displayName,
        email: u.email,
        role: u.role,
        status: u.status,
        level: u.level,
        xp: u.xp,
        rewardPoints: u.rewardPoints,
        createdAt: u.createdAt,
      })),
      submissions: [],
    } as T;
  }

  const manageMatch = url.match(/^\/api\/admin\/users\/([^/]+)\/manage$/);
  if (manageMatch && method === 'POST') {
    const current = getSessionUser();
    if (!current || current.role !== 'admin') {
      throw new Error('Chỉ quản trị viên mới có quyền thực hiện.');
    }
    const targetId = decodeURIComponent(manageMatch[1]);
    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === targetId);
    if (idx < 0) throw new Error('Không tìm thấy tài khoản.');
    const action = body.action;
    if (action === 'toggle_status') {
      if (targetId === current.id) throw new Error('Không thể tự khóa tài khoản của mình.');
      users[idx].status = users[idx].status === 'active' ? 'locked' : 'active';
    } else if (action === 'set_role') {
      const nextRole = body.role === 'admin' ? 'admin' : 'user';
      if (targetId === current.id && nextRole !== 'admin') throw new Error('Không thể tự hạ quyền.');
      users[idx].role = nextRole;
    } else if (action === 'grant_xp') {
      const xpDelta = Math.max(0, Math.min(5000, Math.floor(Number(body.xpDelta) || 0)));
      const ptsDelta = Math.max(0, Math.min(5000, Math.floor(Number(body.pointsDelta) || 0)));
      users[idx].xp += xpDelta;
      users[idx].rewardPoints += ptsDelta;
      users[idx].level = levelFromXp(users[idx].xp);
    }
    saveUsers(users);
    const freshSelf = users.find((u) => u.id === current.id) || current;
    return { targetUser: toUserAccount(users[idx]), self: toUserAccount(freshSelf) } as T;
  }

  return null;
}
