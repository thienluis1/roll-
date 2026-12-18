import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  Flame,
  Laugh,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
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
import type { Language } from '@/lib/i18n';

export function TonightChaosSection({ language }: { language: Language }) {
  const vi = language === 'vi';
  const [category, setCategory] = useState<'all' | TonightCategory>('all');
  const [targets, setTargets] = useState<string[]>(DEFAULT_PRANK_TARGETS);
  const [newTarget, setNewTarget] = useState('');
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<{ dare: TonightMemeDare; target: string } | null>(null);
  const [previewSlot, setPreviewSlot] = useState<{ dare: TonightMemeDare; target: string }>(() => ({
    dare: TONIGHT_MEME_DARES[0],
    target: DEFAULT_PRANK_TARGETS[0],
  }));
  const [copied, setCopied] = useState(false);

  const timerRef = useRef<number>(0);
  const copyTimerRef = useRef<number>(0);
  const lastDareIdRef = useRef<string | null>(null);
  const lastTargetRef = useRef<string | null>(null);

  useEffect(() => {
    setTargets(loadPrankTargets());
    return () => {
      window.clearInterval(timerRef.current);
      window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const filteredDares = useMemo(
    () =>
      category === 'all'
        ? TONIGHT_MEME_DARES
        : TONIGHT_MEME_DARES.filter((d) => d.category === category),
    [category],
  );

  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTarget.trim().slice(0, 32);
    if (!cleaned) return;
    if (targets.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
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
    const next = targets.filter((t) => t !== name);
    setTargets(next);
    savePrankTargets(next);
  };

  const handleResetTargets = () => {
    setTargets(DEFAULT_PRANK_TARGETS);
    savePrankTargets(DEFAULT_PRANK_TARGETS);
  };

  const spinCombo = () => {
    if (rolling || !filteredDares.length || !targets.length) return;
    const finalPick = pickTonightCombo(
      filteredDares,
      targets,
      lastDareIdRef.current,
      lastTargetRef.current,
    );
    if (!finalPick) return;

    setRolling(true);
    setCopied(false);
    let ticks = 0;
    const totalTicks = 18;
    window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      ticks += 1;
      if (ticks < totalTicks) {
        const randDare = filteredDares[Math.floor(Math.random() * filteredDares.length)];
        const randTarget = targets[Math.floor(Math.random() * targets.length)];
        setPreviewSlot({ dare: randDare, target: randTarget });
      } else {
        window.clearInterval(timerRef.current);
        lastDareIdRef.current = finalPick.dare.id;
        lastTargetRef.current = finalPick.target;
        setPreviewSlot(finalPick);
        setResult(finalPick);
        setRolling(false);
      }
    }, 85);
  };

  const handleCopyMeme = async (combo: { dare: TonightMemeDare; target: string }) => {
    const title = vi ? combo.dare.titleVi : combo.dare.titleEn;
    const detail = vi ? combo.dare.detailVi : combo.dare.detailEn;
    const quote = vi ? combo.dare.memeQuoteVi : combo.dare.memeQuoteEn;
    const text = vi
      ? `🔥 KÈO TỐI NAY [${combo.dare.tag}]\n🎯 Mục tiêu bị trêu: ${combo.target}\n⚡ Nhiệm vụ: ${title}\n📝 Chi tiết: ${detail}\n💬 ${quote}`
      : `🔥 TONIGHT'S DARE [${combo.dare.tag}]\n🎯 Target: ${combo.target}\n⚡ Mission: ${title}\n📝 ${detail}\n💬 ${quote}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  const active = result ?? previewSlot;

  return (
    <section
      id="tonight-section"
      className="places-section mt-12 scroll-mt-24"
      aria-labelledby="tonight-heading"
    >
      <div className="section-heading">
        <div className="section-title-group">
          <h2 id="tonight-heading">
            <Laugh size={20} className="text-fuchsia-400" aria-hidden="true" />
            <span>
              {vi ? 'Tối Nay Làm Gì? · Kèo Nghịch & Trêu Ai' : "Tonight's Chaos · Pranks & Meme Dares"}
            </span>
            <span className="section-count">
              {filteredDares.length} {vi ? 'meme' : 'dares'}
            </span>
          </h2>
          <p className="section-note">
            {vi
              ? 'Quay combo mục tiêu bị trêu + kèo thả thính / nghịch lầy / thử thách NPC cực hài cho cả hội tối nay.'
              : 'Spin a dual combo of target + harmless meme dare, flirting challenge, or NPC chaos for tonight.'}
          </p>
        </div>

        <div className="area-filter-pills" role="group" aria-label="Tonight chaos filter">
          {TONIGHT_CATEGORIES.map((cat) => {
            const count =
              cat.id === 'all'
                ? TONIGHT_MEME_DARES.length
                : TONIGHT_MEME_DARES.filter((d) => d.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={rolling}
                className={`area-pill ${category === cat.id ? 'is-active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {vi ? cat.labelVi : cat.labelEn} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Slot Machine Card */}
      <div
        className="liquid-glass relative mb-5 overflow-hidden rounded-3xl border p-5"
        style={
          {
            borderColor: `${active.dare.accent}66`,
            boxShadow: `0 20px 55px -20px ${active.dare.accent}44`,
          } as CSSProperties
        }
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Slot 1: Target */}
          <div className="flex flex-col justify-between rounded-2xl border border-amber-400/30 bg-slate-950/75 p-4 lg:col-span-4">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <Target size={14} aria-hidden="true" />
                <span>{vi ? 'Tối nay trêu ai?' : "Tonight's target"}</span>
              </span>
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px]">
                {targets.length} {vi ? 'người' : 'names'}
              </span>
            </div>
            <div className="my-4 text-center">
              <div
                className={`text-2xl font-black tracking-tight transition ${
                  rolling ? 'scale-105 text-amber-200 blur-[0.4px]' : 'text-amber-300'
                }`}
              >
                {active.target}
              </div>
              <p className="m-0 mt-1 text-xs text-slate-400">
                {vi ? 'Nạn nhân xấu số của kèo hôm nay' : 'Chosen target for this round'}
              </p>
            </div>
            <form onSubmit={handleAddTarget} className="flex gap-1.5">
              <input
                type="text"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                placeholder={vi ? 'Thêm tên bạn để trêu…' : 'Add friend name…'}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-900/90 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/20 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
              >
                <Plus size={14} aria-hidden="true" />
                <span>{vi ? 'Thêm' : 'Add'}</span>
              </button>
            </form>
          </div>

          {/* Slot 2: Meme Dare */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-slate-950/75 p-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-black tracking-wider text-slate-950"
                style={{ background: active.dare.accent }}
              >
                <Zap size={12} aria-hidden="true" />
                <span>{active.dare.tag}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-300">
                <Flame size={13} aria-hidden="true" />
                <span>
                  {vi ? 'Độ lầy:' : 'Chaos:'} {'🔥'.repeat(active.dare.chaosLevel)}
                </span>
              </span>
            </div>

            <div className={`my-3 transition ${rolling ? 'opacity-70 blur-[0.4px]' : 'opacity-100'}`}>
              <h3 className="m-0 text-xl font-extrabold leading-snug text-white">
                {vi ? active.dare.titleVi : active.dare.titleEn}
              </h3>
              <p className="m-0 mt-2 text-sm text-slate-300">
                {vi ? active.dare.detailVi : active.dare.detailEn}
              </p>
              <p className="m-0 mt-2.5 text-xs italic text-amber-200/90">
                {vi ? active.dare.memeQuoteVi : active.dare.memeQuoteEn}
              </p>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="continue-button py-2 text-xs"
                  disabled={rolling}
                  onClick={() => handleCopyMeme(active)}
                >
                  {copied ? <Check size={14} aria-hidden="true" /> : <Share2 size={14} aria-hidden="true" />}
                  <span>
                    {copied
                      ? vi ? 'Đã copy kèo meme!' : 'Copied dare!'
                      : vi ? 'Copy kèo gửi nhóm' : 'Copy meme'}
                  </span>
                </button>
              </div>
              <button
                type="button"
                className="open-button"
                style={{ minWidth: 230, padding: '10px 20px' }}
                disabled={rolling}
                onClick={spinCombo}
              >
                {rolling ? (
                  <Sparkles size={18} aria-hidden="true" />
                ) : (
                  <RotateCcw size={18} aria-hidden="true" />
                )}
                <span>
                  {rolling
                    ? vi ? 'Đang bốc kèo lầy…' : 'Rolling chaos…'
                    : vi ? 'Quay Combo Trêu Ai + Kèo Gì!' : 'Spin Target + Meme Dare!'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Squad Target Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
          <span className="mr-1 text-[11px] font-semibold text-slate-400">
            {vi ? 'Danh sách "nạn nhân":' : 'Targets:'}
          </span>
          {targets.map((name) => (
            <span
              key={name}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                active.target === name
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              <span>{name}</span>
              {targets.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveTarget(name)}
                  aria-label={`Remove ${name}`}
                  className="ml-0.5 text-slate-400 hover:text-rose-300"
                >
                  <Trash2 size={11} aria-hidden="true" />
                </button>
              )}
            </span>
          ))}
          <button
            type="button"
            onClick={handleResetTargets}
            className="ml-auto text-[11px] text-slate-400 underline decoration-dotted hover:text-white"
          >
            {vi ? 'Đặt lại danh sách gốc' : 'Reset defaults'}
          </button>
        </div>
      </div>

      {/* Browseable Meme Cards Grid */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {filteredDares.map((dare) => (
          <button
            key={dare.id}
            type="button"
            onClick={() => setResult({ dare, target: active.target })}
            className="flex flex-col rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-left transition hover:-translate-y-1 hover:border-white/25"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-black tracking-wide text-slate-950"
                style={{ background: dare.accent }}
              >
                {dare.tag}
              </span>
              <span className="text-[11px]">{'🔥'.repeat(dare.chaosLevel)}</span>
            </div>
            <strong className="mt-2 line-clamp-2 text-xs font-bold text-white">
              {vi ? dare.titleVi : dare.titleEn}
            </strong>
            <p className="m-0 mt-1 line-clamp-2 text-[11px] text-slate-400">
              {vi ? dare.memeQuoteVi : dare.memeQuoteEn}
            </p>
          </button>
        ))}
      </div>
    </section>
  );
}
