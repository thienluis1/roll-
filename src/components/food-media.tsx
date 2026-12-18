import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Store } from 'lucide-react';
import { getDishIcon } from '@/lib/dish-icons';
import type { Food } from '@/lib/foods';
import { copy, foodName, foodPriceLabel, foodSubtitle, type Language } from '@/lib/i18n';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const TIER_COLORS = ['#3B82F6', '#8B5CF6', '#D946EF', '#EF4444', '#F59E0B'];

// Single shared IntersectionObserver for lazy-loading sprite sheets in the catalog grid.
const observerCallbacks = new WeakMap<Element, () => void>();
let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = observerCallbacks.get(entry.target);
            if (cb) {
              observerCallbacks.delete(entry.target);
              sharedObserver?.unobserve(entry.target);
              cb();
            }
          }
        }
      },
      { rootMargin: '240px 0px' },
    );
  }
  return sharedObserver;
}

function useLazyVisible(eager: boolean) {
  const [visible, setVisible] = useState(eager);
  const elRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (eager || visible) return;
    const node = elRef.current;
    const obs = getSharedObserver();
    if (!node || !obs) {
      setVisible(true);
      return;
    }
    observerCallbacks.set(node, () => setVisible(true));
    obs.observe(node);
    return () => {
      observerCallbacks.delete(node);
      obs.unobserve(node);
    };
  }, [eager, visible]);

  return { visible, elRef };
}

export function DishOrb({ name, size = 14, box = 24 }: { name: string; size?: number; box?: number }) {
  const { icon: Icon, color } = getDishIcon(name);
  return (
    <span
      className="dish-icon-orb"
      aria-hidden="true"
      style={{ '--orb-color': color, width: box, height: box } as CSSProperties}
    >
      <Icon size={size} strokeWidth={1.75} />
    </span>
  );
}

export function FoodImage({
  food,
  language,
  eager = false,
}: {
  food: Food;
  language: Language;
  eager?: boolean;
}) {
  const [artFailed, setArtFailed] = useState(false);
  const { visible, elRef } = useLazyVisible(eager);

  useEffect(() => {
    setArtFailed(false);
  }, [food.art, food.image]);

  if (food.customId || (food.art && artFailed) || (!food.art && food.image < 0)) {
    return (
      <div className="food-image custom-food-art" role="img" aria-label={foodName(food, language)}>
        <DishOrb name={food.name} size={42} box={82} />
      </div>
    );
  }

  if (food.art) {
    return (
      <div className="food-art-wrap" ref={elRef}>
        {visible && (
          <img
            src={`${basePath}/${food.art}`}
            alt={foodName(food, language)}
            width={640}
            height={640}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            className="food-art-img"
            onError={() => setArtFailed(true)}
          />
        )}
        {food.image >= 132 && <span className="local-art-badge">Mậu A</span>}
      </div>
    );
  }

  const common = food.image >= 120;
  const lunch = food.image >= 72 && !common;
  const expanded = food.image >= 36;
  const index = common
    ? (food.image - 120) % 12
    : lunch
      ? (food.image - 72) % 12
      : expanded
        ? (food.image - 36) % 12
        : food.image % 4;
  const atlas = common
    ? `food-common-${Math.floor((food.image - 120) / 12)}`
    : lunch
      ? `food-lunch-${Math.floor((food.image - 72) / 12)}`
      : expanded
        ? `food-expanded-${Math.floor((food.image - 36) / 12)}`
        : `food-hd-${Math.floor(food.image / 4)}`;

  return (
    <div
      ref={elRef}
      role="img"
      aria-label={foodName(food, language)}
      className="food-image"
      style={
        visible
          ? {
              clipPath: common ? 'inset(0 0 4% 0)' : lunch ? 'inset(0 0 7% 0)' : undefined,
              backgroundImage: `url(${basePath}/${atlas}.webp)`,
              backgroundSize: expanded ? '400% 300%' : '200% 200%',
              backgroundPosition: expanded
                ? `${((index % 4) / 3) * 100}% ${(common ? [0, 50, 100] : [0, 46, 92])[Math.floor(index / 4)]}%`
                : `${(index % 2) * 100}% ${Math.floor(index / 2) * 100}%`,
            }
          : undefined
      }
    />
  );
}

export function FoodThumb({ food, language }: { food: Food; language: Language }) {
  if (food.art) {
    return (
      <img
        src={`${basePath}/${food.art}`}
        alt={foodName(food, language)}
        width={28}
        height={28}
        loading="lazy"
        decoding="async"
      />
    );
  }
  const { icon: Icon, color } = getDishIcon(food.name);
  return <Icon size={15} color={color} aria-hidden="true" />;
}

export function MysteryArt({ language }: { language: Language }) {
  return (
    <div className="mystery-art" role="img" aria-label={copy[language].mysteryAlt}>
      <div className="mystery-rays" />
      <svg className="mystery-emblem" viewBox="0 0 240 150" aria-hidden="true">
        <path
          className="gold-orbit"
          d="M120 5 174 27 193 75 174 123 120 145 66 123 47 75 66 27Z"
        />
        <path
          fill="#b27a16"
          d="m120 10 16 38 44-18-18 38 55 7-55 14 18 34-44-16-16 33-16-33-44 16 18-34-55-14 55-7-18-38 44 18Z"
        />
        <path
          fill="#ffe59a"
          d="m120 18 13 41 38-21-23 35 49 2-49 10 23 31-38-18-13 34-13-34-38 18 23-31-49-10 49-2-23-35 38 21Z"
        />
        <path
          fill="#372414"
          stroke="#eac366"
          strokeWidth="2"
          d="m120 34 35 20 0 42-35 20-35-20V54Z"
        />
        <path
          fill="#fff3ba"
          d="M104 61c0-22 36-24 36-2 0 10-12 13-13 20v4h-13v-6c0-9 12-12 12-18 0-8-11-7-11 2zm10 28h13v13h-13z"
        />
        <path
          fill="#fff5ce"
          d="m34 29 3 7 8 2-8 3-3 8-2-8-8-3 8-2zm164 66 3 9 10 2-10 3-3 10-3-10-9-3 9-2zM186 19l3 3-3 3-3-3zM52 117l3 3-3 3-3-3z"
        />
      </svg>
      <div className="mystery-sheen" />
    </div>
  );
}

export const FoodCard = memo(function FoodCard({
  food,
  language,
  small = false,
  blind = false,
  slot,
  hasMauA = false,
  onPreview,
}: {
  food: Food;
  language: Language;
  small?: boolean;
  blind?: boolean;
  slot?: number;
  hasMauA?: boolean;
  onPreview?: (food: Food) => void;
}) {
  const veiledCatalog = small && Boolean(food.specialMeme);
  const mystery = (!small && (blind || food.rarity === 4)) || veiledCatalog;
  const t = copy[language];
  const cardStyle = {
    '--rarity': TIER_COLORS[food.rarity],
    ...(slot === undefined ? {} : { position: 'absolute', left: slot * 254 }),
  } as CSSProperties;

  if (small && onPreview) {
    return (
      <button
        type="button"
        className={`food-card small ${veiledCatalog ? 'mystery-card' : ''}`}
        data-food-id={food.image}
        style={cardStyle}
        onClick={() => onPreview(food)}
        aria-label={
          veiledCatalog
            ? `${t.mystery} — ${foodPriceLabel(food, language, true)}`
            : `${foodName(food, language)} — ${foodPriceLabel(food, language, true)}`
        }
      >
        <div className="card-photo">
          {veiledCatalog ? <MysteryArt language={language} /> : <FoodImage food={food} language={language} />}
        </div>
        <div className="card-copy">
          <strong>{veiledCatalog ? (language === 'vi' ? 'Đồ ăn bí ẩn (Che lại)' : 'Mystery Dish (Hidden)') : foodName(food, language)}</strong>
          <span>{foodPriceLabel(food, language, true)}</span>
          {hasMauA && (
            <em className="card-local-note">
              <Store size={10} aria-hidden="true" />
              {t.hasMauAPlace}
            </em>
          )}
        </div>
      </button>
    );
  }

  return (
    <div
      className={`food-card ${small ? 'small' : ''} ${mystery ? 'mystery-card' : ''}`}
      data-slot-id={slot}
      data-food-id={food.image}
      style={cardStyle}
    >
      <div className="card-photo">
        {mystery ? <MysteryArt language={language} /> : <FoodImage food={food} language={language} eager />}
      </div>
      <div className="card-copy">
        <strong>
          {food.rarity === 4 ? t.mystery : mystery ? t.tiers[food.rarity] : foodName(food, language)}
        </strong>
        <span>{small ? foodPriceLabel(food, language, true) : foodSubtitle(food, language)}</span>
      </div>
    </div>
  );
});
