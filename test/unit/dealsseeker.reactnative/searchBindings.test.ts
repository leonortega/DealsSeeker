/**
 * APP.M3E.001 `of_search` wiring: the pure mapping from the search state to the
 * approved frame, checked without rendering any Compose view.
 */
import {
  PRESET_ROW_SLOTS,
  QUERY_MAX_LENGTH,
  RECENT_CHIP_SLOTS,
  searchFrameBindings,
  type SearchFrameActions,
} from '../../../src/DealsSeeker.ReactNative/src/screens/searchBindings';
import type { SearchPreset } from '../../../src/DealsSeeker.ReactNative/src/context/AppContext';

const PRESETS: SearchPreset[] = [
  { id: '1500-false', radiusMeters: 1500, favoritesOnly: false, showReported: true, showUnavailable: true },
  { id: '1500-true', radiusMeters: 1500, favoritesOnly: true, showReported: true, showUnavailable: true },
];

function actions(): SearchFrameActions {
  return {
    onQueryChange: jest.fn(),
    onQuerySubmit: jest.fn(),
    onToggleDistance: jest.fn(),
    onToggleShowReported: jest.fn(),
    onToggleShowUnavailable: jest.fn(),
    onApplyRecent: jest.fn(),
    onClearRecents: jest.fn(),
    onApplyPreset: jest.fn(),
  };
}

function bindingsFor(overrides: Record<string, unknown> = {}): {
  actions: SearchFrameActions;
  bindings: Record<string, any>;
} {
  const acts = actions();
  const bindings = searchFrameBindings({
    actions: acts,
    presets: PRESETS,
    query: '',
    radiusMeters: 1500,
    recentSearches: ['tacos'],
    showReported: true,
    showUnavailable: true,
    t: (key: string) => key,
    validationMessage: null,
    ...overrides,
  });
  return { actions: acts, bindings };
}

describe('APP.M3E.001 of_search panel (Android)', () => {
  it('binds every item onto the approved frame', () => {
    const { bindings } = bindingsFor();

    for (const itemId of Object.keys(bindings)) {
      expect(itemId.startsWith('of_search:')).toBe(true);
    }
    expect(bindings['of_search:i1_0']).toBeTruthy();
    expect(bindings['of_search:i2_0']).toBeTruthy();
    expect(bindings['of_search:i3_0']).toBeTruthy();
    expect(bindings['of_search:i4_0']).toBeTruthy();
    expect(bindings['of_search:i5_0']).toBeTruthy();
    expect(bindings['of_search:i7_0']).toBeTruthy();
    expect(bindings['of_search:i8_0']).toBeTruthy();
  });

  it('hides the surface, bar and save action the panel draws itself', () => {
    const { bindings } = bindingsFor();

    // OFFERS.SEARCH.001-R26: the rising panel draws the surface and top app bar,
    // and the save action is the panel footer.
    expect(bindings['of_search:i0_0'].hidden).toBe(true);
    expect(bindings['of_search:i10_0'].hidden).toBe(true);
    expect(bindings['of_search:i11_0'].hidden).toBe(true);
  });

  it('turns the designed search bar into the editable query field', () => {
    const { actions: acts, bindings } = bindingsFor({ query: 'tac' });

    expect(bindings['of_search:i1_0'].inputValue).toBe('tac');
    expect(bindings['of_search:i1_0'].label).toBe('offers.searchPlaceholder');
    expect(bindings['of_search:i1_0'].maxLength).toBe(QUERY_MAX_LENGTH);
    expect(bindings['of_search:i1_0'].isError).toBe(false);

    bindings['of_search:i1_0'].onInputChange('tacos');
    expect(acts.onQueryChange).toHaveBeenCalledWith('tacos');
    bindings['of_search:i1_0'].onInputSubmit();
    expect(acts.onQuerySubmit).toHaveBeenCalled();
  });

  it('marks the query field as invalid while the validation message stands', () => {
    const { bindings } = bindingsFor({ validationMessage: 'Enter at least 2 characters.' });

    expect(bindings['of_search:i1_0'].isError).toBe(true);
  });

  it('shows the current coverage value on the distance select', () => {
    const { actions: acts, bindings } = bindingsFor({ radiusMeters: 2500 });

    // OFFERS.FILTER.SIMPLIFICATION.001-R1: the control displays the current value.
    expect(bindings['of_search:i2_0'].label).toBe('search.distance');
    expect(bindings['of_search:i2_0'].supporting).toContain('2.5 km');
    bindings['of_search:i2_0'].onPress();
    expect(acts.onToggleDistance).toHaveBeenCalled();
  });

  it('binds the reported and unavailable visibility switches with their state (OFFERS.SEARCH.VISIBILITY.001-R1/R5)', () => {
    const { actions: acts, bindings } = bindingsFor({ showReported: false, showUnavailable: true });

    expect(bindings['of_search:i3_0'].label).toBe('offers.showReported');
    expect(bindings['of_search:i3_0'].checked).toBe(false);
    expect(bindings['of_search:i4_0'].label).toBe('offers.showUnavailable');
    expect(bindings['of_search:i4_0'].checked).toBe(true);

    bindings['of_search:i3_0'].onCheckedChange(true);
    expect(acts.onToggleShowReported).toHaveBeenCalledWith(true);
    bindings['of_search:i4_0'].onCheckedChange(false);
    expect(acts.onToggleShowUnavailable).toHaveBeenCalledWith(false);
  });

  it('fills the designed recent chips in most-recent order', () => {
    const { actions: acts, bindings } = bindingsFor({ recentSearches: ['tacos', 'pizza', 'wifi', 'coffee'] });

    expect(bindings['of_search:i6_0'].label).toBe('tacos');
    expect(bindings['of_search:i6_1'].label).toBe('pizza');
    expect(bindings['of_search:i6_2'].label).toBe('wifi');
    // The fourth entry outgrows the designed slots; the view moves it to a band.
    expect(bindings['of_search:i6_3']).toBeUndefined();

    bindings['of_search:i6_1'].onPress();
    expect(acts.onApplyRecent).toHaveBeenCalledWith('pizza');
  });

  it('hides the empty recent chips and disables the clear action', () => {
    const { bindings } = bindingsFor({ recentSearches: [] });

    expect(bindings['of_search:i6_0'].hidden).toBe(true);
    expect(bindings['of_search:i6_1'].hidden).toBe(true);
    expect(bindings['of_search:i6_2'].hidden).toBe(true);
    expect(bindings['of_search:i7_0'].disabled).toBe(true);
  });

  it('wires the clear action to dropping every recent entry', () => {
    const { actions: acts, bindings } = bindingsFor();

    bindings['of_search:i7_0'].onPress();
    expect(acts.onClearRecents).toHaveBeenCalled();
  });

  it('maps saved presets onto the designed rows with one-selection reapply', () => {
    const { actions: acts, bindings } = bindingsFor({ presets: PRESETS });

    expect(bindings['of_search:i9_0'].label).toContain('1.5 km');
    expect(bindings['of_search:i9_0'].supporting).toBe(
      'search.presetReportedShown · search.presetUnavailableShown'
    );
    expect(bindings['of_search:i9_0'].icon).toBe('near_me');
    expect(bindings['of_search:i9_1'].icon).toBe('favorite');
    expect(bindings['of_search:i9_1'].supporting).toBe(
      'offers.favoritesOnlyActive · search.presetReportedShown · search.presetUnavailableShown'
    );

    bindings['of_search:i9_1'].onPress();
    expect(acts.onApplyPreset).toHaveBeenCalledWith(PRESETS[1]);
  });

  it('treats a hidden visibility filter as a saved filter preset (OFFERS.SEARCH.VISIBILITY.001-R6)', () => {
    const { bindings } = bindingsFor({
      presets: [
        { id: '1500-hidden', radiusMeters: 1500, favoritesOnly: false, showReported: false, showUnavailable: true },
      ],
    });

    expect(bindings['of_search:i9_0'].supporting).toBe(
      'search.presetReportedHidden · search.presetUnavailableShown'
    );
  });

  it('hides the empty preset rows', () => {
    const { bindings } = bindingsFor({ presets: [] });

    expect(bindings['of_search:i9_0'].hidden).toBe(true);
    expect(bindings['of_search:i9_1'].hidden).toBe(true);
  });

  it('fills exactly the designed slots', () => {
    expect(RECENT_CHIP_SLOTS).toBe(3);
    expect(PRESET_ROW_SLOTS).toBe(2);
  });
});
