import { MapPinned, Navigation, Phone, Store, UtensilsCrossed } from 'lucide-react';
import { getDishIcon } from '@/lib/dish-icons';
import { copy, type Language } from '@/lib/i18n';
import {
  mauAAreas,
  mauAPlaces,
  phoneHref,
  placeDirectionsUrl,
  placeSources,
  type Place,
} from '@/lib/places';

export function PlacesSection({
  language,
  placeArea,
  onSelectArea,
  onPlaceInteract,
}: {
  language: Language;
  placeArea: 'all' | Place['area'];
  onSelectArea: (area: 'all' | Place['area']) => void;
  onPlaceInteract?: () => void;
}) {
  const t = copy[language];
  const filteredPlaces =
    placeArea === 'all' ? mauAPlaces : mauAPlaces.filter((p) => p.area === placeArea);

  return (
    <section className="places-section" aria-labelledby="places-heading">
      <div className="section-heading">
        <div className="section-title-group">
          <h2 id="places-heading">
            <Store size={20} className="text-emerald-400" aria-hidden="true" />
            <span>{t.placesHeading}</span>
            <span className="section-count">
              {filteredPlaces.length} {t.placeCountSuffix}
            </span>
          </h2>
          <p className="section-note">{t.placesNote}</p>
        </div>
        <div className="area-filter-pills" role="group" aria-label={t.allAreas}>
          <button
            type="button"
            className={`area-pill ${placeArea === 'all' ? 'is-active' : ''}`}
            onClick={() => {
              onSelectArea('all');
              onPlaceInteract?.();
            }}
          >
            {t.allAreas} ({mauAPlaces.length})
          </button>
          {mauAAreas.map((area) => {
            const count = mauAPlaces.filter((p) => p.area === area).length;
            return (
              <button
                key={area}
                type="button"
                className={`area-pill ${placeArea === area ? 'is-active' : ''}`}
                onClick={() => {
                  onSelectArea(area);
                  onPlaceInteract?.();
                }}
              >
                {area} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <div className="places-table-wrap liquid-glass">
        <table className="places-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="th-inner">
                  <Store size={14} aria-hidden="true" />
                  <span>{t.colPlace}</span>
                </span>
              </th>
              <th scope="col">
                <span className="th-inner">
                  <MapPinned size={14} aria-hidden="true" />
                  <span>{t.colStreet}</span>
                </span>
              </th>
              <th scope="col">
                <span className="th-inner">
                  <UtensilsCrossed size={14} aria-hidden="true" />
                  <span>{t.colDishes}</span>
                </span>
              </th>
              <th scope="col">
                <span className="th-inner">
                  <Phone size={14} aria-hidden="true" />
                  <span>{t.colPhone}</span>
                </span>
              </th>
              <th scope="col">
                <span className="th-inner">
                  <Navigation size={14} aria-hidden="true" />
                  <span>{t.colDirections}</span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredPlaces.map((place) => (
              <tr key={place.id}>
                <td className="col-name" data-label={t.colPlace}>
                  <strong>{place.name}</strong>
                  <span className="place-area-badge">{place.area}</span>
                  {(place.hoursLabel || place.hoursLabelEn) && (
                    <span className="ml-1.5 inline-block rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      {language === 'vi' ? place.hoursLabel : place.hoursLabelEn}
                    </span>
                  )}
                </td>
                <td className="col-street" data-label={t.colStreet}>
                  {place.street ?? ''}
                </td>
                <td className="col-dishes" data-label={t.colDishes}>
                  {place.dishes.length > 0 ? (
                    <div className="dish-pills">
                      {place.dishes.map((dish) => {
                        const { icon: DIcon, color } = getDishIcon(dish);
                        return (
                          <span key={dish} className="dish-pill">
                            <DIcon size={12} color={color} aria-hidden="true" />
                            <span>{dish}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="unknown-dish">{t.unknownDishes}</span>
                  )}
                </td>
                <td className="col-phone" data-label={t.colPhone}>
                  {place.phone ? (
                    <a
                      className="table-action call-action"
                      href={phoneHref(place.phone)}
                      onClick={() => onPlaceInteract?.()}
                    >
                      <Phone size={14} aria-hidden="true" />
                      <span>{place.phone}</span>
                    </a>
                  ) : (
                    ''
                  )}
                </td>
                <td className="col-directions" data-label={t.colDirections}>
                  <a
                    className="table-action map-action"
                    href={placeDirectionsUrl(place)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onPlaceInteract?.()}
                  >
                    <Navigation size={14} aria-hidden="true" />
                    <span>{t.directionsAction}</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="places-sources">
        <span>{t.sourcesLabel}</span>{' '}
        {placeSources.map((src, index) => (
          <span key={src.code}>
            {index > 0 && ' · '}
            <a href={src.url} target="_blank" rel="noopener noreferrer">
              [{src.code}] {language === 'vi' ? src.noteVi : src.noteEn}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
