/**
 * APP.M3E.001 `of_map` wiring: the pure mapping from the map presentation state
 * to the approved frame, checked without rendering any Compose view.
 */
import {
  LIST_ROW_SLOTS,
  markerOffer,
  offerSupporting,
  offersMapFrameBindings,
  offersMapNavBinding,
  offersMapStateFrame,
  type OffersMapFrameArgs,
  type OffersMapStateArgs,
} from '../../../src/DealsSeeker.ReactNative/src/screens/offersMapBindings';
import type { BusinessMarkerDto, OfferItemDto } from '../../../src/DealsSeeker.ReactNative/src/api/types';

function offer(overrides: Partial<OfferItemDto> = {}): OfferItemDto {
  return {
    offerId: 'offer-1',
    businessId: 'biz-1',
    businessName: 'Casa Taco',
    description: 'Taco Tuesday — 30% off',
    tags: ['tacos'],
    imageUrl: '',
    imageUrls: [],
    isActive: true,
    isPromoted: false,
    isFavorite: false,
    isReported: false,
    relevanceScore: 1,
    matchStrategies: [],
    location: { lat: 48.2, lng: 16.3 },
    distanceMeters: 1200,
    positiveAvailabilityCount: 0,
    negativeAvailabilityCount: 0,
    hasCurrentUserVoted: false,
    ...overrides,
  };
}

const t = (key: string) => key;

function frameArgs(overrides: Partial<OffersMapFrameArgs> = {}): {
  args: OffersMapFrameArgs;
  onOpenDetail: jest.Mock;
  onDirections: jest.Mock;
  onCycleDistance: jest.Mock;
  onToggleFavoritesOnly: jest.Mock;
  onOpenFeed: jest.Mock;
  onOpenHelp: jest.Mock;
  onCreate: jest.Mock;
} {
  const onOpenDetail = jest.fn();
  const onDirections = jest.fn();
  const onCycleDistance = jest.fn();
  const onToggleFavoritesOnly = jest.fn();
  const onOpenFeed = jest.fn();
  const onOpenHelp = jest.fn();
  const onCreate = jest.fn();
  const args: OffersMapFrameArgs = {
    businesses: [],
    favoritesOnly: false,
    notice: undefined,
    onDirections,
    onOpenDetail,
    onOpenFeed,
    onOpenHelp,
    onCycleDistance,
    onCreate,
    onToggleFavoritesOnly,
    onSelectMarker: jest.fn(),
    offers: [offer()],
    radiusMeters: 1500,
    t,
    userLocation: { lat: 48.2, lng: 16.3 },
    ...overrides,
  };
  return { args, onOpenDetail, onDirections, onCycleDistance, onToggleFavoritesOnly, onOpenFeed, onOpenHelp, onCreate };
}

function stateArgs(overrides: Partial<OffersMapStateArgs> = {}): OffersMapStateArgs {
  return {
    locationUnavailable: false,
    loading: false,
    onClearFilters: jest.fn(),
    onNavigate: jest.fn(),
    onOpenHelp: jest.fn(),
    onRetry: jest.fn(),
    onRetryLocation: jest.fn(),
    onWidenSearch: jest.fn(),
    radiusMeters: 1500,
    stateKind: 'none',
    t,
    ...overrides,
  };
}

describe('APP.M3E.001 of_map frame (Android)', () => {
  it('binds the shared chrome onto the approved frame', () => {
    const { args, onCycleDistance, onToggleFavoritesOnly } = frameArgs();
    const bindings = offersMapFrameBindings(args);

    expect(bindings['of_map:i2_0'].selected).toBe(1);

    // The filter row is drawn as rounded pills that keep their actions
    // (OFFERS.MAP.001-R26): the distance pill toggles the 5 km maximum inline
    // (OFFERS.FILTER.SIMPLIFICATION.001-R4) and is unselected below the max.
    const coverage = bindings['of_map:i3_0'].render?.() as {
      props: { label?: string; icon?: string; selectedIcon?: string; selected?: boolean; onClick?: () => void };
    };
    expect(coverage.props.label).toBe('offers.withinDistance 1.5 km');
    expect(coverage.props.icon).toBe('near_me');
    expect(coverage.props.selectedIcon).toBe('near_me_filled');
    expect(coverage.props.selected).toBe(false);
    coverage.props.onClick?.();
    expect(onCycleDistance).toHaveBeenCalledTimes(1);

    const favorites = bindings['of_map:i3_1'].render?.() as {
      props: { label?: string; icon?: string; selectedIcon?: string; selected?: boolean; onClick?: () => void };
    };
    expect(favorites.props.icon).toBe('favorite');
    expect(favorites.props.selectedIcon).toBe('favorite_filled');
    expect(favorites.props.selected).toBe(false);
    expect(favorites.props.label).toBe('offers.favoritesOnly');
    favorites.props.onClick?.();
    expect(onToggleFavoritesOnly).toHaveBeenCalled();
  });

  it('lights the distance pill at the maximum and relabels active favorites (OFFERS.FILTER.SIMPLIFICATION.001-R3/R4)', () => {
    const bindings = offersMapFrameBindings(frameArgs({ favoritesOnly: true, radiusMeters: 5000 }).args);

    const coverage = bindings['of_map:i3_0'].render?.() as { props: { label?: string; selected?: boolean } };
    expect(coverage.props.label).toBe('offers.withinDistance 5 km');
    expect(coverage.props.selected).toBe(true);

    const favorites = bindings['of_map:i3_1'].render?.() as {
      props: { label?: string; selected?: boolean };
    };
    expect(favorites.props.label).toBe('offers.favoritesOnlyActive');
    expect(favorites.props.selected).toBe(true);
  });

  it('keeps the feed switch on the tabs and offers the header help control', () => {
    const { args, onOpenFeed, onOpenHelp } = frameArgs();
    const bindings = offersMapFrameBindings(args);

    bindings['of_map:i2_0'].onSelect?.(0);
    expect(onOpenFeed).toHaveBeenCalled();
    bindings['of_map:i2_0'].onSelect?.(1);
    expect(onOpenFeed).toHaveBeenCalledTimes(1);

    // APP.HELP.001-R1 via APP.M3E.001-R9: the frame does not depict the help
    // control, so the screen offers it in the app bar's action slot as a filled
    // circular chip (the designed trailing icon stays hidden).
    expect(bindings['of_map:i1_0'].icon2).toBe('help');
    expect(bindings['of_map:i1_0'].actionLabel).toBe('common.help');
    bindings['of_map:i1_0'].onActionPress?.();
    expect(onOpenHelp).toHaveBeenCalledWith();
  });

  it('hosts the native map at the designed slot only with a resolved location', () => {
    const { args } = frameArgs();
    const withLocation = offersMapFrameBindings(args);
    expect(typeof withLocation['of_map:i4_0'].render).toBe('function');
    // Building the slot must not require a device or a Compose render.
    expect(withLocation['of_map:i4_0'].render?.()).toBeTruthy();

    const withoutLocation = offersMapFrameBindings({ ...args, userLocation: null });
    expect(withoutLocation['of_map:i4_0'].hidden).toBe(true);
    expect(withoutLocation['of_map:i4_0'].render).toBeUndefined();
  });

  it('leaves the designed rows hidden so the app card band owns the list', () => {
    const many = Array.from({ length: LIST_ROW_SLOTS + 1 }, (_, index) =>
      offer({ offerId: `offer-${index}` })
    );
    const bindings = offersMapFrameBindings(frameArgs({ offers: many }).args);

    for (let slot = 0; slot < LIST_ROW_SLOTS; slot += 1) {
      expect(bindings[`of_map:i6_${slot}`].hidden).toBe(true);
    }
  });

  it('hides the promoted label while no promoted offer exists', () => {
    const plain = offersMapFrameBindings(frameArgs({ offers: [offer()] }).args);
    expect(plain['of_map:i5_0'].hidden).toBe(true);

    const promoted = offersMapFrameBindings(
      frameArgs({ offers: [offer({ isPromoted: true })] }).args
    );
    expect(promoted['of_map:i5_0'].hidden).toBe(false);
    expect(promoted['of_map:i5_0'].label).toBe('offers.promoted');
  });

  it('binds the create action and the transient snackbar', () => {
    const { args, onCreate } = frameArgs();
    const idle = offersMapFrameBindings(args);
    expect(idle['of_map:i7_0'].label).toBe('nav.createOffer');
    expect(idle['of_map:i8_0'].hidden).toBe(true);

    const onAction = jest.fn();
    const standing = offersMapFrameBindings({
      ...args,
      notice: { message: 'Opening directions', actionLabel: 'common.undo', onAction },
    });
    expect(standing['of_map:i8_0'].label).toBe('Opening directions');
    expect(standing['of_map:i8_0'].supporting).toBe('common.undo');
    standing['of_map:i8_0'].onPress?.();
    expect(onAction).toHaveBeenCalled();
  });

  it('offers the bottom navigation binding with the shared tabs', () => {
    const onNavigate = jest.fn();
    const binding = offersMapNavBinding(t, onNavigate);
    expect(binding.selected).toBe(0);
    binding.onSelect?.(2);
    expect(onNavigate).toHaveBeenCalledWith('search');
  });
});

describe('APP.M3E.001 of_map state frames (Android)', () => {
  it('keeps the no-position frame with its own help action opening finding deals', () => {
    const onOpenHelp = jest.fn();
    const onRetryLocation = jest.fn();
    const state = offersMapStateFrame(stateArgs({ locationUnavailable: true, onOpenHelp, onRetryLocation }));

    expect(state?.frameId).toBe('of_no_position');
    // Title and hint move to the hero heading under the illustration (APP.M3E.001-R14).
    expect(state?.bindings['of_no_position:i2_0'].hidden).toBe(true);
    expect(state?.hero?.title).toBe('offers.locationUnavailable');
    state?.bindings['of_no_position:i5_0'].onPress?.();
    expect(onRetryLocation).toHaveBeenCalled();
    state?.bindings['of_no_position:i1_0'].onActionPress?.();
    expect(onOpenHelp).toHaveBeenCalledWith('help.find');
  });

  it('swaps the body for offline and load-error states', () => {
    const offline = offersMapStateFrame(stateArgs({ stateKind: 'offline' }));
    expect(offline?.frameId).toBe('st_offline');
    expect(offline?.bindings['st_offline:i2_0'].hidden).toBe(true);
    expect(offline?.hero?.title).toBe('offers.offlineTitle');

    const onRetry = jest.fn();
    const onOpenHelp = jest.fn();
    const failed = offersMapStateFrame(
      stateArgs({ stateKind: 'search-error', onRetry, onOpenHelp })
    );
    expect(failed?.frameId).toBe('st_error');
    expect(failed?.bindings['st_error:i5_0'].label).toBe('offers.retry');
    failed?.bindings['st_error:i5_0'].onPress?.();
    expect(onRetry).toHaveBeenCalled();
    failed?.bindings['st_error:i1_0'].onActionPress?.();
    expect(onOpenHelp).toHaveBeenCalledWith();
  });

  it('offers clear filters and widen search on the filtered-empty frame', () => {
    const onClearFilters = jest.fn();
    const onWidenSearch = jest.fn();
    const state = offersMapStateFrame(
      stateArgs({ stateKind: 'no-results-filtered', onClearFilters, onWidenSearch })
    );

    expect(state?.frameId).toBe('of_no_results');
    state?.bindings['of_no_results:i4_0'].onPress?.();
    expect(onClearFilters).toHaveBeenCalled();
    state?.bindings['of_no_results:i5_0'].onPress?.();
    expect(onWidenSearch).toHaveBeenCalled();
  });

  it('shows the loaded map controls over a skeleton map slot while loading (APP.M3E.001-R4)', () => {
    const state = offersMapStateFrame(stateArgs({ loading: true }));
    expect(state?.frameId).toBe('of_map');
    expect(state?.loading).toBe(true);
    expect(state?.bindings['of_map:i2_0'].selected).toBe(1);
    // The filter pills are the loaded rounded pills, not skeleton chips.
    expect(typeof state?.bindings['of_map:i3_0'].render).toBe('function');
    expect(typeof state?.bindings['of_map:i3_1'].render).toBe('function');
    // The content area previews the map slot and the offer list as skeletons
    // (APP.M3E.001-R4/R14), never a blank band.
    expect(typeof state?.bindings['of_map:i4_0'].render).toBe('function');
    expect(typeof state?.bindings['of_map:i6_0'].render).toBe('function');
    expect(typeof state?.bindings['of_map:i6_1'].render).toBe('function');
    expect(typeof state?.bindings['of_map:i6_2'].render).toBe('function');
    expect(state?.bindings['of_map:i5_0'].hidden).toBe(true);
    expect(state?.bindings['of_map:i8_0'].hidden).toBe(true);
  });

  it('returns no state frame while the map presents results', () => {
    expect(offersMapStateFrame(stateArgs())).toBeNull();
  });
});

describe('APP.M3E.001 of_map row content', () => {
  it('opens the first offer of the selected business marker', () => {
    const offers = [
      offer({ offerId: 'o1', businessId: 'b1' }),
      offer({ offerId: 'o2', businessId: 'b1' }),
      offer({ offerId: 'o3', businessId: 'b2' }),
    ];
    const marker = (businessId: string) => ({ businessId }) as BusinessMarkerDto;

    expect(markerOffer(offers, marker('b1'))?.offerId).toBe('o1');
    expect(markerOffer(offers, marker('b2'))?.offerId).toBe('o3');
    expect(markerOffer(offers, marker('b3'))).toBeUndefined();
  });

  it('derives the supporting lines from real data', () => {
    expect(offerSupporting(offer())).toBe('1200 m · Casa Taco\n#tacos');
    expect(offerSupporting(offer({ tags: [] }))).toBe('1200 m · Casa Taco');
  });
});