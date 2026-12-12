/**
 * APP.M3E.001 `of_feed`: the photo indicator follows the swipe.
 *
 * The pan gesture that changes the photo is captured from the gesture-handler
 * mock, so the test proves the whole wiring - gesture end, photo index, dot
 * highlight - without a device (OFFERS.FEED.IMMERSIVE.001-R37/R38/R52).
 */
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { OfferItemDto } from '../../../src/DealsSeeker.ReactNative/src/api/types';
import { M3eOffersFeedScreen } from '../../../src/DealsSeeker.ReactNative/src/m3e/M3eOffersFeedScreen.android';
import { immersiveDot, immersiveInk, immersiveTextSurface, type Palette } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

type PanEvent = { translationX: number; translationY: number };

const panHandlers: { onEnd?: (event: PanEvent) => void } = {};
const holdHandlers: { onStart?: () => void; onFinalize?: () => void } = {};

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  const chain = {
    enabled: () => chain,
    minDuration: () => chain,
    activeOffsetX: () => chain,
    activeOffsetY: () => chain,
    runOnJS: () => chain,
    onStart: (handler: () => void) => {
      holdHandlers.onStart = handler;
      return chain;
    },
    onUpdate: () => chain,
    onEnd: (handler: (event: PanEvent) => void) => {
      panHandlers.onEnd = handler;
      return chain;
    },
    onFinalize: (handler: () => void) => {
      holdHandlers.onFinalize = handler;
      return chain;
    },
  };
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }: { children: unknown }) => React.createElement(View, null, children),
    Gesture: { Pan: () => chain, LongPress: () => chain, Tap: () => chain, Race: () => chain },
  };
});

const palette: Palette = {
  mode: 'light',
  background: '#fffdf8',
  panel: '#fff9f0',
  panelAlt: '#e6f0e6',
  card: '#ffffff',
  border: '#d7c9b5',
  ink: '#1f3128',
  inkMuted: '#5f6d63',
  accent: '#b85c38',
  accentMuted: '#f2d5c8',
  accentText: '#8a5a00',
  onAccent: '#ffffff',
  success: '#2e6b3f',
  danger: '#8d2f2f',
  onDanger: '#ffffff',
  inverseSurface: '#392e2b',
  inverseOnSurface: '#f1dfd9',
};

const offer: OfferItemDto = {
  offerId: 'o1',
  businessId: 'b1',
  businessName: 'Cafe',
  description: 'A long offer description that does not fit in two lines because it keeps going',
  tags: ['tacos', 'happy-hour'],
  imageUrl: 'https://example.test/1.jpg',
  imageUrls: ['https://example.test/1.jpg', 'https://example.test/2.jpg', 'https://example.test/3.jpg'],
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

function renderFeed(offers: OfferItemDto[]) {
  return render(
    <M3eOffersFeedScreen
      favoritesOnly={false}
      loading={false}
      offers={offers}
      onClearFilters={jest.fn()}
      onComments={jest.fn()}
      onCreate={jest.fn()}
      onDirections={jest.fn()}
      onFavorite={jest.fn()}
      onNavigate={jest.fn()}
      onOpenDetail={jest.fn()}
      onOpenHelp={jest.fn()}
      onOpenMap={jest.fn()}
      onOpenSearch={jest.fn()}
      onReport={jest.fn()}
      onRetry={jest.fn()}
      onRetryLocation={jest.fn()}
      onSignIn={jest.fn()}
      onToggleDistanceMax={jest.fn()}
      onToggleFavoritesOnly={jest.fn()}
      onVote={jest.fn()}
      onWhySignIn={jest.fn()}
      onWidenSearch={jest.fn()}
      palette={palette}
      radiusMeters={1500}
      t={(key: string) => key}
    />
  );
}

function activeDot(): number {
  return [0, 1, 2].find((dot) => screen.getByTestId(`m3e-feed-photo-dot-${dot}`).props.color === immersiveInk) ?? -1;
}

describe('of_feed photo indicator', () => {
  it('draws one dot per photo with the current photo highlighted', async () => {
    await renderFeed([offer]);

    expect(screen.getByTestId('m3e-feed-photo-dots')).toBeTruthy();
    expect(screen.getByTestId('m3e-feed-photo-dot-0').props.color).toBe(immersiveInk);
    expect(screen.getByTestId('m3e-feed-photo-dot-1').props.color).toBe(immersiveDot);
    expect(activeDot()).toBe(0);
  });

  it('hides the indicator when the offer has a single photo', async () => {
    await renderFeed([{ ...offer, imageUrls: ['https://example.test/1.jpg'] }]);

    expect(screen.queryByTestId('m3e-feed-photo-dots')).toBeNull();
  });

  it('moves the highlighted dot with a left swipe and wraps back with a right swipe', async () => {
    await renderFeed([offer]);

    await act(async () => {
      panHandlers.onEnd?.({ translationX: -120, translationY: 0 });
    });
    expect(activeDot()).toBe(1);

    await act(async () => {
      panHandlers.onEnd?.({ translationX: 120, translationY: 0 });
    });
    expect(activeDot()).toBe(0);

    // A swipe shorter than the threshold keeps the photo.
    await act(async () => {
      panHandlers.onEnd?.({ translationX: -20, translationY: 0 });
    });
    expect(activeDot()).toBe(0);
  });

  it('backs the overlay text with the translucent immersive surface', async () => {
    await renderFeed([offer]);

    // The preview and the expanded reading area both keep the translucent
    // surface, so the light ink stays readable on bright photos
    // (OFFERS.FEED.IMMERSIVE.001-R57).
    expect(screen.getByTestId('m3e-feed-text-surface').props.color).toBe(immersiveTextSurface);

    await act(async () => {
      fireEvent.press(screen.getByTestId('m3e-feed-more'));
    });
    expect(screen.getByTestId('m3e-feed-text-surface').props.color).toBe(immersiveTextSurface);
    expect(screen.getByText('Cafe · 100 m')).toBeTruthy();
  });

  it('clears the page to the photo while held and restores it on release', async () => {
    await renderFeed([offer]);

    expect(screen.queryByTestId('m3e-feed-clean-photo')).toBeNull();

    await act(async () => {
      holdHandlers.onStart?.();
    });
    // The clean photo is its own window, so the footer and every control are covered.
    expect(screen.getByTestId('m3e-feed-clean-photo')).toBeTruthy();

    await act(async () => {
      holdHandlers.onFinalize?.();
    });
    expect(screen.queryByTestId('m3e-feed-clean-photo')).toBeNull();
  });
});
