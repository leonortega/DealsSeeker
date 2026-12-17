/**
 * APP.M3E.001 `sh_favorites` / `sh_fav_empty` wiring: the pure mapping from
 * the Favorites destination state to the approved frames, checked without
 * rendering any Compose view (the `offersMapBindings` pattern).
 */
import {
  FAVORITES_ROW_SLOTS,
  favoritesFrame,
  favoritesNoPositionFrame,
  favoritesNoticeBinding,
  favoritesRowLabel,
  favoritesRowSupporting,
  type FavoritesFrameActions,
  type FavoritesFrameInput,
} from '../../../src/DealsSeeker.ReactNative/src/screens/favoritesBindings';
import type { OfferItemDto } from '../../../src/DealsSeeker.ReactNative/src/api/types';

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
    isFavorite: true,
    isReported: false,
    relevanceScore: 1,
    matchStrategies: [],
    location: { lat: -31.42, lng: -64.18 },
    distanceMeters: 1200,
    positiveAvailabilityCount: 0,
    negativeAvailabilityCount: 0,
    hasCurrentUserVoted: false,
    ...overrides,
  };
}

const t = (key: string) => key;

function frameInput(overrides: Partial<FavoritesFrameInput> = {}): {
  input: FavoritesFrameInput;
  actions: FavoritesFrameActions;
} {
  const actions: FavoritesFrameActions = {
    browseOffers: jest.fn(),
    openHelp: jest.fn(),
    openOverflow: jest.fn(),
    removeFavorite: jest.fn(),
    removeSelected: jest.fn(),
    retryLoad: jest.fn(),
    retryLocation: jest.fn(),
    toggleSelection: jest.fn(),
  };
  const input: FavoritesFrameInput = {
    actions,
    notice: undefined,
    offers: [offer()],
    selectedOfferId: null,
    t,
    ...overrides,
  };
  return { actions, input };
}

describe('favoritesFrame (sh_favorites)', () => {
  it('suppresses the designed back arrow on this footer destination', () => {
    const { input } = frameInput();
    const frame = favoritesFrame(input);

    expect(frame.frameId).toBe('sh_favorites');
    // APP.SHELL.001-R24/R40 and OFFERS.FAVORITES.001-R18: no back control.
    expect(frame.bindings['sh_favorites:i1_0']?.icon).toBeNull();
  });

  it('hides the designed rows; the screen draws standard offer cards instead', () => {
    const second = offer({ offerId: 'offer-2', description: 'Fresh bakery box — 40% off' });
    const { input } = frameInput({ offers: [offer(), second] });
    const frame = favoritesFrame(input);

    expect(frame.bindings['sh_favorites:i2_0']?.hidden).toBe(true);
    expect(frame.bindings['sh_favorites:i2_1']?.hidden).toBe(true);
  });

  it('keeps the designed slots hidden for a selected row too', () => {
    const { input } = frameInput({ selectedOfferId: 'offer-1' });
    const frame = favoritesFrame(input);

    expect(frame.bindings['sh_favorites:i2_0']?.hidden).toBe(true);
  });

  it('keeps the remove button disabled until an offer is selected', () => {
    const { actions, input } = frameInput();
    const idle = favoritesFrame(input);
    expect(idle.bindings['sh_favorites:i3_0']?.disabled).toBe(true);

    const selected = favoritesFrame({ ...input, selectedOfferId: 'offer-1' });
    expect(selected.bindings['sh_favorites:i3_0']?.disabled).toBe(false);
    selected.bindings['sh_favorites:i3_0']?.onPress?.();
    expect(actions.removeSelected).toHaveBeenCalled();
  });

  it('moves a longer list to the scrolling band instead of the designed slots', () => {
    const many = Array.from({ length: FAVORITES_ROW_SLOTS + 1 }, (_, index) =>
      offer({ offerId: `offer-${index}` })
    );
    const { input } = frameInput({ offers: many });
    const frame = favoritesFrame(input);

    for (let slot = 0; slot < FAVORITES_ROW_SLOTS; slot += 1) {
      expect(frame.bindings[`sh_favorites:i2_${slot}`]?.hidden).toBe(true);
    }
  });

  it('shows the designed snackbar only while a notice stands', () => {
    const { input } = frameInput();
    expect(favoritesFrame(input).bindings['sh_favorites:i4_0']?.hidden).toBe(true);

    const notice = favoritesFrame({
      ...input,
      notice: { message: 'offers.favoriteReverted', actionLabel: 'common.undo', onAction: jest.fn() },
    });
    expect(notice.bindings['sh_favorites:i4_0']).toMatchObject({
      label: 'offers.favoriteReverted',
      supporting: 'common.undo',
    });
  });
});

describe('sh_fav_empty', () => {
  it('does not present the empty frame while the saved set is still loading (OFFERS.FAVORITES.001-R22)', () => {
    const { input } = frameInput({ loading: true, offers: [] });
    const frame = favoritesFrame(input);

    expect(frame.frameId).toBe('sh_favorites');
    expect(frame.frameId).not.toBe('sh_fav_empty');
    expect(frame.bindings['sh_favorites:i3_0']?.hidden).toBe(true);
  });

  it('falls back to the empty frame with its browse action', () => {
    const { actions, input } = frameInput({ offers: [] });
    const frame = favoritesFrame(input);

    expect(frame.frameId).toBe('sh_fav_empty');
    // The empty state keeps the destination rule: no back control.
    expect(frame.bindings['sh_fav_empty:i1_0']?.icon).toBeNull();
    expect(frame.bindings['sh_fav_empty:i2_0']?.label).toBe('favorites.emptyTitle');
    expect(frame.bindings['sh_fav_empty:i3_0']?.label).toBe('favorites.emptyHint');

    frame.bindings['sh_fav_empty:i4_0']?.onPress?.();
    expect(actions.browseOffers).toHaveBeenCalled();
  });
});

describe('sh_fav_error', () => {
  it('presents the error frame with retry when the load failed, never the empty frame (OFFERS.FAVORITES.001-R23)', () => {
    const { actions, input } = frameInput({ loadFailed: true, offers: [] });
    const frame = favoritesFrame(input);

    expect(frame.frameId).toBe('sh_fav_error');
    expect(frame.frameId).not.toBe('sh_fav_empty');
    expect(frame.bindings['sh_fav_error:i1_0']?.icon).toBeNull();
    expect(frame.bindings['sh_fav_error:i2_0']?.hidden).toBe(true);
    expect(frame.bindings['sh_fav_error:i4_0']?.label).toBe('offers.retry');

    frame.bindings['sh_fav_error:i4_0']?.onPress?.();
    expect(actions.retryLoad).toHaveBeenCalled();
  });
});

describe('of_no_position (shared state)', () => {
  it('binds the retry action and the contextual help entry', () => {
    const { actions, input } = frameInput();
    const frame = favoritesNoPositionFrame(input);

    expect(frame.frameId).toBe('of_no_position');
    expect(frame.bindings['of_no_position:i2_0']?.label).toBe('offers.locationUnavailable');
    expect(frame.bindings['of_no_position:i3_0']?.label).toBe('offers.locationUnavailableHint');
    // The sample-area line the frame draws is not real data here.
    expect(frame.bindings['of_no_position:i4_0']?.hidden).toBe(true);

    frame.bindings['of_no_position:i5_0']?.onPress?.();
    expect(actions.retryLocation).toHaveBeenCalled();

    frame.bindings['of_no_position:i1_0']?.onActionPress?.();
    // APP.HELP.CONTEXTUAL.001-R3: the help action opens finding deals first.
    expect(actions.openHelp).toHaveBeenCalledWith('help.find');
  });
});

describe('favoritesNoticeBinding', () => {
  it('carries the status message and its single action', () => {
    const onAction = jest.fn();
    expect(favoritesNoticeBinding({ message: 'saved', actionLabel: 'undo', onAction })).toMatchObject({
      label: 'saved',
      supporting: 'undo',
    });
    favoritesNoticeBinding({ message: 'saved', actionLabel: 'undo', onAction }).onPress?.();
    expect(onAction).toHaveBeenCalled();
  });

  it('hides the snackbar while no notice stands', () => {
    expect(favoritesNoticeBinding(undefined)).toEqual({ hidden: true });
  });
});

describe('favorites row copy', () => {
  it('shortens the description for the row label', () => {
    const long = 'x'.repeat(80);
    expect(favoritesRowLabel(offer({ description: long }))).toHaveLength(60);
  });

  it('falls back to the business name for an empty description', () => {
    expect(favoritesRowLabel(offer({ description: '' }))).toBe('Casa Taco');
  });

  it('pairs the distance with the saved label', () => {
    expect(favoritesRowSupporting(t, offer({ distanceMeters: 1200 }))).toContain('favorites.saved');
  });
});