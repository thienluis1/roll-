import { useState, type CSSProperties } from 'react';
import {
  Archive,
  Check,
  Gift,
  KeyRound,
  PackageOpen,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { FoodThumb, TIER_COLORS } from '@/components/food-media';
import {
  CSGO_QUESTS,
  canClaimEmergencyKey,
  countClaimableQuests,
  getCaseDefinition,
  type CaseEconomyState,
  type QuestId,
} from '@/lib/csgo-cases';
import type { Food } from '@/lib/foods';
import { copy, foodName, priceLabel, type Language } from '@/lib/i18n';

export function CsgoMissionsDialog({
  open,
  onOpenChange,
  economy,
  foodsByKey,
  language,
  isAdmin = false,
  onClaimQuest,
  onClaimEmergency,
  onClearDrops,
  onAdminGrantKeys,
  onAdminResetQuests,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  economy: CaseEconomyState;
  foodsByKey: Map<string | number, Food>;
  language: Language;
  isAdmin?: boolean;
  onClaimQuest: (questId: QuestId) => void;
  onClaimEmergency: () => void;
  onClearDrops: () => void;
  onAdminGrantKeys?: (amount: number) => void;
  onAdminResetQuests?: () => void;
}) {
  const [tab, setTab] = useState<'quests' | 'inventory'>('quests');
  const vi = language === 'vi';
  const t = copy[language];
  const claimableCount = countClaimableQuests(economy);
  const emergencyReady = canClaimEmergencyKey(economy);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="winner-dialog liquid-glass max-w-2xl"
        showCloseButton={false}
      >
        <div className="winner-header">
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="winner-title flex items-center gap-2">
                <KeyRound size={20} className="text-amber-400" aria-hidden="true" />
                <span>
                  {vi ? 'Chiến dịch & Kho Hòm CS:GO' : 'CS:GO Operations & Armory'}
                </span>
              </DialogTitle>
              <DialogDescription className="winner-description">
                {vi
                  ? 'Làm nhiệm vụ mỗi ngày để nhận chìa khóa mở hòm ăn trưa.'
                  : 'Complete daily operations to earn keys and unbox lunch cases.'}
              </DialogDescription>
            </div>
            <button
              type="button"
              className="continue-button px-3"
              onClick={() => onOpenChange(false)}
              aria-label={t.previewClose}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
              <KeyRound size={16} aria-hidden="true" />
              <span>
                {economy.keys} {vi ? 'Chìa khóa' : economy.keys === 1 ? 'Key' : 'Keys'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <PackageOpen size={15} aria-hidden="true" />
              <span>
                {vi
                  ? `Đã mở ${economy.totalOpened} hòm`
                  : `${economy.totalOpened} cases unboxed`}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={`area-pill ${tab === 'quests' ? 'is-active' : ''}`}
              onClick={() => setTab('quests')}
            >
              <Target size={14} className="mr-1 inline" aria-hidden="true" />
              <span>
                {vi ? 'Nhiệm vụ' : 'Quests'}
                {claimableCount > 0 ? ` (${claimableCount})` : ''}
              </span>
            </button>
            <button
              type="button"
              className={`area-pill ${tab === 'inventory' ? 'is-active' : ''}`}
              onClick={() => setTab('inventory')}
            >
              <Archive size={14} className="mr-1 inline" aria-hidden="true" />
              <span>
                {vi ? `Kho đồ (${economy.drops.length})` : `Inventory (${economy.drops.length})`}
              </span>
            </button>
          </div>
        </div>

        {tab === 'quests' ? (
          <div className="flex max-h-[55vh] flex-col gap-2.5 overflow-y-auto pr-1">
            {isAdmin && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-amber-500/15 px-4 py-2.5">
                <span className="text-xs font-extrabold text-amber-200">
                  {vi ? 'Quyền Admin CS:GO' : 'Admin CS:GO Controls'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {onAdminGrantKeys && (
                    <button
                      type="button"
                      className="continue-button border-amber-400/50 bg-amber-500/25 py-1 text-xs text-amber-100 hover:bg-amber-500/35"
                      onClick={() => onAdminGrantKeys(5)}
                    >
                      <KeyRound size={13} aria-hidden="true" />
                      <span>{vi ? '+5 Chìa khóa (Admin)' : '+5 Keys (Admin)'}</span>
                    </button>
                  )}
                  {onAdminResetQuests && (
                    <button
                      type="button"
                      className="continue-button py-1 text-xs"
                      onClick={onAdminResetQuests}
                    >
                      <span>{vi ? 'Reset nhiệm vụ' : 'Reset Quests'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
            {emergencyReady && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                    <Gift size={16} aria-hidden="true" />
                    <span>
                      {vi
                        ? 'Tiếp tế khẩn cấp (Hết chìa khóa)'
                        : 'Emergency Supply Drop (Out of Keys)'}
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 text-xs text-slate-300">
                    {vi
                      ? 'Bạn đã hết chìa khóa hôm nay — nhận ngay 1 chìa miễn phí để tiếp tục mở hòm.'
                      : 'You ran out of keys — claim 1 emergency key to keep unboxing.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="continue-button border-emerald-400/50 bg-emerald-500/25 text-emerald-100 hover:bg-emerald-500/35"
                  onClick={onClaimEmergency}
                >
                  <KeyRound size={15} aria-hidden="true" />
                  <span>{vi ? 'Nhận +1 Chìa' : 'Claim +1 Key'}</span>
                </button>
              </div>
            )}

            {CSGO_QUESTS.map((quest) => {
              const state = economy.quests[quest.id] ?? { progress: 0, claimed: false };
              const pct = Math.min(100, Math.round((state.progress / quest.target) * 100));
              const ready = !state.claimed && state.progress >= quest.target;

              return (
                <div
                  key={quest.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                    ready
                      ? 'border-amber-400/45 bg-amber-500/10'
                      : 'border-white/10 bg-slate-900/55'
                  }`}
                >
                  <div className="min-w-[200px] flex-1">
                    <div className="flex items-center gap-2">
                      <strong className="text-sm text-white">
                        {vi ? quest.titleVi : quest.titleEn}
                      </strong>
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        +{quest.rewardKeys} {vi ? 'chìa' : quest.rewardKeys === 1 ? 'key' : 'keys'}
                      </span>
                    </div>
                    <p className="m-0 mt-1 text-xs text-slate-300">
                      {vi ? quest.descVi : quest.descEn}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-300">
                        {state.progress}/{quest.target}
                      </span>
                    </div>
                  </div>

                  <div>
                    {state.claimed ? (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-400">
                        <Check size={14} aria-hidden="true" />
                        <span>{vi ? 'Đã nhận' : 'Claimed'}</span>
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        className="continue-button border-amber-400/50 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35"
                        onClick={() => onClaimQuest(quest.id)}
                      >
                        <Sparkles size={15} aria-hidden="true" />
                        <span>
                          {vi
                            ? `Nhận +${quest.rewardKeys} chìa`
                            : `Claim +${quest.rewardKeys}`}
                        </span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-400">
                        {vi ? 'Đang làm…' : 'In progress'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto pr-1">
            {economy.drops.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
                {vi
                  ? 'Chưa mở hòm nào. Hãy dùng chìa khóa để mở hòm CS:GO đầu tiên!'
                  : 'No unboxed dishes yet. Spend a key to open your first CS:GO case!'}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {vi
                      ? `Lưu ${economy.drops.length} lần mở hòm gần nhất`
                      : `Showing last ${economy.drops.length} unboxed items`}
                  </span>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200"
                    onClick={onClearDrops}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>{vi ? 'Xóa lịch sử kho' : 'Clear inventory'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {economy.drops.map((drop) => {
                    const matchedFood: Food =
                      foodsByKey.get(drop.customId ?? drop.image) ?? {
                        name: drop.name,
                        sub: '',
                        quip: '',
                        price: drop.price,
                        rarity: drop.rarity,
                        image: drop.image,
                        veg: false,
                        ...(drop.customId !== undefined ? { customId: drop.customId } : {}),
                      };
                    const caseDef = getCaseDefinition(drop.caseId);
                    const rarityColor = TIER_COLORS[drop.rarity];
                    return (
                      <div
                        key={drop.id}
                        className="flex items-center gap-3 rounded-xl border bg-slate-900/60 p-2.5"
                        style={{ borderColor: `${rarityColor}66` } as CSSProperties}
                      >
                        <div
                          className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border"
                          style={{ borderColor: rarityColor }}
                        >
                          <FoodThumb food={matchedFood} language={language} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold text-white">
                            {foodName(matchedFood, language)}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                            <span style={{ color: rarityColor }} className="font-semibold">
                              {t.tiers[drop.rarity]}
                            </span>
                            <span>·</span>
                            <span>{priceLabel(drop.price, language, true)}</span>
                          </div>
                          <div className="truncate text-[10px] text-slate-400">
                            {vi ? caseDef.nameVi : caseDef.nameEn}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
