import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';
import { analyzeFoodWithAI } from './ai-vision.mjs';
import {
  checkAndIncrementRateLimit,
  decideVerificationOutcome,
  evaluateDuplicatesAndAbuse,
} from './anti-fraud.mjs';
import { ACHIEVEMENTS_CATALOG, FOOD_GROUPS, ROOT_DIR, levelFromXp, loadConfig, xpNeededForLevel } from './config.mjs';
import { openDatabase, withTransaction } from './db.mjs';
import { processUploadedImage } from './image-security.mjs';
import { applySubmissionAndRewardsTx } from './rewards.mjs';
import {
  buildSessionCookie,
  getClientIp,
  hashIp,
  hashPassword,
  isValidEmail,
  makeUsername,
  parseCookies,
  randomToken,
  sanitizeText,
  sha256Hex,
  verifyPassword,
} from './security.mjs';

const VALID_GROUPS = new Set(FOOD_GROUPS.map((g) => g.id));
const VALID_AVATARS = new Set(['bowl', 'flame', 'fish', 'leaf', 'chef', 'crown']);
const FORBIDDEN_TAMPER_FIELDS = ['xp', 'level', 'reward_points', 'rewardPoints', 'achievements', 'verified', 'status', 'role'];

const MIME_BY_EXT = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.ico': 'image/x-icon',
};

function json(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(body);
}

async function readBodyBuffer(req, maxBytes) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error('Payload exceeds limit');
      err.status = 413;
      err.code = 'PAYLOAD_TOO_LARGE';
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req, maxBytes = 64 * 1024) {
  const buf = await readBodyBuffer(req, maxBytes);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString('utf8'));
  } catch {
    const err = new Error('Invalid JSON body');
    err.status = 400;
    err.code = 'INVALID_JSON';
    throw err;
  }
}

function serializeUser(db, userRow, config) {
  let tasteProfile = {};
  try {
    tasteProfile = JSON.parse(userRow.taste_profile_json || '{}');
  } catch {}

  const nowSec = Math.floor(Date.now() / 1000);
  const d = new Date(nowSec * 1000);
  const dayStart = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000);
  const dailyGranted = db
    .prepare("SELECT COUNT(*) AS cnt FROM reward_ledger WHERE user_id = ? AND status = 'GRANTED' AND created_at >= ?")
    .get(userRow.id, dayStart).cnt;

  const nextLevel = Math.min(99, userRow.level + 1);
  const currentFloorXp = xpNeededForLevel(userRow.level);
  const nextTargetXp = xpNeededForLevel(nextLevel);

  return {
    id: userRow.id,
    email: userRow.email,
    displayName: userRow.display_name,
    username: userRow.username,
    avatarId: userRow.avatar_id || 'bowl',
    role: userRow.role === 'admin' ? 'admin' : 'user',
    status: userRow.status || 'active',
    hasPassword: Boolean(userRow.password_hash),
    xp: userRow.xp,
    level: userRow.level,
    currentLevelXp: currentFloorXp,
    nextLevelXp: nextTargetXp,
    rewardPoints: userRow.reward_points,
    tasteProfile,
    dailyRewardsUsed: dailyGranted,
    dailyRewardCap: config.rewards.dailyCap,
    createdAt: userRow.created_at,
  };
}

function sanitizeTasteInput(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const branches = ['noodle', 'rice', 'grill', 'seafood', 'light', 'street'];
  const points = {};
  for (const b of branches) {
    const val = Number(raw.points?.[b]);
    points[b] = Number.isFinite(val) && val >= 0 ? Math.min(500, Math.floor(val)) : 0;
  }
  const priority = ['light', 'balanced', 'strong'].includes(raw.priority) ? raw.priority : 'balanced';
  return {
    enabled: Boolean(raw.enabled),
    priority,
    points,
  };
}

function resolveSafeStoragePath(storageDir, relPath) {
  const root = path.resolve(storageDir);
  const full = path.resolve(root, relPath);
  if (!full.startsWith(root + path.sep)) return null;
  return full;
}

export function createApp({
  configOverrides = {},
  analyzeImageFn = analyzeFoodWithAI,
  fetchImpl = globalThis.fetch,
} = {}) {
  const config = loadConfig(configOverrides);
  const db = openDatabase(config);
  const inFlightUsers = new Set();
  const oauthStates = new Map();

  function getSessionUser(req) {
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[config.sessionCookieName];
    if (!sid) return null;
    const tokenHash = sha256Hex(sid);
    const nowSec = Math.floor(Date.now() / 1000);
    const row = db
      .prepare(
        `SELECT u.* FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND u.status = 'active'`
      )
      .get(tokenHash, nowSec);
    return row ? { user: row, tokenHash } : null;
  }

  function requireAdmin(req, res) {
    const session = getSessionUser(req);
    if (!session) {
      json(res, 401, { error: 'Vui lòng đăng nhập.' });
      return null;
    }
    if (session.user.role !== 'admin') {
      json(res, 403, { error: 'Chỉ quản trị viên mới có quyền thực hiện thao tác này.' });
      return null;
    }
    return session;
  }

  function createSession(req, userId) {
    const rawToken = randomToken(32);
    const tokenHash = sha256Hex(rawToken);
    const nowSec = Math.floor(Date.now() / 1000);
    const ipHash = hashIp(getClientIp(req));
    const ua = sanitizeText(String(req.headers['user-agent'] || ''), 160);
    db.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, user_agent, ip_hash) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(tokenHash, userId, nowSec + config.sessionTtlSeconds, nowSec, ua, ipHash);
    return buildSessionCookie(config, req, rawToken, config.sessionTtlSeconds);
  }

  function clearSessionCookie(req) {
    return buildSessionCookie(config, req, '', 0);
  }

  async function handleApi(req, res, pathname, url) {
    const method = req.method || 'GET';
    const ipHash = hashIp(getClientIp(req));
    const nowSec = Math.floor(Date.now() / 1000);

    // Health & Public config
    if (method === 'GET' && pathname === '/api/health') {
      db.prepare('SELECT 1').get();
      return json(res, 200, {
        ok: true,
        aiVisionConfigured: config.ai.provider !== 'none',
        aiProvider: config.ai.provider,
        googleOAuthConfigured: Boolean(config.googleClientId && config.googleClientSecret),
      });
    }

    if (method === 'GET' && pathname === '/api/config/public') {
      return json(res, 200, {
        aiConfigured: config.ai.provider !== 'none',
        aiProvider: config.ai.provider,
        aiModel: config.ai.provider === 'none' ? '' : config.ai.model,
        googleOAuthConfigured: Boolean(config.googleClientId && config.googleClientSecret),
        smtpConfigured: Boolean(config.resetWebhookUrl),
        rewards: config.rewards,
        foodGroups: FOOD_GROUPS,
        achievementsCatalog: ACHIEVEMENTS_CATALOG,
      });
    }

    // --- AUTH ---
    if (method === 'POST' && pathname === '/api/auth/register') {
      const rl = checkAndIncrementRateLimit(db, `reg:${ipHash}`, 10, 3600, nowSec);
      if (!rl.allowed) {
        return json(res, 429, { error: 'Quá nhiều yêu cầu đăng ký từ địa chỉ này. Thử lại sau.' });
      }
      const body = await readJsonBody(req);
      const displayName = sanitizeText(body.displayName, 40);
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (displayName.length < 2) {
        return json(res, 400, { error: 'Tên hiển thị cần tối thiểu 2 ký tự.' });
      }
      if (!isValidEmail(email)) {
        return json(res, 400, { error: 'Email không hợp lệ.' });
      }
      if (password.length < 8 || password.length > 128) {
        return json(res, 400, { error: 'Mật khẩu cần từ 8 đến 128 ký tự.' });
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return json(res, 409, { error: 'Email này đã được đăng ký.' });
      }

      const userId = crypto.randomUUID();
      let username = makeUsername(displayName);
      while (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
        username = makeUsername(displayName);
      }

      const passwordHash = await hashPassword(password);
      db.prepare(
        `INSERT INTO users (id, email, email_verified, display_name, username, avatar_id, password_hash, xp, level, reward_points, created_at, updated_at)
         VALUES (?, ?, 0, ?, ?, 'bowl', ?, 0, 1, 0, ?, ?)`
      ).run(userId, email, displayName, username, passwordHash, nowSec, nowSec);

      const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      const cookie = createSession(req, userId);
      return json(res, 201, { user: serializeUser(db, userRow, config) }, { 'Set-Cookie': cookie });
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const rl = checkAndIncrementRateLimit(db, `login_ip:${ipHash}`, 30, 900, nowSec);
      if (!rl.allowed) {
        return json(res, 429, { error: 'Quá nhiều lần đăng nhập từ IP này. Thử lại sau.' });
      }
      const body = await readJsonBody(req);
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!email || !password) {
        return json(res, 400, { error: 'Vui lòng nhập email/tên đăng nhập và mật khẩu.' });
      }

      const userRow = db.prepare('SELECT * FROM users WHERE email = ? OR LOWER(username) = ?').get(email, email);
      if (!userRow) {
        return json(res, 401, { error: 'Email/tên đăng nhập hoặc mật khẩu không đúng.' });
      }
      if (userRow.status && userRow.status !== 'active') {
        return json(res, 403, { error: 'Tài khoản này đã bị quản trị viên khóa.' });
      }

      if (userRow.locked_until && userRow.locked_until > nowSec) {
        const mins = Math.ceil((userRow.locked_until - nowSec) / 60);
        return json(res, 429, { error: `Tài khoản tạm khóa do nhập sai nhiều lần. Thử lại sau ${mins} phút.` });
      }

      const ok = await verifyPassword(password, userRow.password_hash);
      if (!ok) {
        const fails = (userRow.failed_login_count || 0) + 1;
        const lockUntil = fails >= config.security.loginMaxFailures ? nowSec + config.security.loginLockoutSeconds : null;
        db.prepare('UPDATE users SET failed_login_count = ?, locked_until = ?, updated_at = ? WHERE id = ?').run(
          fails,
          lockUntil,
          nowSec,
          userRow.id
        );
        if (lockUntil) {
          return json(res, 429, { error: 'Sai mật khẩu quá 5 lần. Tài khoản tạm khóa 15 phút.' });
        }
        return json(res, 401, { error: 'Email hoặc mật khẩu không đúng.' });
      }

      db.prepare('UPDATE users SET failed_login_count = 0, locked_until = NULL, updated_at = ? WHERE id = ?').run(
        nowSec,
        userRow.id
      );
      const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id);
      const cookie = createSession(req, userRow.id);
      return json(res, 200, { user: serializeUser(db, fresh, config) }, { 'Set-Cookie': cookie });
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const sess = getSessionUser(req);
      if (sess) {
        db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sess.tokenHash);
      }
      return json(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie(req) });
    }

    if (method === 'POST' && pathname === '/api/auth/forgot-password') {
      const rl = checkAndIncrementRateLimit(db, `forgot:${ipHash}`, 5, 900, nowSec);
      if (!rl.allowed) {
        return json(res, 429, { error: 'Quá nhiều yêu cầu khôi phục mật khẩu.' });
      }
      const body = await readJsonBody(req);
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!isValidEmail(email)) {
        return json(res, 400, { error: 'Email không hợp lệ.' });
      }
      if (!config.resetWebhookUrl) {
        return json(res, 503, {
          error: 'Chức năng gửi email khôi phục chưa cấu hình RESET_WEBHOOK_URL trên máy chủ.',
          code: 'EMAIL_NOT_CONFIGURED',
        });
      }

      const userRow = db.prepare('SELECT id, email, display_name FROM users WHERE email = ?').get(email);
      if (userRow) {
        const rawReset = randomToken(24);
        const tokenHash = sha256Hex(rawReset);
        db.prepare(
          'INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
        ).run(tokenHash, userRow.id, nowSec + config.resetTtlSeconds, nowSec);

        await fetchImpl(config.resetWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'password_reset',
            email: userRow.email,
            displayName: userRow.display_name,
            token: rawReset,
            expiresMinutes: Math.floor(config.resetTtlSeconds / 60),
          }),
        }).catch(() => {});
      }

      return json(res, 200, {
        ok: true,
        message: 'Nếu email tồn tại trong hệ thống, mã khôi phục đã được gửi.',
      });
    }

    if (method === 'POST' && pathname === '/api/auth/reset-password') {
      const body = await readJsonBody(req);
      const token = typeof body.token === 'string' ? body.token.trim() : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
      if (!token || newPassword.length < 8 || newPassword.length > 128) {
        return json(res, 400, { error: 'Mã khôi phục hoặc mật khẩu mới (8–128 ký tự) không hợp lệ.' });
      }
      const tokenHash = sha256Hex(token);
      const row = db
        .prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL AND expires_at >= ?')
        .get(tokenHash, nowSec);
      if (!row) {
        return json(res, 400, { error: 'Mã khôi phục không hợp lệ hoặc đã hết hạn.' });
      }
      const nextHash = await hashPassword(newPassword);
      withTransaction(db, () => {
        db.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').run(nowSec, tokenHash);
        db.prepare('UPDATE users SET password_hash = ?, failed_login_count = 0, locked_until = NULL, updated_at = ? WHERE id = ?').run(
          nextHash,
          nowSec,
          row.user_id
        );
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);
      });
      return json(res, 200, { ok: true, message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' });
    }

    // Optional Google OAuth 2.0
    if (method === 'GET' && pathname === '/api/auth/google') {
      if (!config.googleClientId || !config.googleClientSecret) {
        return json(res, 501, {
          error: 'Google Sign-In chưa được cấu hình (cần GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET).',
        });
      }
      const state = randomToken(16);
      oauthStates.set(state, nowSec + 600);
      const redirectUri = `${config.appOrigin}/api/auth/google/callback`;
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', config.googleClientId);
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid email profile');
      authUrl.searchParams.set('state', state);
      res.writeHead(302, { Location: authUrl.toString() });
      return res.end();
    }

    if (method === 'GET' && pathname === '/api/auth/google/callback') {
      if (!config.googleClientId || !config.googleClientSecret) {
        return json(res, 501, { error: 'Google Sign-In chưa được cấu hình.' });
      }
      const state = url.searchParams.get('state') || '';
      const code = url.searchParams.get('code') || '';
      const exp = oauthStates.get(state);
      oauthStates.delete(state);
      if (!exp || exp < nowSec || !code) {
        return json(res, 400, { error: 'Trạng thái xác thực Google không hợp lệ.' });
      }
      const redirectUri = `${config.appOrigin}/api/auth/google/callback`;
      const tokenRes = await fetchImpl('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) {
        return json(res, 401, { error: 'Không trao đổi được mã đăng nhập Google.' });
      }
      const tokenData = await tokenRes.json();
      const userInfoRes = await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (!userInfoRes.ok) {
        return json(res, 401, { error: 'Không lấy được hồ sơ Google.' });
      }
      const profile = await userInfoRes.json();
      const googleSub = String(profile.sub || '');
      const email = String(profile.email || '').trim().toLowerCase();
      const displayName = sanitizeText(String(profile.name || email.split('@')[0] || 'Foodie'), 40);
      if (!googleSub || !isValidEmail(email) || !profile.email_verified) {
        return json(res, 401, { error: 'Tài khoản Google chưa xác minh email.' });
      }

      let userRow = db.prepare('SELECT * FROM users WHERE google_sub = ? OR email = ?').get(googleSub, email);
      if (!userRow) {
        const userId = crypto.randomUUID();
        let username = makeUsername(displayName);
        while (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
          username = makeUsername(displayName);
        }
        db.prepare(
          `INSERT INTO users (id, email, email_verified, display_name, username, avatar_id, google_sub, xp, level, reward_points, created_at, updated_at)
           VALUES (?, ?, 1, ?, ?, 'bowl', ?, 0, 1, 0, ?, ?)`
        ).run(userId, email, displayName, username, googleSub, nowSec, nowSec);
        userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
      } else if (!userRow.google_sub) {
        db.prepare('UPDATE users SET google_sub = ?, email_verified = 1, updated_at = ? WHERE id = ?').run(
          googleSub,
          nowSec,
          userRow.id
        );
      }

      const cookie = createSession(req, userRow.id);
      res.writeHead(302, { Location: `${config.appOrigin}/`, 'Set-Cookie': cookie });
      return res.end();
    }

    // --- AUTHENTICATED USER ROUTES ---
    const sess = getSessionUser(req);
    if (!sess) {
      return json(res, 401, { error: 'Bạn cần đăng nhập để sử dụng chức năng này.' });
    }
    const currentUser = sess.user;

    if (method === 'GET' && pathname === '/api/me') {
      return json(res, 200, { user: serializeUser(db, currentUser, config) });
    }

    if (method === 'PATCH' && pathname === '/api/me') {
      const body = await readJsonBody(req);
      for (const forbidden of FORBIDDEN_TAMPER_FIELDS) {
        if (forbidden in body) {
          return json(res, 403, { error: 'Không được phép tự chỉnh sửa XP, cấp độ hoặc điểm thưởng.' });
        }
      }
      const nextName =
        typeof body.displayName === 'string' ? sanitizeText(body.displayName, 40) : currentUser.display_name;
      if (nextName.length < 2) {
        return json(res, 400, { error: 'Tên hiển thị cần tối thiểu 2 ký tự.' });
      }
      const nextAvatar =
        typeof body.avatarId === 'string' && VALID_AVATARS.has(body.avatarId)
          ? body.avatarId
          : currentUser.avatar_id;

      db.prepare('UPDATE users SET display_name = ?, avatar_id = ?, updated_at = ? WHERE id = ?').run(
        nextName,
        nextAvatar,
        nowSec,
        currentUser.id
      );
      const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(currentUser.id);
      return json(res, 200, { user: serializeUser(db, updated, config) });
    }

    if (method === 'PUT' && pathname === '/api/me/taste') {
      const body = await readJsonBody(req);
      for (const forbidden of FORBIDDEN_TAMPER_FIELDS) {
        if (forbidden in body) {
          return json(res, 403, { error: 'Không được phép tự chỉnh sửa XP hoặc điểm thưởng.' });
        }
      }
      const sanitized = sanitizeTasteInput(body.tasteProfile ?? body);
      if (!sanitized) {
        return json(res, 400, { error: 'Dữ liệu khẩu vị không hợp lệ.' });
      }
      db.prepare('UPDATE users SET taste_profile_json = ?, updated_at = ? WHERE id = ?').run(
        JSON.stringify(sanitized),
        nowSec,
        currentUser.id
      );
      const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(currentUser.id);
      return json(res, 200, { user: serializeUser(db, updated, config) });
    }

    if (method === 'DELETE' && pathname === '/api/me') {
      const body = await readJsonBody(req);
      if (currentUser.password_hash) {
        const pwd = typeof body.password === 'string' ? body.password : '';
        const ok = await verifyPassword(pwd, currentUser.password_hash);
        if (!ok) {
          return json(res, 403, { error: 'Mật khẩu xác nhận không đúng.' });
        }
      }
      const files = db
        .prepare('SELECT image_rel_path FROM submissions WHERE user_id = ?')
        .all(currentUser.id)
        .map((r) => r.image_rel_path);

      withTransaction(db, () => {
        db.prepare('DELETE FROM users WHERE id = ?').run(currentUser.id);
      });

      for (const rel of files) {
        const abs = resolveSafeStoragePath(config.storageDir, rel);
        if (abs && fs.existsSync(abs)) {
          fs.unlinkSync(abs);
        }
      }
      return json(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie(req) });
    }

    // --- COLLECTION, ACHIEVEMENTS, LEDGER ---
    if (method === 'GET' && pathname === '/api/collection') {
      const dishes = db
        .prepare(
          'SELECT dish_key, dish_name, dish_group, place_name, verified_count, first_verified_at, last_verified_at FROM user_food_collection WHERE user_id = ? ORDER BY last_verified_at DESC'
        )
        .all(currentUser.id);
      const unlocked = db
        .prepare('SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ? ORDER BY unlocked_at DESC')
        .all(currentUser.id);
      const ledger = db
        .prepare(
          'SELECT id, submission_id, xp_delta, points_delta, status, reason, created_at FROM reward_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 40'
        )
        .all(currentUser.id);

      return json(res, 200, {
        collection: dishes,
        achievements: unlocked,
        achievementsCatalog: ACHIEVEMENTS_CATALOG,
        ledger,
      });
    }

    // --- AI FOOD SCANNER CHALLENGE ---
    if (method === 'POST' && pathname === '/api/scanner/challenge') {
      const rl = checkAndIncrementRateLimit(db, `challenge:${currentUser.id}`, 30, 3600, nowSec);
      if (!rl.allowed) {
        return json(res, 429, { error: 'Mở máy ảnh quá nhiều lần trong giờ. Vui lòng thử lại sau.' });
      }
      const challengeId = crypto.randomUUID();
      const nonce = randomToken(12);
      const expiresAt = nowSec + config.challengeTtlSeconds;
      db.prepare(
        'INSERT INTO capture_challenges (id, user_id, nonce, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
      ).run(challengeId, currentUser.id, nonce, expiresAt, nowSec);
      return json(res, 201, { challengeId, nonce, expiresAt });
    }

    // --- FOOD VERIFICATION SUBMISSIONS ---
    if (method === 'GET' && pathname === '/api/submissions') {
      const rows = db
        .prepare(
          `SELECT s.id, s.declared_food_name, s.declared_group, s.place_name,
                  s.image_mime, s.image_width, s.image_height, s.verification_status,
                  s.ai_is_food, s.ai_detected_food, s.ai_declared_match, s.ai_confidence,
                  s.ai_image_quality, s.duplicate_suspected, s.fraud_signals_json,
                  s.rejection_reason, s.ai_provider, s.created_at,
                  r.xp_delta, r.points_delta, r.status AS reward_status, r.reason AS reward_reason
           FROM submissions s
           LEFT JOIN reward_ledger r ON r.submission_id = s.id
           WHERE s.user_id = ?
           ORDER BY s.created_at DESC
           LIMIT 40`
        )
        .all(currentUser.id)
        .map((r) => ({
          id: r.id,
          declaredFoodName: r.declared_food_name,
          declaredGroup: r.declared_group,
          placeName: r.place_name,
          verificationStatus: r.verification_status,
          aiIsFood: Boolean(r.ai_is_food),
          aiDetectedFood: r.ai_detected_food,
          aiDeclaredMatch: Boolean(r.ai_declared_match),
          aiConfidence: r.ai_confidence,
          aiImageQuality: r.ai_image_quality,
          duplicateSuspected: Boolean(r.duplicate_suspected),
          fraudSignals: JSON.parse(r.fraud_signals_json || '[]'),
          rejectionReason: r.rejection_reason,
          xpDelta: r.xp_delta ?? 0,
          pointsDelta: r.points_delta ?? 0,
          rewardStatus: r.reward_status || 'DENIED',
          rewardReason: r.reward_reason || '',
          createdAt: r.created_at,
        }));
      return json(res, 200, { submissions: rows });
    }

    const imageMatch = pathname.match(/^\/api\/submissions\/([a-zA-Z0-9-]+)\/image$/);
    if (method === 'GET' && imageMatch) {
      const subId = imageMatch[1];
      const row = db.prepare('SELECT user_id, image_rel_path, image_mime FROM submissions WHERE id = ?').get(subId);
      if (!row) return json(res, 404, { error: 'Không tìm thấy ảnh.' });
      if (row.user_id !== currentUser.id) {
        return json(res, 403, { error: 'Bạn không có quyền truy cập ảnh của tài khoản khác.' });
      }
      const abs = resolveSafeStoragePath(config.storageDir, row.image_rel_path);
      if (!abs || !fs.existsSync(abs)) {
        return json(res, 404, { error: 'Tệp ảnh không còn tồn tại.' });
      }
      const data = fs.readFileSync(abs);
      res.writeHead(200, {
        'Content-Type': row.image_mime,
        'Content-Length': String(data.length),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      return res.end(data);
    }

    const delSubMatch = pathname.match(/^\/api\/submissions\/([a-zA-Z0-9-]+)$/);
    if (method === 'DELETE' && delSubMatch) {
      const subId = delSubMatch[1];
      const row = db.prepare('SELECT user_id, image_rel_path FROM submissions WHERE id = ?').get(subId);
      if (!row) return json(res, 404, { error: 'Không tìm thấy lượt xác minh.' });
      if (row.user_id !== currentUser.id) {
        return json(res, 403, { error: 'Bạn không có quyền xóa dữ liệu của tài khoản khác.' });
      }
      withTransaction(db, () => {
        db.prepare('DELETE FROM submissions WHERE id = ? AND user_id = ?').run(subId, currentUser.id);
      });
      const abs = resolveSafeStoragePath(config.storageDir, row.image_rel_path);
      if (abs && fs.existsSync(abs)) {
        fs.unlinkSync(abs);
      }
      return json(res, 200, { ok: true });
    }

    if (method === 'POST' && pathname === '/api/submissions') {
      if (inFlightUsers.has(currentUser.id)) {
        return json(res, 429, { error: 'Đang xử lý ảnh trước đó, vui lòng chờ hoàn tất.' });
      }
      inFlightUsers.add(currentUser.id);
      try {
        // Rate limit per account and per IP
        const userRl = checkAndIncrementRateLimit(
          db,
          `sub_user:${currentUser.id}`,
          config.security.hourlySubmissionLimit,
          3600,
          nowSec
        );
        if (!userRl.allowed) {
          return json(res, 429, { error: 'Bạn đã gửi quá nhiều yêu cầu xác minh trong giờ này.' });
        }
        const ipRl = checkAndIncrementRateLimit(
          db,
          `sub_ip:${ipHash}`,
          config.security.ipHourlyLimit,
          3600,
          nowSec
        );
        if (!ipRl.allowed) {
          return json(res, 429, { error: 'Quá nhiều yêu cầu xác minh từ mạng này.' });
        }

        const ctype = String(req.headers['content-type'] || '');
        if (!ctype.toLowerCase().includes('multipart/form-data')) {
          return json(res, 400, { error: 'Cần gửi biểu mẫu multipart/form-data kèm ảnh chụp từ camera.' });
        }

        const rawReqBuf = await readBodyBuffer(req, config.security.maxImageBytes + 256 * 1024);
        const form = await new Response(rawReqBuf, {
          headers: { 'content-type': ctype },
        }).formData();

        // Reject client-side tampering attempts on reward/status fields
        for (const forbidden of FORBIDDEN_TAMPER_FIELDS) {
          if (form.has(forbidden)) {
            return json(res, 403, { error: 'Client không được phép tự gửi XP hoặc trạng thái xác minh.' });
          }
        }

        const captureMethod = sanitizeText(String(form.get('captureMethod') || ''), 32);
        const challengeId = sanitizeText(String(form.get('challengeId') || ''), 64);
        const declaredFoodName = sanitizeText(String(form.get('declaredFoodName') || ''), 80);
        const declaredGroup = sanitizeText(String(form.get('declaredGroup') || 'khac'), 32);
        const placeName = sanitizeText(String(form.get('placeName') || ''), 80);
        const imagePart = form.get('image');

        if (captureMethod !== 'live_camera') {
          return json(res, 400, { error: 'Chỉ chấp nhận ảnh chụp trực tiếp từ AI Food Scanner.' });
        }
        if (!challengeId) {
          return json(res, 400, { error: 'Thiếu mã phiên chụp camera (challengeId).' });
        }
        if (declaredFoodName.length < 2) {
          return json(res, 400, { error: 'Vui lòng nhập hoặc chọn tên món ăn hợp lệ.' });
        }
        if (!VALID_GROUPS.has(declaredGroup)) {
          return json(res, 400, { error: 'Nhóm món ăn không hợp lệ.' });
        }
        if (!(imagePart instanceof Blob)) {
          return json(res, 400, { error: 'Thiếu tệp ảnh chụp món ăn.' });
        }

        // Pre-validate capture challenge before calling costly Vision API
        const challengeRow = db
          .prepare('SELECT id FROM capture_challenges WHERE id = ? AND user_id = ? AND used_at IS NULL AND expires_at >= ?')
          .get(challengeId, currentUser.id, nowSec);
        if (!challengeRow) {
          return json(res, 400, { error: 'Phiên chụp camera không hợp lệ hoặc đã hết hạn. Vui lòng chụp lại.' });
        }

        const rawImageBuf = Buffer.from(await imagePart.arrayBuffer());
        const imgCheck = processUploadedImage(rawImageBuf, config.security);
        if (!imgCheck.ok) {
          return json(res, 400, { error: imgCheck.message, code: imgCheck.code });
        }

        const antiFraud = evaluateDuplicatesAndAbuse({
          db,
          userId: currentUser.id,
          ipHash,
          sha256: imgCheck.sha256,
          dhash: imgCheck.dhash,
          metadataFlags: imgCheck.metadataFlags,
          securityConfig: config.security,
          nowSec,
        });

        let aiResult;
        let aiProvider = 'skipped-duplicate';

        if (antiFraud.duplicateSuspected) {
          // Reject duplicates immediately without wasting Vision API quota
          aiResult = {
            is_food: false,
            detected_food: '',
            declared_food_match: false,
            confidence: 0,
            image_quality: 'clear',
            suspected_screen_or_stock: false,
            rejection_reason: 'Ảnh trùng hoặc gần giống ảnh đã gửi trước đó.',
          };
        } else {
          const aiCall = await analyzeImageFn({
            db,
            imageBuffer: imgCheck.buffer,
            imageMime: imgCheck.mime,
            declaredFoodName,
            declaredGroup,
            aiConfig: config.ai,
            fetchImpl,
          });
          if (!aiCall.ok) {
            return json(res, 503, { error: aiCall.message, code: aiCall.code });
          }
          aiResult = aiCall.result;
          aiProvider = aiCall.provider;
        }

        const decision = decideVerificationOutcome({
          aiResult,
          duplicateSuspected: antiFraud.duplicateSuspected,
          fraudSignals: antiFraud.fraudSignals,
          declaredFoodName,
          securityConfig: config.security,
        });

        const submissionId = crypto.randomUUID();
        const relPath = path.join(currentUser.id, `${submissionId}.${imgCheck.ext}`);
        const absPath = resolveSafeStoragePath(config.storageDir, relPath);
        fs.mkdirSync(path.dirname(absPath), { recursive: true });
        fs.writeFileSync(absPath, imgCheck.buffer);

        let rewardSummary;
        try {
          rewardSummary = withTransaction(db, () =>
            applySubmissionAndRewardsTx({
              db,
              config,
              submissionId,
              userId: currentUser.id,
              challengeId,
              declaredFoodName,
              declaredGroup,
              placeName,
              imageRelPath: relPath,
              imageMime: imgCheck.mime,
              imageBytes: imgCheck.bytes,
              imageWidth: imgCheck.width,
              imageHeight: imgCheck.height,
              sha256: imgCheck.sha256,
              dhash: imgCheck.dhash,
              ipHash,
              aiResult,
              aiProvider,
              decision,
              duplicateSuspected: antiFraud.duplicateSuspected,
              nowSec,
            })
          );
        } catch (txErr) {
          if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
          throw txErr;
        }

        const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(currentUser.id);
        return json(res, 200, {
          submission: {
            id: submissionId,
            declaredFoodName,
            declaredGroup,
            placeName,
            is_food: aiResult.is_food,
            detected_food: aiResult.detected_food,
            declared_food_match: aiResult.declared_food_match,
            confidence: aiResult.confidence,
            image_quality: aiResult.image_quality,
            duplicate_suspected: antiFraud.duplicateSuspected,
            fraud_signals: decision.fraudSignals,
            verification_status: decision.status,
            rejection_reason: decision.rejectionReason,
          },
          reward: rewardSummary,
          user: serializeUser(db, updatedUser, config),
        });
      } finally {
        inFlightUsers.delete(currentUser.id);
      }
    }

    // --- ADMIN ---
    if (method === 'GET' && pathname === '/api/admin/overview') {
      const adminSession = requireAdmin(req, res);
      if (!adminSession) return;

      const statsRow = db
        .prepare(
          `SELECT
             (SELECT COUNT(*) FROM users) AS totalUsers,
             (SELECT COUNT(*) FROM users WHERE role = 'admin') AS adminCount,
             (SELECT COUNT(*) FROM submissions) AS totalSubmissions,
             (SELECT COUNT(*) FROM submissions WHERE verification_status = 'NEEDS_REVIEW') AS pendingReviewCount,
             (SELECT COALESCE(SUM(xp), 0) FROM users) AS totalXp`
        )
        .get();

      const usersRows = db
        .prepare(
          `SELECT id, username, display_name, email, role, status, level, xp, reward_points, created_at
           FROM users
           ORDER BY CASE WHEN role = 'admin' THEN 0 ELSE 1 END, created_at DESC
           LIMIT 50`
        )
        .all();

      const subRows = db
        .prepare(
          `SELECT s.id, s.user_id, u.username, u.display_name, s.declared_food_name, s.declared_group,
                  s.place_name, s.verification_status, s.ai_confidence, s.created_at
           FROM submissions s
           JOIN users u ON u.id = s.user_id
           ORDER BY CASE WHEN s.verification_status = 'NEEDS_REVIEW' THEN 0 ELSE 1 END, s.created_at DESC
           LIMIT 30`
        )
        .all();

      return json(res, 200, {
        stats: {
          totalUsers: statsRow.totalUsers,
          adminCount: statsRow.adminCount,
          totalSubmissions: statsRow.totalSubmissions,
          pendingReviewCount: statsRow.pendingReviewCount,
          totalXp: statsRow.totalXp,
        },
        users: usersRows.map((u) => ({
          id: u.id,
          username: u.username,
          displayName: u.display_name,
          email: u.email,
          role: u.role === 'admin' ? 'admin' : 'user',
          status: u.status || 'active',
          level: u.level,
          xp: u.xp,
          rewardPoints: u.reward_points,
          createdAt: u.created_at,
        })),
        submissions: subRows.map((s) => ({
          id: s.id,
          userId: s.user_id,
          username: s.username,
          displayName: s.display_name,
          declaredFoodName: s.declared_food_name,
          declaredGroup: s.declared_group,
          placeName: s.place_name,
          verificationStatus: s.verification_status,
          aiConfidence: s.ai_confidence,
          createdAt: s.created_at,
        })),
      });
    }

    const adminUserMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/manage$/);
    if (method === 'POST' && adminUserMatch) {
      const adminSession = requireAdmin(req, res);
      if (!adminSession) return;
      const targetId = decodeURIComponent(adminUserMatch[1]);
      const targetUser = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
      if (!targetUser) {
        return json(res, 404, { error: 'Không tìm thấy tài khoản.' });
      }

      const body = await readJsonBody(req);
      const action = body.action;

      if (action === 'toggle_status') {
        if (targetUser.id === adminSession.user.id) {
          return json(res, 400, { error: 'Không thể tự khóa tài khoản quản trị đang đăng nhập.' });
        }
        const nextStatus = targetUser.status === 'active' ? 'locked' : 'active';
        withTransaction(db, () => {
          db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(nextStatus, nowSec, targetId);
          if (nextStatus !== 'active') {
            db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
          }
        });
      } else if (action === 'set_role') {
        const nextRole = body.role === 'admin' ? 'admin' : 'user';
        if (targetUser.id === adminSession.user.id && nextRole !== 'admin') {
          return json(res, 400, { error: 'Không thể tự gỡ quyền quản trị của chính mình.' });
        }
        db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(nextRole, nowSec, targetId);
      } else if (action === 'grant_xp') {
        const xpDelta = Math.max(0, Math.min(5000, Math.floor(Number(body.xpDelta) || 0)));
        const pointsDelta = Math.max(0, Math.min(5000, Math.floor(Number(body.pointsDelta) || 0)));
        const nextXp = targetUser.xp + xpDelta;
        const nextPoints = targetUser.reward_points + pointsDelta;
        const nextLevel = levelFromXp(nextXp);
        db.prepare(
          'UPDATE users SET xp = ?, level = ?, reward_points = ?, updated_at = ? WHERE id = ?'
        ).run(nextXp, nextLevel, nextPoints, nowSec, targetId);
      } else {
        return json(res, 400, { error: 'Hành động quản trị không hợp lệ.' });
      }

      const freshTarget = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
      const freshSelf = db.prepare('SELECT * FROM users WHERE id = ?').get(adminSession.user.id);
      return json(res, 200, {
        targetUser: {
          id: freshTarget.id,
          username: freshTarget.username,
          displayName: freshTarget.display_name,
          email: freshTarget.email,
          role: freshTarget.role === 'admin' ? 'admin' : 'user',
          status: freshTarget.status || 'active',
          level: freshTarget.level,
          xp: freshTarget.xp,
          rewardPoints: freshTarget.reward_points,
          createdAt: freshTarget.created_at,
        },
        self: serializeUser(db, freshSelf, config),
      });
    }

    const adminSubMatch = pathname.match(/^\/api\/admin\/submissions\/([^/]+)\/review$/);
    if (method === 'POST' && adminSubMatch) {
      const adminSession = requireAdmin(req, res);
      if (!adminSession) return;
      const subId = decodeURIComponent(adminSubMatch[1]);
      const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(subId);
      if (!sub) {
        return json(res, 404, { error: 'Không tìm thấy bài quét.' });
      }
      const body = await readJsonBody(req);
      const decision = body.decision === 'APPROVE' ? 'APPROVE' : body.decision === 'REJECT' ? 'REJECT' : '';
      if (!decision) {
        return json(res, 400, { error: 'Quyết định duyệt không hợp lệ.' });
      }

      withTransaction(db, () => {
        if (decision === 'APPROVE') {
          db.prepare("UPDATE submissions SET verification_status = 'VERIFIED' WHERE id = ?").run(subId);
          const ledger = db.prepare('SELECT * FROM reward_ledger WHERE submission_id = ?').get(subId);
          if (ledger && ledger.status !== 'GRANTED') {
            const xpGrant = config.rewards.baseXp;
            const ptsGrant = config.rewards.basePoints;
            db.prepare(
              "UPDATE reward_ledger SET status = 'GRANTED', xp_delta = ?, points_delta = ?, reason = 'Admin approved' WHERE id = ?"
            ).run(xpGrant, ptsGrant, ledger.id);
            const owner = db.prepare('SELECT * FROM users WHERE id = ?').get(sub.user_id);
            if (owner) {
              const nextXp = owner.xp + xpGrant;
              db.prepare('UPDATE users SET xp = ?, level = ?, reward_points = ?, updated_at = ? WHERE id = ?').run(
                nextXp,
                levelFromXp(nextXp),
                owner.reward_points + ptsGrant,
                nowSec,
                owner.id,
              );
            }
          }
        } else {
          db.prepare("UPDATE submissions SET verification_status = 'REJECTED' WHERE id = ?").run(subId);
          db.prepare(
            "UPDATE reward_ledger SET status = 'DENIED', reason = 'Admin rejected' WHERE submission_id = ? AND status = 'PENDING_REVIEW'"
          ).run(subId);
        }
      });

      return json(res, 200, { ok: true, id: subId, decision });
    }

    return json(res, 404, { error: 'Endpoint không tồn tại.' });
  }

  function serveStatic(req, res, pathname) {
    const distDir = path.join(ROOT_DIR, 'dist');
    if (!fs.existsSync(distDir)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const cleanRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const target = path.resolve(distDir, cleanRel);
    if (!target.startsWith(distDir + path.sep) && target !== path.join(distDir, 'index.html')) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    const fileToServe = fs.existsSync(target) && fs.statSync(target).isFile() ? target : path.join(distDir, 'index.html');
    const ext = path.extname(fileToServe).toLowerCase();
    const mime = MIME_BY_EXT[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(fileToServe).pipe(res);
  }

  async function handler(req, res) {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
      if (url.pathname.startsWith('/api/')) {
        return await handleApi(req, res, url.pathname, url);
      }
      return serveStatic(req, res, url.pathname);
    } catch (err) {
      const status = Number(err?.status) || 500;
      const msg = status < 500 ? err.message : 'Lỗi máy chủ nội bộ.';
      return json(res, status, { error: msg, code: err?.code || 'SERVER_ERROR' });
    }
  }

  return {
    config,
    db,
    handler,
    close() {
      db.close();
    },
  };
}
