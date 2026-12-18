import crypto from 'node:crypto';
import { ACHIEVEMENTS_CATALOG, levelFromXp } from './config.mjs';
import { normalizeDishKey } from './anti-fraud.mjs';

function startOfUtcDaySec(nowSec) {
  const d = new Date(nowSec * 1000);
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 1000);
}

export function applySubmissionAndRewardsTx({
  db,
  config,
  submissionId,
  userId,
  challengeId,
  declaredFoodName,
  declaredGroup,
  placeName,
  imageRelPath,
  imageMime,
  imageBytes,
  imageWidth,
  imageHeight,
  sha256,
  dhash,
  ipHash,
  aiResult,
  aiProvider,
  decision,
  duplicateSuspected,
  nowSec,
}) {
  // Single-use capture challenge guard INSIDE the atomic transaction
  const challengeUpdate = db
    .prepare(
      `UPDATE capture_challenges SET used_at = ?
       WHERE id = ? AND user_id = ? AND used_at IS NULL AND expires_at >= ?`
    )
    .run(nowSec, challengeId, userId, nowSec);

  if (challengeUpdate.changes === 0) {
    const err = new Error('Phiên chụp camera không hợp lệ, đã hết hạn hoặc đã được sử dụng.');
    err.code = 'INVALID_CAPTURE_CHALLENGE';
    err.status = 400;
    throw err;
  }

  db.prepare(
    `INSERT INTO submissions (
      id, user_id, challenge_id, declared_food_name, declared_group, place_name,
      image_rel_path, image_mime, image_bytes, image_width, image_height,
      sha256, dhash, ip_hash, verification_status,
      ai_is_food, ai_detected_food, ai_declared_match, ai_confidence, ai_image_quality,
      duplicate_suspected, fraud_signals_json, rejection_reason, ai_provider, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    submissionId,
    userId,
    challengeId,
    declaredFoodName,
    declaredGroup,
    placeName,
    imageRelPath,
    imageMime,
    imageBytes,
    imageWidth,
    imageHeight,
    sha256,
    dhash,
    ipHash,
    decision.status,
    aiResult.is_food ? 1 : 0,
    aiResult.detected_food,
    aiResult.declared_food_match ? 1 : 0,
    aiResult.confidence,
    aiResult.image_quality,
    duplicateSuspected ? 1 : 0,
    JSON.stringify(decision.fraudSignals),
    decision.rejectionReason,
    aiProvider,
    nowSec
  );

  const ledgerId = crypto.randomUUID();
  const unlockedAchievements = [];

  if (decision.status === 'NEEDS_REVIEW') {
    db.prepare(
      `INSERT INTO reward_ledger (id, user_id, submission_id, xp_delta, points_delta, status, reason, created_at)
       VALUES (?, ?, ?, 0, 0, 'PENDING_REVIEW', ?, ?)`
    ).run(ledgerId, userId, submissionId, decision.rejectionReason || 'Chờ kiểm tra thủ công.', nowSec);
    const userRow = db.prepare('SELECT xp, level, reward_points FROM users WHERE id = ?').get(userId);
    return {
      rewardGranted: false,
      xpGranted: 0,
      pointsGranted: 0,
      ledgerStatus: 'PENDING_REVIEW',
      ledgerReason: decision.rejectionReason || 'Chờ kiểm tra thủ công.',
      unlockedAchievements,
      isNewDish: false,
      userStats: userRow,
    };
  }

  if (decision.status !== 'VERIFIED') {
    db.prepare(
      `INSERT INTO reward_ledger (id, user_id, submission_id, xp_delta, points_delta, status, reason, created_at)
       VALUES (?, ?, ?, 0, 0, 'DENIED', ?, ?)`
    ).run(ledgerId, userId, submissionId, decision.rejectionReason || 'Xác minh thất bại.', nowSec);
    const userRow = db.prepare('SELECT xp, level, reward_points FROM users WHERE id = ?').get(userId);
    return {
      rewardGranted: false,
      xpGranted: 0,
      pointsGranted: 0,
      ledgerStatus: 'DENIED',
      ledgerReason: decision.rejectionReason || 'Xác minh thất bại.',
      unlockedAchievements,
      isNewDish: false,
      userStats: userRow,
    };
  }

  // Update Food Collection on VERIFIED
  const dishKey = normalizeDishKey(declaredFoodName) || `dish_${submissionId.slice(0, 8)}`;
  const existingDish = db
    .prepare('SELECT dish_key, verified_count FROM user_food_collection WHERE user_id = ? AND dish_key = ?')
    .get(userId, dishKey);

  const isNewDish = !existingDish;
  if (existingDish) {
    db.prepare(
      `UPDATE user_food_collection
       SET verified_count = verified_count + 1,
           place_name = CASE WHEN ? != '' THEN ? ELSE place_name END,
           last_verified_at = ?
       WHERE user_id = ? AND dish_key = ?`
    ).run(placeName, placeName, nowSec, userId, dishKey);
  } else {
    db.prepare(
      `INSERT INTO user_food_collection (user_id, dish_key, dish_name, dish_group, place_name, verified_count, first_verified_at, last_verified_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(userId, dishKey, declaredFoodName, declaredGroup, placeName, nowSec, nowSec);
  }

  // Check configurable daily reward cap
  const dayStart = startOfUtcDaySec(nowSec);
  const dailyGranted = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM reward_ledger
       WHERE user_id = ? AND status = 'GRANTED' AND created_at >= ?`
    )
    .get(userId, dayStart).cnt;

  if (dailyGranted >= config.rewards.dailyCap) {
    const capReason = `Xác minh thành công nhưng đã đạt giới hạn ${config.rewards.dailyCap} lượt nhận thưởng/ngày.`;
    db.prepare(
      `INSERT INTO reward_ledger (id, user_id, submission_id, xp_delta, points_delta, status, reason, created_at)
       VALUES (?, ?, ?, 0, 0, 'DENIED', ?, ?)`
    ).run(ledgerId, userId, submissionId, capReason, nowSec);
    const userRow = db.prepare('SELECT xp, level, reward_points FROM users WHERE id = ?').get(userId);
    return {
      rewardGranted: false,
      xpGranted: 0,
      pointsGranted: 0,
      ledgerStatus: 'DENIED',
      ledgerReason: capReason,
      unlockedAchievements,
      isNewDish,
      userStats: userRow,
    };
  }

  let xpDelta = config.rewards.baseXp + (isNewDish ? config.rewards.newDishBonusXp : 0);
  let pointsDelta = config.rewards.basePoints + (isNewDish ? config.rewards.newDishBonusPoints : 0);

  // Evaluate achievements
  const stats = {
    dishCount: db.prepare('SELECT COUNT(*) AS cnt FROM user_food_collection WHERE user_id = ?').get(userId).cnt,
    groupCount: db.prepare('SELECT COUNT(DISTINCT dish_group) AS cnt FROM user_food_collection WHERE user_id = ?').get(userId).cnt,
    placeCount: db.prepare("SELECT COUNT(DISTINCT place_name) AS cnt FROM user_food_collection WHERE user_id = ? AND place_name != ''").get(userId).cnt,
  };
  const currentUser = db.prepare('SELECT xp, level, reward_points FROM users WHERE id = ?').get(userId);
  const existingAch = new Set(
    db.prepare('SELECT achievement_id FROM user_achievements WHERE user_id = ?').all(userId).map((r) => r.achievement_id)
  );

  const earnAchievement = (achId) => {
    if (existingAch.has(achId)) return;
    const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achId);
    if (!def) return;
    db.prepare('INSERT INTO user_achievements (user_id, achievement_id, unlocked_at) VALUES (?, ?, ?)').run(userId, achId, nowSec);
    existingAch.add(achId);
    xpDelta += def.bonusXp;
    pointsDelta += def.bonusPoints;
    unlockedAchievements.push(def);
  };

  if (stats.dishCount >= 1) earnAchievement('first_scan');
  if (stats.dishCount >= 5) earnAchievement('dish_collector_5');
  if (stats.groupCount >= 4) earnAchievement('group_explorer_4');
  if (stats.placeCount >= 3) earnAchievement('place_explorer_3');

  let projectedXp = currentUser.xp + xpDelta;
  let nextLevel = levelFromXp(projectedXp);
  if (nextLevel >= 3) {
    earnAchievement('level_3_foodie');
    projectedXp = currentUser.xp + xpDelta;
    nextLevel = levelFromXp(projectedXp);
  }

  const nextPoints = currentUser.reward_points + pointsDelta;
  db.prepare('UPDATE users SET xp = ?, level = ?, reward_points = ?, updated_at = ? WHERE id = ?').run(
    projectedXp,
    nextLevel,
    nextPoints,
    nowSec,
    userId
  );

  const reason = isNewDish
    ? `Xác minh món mới "${declaredFoodName}" thành công.`
    : `Xác minh món "${declaredFoodName}" thành công.`;
  db.prepare(
    `INSERT INTO reward_ledger (id, user_id, submission_id, xp_delta, points_delta, status, reason, created_at)
     VALUES (?, ?, ?, ?, ?, 'GRANTED', ?, ?)`
  ).run(ledgerId, userId, submissionId, xpDelta, pointsDelta, reason, nowSec);

  return {
    rewardGranted: true,
    xpGranted: xpDelta,
    pointsGranted: pointsDelta,
    ledgerStatus: 'GRANTED',
    ledgerReason: reason,
    unlockedAchievements,
    isNewDish,
    userStats: { xp: projectedXp, level: nextLevel, reward_points: nextPoints },
  };
}
