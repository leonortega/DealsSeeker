import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';
import { SearchScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SearchScreen';

const mockSearchOffers = jest.fn();
const mockRunOperation = (_key: string | null, task: () => Promise<unknown>) => task();
const mockOpenAddOffer = jest.fn();
const mockVote = jest.fn();
let mockIsAuthenticated = true;
let mockQuerySeed = '';
let mockRecentSearchesSeed: string[] = [];

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn().mockResolvedValue({ coords: { latitude: 40.7128, longitude: -74.006 } }),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    search: (() => {
      const { useState } = require('react');
      const [query, setQuery] = useState(mockQuerySeed);
      const [radiusMeters, setRadiusMeters] = useState(1500);
      const [favoritesOnly, setFavoritesOnly] = useState(false);
      const [recentSearches, setRecentSearches] = useState<string[]>([...mockRecentSearchesSeed]);
      const [presets, setPresets] = useState<Array<{ id: string; radiusMeters: number; favoritesOnly: boolean }>>([]);
      const [revision, setRevision] = useState(0);
      return {
        query,
        radiusMeters,
        favoritesOnly,
        recentSearches,
        presets,
        revision,
        setQuery,
        setRadiusMeters,
        setFavoritesOnly,
        setRecentSearches,
        setPresets,
        apply: () => {
          setRevision((current) => current + 1);
        },
      };
    })(),

    activeTab: 'offers',
    api: {
      reverseLocation: jest.fn().mockResolvedValue(null),
      searchOffers: mockSearchOffers,
      setOfferFavorite: jest.fn(),
      voteOfferAvailability: mockVote,
    },
    immersiveOffers: true,
    closeSheet: jest.fn(),
    isAuthenticated: mockIsAuthenticated,
    isPending: () => false,
    openSheet: jest.fn(),
    openAddOffer: mockOpenAddOffer,
    openTab: jest.fn(),
    clearReportDraft: jest.fn(),
    closeImmersiveOffers: jest.fn(),
    openImmersiveOffers: jest.fn(),
    reportDraft: null,
    session: { userId: 'usr-1', accessToken: 'tok' },
    showLogin: jest.fn(),
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      accentText: '#8a5a00',
      backdrop: '#121417',
      background: '#fbf6ec',
      border: '#d7c9b5',
      card: '#fffdf9',
      danger: '#a33a32',
      ink: '#1d3126',
      inkMuted: '#5b6b5e',
      inverseOnSurface: '#ffede7',
      inverseSurface: '#392e2b',
      mode: 'light',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      success: '#2e7d52',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    runOperation: mockRunOperation,
    setReportDraft: jest.fn(),
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/ImmersiveOfferFeed', () => ({
  ImmersiveOfferFeed: () => null,
}));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferCard', () => {
  const React = require('react');
  const { Pressable } = require('react-native');
  return {
    OfferCard: ({ offer, selectionMode, selected, onToggleSelection }: {
      offer: { offerId: string };
      selectionMode?: boolean;
      selected?: boolean;
      onToggleSelection?: (offerId: string) => void;
    }) =>
      selectionMode
        ? React.createElement(Pressable, {
            accessibilityLabel: `Select ${offer.offerId}`,
            accessibilityRole: 'checkbox',
            accessibilityState: { checked: Boolean(selected) },
            testID: `card-selection-${offer.offerId}`,
            onPress: () => onToggleSelection?.(offer.offerId),
          })
        : null,
  };
});
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferDetailModal', () => ({
  OfferDetailModal: () => null,
}));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferCommentsModal', () => ({
  OfferCommentsModal: () => null,
}));

async function chooseFallbackArea() {
  const browse = screen.queryByRole('button', { name: 'offers.browseApproximateArea' });
  if (browse) {
    await fireEvent.press(browse);
  }
}

const offer = {
  offerId: 'o1',
  businessId: 'b1',
  businessName: 'Cafe',
  description: 'Coffee',
  tags: [],
  imageUrl: '',
  imageUrls: [],
  isActive: true,
  isPromoted: false,
  isReported: false,
  isFavorite: false,
  relevanceScore: 1,
  matchStrategies: [],
  distanceMeters: 100,
  hasCurrentUserVoted: false,
  positiveAvailabilityCount: 0,
  negativeAvailabilityCount: 0,
  location: { lat: 40.7, lng: -74 },
};

describe('Offers discovery states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAuthenticated = true;
    mockQuerySeed = '';
    mockRecentSearchesSeed = [];
    mockSearchOffers.mockResolvedValue({ offers: [], businesses: [] });
  });

  it('shows a retryable search error when the request fails', async () => {
    mockSearchOffers.mockRejectedValueOnce(new Error('offline'));

    await render(<OffersScreen />);
    await chooseFallbackArea();

    expect(await screen.findByText('offers.searchFailed')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('m3e-st_error:i5_0'));
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(2));
  });

  it('offers to clear filters when a query returns no results', async () => {
    mockQuerySeed = 'coffee';
    await render(<OffersScreen />);
    await chooseFallbackArea();
    await act(async () => {
      await Promise.resolve();
    });

    const clearAction = await screen.findByTestId('m3e-of_no_results:i4_0', {}, { timeout: 3000 });
    await fireEvent.press(clearAction);

    await waitFor(() =>
      expect(mockSearchOffers.mock.calls.some(([request]) => request.query === '')).toBe(true)
    );
  });

  it('caps the query at 200 characters on the Search destination', async () => {
    await render(<SearchScreen />);

    expect(screen.getByTestId('m3e-of_search:i2_0').props.maxLength).toBe(200);
  });

  it('shows authored guidance instead of a blank surface when no offers exist', async () => {
    await render(<OffersScreen />);
    await chooseFallbackArea();

    expect(await screen.findByText('offers.emptyTitle')).toBeTruthy();
    expect(screen.getByText('offers.emptyHint')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_empty:i5_0')).toBeTruthy();
    expect(screen.queryByPlaceholderText('offers.searchPlaceholder')).toBeNull();
  });

  it('keeps the designed chrome and help action on the empty frame (APP.PLATFORM.CHROME.001-R18)', async () => {
    await render(<OffersScreen />);
    await chooseFallbackArea();

    expect(await screen.findByText('offers.emptyTitle')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_empty:i1_0-action')).toBeTruthy();
    expect(screen.getByText('offers.emptyHint')).toBeTruthy();
    expect(screen.getByText('offers.createFirstOffer')).toBeTruthy();
  });
});

describe('Offers search accelerators and inline validation', () => {
  function queryField() {
    return screen.getByTestId('m3e-of_search:i2_0');
  }

  /** The value the designed search pill is driven with (Compose keeps it natively). */
  function queryValue() {
    const value = queryField().props.value;
    return typeof value === 'string' ? value : value?.value;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAuthenticated = true;
    mockQuerySeed = '';
    mockRecentSearchesSeed = [];
    mockSearchOffers.mockResolvedValue({ offers: [], businesses: [] });
  });


  it('applies a recalled recent immediately (APP.SEARCH.INTERACTION.001-R8)', async () => {
    mockRecentSearchesSeed = ['coffee'];
    await render(<SearchScreen />);

    await fireEvent(queryField(), 'valueChange', 'cof');

    await fireEvent.press(screen.getByTestId('m3e-of_search:i5_0'));

    expect(queryValue()).toBe('coffee');
  });

  it('keeps the applied distance while a recent is recalled', async () => {
    mockRecentSearchesSeed = ['tea', 'coffee'];
    await render(<SearchScreen />);

    await fireEvent(queryField(), 'valueChange', 'tea');
    await fireEvent.press(screen.getByTestId('m3e-of_search:i5_1'));

    expect(screen.getByText('offers.withinDistance 1.5 km')).toBeTruthy();
    expect(queryValue()).toBe('coffee');
  });

  it('lets the user clear seeded recents (OFFERS.SEARCH.RECENTS.001-R5/R11)', async () => {
    mockRecentSearchesSeed = ['one', 'two', 'three', 'four', 'five'];
    await render(<SearchScreen />);

    expect(screen.getAllByTestId(/^search-recent-/u)).toHaveLength(5);

    await fireEvent.press(screen.getByTestId('m3e-of_search:i6_0'));
    expect(screen.queryByTestId('search-recent-one')).toBeNull();
  });

  it('saves and reapplies a radius preset from the Search destination without any coordinate (OFFERS.SEARCH.RECENTS.001-R3/R6)', async () => {
    await render(<SearchScreen />);

    await fireEvent.press(screen.getByTestId('m3e-of_search:i9_0'));
    const preset = await screen.findByTestId('m3e-of_search:i8_0');
    expect(preset).toBeTruthy();
    expect(screen.getByText('1.5 km')).toBeTruthy();

    await fireEvent.press(preset);
    await fireEvent.press(screen.getByTestId('m3e-of_search:i3_0'));
    expect(screen.getByText('search.distanceSupporting')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('search-distance-500'));

    expect(screen.getByText('offers.withinDistance 500 m')).toBeTruthy();
    expect(screen.queryByText(/-?\d+\.\d{4,}/u)).toBeNull();
  });

  it('announces an inline search validation message and clears it when corrected (APP.VALIDATION.001-R12/R14)', async () => {
    await render(<SearchScreen />);

    await fireEvent(queryField(), 'valueChange', 'x');
    expect(screen.getByText('offers.searchMinLength')).toBeTruthy();

    await fireEvent(queryField(), 'valueChange', 'co');
    expect(screen.queryByText('offers.searchMinLength')).toBeNull();
  });

  it('offers a labelled batch selection mode with an explicit exit', async () => {
    mockSearchOffers.mockResolvedValue({
      offers: [offer, { ...offer, offerId: 'o2' }, { ...offer, offerId: 'o3' }, { ...offer, offerId: 'o4' }],
      businesses: [],
    });
    await render(<OffersScreen />);

    await fireEvent(await screen.findByTestId('m3e-of_feed:i0_0'), 'longPress');
    expect(await screen.findByTestId('m3e-offers-batch')).toBeTruthy();
    expect(screen.getAllByTestId(/^m3e-batch-row-/u)).toHaveLength(4);

    await fireEvent.press(screen.getByTestId('m3e-of_batch:i1_0-action'));

    expect(screen.queryByTestId('m3e-offers-batch')).toBeNull();
  });

  it('supports a batch availability vote for selected offers (OFFERS.SEARCH.001-R18)', async () => {
    mockVote.mockResolvedValue({ success: true });
    mockSearchOffers.mockResolvedValue({
      offers: [offer, { ...offer, offerId: 'o2' }, { ...offer, offerId: 'o3' }, { ...offer, offerId: 'o4' }],
      businesses: [],
    });
    await render(<OffersScreen />);

    await fireEvent(await screen.findByTestId('m3e-of_feed:i0_0'), 'longPress');
    await screen.findByTestId('m3e-offers-batch');
    // The long-press already selected the offer, so the batch action applies to it.
    await fireEvent.press(screen.getByTestId('m3e-of_batch:i5_0'));

    await waitFor(() => expect(mockVote).toHaveBeenCalledWith('o1', { vote: 1 }));
    expect(await screen.findByText('offers.feedbackRegistered')).toBeTruthy();
  });

  it('uses the designed Material 3 search field and actions for discovery controls (OFFERS.SEARCH.001-R20)', async () => {
    await render(<SearchScreen />);

    expect(screen.getByTestId('m3e-search')).toBeTruthy();
    expect(queryField()).toBeTruthy();
    expect(screen.getByTestId('m3e-of_search:i9_0')).toBeTruthy();
  });

  it('draws the search chrome from the authored section labels and icon actions (APP.PLATFORM.CHROME.001-R18/R19)', async () => {
    await render(<SearchScreen />);

    expect(screen.getByText('offers.recentSearches')).toBeTruthy();
    expect(screen.getByText('offers.savedPresets')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_search:i6_0')).toBeTruthy();
  });
});
