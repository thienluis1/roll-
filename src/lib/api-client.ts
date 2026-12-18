import { handleStaticApiFallback } from './static-auth-fallback';

export interface PublicServerConfig {
  aiConfigured: boolean;
  aiProvider: string;
  aiModel: string;
  googleOAuthConfigured: boolean;
  smtpConfigured: boolean;
  rewards: {
    baseXp: number;
    basePoints: number;
    newDishBonusXp: number;
    newDishBonusPoints: number;
    dailyCap: number;
  };
  foodGroups: Array<{ id: string; labelVi: string; labelEn: string }>;
  achievementsCatalog: AchievementDef[];
}

export interface AchievementDef {
  id: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  bonusXp: number;
  bonusPoints: number;
}

export interface UserAccount {
  id: string;
  email: string;
  displayName: string;
  username: string;
  avatarId: string;
  role?: 'user' | 'admin';
  status?: string;
  hasPassword: boolean;
  xp: number;
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  rewardPoints: number;
  tasteProfile: Record<string, unknown>;
  dailyRewardsUsed: number;
  dailyRewardCap: number;
  createdAt: number;
}

export interface SubmissionRecord {
  id: string;
  declaredFoodName: string;
  declaredGroup: string;
  placeName: string;
  verificationStatus: 'VERIFIED' | 'REJECTED' | 'NEEDS_REVIEW';
  aiIsFood: boolean;
  aiDetectedFood: string;
  aiDeclaredMatch: boolean;
  aiConfidence: number;
  aiImageQuality: string;
  duplicateSuspected: boolean;
  fraudSignals: string[];
  rejectionReason: string;
  xpDelta: number;
  pointsDelta: number;
  rewardStatus: 'GRANTED' | 'DENIED' | 'PENDING_REVIEW';
  rewardReason: string;
  createdAt: number;
}

export interface VerifySubmissionResponse {
  submission: {
    id: string;
    declaredFoodName: string;
    declaredGroup: string;
    placeName: string;
    is_food: boolean;
    detected_food: string;
    declared_food_match: boolean;
    confidence: number;
    image_quality: string;
    duplicate_suspected: boolean;
    fraud_signals: string[];
    verification_status: 'VERIFIED' | 'REJECTED' | 'NEEDS_REVIEW';
    rejection_reason: string;
  };
  reward: {
    rewardGranted: boolean;
    xpGranted: number;
    pointsGranted: number;
    ledgerStatus: 'GRANTED' | 'DENIED' | 'PENDING_REVIEW';
    ledgerReason: string;
    unlockedAchievements: AchievementDef[];
    isNewDish: boolean;
  };
  user: UserAccount;
}

export interface CollectionPayload {
  collection: Array<{
    dish_key: string;
    dish_name: string;
    dish_group: string;
    place_name: string;
    verified_count: number;
    first_verified_at: number;
    last_verified_at: number;
  }>;
  achievements: Array<{ achievement_id: string; unlocked_at: number }>;
  achievementsCatalog: AchievementDef[];
  ledger: Array<{
    id: string;
    submission_id: string | null;
    xp_delta: number;
    points_delta: number;
    status: string;
    reason: string;
    created_at: number;
  }>;
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...init });
  if (res.status === 404 && url.startsWith('/api/')) {
    const handled = await handleStaticApiFallback<T>(url, init);
    if (handled !== null) return handled;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallbackMsg =
      res.status === 404
        ? 'Tính năng Quét AI cần máy chủ backend (chưa bật trên bản web tĩnh này).'
        : `Request failed (${res.status})`;
    const err = new Error(data.error || fallbackMsg) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data as T;
}

export const apiClient = {
  getPublicConfig: () => apiFetch<PublicServerConfig>('/api/config/public'),
  getMe: () => apiFetch<{ user: UserAccount }>('/api/me'),
  register: (payload: { displayName: string; email: string; password: string }) =>
    apiFetch<{ user: UserAccount }>('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiFetch<{ user: UserAccount }>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  forgotPassword: (email: string) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiFetch<{ ok: boolean; message: string }>('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  updateProfile: (payload: { displayName?: string; avatarId?: string }) =>
    apiFetch<{ user: UserAccount }>('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  syncTasteProfile: (tasteProfile: unknown) =>
    apiFetch<{ user: UserAccount }>('/api/me/taste', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tasteProfile }),
    }),
  deleteAccount: (password: string) =>
    apiFetch<{ ok: boolean }>('/api/me', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  getCollection: () => apiFetch<CollectionPayload>('/api/collection'),
  getSubmissions: () => apiFetch<{ submissions: SubmissionRecord[] }>('/api/submissions'),
  deleteSubmission: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/submissions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createScannerChallenge: () =>
    apiFetch<{ challengeId: string; nonce: string; expiresAt: number }>('/api/scanner/challenge', {
      method: 'POST',
    }),
  submitFoodVerification: (formData: FormData) =>
    apiFetch<VerifySubmissionResponse>('/api/submissions', {
      method: 'POST',
      body: formData,
    }),
  adminGetOverview: () =>
    apiFetch<{
      stats: {
        totalUsers: number;
        adminCount: number;
        totalSubmissions: number;
        pendingReviewCount: number;
        totalXp: number;
      };
      users: Array<{
        id: string;
        username: string;
        displayName: string;
        email: string;
        role: 'user' | 'admin';
        status: string;
        level: number;
        xp: number;
        rewardPoints: number;
        createdAt: number;
      }>;
      submissions: Array<{
        id: string;
        userId: string;
        username: string;
        displayName: string;
        declaredFoodName: string;
        declaredGroup: string;
        placeName: string;
        verificationStatus: 'VERIFIED' | 'REJECTED' | 'NEEDS_REVIEW';
        aiConfidence: number;
        createdAt: number;
      }>;
    }>('/api/admin/overview'),
  adminManageUser: (
    userId: string,
    payload: { action: 'toggle_status' | 'set_role' | 'grant_xp'; role?: 'user' | 'admin'; xpDelta?: number; pointsDelta?: number },
  ) =>
    apiFetch<{ targetUser: Record<string, unknown>; self: UserAccount }>(
      `/api/admin/users/${encodeURIComponent(userId)}/manage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    ),
  adminReviewSubmission: (submissionId: string, decision: 'APPROVE' | 'REJECT') =>
    apiFetch<{ ok: boolean; id: string; decision: string }>(
      `/api/admin/submissions/${encodeURIComponent(submissionId)}/review`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      },
    ),
};
