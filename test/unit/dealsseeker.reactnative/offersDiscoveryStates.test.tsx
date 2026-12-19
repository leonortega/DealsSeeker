import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';
import { SearchScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SearchScreen';

const mockSearchOffers = jest.fn();
const mockGetPosition = jest.fn();
/** Mirrors the shell's scoped `offers-search` pending tracking while a search is in flight. */
let mockSearchPending = false;
const mockRunOperation = (_key: string | null, task: () => Promise<unknown>) => task();
const mockOpenAddOffer = jest.fn();
const mockVote = jest.fn();
let mockIsAuthenticated = true;
let mockQuerySeed = '';
/** The footer destination the mock shell reports as active. */
let mockActiveTabSeed = 'offers';
let mockRecentSearchesSeed: string[] = [];
/** Lets a test apply a search from the Search destination (APP.SHELL.001-R39). */
let mockApplySearch: (() => void) | null = null;
/** Lets a test leave the Offers destination and come back (re-entry reload). */
let mockSetActiveTab: (tab: string) => void = () => {};
/** The shell's destination switch, checked when a panel dismisses. */
const mockOpenTab = jest.fn();

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: (...args: unknown[]) => mockGetPosition(...args),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
}));

/** The Search destination shares one applied search with Offers (APP.SHELL.001-R39). */
type MockSearchState = {
  activeTab: string;
  query: string;
  radiusMeters: number;
  favoritesOnly: boolean;
  showReported: boolean;
  showUnavailable: boolean;
  recentSearches: string[];
  presets: Array<{
    id: string;
    radiusMeters: number;
    favoritesOnly: boolean;
    showReported: boolean;
    showUnavailable: boolean;
  }>;
  revision: number;
};

function mockCreateSearchState(): MockSearchState {
  return {
    activeTab: mockActiveTabSeed,
    query: mockQuerySeed,
    radiusMeters: 1500,
    favoritesOnly: false,
    showReported: true,
    showUnavailable: true,
    recentSearches: [...mockRecentSearchesSeed],
    presets: [],
    revision: 0,
  };
}

let mockSearchState: MockSearchState = mockCreateSearchState();
const mockSearchListeners = new Set<() => void>();
/** The shell's overlay route: Add Offer stands over Offers while it is open. */
let mockOverlayRoute: { name: string } | null = null;
function mockSetOverlay(name: string | null) {
  mockOverlayRoute = name ? { name } : null;
  mockSearchListeners.forEach((notify) => notify());
}
/** The seeds are per test: the shared store is rebuilt on the first render. */
let mockSearchStoreDirty = true;

function mockUpdateSearch(patch: Partial<MockSearchState>) {
  mockSearchState = { ...mockSearchState, ...patch };
  mockSearchListeners.forEach((notify) => notify());
}

function mockResolveNext<T>(value: unknown, current: T): T {
  return typeof value === 'function' ? (value as (previous: T) => T)(current) : (value as T);
}

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => {
    const { useEffect, useState } = require('react');
    const [, forceRender] = useState(0);
    if (mockSearchStoreDirty) {
      mockSearchState = mockCreateSearchState();
      mockSearchStoreDirty = false;
    }
    useEffect(() => {
      const notify = () => forceRender((current: number) => current + 1);
      mockSearchListeners.add(notify);
      return () => {
        mockSearchListeners.delete(notify);
      };
    }, []);
    mockApplySearch = () => mockUpdateSearch({ revision: mockSearchState.revision + 1 });
    mockSetActiveTab = (tab: string) => mockUpdateSearch({ activeTab: tab });
    return {
      search: {
        ...mockSearchState,
        setQuery: (next: unknown) => mockUpdateSearch({ query: mockResolveNext(next, mockSearchState.query) }),
        setRadiusMeters: (next: unknown) =>
          mockUpdateSearch({ radiusMeters: mockResolveNext(next, mockSearchState.radiusMeters) }),
        setFavoritesOnly: (next: unknown) =>
          mockUpdateSearch({ favoritesOnly: mockResolveNext(next, mockSearchState.favoritesOnly) }),
        setShowReported: (next: unknown) =>
          mockUpdateSearch({ showReported: mockResolveNext(next, mockSearchState.showReported) }),
        setShowUnavailable: (next: unknown) =>
          mockUpdateSearch({ showUnavailable: mockResolveNext(next, mockSearchState.showUnavailable) }),
        setRecentSearches: (next: unknown) =>
          mockUpdateSearch({ recentSearches: mockResolveNext(next, mockSearchState.recentSearches) }),
        setPresets: (next: unknown) => mockUpdateSearch({ presets: mockResolveNext(next, mockSearchState.presets) }),
        apply: () => mockUpdateSearch({ revision: mockSearchState.revision + 1 }),
      },

      activeTab: mockSearchState.activeTab,
      overlayRoute: mockOverlayRoute,
      api: {
        reverseLocation: jest.fn().mockResolvedValue(null),
        searchOffers: (...args: unknown[]) => {
          mockSearchPending = true;
          return Promise.resolve(mockSearchOffers(...args)).finally(() => {
            mockSearchPending = false;
          });
        },
        setOfferFavorite: jest.fn(),
        voteOfferAvailability: mockVote,
      },
      immersiveOffers: true,
      closeSheet: jest.fn(),
      isAuthenticated: mockIsAuthenticated,
      isPending: (key: string) => key === 'offers-search' && mockSearchPending,
      openSheet: jest.fn(),
      openAddOffer: mockOpenAddOffer,
      openTab: mockOpenTab,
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
    };
  },
}));

async function chooseFallbackArea() {
  const browse = screen.queryByRole('button', { name: 'offers.browseApproximateArea' });
  if (browse) {
    await fireEvent.press(browse);
  }
}

/** The Search panel owns a modal, so it only mounts while Search is active. */
async function renderSearch() {
  mockActiveTabSeed = 'search';
  await render(<SearchScreen />);
}

beforeEach(() => {
  mockSearchListeners.clear();
  mockSearchPending = false;
  mockSearchStoreDirty = true;
  mockActiveTabSeed = 'offers';
  mockOverlayRoute = null;
  mockGetPosition.mockReset();
  mockGetPosition.mockResolvedValue({ coords: { latitude: 40.7128, longitude: -74.006 } });
});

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

  it('shows the skeleton while a location retry obtains a position (APP.LOCATION.UNAVAILABLE.001-R13)', async () => {
    mockGetPosition.mockRejectedValueOnce(new Error('unavailable'));
    let resolvePosition: (value: unknown) => void = () => {};
    mockGetPosition.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePosition = resolve;
        })
    );

    await render(<OffersScreen />);

    expect(await screen.findByTestId('m3e-of_no_position:i5_0')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    // Loading presents the loaded frame's real controls (APP.M3E.001-R4), not a separate skeleton frame.
    expect(await screen.findByTestId('m3e-of_feed:i4_0')).toBeTruthy();
    expect(screen.queryByText('offers.locationUnavailable')).toBeNull();

    await act(async () => {
      resolvePosition({ coords: { latitude: 40.7128, longitude: -74.006 } });
    });
    expect(await screen.findByText('offers.emptyTitle')).toBeTruthy();
  });

  it('shows the skeleton instead of the empty state while a later search runs from empty (APP.SHELL.001-R45)', async () => {
    await render(<OffersScreen />);
    await chooseFallbackArea();
    expect(await screen.findByText('offers.emptyTitle')).toBeTruthy();

    let resolveSearch: (value: unknown) => void = () => {};
    mockSearchOffers.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve;
        })
    );
    await act(async () => {
      mockUpdateSearch({ revision: mockSearchState.revision + 1 });
    });
    // The shell re-renders consumers when its pending operations change; the
    // mock store nudges the same re-render so `isPending` is re-read.
    await act(async () => {
      mockUpdateSearch({});
    });

    // Loading presents the loaded frame's real controls (APP.M3E.001-R4), not a separate skeleton frame.
    expect(await screen.findByTestId('m3e-of_feed:i4_0')).toBeTruthy();
    expect(screen.queryByText('offers.emptyTitle')).toBeNull();

    await act(async () => {
      resolveSearch({ offers: [], businesses: [] });
    });
    expect(await screen.findByText('offers.emptyTitle')).toBeTruthy();
  });

  it('revalidates the active search when the app returns to the foreground (APP.SHELL.001-R46)', async () => {
    // Capture the one AppState subscription so the test can drive a
    // background/foreground round trip like the operating system does.
    const listeners: Array<(state: string) => void> = [];
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation(((_event, handler) => {
      listeners.push(handler as (state: string) => void);
      return { remove: jest.fn() };
    }) as never);
    try {
      mockSearchOffers.mockResolvedValue({ offers: [offer], businesses: [] });
      await render(<OffersScreen />);
      await chooseFallbackArea();
      expect(await screen.findByText('Coffee')).toBeTruthy();

      // The reopened app waits for the API again: the skeleton stands over the
      // previous result set until the answer lands.
      let resolveSearch: (value: unknown) => void = () => {};
      mockSearchOffers.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSearch = resolve;
          })
      );
      await act(async () => {
        listeners.forEach((listener) => listener('background'));
        listeners.forEach((listener) => listener('active'));
      });

      expect(await screen.findByTestId('m3e-feed-loading-photo')).toBeTruthy();
      expect(screen.queryByText('Coffee')).toBeNull();

      await act(async () => {
        resolveSearch({ offers: [offer], businesses: [] });
      });
      expect(await screen.findByText('Coffee')).toBeTruthy();
      expect(screen.queryByTestId('m3e-feed-loading-photo')).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });

  it('re-runs the search when returning from Add Offer', async () => {
    mockSearchOffers.mockResolvedValue({ offers: [offer], businesses: [] });
    await render(<OffersScreen />);
    await chooseFallbackArea();
    await screen.findByText('Coffee');
    const calls = mockSearchOffers.mock.calls.length;

    await act(async () => {
      mockSetOverlay('add-offer');
    });
    await act(async () => {
      mockSetOverlay(null);
    });

    // The created (or edited/removed) offer is reflected without a manual retry.
    await waitFor(() => expect(mockSearchOffers.mock.calls.length).toBeGreaterThan(calls));
  });

  it('does not re-run the search when a footer destination closes back to Offers (APP.SHELL.001-R47)', async () => {
    mockSearchOffers.mockResolvedValue({ offers: [offer], businesses: [] });
    await render(<OffersScreen />);
    await chooseFallbackArea();
    await screen.findByText('Coffee');
    const calls = mockSearchOffers.mock.calls.length;

    // Favorites, Search (typed but never applied) and Suggestions all close
    // the same way: back to Offers without an applied search.
    for (const destination of ['favorites', 'search', 'suggestions']) {
      await act(async () => {
        mockSetActiveTab(destination);
        if (destination === 'search') {
          mockUpdateSearch({ query: 'coffee' });
        }
      });
      await act(async () => {
        mockSetActiveTab('offers');
      });
    }

    expect(mockSearchOffers.mock.calls.length).toBe(calls);
    expect(screen.getByText('Coffee')).toBeTruthy();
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
    await renderSearch();

    expect(screen.getByTestId('m3e-of_search:i1_0').props.maxLength).toBe(200);
  });

  it('sends the visibility filters with the search and re-runs when they change (OFFERS.SEARCH.VISIBILITY.001-R2/R4)', async () => {
    mockSearchOffers.mockResolvedValue({ offers: [offer], businesses: [] });
    await render(<OffersScreen />);
    await chooseFallbackArea();
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(1));

    expect(mockSearchOffers.mock.calls[0][0]).toMatchObject({
      includeReported: true,
      includeUnavailable: true,
    });

    await act(async () => {
      mockUpdateSearch({ showReported: false, revision: mockSearchState.revision + 1 });
    });

    await waitFor(() =>
      expect(mockSearchOffers.mock.calls.at(-1)?.[0]).toMatchObject({
        includeReported: false,
        includeUnavailable: true,
      })
    );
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

  it('keeps the newer search when the first load answers late (OFFERS.SEARCH.001-R3/R9)', async () => {
    let resolveFirstLoad: (value: unknown) => void = () => {};
    mockSearchOffers
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstLoad = resolve;
          })
      )
      .mockResolvedValue({ offers: [offer], businesses: [] });

    await render(<OffersScreen />);
    await chooseFallbackArea();
    // The first load is in flight; its location is settled by now.
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(1));

    // A search applied on the Search destination answers before the first load.
    await act(async () => {
      mockApplySearch?.();
    });
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Coffee')).toBeTruthy();

    // The first load, issued before it, answers with an empty area afterwards;
    // it must not replace the newer result with the empty frame.
    await act(async () => {
      resolveFirstLoad({ offers: [], businesses: [] });
      await Promise.resolve();
    });

    expect(screen.getByText('Coffee')).toBeTruthy();
    expect(screen.queryByText('offers.emptyTitle')).toBeNull();
  });

  it('re-entering Offers reloads the last requested search, not a stale one (OFFERS.SEARCH.001-R3/R9)', async () => {
    mockSearchOffers.mockResolvedValue({ offers: [offer], businesses: [] });
    await render(<OffersScreen />);
    await chooseFallbackArea();
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(1));

    // A search applied from Search waits for the Offers destination (APP.SHELL.001-R39).
    await act(async () => {
      mockSetActiveTab('search');
      mockUpdateSearch({ query: 'coffee' });
      mockApplySearch?.();
    });

    // Re-entering Offers reloads, but its location is slow to resolve...
    let resolvePosition: (value: unknown) => void = () => {};
    mockGetPosition.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePosition = resolve;
        })
    );
    await act(async () => {
      mockSetActiveTab('offers');
    });
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(2));

    // ...and Clear filters runs while it waits. The reload must not answer
    // with the 'coffee' query it was created with.
    await act(async () => {
      mockUpdateSearch({ query: '' });
      mockApplySearch?.();
    });
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(3));

    await act(async () => {
      resolvePosition({ coords: { latitude: 40.7128, longitude: -74.006 } });
      await Promise.resolve();
    });

    await waitFor(() => expect(mockSearchOffers.mock.calls.at(-1)?.[0].query).toBe(''));
  });
});

describe('Offers search accelerators and inline validation', () => {
  function queryField() {
    return screen.getByTestId('m3e-of_search:i1_0');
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
    await renderSearch();

    await fireEvent(queryField(), 'valueChange', 'cof');

    await fireEvent.press(screen.getByTestId('m3e-of_search:i6_0'));

    expect(queryValue()).toBe('coffee');
  });

  it('shows both visibility filters on and applies a change immediately (OFFERS.SEARCH.VISIBILITY.001-R1/R4)', async () => {
    await renderSearch();

    const reported = screen.getByTestId('m3e-of_search:i3_0');
    const unavailable = screen.getByTestId('m3e-of_search:i4_0');
    expect(reported.props.value).toBe(true);
    expect(unavailable.props.value).toBe(true);

    await fireEvent(reported, 'valueChange', false);

    expect(mockSearchState.showReported).toBe(false);
    expect(mockSearchState.showUnavailable).toBe(true);
  });

  it('saves the visibility filters with the preset (OFFERS.SEARCH.VISIBILITY.001-R6)', async () => {
    await renderSearch();

    await fireEvent(screen.getByTestId('m3e-of_search:i4_0'), 'valueChange', false);
    await fireEvent.press(screen.getByTestId('m3e-of_search:i10_0'));

    expect(mockSearchState.presets[0]).toMatchObject({
      radiusMeters: 1500,
      favoritesOnly: false,
      showReported: true,
      showUnavailable: false,
    });
  });

  it('keeps the applied distance while a recent is recalled', async () => {
    mockRecentSearchesSeed = ['tea', 'coffee'];
    await renderSearch();

    await fireEvent(queryField(), 'valueChange', 'tea');
    await fireEvent.press(screen.getByTestId('m3e-of_search:i6_1'));

    expect(screen.getByText('offers.withinDistance 1.5 km')).toBeTruthy();
    expect(queryValue()).toBe('coffee');
  });

  it('lets the user clear seeded recents (OFFERS.SEARCH.RECENTS.001-R5/R11)', async () => {
    mockRecentSearchesSeed = ['one', 'two', 'three', 'four', 'five'];
    await renderSearch();

    expect(screen.getAllByTestId(/^search-recent-/u)).toHaveLength(5);

    await fireEvent.press(screen.getByTestId('m3e-of_search:i7_0'));
    expect(screen.queryByTestId('search-recent-one')).toBeNull();
  });

  it('saves and reapplies a radius preset from the Search panel without any coordinate (OFFERS.SEARCH.RECENTS.001-R3/R6)', async () => {
    await renderSearch();

    // The save action is the panel footer (OFFERS.SEARCH.001-R26).
    await fireEvent.press(screen.getByTestId('m3e-of_search:i10_0'));
    const preset = await screen.findByTestId('m3e-of_search:i9_0');
    expect(preset).toBeTruthy();
    expect(screen.getByText('1.5 km')).toBeTruthy();

    await fireEvent.press(preset);
    await fireEvent.press(screen.getByTestId('m3e-of_search:i2_0'));
    expect(screen.getByText('search.distanceSupporting')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('search-distance-500'));

    expect(screen.getByText('offers.withinDistance 500 m')).toBeTruthy();
    expect(screen.queryByText(/-?\d+\.\d{4,}/u)).toBeNull();
  });

  it('announces an inline search validation message and clears it when corrected (APP.VALIDATION.001-R12/R14)', async () => {
    await renderSearch();

    await fireEvent(queryField(), 'valueChange', 'x');
    expect(screen.getByText('offers.searchMinLength')).toBeTruthy();

    await fireEvent(queryField(), 'valueChange', 'co');
    expect(screen.queryByText('offers.searchMinLength')).toBeNull();
  });

  it('the Search panel close action returns to the Offers context (OFFERS.SEARCH.001-R26)', async () => {
    await renderSearch();

    await fireEvent.press(screen.getByTestId('m3e-search-panel-close'));

    expect(mockOpenTab).toHaveBeenCalledWith('offers');
  });

  it('uses the designed Material 3 search field and actions for discovery controls (OFFERS.SEARCH.001-R20)', async () => {
    await renderSearch();

    expect(screen.getByTestId('m3e-search')).toBeTruthy();
    expect(queryField()).toBeTruthy();
    expect(screen.getByTestId('m3e-of_search:i10_0')).toBeTruthy();
  });

  it('draws the search chrome from the authored section labels and icon actions (APP.PLATFORM.CHROME.001-R18/R19)', async () => {
    await renderSearch();

    expect(screen.getByText('offers.recentSearches')).toBeTruthy();
    expect(screen.getByText('offers.savedPresets')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_search:i7_0')).toBeTruthy();
  });
});
