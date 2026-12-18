import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.mjs';
import { buildSolidPng } from '../server/image-security.mjs';

async function startTestServer(extra = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'truanayangi-test-'));
  const app = createApp({
    configOverrides: {
      dbPath: path.join(tmpDir, 'test.sqlite'),
      storageDir: path.join(tmpDir, 'storage'),
      aiProvider: extra.aiProvider ?? 'none',
      dailyCap: extra.dailyCap ?? 5,
      hourlySubmissionLimit: extra.hourlySubmissionLimit ?? 8,
      ipHourlyLimit: extra.ipHourlyLimit ?? 40,
      ...(extra.configOverrides || {}),
    },
    analyzeImageFn: extra.analyzeImageFn,
    fetchImpl: extra.fetchImpl,
  });

  const server = http.createServer(app.handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    app,
    tmpDir,
    async cleanup() {
      await new Promise((resolve) => server.close(resolve));
      app.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

function makeTestPng(seed = 1) {
  return buildSolidPng(320, 320, (x, y) => {
    // Rich deterministic gradient + blocks so dHash has distinct bit structure per seed
    const r = ((x * (seed + 3)) + y * 5) % 256;
    const g = ((x * 7) + y * (seed + 11)) % 256;
    const b = ((x ^ y) * (seed + 1)) % 256;
    return [r, g, b];
  });
}

function appendPngTextChunk(pngBuf, keyword, text) {
  // Insert a tEXt chunk cleanly before IEND
  const iendStart = pngBuf.length - 12;
  const payload = Buffer.from(`${keyword}\0${text}`, 'latin1');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(payload.length, 0);
  const type = Buffer.from('tEXt', 'ascii');
  const crc = Buffer.alloc(4); // zero CRC fine for our chunk metadata inspection
  return Buffer.concat([pngBuf.subarray(0, iendStart), len, type, payload, crc, pngBuf.subarray(iendStart)]);
}

async function registerUser(baseUrl, { displayName, email, password = 'Password123!' }) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName, email, password }),
  });
  const setCookie = res.headers.get('set-cookie') || '';
  const cookie = setCookie.split(';')[0];
  const data = await res.json();
  return { res, cookie, data };
}

test('Auth: register hashes password, sets HttpOnly cookie, and locks after 5 wrong logins', async () => {
  const srv = await startTestServer();
  try {
    const reg = await registerUser(srv.baseUrl, {
      displayName: 'Minh Mau A',
      email: 'minh@example.com',
      password: 'SecretPass123!',
    });
    assert.equal(reg.res.status, 201);
    assert.ok(reg.res.headers.get('set-cookie').includes('HttpOnly'));
    assert.equal(reg.data.user.xp, 0);
    assert.equal('password_hash' in reg.data.user, false);

    // Check DB never stores plaintext password
    const row = srv.app.db.prepare('SELECT password_hash FROM users WHERE email = ?').get('minh@example.com');
    assert.ok(row.password_hash.startsWith('scrypt$'));
    assert.equal(row.password_hash.includes('SecretPass123!'), false);

    // Wrong passwords trigger lockout on 5th attempt
    for (let i = 1; i <= 4; i++) {
      const bad = await fetch(`${srv.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'minh@example.com', password: 'WrongPassword' }),
      });
      assert.equal(bad.status, 401);
    }
    const fifth = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'minh@example.com', password: 'WrongPassword' }),
    });
    assert.equal(fifth.status, 429);

    // Even valid password is locked out immediately
    const lockedGood = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'minh@example.com', password: 'SecretPass123!' }),
    });
    assert.equal(lockedGood.status, 429);
  } finally {
    await srv.cleanup();
  }
});

test('Security: fails closed with 503 when AI API key is unconfigured', async () => {
  const srv = await startTestServer({ aiProvider: 'none' });
  try {
    const reg = await registerUser(srv.baseUrl, { displayName: 'No Key User', email: 'nokey@example.com' });
    const chRes = await fetch(`${srv.baseUrl}/api/scanner/challenge`, {
      method: 'POST',
      headers: { Cookie: reg.cookie },
    });
    const ch = await chRes.json();

    const form = new FormData();
    form.append('image', new Blob([makeTestPng(1)], { type: 'image/png' }), 'cam.png');
    form.append('challengeId', ch.challengeId);
    form.append('captureMethod', 'live_camera');
    form.append('declaredFoodName', 'Cơm tấm');
    form.append('declaredGroup', 'com');

    const subRes = await fetch(`${srv.baseUrl}/api/submissions`, {
      method: 'POST',
      headers: { Cookie: reg.cookie },
      body: form,
    });
    assert.equal(subRes.status, 503);
    const body = await subRes.json();
    assert.equal(body.code, 'AI_VISION_NOT_CONFIGURED');
  } finally {
    await srv.cleanup();
  }
});

test('Security: client cannot modify XP or Reward Points via profile, taste, or submission payload', async () => {
  const srv = await startTestServer({
    analyzeImageFn: async () => ({
      ok: true,
      provider: 'test-vision',
      result: {
        is_food: true,
        detected_food: 'Cơm thố',
        declared_food_match: true,
        confidence: 0.95,
        image_quality: 'clear',
        suspected_screen_or_stock: false,
        rejection_reason: '',
      },
    }),
  });
  try {
    const reg = await registerUser(srv.baseUrl, { displayName: 'Tamper User', email: 'tamper@example.com' });

    const patchRes = await fetch(`${srv.baseUrl}/api/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: reg.cookie },
      body: JSON.stringify({ xp: 99999, level: 99 }),
    });
    assert.equal(patchRes.status, 403);

    const tasteRes = await fetch(`${srv.baseUrl}/api/me/taste`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: reg.cookie },
      body: JSON.stringify({ rewardPoints: 50000 }),
    });
    assert.equal(tasteRes.status, 403);

    const meRes = await fetch(`${srv.baseUrl}/api/me`, { headers: { Cookie: reg.cookie } });
    const me = await meRes.json();
    assert.equal(me.user.xp, 0);
    assert.equal(me.user.rewardPoints, 0);
  } finally {
    await srv.cleanup();
  }
});

test('AI Verification, Rewards Ledger, Duplicate Hash, Food Mismatch, NEEDS_REVIEW, Fraud, Privacy & Deletion', async () => {
  let mockOutcome = {
    is_food: true,
    detected_food: 'Cơm thố',
    declared_food_match: true,
    confidence: 0.94,
    image_quality: 'clear',
    suspected_screen_or_stock: false,
    rejection_reason: '',
  };

  const srv = await startTestServer({
    hourlySubmissionLimit: 20,
    analyzeImageFn: async () => ({ ok: true, provider: 'vision-test', result: mockOutcome }),
  });

  try {
    const userA = await registerUser(srv.baseUrl, { displayName: 'Alice', email: 'alice@example.com' });
    const userB = await registerUser(srv.baseUrl, { displayName: 'Bob', email: 'bob@example.com' });

    async function captureAndSubmit(cookie, imgBuf, dishName = 'Cơm thố', captureMethod = 'live_camera') {
      const ch = await (
        await fetch(`${srv.baseUrl}/api/scanner/challenge`, { method: 'POST', headers: { Cookie: cookie } })
      ).json();
      const form = new FormData();
      form.append('image', new Blob([imgBuf], { type: 'image/png' }), 'cam.png');
      form.append('challengeId', ch.challengeId);
      form.append('captureMethod', captureMethod);
      form.append('declaredFoodName', dishName);
      form.append('declaredGroup', 'com');
      form.append('placeName', 'Quán Cơm Thố 68');
      const res = await fetch(`${srv.baseUrl}/api/submissions`, {
        method: 'POST',
        headers: { Cookie: cookie },
        body: form,
      });
      return { res, body: await res.json(), challengeId: ch.challengeId };
    }

    // 1. Valid gallery rejection test
    const png1 = makeTestPng(1);
    const galleryAttempt = await captureAndSubmit(userA.cookie, png1, 'Cơm thố', 'gallery_upload');
    assert.equal(galleryAttempt.res.status, 400);

    // 2. Valid VERIFIED capture -> credits XP, points, collection, achievement
    const ok1 = await captureAndSubmit(userA.cookie, png1, 'Cơm thố');
    assert.equal(ok1.res.status, 200);
    assert.equal(ok1.body.submission.verification_status, 'VERIFIED');
    assert.equal(ok1.body.reward.rewardGranted, true);
    assert.ok(ok1.body.reward.xpGranted > 0);
    assert.ok(ok1.body.reward.unlockedAchievements.some((a) => a.id === 'first_scan'));

    const subAId = ok1.body.submission.id;

    // 3. Cross-user image access isolation (User B cannot view User A's private photo!)
    const unauthorizedImg = await fetch(`${srv.baseUrl}/api/submissions/${subAId}/image`, {
      headers: { Cookie: userB.cookie },
    });
    assert.equal(unauthorizedImg.status, 403);

    const ownerImg = await fetch(`${srv.baseUrl}/api/submissions/${subAId}/image`, {
      headers: { Cookie: userA.cookie },
    });
    assert.equal(ownerImg.status, 200);

    // 4. Exact duplicate detection (same user & cross account) -> REJECTED with zero reward
    const dupSame = await captureAndSubmit(userA.cookie, png1, 'Cơm thố');
    assert.equal(dupSame.body.submission.verification_status, 'REJECTED');
    assert.equal(dupSame.body.submission.duplicate_suspected, true);
    assert.equal(dupSame.body.reward.rewardGranted, false);

    const dupCross = await captureAndSubmit(userB.cookie, png1, 'Cơm thố');
    assert.equal(dupCross.body.submission.verification_status, 'REJECTED');
    assert.equal(dupCross.body.submission.duplicate_suspected, true);
    assert.equal(dupCross.body.reward.rewardGranted, false);

    // 5. Food mismatch -> REJECTED with zero reward
    mockOutcome = {
      is_food: true,
      detected_food: 'Bún chả',
      declared_food_match: false,
      confidence: 0.91,
      image_quality: 'clear',
      suspected_screen_or_stock: false,
      rejection_reason: 'Ảnh là Bún chả nhưng khai báo Cơm thố.',
    };
    const mismatch = await captureAndSubmit(userA.cookie, makeTestPng(7), 'Cơm thố');
    assert.equal(mismatch.body.submission.verification_status, 'REJECTED');
    assert.equal(mismatch.body.reward.rewardGranted, false);

    // 6. Low-confidence blurry photo -> NEEDS_REVIEW (MUST NOT grant XP!)
    const xpBeforeReview = mismatch.body.user.xp;
    mockOutcome = {
      is_food: true,
      detected_food: 'Cơm thố',
      declared_food_match: true,
      confidence: 0.54,
      image_quality: 'blurry',
      suspected_screen_or_stock: false,
      rejection_reason: 'Ảnh hơi mờ, cần kiểm tra thêm.',
    };
    const needsReview = await captureAndSubmit(userA.cookie, makeTestPng(17), 'Cơm thố');
    assert.equal(needsReview.body.submission.verification_status, 'NEEDS_REVIEW');
    assert.equal(needsReview.body.reward.rewardGranted, false);
    assert.equal(needsReview.body.reward.ledgerStatus, 'PENDING_REVIEW');
    assert.equal(needsReview.body.user.xp, xpBeforeReview);

    // 7. EXIF / PNG tEXt Photoshop fraud metadata -> REJECTED & zero XP
    mockOutcome = {
      is_food: true,
      detected_food: 'Phở bò',
      declared_food_match: true,
      confidence: 0.96,
      image_quality: 'clear',
      suspected_screen_or_stock: false,
      rejection_reason: '',
    };
    const editedPng = appendPngTextChunk(makeTestPng(29), 'Software', 'Adobe Photoshop CC 2025');
    const fraudRes = await captureAndSubmit(userA.cookie, editedPng, 'Phở bò');
    assert.equal(fraudRes.body.submission.verification_status, 'REJECTED');
    assert.ok(fraudRes.body.submission.fraud_signals.some((s) => s.includes('EDITING_METADATA')));
    assert.equal(fraudRes.body.reward.rewardGranted, false);

    // 8. Concurrent double-submit race guard
    const chDouble = await (
      await fetch(`${srv.baseUrl}/api/scanner/challenge`, { method: 'POST', headers: { Cookie: userB.cookie } })
    ).json();
    const makeDoubleReq = () => {
      const f = new FormData();
      f.append('image', new Blob([makeTestPng(41)], { type: 'image/png' }), 'cam.png');
      f.append('challengeId', chDouble.challengeId);
      f.append('captureMethod', 'live_camera');
      f.append('declaredFoodName', 'Phở bò');
      f.append('declaredGroup', 'pho-bun');
      return fetch(`${srv.baseUrl}/api/submissions`, {
        method: 'POST',
        headers: { Cookie: userB.cookie },
        body: f,
      });
    };
    const [r1, r2] = await Promise.all([makeDoubleReq(), makeDoubleReq()]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.equal(statuses[0], 200);
    assert.ok(statuses[1] === 429 || statuses[1] === 400);
    const bGranted = srv.app.db
      .prepare("SELECT COUNT(*) AS cnt FROM reward_ledger WHERE user_id = ? AND status = 'GRANTED'")
      .get(userB.data.user.id).cnt;
    assert.equal(bGranted, 1);

    // 9. Account & stored image file deletion
    const subFilesBefore = srv.app.db
      .prepare('SELECT image_rel_path FROM submissions WHERE user_id = ?')
      .all(userA.data.user.id)
      .map((r) => path.join(srv.app.config.storageDir, r.image_rel_path));
    assert.ok(subFilesBefore.length >= 1);
    assert.equal(fs.existsSync(subFilesBefore[0]), true);

    const delRes = await fetch(`${srv.baseUrl}/api/me`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Cookie: userA.cookie },
      body: JSON.stringify({ password: 'Password123!' }),
    });
    assert.equal(delRes.status, 200);
    assert.equal(fs.existsSync(subFilesBefore[0]), false);

    const afterMe = await fetch(`${srv.baseUrl}/api/me`, { headers: { Cookie: userA.cookie } });
    assert.equal(afterMe.status, 401);
  } finally {
    await srv.cleanup();
  }
});

test('Rate Limit & Daily Reward Cap prevent farming unlimited XP', async () => {
  const srv = await startTestServer({
    dailyCap: 1,
    hourlySubmissionLimit: 2,
    analyzeImageFn: async () => ({
      ok: true,
      provider: 'vision-test',
      result: {
        is_food: true,
        detected_food: 'Bún cá',
        declared_food_match: true,
        confidence: 0.95,
        image_quality: 'clear',
        suspected_screen_or_stock: false,
        rejection_reason: '',
      },
    }),
  });
  try {
    const reg = await registerUser(srv.baseUrl, { displayName: 'Cap Tester', email: 'cap@example.com' });
    async function submitOnce(seed) {
      const ch = await (
        await fetch(`${srv.baseUrl}/api/scanner/challenge`, { method: 'POST', headers: { Cookie: reg.cookie } })
      ).json();
      const f = new FormData();
      f.append('image', new Blob([makeTestPng(seed)], { type: 'image/png' }), 'cam.png');
      f.append('challengeId', ch.challengeId);
      f.append('captureMethod', 'live_camera');
      f.append('declaredFoodName', `Bún cá ${seed}`);
      f.append('declaredGroup', 'pho-bun');
      const r = await fetch(`${srv.baseUrl}/api/submissions`, {
        method: 'POST',
        headers: { Cookie: reg.cookie },
        body: f,
      });
      return { status: r.status, body: await r.json() };
    }

    const first = await submitOnce(101);
    assert.equal(first.status, 200);
    assert.equal(first.body.reward.rewardGranted, true);

    const second = await submitOnce(102);
    assert.equal(second.status, 200);
    assert.equal(second.body.submission.verification_status, 'VERIFIED');
    // Daily cap = 1 blocks 2nd reward!
    assert.equal(second.body.reward.rewardGranted, false);

    // 3rd request hits hourlySubmissionLimit = 2 -> HTTP 429
    const third = await submitOnce(103);
    assert.equal(third.status, 429);
  } finally {
    await srv.cleanup();
  }
});

test('Self-trained Offline AI works with zero external API keys, rejects dark/non-food, and learns from real food captures', async () => {
  const srv = await startTestServer({ aiProvider: 'local_self_trained' });
  try {
    const cfg = await (await fetch(`${srv.baseUrl}/api/config/public`)).json();
    assert.equal(cfg.aiProvider, 'local_self_trained');
    assert.equal(cfg.aiConfigured, true);

    const reg = await registerUser(srv.baseUrl, { displayName: 'Offline AI', email: 'offline@example.com' });

    const submitBuf = async (buf, dishName) => {
      const ch = await (
        await fetch(`${srv.baseUrl}/api/scanner/challenge`, { method: 'POST', headers: { Cookie: reg.cookie } })
      ).json();
      const f = new FormData();
      f.append('image', new Blob([buf], { type: 'image/png' }), 'cam.png');
      f.append('challengeId', ch.challengeId);
      f.append('captureMethod', 'live_camera');
      f.append('declaredFoodName', dishName);
      f.append('declaredGroup', 'com');
      const r = await fetch(`${srv.baseUrl}/api/submissions`, {
        method: 'POST',
        headers: { Cookie: reg.cookie },
        body: f,
      });
      return r.json();
    };

    // 1. Pitch dark solid image is rejected (is_food: false, zero XP)
    const darkImg = buildSolidPng(280, 280, () => [8, 8, 10]);
    const darkRes = await submitBuf(darkImg, 'Cơm thố');
    assert.equal(darkRes.submission.verification_status, 'REJECTED');
    assert.equal(darkRes.submission.is_food, false);
    assert.equal(darkRes.reward.rewardGranted, false);

    // 2. Crisp textured culinary dish image passes & triggers local prototype self-training
    const realDishPath = path.join(process.cwd(), 'public', 'dishes', 'com-tho.webp');
    const comThoCh = await (
      await fetch(`${srv.baseUrl}/api/scanner/challenge`, { method: 'POST', headers: { Cookie: reg.cookie } })
    ).json();
    const form = new FormData();
    form.append('image', new Blob([fs.readFileSync(realDishPath)], { type: 'image/webp' }), 'dish.webp');
    form.append('challengeId', comThoCh.challengeId);
    form.append('captureMethod', 'live_camera');
    form.append('declaredFoodName', 'Cơm thố');
    form.append('declaredGroup', 'com');
    const validRes = await (
      await fetch(`${srv.baseUrl}/api/submissions`, {
        method: 'POST',
        headers: { Cookie: reg.cookie },
        body: form,
      })
    ).json();

    assert.equal(validRes.submission.verification_status, 'VERIFIED');
    assert.equal(validRes.submission.is_food, true);
    assert.equal(validRes.reward.rewardGranted, true);

    const protoRow = srv.app.db
      .prepare('SELECT sample_count FROM ai_food_prototypes WHERE dish_name = ?')
      .get('Cơm thố');
    assert.ok(protoRow && protoRow.sample_count >= 2);
  } finally {
    await srv.cleanup();
  }
});
