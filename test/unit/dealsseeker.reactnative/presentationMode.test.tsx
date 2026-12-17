import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';

let mockImmersiveOffers = false;
let mockIsPending = false;
const mockSearchOffers = jest.fn();
const mockRunOperation = jest.fn((_key: string | null, task: () => Promise<unknown>) => task());
const mockOpenImmersiveOffers = jest.fn();
const mockCloseImmersiveOffers = jest.fn();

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
      const [showReported, setShowReported] = useState(true);
      const [showUnavailable, setShowUnavailable] = useState(true);
      const [recentSearches, setRecentSearches] = useState<string[]>([]);
      const [presets, setPresets] = useState<
        Array<{
          id: string;
          radiusMeters: number;
          favoritesOnly: boolean;
          showReported: boolean;
          showUnavailable: boolean;
        }>
      >([]);
      const [revision, setRevision] = useState(0);
      return {
        query,
        radiusMeters,
        favoritesOnly,
        showReported,
        showUnavailable,
        recentSearches,
        presets,
        revision,
        setQuery,
        setRadiusMeters,
        setFavoritesOnly,
        setShowReported,
        setShowUnavailable,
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
    closeImmersiveOffers: mockCloseImmersiveOffers,
    immersiveOffers: mockImmersiveOffers,
    isAuthenticated: true,
    session: { userId: 'usr-1', accessToken: 'tok' },
    closeSheet: jest.fn(),
    isPending: () => mockIsPending,
    openSheet: jest.fn(),
    openAddOffer: jest.fn(),
    openImmersiveOffers: mockOpenImmersiveOffers,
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

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/HelpSheet', () => ({ HelpSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet', () => ({ OfferReportSheet: () => null }));
jest.mock('../../../src/DealsSeeker.ReactNative/src/components/FirstRunSheet', () => ({ FirstRunSheet: () => null }));

const ownedOffer = {
  offerId: 'o1',
  businessId: 'b1',
  businessName: 'Cafe',
  description: 'Coffee',
  tags: ['coffee'],
  imageUrl: 'https://example.test/one.png',
  imageUrls: ['https://example.test/one.png'],
  isActive: true,
  isPromoted: false,
  isFavorite: false,
  isReported: false,
  relevanceScore: 1,
  matchStrategies: [],
  location: { lat: 40.7, lng: -74 },
  distanceMeters: 100,
  positiveAvailabilityCount: 0,
  negativeAvailabilityCount: 0,
  hasCurrentUserVoted: false,
};

describe('Offers presentation switch on the designed frames', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockImmersiveOffers = false;
    mockIsPending = false;
    mockSearchOffers.mockResolvedValue({ offers: [ownedOffer], businesses: [] });
  });

  it('scopes the initial search so it never blocks another destination', async () => {
    await render(<OffersScreen />);

    expect(mockRunOperation).toHaveBeenCalledWith('offers-initial-load', expect.any(Function));
    expect(screen.queryByText('app.loading')).toBeNull();
  });

  it('shows the authored empty-state guidance when a search returns no offers', async () => {
    mockSearchOffers.mockResolvedValue({ offers: [], businesses: [] });
    await render(<OffersScreen />);

    expect(screen.getByText('offers.emptyTitle')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_empty:i5_0')).toBeTruthy();
    expect(screen.getByText('offers.emptyHint')).toBeTruthy();
  });

  it('does not mount its own loading overlay in the feed', async () => {
    mockImmersiveOffers = true;

    await render(<OffersScreen />);

    expect(screen.queryByText('app.loading')).toBeNull();
    expect(screen.queryByText('offers.loading')).toBeNull();
  });

  it('never runs a second inline progress indicator in the feed', async () => {
    mockImmersiveOffers = true;
    mockIsPending = true;

    await render(<OffersScreen />);
    await waitFor(() => expect(screen.queryByText('app.loading')).toBeNull());

    expect(screen.queryByText('offers.loading')).toBeNull();
  });

  it('offers the designed Feed and Map segments in both presentations', async () => {
    await render(<OffersScreen />);
    expect(screen.getByTestId('m3e-of_map:i2_0:0')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_map:i2_0:1')).toBeTruthy();
    expect(screen.getByText('offers.mode.feed')).toBeTruthy();
    expect(screen.getByText('offers.mode.map')).toBeTruthy();

    mockImmersiveOffers = true;
    mockSearchOffers.mockResolvedValue({ offers: [ownedOffer], businesses: [] });
    await render(<OffersScreen />);
    expect(await screen.findByTestId('m3e-of_feed:i3_0:0')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_feed:i3_0:1')).toBeTruthy();
  });

  it('keeps the help action and the coverage summary in the map presentation', async () => {
    await render(<OffersScreen />);

    expect(await screen.findByTestId('m3e-of_map:i1_0-action')).toBeTruthy();
    expect(screen.getByText('offers.withinDistance 1.5 km')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_map:i3_1')).toBeTruthy();
  });

  it('switches to the Feed presentation from the designed Map segments', async () => {
    await render(<OffersScreen />);

    await fireEvent.press(await screen.findByTestId('m3e-of_map:i2_0:0'));

    expect(mockOpenImmersiveOffers).toHaveBeenCalledTimes(1);
  });

  it('switches to the Map presentation from the designed Feed segments', async () => {
    mockImmersiveOffers = true;
    mockSearchOffers.mockResolvedValue({ offers: [ownedOffer], businesses: [] });
    await render(<OffersScreen />);
    await screen.findByTestId('m3e-of_feed:i3_0:1');

    await fireEvent.press(screen.getByTestId('m3e-of_feed:i3_0:1'));

    expect(mockCloseImmersiveOffers).toHaveBeenCalledTimes(1);
  });

  it('keeps both presentations mounted after switching, with the inactive one inert (OFFERS.MODE.SWITCH.001-R9)', async () => {
    const view = await render(<OffersScreen />);
    expect(await screen.findByTestId('m3e-of_map:i7_0')).toBeTruthy();

    mockImmersiveOffers = true;
    await view.rerender(<OffersScreen />);

    // The feed presents immediately (no skeleton intermediate) and the map
    // presentation stays mounted behind it, inert to touch and assistive tech.
    expect(await screen.findByTestId('m3e-of_feed:i19_0')).toBeTruthy();
    expect(screen.queryByText('offers.loading')).toBeNull();
    const mapWrapper = screen.getByTestId('offers-map-content', { includeHiddenElements: true });
    expect(mapWrapper).toBeTruthy();
    expect(mapWrapper.props.pointerEvents).toBe('none');
    expect(mapWrapper.props.accessibilityElementsHidden).toBe(true);

    mockImmersiveOffers = false;
    await view.rerender(<OffersScreen />);

    expect(screen.queryByTestId('m3e-of_feed:i19_0', { includeHiddenElements: true })).toBeTruthy();
    expect(
      screen.getByTestId('immersive-content', { includeHiddenElements: true }).props.pointerEvents
    ).toBe('none');
  });

  it('presents no Feed/Map switch when no offers are shown (OFFERS.MODE.SWITCH.001-R3)', async () => {
    mockImmersiveOffers = true;
    mockSearchOffers.mockRejectedValue(new Error('offline'));

    await render(<OffersScreen />);
    expect(await screen.findByText('offers.retry')).toBeTruthy();

    expect(screen.queryByTestId('m3e-st_error:switch:1')).toBeNull();
    expect(screen.queryByText('offers.mode.feed')).toBeNull();
    expect(screen.queryByText('offers.mode.map')).toBeNull();
  });

  it('centers the filter pill content within its 48dp floor instead of filling loose constraints', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/m3e/kit.android.tsx'),
      'utf8'
    );
    const pill = source.slice(source.indexOf('export function M3ePill'), source.indexOf('export interface M3eTagProps'));

    expect(pill).toMatch(/contentAlignment="center"/);
    expect(pill).toMatch(/defaultMinSize\(\{ minWidth: 48, minHeight: 48 \}\)/);
    expect(pill).not.toMatch(/fillMaxSize\(\)/);
  });

  it('draws the Offers presentation from the approved frames only', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen.tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/from 'react-native-paper'/u);
    expect(source).not.toMatch(/SectionList|KeyboardAvoidingView|useSafeAreaInsets/u);
    expect(source).toMatch(/M3eOffersFeedScreen/);
    expect(source).toMatch(/M3eOffersMapScreen/);
  });
});
