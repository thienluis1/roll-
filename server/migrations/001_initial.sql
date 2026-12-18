-- Initial v2.0 schema for Trưa Nay Ăn Gì — Simple Accounts & AI Food Verification
-- Equivalency note: In Supabase/PostgreSQL deployments, enable RLS on every table with
-- `auth.uid() = user_id` (and server-only service_role writes on reward_ledger, submissions, achievements).

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  display_name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  avatar_id TEXT NOT NULL DEFAULT 'bowl',
  password_hash TEXT,
  google_sub TEXT UNIQUE,
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  reward_points INTEGER NOT NULL DEFAULT 0 CHECK (reward_points >= 0),
  taste_profile_json TEXT NOT NULL DEFAULT '{}',
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  user_agent TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS capture_challenges (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nonce TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenge_id TEXT REFERENCES capture_challenges(id) ON DELETE SET NULL,
  declared_food_name TEXT NOT NULL,
  declared_group TEXT NOT NULL,
  place_name TEXT NOT NULL DEFAULT '',
  image_rel_path TEXT NOT NULL,
  image_mime TEXT NOT NULL,
  image_bytes INTEGER NOT NULL,
  image_width INTEGER NOT NULL,
  image_height INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  dhash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('VERIFIED', 'REJECTED', 'NEEDS_REVIEW')),
  ai_is_food INTEGER NOT NULL DEFAULT 0,
  ai_detected_food TEXT NOT NULL DEFAULT '',
  ai_declared_match INTEGER NOT NULL DEFAULT 0,
  ai_confidence REAL NOT NULL DEFAULT 0,
  ai_image_quality TEXT NOT NULL DEFAULT '',
  duplicate_suspected INTEGER NOT NULL DEFAULT 0,
  fraud_signals_json TEXT NOT NULL DEFAULT '[]',
  rejection_reason TEXT NOT NULL DEFAULT '',
  ai_provider TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reward_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  submission_id TEXT UNIQUE REFERENCES submissions(id) ON DELETE SET NULL,
  xp_delta INTEGER NOT NULL,
  points_delta INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('GRANTED', 'DENIED', 'PENDING_REVIEW')),
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_food_collection (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dish_key TEXT NOT NULL,
  dish_name TEXT NOT NULL,
  dish_group TEXT NOT NULL,
  place_name TEXT NOT NULL DEFAULT '',
  verified_count INTEGER NOT NULL DEFAULT 1,
  first_verified_at INTEGER NOT NULL,
  last_verified_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, dish_key)
);

CREATE TABLE IF NOT EXISTS user_achievements (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_sha256 ON submissions(sha256);
CREATE INDEX IF NOT EXISTS idx_submissions_dhash ON submissions(dhash);
CREATE INDEX IF NOT EXISTS idx_submissions_user_time ON submissions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_ip_time ON submissions(ip_hash, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_ledger_user_time ON reward_ledger(user_id, created_at DESC);
