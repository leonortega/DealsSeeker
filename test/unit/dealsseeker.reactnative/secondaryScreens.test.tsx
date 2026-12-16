import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import * as Location from 'expo-location';
import { LoadingOverlay } from '../../../src/DealsSeeker.ReactNative/src/components/LoadingOverlay';
import { AccountScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AccountScreen';
import { FavoritesScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/FavoritesScreen';
import { OfferReportSheet } from '../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet';
import { SuggestionsScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SuggestionsScreen';

let mockActiveTab = 'favorites';
let mockOverlayRoute: { name: string } | null = { name: 'favorites' };
let mockReportDraft: unknown = null;
const mockOpenTab = jest.fn();
const mockOpenDetail = jest.fn();
const mockCloseOverlay = jest.fn();
const mockClearReportDraft = jest.fn();
const mockSearchOffers = jest.fn();
const mockSetOfferFavorite = jest.fn();
const mockSubmitSuggestion = jest.fn();
const mockSubmitReport = jest.fn();
const mockSelectionFeedback = jest.fn();
const mockSuccessFeedback = jest.fn();
let mockIsAuthenticated = true;
const mockShowLogin = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/utils/haptics', () => ({
  selectionFeedback: (...args: unknown[]) => mockSelectionFeedback(...args),
  successFeedback: (...args: unknown[]) => mockSuccessFeedback(...args),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    search: (() => {
      const { useState } = require('react');
      const [query, setQuery] = useState('');
      const [radiusMeters, setRadiusMeters] = useState(1500);
      const [favoritesOnly, setFavoritesOnly] = useState(false);
      const [recentSearches, setRecentSearches] = useState<string[]>([]);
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
        apply: () => setRevision((current) => current + 1),
      };
    })(),

    activeTab: mockActiveTab,
    api: {
      searchOffers: mockSearchOffers,
      setOfferFavorite: mockSetOfferFavorite,
      submitReport: mockSubmitReport,
      submitSuggestion: mockSubmitSuggestion,
    },
    clearReportDraft: mockClearReportDraft,
    closeOverlay: mockCloseOverlay,
    closeSheet: jest.fn(),
    openSheet: jest.fn(),
    openDetail: mockOpenDetail,
    detailOfferId: null,
    clearDetailRequest: jest.fn(),
    openTab: mockOpenTab,
    overlayRoute: mockOverlayRoute,
    palette: {
      accent: '#b85c38',
      backgroundRaised: '#efe5d8',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    reportDraft: mockReportDraft,
    isAuthenticated: mockIsAuthenticated,
    showLogin: mockShowLogin,
    session: { userId: 'u1' },
    t: (key: string) => key,
  }),
}));

const offer = {
  offerId: 'o1',
  businessName: 'Main Street Cafe',
  description: 'Coffee and snacks',
  location: { lat: 40.7, lng: -74 },
} as never;

function favoriteRow(slot: number) {
  return screen.getByTestId(`m3e-favorites-row-${slot}`);
}

describe('FavoritesScreen', () => {
  const requestPermission = Location.requestForegroundPermissionsAsync as jest.Mock;
  const getPosition = Location.getCurrentPositionAsync as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAuthenticated = true;
    mockActiveTab = 'favorites';
    mockOverlayRoute = { name: 'favorites' };
    requestPermission.mockResolvedValue({ granted: true });
    getPosition.mockResolvedValue({ coords: { latitude: 10.25, longitude: -20.5 } });
    mockSearchOffers.mockResolvedValue({ offers: [offer] });
    mockSetOfferFavorite.mockResolvedValue({ success: true });
    delete process.env['EXPO_PUBLIC_EMULATOR_LOCATION'];
  });

  afterEach(() => {
    delete process.env['EXPO_PUBLIC_EMULATOR_LOCATION'];
  });

  it('draws the approved Favorites frames for a top-level footer destination (APP.SHELL.001-R40)', async () => {
    mockOverlayRoute = null;
    await render(<FavoritesScreen />);

    expect(await screen.findByTestId('m3e-screen-sh_favorites')).toBeTruthy();
    expect(screen.getByTestId('m3e-sh_favorites:i3_0')).toBeTruthy();
  });

  it('prompts a guest to sign in instead of the empty saved state (OFFERS.GUEST.001-R4/R5)', async () => {
    mockIsAuthenticated = false;
    await render(<FavoritesScreen />);

    expect(await screen.findByTestId('m3e-sign-in-guard')).toBeTruthy();
    // R16: the invitation carries no subtitle about the preserved context.
    expect(screen.queryByText('offers.guard.body')).toBeNull();
    expect(screen.queryByTestId('m3e-screen-sh_fav_empty')).toBeNull();
    // No saved-data load (or location request) runs for a guest.
    expect(mockSearchOffers).not.toHaveBeenCalled();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('shows configuration instead of sign-in for a guest on the Account destination (OFFERS.GUEST.001-R15)', async () => {
    mockIsAuthenticated = false;
    mockActiveTab = 'account';

    await render(<AccountScreen />);

    expect(await screen.findByTestId('m3e-screen-ac_settings')).toBeTruthy();
    expect(screen.queryByTestId('login-email')).toBeNull();
    expect(screen.queryByTestId('m3e-screen-ac_profile')).toBeNull();
  });

  it('loads and lists favorite offers with a favorites-only search', async () => {
    await render(<FavoritesScreen />);

    expect(await screen.findByTestId('m3e-favorites-row-0')).toBeTruthy();
    expect(within(favoriteRow(0)).getByText('Coffee and snacks')).toBeTruthy();
    expect(screen.queryByText('app.title')).toBeNull();
    expect(mockSearchOffers).toHaveBeenCalledWith(
      expect.objectContaining({ favoritesOnly: true, query: '', radiusMeters: 5000 })
    );
  });

  it('does not flash the empty state while the saved set loads (OFFERS.FAVORITES.001-R22)', async () => {
    let resolveSearch: ((value: { offers: unknown[] }) => void) | null = null;
    mockSearchOffers.mockImplementation(
      () => new Promise<{ offers: unknown[] }>((resolve) => { resolveSearch = resolve; })
    );

    await render(<FavoritesScreen />);

    expect(screen.queryByTestId('m3e-screen-sh_fav_empty')).toBeNull();
    expect(screen.queryByText('favorites.emptyTitle')).toBeNull();
    expect(screen.getByTestId('m3e-screen-sh_favorites')).toBeTruthy();

    await act(async () => resolveSearch?.({ offers: [offer] }));
    expect(await screen.findByTestId('m3e-favorites-row-0')).toBeTruthy();
    expect(screen.queryByTestId('m3e-screen-sh_fav_empty')).toBeNull();
  });

  it('removes an offer from the list after a successful unfavorite', async () => {
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));

    await waitFor(() =>
      expect(mockSetOfferFavorite).toHaveBeenCalledWith('o1', { isFavorite: false })
    );
    expect(screen.queryByTestId('m3e-favorites-row-0')).toBeNull();
    expect(await screen.findByTestId('m3e-fav-empty-notice')).toBeTruthy();
  });

  it('shows the illustrated error state with retry when loading fails (R23)', async () => {
    mockSearchOffers.mockRejectedValue(new Error('offline'));
    await render(<FavoritesScreen />);
    expect(await screen.findByText('favorites.loadFailedTitle')).toBeTruthy();
    expect(screen.getByTestId('m3e-sh_fav_error:i4_0')).toBeTruthy();
    expect(screen.queryByTestId('m3e-screen-sh_fav_empty')).toBeNull();
  });

  it('keeps every saved offer reachable when the list outgrows the designed rows (APP.M3E.001)', async () => {
    const second = { ...offer, offerId: 'o2', description: 'Tea and cake' } as never;
    const third = { ...offer, offerId: 'o3', description: 'Juice bar' } as never;
    mockSearchOffers.mockResolvedValue({ offers: [offer, second, third] });

    await render(<FavoritesScreen />);

    expect(await screen.findByTestId('m3e-favorites-row-2')).toBeTruthy();
    expect(screen.getByText('Juice bar')).toBeTruthy();
    // The designed slots are replaced by the scrolling band, not duplicated.
    expect(screen.queryByTestId('m3e-sh_favorites:i2_0')).toBeNull();
  });

  it('does not search a fabricated coordinate when permission is denied', async () => {
    requestPermission.mockResolvedValue({ granted: false });

    await render(<FavoritesScreen />);

    expect(await screen.findByTestId('m3e-of_no_position:i5_0')).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailable')).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailableHint')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_no_position:i1_0-action')).toBeTruthy();
    expect(mockSearchOffers).not.toHaveBeenCalled();
  });

  it('keeps the screen mounted with one retry action when the lookup fails', async () => {
    getPosition.mockRejectedValue(new Error('provider unavailable'));

    await render(<FavoritesScreen />);

    expect(await screen.findByText('offers.locationUnavailable')).toBeTruthy();
    expect(screen.getAllByText('offers.retryLocation')).toHaveLength(1);
    expect(screen.getByTestId('m3e-of_no_position:i5_0')).toBeTruthy();
    expect(screen.queryByText('Coffee and snacks')).toBeNull();
    expect(mockSearchOffers).not.toHaveBeenCalled();
  });

  it('runs the favorites search after a successful retry', async () => {
    requestPermission.mockResolvedValue({ granted: false });
    await render(<FavoritesScreen />);
    await screen.findByText('offers.locationUnavailable');

    requestPermission.mockResolvedValue({ granted: true });
    getPosition.mockResolvedValue({ coords: { latitude: 12.5, longitude: -33.25 } });
    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    expect(await screen.findByTestId('m3e-favorites-row-0')).toBeTruthy();
    expect(mockSearchOffers).toHaveBeenCalledWith(
      expect.objectContaining({
        userLocation: { lat: 12.5, lng: -33.25 },
        favoritesOnly: true,
      })
    );
    expect(screen.queryByText('offers.locationUnavailable')).toBeNull();
  });

  it('keeps the unavailable state with a failure message after a failed retry', async () => {
    requestPermission.mockResolvedValue({ granted: false });
    await render(<FavoritesScreen />);
    await screen.findByText('offers.locationUnavailable');

    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    expect(await screen.findByText('offers.locationRetryFailed')).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailable')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_no_position:i5_0')).toBeTruthy();
    expect(mockSearchOffers).not.toHaveBeenCalled();
  });

  it('shows the loading state while a location retry is in flight (APP.LOCATION.UNAVAILABLE.001-R13)', async () => {
    requestPermission.mockResolvedValue({ granted: false });
    await render(<FavoritesScreen />);
    await screen.findByText('offers.locationUnavailable');

    requestPermission.mockResolvedValue({ granted: true });
    let resolvePosition: (value: unknown) => void = () => {};
    getPosition.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePosition = resolve;
        })
    );
    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    expect(await screen.findByTestId('m3e-screen-sh_favorites')).toBeTruthy();
    expect(screen.queryByText('offers.locationUnavailable')).toBeNull();

    await act(async () => {
      resolvePosition({ coords: { latitude: 12.5, longitude: -33.25 } });
    });
    expect(await screen.findByTestId('m3e-favorites-row-0')).toBeTruthy();
  });

  it('honors an explicit developer location override', async () => {
    process.env['EXPO_PUBLIC_EMULATOR_LOCATION'] = '10.5,-20.25';
    requestPermission.mockResolvedValue({ granted: false });

    await render(<FavoritesScreen />);

    expect(await screen.findByTestId('m3e-favorites-row-0')).toBeTruthy();
    expect(mockSearchOffers).toHaveBeenCalledWith(
      expect.objectContaining({ userLocation: { lat: 10.5, lng: -20.25 } })
    );
    expect(screen.queryByText('offers.locationUnavailable')).toBeNull();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('exposes no raw coordinates in the unavailable state', async () => {
    requestPermission.mockResolvedValue({ granted: false });
    await render(<FavoritesScreen />);
    await screen.findByText('offers.locationUnavailable');

    expect(screen.queryByText(/40\.7128|-74\.006|10\.25|-20\.5/)).toBeNull();
  });

  it('offers one undo that restores a removed favorite to its previous position (OFFERS.FAVORITES.001-R12)', async () => {
    const secondOffer = { ...offer, offerId: 'o2', description: 'Tea and cake' } as never;
    mockSearchOffers.mockResolvedValue({ offers: [offer, secondOffer] });
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-1');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));

    expect(await screen.findByText('offers.favoriteReverted')).toBeTruthy();
    expect(screen.getByTestId('m3e-sh_favorites:i4_0:action')).toBeTruthy();
    expect(within(favoriteRow(0)).getByText('Tea and cake')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i4_0:action'));

    await waitFor(() => expect(mockSetOfferFavorite).toHaveBeenCalledWith('o1', { isFavorite: true }));
    await waitFor(() =>
      expect(within(favoriteRow(0)).getByText('Coffee and snacks')).toBeTruthy()
    );
    expect(within(favoriteRow(1)).getByText('Tea and cake')).toBeTruthy();
    expect(screen.queryByText('offers.favoriteReverted')).toBeNull();
  });

  it('shows a pending indication while a removal is in flight (APP.FEEDBACK.001-R10)', async () => {
    let resolveRemoval: ((value: { success: boolean }) => void) | null = null;
    mockSetOfferFavorite.mockImplementation(
      () => new Promise<{ success: boolean }>((resolve) => { resolveRemoval = resolve; })
    );
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));

    expect(await screen.findByText('common.saving')).toBeTruthy();
    await act(async () => resolveRemoval?.({ success: true }));
    expect(screen.queryByText('common.saving')).toBeNull();
  });

  it('offers no undo when a removal fails (APP.FEEDBACK.001-R11)', async () => {
    mockSetOfferFavorite.mockResolvedValue({ success: false });
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));

    expect(await screen.findByText('favorites.removeFailed')).toBeTruthy();
    expect(screen.queryByTestId('m3e-sh_favorites:i4_0:action')).toBeNull();
    expect(within(favoriteRow(0)).getByText('Coffee and snacks')).toBeTruthy();
  });

  it('keeps a rejected removal as the same failure instead of an unhandled error', async () => {
    mockSetOfferFavorite.mockRejectedValue(new Error('Unauthorized'));
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));

    expect(await screen.findByText('favorites.removeFailed')).toBeTruthy();
    expect(within(favoriteRow(0)).getByText('Coffee and snacks')).toBeTruthy();
  });

  it('keeps the designed Remove favorite action disabled until a saved offer is selected (OFFERS.FAVORITES.001-R13)', async () => {
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    expect(screen.getByTestId('m3e-sh_favorites:i3_0').props.enabled).toBe(false);
    await fireEvent.press(favoriteRow(0));
    expect(screen.getByTestId('m3e-sh_favorites:i3_0').props.enabled).toBe(true);
    expect(mockSelectionFeedback).toHaveBeenCalledTimes(1);
  });

  it('shows the removal status on the designed snackbar with its single Undo (OFFERS.FAVORITES.001-R15)', async () => {
    const secondOffer = { ...offer, offerId: 'o2', description: 'Tea and cake' } as never;
    mockSearchOffers.mockResolvedValue({ offers: [offer, secondOffer] });
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-1');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));

    expect(await screen.findByTestId('m3e-sh_favorites:i4_0')).toBeTruthy();
    expect(screen.getByText('offers.favoriteReverted')).toBeTruthy();
    expect(screen.getByText('common.undo')).toBeTruthy();
    expect(screen.getAllByText('common.undo')).toHaveLength(1);
  });

  it('draws each saved offer as a standard card with directions and view-detail buttons (OFFERS.FAVORITES.001-R21)', async () => {
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    expect(within(favoriteRow(0)).getByText('Coffee and snacks')).toBeTruthy();
    expect(within(favoriteRow(0)).getByText('Main Street Cafe')).toBeTruthy();
    expect(screen.getByTestId('m3e-favorites-row-0:trailing')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-favorites-row-0:secondary'));
    expect(mockOpenDetail).toHaveBeenCalledWith('o1');
    expect(mockOpenTab).toHaveBeenCalledWith('offers');
  });

  it('removes the selected saved offer through the frame action (OFFERS.FAVORITES.001-R7)', async () => {
    await render(<FavoritesScreen />);
    await screen.findByTestId('m3e-favorites-row-0');

    await fireEvent.press(favoriteRow(0));
    await fireEvent.press(screen.getByTestId('m3e-sh_favorites:i3_0'));
    await waitFor(() =>
      expect(mockSetOfferFavorite).toHaveBeenCalledWith('o1', { isFavorite: false })
    );
  });

  it('keeps the panel unmounted while another destination is active', async () => {
    mockActiveTab = 'offers';
    await render(<FavoritesScreen />);

    expect(screen.queryByTestId('m3e-favorites-panel-surface')).toBeNull();
    mockActiveTab = 'favorites';
  });
});

describe('SuggestionsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockActiveTab = 'suggestions';
    mockSubmitSuggestion.mockResolvedValue({ success: true });
  });

  function messageField() {
    return screen.getByTestId('m3e-suggestion-message');
  }

  function fieldValue(testID: string): string {
    const value = screen.getByTestId(testID).props.value;
    return typeof value === 'string' ? value : value?.value ?? '';
  }

  it('renders nothing outside the suggestions tab', async () => {
    mockActiveTab = 'offers';
    await render(<SuggestionsScreen />);
    expect(screen.queryByTestId('m3e-fb_suggest')).toBeNull();
  });

  it('submits a trimmed suggestion, keeps success visible, then returns via Back to Offers', async () => {
    await render(<SuggestionsScreen />);
    expect(screen.getByTestId('m3e-fb_suggest')).toBeTruthy();
    await fireEvent(messageField(), 'valueChange', '  More deals please  ');
    await fireEvent(screen.getByTestId('m3e-suggestion-contact'), 'valueChange', ' ');
    await fireEvent.press(screen.getByTestId('m3e-fb_suggest:i9_0'));

    await waitFor(() =>
      expect(mockSubmitSuggestion).toHaveBeenCalledWith({ message: 'More deals please', contact: null })
    );
    expect(await screen.findByText('suggestions.success')).toBeTruthy();
    // The text stands inside the colored completion container, not as plain frame text (APP.M3E.001-R15).
    expect(screen.getByTestId('fb_suggest_done:completion')).toBeTruthy();
    expect(screen.queryByTestId('m3e-fb_suggest_done:i2_0')).toBeNull();
    expect(mockSuccessFeedback).toHaveBeenCalledTimes(1);
    expect(mockOpenTab).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('m3e-fb_suggest_done:i5_0'));
    expect(mockOpenTab).toHaveBeenCalledWith('offers');
  });

  it('does not auto-navigate after a successful suggestion', async () => {
    jest.useFakeTimers();
    await render(<SuggestionsScreen />);
    await fireEvent(messageField(), 'valueChange', 'More deals please');
    await fireEvent.press(screen.getByTestId('m3e-fb_suggest:i9_0'));
    await waitFor(() => expect(mockSubmitSuggestion).toHaveBeenCalled());
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockOpenTab).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('shows a live message counter that stops at 120 characters', async () => {
    await render(<SuggestionsScreen />);

    expect(screen.getByText('0/120')).toBeTruthy();

    await fireEvent(messageField(), 'valueChange', 'Short');
    expect(screen.getByText('5/120')).toBeTruthy();

    await fireEvent(messageField(), 'valueChange', 'x'.repeat(130));
    expect(fieldValue('m3e-suggestion-message')).toHaveLength(120);
    expect(screen.getByText('120/120')).toBeTruthy();
  });

  it('caps the optional contact at 254 characters', async () => {
    await render(<SuggestionsScreen />);

    await fireEvent(screen.getByTestId('m3e-suggestion-contact'), 'valueChange', 'x'.repeat(300));

    expect(fieldValue('m3e-suggestion-contact')).toHaveLength(254);
  });

  it('reports a failed submission without leaving the view', async () => {
    mockSubmitSuggestion.mockResolvedValue({ success: false });
    await render(<SuggestionsScreen />);
    await fireEvent.press(screen.getByTestId('m3e-fb_suggest:i9_0'));

    expect(await screen.findByText('suggestions.failed')).toBeTruthy();
    expect(mockOpenTab).not.toHaveBeenCalled();
    expect(mockSuccessFeedback).not.toHaveBeenCalled();
  });

  it('turns a rejected submission into the same recoverable failure (SUGGESTIONS.SUBMIT.001-R6)', async () => {
    mockSubmitSuggestion.mockRejectedValue(new Error('Unauthorized'));
    await render(<SuggestionsScreen />);
    await fireEvent(screen.getByTestId('m3e-suggestion-message'), 'valueChange', 'More deals please');
    await fireEvent.press(screen.getByTestId('m3e-fb_suggest:i9_0'));

    expect(await screen.findByText('suggestions.failed')).toBeTruthy();
    expect(mockOpenTab).not.toHaveBeenCalled();
    expect(mockSuccessFeedback).not.toHaveBeenCalled();
  });

  it('draws the designed suggestion sheet with its submit action (APP.PLATFORM.CHROME.001-R18)', async () => {
    await render(<SuggestionsScreen />);

    expect(screen.getByText('suggestions.title')).toBeTruthy();
    expect(screen.getByTestId('m3e-suggestion-message')).toBeTruthy();
    expect(screen.getByTestId('m3e-fb_suggest:i9_0')).toBeTruthy();
    expect(screen.getByText('suggestions.submit')).toBeTruthy();
  });
});

function visibleText(node: { children: Array<unknown> }): string[] {
  return node.children.flatMap((child) =>
    typeof child === 'string' ? [child] : visibleText(child as { children: Array<unknown> })
  );
}

describe('OfferReportSheet', () => {
  const draft = {
    offer: { offerId: 'o9', businessName: 'Draft Cafe', description: 'Draft offer' },
    userId: 'u1',
    reportedAtUtc: '2026-01-01T00:00:00.000Z',
    initialMessage: 'Report draft for o9',
  };
  let onClose: jest.Mock;

  // The Android report sheet draws the approved M3E frames: `fb_report` with the
  // five designed reasons and the message field, and the designed confirmation.
  async function chooseReason() {
    await fireEvent.press(screen.getByTestId('m3e-fb_report:i4_0'));
  }

  async function writeMessage(value: string) {
    await fireEvent(screen.getByTestId('m3e-report-message'), 'valueChange', value);
  }

  async function review() {
    await fireEvent.press(screen.getByTestId('m3e-fb_report:i12_1'));
  }

  async function requestSend() {
    await review();
    await fireEvent.press(screen.getByTestId('m3e-report-confirm-send'));
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockReportDraft = draft;
    mockSubmitReport.mockResolvedValue({ success: true });
    onClose = jest.fn();
  });

  it('shows the offer preview and prefilled message', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);

    expect(screen.getByTestId('m3e-fb_report')).toBeTruthy();
    expect(screen.getByText('Draft Cafe')).toBeTruthy();
    expect(screen.getByText('Draft offer')).toBeTruthy();
    // The counter reports the prefilled draft (REPORTS.SUBMIT.001-R10).
    expect(screen.getByText(/19\/120/)).toBeTruthy();
  });

  it('shows a live message counter that stops at 120 characters', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);

    expect(screen.getByText(/19\/120/)).toBeTruthy();

    await writeMessage('x'.repeat(130));
    expect(screen.getByText(/120\/120/)).toBeTruthy();
    expect(screen.queryByText(/130\/120/)).toBeNull();
  });

  it('requires a message before submitting', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('   ');

    const reviewAction = screen.getByTestId('m3e-fb_report:i12_1');
    expect(reviewAction.props.enabled).toBe(false);
    await fireEvent.press(reviewAction);

    expect(screen.queryByText('reports.confirmTitle')).toBeNull();
    expect(mockSubmitReport).not.toHaveBeenCalled();
  });

  it('requires a fixed reason before the send action is available', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);

    for (const index of [4, 5, 6, 7, 8]) {
      expect(screen.getByTestId(`m3e-fb_report:i${index}_0`)).toBeTruthy();
    }
    const reviewAction = screen.getByTestId('m3e-fb_report:i12_1');
    expect(reviewAction.props.enabled).toBe(false);

    await fireEvent.press(reviewAction);
    expect(mockSubmitReport).not.toHaveBeenCalled();
    expect(screen.queryByText('reports.confirmTitle')).toBeNull();
  });

  it('confirms the reason, message and offer before sending anything', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await review();

    expect(screen.getByText('reports.confirmTitle')).toBeTruthy();
    expect(
      screen.getByText(/reports.reason.gone · Closed down · Draft Cafe/)
    ).toBeTruthy();
    expect(mockSubmitReport).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('m3e-report-confirm-send'));
    await waitFor(() => expect(mockSubmitReport).toHaveBeenCalledTimes(1));
  });

  it('uses the designed confirmation dialog for sending', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await review();

    expect(screen.getByText('reports.confirmTitle')).toBeTruthy();
    expect(screen.getByTestId('m3e-report-confirm-send')).toBeTruthy();
    expect(screen.getByTestId('m3e-report-confirm-cancel')).toBeTruthy();
    expect(screen.getByText(/reports.reason.gone · Closed down/)).toBeTruthy();
  });

  it('cancel returns to the form with everything preserved and sends nothing', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await review();
    await fireEvent.press(screen.getByTestId('m3e-report-confirm-cancel'));

    expect(mockSubmitReport).not.toHaveBeenCalled();
    expect(screen.queryByText('reports.confirmTitle')).toBeNull();
    expect(screen.getByTestId('m3e-fb_report:i4_0').props.selected).toBe(true);
    expect(screen.getByText(/11\/120/)).toBeTruthy();
  });

  it('system Back from the confirmation behaves as cancel', async () => {
    let backHandler: (() => boolean) | undefined;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backHandler = handler as () => boolean;
      return { remove: jest.fn() };
    });

    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await review();
    expect(backHandler).toBeDefined();

    await act(async () => {
      expect(backHandler?.()).toBe(true);
    });

    expect(mockSubmitReport).not.toHaveBeenCalled();
    expect(screen.queryByText('reports.confirmTitle')).toBeNull();
    expect(screen.getByText(/11\/120/)).toBeTruthy();
  });

  it('never shows the machine timestamp or identifier in user-facing text', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await review();

    expect(visibleText(screen.root).join(' ')).not.toContain('2026-01-01T00:00:00.000Z');
    expect(screen.queryByLabelText('reports.reportedAt')).toBeNull();
    expect(screen.queryByLabelText('reports.offerId')).toBeNull();
    expect(screen.queryByLabelText('reports.userId')).toBeNull();
  });

  it('attaches guidance to the message field while the decision is active', async () => {
    mockReportDraft = { ...draft, initialMessage: '' };
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    const messageField = () => screen.getByTestId('m3e-report-message');

    // Inline guidance rides with the field until the reason and message are set
    // (APP.HELP.CONTEXTUAL.001-R10/R12/R13).
    expect(within(messageField()).getByText(/reports.guidance/)).toBeTruthy();
    await chooseReason();
    expect(within(messageField()).getByText(/reports.guidance/)).toBeTruthy();

    await writeMessage('Closed down');
    expect(within(messageField()).queryByText(/reports.guidance/)).toBeNull();
    expect(within(messageField()).getByText(/11\/120/)).toBeTruthy();
  });

  it('submits, keeps the completion visible, then closes via the return control', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await requestSend();

    await waitFor(() => expect(mockSubmitReport).toHaveBeenCalled());
    expect(screen.getByTestId('m3e-fb_report_done')).toBeTruthy();
    // The completion keeps its own window so the offer detail modal beneath it
    // cannot cover it (REPORTS.SHEET.001-R8).
    expect(screen.getByTestId('m3e-report-completion-modal')).toBeTruthy();
    expect(screen.getByText('reports.doneTitle')).toBeTruthy();
    expect(screen.getByTestId('fb_report_done:completion')).toBeTruthy();
    expect(screen.queryByTestId('m3e-fb_report_done:i2_0')).toBeNull();
    expect(mockSuccessFeedback).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(mockOpenTab).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('m3e-fb_report_done:i5_0'));
    expect(mockClearReportDraft).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockOpenTab).toHaveBeenCalledWith('offers');
  });

  it('does not auto-navigate when the sheet unmounts after a successful report', async () => {
    jest.useFakeTimers();
    const view = await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await requestSend();
    await waitFor(() => expect(mockSubmitReport).toHaveBeenCalled());

    await act(async () => {
      view.unmount();
    });
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });

    expect(mockOpenTab).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('reports a failed submission without closing', async () => {
    mockSubmitReport.mockResolvedValue({ success: false });
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await requestSend();

    expect(await screen.findByText('reports.failed')).toBeTruthy();
    expect(screen.getByTestId('m3e-report-status')).toBeTruthy();
    expect(mockSuccessFeedback).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not expose raw identifiers', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);

    expect(screen.queryByText('reports.userId')).toBeNull();
    expect(screen.queryByText('reports.offerId')).toBeNull();
    expect(screen.queryByLabelText('reports.offerId')).toBeNull();
  });

  it('attaches the authenticated user id without showing it', async () => {
    await render(<OfferReportSheet draft={mockReportDraft} onClose={onClose} visible />);
    await chooseReason();
    await writeMessage('Closed down');
    await requestSend();

    await waitFor(() =>
      expect(mockSubmitReport).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Closed down', userId: 'u1', offerId: 'o9' })
      )
    );
  });
});

describe('LoadingOverlay', () => {
  it('renders the pending message and contained loading indicator while visible', async () => {
    await render(<LoadingOverlay visible />);

    expect(screen.getByText('app.loading')).toBeTruthy();
    expect(screen.getByTestId('loading-indicator')).toBeTruthy();
  });
});
