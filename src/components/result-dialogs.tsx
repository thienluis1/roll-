import type { CSSProperties, TouchEvent } from 'react';
import {
  Camera,
  Check,
  Circle,
  Crown,
  EyeOff,
  Flame,
  Gem,
  MapPin,
  Navigation,
  PackageOpen,
  Phone,
  RotateCcw,
  Share2,
  Sparkles,
  Store,
  ThumbsUp,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { FoodImage, MysteryArt, TIER_COLORS } from '@/components/food-media';
import type { Food } from '@/lib/foods';
import { copy, foodName, foodPriceLabel, foodSubtitle, type Language } from '@/lib/i18n';
import { dishSearchUrl, phoneHref, placeDirectionsUrl, type Place } from '@/lib/places';
import { classifyFoodBranches, TASTE_BRANCHES } from '@/lib/taste-profile';

export const TIER_ICONS = [Circle, Gem, Sparkles, Flame, Crown];

function FoodBranchesRow({ food, language }: { food: Food; language: Language }) {
  const t = copy[language];
  const TierIcon = TIER_ICONS[food.rarity];
  const branches = classifyFoodBranches(food)
    .map((id) => TASTE_BRANCHES.find((b) => b.id === id))
    .filter((b): b is (typeof TASTE_BRANCHES)[number] => Boolean(b));

  return (
    <div
      className="winner-meta-row"
      style={{ '--rarity': TIER_COLORS[food.rarity] } as CSSProperties}
    >
      <div className="winner-badges-line">
        <span className="tier-badge">
          <TierIcon size={14} aria-hidden="true" />
          <span>{t.tiers[food.rarity]}</span>
        </span>
        {branches.map((b) => (
          <span
            key={b.id}
            className="taste-branch-pill"
            style={{ '--branch-color': b.color } as CSSProperties}
          >
            {language === 'vi' ? b.nameVi : b.nameEn}
          </span>
        ))}
      </div>
      {food.quip && <p className="winner-quip">“{food.quip}”</p>}
    </div>
  );
}

function PlaceSuggestions({
  places,
  language,
  showEmpty,
}: {
  places: Place[];
  language: Language;
  showEmpty: boolean;
}) {
  const t = copy[language];
  if (!places.length) {
    return showEmpty ? (
      <p className="winner-places-empty">
        <PackageOpen size={18} aria-hidden="true" />
        <span>{t.placesEmptyForDish}</span>
      </p>
    ) : null;
  }

  return (
    <div className="winner-places">
      <div className="winner-places-head">
        <h3>{t.placesPopupHeading}</h3>
        <span className="unverified-note">{t.unverifiedTag}</span>
      </div>
      <ul className="winner-place-list">
        {places.map((place) => (
          <li key={place.id} className="winner-place-item">
            <div className="winner-place-left">
              <span
                className="dish-icon-orb"
                aria-hidden="true"
                style={{ '--orb-color': '#10b981', width: 32, height: 32 } as CSSProperties}
              >
                <Store size={15} />
              </span>
              <div className="winner-place-info">
                <strong>{place.name}</strong>
                <span>
                  {place.area}
                  {place.street ? ` · ${place.street}` : ''}
                  {place.hoursLabel ? ` · ${language === 'vi' ? place.hoursLabel : place.hoursLabelEn ?? place.hoursLabel}` : ''}
                </span>
              </div>
            </div>
            <div className="winner-place-actions">
              {place.phone && (
                <a className="place-btn call-btn" href={phoneHref(place.phone)}>
                  <Phone size={15} aria-hidden="true" />
                  <span>{t.callAction}</span>
                </a>
              )}
              <a
                className="place-btn map-btn"
                href={placeDirectionsUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation size={15} aria-hidden="true" />
                <span>{t.directionsAction}</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function WinnerDialog({
  open,
  onOpenChange,
  food,
  places,
  language,
  reducedMotion,
  tasteLiked,
  copiedShare,
  onBoostTaste,
  onSkipToday,
  onShare,
  onSpinAgain,
  onScanDish,
  onGrabberTouchStart,
  onGrabberTouchEnd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  food: Food | null;
  places: Place[];
  language: Language;
  reducedMotion: boolean;
  tasteLiked: boolean;
  copiedShare: boolean;
  onBoostTaste: (food: Food) => void;
  onSkipToday?: (food: Food) => void;
  onShare: () => void;
  onSpinAgain: () => void;
  onScanDish?: (food: Food) => void;
  onGrabberTouchStart: (e: TouchEvent) => void;
  onGrabberTouchEnd: (e: TouchEvent) => void;
}) {
  const t = copy[language];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`winner-dialog liquid-glass ${food ? `tier-${food.rarity}` : ''}`}
        showCloseButton={false}
      >
        {food && (
          <>
            <div
              className="sheet-grabber"
              aria-hidden="true"
              onTouchStart={onGrabberTouchStart}
              onTouchEnd={onGrabberTouchEnd}
            />
            <div className="winner-header">
              <span className="winner-label">{t.newItem}</span>
              <DialogTitle className="winner-title">
                <span className={food.rarity === 3 ? 'tier3-grad' : undefined}>
                  {foodName(food, language)}
                </span>
              </DialogTitle>
              <DialogDescription className="winner-description">
                {t.referencePrice} · {foodPriceLabel(food, language, true)} {food.specialMeme ? '' : t.perPerson}
              </DialogDescription>
            </div>

            <div
              className="winner-stage"
              style={{ '--rarity': TIER_COLORS[food.rarity] } as CSSProperties}
            >
              {food.rarity === 1 && !reducedMotion && <div className="tier-ripple" aria-hidden="true" />}
              {food.rarity >= 2 && !reducedMotion && <div className="tier-rays" aria-hidden="true" />}
              {food.rarity === 4 && (
                <div className="crown-drop" aria-hidden="true">
                  <Crown size={20} />
                </div>
              )}
              <div
                className="winner-art card-photo"
                style={{ '--rarity': TIER_COLORS[food.rarity] } as CSSProperties}
              >
                <FoodImage food={food} language={language} eager />
              </div>
            </div>

            <FoodBranchesRow food={food} language={language} />
            <PlaceSuggestions places={places} language={language} showEmpty />

            <div className="winner-actions">
              <div className="winner-actions-left">
                <button
                  type="button"
                  className={`continue-button ${tasteLiked ? 'is-liked' : ''}`}
                  disabled={tasteLiked}
                  onClick={() => onBoostTaste(food)}
                >
                  {tasteLiked ? <Check size={16} aria-hidden="true" /> : <ThumbsUp size={16} aria-hidden="true" />}
                  <span>{tasteLiked ? t.tasteBoosted : t.tasteBoost}</span>
                </button>
                <button type="button" className="continue-button" onClick={onShare}>
                  {copiedShare ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                  <span>{copiedShare ? t.copied : t.share}</span>
                </button>
                <button type="button" className="continue-button" onClick={onSpinAgain}>
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>{t.spinAgainShort}</span>
                </button>
                {onSkipToday && (
                  <button
                    type="button"
                    className="continue-button"
                    onClick={() => onSkipToday(food)}
                  >
                    <EyeOff size={16} aria-hidden="true" />
                    <span>{t.skipToday}</span>
                  </button>
                )}
                {onScanDish && (
                  <button type="button" className="continue-button" onClick={() => onScanDish(food)}>
                    <Camera size={16} aria-hidden="true" />
                    <span>{language === 'vi' ? 'Quét ảnh +XP' : 'AI Scan +XP'}</span>
                  </button>
                )}
              </div>
              <a
                className="find-button"
                href={dishSearchUrl(food.name)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MapPin size={16} aria-hidden="true" />
                <span>{places.length > 0 ? t.find : t.findOnMaps}</span>
              </a>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FoodPreviewDialog({
  food,
  places,
  language,
  onClose,
}: {
  food: Food | null;
  places: Place[];
  language: Language;
  onClose: () => void;
}) {
  const t = copy[language];
  return (
    <Dialog open={food !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="winner-dialog liquid-glass" showCloseButton={false}>
        {food && (
          <>
            <div className="winner-header">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <DialogTitle className="winner-title">
                    {food.specialMeme
                      ? language === 'vi'
                        ? 'Đồ ăn bí ẩn (1 Tỷ · Che lại)'
                        : 'Hidden Mystery Dish (1 Billion)'
                      : foodName(food, language)}
                  </DialogTitle>
                  <DialogDescription className="winner-description">
                    {foodPriceLabel(food, language, true)} {food.specialMeme ? '' : t.perPerson} ·{' '}
                    {food.specialMeme
                      ? language === 'vi'
                        ? 'Quay hòm CS:GO để mở khóa bí mật 1 Tỷ!'
                        : 'Open a CS:GO case to reveal this 1B mystery!'
                      : foodSubtitle(food, language)}
                  </DialogDescription>
                </div>
                <button
                  type="button"
                  className="continue-button px-3"
                  onClick={onClose}
                  aria-label={t.previewClose}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              className="winner-art card-photo"
              style={{ '--rarity': TIER_COLORS[food.rarity] } as CSSProperties}
            >
              {food.specialMeme ? <MysteryArt language={language} /> : <FoodImage food={food} language={language} eager />}
            </div>
            <FoodBranchesRow food={food} language={language} />
            <PlaceSuggestions places={places} language={language} showEmpty={false} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
