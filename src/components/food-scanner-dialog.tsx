import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Coins,
  RefreshCw,
  RotateCcw,
  ScanLine,
  ShieldAlert,
  Sparkles,
  SwitchCamera,
  Trophy,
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
  type PublicServerConfig,
  type UserAccount,
  type VerifySubmissionResponse,
} from '@/lib/api-client';
import type { Food } from '@/lib/foods';
import { foodName, type Language } from '@/lib/i18n';
import { mauAPlaces } from '@/lib/places';

type ScannerStep = 'camera' | 'preview' | 'analyzing' | 'result';

interface FoodScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  foods: Food[];
  language: Language;
  serverConfig: PublicServerConfig | null;
  user: UserAccount | null;
  initialDishName?: string;
  onRequireAuth: () => void;
  onUserUpdated: (user: UserAccount) => void;
}

const DEFAULT_GROUPS = [
  { id: 'com', labelVi: 'Cơm & xôi', labelEn: 'Rice & sticky rice' },
  { id: 'pho-bun', labelVi: 'Phở, bún & mì', labelEn: 'Pho & noodles' },
  { id: 'lau-nuong', labelVi: 'Lẩu, nướng & thịt', labelEn: 'Hotpot & grilled meat' },
  { id: 'hai-san', labelVi: 'Cá, ốc & hải sản', labelEn: 'Fish & seafood' },
  { id: 'ga-vit', labelVi: 'Gà & vịt', labelEn: 'Chicken & duck' },
  { id: 'banh-an-vat', labelVi: 'Bánh mì & ăn vặt', labelEn: 'Banh mi & street food' },
  { id: 'chay', labelVi: 'Đồ chay & thanh đạm', labelEn: 'Vegetarian & light' },
  { id: 'khac', labelVi: 'Món khác', labelEn: 'Other dishes' },
];

export function FoodScannerDialog({
  open,
  onOpenChange,
  foods,
  language,
  serverConfig,
  user,
  initialDishName = '',
  onRequireAuth,
  onUserUpdated,
}: FoodScannerDialogProps) {
  const [step, setStep] = useState<ScannerStep>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [declaredFoodName, setDeclaredFoodName] = useState(initialDishName);
  const [declaredGroup, setDeclaredGroup] = useState('com');
  const [placeName, setPlaceName] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [outcome, setOutcome] = useState<VerifySubmissionResponse | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const vi = language === 'vi';

  const groups = serverConfig?.foodGroups ?? DEFAULT_GROUPS;
  const dishOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const f of foods) {
      const n = foodName(f, language);
      if (!seen.has(n)) {
        seen.add(n);
        list.push(n);
      }
    }
    return list;
  }, [foods, language]);

  const stopCamera = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const clearCaptured = useCallback(() => {
    setCapturedBlob(null);
    setChallengeId('');
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError('');
    setCameraReady(false);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        vi
          ? 'Trình duyệt không hỗ trợ truy cập camera trực tiếp hoặc trang chưa chạy qua HTTPS / localhost.'
          : 'Camera access requires MediaDevices API over HTTPS or localhost.'
      );
      return;
    }

    try {
      const [stream, challenge] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        }),
        user ? apiClient.createScannerChallenge().catch(() => null) : Promise.resolve(null),
      ]);

      streamRef.current = stream;
      if (challenge?.challengeId) {
        setChallengeId(challenge.challengeId);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
        setCameraReady(true);
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          vi
            ? 'Bạn đã từ chối quyền camera. Hãy cho phép camera trong cài đặt trình duyệt rồi bấm Thử lại.'
            : 'Camera permission was denied. Enable camera access in browser settings and retry.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(vi ? 'Không tìm thấy thiết bị camera trên máy.' : 'No camera device found.');
      } else {
        setCameraError(
          vi ? 'Không thể khởi động camera. Kiểm tra xem ứng dụng khác có đang dùng camera không.' : 'Cannot start camera.'
        );
      }
    }
  }, [facingMode, stopCamera, user, vi]);

  // Reset state cleanly whenever modal opens/closes; NEVER keep camera open in background
  useEffect(() => {
    if (!open) {
      stopCamera();
      clearCaptured();
      setOutcome(null);
      setSubmitError('');
      setStep('camera');
      return;
    }
    if (initialDishName) {
      setDeclaredFoodName(initialDishName);
    }
    if (!user) {
      stopCamera();
      return;
    }
    if (step === 'camera') {
      void startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [open, step, user, initialDishName, startCamera, stopCamera, clearCaptured]);

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    const maxEdge = 1024;
    const scale = Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(320, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(240, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Ensure fresh capture challenge if initial failed
    if (!challengeId && user) {
      try {
        const ch = await apiClient.createScannerChallenge();
        setChallengeId(ch.challengeId);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Cannot initialize scanner challenge');
      }
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stopCamera();
        setCapturedBlob(blob);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        setSubmitError('');
        setStep('preview');
      },
      'image/jpeg',
      0.88
    );
  };

  const handleRetake = () => {
    clearCaptured();
    setOutcome(null);
    setSubmitError('');
    setStep('camera');
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capturedBlob || !user) return;
    setSubmitError('');

    let activeChallenge = challengeId;
    if (!activeChallenge) {
      try {
        const ch = await apiClient.createScannerChallenge();
        activeChallenge = ch.challengeId;
        setChallengeId(activeChallenge);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Challenge failed');
        return;
      }
    }

    setStep('analyzing');
    try {
      const form = new FormData();
      form.append('image', capturedBlob, 'camera-capture.jpg');
      form.append('challengeId', activeChallenge);
      form.append('captureMethod', 'live_camera');
      form.append('declaredFoodName', declaredFoodName.trim());
      form.append('declaredGroup', declaredGroup);
      form.append('placeName', placeName.trim());

      const res = await apiClient.submitFoodVerification(form);
      setOutcome(res);
      onUserUpdated(res.user);
      setStep('result');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : vi ? 'Không thể xác minh ảnh lúc này.' : 'Verification failed.'
      );
      setStep('preview');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="scanner-dialog liquid-glass-heavy">
        <div className="sheet-grabber" aria-hidden="true" />
        <DialogTitle className="dialog-heading">
          <ScanLine size={18} aria-hidden="true" style={{ display: 'inline', marginRight: 8 }} />
          AI FOOD SCANNER
        </DialogTitle>
        <DialogDescription className="dialog-subcopy">
          {vi
            ? 'Chụp ảnh món ăn trực tiếp qua camera để AI xác minh & tích XP.'
            : 'Capture a live camera photo of your dish to verify with AI & earn XP.'}
        </DialogDescription>

        {!user ? (
          <div className="scanner-auth-gate">
            <ShieldAlert size={28} aria-hidden="true" />
            <p>
              {vi
                ? 'Bạn cần đăng nhập tài khoản để chống gian lận và nhận thưởng XP từ AI Food Scanner.'
                : 'Sign in required to prevent duplicate reward abuse and credit XP to your profile.'}
            </p>
            <button
              type="button"
              className="spin"
              onClick={() => {
                onOpenChange(false);
                onRequireAuth();
              }}
            >
              {vi ? 'Đăng nhập / Đăng ký' : 'Sign in / Sign up'}
            </button>
          </div>
        ) : (
          <>
            {serverConfig && serverConfig.aiProvider === 'none' && (
              <div className="auth-alert is-error" role="status">
                <ShieldAlert size={16} aria-hidden="true" />
                <span>
                  {vi
                    ? 'AI Vision đang tắt trên máy chủ (AI_VISION_PROVIDER=none).'
                    : 'AI Vision is disabled on the server.'}
                </span>
              </div>
            )}
            {serverConfig && serverConfig.aiProvider === 'local_self_trained' && (
              <div className="auth-alert is-info" role="status">
                <Sparkles size={15} aria-hidden="true" />
                <span>
                  {vi
                    ? 'AI nội bộ tự huấn luyện (Offline) · Không cần kết nối ngoài'
                    : 'Self-trained offline AI · Zero external API needed'}
                </span>
              </div>
            )}

            {step === 'camera' && (
              <div className="scanner-stage">
                <div className="camera-viewport">
                  <video ref={videoRef} playsInline muted className="camera-video" />
                  <div className="camera-reticle" aria-hidden="true" />
                  {cameraError && (
                    <div className="camera-error-overlay">
                      <ShieldAlert size={28} aria-hidden="true" />
                      <p>{cameraError}</p>
                      <button type="button" className="ghost-pill-btn" onClick={() => void startCamera()}>
                        <RefreshCw size={14} aria-hidden="true" />
                        <span>{vi ? 'Thử lại' : 'Retry'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="camera-controls">
                  <button
                    type="button"
                    className="ghost-pill-btn"
                    onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                    aria-label={vi ? 'Đổi camera trước/sau' : 'Switch camera'}
                  >
                    <SwitchCamera size={16} aria-hidden="true" />
                    <span>{facingMode === 'environment' ? (vi ? 'Cam sau' : 'Rear') : (vi ? 'Cam trước' : 'Front')}</span>
                  </button>

                  <button
                    type="button"
                    className="shutter-btn"
                    disabled={!cameraReady}
                    onClick={() => void handleCapture()}
                    aria-label={vi ? 'Chụp ảnh món ăn' : 'Capture dish photo'}
                  >
                    <Camera size={24} aria-hidden="true" />
                  </button>

                  <span className="camera-hint">
                    {vi ? 'Camera trực tiếp' : 'Live capture only'}
                  </span>
                </div>
              </div>
            )}

            {step === 'preview' && (
              <form className="scanner-preview-form" onSubmit={handleSubmitVerification}>
                {previewUrl && (
                  <div className="preview-photo-frame">
                    <img src={previewUrl} alt={vi ? 'Ảnh vừa chụp' : 'Captured preview'} />
                  </div>
                )}

                <label className="auth-field">
                  <span>{vi ? 'Tên món ăn đang chụp *' : 'Dish name *'}</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    list="scanner-dish-list"
                    value={declaredFoodName}
                    onChange={(e) => setDeclaredFoodName(e.target.value)}
                    placeholder={vi ? 'VD: Cơm thố, Phở bò, Bún chả...' : 'e.g. Com tam, Pho bo...'}
                  />
                  <datalist id="scanner-dish-list">
                    {dishOptions.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </label>

                <div className="scanner-two-cols">
                  <label className="auth-field">
                    <span>{vi ? 'Nhóm món ăn' : 'Food group'}</span>
                    <select value={declaredGroup} onChange={(e) => setDeclaredGroup(e.target.value)}>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {vi ? g.labelVi : g.labelEn}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="auth-field">
                    <span>{vi ? 'Quán ở Mậu A (tuỳ chọn)' : 'Place (optional)'}</span>
                    <select value={placeName} onChange={(e) => setPlaceName(e.target.value)}>
                      <option value="">{vi ? '— Không chọn quán —' : '— None —'}</option>
                      {mauAPlaces.map((p) => (
                        <option key={p.id} value={p.name}>
                          {p.name} ({p.area})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {submitError && (
                  <p className="auth-alert is-error" role="alert">
                    <ShieldAlert size={15} aria-hidden="true" />
                    <span>{submitError}</span>
                  </p>
                )}

                <div className="scanner-action-row">
                  <button type="button" className="ghost-pill-btn" onClick={handleRetake}>
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{vi ? 'Chụp lại' : 'Retake'}</span>
                  </button>
                  <button type="submit" className="spin scanner-submit-btn">
                    <Sparkles size={16} aria-hidden="true" />
                    <span>{vi ? 'Xác nhận gửi AI' : 'Verify with AI'}</span>
                  </button>
                </div>
              </form>
            )}

            {step === 'analyzing' && (
              <div className="scanner-analyzing" role="status" aria-live="polite">
                <div className="scan-ring">
                  <ScanLine size={34} aria-hidden="true" />
                </div>
                <strong>{vi ? 'AI Vision đang phân tích món ăn...' : 'AI Vision analyzing meal...'}</strong>
                <p>
                  {vi
                    ? 'Đang kiểm tra nhận diện món, đối chiếu tên khai báo, chất lượng ảnh và chống trùng lặp.'
                    : 'Checking food authenticity, dish match, image quality & duplicate hashes.'}
                </p>
              </div>
            )}

            {step === 'result' && outcome && (
              <div className={`scanner-result is-${outcome.submission.verification_status.toLowerCase()}`}>
                <div className="result-icon-badge">
                  {outcome.submission.verification_status === 'VERIFIED' && <CheckCircle2 size={32} />}
                  {outcome.submission.verification_status === 'REJECTED' && <XCircle size={32} />}
                  {outcome.submission.verification_status === 'NEEDS_REVIEW' && <Clock size={32} />}
                </div>

                <h3>
                  {outcome.submission.verification_status === 'VERIFIED'
                    ? vi ? 'Xác minh thành công!' : 'Verified!'
                    : outcome.submission.verification_status === 'NEEDS_REVIEW'
                      ? vi ? 'Cần kiểm tra thêm (chưa cộng điểm)' : 'Needs review (no reward yet)'
                      : vi ? 'Xác minh thất bại' : 'Verification Rejected'}
                </h3>

                <div className="result-detail-grid">
                  <span>
                    {vi ? 'AI nhận diện:' : 'Detected:'} <strong>{outcome.submission.detected_food || '—'}</strong>
                  </span>
                  <span>
                    {vi ? 'Độ tin cậy:' : 'Confidence:'} <strong>{Math.round(outcome.submission.confidence * 100)}%</strong>
                  </span>
                  <span>
                    {vi ? 'Khớp khai báo:' : 'Match:'}{' '}
                    <strong>{outcome.submission.declared_food_match ? 'Có' : 'Không'}</strong>
                  </span>
                  <span>
                    {vi ? 'Chất lượng:' : 'Quality:'} <strong>{outcome.submission.image_quality}</strong>
                  </span>
                </div>

                {outcome.reward.rewardGranted ? (
                  <div className="reward-celebration-box">
                    <div className="reward-chips">
                      <span className="reward-xp-chip">
                        <Sparkles size={15} aria-hidden="true" /> +{outcome.reward.xpGranted} XP
                      </span>
                      <span className="reward-pts-chip">
                        <Coins size={15} aria-hidden="true" /> +{outcome.reward.pointsGranted} {vi ? 'điểm thưởng' : 'pts'}
                      </span>
                    </div>
                    {outcome.reward.isNewDish && (
                      <p className="new-dish-note">
                        {vi ? 'Món mới trong Bộ sưu tập! Đã thưởng thêm XP khám phá.' : 'New dish collected! Bonus XP awarded.'}
                      </p>
                    )}
                    {outcome.reward.unlockedAchievements.map((ach) => (
                      <div key={ach.id} className="unlocked-ach-banner">
                        <Trophy size={15} aria-hidden="true" />
                        <span>
                          {vi ? 'Mở khóa thành tích:' : 'Unlocked:'} <strong>{vi ? ach.titleVi : ach.titleEn}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="auth-alert is-info">
                    <span>{outcome.submission.rejection_reason || outcome.reward.ledgerReason}</span>
                  </p>
                )}

                <div className="scanner-action-row">
                  <button type="button" className="ghost-pill-btn" onClick={handleRetake}>
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{vi ? 'Chụp món khác' : 'Scan another'}</span>
                  </button>
                  <button type="button" className="spin scanner-submit-btn" onClick={() => onOpenChange(false)}>
                    <span>{vi ? 'Đóng' : 'Done'}</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
