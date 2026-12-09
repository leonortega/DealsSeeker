import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';

const mockVote = jest.fn();
const mockSetFavorite = jest.fn();
const mockSearchOffers = jest.fn();
const mockRunOperation = (_key: string | null, task: () => Promise<unknown>) => task();
const mockSelectionFeedback = jest.fn();
const mockSuccessFeedback = jest.fn();
let mockIsAuthenticated = true;

jest.mock('../../../src/DealsSeeker.ReactNative/src/utils/haptics', () => ({
  selectionFeedback: (...args: unknown[]) => mockSelectionFeedback(...args),
  successFeedback: (...args: unknown[]) => mockSuccessFeedback(...args),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn().mockResolvedValue({ coords: { latitude: 40.7128, longitude: -74.006 } }),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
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

    activeTab: 'offers',
    api: {
      reverseLocation: jest.fn().mockResolvedValue(null),
      searchOffers: mockSearchOffers,
      setOfferFavorite: mockSetFavorite,
      voteOfferAvailability: mockVote,
    },
    clearReportDraft: jest.fn(),
    closeImmersiveOffers: jest.fn(),
    immersiveOffers: true,
    isAuthenticated: mockIsAuthenticated,
    session: { userId: 'usr-1', accessToken: 'tok' },
    closeSheet: jest.fn(),
    isPending: () => false,
    openSheet: jest.fn(),
    openAddOffer: jest.fn(),
    openImmersiveOffers: jest.fn(),
    openTab: jest.fn(),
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
    reportDraft: null,
    runOperation: mockRunOperation,
    setReportDraft: jest.fn(),
    showLogin: jest.fn(),
    t: (key: string) => key,
  }),
}));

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

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/HelpSheet', () => ({ HelpSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet', () => ({ OfferReportSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/FirstRunSheet', () => ({ FirstRunSheet: () => null }));

const favoriteAction = () => screen.getByTestId('m3e-of_feed:i6_0');
const voteAction = () => screen.getByTestId('m3e-of_feed:i8_0');

describe('immersive action feedback (OFFERS.UX.002)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAuthenticated = true;
    mockSearchOffers.mockResolvedValue({ offers: [offer], businesses: [] });
    mockVote.mockResolvedValue({ success: true });
    mockSetFavorite.mockResolvedValue({ success: true });
  });

  it('applies favorite and vote outcomes without re-running the search', async () => {
    jest.useFakeTimers();
    await render(<OffersScreen />);
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalledTimes(1));

    await fireEvent.press(favoriteAction());
    await fireEvent.press(voteAction());

    await act(async () => {
      jest.advanceTimersByTime(4300);
    });
    expect(mockVote).toHaveBeenCalledTimes(1);
    expect(mockSearchOffers).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('shows a confirmation when a vote succeeds', async () => {
    jest.useFakeTimers();
    await render(<OffersScreen />);
    await fireEvent.press(voteAction());
    expect(await screen.findByText('offers.feedbackRegistered')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(4300);
    });
    expect(mockSuccessFeedback).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it('shows a failure message when a vote is rejected after the undo window', async () => {
    jest.useFakeTimers();
    mockVote.mockResolvedValue({ success: false, message: 'Conflict' });
    await render(<OffersScreen />);
    await fireEvent.press(voteAction());
    expect(await screen.findByText('offers.feedbackRegistered')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(4300);
    });
    expect(await screen.findByText('offers.voteFailed')).toBeTruthy();
    expect(mockSuccessFeedback).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('confirms a successful favorite toggle and stays silent on failure', async () => {
    await render(<OffersScreen />);
    await fireEvent.press(favoriteAction());
    expect(await screen.findByText('offers.favoriteUpdated')).toBeTruthy();
    expect(mockSelectionFeedback).toHaveBeenCalledTimes(1);

    mockSetFavorite.mockResolvedValue({ success: false });
    await fireEvent.press(favoriteAction());
    expect(await screen.findByText('offers.favoriteFailed')).toBeTruthy();
    expect(mockSelectionFeedback).toHaveBeenCalledTimes(1);
  });

  it('replaces earlier feedback with the latest outcome', async () => {
    jest.useFakeTimers();
    await render(<OffersScreen />);
    await fireEvent.press(voteAction());
    expect(await screen.findByText('offers.feedbackRegistered')).toBeTruthy();

    mockVote.mockResolvedValue({ success: false, message: 'Conflict' });
    await fireEvent.press(voteAction());
    await act(async () => {
      jest.advanceTimersByTime(4300);
    });
    expect(await screen.findByText('offers.voteFailed')).toBeTruthy();
    jest.useRealTimers();
  });

  it('shows pending until the favorite request resolves to one outcome (APP.FEEDBACK.001-R10)', async () => {
    let resolveFavorite: ((value: { success: boolean }) => void) | null = null;
    mockSetFavorite.mockImplementation(
      () => new Promise<{ success: boolean }>((resolve) => { resolveFavorite = resolve; })
    );

    await render(<OffersScreen />);
    fireEvent.press(favoriteAction());

    expect(await screen.findByText('common.saving')).toBeTruthy();
    await act(async () => resolveFavorite?.({ success: true }));
    expect(screen.queryByText('common.saving')).toBeNull();
    expect(screen.getByText('offers.favoriteUpdated')).toBeTruthy();
  });

  it('offers a guest the designed sign-in entry instead of contribution actions (OFFERS.GUEST.001-R4/R5)', async () => {
    mockIsAuthenticated = false;
    await render(<OffersScreen />);
    await screen.findByTestId('m3e-offers-guest');

    expect(screen.getByText('offers.guest.browsing')).toBeTruthy();
    expect(screen.queryByTestId('m3e-of_feed:i6_0')).toBeNull();

    await fireEvent.press(screen.getByTestId('m3e-of_guest:i5_0'));

    expect(mockSetFavorite).not.toHaveBeenCalled();
  });

  it('keeps undo for a favorite toggle in sync with the prior state (OFFERS.ACTION.UNDO.001-R4)', async () => {
    jest.useFakeTimers();
    mockSearchOffers.mockResolvedValue({ offers: [{ ...offer, isFavorite: true }], businesses: [] });
    await render(<OffersScreen />);
    await fireEvent.press(favoriteAction());
    expect(await screen.findByText('offers.favoriteUpdated')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-of_feed:i20_0:action'));
    expect(mockSetFavorite).toHaveBeenLastCalledWith('o1', { isFavorite: true });
    jest.useRealTimers();
  });

  it('uses the one designed status snackbar for action feedback (APP.FEEDBACK.001-R15)', async () => {
    await render(<OffersScreen />);
    await fireEvent.press(voteAction());
    expect(await screen.findByText('offers.feedbackRegistered')).toBeTruthy();

    expect(screen.getAllByTestId('m3e-of_feed:i20_0')).toHaveLength(1);
  });
});
