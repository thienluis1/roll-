import { hammingDistanceHex } from './image-security.mjs';

export function checkAndIncrementRateLimit(db, key, limit, windowSeconds, nowSec) {
  const row = db.prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?').get(key);
  if (!row || row.reset_at <= nowSec) {
    db.prepare('INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at')
      .run(key, nowSec + windowSeconds);
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt: nowSec + windowSeconds };
  }
  if (row.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: row.reset_at };
  }
  const nextCount = row.count + 1;
  db.prepare('UPDATE rate_limits SET count = ? WHERE key = ?').run(nextCount, key);
  return { allowed: true, remaining: Math.max(0, limit - nextCount), resetAt: row.reset_at };
}

export function normalizeDishKey(dishName) {
  return String(dishName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function evaluateDuplicatesAndAbuse({
  db,
  userId,
  ipHash,
  sha256,
  dhash,
  metadataFlags,
  securityConfig,
  nowSec,
}) {
  const fraudSignals = [];
  let duplicateSuspected = false;

  if (metadataFlags && metadataFlags.length > 0) {
    fraudSignals.push(`EDITING_METADATA:${metadataFlags.slice(0, 3).join(',')}`);
  }

  // Check exact hash duplicates across valid or pending submissions (and same user any submission)
  const exactRows = db
    .prepare(
      `SELECT id, user_id, verification_status FROM submissions
       WHERE sha256 = ? AND (user_id = ? OR verification_status != 'REJECTED')
       LIMIT 5`
    )
    .all(sha256, userId);

  for (const r of exactRows) {
    duplicateSuspected = true;
    fraudSignals.push(r.user_id === userId ? 'SAME_USER_EXACT_DUPLICATE' : 'CROSS_ACCOUNT_EXACT_DUPLICATE');
  }

  if (!duplicateSuspected) {
    // Check perceptual dHash near-duplicates against recent submissions
    const recent = db
      .prepare(
        `SELECT id, user_id, dhash, verification_status FROM submissions
         WHERE created_at >= ? AND verification_status != 'REJECTED'
         ORDER BY created_at DESC LIMIT 250`
      )
      .all(nowSec - 30 * 24 * 60 * 60);

    for (const r of recent) {
      const dist = hammingDistanceHex(dhash, r.dhash);
      const maxDist =
        r.user_id === userId
          ? securityConfig.dhashMaxDistanceSameUser
          : securityConfig.dhashMaxDistanceCrossAccount;
      if (dist <= maxDist) {
        duplicateSuspected = true;
        fraudSignals.push(
          r.user_id === userId
            ? `SAME_USER_NEAR_DUPLICATE(d=${dist})`
            : `CROSS_ACCOUNT_NEAR_DUPLICATE(d=${dist})`
        );
        break;
      }
    }
  }

  // Check multi-account abuse from same IP in last 24 hours
  const distinctAccountsRow = db
    .prepare(
      `SELECT COUNT(DISTINCT user_id) AS cnt FROM submissions
       WHERE ip_hash = ? AND created_at >= ?`
    )
    .get(ipHash, nowSec - 24 * 60 * 60);
  if (distinctAccountsRow && distinctAccountsRow.cnt >= securityConfig.maxSameIpAccounts24h) {
    fraudSignals.push('MULTI_ACCOUNT_SAME_IP');
  }

  return { duplicateSuspected, fraudSignals };
}

export function decideVerificationOutcome({ aiResult, duplicateSuspected, fraudSignals, declaredFoodName, securityConfig }) {
  const signals = [...fraudSignals];

  if (aiResult.suspected_screen_or_stock) {
    signals.push('AI_SCREEN_OR_STOCK_SIGNAL');
  }
  if (aiResult.image_quality && aiResult.image_quality !== 'clear') {
    signals.push(`IMAGE_QUALITY_${aiResult.image_quality.toUpperCase()}`);
  }

  if (duplicateSuspected) {
    return {
      status: 'REJECTED',
      rejectionReason: 'Ảnh trùng hoặc quá giống với ảnh đã gửi trước đó.',
      fraudSignals: signals,
    };
  }

  if (signals.some((s) => s.startsWith('EDITING_METADATA:'))) {
    return {
      status: 'REJECTED',
      rejectionReason: 'Phát hiện dấu hiệu chỉnh sửa phần mềm hoặc ảnh chụp màn hình trong metadata.',
      fraudSignals: signals,
    };
  }

  if (!aiResult.is_food) {
    return {
      status: 'REJECTED',
      rejectionReason: aiResult.rejection_reason || 'AI không nhận diện thấy món ăn hợp lệ trong ảnh.',
      fraudSignals: signals,
    };
  }

  if (aiResult.suspected_screen_or_stock) {
    return {
      status: 'REJECTED',
      rejectionReason:
        aiResult.rejection_reason ||
        'Ảnh có dấu hiệu chụp lại từ màn hình hoặc ảnh quảng cáo/Internet.',
      fraudSignals: signals,
    };
  }

  if (!aiResult.declared_food_match) {
    return {
      status: 'REJECTED',
      rejectionReason:
        aiResult.rejection_reason ||
        `Món trong ảnh (${aiResult.detected_food || 'khác'}) không khớp với món bạn khai báo (${declaredFoodName}).`,
      fraudSignals: signals,
    };
  }

  const hasAbuseSignals = signals.includes('MULTI_ACCOUNT_SAME_IP');
  if (
    hasAbuseSignals ||
    aiResult.image_quality !== 'clear' ||
    aiResult.confidence < securityConfig.aiConfidenceVerifiedMin
  ) {
    return {
      status: 'NEEDS_REVIEW',
      rejectionReason:
        aiResult.rejection_reason ||
        'Ảnh chưa đủ rõ hoặc cần kiểm tra thêm. Hệ thống chưa cộng điểm tự động.',
      fraudSignals: signals,
    };
  }

  return {
    status: 'VERIFIED',
    rejectionReason: '',
    fraudSignals: signals,
  };
}
