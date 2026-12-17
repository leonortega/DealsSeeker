import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';

const mockSearchOffers = jest.fn();

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn().mockResolvedValue({ coords: { latitude: 40.7128, longitude: -74.006 } }),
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

    activeTab: 'offers',
    api: {
      reverseLocation: jest.fn().mockResolvedValue(null),
      searchOffers: mockSearchOffers,
      setOfferFavorite: jest.fn(),
      voteOfferAvailability: jest.fn(),
    },
    clearReportDraft: jest.fn(),
    closeImmersiveOffers: jest.fn(),
    immersiveOffers: true,
    closeSheet: jest.fn(),
    isAuthenticated: true,
    isPending: () => false,
    openSheet: jest.fn(),
    openAddOffer: jest.fn(),
    openImmersiveOffers: jest.fn(),
    openTab: jest.fn(),
    palette: {
      accent: '#ce4719',
      accentMuted: '#fbe6df',
      accentText: '#b83b12',
      backdrop: '#121417',
      background: '#faf8f5',
      border: '#8b857e',
      card: '#ffffff',
      danger: '#b42318',
      highlight: '#0d7a5f',
      ink: '#18181b',
      inkMuted: '#52525b',
      inverseOnSurface: '#fff9f0',
      inverseSurface: '#18181b',
      mode: 'light',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      onHighlight: '#ffffff',
      panel: '#ffffff',
      panelAlt: '#e6f0e6',
      success: '#0d7a5f',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    reportDraft: null,
    runOperation: (_key: string | null, task: () => Promise<unknown>) => task(),
    session: { userId: 'usr-1', accessToken: 'tok' },
    setReportDraft: jest.fn(),
    showLogin: jest.fn(),
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/HelpSheet', () => ({ HelpSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet', () => ({ OfferReportSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/FirstRunSheet', () => ({ FirstRunSheet: () => null }));

describe('immersive recovery state placement (APP.POLISH.UX.001-R14)', () => {
  beforeEach(() => {
    mockSearchOffers.mockReset();
    mockSearchOffers.mockRejectedValue(new Error('offline'));
  });

  it('draws the recovery state inside the designed feed, below its own controls', async () => {
    await render(<OffersScreen />);

    // The designed no-position frame keeps the shared chrome and replaces the
    // body, so the recovery never floats over the top controls.
    const frame = await screen.findByTestId('m3e-offers-state');
    expect(frame).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailable')).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailableHint')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_no_position:i1_0-action')).toBeTruthy();
    expect(screen.queryByTestId('immersive-state-overlay')).toBeNull();
  });

  it('retries the device position from the designed action', async () => {
    const Location = require('expo-location');
    await render(<OffersScreen />);
    await screen.findByTestId('m3e-offers-state');
    const attempts = Location.requestForegroundPermissionsAsync.mock.calls.length;

    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    await waitFor(() =>
      expect(Location.requestForegroundPermissionsAsync.mock.calls.length).toBeGreaterThan(attempts)
    );
  });
});
