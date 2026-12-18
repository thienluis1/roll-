import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import {
  Check,
  Compass,
  MapPin,
  Navigation,
  RotateCcw,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { TIER_COLORS } from '@/components/food-media';
import { spinProgress, stopFraction } from '@/lib/case-mechanics';
import {
  HANGOUT_CATEGORIES,
  HANGOUT_SPOTS,
  hangoutDirectionsUrl,
  pickRandomHangout,
  type HangoutCategory,
  type HangoutSpot,
} from '@/lib/hangouts';
import type { Language } from '@/lib/i18n';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
const STEP = 236;
const TILE_W = 222;

export function HangoutPickerSection({
  language,
  reducedMotion,
}: {
  language: Language;
  reducedMotion: boolean;
}) {
  const vi = language === 'vi';
  const [category, setCategory] = useState<'all' | HangoutCategory>('all');
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<HangoutSpot | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredSpots = useMemo(
    () =>
      category === 'all'
        ? HANGOUT_SPOTS
        : HANGOUT_SPOTS.filter((s) => s.category === category),
    [category],
  );

  const [reel, setReel] = useState<Array<{ id: number; spot: HangoutSpot }>>(() =>
    Array.from({ length: 12 }, (_, id) => ({
      id,
      spot: HANGOUT_SPOTS[id % HANGOUT_SPOTS.length],
    })),
  );

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(-260);
  const frameRef = useRef(0);
  const busyRef = useRef(false);
  const lastWinnerIdRef = useRef<string | null>(null);
  const copyTimerRef = useRef<number>(0);

  useEffect(() => {
    if (spinning || !filteredSpots.length) return;
    posRef.current = -260;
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

    busyRef.current = true;
    lastWinnerIdRef.current = chosen.id;

    const width = viewportRef.current.clientWidth;
    const start = posRef.current;
    const center = Math.floor((width / 2 - start) / STEP);
    const tilesAhead = reducedMotion ? 12 : 28 + Math.floor(Math.random() * 8);
    const targetSlot = center + tilesAhead;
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

    flushSync(() => {
      setCopied(false);
      setDialogOpen(false);
      setReel(items);
      setSpinning(true);
    });

    const duration = reducedMotion ? 2600 : 5200 + Math.floor(Math.random() * 1100);
    const started = performance.now();
    const friction = 2.85 + Math.random() * 0.45;

    const animate = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - started) / duration));
      const next = start + (end - start) * spinProgress(progress, friction);
      posRef.current = next;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${next}px,0,0)`;
      }
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
        return;
      }
      busyRef.current = false;
      setSpinning(false);
      setWinner(chosen);
      setDialogOpen(true);
    };
    frameRef.current = requestAnimationFrame(animate);
  };

  const handleShareSpot = async (spot: HangoutSpot) => {
    const label = vi ? spot.name : spot.nameEn;
    const mapUrl = hangoutDirectionsUrl(spot);
    const text = vi
      ? `Kèo đi chơi hôm nay: ${label} (${spot.area}) — ${spot.vibeVi}\nChỉ đường: ${mapUrl}`
      : `Today's hangout pick: ${label} (${spot.area}) — ${spot.vibeEn}\nDirections: ${mapUrl}`;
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

  return (
    <section
      id="hangout-section"
      className="places-section mt-12 scroll-mt-24"
      aria-labelledby="hangout-heading"
    >
      <div className="section-heading">
        <div className="section-title-group">
          <h2 id="hangout-heading">
            <Compass size={20} className="text-sky-400" aria-hidden="true" />
            <span>{vi ? 'Random Đi Chơi Mậu A & Lân Cận' : 'Mau A & Nearby Hangout Picker'}</span>
            <span className="section-count">
              {filteredSpots.length} {vi ? 'địa điểm' : 'spots'}
            </span>
          </h2>
          <p className="section-note">
            {vi
              ? 'Mục quay riêng để chốt kèo đi chơi: tụ tập nhà anh em (Thenmenly, Tăng Đơ, Tâm Đơ, Thức Đơ), trung tâm Mậu A và các xã xung quanh.'
              : 'Dedicated hangout randomizer for squad houses, downtown Mau A, and surrounding communes.'}
          </p>
        </div>

        <div className="area-filter-pills" role="group" aria-label="Hangout filter">
          {HANGOUT_CATEGORIES.map((cat) => {
            const count =
              cat.id === 'all'
                ? HANGOUT_SPOTS.length
                : HANGOUT_SPOTS.filter((s) => s.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={spinning}
                className={`area-pill ${category === cat.id ? 'is-active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {vi ? cat.labelVi : cat.labelEn} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Hangout CS:GO Reel */}
      <div className="case-panel liquid-glass relative mb-4">
        <div
          ref={viewportRef}
          className={`reel-window ${spinning ? 'is-spinning' : ''}`}
          style={{ height: 228 }}
        >
          <div className="selector-glow-beam" aria-hidden="true" />
          <div className="selector-line" aria-hidden="true" />
          <div
            ref={trackRef}
            className="reel-track"
            style={{ transform: `translate3d(${posRef.current}px,0,0)` }}
          >
            {reel.map(({ id, spot }) => (
              <div
                key={id}
                className="food-card"
                style={
                  {
                    '--rarity': TIER_COLORS[spot.rarity],
                    position: 'absolute',
                    left: id * STEP,
                    width: TILE_W,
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
                  <span>{spot.category === 'squad' ? (vi ? 'Nhà anh em' : 'Squad HQ') : spot.area}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="reel-fade left" aria-hidden="true" />
          <div className="reel-fade right" aria-hidden="true" />
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/55 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
          <Users size={15} className="text-sky-400" aria-hidden="true" />
          <span>
            {winner
              ? `${vi ? 'Kèo đi chơi gần nhất:' : 'Last hangout pick:'} ${vi ? winner.name : winner.nameEn} (${winner.area})`
              : vi
                ? 'Miễn phí quay không tốn chìa khóa · Tự động tránh lặp địa điểm vừa quay.'
                : 'Free to spin · Automatically avoids repeating the last picked spot.'}
          </span>
        </div>
        <button
          type="button"
          className="open-button"
          style={{ minWidth: 220 }}
          disabled={spinning || !filteredSpots.length}
          onClick={spinHangout}
        >
          {spinning ? (
            <Sparkles size={19} aria-hidden="true" />
          ) : (
            <Compass size={19} aria-hidden="true" />
          )}
          <span>
            {spinning
              ? vi ? 'Đang chọn điểm chơi…' : 'Picking hangout…'
              : winner
                ? vi ? 'Random điểm khác' : 'Spin another spot'
                : vi ? 'Random Đi Chơi Ngay' : 'Random Hangout'}
          </span>
        </button>
      </div>

      {/* Catalog Grid of Hangout Spots */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSpots.map((spot) => {
          const accent = TIER_COLORS[spot.rarity];
          return (
            <div
              key={spot.id}
              className="group flex flex-col overflow-hidden rounded-2xl border bg-slate-950/60 transition hover:-translate-y-1"
              style={{ borderColor: `${accent}55` } as CSSProperties}
            >
              <div className="flex items-center gap-3 p-3">
                <div
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border"
                  style={{ borderColor: accent }}
                >
                  <img
                    src={`${basePath}/${spot.art}`}
                    alt={vi ? spot.name : spot.nameEn}
                    width={160}
                    height={160}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <strong className="truncate text-sm font-bold text-white">
                      {vi ? spot.name : spot.nameEn}
                    </strong>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span
                      className="rounded-full px-2 py-0.5 font-semibold"
                      style={{ background: `${accent}26`, color: accent }}
                    >
                      {spot.area}
                    </span>
                    {spot.category === 'squad' && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">
                        {vi ? 'Nhà anh em' : 'Squad'}
                      </span>
                    )}
                  </div>
                  <p className="m-0 mt-1 line-clamp-2 text-xs text-slate-300">
                    {vi ? spot.vibeVi : spot.vibeEn}
                  </p>
                </div>
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] text-slate-400">
                <span className="truncate">{vi ? spot.addressNoteVi : spot.addressNoteEn}</span>
                <a
                  href={hangoutDirectionsUrl(spot)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  <Navigation size={12} aria-hidden="true" />
                  <span>{vi ? 'Chỉ đường' : 'Maps'}</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Result Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className={`winner-dialog liquid-glass ${winner ? `tier-${winner.rarity}` : ''}`}
          showCloseButton={false}
        >
          {winner && (
            <>
              <div className="winner-header">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="winner-label">
                      {vi ? 'Kèo đi chơi đã chốt!' : "Hangout spot locked in!"}
                    </span>
                    <DialogTitle className="winner-title">
                      {vi ? winner.name : winner.nameEn}
                    </DialogTitle>
                    <DialogDescription className="winner-description">
                      {vi ? winner.addressNoteVi : winner.addressNoteEn}
                    </DialogDescription>
                  </div>
                  <button
                    type="button"
                    className="continue-button px-3"
                    onClick={() => setDialogOpen(false)}
                    aria-label={vi ? 'Đóng' : 'Close'}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                className="winner-stage"
                style={{ '--rarity': TIER_COLORS[winner.rarity] } as CSSProperties}
              >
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

              <div className="winner-meta-row">
                <div className="winner-badges-line">
                  <span className="tier-badge">
                    <MapPin size={13} aria-hidden="true" />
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
                    <span>{copied ? (vi ? 'Đã sao chép' : 'Copied') : (vi ? 'Chia sẻ kèo' : 'Share')}</span>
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
                    <span>{vi ? 'Quay điểm khác' : 'Spin again'}</span>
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
    </section>
  );
}
