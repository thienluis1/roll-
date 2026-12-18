import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChefHat,
  Clock,
  Coins,
  Crown,
  Fish,
  Flame,
  History,
  Leaf,
  LogOut,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  User,
  Utensils,
  XCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  apiClient,
  type CollectionPayload,
  type SubmissionRecord,
  type UserAccount,
} from '@/lib/api-client';
import type { Language } from '@/lib/i18n';
import { topTasteBranch, totalTastePoints, type TasteProfile } from '@/lib/taste-profile';

export const AVATAR_CHOICES = [
  { id: 'bowl', label: 'Mậu A Bowl', Icon: Utensils },
  { id: 'chef', label: 'Chef', Icon: ChefHat },
  { id: 'flame', label: 'Grill Master', Icon: Flame },
  { id: 'fish', label: 'River Fish', Icon: Fish },
  { id: 'leaf', label: 'Green Fresh', Icon: Leaf },
  { id: 'crown', label: 'VIP Legend', Icon: Crown },
] as const;

export function AccountAvatar({ avatarId, size = 18 }: { avatarId?: string; size?: number }) {
  const found = AVATAR_CHOICES.find((a) => a.id === avatarId) ?? AVATAR_CHOICES[0];
  const Icon = found.Icon;
  return <Icon size={size} aria-hidden="true" />;
}

interface AccountHubDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserAccount;
  tasteProfile: TasteProfile;
  language: Language;
  initialTab?: 'profile' | 'history' | 'collection' | 'ledger' | 'admin';
  onUserChange: (next: UserAccount | null) => void;
  onOpenScanner: () => void;
}

export function AccountHubDialog({
  open,
  onOpenChange,
  user,
  tasteProfile,
  language,
  initialTab = 'profile',
  onUserChange,
  onOpenScanner,
}: AccountHubDialogProps) {
  const [tab, setTab] = useState<'profile' | 'history' | 'collection' | 'ledger' | 'admin'>(initialTab);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [collectionData, setCollectionData] = useState<CollectionPayload | null>(null);
  const [adminOverview, setAdminOverview] = useState<Awaited<ReturnType<typeof apiClient.adminGetOverview>> | null>(null);
  const [adminBusyId, setAdminBusyId] = useState('');
  const [loading, setLoading] = useState(false);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [savingProfile, setSavingProfile] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const vi = language === 'vi';

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDisplayName(user.displayName);
  }, [user.displayName]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      apiClient.getSubmissions(),
      apiClient.getCollection(),
      user.role === 'admin' ? apiClient.adminGetOverview() : Promise.resolve(null),
    ])
      .then(([subRes, colRes, admRes]) => {
        if (!active) return;
        setSubmissions(subRes.submissions);
        setCollectionData(colRes);
        if (admRes) setAdminOverview(admRes);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, user.xp, user.role]);

  const refreshAdmin = async () => {
    if (user.role !== 'admin') return;
    const adm = await apiClient.adminGetOverview();
    setAdminOverview(adm);
  };

  const handleAdminManageUser = async (
    userId: string,
    payload: { action: 'toggle_status' | 'set_role' | 'grant_xp'; role?: 'user' | 'admin'; xpDelta?: number; pointsDelta?: number },
  ) => {
    setAdminBusyId(userId);
    setError('');
    setMessage('');
    try {
      const res = await apiClient.adminManageUser(userId, payload);
      onUserChange(res.self);
      await refreshAdmin();
      setMessage(vi ? 'Đã cập nhật quyền / tài khoản.' : 'Account updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin action failed');
    } finally {
      setAdminBusyId('');
    }
  };

  const handleAdminReview = async (subId: string, decision: 'APPROVE' | 'REJECT') => {
    setAdminBusyId(subId);
    setError('');
    setMessage('');
    try {
      await apiClient.adminReviewSubmission(subId, decision);
      await refreshAdmin();
      setMessage(
        decision === 'APPROVE'
          ? vi ? 'Đã duyệt bài quét AI và cộng XP.' : 'Submission approved.'
          : vi ? 'Đã từ chối bài quét AI.' : 'Submission rejected.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setAdminBusyId('');
    }
  };

  const topTaste = topTasteBranch(tasteProfile);
  const totalPts = totalTastePoints(tasteProfile);
  const levelSpan = Math.max(1, user.nextLevelXp - user.currentLevelXp);
  const levelProgress = Math.min(100, Math.max(0, ((user.xp - user.currentLevelXp) / levelSpan) * 100));

  const handleSaveProfile = async (avatarId?: string) => {
    setSavingProfile(true);
    setError('');
    setMessage('');
    try {
      const res = await apiClient.updateProfile({
        displayName: displayName.trim() || user.displayName,
        avatarId: avatarId ?? user.avatarId,
      });
      onUserChange(res.user);
      setMessage(vi ? 'Đã cập nhật hồ sơ.' : 'Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    try {
      await apiClient.deleteSubmission(id);
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  const handleLogout = async () => {
    await apiClient.logout().catch(() => {});
    onUserChange(null);
    onOpenChange(false);
  };

  const handleDeleteAccount = async () => {
    setError('');
    try {
      await apiClient.deleteAccount(deletePassword);
      setDeletePassword('');
      setConfirmDelete(false);
      onUserChange(null);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cannot delete account');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="hub-dialog liquid-glass-heavy">
        <div className="sheet-grabber" aria-hidden="true" />
        <DialogTitle className="dialog-heading">
          {vi ? 'Tài khoản & Thẻ Thành Tích' : 'Account & Rewards Hub'}
        </DialogTitle>
        <DialogDescription className="dialog-subcopy">
          @{user.username} · {user.email}
        </DialogDescription>

        <div className="hub-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            className={`hub-tab ${tab === 'profile' ? 'is-active' : ''}`}
            onClick={() => setTab('profile')}
          >
            <User size={14} aria-hidden="true" />
            <span>{vi ? 'Hồ sơ' : 'Profile'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={`hub-tab ${tab === 'history' ? 'is-active' : ''}`}
            onClick={() => setTab('history')}
          >
            <History size={14} aria-hidden="true" />
            <span>{vi ? 'Lịch sử' : 'History'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'collection'}
            className={`hub-tab ${tab === 'collection' ? 'is-active' : ''}`}
            onClick={() => setTab('collection')}
          >
            <Trophy size={14} aria-hidden="true" />
            <span>{vi ? 'Bộ sưu tập' : 'Collection'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ledger'}
            className={`hub-tab ${tab === 'ledger' ? 'is-active' : ''}`}
            onClick={() => setTab('ledger')}
          >
            <Coins size={14} aria-hidden="true" />
            <span>{vi ? 'Sổ điểm' : 'Ledger'}</span>
          </button>
          {user.role === 'admin' && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'admin'}
              className={`hub-tab ${tab === 'admin' ? 'is-active' : ''}`}
              onClick={() => setTab('admin')}
            >
              <ShieldCheck size={14} className="text-amber-300" aria-hidden="true" />
              <span>{vi ? 'Quản trị' : 'Admin'}</span>
            </button>
          )}
        </div>

        {error && (
          <p className="auth-alert is-error" role="alert">
            <ShieldAlert size={15} aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
        {message && (
          <p className="auth-alert is-info" role="status">
            <span>{message}</span>
          </p>
        )}

        {tab === 'profile' && (
          <div className="hub-panel">
            <div className="profile-hero-card">
              <div className="profile-avatar-badge">
                <AccountAvatar avatarId={user.avatarId} size={28} />
              </div>
              <div className="profile-stats-col">
                <div className="profile-title-row">
                  <strong>{user.displayName}</strong>
                  <span className="level-pill">Lv.{user.level}</span>
                  {user.role === 'admin' && (
                    <span className="rounded-full border border-amber-400/45 bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-amber-200">
                      ADMIN
                    </span>
                  )}
                </div>
                <div className="xp-bar-track" aria-label={`XP ${user.xp}`}>
                  <div className="xp-bar-fill" style={{ width: `${levelProgress}%` }} />
                </div>
                <div className="profile-metrics-row">
                  <span>
                    <Sparkles size={13} aria-hidden="true" /> {user.xp} XP
                  </span>
                  <span>
                    <Coins size={13} aria-hidden="true" /> {user.rewardPoints} {vi ? 'điểm' : 'pts'}
                  </span>
                  <span>
                    {vi ? `Hôm nay: ${user.dailyRewardsUsed}/${user.dailyRewardCap}` : `Today: ${user.dailyRewardsUsed}/${user.dailyRewardCap}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="taste-chip-box">
              <span>
                <ChefHat size={14} aria-hidden="true" />
                {topTaste
                  ? vi
                    ? `Khẩu vị nổi bật: ${topTaste.nameVi} (${totalPts}đ)`
                    : `Top taste: ${topTaste.nameEn} (${totalPts} pts)`
                  : vi
                    ? 'Chưa thiết lập điểm khẩu vị cá nhân'
                    : 'Taste profile not customized yet'}
              </span>
              <button
                type="button"
                className="ghost-pill-btn"
                onClick={() => {
                  onOpenChange(false);
                  onOpenScanner();
                }}
              >
                {vi ? 'Quét món +XP' : 'AI Scan +XP'}
              </button>
            </div>

            <div className="profile-edit-section">
              <span className="section-mini-label">{vi ? 'Chọn biểu tượng' : 'Avatar icon'}</span>
              <div className="avatar-picker">
                {AVATAR_CHOICES.map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    className={`avatar-choice ${user.avatarId === id ? 'is-active' : ''}`}
                    disabled={savingProfile}
                    onClick={() => handleSaveProfile(id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div className="name-edit-row">
                <input
                  type="text"
                  value={displayName}
                  maxLength={40}
                  onChange={(e) => setDisplayName(e.target.value)}
                  aria-label={vi ? 'Tên hiển thị' : 'Display name'}
                />
                <button
                  type="button"
                  className="ghost-pill-btn"
                  disabled={savingProfile}
                  onClick={() => handleSaveProfile()}
                >
                  {vi ? 'Lưu tên' : 'Save'}
                </button>
              </div>
            </div>

            <div className="profile-actions-footer">
              <button type="button" className="ghost-pill-btn" onClick={handleLogout}>
                <LogOut size={15} aria-hidden="true" />
                <span>{vi ? 'Đăng xuất' : 'Sign out'}</span>
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  className="danger-pill-btn"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>{vi ? 'Xóa tài khoản' : 'Delete account'}</span>
                </button>
              ) : (
                <div className="delete-confirm-box">
                  <p>
                    <AlertTriangle size={14} aria-hidden="true" />
                    {vi
                      ? 'Sẽ xóa vĩnh viễn tài khoản, XP và toàn bộ ảnh đã gửi.'
                      : 'Permanently deletes your account, XP and all submitted images.'}
                  </p>
                  {user.hasPassword && (
                    <input
                      type="password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder={vi ? 'Nhập mật khẩu để xác nhận' : 'Confirm password'}
                    />
                  )}
                  <div className="delete-confirm-btns">
                    <button type="button" className="ghost-pill-btn" onClick={() => setConfirmDelete(false)}>
                      {vi ? 'Hủy' : 'Cancel'}
                    </button>
                    <button type="button" className="danger-pill-btn" onClick={handleDeleteAccount}>
                      {vi ? 'Xác nhận xóa' : 'Confirm delete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div className="hub-panel">
            {loading && <p className="hub-muted">{vi ? 'Đang tải...' : 'Loading...'}</p>}
            {!loading && submissions.length === 0 && (
              <p className="hub-muted">
                {vi
                  ? 'Chưa có ảnh xác minh nào. Hãy mở AI Food Scanner để quét bữa ăn đầu tiên!'
                  : 'No verifications yet. Open AI Food Scanner to scan your first meal!'}
              </p>
            )}
            <div className="submission-list">
              {submissions.map((sub) => (
                <div key={sub.id} className="submission-row">
                  <img
                    src={`/api/submissions/${encodeURIComponent(sub.id)}/image`}
                    alt={sub.declaredFoodName}
                    loading="lazy"
                    className="submission-thumb"
                  />
                  <div className="submission-info">
                    <div className="submission-top">
                      <strong>{sub.declaredFoodName}</strong>
                      <span
                        className={`status-pill is-${sub.verificationStatus.toLowerCase()}`}
                      >
                        {sub.verificationStatus === 'VERIFIED' && <CheckCircle2 size={12} aria-hidden="true" />}
                        {sub.verificationStatus === 'REJECTED' && <XCircle size={12} aria-hidden="true" />}
                        {sub.verificationStatus === 'NEEDS_REVIEW' && <Clock size={12} aria-hidden="true" />}
                        <span>{sub.verificationStatus}</span>
                      </span>
                    </div>
                    <div className="submission-meta">
                      <span>
                        {vi ? 'AI nhận:' : 'AI:'} {sub.aiDetectedFood || '—'} ({Math.round(sub.aiConfidence * 100)}%)
                      </span>
                      {sub.xpDelta > 0 && (
                        <span className="xp-gain-tag">
                          +{sub.xpDelta} XP · +{sub.pointsDelta} {vi ? 'điểm' : 'pts'}
                        </span>
                      )}
                    </div>
                    {sub.rejectionReason && <p className="submission-reason">{sub.rejectionReason}</p>}
                  </div>
                  <button
                    type="button"
                    className="icon-delete-btn"
                    aria-label={vi ? 'Xóa ảnh xác minh' : 'Delete submission'}
                    onClick={() => handleDeleteSubmission(sub.id)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'collection' && collectionData && (
          <div className="hub-panel">
            <h3 className="section-mini-label">
              <Award size={14} aria-hidden="true" /> {vi ? 'Thành tích' : 'Achievements'} (
              {collectionData.achievements.length}/{collectionData.achievementsCatalog.length})
            </h3>
            <div className="achievements-grid">
              {collectionData.achievementsCatalog.map((ach) => {
                const earned = collectionData.achievements.some((u) => u.achievement_id === ach.id);
                return (
                  <div key={ach.id} className={`achievement-card ${earned ? 'is-earned' : ''}`}>
                    <strong>{vi ? ach.titleVi : ach.titleEn}</strong>
                    <p>{vi ? ach.descVi : ach.descEn}</p>
                    <span className="ach-bonus">
                      +{ach.bonusXp} XP · +{ach.bonusPoints} {vi ? 'điểm' : 'pts'}
                    </span>
                  </div>
                );
              })}
            </div>

            <h3 className="section-mini-label" style={{ marginTop: 14 }}>
              <Trophy size={14} aria-hidden="true" /> {vi ? 'Món ăn đã mở khóa' : 'Verified Food Collection'} (
              {collectionData.collection.length})
            </h3>
            {collectionData.collection.length === 0 ? (
              <p className="hub-muted">
                {vi ? 'Chưa có món ăn nào trong bộ sưu tập.' : 'No verified dishes collected yet.'}
              </p>
            ) : (
              <div className="collection-grid">
                {collectionData.collection.map((item) => (
                  <div key={item.dish_key} className="collection-chip">
                    <strong>{item.dish_name}</strong>
                    <span>
                      ×{item.verified_count} {item.place_name ? `· ${item.place_name}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'ledger' && collectionData && (
          <div className="hub-panel">
            {collectionData.ledger.length === 0 ? (
              <p className="hub-muted">{vi ? 'Chưa có giao dịch điểm thưởng.' : 'No reward transactions yet.'}</p>
            ) : (
              <div className="ledger-list">
                {collectionData.ledger.map((row) => (
                  <div key={row.id} className="ledger-row">
                    <div>
                      <strong>{row.reason}</strong>
                      <span className="ledger-date">
                        {new Date(row.created_at * 1000).toLocaleString(vi ? 'vi-VN' : 'en-US')}
                      </span>
                    </div>
                    <div className={`ledger-amount status-${row.status.toLowerCase()}`}>
                      {row.xp_delta > 0 ? `+${row.xp_delta} XP / +${row.points_delta}` : row.status}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'admin' && user.role === 'admin' && (
          <div className="hub-panel flex max-h-[56vh] flex-col gap-3 overflow-y-auto pr-1">
            {adminOverview ? (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-slate-900/60 p-2.5 text-center">
                    <div className="text-[11px] text-slate-400">{vi ? 'Tài khoản' : 'Users'}</div>
                    <div className="text-lg font-extrabold text-white">{adminOverview.stats.totalUsers}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-900/60 p-2.5 text-center">
                    <div className="text-[11px] text-slate-400">{vi ? 'Quản trị viên' : 'Admins'}</div>
                    <div className="text-lg font-extrabold text-amber-300">{adminOverview.stats.adminCount}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-900/60 p-2.5 text-center">
                    <div className="text-[11px] text-slate-400">{vi ? 'Lượt Quét AI' : 'AI Scans'}</div>
                    <div className="text-lg font-extrabold text-sky-300">{adminOverview.stats.totalSubmissions}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-900/60 p-2.5 text-center">
                    <div className="text-[11px] text-slate-400">{vi ? 'Chờ duyệt' : 'Pending'}</div>
                    <div className="text-lg font-extrabold text-rose-300">{adminOverview.stats.pendingReviewCount}</div>
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    {vi ? 'Quản lý người dùng & quyền hạn' : 'User & Role Management'}
                  </h4>
                  <div className="flex flex-col gap-2">
                    {adminOverview.users.map((u) => {
                      const isSelf = u.id === user.id;
                      const busy = adminBusyId === u.id;
                      return (
                        <div
                          key={u.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-white">
                              <span>{u.displayName}</span>
                              <span className="text-slate-400">@{u.username}</span>
                              {u.role === 'admin' && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                                  ADMIN
                                </span>
                              )}
                              {u.status !== 'active' && (
                                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">
                                  {vi ? 'ĐÃ KHÓA' : 'LOCKED'}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Lv.{u.level} · {u.xp} XP · {u.rewardPoints} pts
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleAdminManageUser(u.id, { action: 'grant_xp', xpDelta: 100, pointsDelta: 50 })
                              }
                              className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                            >
                              +100 XP
                            </button>
                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleAdminManageUser(u.id, {
                                      action: 'set_role',
                                      role: u.role === 'admin' ? 'user' : 'admin',
                                    })
                                  }
                                  className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                                >
                                  {u.role === 'admin'
                                    ? vi ? 'Hạ User' : 'Make User'
                                    : vi ? 'Cấp Admin' : 'Make Admin'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleAdminManageUser(u.id, { action: 'toggle_status' })}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                                >
                                  {u.status === 'active' ? <Lock size={11} /> : <Unlock size={11} />}
                                  <span>{u.status === 'active' ? (vi ? 'Khóa' : 'Lock') : (vi ? 'Mở khóa' : 'Unlock')}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                    {vi ? 'Duyệt bài Quét AI' : 'AI Scan Moderation'}
                  </h4>
                  {adminOverview.submissions.length === 0 ? (
                    <p className="hub-muted">{vi ? 'Chưa có lượt Quét AI nào.' : 'No AI scans yet.'}</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {adminOverview.submissions.map((s) => (
                        <div
                          key={s.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">
                              {s.declaredFoodName}{' '}
                              <span className="font-normal text-slate-400">
                                ({s.username} · {s.verificationStatus})
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {s.placeName || (vi ? 'Không rõ quán' : 'No place')} · AI {Math.round(s.aiConfidence * 100)}%
                            </div>
                          </div>
                          {s.verificationStatus === 'NEEDS_REVIEW' && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={adminBusyId === s.id}
                                onClick={() => handleAdminReview(s.id, 'APPROVE')}
                                className="rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                              >
                                {vi ? 'Duyệt' : 'Approve'}
                              </button>
                              <button
                                type="button"
                                disabled={adminBusyId === s.id}
                                onClick={() => handleAdminReview(s.id, 'REJECT')}
                                className="rounded-lg border border-rose-400/40 bg-rose-500/20 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30"
                              >
                                {vi ? 'Từ chối' : 'Reject'}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <p className="hub-muted">{vi ? 'Đang tải bảng quản trị…' : 'Loading admin console…'}</p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
