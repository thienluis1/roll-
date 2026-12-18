import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import {
  AudioLines,
  Check,
  Crown,
  Dices,
  Flame,
  Laugh,
  PackageOpen,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Target,
  Trash2,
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
import { TIER_COLORS } from '@/components/food-media';
import { TIER_ICONS } from '@/components/result-dialogs';
import { createSpinProfile, spinProgress, stopFraction } from '@/lib/case-mechanics';
import { copy, type Language } from '@/lib/i18n';
import {
  DEFAULT_PRANK_TARGETS,
  TONIGHT_CATEGORIES,
  TONIGHT_MEME_DARES,
  loadPrankTargets,
  pickTonightCombo,
  savePrankTargets,
  type TonightCategory,
  type TonightMemeDare,
} from '@/lib/tonight-memes';

const STEP = 254;
const TILE_W = 240;

type SoundEvent =
  | 'csgo_ui_crate_open'
  | 'csgo_ui_crate_item_scroll'
  | 'item_reveal3_rare'
  | 'item_reveal4_mythical'
  | 'item_reveal5_legendary'
  | 'item_reveal6_ancient';

function chaosRarity(level: TonightMemeDare['chaosLevel']): 0 | 1 | 2 | 3 | 4 {
  return Math.max(0, Math.min(4, level - 1)) as 0 | 1 | 2 | 3 | 4;
}

function MemeVisualPlate({
  dare,
  target,
  large = false,
}: {
  dare: TonightMemeDare;
  target: string;
  large?: boolean;
}) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center"
      style={{
        background: `radial-gradient(circle at 50% 28%, ${dare.accent}44, #0c1222 76%)`,
      }}
    >
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-black tracking-wider text-slate-950"
        style={{ background: dare.accent, fontSize: large ? 12 : 10 }}
      >
        <Zap size={large ? 13 : 10} aria-hidden="true" />
        <span>{dare.tag}</span>
      </span>
      <div
        className={`font-black leading-tight text-white ${large ? 'text-2xl' : 'text-base'}`}
      >
        🎯 {target}
      </div>
      <div className={large ? 'text-lg' : 'text-xs'}>{'🔥'.repeat(dare.chaosLevel)}</div>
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
  const [selectedTarget, setSelectedTarget] = useState<string>('random');
  const [newTarget, setNewTarget] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [moving, setMoving] = useState(false);
  const [finale, setFinale] = useState(false);
  const [fastNeedle, setFastNeedle] = useState(false);
  const [winner, setWinner] = useState<{ dare: TonightMemeDare; target: string } | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewDare, setPreviewDare] = useState<TonightMemeDare | null>(null);
  const [copied, setCopied] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [visibleStart, setVisibleStart] = useState(0);

  const filteredDares = useMemo(
    () =>
      category === 'all'
        ? TONIGHT_MEME_DARES
        : TONIGHT_MEME_DARES.filter((d) => d.category === category),
    [category],
  );

  const [reel, setReel] = useState<Array<{ id: number; dare: TonightMemeDare; target: string }>>(() =>
    Array.from({ length: 12 }, (_, id) => ({
      id,
      dare: TONIGHT_MEME_DARES[id % TONIGHT_MEME_DARES.length],
      target: DEFAULT_PRANK_TARGETS[id % DEFAULT_PRANK_TARGETS.length],
    })),
  );

  const casePanelRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(-400);
  const frameRef = useRef(0);
  const busyRef = useRef(false);
  const lastDareIdRef = useRef<string | null>(null);
  const lastTargetRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number>(0);

  const attachTrack = useCallback((node: HTMLDivElement | null) => {
    trackRef.current = node;
    if (node) node.style.transform = `translate3d(${posRef.current}px,0,0)`;
  }, []);

  useEffect(() => {
    setTargets(loadPrankTargets());
    return () => {
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    onSpinningChange?.(spinning);
  }, [spinning, onSpinningChange]);

  useEffect(() => {
    if (spinning || !filteredDares.length || !targets.length) return;
    posRef.current = -400;
    setVisibleStart(0);
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${posRef.current}px,0,0)`;
    }
    setReel(
      Array.from({ length: 12 }, (_, id) => ({
        id,
        dare: filteredDares[id % filteredDares.length],
        target: selectedTarget === 'random' ? targets[id % targets.length] : selectedTarget,
      })),
    );
  }, [filteredDares, targets, selectedTarget, spinning]);

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTarget.trim().slice(0, 32);
    if (!cleaned) return;
    if (targets.some((x) => x.toLowerCase() === cleaned.toLowerCase())) {
      setNewTarget('');
      return;
    }
    const next = [...targets, cleaned];
    setTargets(next);
    savePrankTargets(next);
    setNewTarget('');
  };

  const handleRemoveTarget = (name: string) => {
    if (targets.length <= 1) return;
    const next = targets.filter((x) => x !== name);
    setTargets(next);
    savePrankTargets(next);
    if (selectedTarget === name) setSelectedTarget('random');
  };

  const handleResetTargets = () => {
    setTargets(DEFAULT_PRANK_TARGETS);
    savePrankTargets(DEFAULT_PRANK_TARGETS);
    setSelectedTarget('random');
  };

  const spinCombo = () => {
    if (busyRef.current || !filteredDares.length || !targets.length || !viewportRef.current || !trackRef.current) {
      return;
    }
    const targetPool = selectedTarget === 'random' ? targets : [selectedTarget];
    const chosen = pickTonightCombo(
      filteredDares,
      targetPool,
      lastDareIdRef.current,
      selectedTarget === 'random' ? lastTargetRef.current : null,
    );
    if (!chosen) return;

    onUnlockSound?.();
    busyRef.current = true;
    lastDareIdRef.current = chosen.dare.id;
    lastTargetRef.current = chosen.target;

    const width = viewportRef.current.clientWidth;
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
        const dare = alt[Math.floor(Math.random() * alt.length)];
        const target =
          selectedTarget === 'random'
            ? targets[Math.floor(Math.random() * targets.length)]
            : selectedTarget;
        items.push({ id, dare, target });
        prevDareId = dare.id;
      }
    }

    const itemById = new Map(items.map((it) => [it.id, it.dare]));

    flushSync(() => {
      setCopied(false);
      setDialogOpen(false);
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

  const handleCopyMeme = async (combo: { dare: TonightMemeDare; target: string }) => {
    const title = vi ? combo.dare.titleVi : combo.dare.titleEn;
    const detail = vi ? combo.dare.detailVi : combo.dare.detailEn;
    const quote = vi ? combo.dare.memeQuoteVi : combo.dare.memeQuoteEn;
    const text = vi
      ? `🔥 KÈO TỐI NAY [${combo.dare.tag}]\n🎯 Thành viên bị trêu: ${combo.target}\n⚡ Nhiệm vụ: ${title}\n📝 Chi tiết: ${detail}\n💬 ${quote}`
      : `🔥 TONIGHT'S DARE [${combo.dare.tag}]\n🎯 Target: ${combo.target}\n⚡ Mission: ${title}\n📝 ${detail}\n💬 ${quote}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const activeCategoryMeta = TONIGHT_CATEGORIES.find((c) => c.id === category) ?? TONIGHT_CATEGORIES[0];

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
            <strong>{vi ? activeCategoryMeta.labelVi : activeCategoryMeta.labelEn}</strong>
          </span>
          <span className="hero-chip">
            <Users size={14} aria-hidden="true" />
            <strong>
              {vi ? 'Nhóm:' : 'Squad:'} {targets.slice(0, 5).join(', ')}
              {targets.length > 5 ? ` +${targets.length - 5}` : ''}
            </strong>
          </span>
          <span className="hero-chip local-counter">
            <Dices size={14} aria-hidden="true" />
            {vi ? 'Đã bốc' : 'Rolled'} <strong>{spinCount}</strong> {vi ? 'kèo meme' : 'memes'}
          </span>
          {winner && !spinning && (
            <span className="hero-chip last-choice">
              <Target size={14} className="text-amber-300" aria-hidden="true" />
              <span>
                {vi ? 'Gần nhất:' : 'Last:'} <strong>{winner.target}</strong> · {winner.dare.tag}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* CS:GO Category & Squad Members Dock */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/15 bg-slate-950/55 p-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {TONIGHT_CATEGORIES.map((cat) => {
              const active = cat.id === category;
              const count =
                cat.id === 'all'
                  ? TONIGHT_MEME_DARES.length
                  : TONIGHT_MEME_DARES.filter((d) => d.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => setCategory(cat.id)}
                  className={`area-pill inline-flex items-center gap-1.5 ${active ? 'is-active' : ''}`}
                >
                  <Flame size={13} className="text-fuchsia-400" aria-hidden="true" />
                  <span>{vi ? cat.labelVi : cat.labelEn}</span>
                  <span className="text-[11px] opacity-80">({count})</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={handleResetTargets}
            className="text-xs text-slate-400 underline decoration-dotted hover:text-white disabled:opacity-50"
          >
            {vi ? 'Khôi phục Khang, Tú, Tuấn, Dũng, Thiên' : 'Reset squad'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-semibold text-slate-400">
            {vi ? 'Thành viên nhóm:' : 'Squad:'}
          </span>
          {targets.map((name) => (
            <span
              key={name}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                selectedTarget === name
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-white/5 text-slate-200'
              }`}
            >
              <button
                type="button"
                disabled={spinning}
                onClick={() => setSelectedTarget(selectedTarget === name ? 'random' : name)}
              >
                {name}
              </button>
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
          ))}
        </div>
      </div>

      {/* Exact Flagship CS:GO Case Reel */}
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
                      <MemeVisualPlate dare={dare} target={target} />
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
                  placeholder={vi ? '+ Thêm tên bạn…' : '+ Add friend…'}
                  className="h-10 w-36 rounded-xl border border-white/15 bg-slate-900/90 px-3 text-xs text-white placeholder:text-slate-400 focus:border-fuchsia-400/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={spinning}
                  className="continue-button h-10 px-3 text-xs"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>{vi ? 'Thêm' : 'Add'}</span>
                </button>
              </form>
            </div>
            <small className="spend-note">
              {vi
                ? 'Chọn "Random cả nhóm" để quay đồng thời thành viên (Khang, Tú, Tuấn, Dũng, Thiên…) + kèo meme.'
                : 'Select random to spin both target and meme dare together.'}
            </small>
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
                  ? vi ? 'Quay kèo meme khác' : 'Spin another dare'
                  : vi ? 'Mở hòm Kèo Tối Nay' : 'Open Tonight Case'}
            </span>
            {spinning && <AudioLines size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Exact Flagship Inventory Grid of Meme Cards */}
      <section className="inventory" aria-labelledby="tonight-inventory-heading">
        <div className="section-heading">
          <div className="inventory-title-row">
            <h2 id="tonight-inventory-heading">
              <Laugh size={20} className="text-fuchsia-300" aria-hidden="true" />
              <span>{vi ? 'Kèo Meme trong hòm tối nay' : 'Meme dares in case'}</span>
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
                  {vi ? `Lầy Lv.${i + 1}` : `Chaos Lv.${i + 1}`}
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
                  <MemeVisualPlate
                    dare={dare}
                    target={selectedTarget === 'random' ? (vi ? 'Random' : 'Random') : selectedTarget}
                  />
                </div>
                <div className="card-copy">
                  <strong>{vi ? dare.titleVi : dare.titleEn}</strong>
                  <span>{dare.tag} · {'🔥'.repeat(dare.chaosLevel)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Flagship Winner Dialog */}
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
                      {vi ? `🎯 Nạn nhân chốt kèo: ${winner.target}` : `🎯 Target locked: ${winner.target}`}
                    </span>
                    <DialogTitle className="winner-title">
                      <span className={winner.dare.chaosLevel >= 4 ? 'tier3-grad' : undefined}>
                        {vi ? winner.dare.titleVi : winner.dare.titleEn}
                      </span>
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {winner.dare.tag} · {vi ? 'Độ lầy' : 'Chaos'} {'🔥'.repeat(winner.dare.chaosLevel)}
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
                {!reducedMotion && <div className="tier-rays" aria-hidden="true" />}
                {winner.dare.chaosLevel === 5 && (
                  <div className="crown-drop" aria-hidden="true">
                    <Crown size={20} />
                  </div>
                )}
                <div
                  className="winner-art card-photo"
                  style={{ '--rarity': TIER_COLORS[chaosRarity(winner.dare.chaosLevel)] } as CSSProperties}
                >
                  <MemeVisualPlate dare={winner.dare} target={winner.target} large />
                </div>
              </div>

              <div
                className="winner-meta-row"
                style={{ '--rarity': TIER_COLORS[chaosRarity(winner.dare.chaosLevel)] } as CSSProperties}
              >
                <p className="m-0 text-sm text-slate-200">
                  {vi ? winner.dare.detailVi : winner.dare.detailEn}
                </p>
                <p className="winner-quip">{vi ? winner.dare.memeQuoteVi : winner.dare.memeQuoteEn}</p>
              </div>

              <div className="winner-actions">
                <div className="winner-actions-left">
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => handleCopyMeme(winner)}
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                    <span>{copied ? t.copied : vi ? 'Copy kèo gửi nhóm' : 'Copy dare'}</span>
                  </button>
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => {
                      setDialogOpen(false);
                      requestAnimationFrame(() => spinCombo());
                    }}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>{t.spinAgainShort}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Meme Preview Dialog */}
      <Dialog open={previewDare !== null} onOpenChange={(o) => !o && setPreviewDare(null)}>
        <DialogContent className="winner-dialog liquid-glass" showCloseButton={false}>
          {previewDare && (
            <>
              <div className="winner-header">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <DialogTitle className="winner-title">
                      {vi ? previewDare.titleVi : previewDare.titleEn}
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {previewDare.tag} · {'🔥'.repeat(previewDare.chaosLevel)}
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
                className="winner-art card-photo"
                style={{ '--rarity': TIER_COLORS[chaosRarity(previewDare.chaosLevel)] } as CSSProperties}
              >
                <MemeVisualPlate
                  dare={previewDare}
                  target={selectedTarget === 'random' ? targets[0] : selectedTarget}
                  large
                />
              </div>
              <p className="m-0 text-sm text-slate-200">
                {vi ? previewDare.detailVi : previewDare.detailEn}
              </p>
              <p className="winner-quip">{vi ? previewDare.memeQuoteVi : previewDare.memeQuoteEn}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
