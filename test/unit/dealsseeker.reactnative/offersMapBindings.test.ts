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
  onOpenSearch: jest.Mock;
  onToggleFavoritesOnly: jest.Mock;
  onOpenFeed: jest.Mock;
  onOpenHelp: jest.Mock;
  onCreate: jest.Mock;
} {
  const onOpenDetail = jest.fn();
  const onDirections = jest.fn();
  const onOpenSearch = jest.fn();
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
    onOpenSearch,
    onCreate,
    onToggleFavoritesOnly,
    onSelectMarker: jest.fn(),
    offers: [offer()],
    radiusMeters: 1500,
    t,
    userLocation: { lat: 48.2, lng: 16.3 },
    ...overrides,
  };
  return { args, onOpenDetail, onDirections, onOpenSearch, onToggleFavoritesOnly, onOpenFeed, onOpenHelp, onCreate };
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
    const { args, onOpenSearch, onToggleFavoritesOnly } = frameArgs();
    const bindings = offersMapFrameBindings(args);

    expect(bindings['of_map:i2_0'].selected).toBe(1);
    expect(bindings['of_map:i3_0'].label).toBe('offers.withinDistance 1.5 km');
    expect(bindings['of_map:i3_1'].label).toBe('offers.favoritesOnly');
    expect(bindings['of_map:i3_1'].checked).toBe(false);

    bindings['of_map:i3_0'].onPress?.();
    expect(onOpenSearch).toHaveBeenCalled();
    bindings['of_map:i3_1'].onPress?.();
    expect(onToggleFavoritesOnly).toHaveBeenCalled();
  });

  it('keeps the feed switch on the tabs and offers the header help control', () => {
    const { args, onOpenFeed, onOpenHelp } = frameArgs();
    const bindings = offersMapFrameBindings(args);

    bindings['of_map:i2_0'].onSelect?.(0);
    expect(onOpenFeed).toHaveBeenCalled();
    bindings['of_map:i2_0'].onSelect?.(1);
    expect(onOpenFeed).toHaveBeenCalledTimes(1);

    // APP.HELP.001-R1 via APP.M3E.001-R9: the frame does not depict the help
    // control, so the screen offers it in the app bar's action slot.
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

  it('binds the designed rows with real offer data and the directions action', () => {
    const { args, onOpenDetail, onDirections } = frameArgs({
      offers: [offer({ tags: ['tacos', 'mexican'] })],
    });
    const bindings = offersMapFrameBindings(args);

    const row = bindings['of_map:i6_0'];
    expect(row.label).toBe('Taco Tuesday — 30% off');
    expect(row.supporting).toBe('1200 m · Casa Taco\n#tacos #mexican');
    expect(row.leadingNumber).toBe(1);

    const first = args.offers[0];
    row.onPress?.();
    expect(onOpenDetail).toHaveBeenCalledWith(first);
    row.onTrailingPress?.();
    expect(onDirections).toHaveBeenCalledWith(first);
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

  it('hides the designed rows once the list outgrows them', () => {
    const many = Array.from({ length: LIST_ROW_SLOTS + 1 }, (_, index) =>
      offer({ offerId: `offer-${index}` })
    );
    const bindings = offersMapFrameBindings(frameArgs({ offers: many }).args);

    for (let slot = 0; slot < LIST_ROW_SLOTS; slot += 1) {
      expect(bindings[`of_map:i6_${slot}`].hidden).toBe(true);
    }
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
    expect(state?.bindings['of_no_position:i2_0'].label).toBe('offers.locationUnavailable');
    state?.bindings['of_no_position:i5_0'].onPress?.();
    expect(onRetryLocation).toHaveBeenCalled();
    state?.bindings['of_no_position:i1_0'].onActionPress?.();
    expect(onOpenHelp).toHaveBeenCalledWith('help.find');
  });

  it('swaps the body for offline and load-error states', () => {
    const offline = offersMapStateFrame(stateArgs({ stateKind: 'offline' }));
    expect(offline?.frameId).toBe('st_offline');
    expect(offline?.bindings['st_offline:i2_0'].label).toBe('offers.offlineTitle');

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

  it('shows the map skeleton while the first results load', () => {
    const state = offersMapStateFrame(stateArgs({ loading: true }));
    expect(state?.frameId).toBe('st_loading_map');
    expect(state?.bindings['st_loading_map:i2_0'].selected).toBe(1);
    expect(state?.bindings['st_loading_map:i3_0'].label).toBe('offers.withinDistance 1.5 km');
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

  it('numbers the designed rows by their position in the list', () => {
    const offers = [offer({ offerId: 'a' }), offer({ offerId: 'b' })];
    const bindings = offersMapFrameBindings(frameArgs({ offers }).args);

    expect(bindings['of_map:i6_0'].leadingNumber).toBe(1);
    expect(bindings['of_map:i6_1'].leadingNumber).toBe(2);
    expect(bindings['of_map:i6_2'].hidden).toBe(true);
  });

  it('derives the supporting lines from real data', () => {
    expect(offerSupporting(offer())).toBe('1200 m · Casa Taco\n#tacos');
    expect(offerSupporting(offer({ tags: [] }))).toBe('1200 m · Casa Taco');
  });
});