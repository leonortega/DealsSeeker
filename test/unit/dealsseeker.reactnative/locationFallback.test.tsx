import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';

const mockRequestPermission = jest.fn();
const mockGetCurrentPosition = jest.fn();
const mockSearchOffers = jest.fn();
const mockRunOperation = (_key: string | null, task: () => Promise<unknown>) => task();
const mockReverseLocation = jest.fn();

let mockImmersive = false;

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: () => mockRequestPermission(),
  getCurrentPositionAsync: () => mockGetCurrentPosition(),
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
      reverseLocation: mockReverseLocation,
      searchOffers: mockSearchOffers,
      setOfferFavorite: jest.fn(),
      voteOfferAvailability: jest.fn(),
    },
    get immersiveOffers() {
      return mockImmersive;
    },
    clearReportDraft: jest.fn(),
    closeImmersiveOffers: jest.fn(),
    closeSheet: jest.fn(),
    isAuthenticated: true,
    isPending: () => false,
    openAddOffer: jest.fn(),
    openImmersiveOffers: jest.fn(),
    openSheet: jest.fn(),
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
    session: { userId: 'usr-1', accessToken: 'tok' },
    setReportDraft: jest.fn(),
    showLogin: jest.fn(),
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/HelpSheet', () => ({ HelpSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet', () => ({ OfferReportSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/FirstRunSheet', () => ({ FirstRunSheet: () => null }));

describe('location unavailable state (APP.LOCATION.FALLBACK.001 v2.0)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockImmersive = false;
    mockRequestPermission.mockResolvedValue({ granted: false });
    mockGetCurrentPosition.mockResolvedValue({ coords: { latitude: 40.7128, longitude: -74.006 } });
    mockReverseLocation.mockResolvedValue(null);
    mockSearchOffers.mockResolvedValue({ offers: [], businesses: [] });
  });

  it('shows an honest location-unavailable state instead of an approximate area', async () => {
    await render(<OffersScreen />);

    expect(await screen.findByText('offers.locationUnavailable')).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailableHint')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_no_position:i5_0')).toBeTruthy();
    expect(screen.queryByText('offers.locationFallbackNotice')).toBeNull();
    expect(screen.queryByText('offers.browseApproximateArea')).toBeNull();
  });

  it('never searches with a fabricated coordinate', async () => {
    await render(<OffersScreen />);
    await screen.findByText('offers.locationUnavailable');

    expect(mockSearchOffers).not.toHaveBeenCalled();
    expect(screen.queryByText('40.7128')).toBeNull();
    expect(screen.queryByText('-74.006')).toBeNull();
  });

  it('uses the configured emulator location without an unavailable state', async () => {
    process.env['EXPO_PUBLIC_EMULATOR_LOCATION'] = '40.7128,-74.006';
    try {
      await render(<OffersScreen />);

      expect(screen.queryByText('offers.locationUnavailable')).toBeNull();
      expect(mockRequestPermission).not.toHaveBeenCalled();
      await waitFor(() => expect(mockSearchOffers).toHaveBeenCalled());
    } finally {
      delete process.env['EXPO_PUBLIC_EMULATOR_LOCATION'];
    }
  });

  it('clears the unavailable state and searches after a successful retry', async () => {
    await render(<OffersScreen />);
    await screen.findByText('offers.locationUnavailable');

    mockRequestPermission.mockResolvedValue({ granted: true });
    mockReverseLocation.mockResolvedValue({ label: 'Central Station' });
    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    await waitFor(() => expect(screen.queryByText('offers.locationUnavailable')).toBeNull());
    // The resolved place name is announced, not rendered in a hero line (M3E O2 has no location line).
    await waitFor(() => expect(mockReverseLocation).toHaveBeenCalled());
    await waitFor(() => expect(mockSearchOffers).toHaveBeenCalled());
  });

  it('reports a failed retry in the designed status band while keeping the state', async () => {
    await render(<OffersScreen />);
    await screen.findByText('offers.locationUnavailable');

    mockRequestPermission.mockResolvedValue({ granted: true });
    mockGetCurrentPosition.mockRejectedValue(new Error('no fix'));
    await fireEvent.press(screen.getByTestId('m3e-of_no_position:i5_0'));

    expect(await screen.findByText('offers.locationRetryFailed')).toBeTruthy();
    expect(screen.getByText('offers.locationUnavailable')).toBeTruthy();
    expect(mockSearchOffers).not.toHaveBeenCalled();
  });

  it('shows the same honest state in the immersive presentation', async () => {
    mockImmersive = true;
    await render(<OffersScreen />);

    expect(await screen.findByText('offers.locationUnavailable')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_no_position:i5_0')).toBeTruthy();
    expect(screen.queryByText('offers.browseApproximateArea')).toBeNull();
  });
});
