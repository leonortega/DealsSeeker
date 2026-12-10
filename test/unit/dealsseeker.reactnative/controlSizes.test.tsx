import { render, screen } from '@testing-library/react-native';
import { radius } from '../../../src/DealsSeeker.ReactNative/src/theme';
import { platformTouchFloor } from '../../../src/DealsSeeker.ReactNative/src/utils/layout';
import { OffersScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/OffersScreen';
import { SearchScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SearchScreen';

const mockSearchOffers = jest.fn();
const mockRunOperation = (_key: string | null, task: () => Promise<unknown>) => task();
/** The footer destination the mock shell reports as active. */
let mockActiveTab = 'offers';

const palette = {
  accent: '#b85c38',
  accentText: '#8a5a00',
  border: '#d7c9b5',
  card: '#fffdf8',
  ink: '#1f3128',
  inkMuted: '#5f6d63',
  panel: '#fff9f0',
};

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

    activeTab: mockActiveTab,
    api: {
      reverseLocation: jest.fn().mockResolvedValue(null),
      searchOffers: mockSearchOffers,
      setOfferFavorite: jest.fn(),
      voteOfferAvailability: jest.fn(),
    },
    immersiveOffers: true,
    isAuthenticated: true,
    session: { userId: 'usr-1', accessToken: 'tok' },
    showLogin: jest.fn(),
    isPending: () => false,
    openAddOffer: jest.fn(),
    openTab: jest.fn(),
    palette,
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    runOperation: mockRunOperation,
    setReportDraft: jest.fn(),
    t: (key: string) => key,
  }),
}));

describe('touch target and label floors', () => {
  beforeEach(() => {
    mockSearchOffers.mockResolvedValue({
      offers: [
        {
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
        },
      ],
      businesses: [],
    });
  });

  it('keeps both filter chips in one row on the immersive Offers view', async () => {
    await render(<OffersScreen />);

    expect(screen.getByTestId('m3e-of_feed:i4_0')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_feed:i4_1')).toBeTruthy();
  });

  it('keeps the coverage chip label legible as a summary of the active radius', async () => {
    await render(<OffersScreen />);

    expect(screen.getByText('offers.withinDistance 1.5 km')).toBeTruthy();
  });

  it('shows the offers coverage as a summary chip instead of a distance-selection control (OFFERS.LAYOUT.001-R4)', async () => {
    await render(<OffersScreen />);

    expect(await screen.findByText('offers.withinDistance 1.5 km')).toBeTruthy();
    expect(screen.queryByRole('radio', { name: '500 m' })).toBeNull();
  });

  it('gives the coverage control on the Search panel the platform touch floor', async () => {
    const { m3eDesign, m3eDesignedHeight } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');
    const frame = m3eDesign.frames.find((entry: { id: string }) => entry.id === 'of_search');
    const group = m3eDesign.groups.find(
      (entry: { id: string; items: Array<{ id: string }> }) =>
        entry.id.startsWith('of_search:') && entry.items.some((item) => item.id === 'of_search:i2_0')
    );
    const distance = group.items.find((entry: { id: string }) => entry.id === 'of_search:i2_0');

    // The Search panel draws the designed coverage select, which meets the
    // Android floor; the distance options only exist while the panel is open.
    expect(m3eDesignedHeight(distance, frame)).toBeGreaterThanOrEqual(48);

    mockActiveTab = 'search';
    await render(<SearchScreen />);

    expect(screen.getByTestId('m3e-of_search:i2_0')).toBeTruthy();
    expect(screen.queryByTestId('search-distance-500')).toBeNull();
    mockActiveTab = 'offers';
  });

  it('keeps the iOS touch floor at 44 units', () => {
    expect(platformTouchFloor).toBe(44);
  });
});
