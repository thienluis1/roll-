import { useMemo } from 'react';
import {
  ChefHat,
  Fish,
  Flame,
  Leaf,
  Minus,
  Plus,
  RotateCcw,
  Sandwich,
  Soup,
  Wheat,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import type { Food } from '@/lib/foods';
import type { Language } from '@/lib/i18n';
import {
  branchLevel,
  classifyFoodBranches,
  TASTE_BRANCHES,
  topTasteBranch,
  totalTastePoints,
  type TasteBranchId,
  type TastePriority,
  type TasteProfile,
} from '@/lib/taste-profile';

const PRIORITY_OPTIONS: Array<{ id: TastePriority; labelVi: string; labelEn: string }> = [
  { id: 'light', labelVi: 'Nhẹ', labelEn: 'Light' },
  { id: 'balanced', labelVi: 'Vừa', labelEn: 'Balanced' },
  { id: 'strong', labelVi: 'Đậm', labelEn: 'Strong' },
];

const BRANCH_ICONS: Record<TasteBranchId, typeof Soup> = {
  noodle: Soup,
  rice: Wheat,
  grill: Flame,
  seafood: Fish,
  light: Leaf,
  street: Sandwich,
};

export function TastePanel({
  profile,
  foods,
  language,
  disabled = false,
  onToggleEnabled,
  onChangePriority,
  onAdjustBranch,
  onReset,
}: {
  profile: TasteProfile;
  foods: Food[];
  language: Language;
  disabled?: boolean;
  onToggleEnabled: (next: boolean) => void;
  onChangePriority: (priority: TastePriority) => void;
  onAdjustBranch: (id: TasteBranchId, delta: number) => void;
  onReset: () => void;
}) {
  const totalPts = totalTastePoints(profile);
  const topBranch = useMemo(() => topTasteBranch(profile), [profile]);
  const countsByBranch = useMemo(() => {
    const map: Record<TasteBranchId, number> = {
      noodle: 0,
      rice: 0,
      grill: 0,
      seafood: 0,
      light: 0,
      street: 0,
    };
    for (const f of foods) {
      for (const b of classifyFoodBranches(f)) {
        map[b] += 1;
      }
    }
    return map;
  }, [foods]);

  const vi = language === 'vi';

  return (
    <Dialog>
      <DialogTrigger
        type="button"
        className={`header-control taste-button ${profile.enabled && totalPts > 0 ? 'is-tuned' : ''}`}
        disabled={disabled}
      >
        <ChefHat size={16} aria-hidden="true" />
        <span>{vi ? 'Khẩu vị' : 'Taste'}</span>
        {totalPts > 0 && (
          <em className="taste-pill-pts" aria-label={vi ? `${totalPts} điểm khẩu vị` : `${totalPts} taste points`}>
            {totalPts}đ
          </em>
        )}
      </DialogTrigger>
      <DialogContent className="preferences-dialog taste-dialog liquid-glass">
        <div className="taste-dialog-head">
          <DialogTitle>{vi ? 'Khẩu vị & Gu ăn uống' : 'Your Taste Profile'}</DialogTitle>
          <DialogDescription>
            {vi
              ? 'Mỗi lượt quay tự học +1đ vào nhóm món tương ứng (hoặc tự chỉnh bằng nút + / −). Khi bật ưu tiên, vòng quay nghiêng nhẹ về nhóm món hợp gu mà vẫn giữ đúng mức chi.'
              : 'Each spin learns +1 pt into matching branches, or adjust + / − yourself. When active, spins gently favor dishes matching your highest branches within your budget.'}
          </DialogDescription>
        </div>

        <div className="taste-toolbar">
          <label className="filter-switch">
            <Switch
              checked={profile.enabled}
              onCheckedChange={onToggleEnabled}
              aria-label={vi ? 'Ưu tiên theo khẩu vị' : 'Prioritize by taste'}
            />
            <span>{vi ? 'Ưu tiên theo khẩu vị' : 'Prioritize by taste'}</span>
          </label>
          <div className="taste-priority-group" role="group" aria-label={vi ? 'Mức độ ưu tiên gu' : 'Taste priority'}>
            {PRIORITY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`taste-prio-btn ${profile.priority === opt.id ? 'is-active' : ''}`}
                disabled={!profile.enabled}
                onClick={() => onChangePriority(opt.id)}
              >
                {vi ? opt.labelVi : opt.labelEn}
              </button>
            ))}
          </div>
          <div className="taste-summary-pill">
            {topBranch ? (
              <span>
                {vi ? 'Gu nổi bật:' : 'Top:'}{' '}
                <strong style={{ color: topBranch.color }}>
                  {vi ? topBranch.nameVi : topBranch.nameEn}
                </strong>{' '}
                · {totalPts}đ
              </span>
            ) : (
              <span>{vi ? 'Chưa có điểm gu — hãy quay hoặc bấm +' : 'No points yet — spin or tap +'}</span>
            )}
          </div>
        </div>

        <div className="taste-grid">
          {TASTE_BRANCHES.map((branch) => {
            const pts = profile.points[branch.id];
            const { level, progressPct } = branchLevel(pts);
            const BIcon = BRANCH_ICONS[branch.id];
            const count = countsByBranch[branch.id];
            return (
              <div
                key={branch.id}
                className="taste-card"
                style={{ '--branch-color': branch.color } as React.CSSProperties}
              >
                <div className="taste-card-top">
                  <div className="taste-card-id">
                    <span
                      className="dish-icon-orb"
                      aria-hidden="true"
                      style={{ '--orb-color': branch.color, width: 34, height: 34 } as React.CSSProperties}
                    >
                      <BIcon size={17} strokeWidth={1.8} />
                    </span>
                    <div>
                      <strong>{vi ? branch.nameVi : branch.nameEn}</strong>
                      <small>
                        {vi ? branch.descVi : branch.descEn} ({count} {vi ? 'món' : 'dishes'})
                      </small>
                    </div>
                  </div>
                  <div className="taste-level-badge">
                    <span>Lv.{level}</span>
                    <strong>{pts}đ</strong>
                  </div>
                </div>

                <div className="taste-bar-track" aria-hidden="true">
                  <div
                    className="taste-bar-fill"
                    style={{
                      width: `${pts === 0 ? 0 : Math.max(8, progressPct)}%`,
                      background: branch.color,
                    }}
                  />
                </div>

                <div className="taste-card-actions">
                  <button
                    type="button"
                    className="taste-step-btn"
                    onClick={() => onAdjustBranch(branch.id, -2)}
                    disabled={pts <= 0}
                    aria-label={vi ? `Giảm điểm ${branch.nameVi}` : `Decrease ${branch.nameEn}`}
                  >
                    <Minus size={14} aria-hidden="true" />
                    <span>2</span>
                  </button>
                  <button
                    type="button"
                    className="taste-step-btn is-plus"
                    onClick={() => onAdjustBranch(branch.id, 2)}
                    aria-label={vi ? `Tăng điểm ${branch.nameVi}` : `Boost ${branch.nameEn}`}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>2</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="preferences-bottom">
          <button type="button" onClick={onReset} disabled={totalPts === 0 && profile.learnedCount === 0}>
            <span className="inline-flex items-center gap-1.5">
              <RotateCcw size={14} aria-hidden="true" />
              <span>{vi ? 'Đặt lại điểm gu' : 'Reset taste points'}</span>
            </span>
          </button>
          <span className="text-xs text-slate-400">
            {vi
              ? `Đã học ${profile.learnedCount} lượt · Lưu bằng cookie`
              : `${profile.learnedCount} learned spins · Saved in cookie`}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
