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

type PanEvent = { translationX: number; translationY: number; absoluteX: number; absoluteY: number };

const panHandlers: { onBegin?: () => void; onEnd?: (event: PanEvent) => void } = {};
const refreshPanHandlers: { onEnd?: (event: PanEvent) => void } = {};
const holdHandlers: { onStart?: () => void; onFinalize?: () => void } = {};
const gestureConfigs: {
  longPress?: { minDuration?: number; maxDistance?: number; numberOfPointers?: number };
  pan?: { activeOffsetX?: unknown; activeOffsetY?: unknown };
  refreshPan?: { holdMs?: number };
} = {};

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  function makeChain(kind: 'pan' | 'longPress' | 'tap') {
    const chainState = { longPressActivation: false };
    const chain = {
      enabled: () => chain,
      activateAfterLongPress: (ms: number) => {
        chainState.longPressActivation = true;
        (gestureConfigs.refreshPan ??= {}).holdMs = ms;
        return chain;
      },
      minDuration: (value: number) => {
        if (kind === 'longPress') {
          (gestureConfigs.longPress ??= {}).minDuration = value;
        }
        return chain;
      },
      maxDuration: () => chain,
      maxDistance: (value: number) => {
        if (kind === 'longPress') {
          (gestureConfigs.longPress ??= {}).maxDistance = value;
        }
        return chain;
      },
      numberOfPointers: (value: number) => {
        if (kind === 'longPress') {
          (gestureConfigs.longPress ??= {}).numberOfPointers = value;
        }
        return chain;
      },
      onBegin: (handler: () => void) => {
        if (kind === 'pan') {
          panHandlers.onBegin = handler;
        }
        return chain;
      },
      activeOffsetX: (value: unknown) => {
        if (kind === 'pan') {
          (gestureConfigs.pan ??= {}).activeOffsetX = value;
        }
        return chain;
      },
      activeOffsetY: (value: unknown) => {
        if (kind === 'pan') {
          (gestureConfigs.pan ??= {}).activeOffsetY = value;
        }
        return chain;
      },
      runOnJS: () => chain,
      onStart: (handler: () => void) => {
        if (kind === 'longPress') {
          holdHandlers.onStart = handler;
        }
        return chain;
      },
      onUpdate: () => chain,
      onEnd: (handler: unknown) => {
        if (kind === 'pan') {
          if (chainState.longPressActivation) {
            refreshPanHandlers.onEnd = handler as typeof panHandlers.onEnd;
          } else {
            panHandlers.onEnd = handler as typeof panHandlers.onEnd;
          }
        }
        return chain;
      },
      onFinalize: (handler: () => void) => {
        if (kind === 'longPress') {
          holdHandlers.onFinalize = handler;
        }
        return chain;
      },
    };
    return chain;
  }
  return {
    GestureHandlerRootView: View,
    GestureDetector: ({ children }: { children: unknown }) => React.createElement(View, null, children),
    Gesture: {
      Pan: () => makeChain('pan'),
      LongPress: () => makeChain('longPress'),
      Tap: () => makeChain('tap'),
      Race: () => ({}),
    },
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

function renderFeed(offers: OfferItemDto[], loading = false, onRefresh: () => void = jest.fn()) {
  return render(
    <M3eOffersFeedScreen
      favoritesOnly={false}
      loading={loading}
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
      onRefresh={onRefresh}
      onReport={jest.fn()}
      onRetry={jest.fn()}
      onRetryLocation={jest.fn()}
      onSignIn={jest.fn()}
      onCycleDistance={jest.fn()}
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
      panHandlers.onEnd?.({ translationX: -120, translationY: 0, absoluteX: 200, absoluteY: 400 });
    });
    expect(activeDot()).toBe(1);

    // The photo change slides the old image out and the new one in (APP.MOTION.001-R3).
    expect(screen.getByTestId('m3e-feed-photo-previous-image', { includeHiddenElements: true }).props.source.uri).toBe(
      'https://example.test/1.jpg'
    );
    expect(screen.getByTestId('m3e-feed-photo-current-image').props.source.uri).toBe(
      'https://example.test/2.jpg'
    );

    await act(async () => {
      panHandlers.onEnd?.({ translationX: 120, translationY: 0, absoluteX: 200, absoluteY: 400 });
    });
    expect(activeDot()).toBe(0);

    // A swipe shorter than the threshold keeps the photo, and a press that
    // moved this far is a swipe attempt, not a short press.
    await act(async () => {
      panHandlers.onEnd?.({ translationX: -20, translationY: 0, absoluteX: 200, absoluteY: 400 });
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

  // A single-finger press with slight finger drift, released quickly: under
  // the two-finger rule this must leave the page untouched.
  async function shortDriftPress(absoluteX: number, absoluteY: number) {
    await act(async () => {
      panHandlers.onBegin?.();
      panHandlers.onEnd?.({ translationX: 15, translationY: 10, absoluteX, absoluteY });
    });
  }

  it('does not clear the page on a single-finger tap or drifted short press', async () => {
    await renderFeed([offer]);
    expect(screen.getByTestId('m3e-feed-text-surface')).toBeTruthy();

    await shortDriftPress(200, 400);
    expect(screen.getByTestId('m3e-feed-text-surface')).toBeTruthy();

    await shortDriftPress(720, 600);
    expect(screen.getByTestId('m3e-feed-text-surface')).toBeTruthy();
  });

  it('activates the full-image preview immediately with two fingers', async () => {
    await renderFeed([offer]);

    // Two simultaneous pointers with no hold delay: the preview shows while
    // both fingers are down and ends as soon as either lifts
    // (OFFERS.FEED.IMMERSIVE.001-R63).
    expect(gestureConfigs.longPress?.numberOfPointers).toBe(2);
    expect(gestureConfigs.longPress?.minDuration).toBe(0);
    expect(gestureConfigs.pan?.activeOffsetX).toEqual([-8, 8]);
    expect(gestureConfigs.pan?.activeOffsetY).toEqual([-8, 8]);
    // The refresh gesture waits for a held press so it never steals a swipe.
    expect(gestureConfigs.refreshPan?.holdMs).toBe(250);
  });

  it('refreshes the offers on a held press pulled down', async () => {
    const onRefresh = jest.fn();
    await renderFeed([offer], false, onRefresh);

    // A short pull after the hold is not a refresh.
    await act(async () => {
      refreshPanHandlers.onEnd?.({ translationX: 0, translationY: 40, absoluteX: 200, absoluteY: 400 });
    });
    expect(onRefresh).not.toHaveBeenCalled();

    await act(async () => {
      refreshPanHandlers.onEnd?.({ translationX: 0, translationY: 160, absoluteX: 200, absoluteY: 400 });
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('clears the page to the photo while two fingers are down and restores it when either lifts', async () => {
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

  it('previews the photo area as a skeleton while loading (APP.M3E.001-R4/R14)', async () => {
    await renderFeed([], true);

    // The content area is the skeleton photo placeholder, not a blank band,
    // while the loaded header controls keep their positions.
    expect(screen.getByTestId('m3e-feed-loading-photo')).toBeTruthy();
    expect(screen.getByTestId('m3e-of_feed:i4_0')).toBeTruthy();
    // The description previews its three result lines as skeletons.
    expect(screen.getByTestId('m3e-feed-loading-line-0')).toBeTruthy();
    expect(screen.getByTestId('m3e-feed-loading-line-1')).toBeTruthy();
    expect(screen.getByTestId('m3e-feed-loading-line-2')).toBeTruthy();
    expect(screen.queryByTestId('m3e-feed-photo-dots')).toBeNull();
    expect(screen.queryByTestId('m3e-feed-text-surface')).toBeNull();
  });
});
