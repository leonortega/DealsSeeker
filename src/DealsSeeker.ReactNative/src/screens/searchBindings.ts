/**
 * APP.M3E.001 `of_search`: the mapping between the approved search frame and the
 * live search state. Kept free of rendering so the frame wiring can be checked on
 * its own and the Android view only draws what it gets.
 */
import { formatCoverageDistance } from '../components/CoverageDistanceControl';
import type { SearchPreset } from '../context/AppContext';
import type { M3eFrameBinding } from '../m3e/frame.android';

/** The designed slots the accelerator lists fill before the view adds a scrolling band. */
export const RECENT_CHIP_SLOTS = 3;
export const PRESET_ROW_SLOTS = 2;
/** The query cap of the offer-search contract (OFFERS.SEARCH.001-R14). */
export const QUERY_MAX_LENGTH = 200;

export interface SearchFrameActions {
  onQueryChange: (value: string) => void;
  onQuerySubmit: () => void;
  onToggleDistance: () => void;
  onToggleShowReported: (showReported: boolean) => void;
  onToggleShowUnavailable: (showUnavailable: boolean) => void;
  onApplyRecent: (entry: string) => void;
  onClearRecents: () => void;
  onApplyPreset: (preset: SearchPreset) => void;
}

export interface SearchFrameInput {
  t: (key: string) => string;
  query: string;
  radiusMeters: number;
  showReported: boolean;
  showUnavailable: boolean;
  recentSearches: string[];
  presets: SearchPreset[];
  validationMessage: string | null;
  actions: SearchFrameActions;
}

/**
 * The saved values a preset entry shows under its radius: the favorites-only
 * selection when on, and always the show-reported / show-unavailable values
 * (OFFERS.SEARCH.RECENTS.001-R3).
 */
export function presetSupportingText(preset: SearchPreset, t: (key: string) => string): string {
  const parts: string[] = [];
  if (preset.favoritesOnly) {
    parts.push(t('offers.favoritesOnlyActive'));
  }
  parts.push(t(preset.showReported ? 'search.presetReportedShown' : 'search.presetReportedHidden'));
  parts.push(t(preset.showUnavailable ? 'search.presetUnavailableShown' : 'search.presetUnavailableHidden'));
  return parts.join(' · ');
}

export function searchFrameBindings(input: SearchFrameInput): Record<string, M3eFrameBinding> {
  const {
    actions,
    presets,
    query,
    radiusMeters,
    recentSearches,
    showReported,
    showUnavailable,
    t,
    validationMessage,
  } = input;

  const bindings: Record<string, M3eFrameBinding> = {
    // The rising panel draws its own surface and bar; the save action is the
    // panel footer (OFFERS.SEARCH.001-R26).
    'of_search:i0_0': { hidden: true },
    'of_search:i10_0': { hidden: true },
    'of_search:i11_0': { hidden: true },
    // The designed search bar becomes the editable query field; the design's
    // placeholder text is its label. The microphone the design lists has no app
    // capability and is not drawn as a control (APP.M3E.001 edge cases).
    'of_search:i1_0': {
      inputValue: query,
      isError: validationMessage !== null,
      label: t('offers.searchPlaceholder'),
      maxLength: QUERY_MAX_LENGTH,
      onInputChange: actions.onQueryChange,
      onInputSubmit: actions.onQuerySubmit,
    },
    // The select carries the current value (OFFERS.FILTER.SIMPLIFICATION.001-R1);
    // the designed "Applies immediately" hint moves to the options panel, whose
    // rows are the Material 3 radio control of APP.SEARCH.INTERACTION.001-R10.
    'of_search:i2_0': {
      label: t('search.distance'),
      supporting: `${t('offers.withinDistance')} ${formatCoverageDistance(radiusMeters)}`,
      onPress: actions.onToggleDistance,
    },
    'of_search:i3_0': {
      checked: showReported,
      label: t('offers.showReported'),
      onCheckedChange: actions.onToggleShowReported,
    },
    'of_search:i4_0': {
      checked: showUnavailable,
      label: t('offers.showUnavailable'),
      onCheckedChange: actions.onToggleShowUnavailable,
    },
    'of_search:i5_0': { label: t('offers.recentSearches') },
    'of_search:i7_0': {
      disabled: recentSearches.length === 0,
      label: t('offers.clearRecents'),
      onPress: actions.onClearRecents,
    },
    'of_search:i8_0': { label: t('offers.savedPresets') },
  };

  // Recent searches fill the designed chips in most-recent order.
  recentSearches.slice(0, RECENT_CHIP_SLOTS).forEach((entry, index) => {
    bindings[`of_search:i6_${index}`] = {
      icon: 'history',
      label: entry,
      onPress: () => actions.onApplyRecent(entry),
    };
  });
  for (let index = recentSearches.length; index < RECENT_CHIP_SLOTS; index += 1) {
    bindings[`of_search:i6_${index}`] = { hidden: true };
  }

  // Saved presets fill the designed rows, each reapplying with one selection
  // (OFFERS.SEARCH.RECENTS.001-R3/R4).
  presets.slice(0, PRESET_ROW_SLOTS).forEach((preset, index) => {
    bindings[`of_search:i9_${index}`] = {
      icon: preset.favoritesOnly ? 'favorite' : 'near_me',
      label: formatCoverageDistance(preset.radiusMeters),
      supporting: presetSupportingText(preset, t),
      onPress: () => actions.onApplyPreset(preset),
    };
  });
  for (let index = presets.length; index < PRESET_ROW_SLOTS; index += 1) {
    bindings[`of_search:i9_${index}`] = { hidden: true };
  }

  return bindings;
}
