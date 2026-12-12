import { useApp } from '../hooks/useApp';
import { useDelayedOffersRedirect } from '../hooks/useDelayedOffersRedirect';
import { selectionFeedback } from '../utils/haptics';
import { announceStatus } from '../utils/announce';
import { SearchView } from './searchView';

/**
 * The Search panel (M3E O3), opened over the Offers context from the footer, the
 * Offers search action or the coverage summary chip: the one coverage-distance
 * control, the recents and the saved filters, each applying immediately, on the
 * same rising panel as the offer comments sheet (OFFERS.SEARCH.001-R26,
 * OFFERS.FILTER.SIMPLIFICATION.001-R1/R4, OFFERS.SEARCH.RECENTS.001).
 */
export function SearchScreen() {
  const { activeTab, openTab, palette, search, t } = useApp();
  const { query, radiusMeters, favoritesOnly, showReported, showUnavailable, recentSearches, presets } = search;
  const returnToOffers = useDelayedOffersRedirect(activeTab, 'search', openTab);
  // The query field lives here (OFFERS.LAYOUT.001-R1), so its inline validation does too.
  const validationMessage =
    query.trim().length > 0 && query.trim().length < 2 ? t('offers.searchMinLength') : null;

  function apply(
    nextQuery = query,
    nextRadius = radiusMeters,
    nextFavoritesOnly = favoritesOnly,
    nextShowReported = showReported,
    nextShowUnavailable = showUnavailable
  ) {
    search.setQuery(nextQuery);
    search.setRadiusMeters(nextRadius);
    search.setFavoritesOnly(nextFavoritesOnly);
    search.setShowReported(nextShowReported);
    search.setShowUnavailable(nextShowUnavailable);
    // The state has not committed yet, so pass the applied query explicitly; otherwise
    // a recent chip would record the previous query (OFFERS.SEARCH.RECENTS.001-R1).
    search.apply(nextQuery);
    announceStatus(t('search.applied'));
    selectionFeedback();
  }

  function savePreset() {
    const preset = {
      id: `${radiusMeters}-${favoritesOnly}-${showReported}-${showUnavailable}`,
      radiusMeters,
      favoritesOnly,
      showReported,
      showUnavailable,
    };
    search.setPresets((current) => [preset, ...current.filter((entry) => entry.id !== preset.id)].slice(0, 5));
    announceStatus(t('search.presetSaved'));
    selectionFeedback();
  }

  // The panel owns a full-window modal, so it only mounts while Search is the
  // active footer destination.
  if (activeTab !== 'search') {
    return null;
  }

  // APP.M3E.001 O3: the Android search panel draws the designed frame.
  return (
    <SearchView
      onApplyPreset={(preset) =>
        apply(query, preset.radiusMeters, preset.favoritesOnly, preset.showReported, preset.showUnavailable)
      }
      onApplyRecent={(entry) => apply(entry)}
      onClearRecents={() => search.setRecentSearches([])}
      onClose={returnToOffers}
      onQueryChange={search.setQuery}
      onQuerySubmit={() => apply()}
      onSelectDistance={(nextRadius) => apply(query, nextRadius, favoritesOnly, showReported, showUnavailable)}
      onSavePreset={savePreset}
      onToggleShowReported={(next) => apply(query, radiusMeters, favoritesOnly, next, showUnavailable)}
      onToggleShowUnavailable={(next) => apply(query, radiusMeters, favoritesOnly, showReported, next)}
      palette={palette}
      presets={presets}
      query={query}
      radiusMeters={radiusMeters}
      recentSearches={recentSearches}
      showReported={showReported}
      showUnavailable={showUnavailable}
      t={t}
      validationMessage={validationMessage}
    />
  );
}
