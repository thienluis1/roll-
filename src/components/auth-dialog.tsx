import { useState } from 'react';
import { KeyRound, LogIn, Mail, ShieldAlert, User, UserPlus } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { apiClient, type UserAccount } from '@/lib/api-client';
import type { Language } from '@/lib/i18n';

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
  googleOAuthConfigured: boolean;
  onAuthenticated: (user: UserAccount) => void;
}

type AuthTab = 'login' | 'register' | 'reset';

export function AuthDialog({
  open,
  onOpenChange,
  language,
  googleOAuthConfigured,
  onAuthenticated,
}: AuthDialogProps) {
  const [tab, setTab] = useState<AuthTab>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const vi = language === 'vi';

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setError('');
    setInfo('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (tab === 'register') {
        const res = await apiClient.register({ displayName, email, password });
        onAuthenticated(res.user);
        onOpenChange(false);
        setPassword('');
      } else if (tab === 'login') {
        const res = await apiClient.login({ email, password });
        onAuthenticated(res.user);
        onOpenChange(false);
        setPassword('');
      } else if (resetToken.trim()) {
        const res = await apiClient.resetPassword({ token: resetToken.trim(), newPassword });
        setInfo(res.message);
        setResetToken('');
        setNewPassword('');
      } else {
        const res = await apiClient.forgotPassword(email);
        setInfo(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : vi ? 'Có lỗi xảy ra.' : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="auth-dialog liquid-glass-heavy">
        <div className="sheet-grabber" aria-hidden="true" />
        <DialogTitle className="dialog-heading">
          {tab === 'register'
            ? vi ? 'Tạo tài khoản nhanh' : 'Quick Sign Up'
            : tab === 'reset'
              ? vi ? 'Khôi phục mật khẩu' : 'Reset Password'
              : vi ? 'Đăng nhập tài khoản' : 'Sign In'}
        </DialogTitle>
        <DialogDescription className="dialog-subcopy">
          {vi
            ? 'Lưu XP, cấp độ, lịch sử AI Food Scanner và bộ sưu tập món ăn.'
            : 'Sync XP, level, AI Food Scanner history and your dish collection.'}
        </DialogDescription>

        <div className="hub-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            className={`hub-tab ${tab === 'login' ? 'is-active' : ''}`}
            onClick={() => switchTab('login')}
          >
            <LogIn size={14} aria-hidden="true" />
            <span>{vi ? 'Đăng nhập' : 'Sign in'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            className={`hub-tab ${tab === 'register' ? 'is-active' : ''}`}
            onClick={() => switchTab('register')}
          >
            <UserPlus size={14} aria-hidden="true" />
            <span>{vi ? 'Đăng ký' : 'Sign up'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'reset'}
            className={`hub-tab ${tab === 'reset' ? 'is-active' : ''}`}
            onClick={() => switchTab('reset')}
          >
            <KeyRound size={14} aria-hidden="true" />
            <span>{vi ? 'Quên MK' : 'Reset'}</span>
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {tab === 'register' && (
            <label className="auth-field">
              <span>{vi ? 'Tên hiển thị' : 'Display name'}</span>
              <div className="auth-input-wrap">
                <User size={16} aria-hidden="true" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={vi ? 'VD: Minh Mậu A' : 'Your name'}
                  autoComplete="name"
                />
              </div>
            </label>
          )}

          {(tab !== 'reset' || !resetToken.trim()) && (
            <label className="auth-field">
              <span>
                {tab === 'login'
                  ? vi
                    ? 'Email hoặc tên đăng nhập'
                    : 'Email or username'
                  : 'Email'}
              </span>
              <div className="auth-input-wrap">
                <Mail size={16} aria-hidden="true" />
                <input
                  type={tab === 'login' ? 'text' : 'email'}
                  required={tab !== 'reset' || !resetToken.trim()}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tab === 'login' ? 'ban@example.com / admin' : 'ban@example.com'}
                  autoComplete={tab === 'login' ? 'username' : 'email'}
                />
              </div>
            </label>
          )}

          {tab !== 'reset' && (
            <label className="auth-field">
              <span>{vi ? 'Mật khẩu' : 'Password'}</span>
              <div className="auth-input-wrap">
                <KeyRound size={16} aria-hidden="true" />
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={vi ? 'Tối thiểu 8 ký tự' : 'At least 8 characters'}
                  autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
                />
              </div>
            </label>
          )}

          {tab === 'reset' && (
            <>
              <label className="auth-field">
                <span>{vi ? 'Mã khôi phục (nếu đã nhận được)' : 'Reset token (optional if requesting)'}</span>
                <div className="auth-input-wrap">
                  <KeyRound size={16} aria-hidden="true" />
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder={vi ? 'Để trống nếu muốn gửi mã mới' : 'Leave blank to request reset'}
                  />
                </div>
              </label>
              {resetToken.trim() && (
                <label className="auth-field">
                  <span>{vi ? 'Mật khẩu mới' : 'New password'}</span>
                  <div className="auth-input-wrap">
                    <KeyRound size={16} aria-hidden="true" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      maxLength={128}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={vi ? 'Tối thiểu 8 ký tự' : 'At least 8 characters'}
                      autoComplete="new-password"
                    />
                  </div>
                </label>
              )}
            </>
          )}

          {error && (
            <p className="auth-alert is-error" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {info && (
            <p className="auth-alert is-info" role="status">
              <span>{info}</span>
            </p>
          )}

          <button type="submit" className="spin auth-submit" disabled={busy}>
            {busy
              ? vi ? 'Đang xử lý...' : 'Working...'
              : tab === 'register'
                ? vi ? 'Tạo tài khoản' : 'Create account'
                : tab === 'reset'
                  ? resetToken.trim()
                    ? vi ? 'Đổi mật khẩu' : 'Update password'
                    : vi ? 'Gửi mã khôi phục' : 'Send reset code'
                  : vi ? 'Đăng nhập' : 'Sign in'}
          </button>

          {tab === 'login' && googleOAuthConfigured && (
            <a href="/api/auth/google" className="google-auth-btn">
              <span>{vi ? 'Tiếp tục với Google' : 'Continue with Google'}</span>
            </a>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
