import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertTriangle,
  AudioLines,
  Camera,
  ChefHat,
  Coins,
  Compass,
  Dices,
  EyeOff,
  Flame,
  Heart,
  KeyRound,
  Languages,
  Laugh,
  Leaf,
  Lock,
  LogIn,
  PackageOpen,
  RotateCcw,
  ScanLine,
  SearchX,
  ShieldCheck,
  Sparkles,
  Store,
  Utensils,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { AccountAvatar, AccountHubDialog } from '@/components/account-hub-dialog';
import { AuthDialog } from '@/components/auth-dialog';
import { FoodCard, FoodThumb, TIER_COLORS } from '@/components/food-media';
import { FoodScannerDialog } from '@/components/food-scanner-dialog';
import { PlacesSection } from '@/components/places-section';
import { HangoutPickerSection } from '@/components/hangout-picker';
import { TonightChaosSection } from '@/components/tonight-chaos';
import { CsgoMissionsDialog } from '@/components/csgo-missions-dialog';
import { PreferencesPanel } from '@/components/preferences-panel';
import { FoodPreviewDialog, TIER_ICONS, WinnerDialog } from '@/components/result-dialogs';
import { RevealParticles } from '@/components/reveal-particles';
import { TastePanel } from '@/components/taste-panel';
import { apiClient, type PublicServerConfig, type UserAccount } from '@/lib/api-client';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useLocalSpinCount } from '@/hooks/use-local-spin-count';
import { usePreferences } from '@/hooks/use-preferences';
import { CaseAudio } from '@/lib/case-audio';
import { createSpinProfile, spinProgress, stopFraction } from '@/lib/case-mechanics';
import { readCookie, writeCookie } from '@/lib/cookies';
import { foods, type Food } from '@/lib/foods';
import { copy, foodName, priceLabel, type Language } from '@/lib/i18n';
import { personalFoods } from '@/lib/personal-pool';
import { findPlacesForDish, hasPlaceForDish, mauAPlaces, type Place } from '@/lib/places';
import {
  CSGO_CASES,
  advanceQuest,
  claimEmergencyKey,
  claimQuest,
  computeRarityOdds,
  countClaimableQuests,
  createDailyQuests,
  createInitialCaseEconomy,
  getCaseDefinition,
  loadCaseEconomy,
  recordCaseDrop,
  saveCaseEconomy,
  spendKeysForCase,
  type CaseEconomyState,
  type CaseId,
  type QuestId,
} from '@/lib/csgo-cases';
import {
  foodKey,
  loadRecentRolls,
  loadSkippedToday,
  pickCandidatePool,
  recordRecentRoll,
  saveRecentRolls,
  saveSkippedToday,
  type FoodKey,
} from '@/lib/roll-memory';
import {
  addTastePoints,
  classifyFoodBranches,
  createPersonalizedSelector,
  emptyTasteProfile,
  topTasteBranch,
  totalTastePoints,
  validateTasteProfile,
  type TasteBranchId,
  type TastePriority,
} from '@/lib/taste-profile';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

function LanguageFlag({ nextLang }: { nextLang: Language }) {
  if (nextLang === 'vi') {
    return (
      <svg className="mini-flag" viewBox="0 0 24 16" aria-hidden="true">
        <rect width="24" height="16" fill="#da251d" />
        <polygon
          points="12,3.2 13.4,7.4 17.8,7.4 14.2,9.9 15.6,14 12,11.5 8.4,14 9.8,9.9 6.2,7.4 10.6,7.4"
          fill="#ff0"
        />
      </svg>
    );
  }
  return (
    <svg className="mini-flag" viewBox="0 0 24 16" aria-hidden="true">
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0l24 16M24 0L0 16" stroke="#fff" strokeWidth="2.8" />
      <path d="M0 0l24 16M24 0L0 16" stroke="#c8102e" strokeWidth="1.4" />
      <path d="M12 0v16M0 8h24" stroke="#fff" strokeWidth="4.6" />
      <path d="M12 0v16M0 8h24" stroke="#c8102e" strokeWidth="2.6" />
    </svg>
  );
}

export default function Home() {
  const { count: localSpins, enabled: counterEnabled, recordSpin } = useLocalSpinCount();
  const [language, setLanguage] = useState<Language>('vi');
  const preferences = usePreferences();
  const [budget, setBudget] = useState('50');
  const [custom, setCustom] = useState('50');
  const [veg, setVeg] = useState(false);
  const [mauAOnly, setMauAOnly] = useState(false);
  const [capMax, setCapMax] = useState(false);
  const [sound, setSound] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<Food | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [previewFood, setPreviewFood] = useState<Food | null>(null);
  const [reel, setReel] = useState(() => foods.slice(0, 12).map((food, id) => ({ food, id })));
  const [moving, setMoving] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [particleBurst, setParticleBurst] = useState(0);
  const [flashTier3, setFlashTier3] = useState(false);
  const [curtainTier4, setCurtainTier4] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [finale, setFinale] = useState(false);
  const [fastNeedle, setFastNeedle] = useState(false);
  const [tasteProfile, setTasteProfile] = useState(emptyTasteProfile);
  const [tasteLiked, setTasteLiked] = useState(false);
  const [skippedToday, setSkippedToday] = useState<FoodKey[]>([]);
  const [placeArea, setPlaceArea] = useState<'all' | Place['area']>('all');
  const [user, setUser] = useState<UserAccount | null>(null);
  const [serverConfig, setServerConfig] = useState<PublicServerConfig | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanInitialDish, setScanInitialDish] = useState('');
  const [activeCaseId, setActiveCaseId] = useState<CaseId>('all');
  const [activeMode, setActiveMode] = useState<'food' | 'hangout' | 'tonight'>('food');
  const [subModeSpinning, setSubModeSpinning] = useState(false);
  const [economy, setEconomy] = useState<CaseEconomyState>(() => createInitialCaseEconomy());
  const economyRef = useRef<CaseEconomyState>(economy);
  economyRef.current = economy;
  const [missionsOpen, setMissionsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient.getPublicConfig().then((cfg) => active && setServerConfig(cfg)).catch(() => {});
    apiClient
      .getMe()
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        if (res.user.tasteProfile && Object.keys(res.user.tasteProfile).length > 0) {
          setTasteProfile(validateTasteProfile(res.user.tasteProfile));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const busy = useRef(false);
  const viewport = useRef<HTMLDivElement>(null);
  const casePanelRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const swipeStartY = useRef<number | null>(null);
  const swipeStartTime = useRef(0);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const tasteRef = useRef(tasteProfile);
  tasteRef.current = tasteProfile;
  const flashTimer = useRef<number>(0);
  const curtainTimer = useRef<number>(0);
  const shareTimer = useRef<number>(0);
  const recentWinnersRef = useRef<(string | number)[]>([]);

  const updateEconomy = useCallback((updater: (prev: CaseEconomyState) => CaseEconomyState) => {
    const next = updater(economyRef.current);
    economyRef.current = next;
    saveCaseEconomy(next);
    setEconomy(next);
  }, []);

  useEffect(() => {
    recentWinnersRef.current = loadRecentRolls();
    setSkippedToday(loadSkippedToday());
    const loadedEconomy = loadCaseEconomy();
    economyRef.current = loadedEconomy;
    setEconomy(loadedEconomy);
    const hash = window.location.hash;
    if (hash === '#hangout-section') setActiveMode('hangout');
    else if (hash === '#tonight-section') setActiveMode('tonight');
  }, []);

  const switchMode = useCallback(
    (next: 'food' | 'hangout' | 'tonight') => {
      if (spinning || subModeSpinning) return;
      setActiveMode(next);
      try {
        const nextHash =
          next === 'hangout' ? '#hangout-section' : next === 'tonight' ? '#tonight-section' : '';
        window.history.replaceState(null, '', nextHash || window.location.pathname + window.location.search);
      } catch {}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [spinning, subModeSpinning],
  );

  const playCaseSound = useCallback(
    (
      name:
        | 'csgo_ui_crate_open'
        | 'csgo_ui_crate_item_scroll'
        | 'item_reveal3_rare'
        | 'item_reveal4_mythical'
        | 'item_reveal5_legendary'
        | 'item_reveal6_ancient',
    ) => {
      audio.current?.play(name);
    },
    [],
  );

  const unlockCaseSound = useCallback(() => {
    audio.current?.unlock();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    let selected: Language = 'vi';
    try {
      const saved = readCookie<string>('language');
      selected = saved === 'en' || saved === 'vi' ? saved : 'vi';
    } catch {}
    setLanguage(selected);
    document.documentElement.lang = selected;
    document.title = copy[selected].pageTitle;
  }, []);

  const changeLanguage = (next: Language) => {
    setLanguage(next);
    document.documentElement.lang = next;
    document.title = copy[next].pageTitle;
    try {
      writeCookie('language', next);
    } catch {}
  };

  const [preferencesReady, setPreferencesReady] = useState(false);
  const [cookieError, setCookieError] = useState('');

  useEffect(() => {
    const saved = readCookie<Record<string, unknown>>('settings');
    if (saved && typeof saved === 'object') {
      if (
        typeof saved.budget === 'string' &&
        ['10', '35', '50', '75', '100', '150', 'custom'].includes(saved.budget)
      ) {
        setBudget(saved.budget);
      }
      if (
        typeof saved.custom === 'string' &&
        Number.isInteger(Number(saved.custom)) &&
        Number(saved.custom) >= 5 &&
        Number(saved.custom) <= 180
      ) {
        setCustom(saved.custom);
      }
      if (typeof saved.veg === 'boolean') setVeg(saved.veg);
      if (typeof saved.mauAOnly === 'boolean') setMauAOnly(saved.mauAOnly);
      if (typeof saved.capMax === 'boolean') setCapMax(saved.capMax);
      if (typeof saved.sound === 'boolean') setSound(saved.sound);
    }
    const savedTaste = readCookie<unknown>('taste');
    if (savedTaste) {
      setTasteProfile(validateTasteProfile(savedTaste));
    }
    setPreferencesReady(true);
  }, []);

  useEffect(() => {
    if (preferencesReady) {
      try {
        writeCookie('settings', { budget, custom, veg, mauAOnly, capMax, sound });
        writeCookie('taste', tasteProfile);
        setCookieError('');
      } catch {
        setCookieError(copy[language].cookieUnavailable);
      }
    }
  }, [preferencesReady, budget, custom, veg, mauAOnly, capMax, sound, tasteProfile, language]);

  const target = budget === 'custom' ? Number(custom) : Number(budget);
  const validTarget = Number.isInteger(target) && target >= 5 && target <= 180;
  const population = useMemo(() => personalFoods(preferences.profile), [preferences.profile]);

  useEffect(() => {
    const last = readCookie<{ name?: unknown; price?: unknown; veg?: unknown }>('last-choice');
    if (last && typeof last === 'object') {
      const match = population.find(
        (f) => f.name === last.name && f.price === last.price && !!f.veg === last.veg,
      );
      if (match) setResult(match);
    }
  }, [population]);

  const skippedSet = useMemo(() => new Set<FoodKey>(skippedToday), [skippedToday]);
  const activeCase = useMemo(() => getCaseDefinition(activeCaseId), [activeCaseId]);

  const baseEligible = useMemo(
    () =>
      population.filter(
        (f) =>
          !skippedSet.has(foodKey(f)) &&
          (!veg || f.veg) &&
          (!mauAOnly || hasPlaceForDish(f.name)) &&
          (!capMax || !validTarget || f.price <= target),
      ),
    [population, skippedSet, veg, mauAOnly, capMax, validTarget, target],
  );

  const caseCounts = useMemo(() => {
    const map = new Map<CaseId, number>();
    for (const c of CSGO_CASES) {
      map.set(c.id, baseEligible.filter((f) => c.match(f)).length);
    }
    return map;
  }, [baseEligible]);

  // Filter active CS:GO case, vegetarian, Mau A places, daily skips and optional hard price cap BEFORE computing probabilities.
  const eligible = useMemo(
    () => baseEligible.filter((f) => activeCase.match(f)),
    [baseEligible, activeCase],
  );
  const lunchSelector = useMemo(
    () => createPersonalizedSelector(eligible, validTarget ? target : 50, tasteProfile),
    [eligible, target, validTarget, tasteProfile],
  );
  const filteredMean = lunchSelector?.expectedPrice ?? 0;
  const specialMemeDish = useMemo(
    () => eligible.find((f) => Boolean(f.specialMeme)) ?? null,
    [eligible],
  );
  const SPECIAL_MEME_CHANCE = 0.28;
  const rarityOdds = useMemo(() => {
    const base = computeRarityOdds(eligible, lunchSelector?.probabilities);
    if (!specialMemeDish || eligible.length <= 1) return base;
    const scaled = base.map((v) => v * (1 - SPECIAL_MEME_CHANCE));
    scaled[4] = Math.min(100, scaled[4] + SPECIAL_MEME_CHANCE * 100);
    return scaled;
  }, [eligible, lunchSelector, specialMemeDish]);
  const foodsByKey = useMemo(() => {
    const map = new Map<FoodKey, Food>();
    for (const f of population) map.set(foodKey(f), f);
    return map;
  }, [population]);
  const claimableQuestsCount = useMemo(() => countClaimableQuests(economy), [economy]);
  const hasEnoughKeys = economy.keys >= activeCase.keyCost;

  const audio = useRef<CaseAudio | null>(null);
  useEffect(() => {
    const engine = new CaseAudio(basePath);
    audio.current = engine;
    engine.preload();
    const hide = () => {
      if (document.hidden) engine.pause();
      else engine.recover();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      engine.dispose();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    if (preferencesReady && !sound) {
      audio.current?.setMuted(true);
    }
  }, [preferencesReady, sound]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      window.clearTimeout(flashTimer.current);
      window.clearTimeout(curtainTimer.current);
      window.clearTimeout(shareTimer.current);
    },
    [],
  );

  const [visibleStart, setVisibleStart] = useState(0);
  const t = copy[language];

  const inventoryCards = useMemo(
    () =>
      [...eligible]
        .sort(
          (a, b) =>
            a.rarity - b.rarity ||
            a.price - b.price ||
            foodName(a, language).localeCompare(foodName(b, language), language),
        )
        .map((f) => (
          <FoodCard
            food={f}
            language={language}
            small
            hasMauA={hasPlaceForDish(f.name)}
            onPreview={(dish) => {
              setPreviewFood(dish);
              updateEconomy((prev) => advanceQuest(prev, 'inspect'));
            }}
            key={f.customId ?? f.image}
          />
        )),
    [eligible, language],
  );

  const matchedPlaces = useMemo(
    () => (result ? findPlacesForDish(result.name, 3) : []),
    [result],
  );
  const previewPlaces = useMemo(
    () => (previewFood ? findPlacesForDish(previewFood.name, 3) : []),
    [previewFood],
  );

  const track = useRef<HTMLDivElement>(null);
  const position = useRef(-400);
  const attachTrack = useCallback((node: HTMLDivElement | null) => {
    track.current = node;
    if (node) node.style.transform = `translate3d(${position.current}px,0,0)`;
  }, []);

  const frame = useRef(0);
  useEffect(() => {
    if (spinning || !eligible.length || !lunchSelector) return;
    setReel((current) =>
      current.map((item) => ({
        ...item,
        food:
          eligible.find((f) => (f.customId ?? f.image) === (item.food.customId ?? item.food.image)) ??
          lunchSelector.choose(eligible),
      })),
    );
  }, [eligible, lunchSelector, spinning]);

  const buzz = (pattern: number | number[]) => {
    if (!soundRef.current || reducedMotion) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {}
  };

  function open() {
    if (
      busy.current ||
      !validTarget ||
      !eligible.length ||
      !lunchSelector ||
      !track.current ||
      !viewport.current
    ) {
      return;
    }
    const spend = spendKeysForCase(economyRef.current, activeCaseId);
    if (!spend.ok) {
      setMissionsOpen(true);
      return;
    }
    audio.current?.unlock();
    busy.current = true;
    economyRef.current = spend.next;
    saveCaseEconomy(spend.next);
    setEconomy(spend.next);
    window.clearTimeout(flashTimer.current);
    window.clearTimeout(curtainTimer.current);

    const positiveEligible = eligible.filter(
      (food) => (lunchSelector.probabilities.get(food) ?? 0) > 0,
    );
    const candidatePool = pickCandidatePool(
      eligible,
      lunchSelector.probabilities,
      recentWinnersRef.current,
      result ? foodKey(result) : null,
    );
    const canJackpotMeme =
      specialMemeDish !== null &&
      (!result || foodKey(result) !== foodKey(specialMemeDish));
    const winner =
      canJackpotMeme && Math.random() < SPECIAL_MEME_CHANCE
        ? specialMemeDish
        : lunchSelector.choose(candidatePool.length ? candidatePool : eligible);
    recentWinnersRef.current = recordRecentRoll(recentWinnersRef.current, foodKey(winner));
    saveRecentRolls(recentWinnersRef.current);
    const step = 254;
    const tileWidth = 240;
    const width = viewport.current.clientWidth;
    const start = position.current;
    const center = Math.floor((width / 2 - start) / step);
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const profile = createSpinProfile(Math.random, rm);
    const targetSlot = center + profile.tiles;
    const end = width / 2 - tileWidth * stopFraction() - targetSlot * step;

    const rightEdge = Math.ceil((width - start) / step) + 1;
    const items = reel.filter(
      (item) => item.id >= center - Math.ceil(width / step) - 2 && item.id <= rightEdge,
    );
    const last = items.length ? Math.max(...items.map((item) => item.id)) : center - 1;
    const recent: Food[] = [];
    const memeTeaserSlotA = targetSlot - 6;
    const memeTeaserSlotB = targetSlot + 1;
    for (let id = last + 1; id <= targetSlot + 4; id++) {
      const alternatives = positiveEligible.filter((food) => !recent.includes(food));
      const nonAdjacent =
        positiveEligible.length > 1
          ? positiveEligible.filter((food) => food !== recent[recent.length - 1])
          : [];
      const food =
        id === targetSlot
          ? winner
          : specialMemeDish &&
              winner !== specialMemeDish &&
              (id === memeTeaserSlotA || id === memeTeaserSlotB)
            ? specialMemeDish
            : lunchSelector.choose(
                alternatives.length ? alternatives : nonAdjacent.length ? nonAdjacent : eligible,
              );
      items.push({ id, food });
      recent.push(food);
      if (recent.length > 8) recent.shift();
    }

    const itemById = new Map(items.map((it) => [it.id, it.food]));

    flushSync(() => {
      setRevealed(false);
      setCopiedShare(false);
      setTasteLiked(false);
      setFlashTier3(false);
      setCurtainTier4(false);
      setReel(items);
      setSpinning(true);
      setMoving(true);
      setResult(null);
      setFinale(false);
      setFastNeedle(true);
    });
    audio.current?.play('csgo_ui_crate_open');

    const duration = profile.durationMs;
    const started = performance.now();
    let renderedStart = visibleStart;
    let lastCell = Math.floor((start - width / 2) / step);
    let prevNext = start;
    let finaleSet = false;
    let fastOff = false;

    const animate = (now: number) => {
      const progress = Math.max(0, Math.min(1, (now - started) / duration));
      const next = start + (end - start) * spinProgress(progress, profile.friction);
      const velocity = Math.abs(next - prevNext);
      prevNext = next;
      position.current = next;

      const firstVisible = Math.max(0, Math.floor(-next / step));
      if (firstVisible - renderedStart >= 4 || firstVisible < renderedStart) {
        renderedStart = Math.max(0, firstVisible - 2);
        setVisibleStart(renderedStart);
      }

      if (track.current) {
        track.current.style.transform = `translate3d(${next}px,0,0)`;
        const viewCenter = width / 2;
        const children = track.current.children;
        for (let i = 0; i < children.length; i++) {
          const card = children[i] as HTMLElement;
          const slotAttr = card.getAttribute('data-slot-id');
          if (!slotAttr) continue;
          const slotId = Number(slotAttr);
          const cardCenter = next + slotId * step + tileWidth / 2;
          const dist = (cardCenter - viewCenter) / step;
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

      const cell = Math.floor((next - width / 2) / step);
      if (cell !== lastCell) {
        audio.current?.play('csgo_ui_crate_item_scroll');
        if (velocity < 18) buzz(8);
        const centerId = Math.round((width / 2 - tileWidth / 2 - next) / step);
        const under = itemById.get(centerId);
        if (under && casePanelRef.current) {
          casePanelRef.current.style.setProperty('--ambient-rarity', TIER_COLORS[under.rarity]);
        }
        lastCell = cell;
      }

      if (progress < 1) {
        frame.current = requestAnimationFrame(animate);
        return;
      }

      recordSpin(winner);
      updateEconomy((prev) => recordCaseDrop(prev, activeCaseId, winner));
      if (tasteRef.current.enabled) {
        setTasteProfile((prev) => addTastePoints(prev, classifyFoodBranches(winner), 1, true));
      }
      busy.current = false;
      setSpinning(false);
      setMoving(false);
      setFinale(false);
      setFastNeedle(false);
      setResult(winner);

      const soundName = (
        [
          'item_reveal3_rare',
          'item_reveal4_mythical',
          'item_reveal5_legendary',
          'item_reveal6_ancient',
          'item_reveal6_ancient',
        ] as const
      )[winner.rarity];

      setRevealed(true);
      setParticleBurst((n) => n + 1);
      audio.current?.play(soundName);
      if (winner.rarity === 3 && !rm) {
        setFlashTier3(true);
        flashTimer.current = window.setTimeout(() => setFlashTier3(false), 160);
      }
      if (winner.rarity === 4 && !rm) {
        setCurtainTier4(true);
        curtainTimer.current = window.setTimeout(() => setCurtainTier4(false), 520);
      }
      buzz(winner.rarity === 4 ? [30, 40, 30, 40, 80] : 20);
    };
    frame.current = requestAnimationFrame(animate);
  }

  const handleSkipToday = (food: Food) => {
    const key = foodKey(food);
    setSkippedToday((prev) => {
      if (prev.includes(key)) return prev;
      const next = [...prev, key];
      saveSkippedToday(next);
      return next;
    });
    if (tasteProfile.enabled) {
      setTasteProfile((prev) => addTastePoints(prev, classifyFoodBranches(food), -1, false));
    }
    setRevealed(false);
  };

  const handleRestoreSkipped = () => {
    setSkippedToday([]);
    saveSkippedToday([]);
  };

  const handleShare = async () => {
    if (!result) return;
    const text =
      language === 'vi'
        ? `Trưa nay ăn gì ở Mậu A? Quay ra: ${foodName(result, language)} (~${priceLabel(result.price, language, true)})`
        : `What's for lunch in Mau A? Picked: ${foodName(result, language)} (~${priceLabel(result.price, language, true)})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: t.pageTitle, text });
        return;
      }
    } catch {}
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShare(true);
      window.clearTimeout(shareTimer.current);
      shareTimer.current = window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {}
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || reducedMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    heroRef.current.style.setProperty('--px', px.toFixed(3));
    heroRef.current.style.setProperty('--py', py.toFixed(3));
  };

  const handleGrabberTouchStart = (e: React.TouchEvent) => {
    swipeStartY.current = e.touches[0].clientY;
    swipeStartTime.current = performance.now();
  };

  const handleGrabberTouchEnd = (e: React.TouchEvent) => {
    if (swipeStartY.current === null) return;
    const dy = e.changedTouches[0].clientY - swipeStartY.current;
    const dt = Math.max(1, performance.now() - swipeStartTime.current);
    swipeStartY.current = null;
    if (dy > 90 || (dy > 35 && dy / dt > 0.65)) {
      setRevealed(false);
    }
  };

  const topTaste = useMemo(() => topTasteBranch(tasteProfile), [tasteProfile]);
  const totalTastePts = useMemo(() => totalTastePoints(tasteProfile), [tasteProfile]);

  const syncAccountTaste = useCallback(
    (next: typeof tasteProfile) => {
      if (!user) return;
      void apiClient.syncTasteProfile(next).catch(() => {});
    },
    [user]
  );

  const handleToggleTaste = (next: boolean) => {
    updateEconomy((prev) => advanceQuest(prev, 'taste'));
    setTasteProfile((prev) => {
      const updated = { ...prev, enabled: next };
      syncAccountTaste(updated);
      return updated;
    });
  };
  const handleChangeTastePriority = (priority: TastePriority) => {
    updateEconomy((prev) => advanceQuest(prev, 'taste'));
    setTasteProfile((prev) => {
      const updated = { ...prev, priority };
      syncAccountTaste(updated);
      return updated;
    });
  };
  const handleAdjustTaste = (id: TasteBranchId, delta: number) => {
    updateEconomy((prev) => advanceQuest(prev, 'taste'));
    setTasteProfile((prev) => {
      const updated = addTastePoints(prev, [id], delta);
      syncAccountTaste(updated);
      return updated;
    });
  };
  const handleResetTaste = () => {
    const updated = emptyTasteProfile();
    setTasteProfile(updated);
    syncAccountTaste(updated);
  };

  return (
    <div className={`site-shell ${spinning || subModeSpinning ? 'is-spinning-mode' : ''}`}>
      <div className="aurora-bg" aria-hidden="true">
        <div className="aurora-blob aurora-1" />
        <div className="aurora-blob aurora-2" />
        <div className="aurora-blob aurora-3" />
        <div className="aurora-blob aurora-4" />
      </div>

      <RevealParticles trigger={particleBurst} rarity={result?.rarity ?? 0} reducedMotion={reducedMotion} />
      {flashTier3 && <div className="tier3-flash" aria-hidden="true" />}
      {curtainTier4 && <div className="tier4-curtain" aria-hidden="true" />}

      <header className={`site-header liquid-glass ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="header-inner">
          <a href={`${basePath}/`} className="brand">
            <picture>
              <source media="(max-width: 900px)" srcSet={`${basePath}/brand/icon-cs-v2.webp`} />
              <img
                className="brand-logo"
                src={`${basePath}/brand/logo-cs-v2.webp`}
                width={180}
                height={60}
                alt="Trưa Nay Ăn Gì"
                fetchPriority="high"
              />
            </picture>
          </a>
          <div className="header-actions">
            <button
              type="button"
              disabled={spinning || subModeSpinning}
              onClick={() => switchMode('food')}
              className={`header-control ${
                activeMode === 'food'
                  ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
            >
              <UtensilsCrossed size={15} className="text-emerald-300" aria-hidden="true" />
              <span>{language === 'vi' ? 'Ăn gì' : 'Food'}</span>
            </button>
            <button
              type="button"
              disabled={spinning || subModeSpinning}
              onClick={() => switchMode('hangout')}
              className={`header-control ${
                activeMode === 'hangout'
                  ? 'border-sky-400/60 bg-sky-500/25 text-sky-100'
                  : 'border-sky-400/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20'
              }`}
              aria-label={language === 'vi' ? 'Random đi chơi Mậu A' : 'Random hangout spots'}
            >
              <Compass size={15} className="text-sky-300" aria-hidden="true" />
              <span>{language === 'vi' ? 'Đi chơi' : 'Hangout'}</span>
            </button>
            <button
              type="button"
              disabled={spinning || subModeSpinning}
              onClick={() => switchMode('tonight')}
              className={`header-control ${
                activeMode === 'tonight'
                  ? 'border-fuchsia-400/60 bg-fuchsia-500/25 text-fuchsia-100'
                  : 'border-fuchsia-400/30 bg-fuchsia-500/10 text-fuchsia-200 hover:bg-fuchsia-500/20'
              }`}
              aria-label={language === 'vi' ? 'Tối nay làm gì & trêu ai' : "Tonight's chaos & memes"}
            >
              <Laugh size={15} className="text-fuchsia-300" aria-hidden="true" />
              <span>{language === 'vi' ? 'Tối nay' : 'Tonight'}</span>
            </button>
            <button
              type="button"
              className="header-control border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
              onClick={() => setMissionsOpen(true)}
              aria-label={language === 'vi' ? 'Nhiệm vụ & Chìa khóa CS:GO' : 'CS:GO Quests & Keys'}
            >
              <KeyRound size={15} className="text-amber-300" aria-hidden="true" />
              <span className="font-bold tabular-nums">{economy.keys}</span>
              <span>{language === 'vi' ? 'Nhiệm vụ' : 'Quests'}</span>
              {claimableQuestsCount > 0 && (
                <span className="ml-0.5 rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-slate-950">
                  {claimableQuestsCount}
                </span>
              )}
            </button>
            <button
              type="button"
              className="header-control scanner-trigger-btn"
              onClick={() => {
                setScanInitialDish('');
                setScannerOpen(true);
                updateEconomy((prev) => advanceQuest(prev, 'inspect'));
              }}
              aria-label="AI Food Scanner"
            >
              <ScanLine size={16} aria-hidden="true" />
              <span>{language === 'vi' ? 'Quét AI' : 'AI Scan'}</span>
            </button>
            {user ? (
              <button
                type="button"
                className="header-control account-pill-btn"
                onClick={() => setHubOpen(true)}
                aria-label={user.displayName}
              >
                <AccountAvatar avatarId={user.avatarId} size={16} />
                <span className="account-pill-name">{user.displayName}</span>
                <span className="account-pill-lv">Lv.{user.level}</span>
                {user.role === 'admin' && (
                  <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                    ADMIN
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                className="header-control account-pill-btn"
                onClick={() => setAuthOpen(true)}
              >
                <LogIn size={16} aria-hidden="true" />
                <span>{language === 'vi' ? 'Tài khoản' : 'Account'}</span>
              </button>
            )}
            <TastePanel
              profile={tasteProfile}
              foods={population}
              language={language}
              disabled={spinning}
              onToggleEnabled={handleToggleTaste}
              onChangePriority={handleChangeTastePriority}
              onAdjustBranch={handleAdjustTaste}
              onReset={handleResetTaste}
            />
            <PreferencesPanel preferences={preferences} language={language} disabled={spinning} />
            <button
              type="button"
              className="header-control language-button"
              onClick={() => changeLanguage(language === 'vi' ? 'en' : 'vi')}
              aria-label={t.language}
            >
              <Languages size={16} aria-hidden="true" />
              <LanguageFlag nextLang={language === 'vi' ? 'en' : 'vi'} />
              <span>{language === 'vi' ? 'EN' : 'VI'}</span>
            </button>
            <button
              type="button"
              className="header-control sound-button"
              onClick={() => {
                audio.current?.setMuted(sound);
                setSound(!sound);
              }}
              aria-label={sound ? t.turnSoundOff : t.turnSoundOn}
            >
              {sound ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
              {sound && (
                <span className="sound-waves" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              )}
              <span>{sound ? t.soundOn : t.soundOff}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {cookieError && (
          <p role="status" className="status-banner">
            {cookieError}
          </p>
        )}

        {/* Unified CS:GO Top Mode Menu Bar — Liquid Glass matching main GUI */}
        <nav
          aria-label={language === 'vi' ? 'Chọn chế độ quay CS:GO' : 'Choose CS:GO wheel mode'}
          className="liquid-glass mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/18 bg-slate-950/65 p-2.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={spinning || subModeSpinning}
              onClick={() => switchMode('food')}
              className={`area-pill inline-flex items-center gap-2 px-4 py-2 text-sm font-bold ${
                activeMode === 'food' ? 'is-active' : ''
              }`}
              style={
                activeMode === 'food'
                  ? ({ borderColor: '#34d399', boxShadow: '0 0 14px rgba(52,211,153,0.32)' } as React.CSSProperties)
                  : undefined
              }
            >
              <UtensilsCrossed size={15} className="text-emerald-300" aria-hidden="true" />
              <span>{language === 'vi' ? 'Quay Đồ Ăn (CS:GO)' : 'Food Case (CS:GO)'}</span>
            </button>
            <button
              type="button"
              disabled={spinning || subModeSpinning}
              onClick={() => switchMode('hangout')}
              className={`area-pill inline-flex items-center gap-2 px-4 py-2 text-sm font-bold ${
                activeMode === 'hangout' ? 'is-active' : ''
              }`}
              style={
                activeMode === 'hangout'
                  ? ({ borderColor: '#38bdf8', boxShadow: '0 0 14px rgba(56,189,248,0.32)' } as React.CSSProperties)
                  : undefined
              }
            >
              <Compass size={15} className="text-sky-300" aria-hidden="true" />
              <span>{language === 'vi' ? 'Quay Đi Chơi Mậu A (15 điểm)' : 'Hangout Case (15 spots)'}</span>
            </button>
            <button
              type="button"
              disabled={spinning || subModeSpinning}
              onClick={() => switchMode('tonight')}
              className={`area-pill inline-flex items-center gap-2 px-4 py-2 text-sm font-bold ${
                activeMode === 'tonight' ? 'is-active' : ''
              }`}
              style={
                activeMode === 'tonight'
                  ? ({ borderColor: '#e879f9', boxShadow: '0 0 14px rgba(232,121,249,0.32)' } as React.CSSProperties)
                  : undefined
              }
            >
              <Laugh size={15} className="text-fuchsia-300" aria-hidden="true" />
              <span>{language === 'vi' ? 'Tối Nay Làm Gì · Trêu Ai' : "Tonight's Chaos & Memes"}</span>
            </button>
          </div>
          <span className="hidden px-2 text-xs font-medium text-slate-300 lg:inline">
            {language === 'vi'
              ? 'Giao diện CS:GO đồng bộ · Nhóm Khang, Tú, Tuấn, Dũng, Thiên'
              : 'Unified CS:GO UI · Squad Khang, Tú, Tuấn, Dũng, Thiên'}
          </span>
        </nav>

        {activeMode === 'hangout' && (
          <HangoutPickerSection
            language={language}
            reducedMotion={reducedMotion}
            onPlaySound={playCaseSound}
            onUnlockSound={unlockCaseSound}
            onSpinningChange={setSubModeSpinning}
          />
        )}

        {activeMode === 'tonight' && (
          <TonightChaosSection
            language={language}
            reducedMotion={reducedMotion}
            onPlaySound={playCaseSound}
            onUnlockSound={unlockCaseSound}
            onSpinningChange={setSubModeSpinning}
          />
        )}

        {activeMode === 'food' && (
        <>
        <div className="intro" ref={heroRef} onPointerMove={handleHeroPointerMove}>
          <div className="hero-bg-icons" aria-hidden="true">
            <UtensilsCrossed size={54} className="hero-bg-icon icon-a" />
            <Store size={48} className="hero-bg-icon icon-b" />
            <Flame size={44} className="hero-bg-icon icon-c" />
          </div>
          <h1>{t.title}</h1>
          <div className="meta-bar">
            <span className="hero-chip">
              <Wallet size={14} aria-hidden="true" />
              <strong>{validTarget ? priceLabel(target, language) : '—'}</strong>
            </span>
            {capMax && (
              <span className="hero-chip is-active">
                <ShieldCheck size={14} aria-hidden="true" />
                <strong>{t.capMaxLabel}</strong>
              </span>
            )}
            {veg && (
              <span className="hero-chip is-active">
                <Leaf size={14} aria-hidden="true" />
                <strong>{t.vegetarian}</strong>
              </span>
            )}
            <span className={`hero-chip ${mauAOnly ? 'is-active' : ''}`}>
              <Store size={14} aria-hidden="true" />
              <strong>{mauAOnly ? t.mauAOnly : `${mauAPlaces.length} ${t.placeCountSuffix}`}</strong>
            </span>
            {tasteProfile.enabled && topTaste && (
              <span className="hero-chip is-active">
                <ChefHat size={14} aria-hidden="true" />
                <strong>
                  {language === 'vi' ? `Gu: ${topTaste.nameVi}` : `Taste: ${topTaste.nameEn}`} ({totalTastePts}đ)
                </strong>
              </span>
            )}
            {counterEnabled && (
              <span className="hero-chip local-counter" title={t.spinsTitle}>
                <Dices size={14} aria-hidden="true" />
                {t.spinsPrefix}{' '}
                <strong key={localSpins} className="odometer-num">
                  {localSpins === null
                    ? '—'
                    : new Intl.NumberFormat(language === 'vi' ? 'vi-VN' : 'en-US').format(localSpins)}
                </strong>{' '}
                {t.spinsSuffix}
              </span>
            )}
            {skippedToday.length > 0 && (
              <span className="hero-chip is-active">
                <EyeOff size={14} aria-hidden="true" />
                <span>
                  {t.skippedCountLabel} <strong>{skippedToday.length}</strong>
                </span>
                <button
                  type="button"
                  disabled={spinning}
                  onClick={handleRestoreSkipped}
                  className="ml-1 underline decoration-dotted underline-offset-2 hover:text-white disabled:opacity-50"
                >
                  {t.restoreSkipped}
                </button>
              </span>
            )}
            {result && !spinning && (
              <span className="hero-chip last-choice last-choice-chip">
                <span className="last-choice-thumb">
                  <FoodThumb food={result} language={language} />
                </span>
                <span>
                  {t.lastChoice} <strong>{foodName(result, language)}</strong>
                </span>
              </span>
            )}
          </div>
        </div>

        {!eligible.length && (
          <div role="status" className="empty-state-box">
            <div className="empty-state-icon" aria-hidden="true">
              <SearchX size={24} />
            </div>
            <p className="m-0 text-sm font-semibold">{t.emptyPool}</p>
            {(veg || mauAOnly || capMax || skippedToday.length > 0 || activeCaseId !== 'all') && (
              <div className="flex flex-wrap justify-center gap-2">
                {activeCaseId !== 'all' && (
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => setActiveCaseId('all')}
                  >
                    <PackageOpen size={15} aria-hidden="true" />
                    <span>{language === 'vi' ? 'Về Hòm Tổng Hợp' : 'All Dishes Case'}</span>
                  </button>
                )}
                {(veg || mauAOnly || capMax) && (
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => {
                      setVeg(false);
                      setMauAOnly(false);
                      setCapMax(false);
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t.resetFilters}</span>
                  </button>
                )}
                {skippedToday.length > 0 && (
                  <button
                    type="button"
                    className="continue-button"
                    onClick={handleRestoreSkipped}
                  >
                    <EyeOff size={15} aria-hidden="true" />
                    <span>
                      {t.restoreSkipped} ({skippedToday.length})
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {eligible.length > 0 && eligible.length <= 3 && (
          <div role="status" className="empty-state-box">
            <div className="empty-state-icon" aria-hidden="true">
              <AlertTriangle size={22} />
            </div>
            <p className="m-0 text-sm font-semibold">
              {t.narrowPoolPrefix} {eligible.length} {t.narrowPoolSuffix}
            </p>
            {(veg || mauAOnly || capMax || skippedToday.length > 0 || activeCaseId !== 'all') && (
              <div className="flex flex-wrap justify-center gap-2">
                {activeCaseId !== 'all' && (
                  <button
                    type="button"
                    className="continue-button"
                    disabled={spinning}
                    onClick={() => setActiveCaseId('all')}
                  >
                    <PackageOpen size={15} aria-hidden="true" />
                    <span>{language === 'vi' ? 'Về Hòm Tổng Hợp' : 'All Dishes Case'}</span>
                  </button>
                )}
                {(veg || mauAOnly || capMax) && (
                  <button
                    type="button"
                    className="continue-button"
                    disabled={spinning}
                    onClick={() => {
                      setVeg(false);
                      setMauAOnly(false);
                      setCapMax(false);
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{t.resetFilters}</span>
                  </button>
                )}
                {skippedToday.length > 0 && (
                  <button
                    type="button"
                    className="continue-button"
                    disabled={spinning}
                    onClick={handleRestoreSkipped}
                  >
                    <EyeOff size={15} aria-hidden="true" />
                    <span>
                      {t.restoreSkipped} ({skippedToday.length})
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-white/15 bg-slate-950/55 p-3.5 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {CSGO_CASES.map((c) => {
                const active = c.id === activeCaseId;
                const count = caseCounts.get(c.id) ?? 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={spinning}
                    onClick={() => setActiveCaseId(c.id)}
                    className={`area-pill inline-flex items-center gap-1.5 ${active ? 'is-active' : ''}`}
                    style={
                      active
                        ? ({ borderColor: c.accent, boxShadow: `0 0 12px ${c.accent}44` } as React.CSSProperties)
                        : undefined
                    }
                  >
                    <PackageOpen size={13} style={{ color: c.accent }} aria-hidden="true" />
                    <span>{language === 'vi' ? c.nameVi : c.nameEn}</span>
                    <span className="text-[11px] opacity-80">({count})</span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      {c.keyCost}
                      <KeyRound size={10} aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                <Switch
                  checked={economy.blindMode}
                  disabled={spinning}
                  onCheckedChange={(checked) =>
                    updateEconomy((prev) => ({ ...prev, blindMode: checked }))
                  }
                  aria-label={language === 'vi' ? 'Ẩn món kiểu Hòm Kín' : 'Blind CS:GO mode'}
                />
                <span>{language === 'vi' ? 'Hòm kín (ẩn món)' : 'Blind mode'}</span>
              </label>
              <button
                type="button"
                className="continue-button py-1.5 text-xs"
                onClick={() => setMissionsOpen(true)}
              >
                <KeyRound size={14} className="text-amber-300" aria-hidden="true" />
                <span>
                  {economy.keys} {language === 'vi' ? 'chìa · Nhận thêm' : 'keys · Quests'}
                  {claimableQuestsCount > 0 ? ` (+${claimableQuestsCount})` : ''}
                </span>
              </button>
            </div>
          </div>

          {eligible.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
              <span className="font-semibold text-slate-400">
                {language === 'vi' ? 'Tỉ lệ rơi CS:GO:' : 'Case odds:'}
              </span>
              {t.tiers.map((tier, idx) => {
                const pct = rarityOdds[idx] ?? 0;
                if (pct < 0.05) return null;
                return (
                  <span
                    key={tier}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5"
                  >
                    <i
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: TIER_COLORS[idx] }}
                    />
                    <span>{tier}</span>
                    <strong className="tabular-nums text-white">{pct.toFixed(1)}%</strong>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <section
          ref={casePanelRef}
          className={`case-panel liquid-glass relative ${finale ? 'is-finale' : ''}`}
          aria-label={t.caseLabel}
        >
          <div className={`reel-window ${moving ? 'is-spinning' : ''} ${fastNeedle ? 'is-fast' : ''}`} ref={viewport}>
            <div className="selector-glow-beam" aria-hidden="true" />
            <div className="selector-line" aria-hidden="true" />
            <div className="reel-track" ref={attachTrack}>
              {reel
                .filter(({ id }) => id >= visibleStart && id < visibleStart + 12)
                .map(({ food, id }) => (
                  <FoodCard
                    key={id}
                    food={food}
                    language={language}
                    blind={economy.blindMode || (!hasEnoughKeys && !spinning)}
                    slot={id}
                  />
                ))}
            </div>
            <div className="reel-fade left" aria-hidden="true" />
            <div className="reel-fade right" aria-hidden="true" />
            {!hasEnoughKeys && !spinning && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-slate-950/70 p-4 text-center backdrop-blur-[3px]">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-500/20 px-3.5 py-1.5 text-xs font-bold text-amber-200">
                  <Lock size={14} aria-hidden="true" />
                  <span>
                    {language === 'vi'
                      ? `Hòm đang khóa · Cần ${activeCase.keyCost} chìa khóa (đang có ${economy.keys})`
                      : `Case locked · Requires ${activeCase.keyCost} key(s) (you have ${economy.keys})`}
                  </span>
                </div>
                <button
                  type="button"
                  className="continue-button border-amber-400/50 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35"
                  onClick={() => setMissionsOpen(true)}
                >
                  <KeyRound size={15} aria-hidden="true" />
                  <span>
                    {language === 'vi' ? 'Làm nhiệm vụ lấy chìa khóa' : 'Do quests to earn keys'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="control-bar liquid-glass">
          <div className="filters">
            <div className="budget">
              <label id="budget-label">
                <Wallet size={14} aria-hidden="true" />
                <span>{t.spend}</span>
              </label>
              <div className="budget-inputs">
                <Select value={budget} onValueChange={(v) => setBudget(v ?? '50')} disabled={spinning}>
                  <SelectTrigger aria-labelledby="budget-label">
                    <SelectValue>
                      {budget === 'custom' ? t.custom : priceLabel(budget, language)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {['10', '35', '50', '75', '100', '150'].map((v) => (
                      <SelectItem key={v} value={v}>
                        <Coins size={14} className="text-amber-300" aria-hidden="true" />
                        <span>{priceLabel(v, language)}</span>
                      </SelectItem>
                    ))}
                    <SelectItem value="custom">
                      <Coins size={14} className="text-amber-300" aria-hidden="true" />
                      <span>{t.custom}</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
                {budget === 'custom' && (
                  <div className="custom-spend">
                    <input
                      aria-label={t.customSpend}
                      aria-invalid={!validTarget}
                      type="number"
                      inputMode="numeric"
                      min="5"
                      max="180"
                      step="1"
                      value={custom}
                      disabled={spinning}
                      onChange={(e) => setCustom(e.target.value)}
                    />
                    <span>{t.thousandPerMeal}</span>
                  </div>
                )}
              </div>
              {!validTarget ? (
                <small className="spend-note spend-error" role="alert">
                  {t.spendError}
                </small>
              ) : (
                <>
                  <small className="spend-note">
                    {capMax ? t.capMaxHint : t.targetAverageHint}
                  </small>
                  {eligible.length > 0 && (veg || mauAOnly || capMax || Math.abs(filteredMean - target) > 0.5) && (
                    <small className="spend-note">
                      {t.poolAverage} {priceLabel(Math.round(filteredMean), language, true)} {t.perMeal}
                    </small>
                  )}
                </>
              )}
            </div>

            <div className="filter-toggles">
              <label className="filter-switch">
                <Switch
                  checked={capMax}
                  onCheckedChange={setCapMax}
                  disabled={spinning}
                  aria-label={t.capMaxLabel}
                />
                <span>
                  <span
                    className="dish-icon-orb"
                    aria-hidden="true"
                    style={{ '--orb-color': '#fbbf24', width: 24, height: 24 } as React.CSSProperties}
                  >
                    <ShieldCheck size={13} />
                  </span>
                  {t.capMaxLabel}
                </span>
              </label>

              <label className="filter-switch">
                <Switch
                  checked={veg}
                  onCheckedChange={setVeg}
                  disabled={spinning}
                  aria-label={t.vegetarianOnly}
                />
                <span>
                  <span
                    className="dish-icon-orb"
                    aria-hidden="true"
                    style={{ '--orb-color': '#34d399', width: 24, height: 24 } as React.CSSProperties}
                  >
                    <Leaf size={13} />
                  </span>
                  {t.vegetarian}
                </span>
              </label>

              <label className="filter-switch">
                <Switch
                  checked={mauAOnly}
                  onCheckedChange={setMauAOnly}
                  disabled={spinning}
                  aria-label={t.mauAOnly}
                />
                <span>
                  <span
                    className="dish-icon-orb"
                    aria-hidden="true"
                    style={{ '--orb-color': '#38bdf8', width: 24, height: 24 } as React.CSSProperties}
                  >
                    <Store size={13} />
                  </span>
                  {t.mauAOnly}
                </span>
              </label>
            </div>
          </div>

          <div className="open-wrap">
            {hasEnoughKeys || spinning ? (
              <button
                type="button"
                className="open-button"
                disabled={spinning || !validTarget || !eligible.length}
                onClick={open}
              >
                {spinning ? (
                  <Sparkles size={20} aria-hidden="true" />
                ) : (
                  <PackageOpen size={20} aria-hidden="true" />
                )}
                <span>
                  {spinning
                    ? t.opening
                    : `${result ? t.openAgain : t.open} (-${activeCase.keyCost} 🗝️)`}
                </span>
                {spinning && <AudioLines size={18} aria-hidden="true" />}
              </button>
            ) : (
              <button
                type="button"
                className="open-button"
                onClick={() => setMissionsOpen(true)}
              >
                <KeyRound size={20} aria-hidden="true" />
                <span>
                  {language === 'vi'
                    ? `Nhận chìa khóa (${economy.keys}/${activeCase.keyCost})`
                    : `Get keys (${economy.keys}/${activeCase.keyCost})`}
                </span>
              </button>
            )}
          </div>
        </div>

        <PlacesSection
          language={language}
          placeArea={placeArea}
          onSelectArea={setPlaceArea}
          onPlaceInteract={() => updateEconomy((prev) => advanceQuest(prev, 'places'))}
        />

        <section className="inventory" aria-labelledby="inventory-heading">
          <div className="section-heading">
            <div className="inventory-title-row">
              <h2 id="inventory-heading">
                <Utensils size={20} className="text-amber-300" aria-hidden="true" />
                <span>{t.items}</span>
                <span className="section-count">
                  {eligible.length} {t.dishCountSuffix}
                </span>
              </h2>
              <PreferencesPanel
                preferences={preferences}
                language={language}
                disabled={spinning}
                variant="inventory"
              />
            </div>
            <div
              className="rarity-legend"
              aria-label={language === 'vi' ? 'Mức giá theo màu vạch' : 'Price tier bar legend'}
            >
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
          <div className="inventory-grid">{inventoryCards}</div>
        </section>
        </>
        )}

        <WinnerDialog
          open={revealed}
          onOpenChange={setRevealed}
          food={result}
          places={matchedPlaces}
          language={language}
          reducedMotion={reducedMotion}
          tasteLiked={tasteLiked}
          copiedShare={copiedShare}
          onBoostTaste={(food) => {
            setTasteProfile((prev) => addTastePoints(prev, classifyFoodBranches(food), 2));
            updateEconomy((prev) => advanceQuest(prev, 'taste'));
            setTasteLiked(true);
          }}
          onSkipToday={handleSkipToday}
          onShare={handleShare}
          onSpinAgain={() => {
            setRevealed(false);
            requestAnimationFrame(() => open());
          }}
          onScanDish={(food) => {
            setRevealed(false);
            setScanInitialDish(foodName(food, language));
            setScannerOpen(true);
          }}
          onGrabberTouchStart={handleGrabberTouchStart}
          onGrabberTouchEnd={handleGrabberTouchEnd}
        />

        <AuthDialog
          open={authOpen}
          onOpenChange={setAuthOpen}
          language={language}
          googleOAuthConfigured={Boolean(serverConfig?.googleOAuthConfigured)}
          onAuthenticated={(loggedIn) => {
            setUser(loggedIn);
            if (loggedIn.tasteProfile && Object.keys(loggedIn.tasteProfile).length > 0) {
              setTasteProfile(validateTasteProfile(loggedIn.tasteProfile));
            }
          }}
        />

        {user && (
          <AccountHubDialog
            open={hubOpen}
            onOpenChange={setHubOpen}
            user={user}
            tasteProfile={tasteProfile}
            language={language}
            onUserChange={setUser}
            onOpenScanner={() => {
              setScanInitialDish('');
              setScannerOpen(true);
            }}
          />
        )}

        <FoodScannerDialog
          open={scannerOpen}
          onOpenChange={setScannerOpen}
          foods={eligible}
          language={language}
          serverConfig={serverConfig}
          user={user}
          initialDishName={scanInitialDish}
          onRequireAuth={() => setAuthOpen(true)}
          onUserUpdated={setUser}
        />

        <FoodPreviewDialog
          food={previewFood}
          places={previewPlaces}
          language={language}
          onClose={() => setPreviewFood(null)}
        />

        <CsgoMissionsDialog
          open={missionsOpen}
          onOpenChange={setMissionsOpen}
          economy={economy}
          foodsByKey={foodsByKey}
          language={language}
          isAdmin={user?.role === 'admin'}
          onClaimQuest={(questId: QuestId) =>
            updateEconomy((prev) => claimQuest(prev, questId).next)
          }
          onClaimEmergency={() =>
            updateEconomy((prev) => claimEmergencyKey(prev).next)
          }
          onClearDrops={() =>
            updateEconomy((prev) => ({ ...prev, drops: [] }))
          }
          onAdminGrantKeys={(amount: number) =>
            updateEconomy((prev) => ({ ...prev, keys: prev.keys + amount }))
          }
          onAdminResetQuests={() =>
            updateEconomy((prev) => ({ ...prev, quests: createDailyQuests() }))
          }
        />
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-left">
            <strong>Trưa Nay Ăn Gì</strong>
            <span className="footer-sep">·</span>
            <span>{t.areaNote}</span>
            <span className="footer-sep">·</span>
            <a href={`${basePath}/privacy.html`}>{t.privacy}</a>
            <span className="footer-sep">·</span>
            <a href={`${basePath}/terms.html`}>{t.terms}</a>
          </div>

          <div className="footer-right">
            <a
              className="footer-social"
              href="https://www.facebook.com/share/g/19S49GH46A/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.facebook}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M14.2 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H8V13h2.8v8h3.4Z"
                />
              </svg>
              <span>Facebook</span>
            </a>
            <a
              className="footer-social"
              href="https://github.com/truanayangi-com/truanayangi"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.github}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.71.5.1.68-.22.68-.49v-1.91c-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .08 1.53 1.06 1.53 1.06.9 1.57 2.35 1.12 2.92.86.09-.66.35-1.12.64-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.96a9.3 9.3 0 0 1 2.5.35c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.79-4.57 5.05.36.32.68.94.68 1.89v2.8c0 .27.18.59.69.49A10.25 10.25 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z"
                />
              </svg>
              <span>GitHub</span>
            </a>
            <span className="footer-attr">
              <span>{t.madeWithHeart}</span>
              <Heart size={13} className="heart-icon" aria-hidden="true" />
              <span>· {t.footer}</span>
              <a href="https://github.com/sourcesounds/csgo" target="_blank" rel="noopener noreferrer">
                SourceSounds
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
