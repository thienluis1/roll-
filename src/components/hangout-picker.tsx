import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import {
  AudioLines,
  Check,
  Compass,
  Crown,
  Dices,
  MapPin,
  Navigation,
  PackageOpen,
  RotateCcw,
  Share2,
  Sparkles,
  Users,
  X,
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
import {
  HANGOUT_CATEGORIES,
  HANGOUT_SPOTS,
  hangoutDirectionsUrl,
  pickRandomHangout,
  type HangoutCategory,
  type HangoutSpot,
} from '@/lib/hangouts';
import { copy, type Language } from '@/lib/i18n';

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

export function HangoutPickerSection({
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
  const [category, setCategory] = useState<'all' | HangoutCategory>('all');
  const [gpsOnly, setGpsOnly] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [moving, setMoving] = useState(false);
  const [finale, setFinale] = useState(false);
  const [fastNeedle, setFastNeedle] = useState(false);
  const [winner, setWinner] = useState<HangoutSpot | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [previewSpot, setPreviewSpot] = useState<HangoutSpot | null>(null);
  const [copied, setCopied] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [visibleStart, setVisibleStart] = useState(0);

  const filteredSpots = useMemo(
    () =>
      HANGOUT_SPOTS.filter(
        (s) => (category === 'all' || s.category === category) && (!gpsOnly || Boolean(s.coordinates)),
      ),
    [category, gpsOnly],
  );

  const [reel, setReel] = useState<Array<{ id: number; spot: HangoutSpot }>>(() =>
    Array.from({ length: 12 }, (_, id) => ({
      id,
      spot: HANGOUT_SPOTS[id % HANGOUT_SPOTS.length],
    })),
  );

  const casePanelRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(-400);
  const frameRef = useRef(0);
  const busyRef = useRef(false);
  const lastWinnerIdRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number>(0);

  const attachTrack = useCallback((node: HTMLDivElement | null) => {
    trackRef.current = node;
    if (node) node.style.transform = `translate3d(${posRef.current}px,0,0)`;
  }, []);

  useEffect(() => {
    onSpinningChange?.(spinning);
  }, [spinning, onSpinningChange]);

  useEffect(() => {
    if (spinning || !filteredSpots.length) return;
    posRef.current = -400;
    setVisibleStart(0);
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${posRef.current}px,0,0)`;
    }
    setReel(
      Array.from({ length: 12 }, (_, id) => ({
        id,
        spot: filteredSpots[id % filteredSpots.length],
      })),
    );
  }, [filteredSpots, spinning]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const spinHangout = () => {
    if (busyRef.current || !filteredSpots.length || !viewportRef.current || !trackRef.current) {
      return;
    }
    const chosen = pickRandomHangout(filteredSpots, lastWinnerIdRef.current);
    if (!chosen) return;

    onUnlockSound?.();
    busyRef.current = true;
    lastWinnerIdRef.current = chosen.id;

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
    let prevSpot: HangoutSpot | null = items.length ? items[items.length - 1].spot : null;

    for (let id = lastId + 1; id <= targetSlot + 4; id++) {
      let spot: HangoutSpot;
      if (id === targetSlot) {
        spot = chosen;
      } else {
        const alt =
          filteredSpots.length > 1
            ? filteredSpots.filter((s) => s.id !== prevSpot?.id)
            : filteredSpots;
        spot = alt[Math.floor(Math.random() * alt.length)];
      }
      items.push({ id, spot });
      prevSpot = spot;
    }

    const itemById = new Map(items.map((it) => [it.id, it.spot]));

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
          casePanelRef.current.style.setProperty('--ambient-rarity', TIER_COLORS[under.rarity]);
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

      const revealSound = (
        [
          'item_reveal3_rare',
          'item_reveal4_mythical',
          'item_reveal5_legendary',
          'item_reveal6_ancient',
          'item_reveal6_ancient',
        ] as const
      )[chosen.rarity];
      onPlaySound?.(revealSound);
    };
    frameRef.current = requestAnimationFrame(animate);
  };

  const handleShareSpot = async (spot: HangoutSpot) => {
    const label = vi ? spot.name : spot.nameEn;
    const mapUrl = hangoutDirectionsUrl(spot);
    const text = vi
      ? `Kèo đi chơi Mậu A: ${label} (${spot.area}) — ${spot.vibeVi}\nChỉ đường: ${mapUrl}`
      : `Mau A hangout pick: ${label} (${spot.area}) — ${spot.vibeEn}\nDirections: ${mapUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: label, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const activeCategoryMeta = HANGOUT_CATEGORIES.find((c) => c.id === category) ?? HANGOUT_CATEGORIES[0];

  return (
    <div id="hangout-section">
      <div className="intro">
        <div className="hero-bg-icons" aria-hidden="true">
          <Compass size={54} className="hero-bg-icon icon-a" />
          <MapPin size={48} className="hero-bg-icon icon-b" />
          <Users size={44} className="hero-bg-icon icon-c" />
        </div>
        <h1>{vi ? 'Hôm nay đi chơi đâu ở Mậu A?' : 'Where to hang out in Mau A?'}</h1>
        <div className="meta-bar">
          <span className="hero-chip is-active">
            <Compass size={14} aria-hidden="true" />
            <strong>{vi ? activeCategoryMeta.labelVi : activeCategoryMeta.labelEn}</strong>
          </span>
          <span className="hero-chip">
            <MapPin size={14} aria-hidden="true" />
            <strong>
              {filteredSpots.length} {vi ? 'địa điểm' : 'spots'}
            </strong>
          </span>
          <span className="hero-chip local-counter">
            <Dices size={14} aria-hidden="true" />
            {vi ? 'Đã quay' : 'Spun'} <strong>{spinCount}</strong> {vi ? 'lần (miễn phí)' : 'times (free)'}
          </span>
          {winner && !spinning && (
            <span className="hero-chip last-choice last-choice-chip">
              <span className="last-choice-thumb">
                <img
                  src={`${basePath}/${winner.art}`}
                  alt={vi ? winner.name : winner.nameEn}
                  className="h-full w-full object-cover"
                />
              </span>
              <span>
                {vi ? 'Gần nhất:' : 'Last pick:'} <strong>{vi ? winner.name : winner.nameEn}</strong>
              </span>
            </span>
          )}
        </div>
      </div>

      {/* CS:GO Category Case Dock — matching Food Case Dock */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/15 bg-slate-950/55 p-3.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {HANGOUT_CATEGORIES.map((cat) => {
              const active = cat.id === category;
              const count = HANGOUT_SPOTS.filter(
                (s) => (cat.id === 'all' || s.category === cat.id) && (!gpsOnly || Boolean(s.coordinates)),
              ).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => setCategory(cat.id)}
                  className={`area-pill inline-flex items-center gap-1.5 ${active ? 'is-active' : ''}`}
                >
                  <Compass size={13} className="text-sky-400" aria-hidden="true" />
                  <span>{vi ? cat.labelVi : cat.labelEn}</span>
                  <span className="text-[11px] opacity-80">({count})</span>
                </button>
              );
            })}
          </div>
          <span className="text-xs text-slate-300">
            {vi ? 'Quay tự do không tốn chìa · Tự tránh lặp điểm vừa quay' : 'Free spins · Anti-repeat enabled'}
          </span>
        </div>
      </div>

      {/* Exact Flagship CS:GO Case Reel */}
      <section
        ref={casePanelRef}
        className={`case-panel liquid-glass relative ${finale ? 'is-finale' : ''}`}
        aria-label={vi ? 'Vòng quay địa điểm đi chơi Mậu A' : 'Mau A hangout roulette'}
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
              .map(({ id, spot }) => (
                <div
                  key={id}
                  className="food-card"
                  data-slot-id={id}
                  style={
                    {
                      '--rarity': TIER_COLORS[spot.rarity],
                      position: 'absolute',
                      left: id * STEP,
                    } as CSSProperties
                  }
                >
                  <div className="card-photo">
                    <img
                      src={`${basePath}/${spot.art}`}
                      alt={vi ? spot.name : spot.nameEn}
                      width={640}
                      height={640}
                      className="food-art-img"
                    />
                    <span className="local-art-badge">{spot.area}</span>
                  </div>
                  <div className="card-copy">
                    <strong>{vi ? spot.name : spot.nameEn}</strong>
                    <span>{vi ? spot.vibeVi : spot.vibeEn}</span>
                  </div>
                </div>
              ))}
          </div>
          <div className="reel-fade left" aria-hidden="true" />
          <div className="reel-fade right" aria-hidden="true" />
        </div>
      </section>

      {/* Exact Flagship Control Bar */}
      <div className="control-bar liquid-glass">
        <div className="filters">
          <div className="budget">
            <label id="hangout-category-label">
              <Compass size={14} aria-hidden="true" />
              <span>{vi ? 'Khu vực / Loại địa điểm' : 'Area / Spot category'}</span>
            </label>
            <div className="budget-inputs">
              <Select
                value={category}
                onValueChange={(v) => setCategory((v as 'all' | HangoutCategory) ?? 'all')}
                disabled={spinning}
              >
                <SelectTrigger aria-labelledby="hangout-category-label">
                  <SelectValue>
                    {vi ? activeCategoryMeta.labelVi : activeCategoryMeta.labelEn}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {HANGOUT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      <Compass size={14} className="text-sky-300" aria-hidden="true" />
                      <span>{vi ? cat.labelVi : cat.labelEn}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <small className="spend-note">
              {vi
                ? 'Bao gồm Nhà anh em (Thenmenly, Tăng Đơ, Tâm Đơ, Thức Đơ), Khu Đô Thị, Công Viên Lãm Làng & các xã quanh Mậu A.'
                : 'Includes squad houses, Mau A Urban Area, Lam Lang Park & nearby communes.'}
            </small>
          </div>

          <div className="filter-toggles">
            <label className="filter-switch">
              <Switch
                checked={gpsOnly}
                onCheckedChange={setGpsOnly}
                disabled={spinning}
                aria-label={vi ? 'Chỉ địa điểm có ghim GPS chính xác' : 'GPS pin spots only'}
              />
              <span>
                <span
                  className="dish-icon-orb"
                  aria-hidden="true"
                  style={{ '--orb-color': '#38bdf8', width: 24, height: 24 } as CSSProperties}
                >
                  <MapPin size={13} />
                </span>
                {vi ? 'Chỉ điểm có ghim tọa độ GPS' : 'Exact GPS pin only'}
              </span>
            </label>
            <label className="filter-switch">
              <Switch
                checked={category === 'squad'}
                onCheckedChange={(checked) => setCategory(checked ? 'squad' : 'all')}
                disabled={spinning}
                aria-label={vi ? 'Chỉ quay nhà anh em' : 'Squad houses only'}
              />
              <span>
                <span
                  className="dish-icon-orb"
                  aria-hidden="true"
                  style={{ '--orb-color': '#f59e0b', width: 24, height: 24 } as CSSProperties}
                >
                  <Users size={13} />
                </span>
                {vi ? 'Chỉ quay Nhà anh em' : 'Squad houses only'}
              </span>
            </label>
          </div>
        </div>

        <div className="open-wrap">
          <button
            type="button"
            className="open-button"
            disabled={spinning || !filteredSpots.length}
            onClick={spinHangout}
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
                  ? vi ? 'Quay điểm khác' : 'Spin again'
                  : vi ? 'Mở kèo đi chơi' : 'Open hangout case'}
            </span>
            {spinning && <AudioLines size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Exact Flagship Inventory Grid */}
      <section className="inventory" aria-labelledby="hangout-inventory-heading">
        <div className="section-heading">
          <div className="inventory-title-row">
            <h2 id="hangout-inventory-heading">
              <Compass size={20} className="text-sky-300" aria-hidden="true" />
              <span>{vi ? 'Địa điểm trong hòm đi chơi' : 'Hangout spots in case'}</span>
              <span className="section-count">
                {filteredSpots.length} {vi ? 'địa điểm' : 'spots'}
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
                  {tier}
                </span>
              );
            })}
          </div>
        </div>
        <div className="inventory-grid">
          {filteredSpots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              className="food-card small"
              style={{ '--rarity': TIER_COLORS[spot.rarity] } as CSSProperties}
              onClick={() => setPreviewSpot(spot)}
            >
              <div className="card-photo">
                <img
                  src={`${basePath}/${spot.art}`}
                  alt={vi ? spot.name : spot.nameEn}
                  width={640}
                  height={640}
                  loading="lazy"
                  className="food-art-img"
                />
                <span className="local-art-badge">{spot.area}</span>
              </div>
              <div className="card-copy">
                <strong>{vi ? spot.name : spot.nameEn}</strong>
                <span>{vi ? spot.addressNoteVi : spot.addressNoteEn}</span>
                {spot.coordinates && (
                  <em className="card-local-note">
                    <MapPin size={10} aria-hidden="true" />
                    {vi ? 'Có ghim GPS' : 'GPS pin'}
                  </em>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Flagship Winner Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className={`winner-dialog liquid-glass ${winner ? `tier-${winner.rarity}` : ''}`}
          showCloseButton={false}
        >
          {winner && (
            <>
              <div className="sheet-grabber" aria-hidden="true" />
              <div className="winner-header">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="winner-label">
                      {vi ? 'Kèo đi chơi đã chốt!' : 'Hangout spot locked in!'}
                    </span>
                    <DialogTitle className="winner-title">
                      <span className={winner.rarity === 3 ? 'tier3-grad' : undefined}>
                        {vi ? winner.name : winner.nameEn}
                      </span>
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {vi ? winner.addressNoteVi : winner.addressNoteEn}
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
                style={{ '--rarity': TIER_COLORS[winner.rarity] } as CSSProperties}
              >
                {winner.rarity === 1 && !reducedMotion && <div className="tier-ripple" aria-hidden="true" />}
                {winner.rarity >= 2 && !reducedMotion && <div className="tier-rays" aria-hidden="true" />}
                {winner.rarity === 4 && (
                  <div className="crown-drop" aria-hidden="true">
                    <Crown size={20} />
                  </div>
                )}
                <div
                  className="winner-art card-photo"
                  style={{ '--rarity': TIER_COLORS[winner.rarity] } as CSSProperties}
                >
                  <img
                    src={`${basePath}/${winner.art}`}
                    alt={vi ? winner.name : winner.nameEn}
                    width={640}
                    height={640}
                    className="food-art-img"
                  />
                </div>
              </div>

              <div
                className="winner-meta-row"
                style={{ '--rarity': TIER_COLORS[winner.rarity] } as CSSProperties}
              >
                <div className="winner-badges-line">
                  <span className="tier-badge">
                    <MapPin size={14} aria-hidden="true" />
                    <span>{winner.area}</span>
                  </span>
                  <span className="taste-branch-pill">
                    {vi ? winner.vibeVi : winner.vibeEn}
                  </span>
                </div>
                <p className="winner-quip">“{vi ? winner.quipVi : winner.quipEn}”</p>
              </div>

              <div className="winner-actions">
                <div className="winner-actions-left">
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => handleShareSpot(winner)}
                  >
                    {copied ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                    <span>{copied ? t.copied : t.share}</span>
                  </button>
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => {
                      setDialogOpen(false);
                      requestAnimationFrame(() => spinHangout());
                    }}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>{t.spinAgainShort}</span>
                  </button>
                </div>
                <a
                  className="find-button"
                  href={hangoutDirectionsUrl(winner)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation size={16} aria-hidden="true" />
                  <span>{vi ? 'Chỉ đường Google Maps' : 'Open Google Maps'}</span>
                </a>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Catalog Preview Dialog */}
      <Dialog open={previewSpot !== null} onOpenChange={(o) => !o && setPreviewSpot(null)}>
        <DialogContent className="winner-dialog liquid-glass" showCloseButton={false}>
          {previewSpot && (
            <>
              <div className="winner-header">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <DialogTitle className="winner-title">
                      {vi ? previewSpot.name : previewSpot.nameEn}
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {vi ? previewSpot.addressNoteVi : previewSpot.addressNoteEn}
                    </DialogDescription>
                  </div>
                  <button
                    type="button"
                    className="continue-button px-3"
                    onClick={() => setPreviewSpot(null)}
                    aria-label={t.previewClose}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div
                className="winner-art card-photo"
                style={{ '--rarity': TIER_COLORS[previewSpot.rarity] } as CSSProperties}
              >
                <img
                  src={`${basePath}/${previewSpot.art}`}
                  alt={vi ? previewSpot.name : previewSpot.nameEn}
                  width={640}
                  height={640}
                  className="food-art-img"
                />
              </div>
              <p className="winner-quip">“{vi ? previewSpot.quipVi : previewSpot.quipEn}”</p>
              <div className="winner-actions">
                <span className="text-xs text-slate-300">
                  {vi ? previewSpot.vibeVi : previewSpot.vibeEn}
                </span>
                <a
                  className="find-button"
                  href={hangoutDirectionsUrl(previewSpot)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Navigation size={16} aria-hidden="true" />
                  <span>{vi ? 'Chỉ đường Google Maps' : 'Open Google Maps'}</span>
                </a>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
