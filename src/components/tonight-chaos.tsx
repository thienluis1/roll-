import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import {
  AudioLines,
  Check,
  CheckCircle2,
  Crown,
  Dices,
  Flame,
  Laugh,
  MapPin,
  Navigation,
  PackageOpen,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Target,
  Timer,
  Trash2,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { TIER_COLORS } from '@/components/food-media';
import { TIER_ICONS } from '@/components/result-dialogs';
import { createSpinProfile, spinProgress, stopFraction } from '@/lib/case-mechanics';
import { HANGOUT_SPOTS, hangoutDirectionsUrl, type HangoutSpot } from '@/lib/hangouts';
import { copy, type Language } from '@/lib/i18n';
import {
  DEFAULT_PRANK_TARGETS,
  TONIGHT_CATEGORIES,
  TONIGHT_MEME_DARES,
  createCustomDare,
  loadCustomDares,
  loadPrankTargets,
  loadSquadScoreboard,
  pickTonightCombo,
  recordVerdict,
  saveCustomDares,
  savePrankTargets,
  saveSquadScoreboard,
  type SquadScoreboard,
  type TonightCategory,
  type TonightMemeDare,
} from '@/lib/tonight-memes';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const STEP = 254;
const TILE_W = 240;

type SoundEvent =
  | 'csgo_ui_crate_open'
  | 'csgo_ui_crate_item_scroll'
  | 'item_reveal3_rare'
  | 'item_reveal4_mythical'
  | 'item_reveal5_legendary'
  | 'item_reveal6_ancient';

type TonightWinner = {
  dare: TonightMemeDare;
  target: string;
  spot: HangoutSpot | null;
};

function chaosRarity(level: TonightMemeDare['chaosLevel']): 0 | 1 | 2 | 3 | 4 {
  return Math.max(0, Math.min(4, level - 1)) as 0 | 1 | 2 | 3 | 4;
}

function MemeVisualCard({
  dare,
  target,
  variant = 'reel',
}: {
  dare: TonightMemeDare;
  target?: string;
  variant?: 'reel' | 'grid' | 'showcase';
}) {
  const isShowcase = variant === 'showcase';
  const isGrid = variant === 'grid';
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src={`${basePath}/${dare.art}`}
        alt={dare.tag}
        width={640}
        height={640}
        loading={isGrid ? 'lazy' : 'eager'}
        className="h-full w-full object-cover"
      />
      {/* Subtle dark vignette for crisp holo badges */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,10,20,0.45) 0%, rgba(6,10,20,0.08) 44%, rgba(6,10,20,0.88) 100%)',
        }}
      />
      {/* Top-left CS:GO Holo Tag */}
      <span
        className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full font-black tracking-wide text-slate-950 shadow-md ${
          isShowcase ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[9.5px]'
        }`}
        style={{
          background: dare.accent,
          boxShadow: `0 0 12px ${dare.accent}88`,
        }}
      >
        <Zap size={isShowcase ? 12 : 9} aria-hidden="true" />
        <span className="max-w-[140px] truncate">{dare.tag}</span>
      </span>
      {/* Top-right Chaos Level Badge */}
      <span
        className={`absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full border border-white/20 bg-slate-950/75 font-bold text-amber-300 backdrop-blur-sm ${
          isShowcase ? 'px-2.5 py-1 text-xs' : 'px-1.5 py-0.5 text-[9.5px]'
        }`}
      >
        {'🔥'.repeat(dare.chaosLevel)}
      </span>
      {/* Bottom CS:GO Nametag Plate */}
      {target && (
        <div
          className={`absolute inset-x-2 bottom-2 flex items-center justify-center ${
            isShowcase ? 'bottom-3' : 'bottom-1.5'
          }`}
        >
          <span
            className={`inline-flex max-w-full items-center gap-1 truncate rounded-full border border-white/25 bg-slate-950/82 font-extrabold text-white shadow-lg backdrop-blur-md ${
              isShowcase ? 'px-3.5 py-1 text-sm' : 'px-2.5 py-0.5 text-[11px]'
            }`}
          >
            <Target size={isShowcase ? 14 : 11} className="shrink-0 text-amber-300" aria-hidden="true" />
            <span className="truncate">{target}</span>
          </span>
        </div>
      )}
    </div>
  );
}

export function TonightChaosSection({
  language,
  reducedMotion,
  onPlaySound,
  onUnlockSound,
  onSpinningChange,
}: {
  language: Language;
  reducedMotion: boolean;
  onPlaySound?: (sound: SoundEvent) => void;
  onUnlockSound?: () => void;
  onSpinningChange?: (spinning: boolean) => void;
}) {
  const vi = language === 'vi';
  const t = copy[language];

  const [category, setCategory] = useState<'all' | TonightCategory>('all');
  const [targets, setTargets] = useState<string[]>(DEFAULT_PRANK_TARGETS);
  const [customDares, setCustomDares] = useState<TonightMemeDare[]>([]);
  const [scoreboard, setScoreboard] = useState<SquadScoreboard>({});
  const [selectedTarget, setSelectedTarget] = useState<string>('random');
  const [withLocation, setWithLocation] = useState<boolean>(false);
  const [hardcoreOnly, setHardcoreOnly] = useState<boolean>(false);
  const [newTarget, setNewTarget] = useState('');

  // Custom dare modal state
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customPenalty, setCustomPenalty] = useState('');
  const [customCategory, setCustomCategory] = useState<TonightCategory>('prank');
  const [customChaos, setCustomChaos] = useState<1 | 2 | 3 | 4 | 5>(4);

  // Reel & winner state
  const [spinning, setSpinning] = useState(false);
  const [moving, setMoving] = useState(false);
  const [finale, setFinale] = useState(false);
  const [fastNeedle, setFastNeedle] = useState(false);
  const [winner, setWinner] = useState<TonightWinner | null>(null);
  const [verdictGiven, setVerdictGiven] = useState<'done' | 'chicken' | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewDare, setPreviewDare] = useState<TonightMemeDare | null>(null);
  const [copied, setCopied] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [visibleStart, setVisibleStart] = useState(0);

  // Live countdown timer inside WinnerDialog
  const [timerLeft, setTimerLeft] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const allDares = useMemo(
    () => [...customDares, ...TONIGHT_MEME_DARES],
    [customDares],
  );

  const filteredDares = useMemo(
    () =>
      allDares.filter((d) => {
        if (category !== 'all' && d.category !== category) return false;
        if (hardcoreOnly && d.chaosLevel < 4) return false;
        return true;
      }),
    [allDares, category, hardcoreOnly],
  );

  const [reel, setReel] = useState<Array<{ id: number; dare: TonightMemeDare; target: string }>>(() =>
    Array.from({ length: 16 }, (_, id) => ({
      id,
      dare: TONIGHT_MEME_DARES[id % TONIGHT_MEME_DARES.length],
      target: DEFAULT_PRANK_TARGETS[id % DEFAULT_PRANK_TARGETS.length],
    })),
  );

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const casePanelRef = useRef<HTMLElement>(null);
  const posRef = useRef(0);
  const frameRef = useRef(0);
  const busyRef = useRef(false);
  const copyTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    setTargets(loadPrankTargets());
    setCustomDares(loadCustomDares());
    setScoreboard(loadSquadScoreboard());
  }, []);

  useEffect(() => {
    onSpinningChange?.(spinning);
  }, [spinning, onSpinningChange]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  // Live challenge countdown interval
  useEffect(() => {
    if (!timerRunning || !dialogOpen) return;
    if (timerLeft <= 0) {
      setTimerRunning(false);
      onPlaySound?.('item_reveal5_legendary');
      return;
    }
    const id = window.setTimeout(() => {
      setTimerLeft((prev) => {
        const next = Math.max(0, prev - 1);
        if (next > 0 && next <= 5) {
          onPlaySound?.('csgo_ui_crate_item_scroll');
        }
        return next;
      });
    }, 1000);
    return () => window.clearTimeout(id);
  }, [timerRunning, timerLeft, dialogOpen, onPlaySound]);

  // Reset timer when dialog closes
  useEffect(() => {
    if (!dialogOpen) {
      setTimerRunning(false);
    }
  }, [dialogOpen]);

  const attachTrack = useCallback((el: HTMLDivElement | null) => {
    trackRef.current = el;
    if (el) el.style.transform = `translate3d(${posRef.current}px,0,0)`;
  }, []);

  const targetListForReel = useMemo(
    () => (selectedTarget !== 'random' && targets.includes(selectedTarget) ? [selectedTarget] : targets),
    [selectedTarget, targets],
  );

  useEffect(() => {
    if (busyRef.current || !filteredDares.length || !targetListForReel.length) return;
    const width = viewportRef.current?.clientWidth ?? 960;
    const items = Array.from({ length: 16 }, (_, id) => ({
      id,
      dare: filteredDares[id % filteredDares.length],
      target: targetListForReel[id % targetListForReel.length],
    }));
    const startPos = width / 2 - (2 * STEP + TILE_W / 2);
    posRef.current = startPos;
    setVisibleStart(0);
    setReel(items);
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${startPos}px,0,0)`;
    }
  }, [filteredDares, targetListForReel]);

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTarget.trim();
    if (!clean) return;
    if (targets.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setNewTarget('');
      return;
    }
    const updated = [clean, ...targets].slice(0, 20);
    setTargets(updated);
    savePrankTargets(updated);
    setNewTarget('');
  };

  const handleRemoveTarget = (name: string) => {
    if (targets.length <= 1) return;
    const updated = targets.filter((x) => x !== name);
    setTargets(updated);
    savePrankTargets(updated);
    if (selectedTarget === name) setSelectedTarget('random');
  };

  const handleResetTargets = () => {
    setTargets(DEFAULT_PRANK_TARGETS);
    savePrankTargets(DEFAULT_PRANK_TARGETS);
    setSelectedTarget('random');
  };

  const handleAddCustomDare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const created = createCustomDare({
      title: customTitle,
      penalty: customPenalty,
      category: customCategory,
      chaosLevel: customChaos,
    });
    const updated = [created, ...customDares];
    setCustomDares(updated);
    saveCustomDares(updated);
    setCustomTitle('');
    setCustomPenalty('');
    setCustomModalOpen(false);
    setCategory('all');
  };

  const handleDeleteCustomDare = (id: string) => {
    const updated = customDares.filter((d) => d.id !== id);
    setCustomDares(updated);
    saveCustomDares(updated);
    if (previewDare?.id === id) setPreviewDare(null);
  };

  const handleVerdict = (verdict: 'done' | 'chicken') => {
    if (!winner || verdictGiven) return;
    const updated = recordVerdict(scoreboard, winner.target, verdict);
    setScoreboard(updated);
    saveSquadScoreboard(updated);
    setVerdictGiven(verdict);
    onPlaySound?.(verdict === 'done' ? 'item_reveal4_mythical' : 'csgo_ui_crate_item_scroll');
  };

  const handleResetScoreboard = () => {
    setScoreboard({});
    saveSquadScoreboard({});
  };

  const spinCombo = () => {
    if (busyRef.current || !filteredDares.length || !targets.length) return;
    const targetCandidates =
      selectedTarget !== 'random' && targets.includes(selectedTarget) ? [selectedTarget] : targets;
    const chosenBase = pickTonightCombo(
      filteredDares,
      targetCandidates,
      winner?.dare.id ?? null,
      targetCandidates.length > 1 ? winner?.target ?? null : null,
    );
    if (!chosenBase) return;

    const chosenSpot = withLocation
      ? HANGOUT_SPOTS[Math.floor(Math.random() * HANGOUT_SPOTS.length)] ?? null
      : null;

    const chosen: TonightWinner = {
      dare: chosenBase.dare,
      target: chosenBase.target,
      spot: chosenSpot,
    };

    busyRef.current = true;
    onUnlockSound?.();

    const width = viewportRef.current?.clientWidth ?? 960;
    const start = posRef.current;
    const center = Math.floor((width / 2 - start) / STEP);
    const profile = createSpinProfile(Math.random, reducedMotion);
    const targetSlot = center + profile.tiles;
    const end = width / 2 - TILE_W * stopFraction() - targetSlot * STEP;

    const rightEdge = Math.ceil((width - start) / STEP) + 1;
    const items = reel.filter(
      (item) => item.id >= center - Math.ceil(width / STEP) - 2 && item.id <= rightEdge,
    );
    const lastId = items.length ? Math.max(...items.map((i) => i.id)) : center - 1;
    let prevDareId: string | null = items.length ? items[items.length - 1].dare.id : null;

    for (let id = lastId + 1; id <= targetSlot + 4; id++) {
      if (id === targetSlot) {
        items.push({ id, dare: chosen.dare, target: chosen.target });
        prevDareId = chosen.dare.id;
      } else {
        const alt =
          filteredDares.length > 1
            ? filteredDares.filter((d) => d.id !== prevDareId)
            : filteredDares;
        const d = alt[Math.floor(Math.random() * alt.length)];
        const trg = targetCandidates[Math.floor(Math.random() * targetCandidates.length)];
        items.push({ id, dare: d, target: trg });
        prevDareId = d.id;
      }
    }

    const itemById = new Map(items.map((it) => [it.id, it.dare]));

    flushSync(() => {
      setCopied(false);
      setDialogOpen(false);
      setVerdictGiven(null);
      setTimerRunning(false);
      setTimerLeft(chosen.dare.timerSec);
      setReel(items);
      setSpinning(true);
      setMoving(true);
      setFinale(false);
      setFastNeedle(true);
    });
    onPlaySound?.('csgo_ui_crate_open');

    const duration = profile.durationMs;
    const started = performance.now();
    let renderedStart = visibleStart;
    let lastCell = Math.floor((start - width / 2) / STEP);
    let prevNext = start;
    let finaleSet = false;
    let fastOff = false;

    const animate = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - started) / duration));
      const next = start + (end - start) * spinProgress(progress, profile.friction);
      const velocity = Math.abs(next - prevNext);
      prevNext = next;
      posRef.current = next;

      const firstVisible = Math.max(0, Math.floor(-next / STEP));
      if (firstVisible - renderedStart >= 4 || firstVisible < renderedStart) {
        renderedStart = Math.max(0, firstVisible - 2);
        setVisibleStart(renderedStart);
      }

      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${next}px,0,0)`;
        const viewCenter = width / 2;
        const children = trackRef.current.children;
        for (let i = 0; i < children.length; i++) {
          const card = children[i] as HTMLElement;
          const slotAttr = card.getAttribute('data-slot-id');
          if (!slotAttr) continue;
          const slotId = Number(slotAttr);
          const cardCenter = next + slotId * STEP + TILE_W / 2;
          const dist = (cardCenter - viewCenter) / STEP;
          card.style.setProperty('--dist', dist.toFixed(3));
          if (Math.abs(dist) < 0.45) card.setAttribute('data-center', 'true');
          else card.removeAttribute('data-center');
        }
      }

      if (velocity < 14 && !fastOff) {
        fastOff = true;
        setFastNeedle(false);
      }
      if (progress > 0.86 && !finaleSet) {
        finaleSet = true;
        setFinale(true);
      }

      const cell = Math.floor((next - width / 2) / STEP);
      if (cell !== lastCell) {
        onPlaySound?.('csgo_ui_crate_item_scroll');
        const centerId = Math.round((width / 2 - TILE_W / 2 - next) / STEP);
        const under = itemById.get(centerId);
        if (under && casePanelRef.current) {
          casePanelRef.current.style.setProperty(
            '--ambient-rarity',
            TIER_COLORS[chaosRarity(under.chaosLevel)],
          );
        }
        lastCell = cell;
      }

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
        return;
      }

      busyRef.current = false;
      setSpinning(false);
      setMoving(false);
      setFinale(false);
      setFastNeedle(false);
      setWinner(chosen);
      setSpinCount((n) => n + 1);
      setDialogOpen(true);

      const r = chaosRarity(chosen.dare.chaosLevel);
      const revealSound = (
        [
          'item_reveal3_rare',
          'item_reveal4_mythical',
          'item_reveal5_legendary',
          'item_reveal6_ancient',
          'item_reveal6_ancient',
        ] as const
      )[r];
      onPlaySound?.(revealSound);
    };
    frameRef.current = requestAnimationFrame(animate);
  };

  const handleCopyMeme = async (combo: TonightWinner) => {
    const title = vi ? combo.dare.titleVi : combo.dare.titleEn;
    const detail = vi ? combo.dare.detailVi : combo.dare.detailEn;
    const penalty = vi ? combo.dare.penaltyVi : combo.dare.penaltyEn;
    const quote = vi ? combo.dare.memeQuoteVi : combo.dare.memeQuoteEn;
    const spotLine = combo.spot
      ? vi
        ? `\n📍 Địa điểm thực hiện: ${combo.spot.name} (${combo.spot.area})`
        : `\n📍 Location: ${combo.spot.nameEn} (${combo.spot.area})`
      : '';
    const text = vi
      ? `🔥 KÈO TỐI NAY [${combo.dare.tag}]\n🎯 Nạn nhân: ${combo.target}${spotLine}\n⚡ Nhiệm vụ: ${title}\n📝 Chi tiết: ${detail}\n💀 Luật phạt nếu sủi: ${penalty}\n💬 ${quote}`
      : `🔥 TONIGHT'S DARE [${combo.dare.tag}]\n🎯 Target: ${combo.target}${spotLine}\n⚡ Mission: ${title}\n📝 Detail: ${detail}\n💀 Bailout penalty: ${penalty}\n💬 ${quote}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const activeCategoryMeta = TONIGHT_CATEGORIES.find((c) => c.id === category) ?? TONIGHT_CATEGORIES[0];
  const hasAnyScores = Object.values(scoreboard).some((s) => s.done > 0 || s.chicken > 0);
  const topWarrior = useMemo(() => {
    const entries = Object.entries(scoreboard).filter(([, s]) => s.done > 0);
    if (!entries.length) return null;
    entries.sort((a, b) => b[1].done - a[1].done || a[1].chicken - b[1].chicken);
    return { name: entries[0][0], done: entries[0][1].done };
  }, [scoreboard]);

  return (
    <div id="tonight-section">
      <div className="intro">
        <div className="hero-bg-icons" aria-hidden="true">
          <Laugh size={54} className="hero-bg-icon icon-a" />
          <Flame size={48} className="hero-bg-icon icon-b" />
          <Target size={44} className="hero-bg-icon icon-c" />
        </div>
        <h1>{vi ? 'Tối nay làm gì · Trêu ai ở Mậu A?' : "Tonight's Chaos · Who to tease?"}</h1>
        <div className="meta-bar">
          <span className="hero-chip is-active">
            <Laugh size={14} aria-hidden="true" />
            <strong>
              {vi ? activeCategoryMeta.labelVi : activeCategoryMeta.labelEn} ({filteredDares.length})
            </strong>
          </span>
          <span className="hero-chip">
            <Users size={14} aria-hidden="true" />
            <strong>
              {vi ? 'Nhóm:' : 'Squad:'} {targets.slice(0, 5).join(', ')}
              {targets.length > 5 ? ` +${targets.length - 5}` : ''}
            </strong>
          </span>
          {hardcoreOnly && (
            <span className="hero-chip is-active">
              <Flame size={14} className="text-rose-400" aria-hidden="true" />
              <strong>{vi ? 'Chỉ kèo gắt Lv.4–5' : 'Hardcore Lv.4–5'}</strong>
            </span>
          )}
          {withLocation && (
            <span className="hero-chip is-active">
              <MapPin size={14} className="text-sky-300" aria-hidden="true" />
              <strong>{vi ? 'Ghép địa điểm Mậu A' : 'Mau A Spot Combo'}</strong>
            </span>
          )}
          {topWarrior && (
            <span className="hero-chip is-active">
              <Trophy size={14} className="text-amber-300" aria-hidden="true" />
              <strong>
                {vi ? `Chiến thần: ${topWarrior.name}` : `MVP: ${topWarrior.name}`} ({topWarrior.done})
              </strong>
            </span>
          )}
          <span className="hero-chip local-counter">
            <Dices size={14} aria-hidden="true" />
            {vi ? 'Đã bốc' : 'Rolled'} <strong>{spinCount}</strong> {vi ? 'kèo' : 'dares'}
          </span>
        </div>
      </div>

      {/* CS:GO Category Cases & Squad Scoreboard Dock */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/15 bg-slate-950/55 p-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {TONIGHT_CATEGORIES.map((cat) => {
              const active = cat.id === category;
              const count = allDares.filter((d) => {
                if (cat.id !== 'all' && d.category !== cat.id) return false;
                if (hardcoreOnly && d.chaosLevel < 4) return false;
                return true;
              }).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => setCategory(cat.id)}
                  className={`area-pill inline-flex items-center gap-1.5 ${active ? 'is-active' : ''}`}
                  style={
                    active
                      ? ({ borderColor: cat.accent, boxShadow: `0 0 12px ${cat.accent}44` } as CSSProperties)
                      : undefined
                  }
                >
                  <Flame size={13} style={{ color: cat.accent }} aria-hidden="true" />
                  <span>{vi ? cat.labelVi : cat.labelEn}</span>
                  <span className="text-[11px] opacity-80">({count})</span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={spinning}
              onClick={() => setCustomModalOpen(true)}
              className="continue-button border-fuchsia-400/40 bg-fuchsia-500/15 py-1.5 text-xs text-fuchsia-100 hover:bg-fuchsia-500/25"
            >
              <Plus size={14} aria-hidden="true" />
              <span>{vi ? 'Chế kèo riêng' : 'Add custom dare'}</span>
            </button>
            {hasAnyScores && (
              <button
                type="button"
                disabled={spinning}
                onClick={handleResetScoreboard}
                className="text-xs text-amber-300/90 underline decoration-dotted hover:text-amber-200 disabled:opacity-50"
              >
                {vi ? 'Reset Bảng Phong Thần' : 'Reset scores'}
              </button>
            )}
            <button
              type="button"
              disabled={spinning}
              onClick={handleResetTargets}
              className="text-xs text-slate-400 underline decoration-dotted hover:text-white disabled:opacity-50"
            >
              {vi ? 'Khôi phục nhóm' : 'Reset squad'}
            </button>
          </div>
        </div>

        {/* Squad members + live Chiến thần / Sủi kèo badges */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-slate-400">
            {vi ? 'Thành viên & Phong Thần:' : 'Squad & Scores:'}
          </span>
          {targets.map((name) => {
            const score = scoreboard[name];
            return (
              <span
                key={name}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold transition-colors ${
                  selectedTarget === name
                    ? 'border-amber-400/65 bg-amber-500/20 text-amber-100'
                    : 'border-white/12 bg-white/5 text-slate-200'
                }`}
              >
                <button
                  type="button"
                  disabled={spinning}
                  onClick={() => setSelectedTarget(selectedTarget === name ? 'random' : name)}
                >
                  {name}
                </button>
                {score && score.done > 0 && (
                  <span
                    className="rounded-full bg-emerald-500/25 px-1.5 text-[10px] font-bold text-emerald-300"
                    title={vi ? 'Số kèo đã chốt thành công' : 'Dares completed'}
                  >
                    🔥{score.done}
                  </span>
                )}
                {score && score.chicken > 0 && (
                  <span
                    className="rounded-full bg-rose-500/25 px-1.5 text-[10px] font-bold text-rose-300"
                    title={vi ? 'Số lần sủi kèo' : 'Chickened out'}
                  >
                    🐔{score.chicken}
                  </span>
                )}
                {targets.length > 1 && (
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => handleRemoveTarget(name)}
                    aria-label={`Remove ${name}`}
                    className="text-slate-400 hover:text-rose-300"
                  >
                    <Trash2 size={10} aria-hidden="true" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      </div>

      {/* Exact Flagship CS:GO Case Reel with Bespoke Neon Artworks */}
      <section
        ref={casePanelRef}
        className={`case-panel liquid-glass relative ${finale ? 'is-finale' : ''}`}
        aria-label={vi ? 'Vòng quay kèo tối nay và trêu ai' : 'Tonight meme roulette'}
      >
        <div
          className={`reel-window ${moving ? 'is-spinning' : ''} ${fastNeedle ? 'is-fast' : ''}`}
          ref={viewportRef}
        >
          <div className="selector-glow-beam" aria-hidden="true" />
          <div className="selector-line" aria-hidden="true" />
          <div className="reel-track" ref={attachTrack}>
            {reel
              .filter(({ id }) => id >= visibleStart && id < visibleStart + 12)
              .map(({ id, dare, target }) => {
                const rarity = chaosRarity(dare.chaosLevel);
                return (
                  <div
                    key={id}
                    className="food-card"
                    data-slot-id={id}
                    style={
                      {
                        '--rarity': TIER_COLORS[rarity],
                        position: 'absolute',
                        left: id * STEP,
                      } as CSSProperties
                    }
                  >
                    <div className="card-photo">
                      <MemeVisualCard dare={dare} target={target} variant="reel" />
                    </div>
                    <div className="card-copy">
                      <strong>{vi ? dare.titleVi : dare.titleEn}</strong>
                      <span>{vi ? dare.memeQuoteVi : dare.memeQuoteEn}</span>
                    </div>
                  </div>
                );
              })}
          </div>
          <div className="reel-fade left" aria-hidden="true" />
          <div className="reel-fade right" aria-hidden="true" />
        </div>
      </section>

      {/* Exact Flagship Control Bar */}
      <div className="control-bar liquid-glass">
        <div className="filters">
          <div className="budget">
            <label id="target-member-label">
              <Target size={14} aria-hidden="true" />
              <span>{vi ? 'Chọn thành viên bị trêu' : 'Choose target'}</span>
            </label>
            <div className="budget-inputs">
              <Select
                value={selectedTarget}
                onValueChange={(v) => setSelectedTarget(v ?? 'random')}
                disabled={spinning}
              >
                <SelectTrigger aria-labelledby="target-member-label">
                  <SelectValue>
                    {selectedTarget === 'random'
                      ? vi ? 'Random cả nhóm' : 'Random squad member'
                      : selectedTarget}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="random">
                    <Dices size={14} className="text-amber-300" aria-hidden="true" />
                    <span>{vi ? 'Random cả nhóm' : 'Random squad member'}</span>
                  </SelectItem>
                  {targets.map((name) => (
                    <SelectItem key={name} value={name}>
                      <Users size={14} className="text-fuchsia-300" aria-hidden="true" />
                      <span>{name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <form onSubmit={handleAddTarget} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newTarget}
                  disabled={spinning}
                  onChange={(e) => setNewTarget(e.target.value)}
                  placeholder={vi ? '+ Thêm bạn mới…' : '+ Add friend…'}
                  className="h-11 w-36 rounded-xl border border-white/15 bg-slate-900/90 px-3 text-xs text-white placeholder:text-slate-400 focus:border-fuchsia-400/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={spinning}
                  className="continue-button h-11 px-3 text-xs"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>{vi ? 'Thêm' : 'Add'}</span>
                </button>
              </form>
            </div>
            <small className="spend-note">
              {vi
                ? 'Chọn "Random cả nhóm" để bốc ngẫu nhiên nạn nhân (Khang, Tú, Tuấn, Dũng, Thiên…) kèm luật phạt nếu sủi kèo.'
                : 'Spin randomly across the whole squad with built-in bailout penalties.'}
            </small>
          </div>

          <div className="filter-toggles">
            <label className="filter-switch">
              <Switch
                checked={withLocation}
                onCheckedChange={setWithLocation}
                disabled={spinning}
                aria-label={vi ? 'Ghép thêm địa điểm Mậu A' : 'Combo with Mau A location'}
              />
              <span>
                <span
                  className="dish-icon-orb"
                  aria-hidden="true"
                  style={{ '--orb-color': '#38bdf8', width: 24, height: 24 } as CSSProperties}
                >
                  <MapPin size={13} />
                </span>
                {vi ? 'Ghép địa điểm Mậu A' : 'Add Mau A Spot'}
              </span>
            </label>
            <label className="filter-switch">
              <Switch
                checked={hardcoreOnly}
                onCheckedChange={setHardcoreOnly}
                disabled={spinning}
                aria-label={vi ? 'Chỉ quay kèo gắt Lv.4–5' : 'Hardcore dares only'}
              />
              <span>
                <span
                  className="dish-icon-orb"
                  aria-hidden="true"
                  style={{ '--orb-color': '#f43f5e', width: 24, height: 24 } as CSSProperties}
                >
                  <Flame size={13} />
                </span>
                {vi ? 'Chỉ kèo gắt (Lv.4–5)' : 'Hardcore (Lv.4–5)'}
              </span>
            </label>
          </div>
        </div>

        <div className="open-wrap">
          <button
            type="button"
            className="open-button"
            disabled={spinning || !filteredDares.length || !targets.length}
            onClick={spinCombo}
          >
            {spinning ? (
              <Sparkles size={20} aria-hidden="true" />
            ) : (
              <PackageOpen size={20} aria-hidden="true" />
            )}
            <span>
              {spinning
                ? t.opening
                : winner
                  ? vi ? 'Quay kèo chất khác' : 'Spin another dare'
                  : vi ? 'Mở hòm Kèo Tối Nay' : 'Open Tonight Case'}
            </span>
            {spinning && <AudioLines size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Exact Flagship Inventory Grid of Visual CS:GO Neon Meme Cards */}
      <section className="inventory" aria-labelledby="tonight-inventory-heading">
        <div className="section-heading">
          <div className="inventory-title-row">
            <h2 id="tonight-inventory-heading">
              <Laugh size={20} className="text-fuchsia-300" aria-hidden="true" />
              <span>{vi ? 'Kho kèo chất trong hòm tối nay' : 'Tonight dares in case'}</span>
              <span className="section-count">
                {filteredDares.length} {vi ? 'kèo' : 'dares'}
              </span>
            </h2>
          </div>
          <div className="rarity-legend">
            {t.tiers.map((tier, i) => {
              const LIcon = TIER_ICONS[i];
              return (
                <span key={tier}>
                  <LIcon size={12} color={TIER_COLORS[i]} aria-hidden="true" />
                  <i style={{ background: TIER_COLORS[i] }} />
                  {vi ? `Độ cháy Lv.${i + 1}` : `Chaos Lv.${i + 1}`}
                </span>
              );
            })}
          </div>
        </div>

        <div className="inventory-grid">
          {filteredDares.map((dare) => {
            const rarity = chaosRarity(dare.chaosLevel);
            return (
              <button
                key={dare.id}
                type="button"
                className="food-card small"
                style={{ '--rarity': TIER_COLORS[rarity] } as CSSProperties}
                onClick={() => setPreviewDare(dare)}
              >
                <div className="card-photo">
                  <MemeVisualCard
                    dare={dare}
                    target={selectedTarget === 'random' ? undefined : selectedTarget}
                    variant="grid"
                  />
                </div>
                <div className="card-copy">
                  <strong>{vi ? dare.titleVi : dare.titleEn}</strong>
                  <span>
                    {dare.timerSec}s · {dare.custom ? (vi ? 'Tự chế' : 'Custom') : dare.tag}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Flagship CS:GO Winner Dialog with Timer, Bailout Penalty & Scoreboard Verdict */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className={`winner-dialog liquid-glass ${winner ? `tier-${chaosRarity(winner.dare.chaosLevel)}` : ''}`}
          showCloseButton={false}
        >
          {winner && (
            <>
              <div className="sheet-grabber" aria-hidden="true" />
              <div className="winner-header">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="winner-label">
                      {vi ? `🎯 NẠN NHÂN CHỐT KÈO: ${winner.target}` : `🎯 TARGET LOCKED: ${winner.target}`}
                    </span>
                    <DialogTitle className="winner-title">
                      <span className={winner.dare.chaosLevel >= 4 ? 'tier3-grad' : undefined}>
                        {vi ? winner.dare.titleVi : winner.dare.titleEn}
                      </span>
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {winner.dare.tag} · {vi ? 'Độ cháy' : 'Chaos'} {'🔥'.repeat(winner.dare.chaosLevel)}
                    </DialogDescription>
                  </div>
                  <button
                    type="button"
                    className="continue-button px-3"
                    onClick={() => setDialogOpen(false)}
                    aria-label={t.previewClose}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                className="winner-stage"
                style={{ '--rarity': TIER_COLORS[chaosRarity(winner.dare.chaosLevel)] } as CSSProperties}
              >
                <div className="tier-ripple" aria-hidden="true" />
                {winner.dare.chaosLevel >= 4 && <div className="tier-rays" aria-hidden="true" />}
                <div className="winner-card-frame">
                  {winner.dare.chaosLevel === 5 && (
                    <span className="crown-drop" aria-hidden="true">
                      <Crown size={26} />
                    </span>
                  )}
                  <div className="h-[200px] w-[200px] overflow-hidden rounded-2xl border border-white/15">
                    <MemeVisualCard dare={winner.dare} target={winner.target} variant="showcase" />
                  </div>
                </div>
              </div>

              {winner.spot && (
                <div className="mx-1 mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/35 bg-sky-500/12 px-3 py-2 text-xs text-sky-100">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <MapPin size={14} className="text-sky-300" aria-hidden="true" />
                    <span>
                      {vi ? 'Địa điểm thực hiện:' : 'Execute at:'}{' '}
                      <strong>{vi ? winner.spot.name : winner.spot.nameEn}</strong> ({winner.spot.area})
                    </span>
                  </span>
                  <a
                    href={hangoutDirectionsUrl(winner.spot)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-sky-300 underline hover:text-sky-200"
                  >
                    <Navigation size={12} aria-hidden="true" />
                    <span>{vi ? 'Chỉ đường' : 'Map'}</span>
                  </a>
                </div>
              )}

              <p className="winner-note mb-2.5">{vi ? winner.dare.detailVi : winner.dare.detailEn}</p>

              {/* Bailout Penalty Alert */}
              <div className="mb-2.5 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-100">
                <ShieldAlert size={16} className="mt-0.5 shrink-0 text-rose-400" aria-hidden="true" />
                <div>
                  <strong className="text-rose-200">
                    {vi ? 'LUẬT PHẠT NẾU SỦI KÈO: ' : 'BAILOUT PENALTY: '}
                  </strong>
                  <span>{vi ? winner.dare.penaltyVi : winner.dare.penaltyEn}</span>
                </div>
              </div>

              {/* Live Challenge Countdown Timer */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-200">
                  <Timer size={15} className={timerRunning ? 'animate-pulse text-amber-300' : 'text-amber-300'} aria-hidden="true" />
                  <span>
                    {timerLeft === 0 && !timerRunning
                      ? vi ? '⏰ HẾT GIỜ! Chấm điểm ngay!' : '⏰ TIME UP!'
                      : vi
                        ? `Đếm ngược thực hiện: ${timerLeft}s`
                        : `Countdown: ${timerLeft}s`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (timerLeft === 0) setTimerLeft(winner.dare.timerSec);
                      setTimerRunning((r) => !r);
                    }}
                    className="rounded-full border border-amber-300/45 bg-amber-400/20 px-3 py-1 text-[11px] font-bold text-amber-100 hover:bg-amber-400/30"
                  >
                    {timerRunning
                      ? vi ? 'Tạm dừng' : 'Pause'
                      : timerLeft === 0
                        ? vi ? 'Chạy lại' : 'Restart'
                        : vi ? 'Bắt đầu bấm giờ' : 'Start timer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerLeft(winner.dare.timerSec);
                    }}
                    className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-white/10"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Live Squad Verdict Buttons (Chiến thần vs Sủi kèo) */}
              <div className="mb-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={Boolean(verdictGiven)}
                  onClick={() => handleVerdict('done')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                    verdictGiven === 'done'
                      ? 'border-emerald-400 bg-emerald-500/30 text-emerald-100'
                      : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-45'
                  }`}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>
                    {verdictGiven === 'done'
                      ? vi ? `🔥 +1 Chiến thần (${winner.target})` : `🔥 +1 MVP (${winner.target})`
                      : vi ? 'Đã chốt kèo (+1 Chiến thần)' : 'Completed (+1 MVP)'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(verdictGiven)}
                  onClick={() => handleVerdict('chicken')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                    verdictGiven === 'chicken'
                      ? 'border-rose-400 bg-rose-500/30 text-rose-100'
                      : 'border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25 disabled:opacity-45'
                  }`}
                >
                  <span>🐔</span>
                  <span>
                    {verdictGiven === 'chicken'
                      ? vi ? `Đã ghi sổ Sủi kèo (${winner.target})` : `Logged Chicken (${winner.target})`
                      : vi ? 'Sủi kèo (+1 Gà)' : 'Chickened out (+1)'}
                  </span>
                </button>
              </div>

              <p className="mb-3 text-center text-xs italic text-amber-200/90">
                {vi ? winner.dare.memeQuoteVi : winner.dare.memeQuoteEn}
              </p>

              <div className="winner-actions">
                <button
                  type="button"
                  className="continue-button"
                  onClick={() => handleCopyMeme(winner)}
                >
                  {copied ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
                  <span>
                    {copied
                      ? vi ? 'Đã copy gửi nhóm!' : 'Copied!'
                      : vi ? 'Copy kèo gửi nhóm' : 'Copy dare'}
                  </span>
                </button>
                <button
                  type="button"
                  className="continue-button"
                  onClick={() => {
                    setDialogOpen(false);
                    spinCombo();
                  }}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>{vi ? 'Quay kèo khác' : 'Spin again'}</span>
                </button>
                <button
                  type="button"
                  className="continue-button"
                  onClick={() => setDialogOpen(false)}
                >
                  {t.previewClose}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Catalog Card Preview Dialog */}
      <Dialog open={Boolean(previewDare)} onOpenChange={(open) => !open && setPreviewDare(null)}>
        <DialogContent className="winner-dialog liquid-glass" showCloseButton={false}>
          {previewDare && (
            <>
              <div className="sheet-grabber" aria-hidden="true" />
              <div className="winner-header">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="winner-label">
                      {previewDare.tag} · {previewDare.timerSec}s
                    </span>
                    <DialogTitle className="winner-title">
                      {vi ? previewDare.titleVi : previewDare.titleEn}
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {vi ? 'Độ cháy:' : 'Chaos:'} {'🔥'.repeat(previewDare.chaosLevel)}
                    </DialogDescription>
                  </div>
                  <button
                    type="button"
                    className="continue-button px-3"
                    onClick={() => setPreviewDare(null)}
                    aria-label={t.previewClose}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div
                className="winner-stage"
                style={{ '--rarity': TIER_COLORS[chaosRarity(previewDare.chaosLevel)] } as CSSProperties}
              >
                <div className="winner-card-frame">
                  <div className="h-[190px] w-[190px] overflow-hidden rounded-2xl border border-white/15">
                    <MemeVisualCard
                      dare={previewDare}
                      target={selectedTarget === 'random' ? 'Khang · Tú · Tuấn · Dũng · Thiên' : selectedTarget}
                      variant="showcase"
                    />
                  </div>
                </div>
              </div>
              <p className="winner-note mb-2.5">{vi ? previewDare.detailVi : previewDare.detailEn}</p>
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-100">
                <ShieldAlert size={15} className="mt-0.5 shrink-0 text-rose-400" aria-hidden="true" />
                <div>
                  <strong>{vi ? 'Luật phạt nếu sủi: ' : 'Penalty: '}</strong>
                  <span>{vi ? previewDare.penaltyVi : previewDare.penaltyEn}</span>
                </div>
              </div>
              <p className="mb-3 text-center text-xs italic text-amber-200/90">
                {vi ? previewDare.memeQuoteVi : previewDare.memeQuoteEn}
              </p>
              <div className="winner-actions">
                {previewDare.custom && (
                  <button
                    type="button"
                    className="continue-button border-rose-400/40 bg-rose-500/15 text-rose-200"
                    onClick={() => handleDeleteCustomDare(previewDare.id)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>{vi ? 'Xóa kèo tự chế' : 'Delete custom dare'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="continue-button"
                  onClick={() => setPreviewDare(null)}
                >
                  {t.previewClose}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Custom Dare Creator Modal */}
      <Dialog open={customModalOpen} onOpenChange={setCustomModalOpen}>
        <DialogContent className="winner-dialog liquid-glass" showCloseButton={false}>
          <div className="sheet-grabber" aria-hidden="true" />
          <div className="winner-header mb-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="winner-label">{vi ? 'TỰ CHẾ KÈO NỘI BỘ' : 'CUSTOM SQUAD DARE'}</span>
                <DialogTitle className="winner-title">
                  {vi ? 'Thêm kèo mới cho hội Khang, Tú, Tuấn, Dũng, Thiên' : 'Add a custom squad dare'}
                </DialogTitle>
                <DialogDescription className="winner-description">
                  {vi
                    ? 'Kèo tự chế sẽ được đưa thẳng vào vòng quay CS:GO và lưu trên máy này.'
                    : 'Saved locally and added directly into the CS:GO reel.'}
                </DialogDescription>
              </div>
              <button
                type="button"
                className="continue-button px-3"
                onClick={() => setCustomModalOpen(false)}
                aria-label={t.previewClose}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <form onSubmit={handleAddCustomDare} className="flex flex-col gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-200">
                {vi ? 'Nội dung kèo / thử thách *' : 'Dare title *'}
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={vi ? 'VD: Bắt thằng Khang hát 1 đoạn nhạc Remix giữa quán…' : 'e.g. Sing a remix chorus loudly…'}
                className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-fuchsia-400/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-200">
                {vi ? 'Luật phạt nếu sủi kèo (tùy chọn)' : 'Bailout penalty (optional)'}
              </label>
              <input
                type="text"
                maxLength={120}
                value={customPenalty}
                onChange={(e) => setCustomPenalty(e.target.value)}
                placeholder={vi ? 'VD: Sủi kèo = Bao cả hội 1 lượt Milo dầm Chú Thắng!' : 'e.g. Buy Milo for the squad!'}
                className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-fuchsia-400/60 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-200">
                  {vi ? 'Nhóm hòm' : 'Category'}
                </label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as TonightCategory)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2.5 text-xs text-white focus:border-fuchsia-400/60 focus:outline-none"
                >
                  {TONIGHT_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {vi ? c.labelVi : c.labelEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-200">
                  {vi ? 'Độ cháy' : 'Chaos level'}
                </label>
                <select
                  value={customChaos}
                  onChange={(e) => setCustomChaos(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2.5 text-xs text-white focus:border-fuchsia-400/60 focus:outline-none"
                >
                  {[1, 2, 3, 4, 5].map((lv) => (
                    <option key={lv} value={lv}>
                      Lv.{lv} {'🔥'.repeat(lv)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="winner-actions mt-2">
              <button
                type="submit"
                className="continue-button border-fuchsia-400/50 bg-fuchsia-500/25 text-fuchsia-100 hover:bg-fuchsia-500/35"
              >
                <Plus size={15} aria-hidden="true" />
                <span>{vi ? 'Thêm vào hòm CS:GO' : 'Add to CS:GO case'}</span>
              </button>
              <button
                type="button"
                className="continue-button"
                onClick={() => setCustomModalOpen(false)}
              >
                {t.previewClose}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
