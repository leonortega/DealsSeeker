import fs from 'fs';
import path from 'path';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Platform, StyleSheet } from 'react-native';
import { Button as PaperButton, MD3LightTheme, Text as PaperText, TextInput as PaperTextInput, TouchableRipple } from 'react-native-paper';
import { ImmersiveActionCaption } from '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveActionGlyphs';
import { ImmersiveFeedTabs } from '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveFeedTabs';
import { ImmersiveOfferFeed } from '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveOfferFeed';
import { ImmersiveSearchOverlay } from '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveSearchOverlay';
import * as layout from '../../../src/DealsSeeker.ReactNative/src/utils/layout';

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    openSheet: jest.fn(),
    closeSheet: jest.fn(),
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      overlay: 'rgba(22,30,28,0.52)',
    },
    t: (key: string) => key,
  }),
}));

function hasComponent(node: any, component: unknown): boolean {
  const visit = (fiber: any): boolean => {
    if (!fiber) {
      return false;
    }
    if (fiber.type === component) {
      return true;
    }
    return visit(fiber.child) || visit(fiber.sibling);
  };
  let top = node.unstable_fiber;
  while (top?.return) {
    top = top.return;
  }
  return visit(top);
}

const offer = {
  offerId: 'o1',
  businessName: 'Cafe',
  description: 'Coffee',
  tags: [],
  imageUrl: '',
  imageUrls: [],
  isPromoted: false,
  isReported: false,
  isFavorite: false,
  distanceMeters: 100,
  hasCurrentUserVoted: false,
  positiveAvailabilityCount: 2,
  negativeAvailabilityCount: 1,
  location: { lat: 40.7, lng: -74 },
} as never;

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useOfferImageUri', () => ({
  useOfferImageUri: () => 'https://example.com/offer.png',
}));

describe('immersive search sheet keyboard avoidance (OFFERS.SEARCH.KEYBOARD.001)', () => {
  async function renderSearchSheet() {
    return await render(
      <ImmersiveSearchOverlay
        visible
        query=""
        radiusMeters={1500}
        onChangeQuery={jest.fn()}
        onChangeRadius={jest.fn()}
        onSearch={jest.fn()}
        onClose={jest.fn()}
      />
    );
  }

  it('keeps the input and both actions inside a platform keyboard-avoiding view', async () => {
    const behaviorSpy = jest.spyOn(layout, 'keyboardAvoidanceBehavior');
    try {
      await renderSearchSheet();
      expect(behaviorSpy).toHaveBeenCalledWith(Platform.OS);
    } finally {
      behaviorSpy.mockRestore();
    }

    const keyboardView = screen.getByTestId('immersive-search-keyboard-view');
    expect(within(keyboardView).getByLabelText('offers.searchPlaceholder')).toBeTruthy();
    expect(within(keyboardView).getByRole('button', { name: 'common.search' })).toBeTruthy();
    expect(within(keyboardView).getByRole('button', { name: 'common.cancel' })).toBeTruthy();
  });

  it('persists taps through the scrollable sheet body while the keyboard is open', async () => {
    await renderSearchSheet();

    const scroll = screen.getByTestId('immersive-search-scroll');
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(within(scroll).getByRole('button', { name: 'common.search' })).toBeTruthy();
  });

  it('preserves the sheet snap points and the 200-character input limit', async () => {
    await renderSearchSheet();

    expect(screen.getByTestId('native-bottom-sheet').props.snapPoints).toEqual(['65%', '90%']);
    expect(screen.getByLabelText('offers.searchPlaceholder').props.maxLength).toBe(200);
  });

  it('uses Material 3 Paper text, input and button primitives in the search sheet', async () => {
    const view = await renderSearchSheet();

    expect(hasComponent(view.root, PaperText)).toBe(true);
    expect(hasComponent(view.root, PaperTextInput)).toBe(true);
    expect(hasComponent(view.root, PaperButton)).toBe(true);
  });
});

describe('immersive chrome over the fixed dark backdrop', () => {
  it('renders feed tab labels in a light color even when the light theme is active', async () => {
    await render(<ImmersiveFeedTabs activeTab="viewAll" onChangeTab={jest.fn()} />);

    const label = screen.getByText('offers.tabViewAll');
    expect(StyleSheet.flatten(label.props.style).color).toBe('#f7f1e8');
  });

  it('renders feed tabs with Material 3 ripple and text primitives', async () => {
    const view = await render(<ImmersiveFeedTabs activeTab="viewAll" onChangeTab={jest.fn()} />);

    expect(hasComponent(view.root, TouchableRipple)).toBe(true);
    expect(hasComponent(view.root, PaperText)).toBe(true);
  });

  it('uses the M3 labelLarge role for feed tab labels without hand-picked typography', async () => {
    await render(<ImmersiveFeedTabs activeTab="viewAll" onChangeTab={jest.fn()} />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    expect(tabs[0].props.accessibilityState.selected).toBe(false);
    expect(tabs[1].props.accessibilityState.selected).toBe(true);

    const label = screen.getByText('offers.tabViewAll');
    const style = StyleSheet.flatten(label.props.style);
    expect(style.fontSize).toBe(MD3LightTheme.fonts.labelLarge.fontSize);
    expect(style.fontWeight).toBe(MD3LightTheme.fonts.labelLarge.fontWeight);
    expect(style.color).toBe('#f7f1e8');
    expect(style.textShadowColor).toBe('rgba(0, 0, 0, 0.45)');
  });

  it('renders action captions in a light color even when the light theme is active', async () => {
    await render(<ImmersiveActionCaption label="Comments" />);

    expect(StyleSheet.flatten(screen.root.props.style).color).toBe('#c6d0c9');
  });

  it('renders availability counts in a light color even when the light theme is active', async () => {
    await render(
      <ImmersiveOfferFeed
        offers={[offer]}
        onRadiusChange={jest.fn()}
        radiusMeters={1500}
        query=""
        onFavorite={jest.fn()}
        onVote={jest.fn()}
        onReport={jest.fn()}
        onDirections={jest.fn()}
        onComments={jest.fn()}
        onSearch={jest.fn()}
        feedTab="viewAll"
        onFeedTabChange={jest.fn()}
      />
    );

    const more = screen.queryByRole('button', { name: 'offers.action.more' });
    if (more) {
      await fireEvent.press(more);
    }
    expect(StyleSheet.flatten(screen.getByText('2').props.style).color).toBe('#c6d0c9');
  });

  it('renders the authored brand mark in the top bar', async () => {
    await render(
      <ImmersiveOfferFeed
        offers={[offer]}
        onRadiusChange={jest.fn()}
        radiusMeters={1500}
        query=""
        onFavorite={jest.fn()}
        onVote={jest.fn()}
        onReport={jest.fn()}
        onDirections={jest.fn()}
        onComments={jest.fn()}
        onSearch={jest.fn()}
        feedTab="viewAll"
        onFeedTabChange={jest.fn()}
      />
    );

    expect(screen.getByTestId('brand-mark')).toBeTruthy();
  });

  it('renders the offer image as a full-bleed background', async () => {
    await render(
      <ImmersiveOfferFeed
        offers={[offer]}
        onRadiusChange={jest.fn()}
        radiusMeters={1500}
        query=""
        onFavorite={jest.fn()}
        onVote={jest.fn()}
        onReport={jest.fn()}
        onDirections={jest.fn()}
        onComments={jest.fn()}
        onSearch={jest.fn()}
        feedTab="viewAll"
        onFeedTabChange={jest.fn()}
      />
    );

    expect(screen.getByTestId('offer-image').props.contentFit).toBe('cover');
  });

  it('falls back to a placeholder when an offer image fails to load', async () => {
    await render(
      <ImmersiveOfferFeed
        offers={[offer]}
        onRadiusChange={jest.fn()}
        radiusMeters={1500}
        query=""
        onFavorite={jest.fn()}
        onVote={jest.fn()}
        onReport={jest.fn()}
        onDirections={jest.fn()}
        onComments={jest.fn()}
        onSearch={jest.fn()}
        feedTab="viewAll"
        onFeedTabChange={jest.fn()}
      />
    );

    const image = screen.getByTestId('offer-image');
    await act(async () => image.props.onError());

    expect(screen.getByText('add.photoPlaceholder')).toBeTruthy();
  });

  it('expands a truncated description when More is pressed', async () => {
    const longOffer = { ...offer, description: 'x'.repeat(200) };
    await render(
      <ImmersiveOfferFeed
        offers={[longOffer]}
        onRadiusChange={jest.fn()}
        radiusMeters={1500}
        query=""
        onFavorite={jest.fn()}
        onVote={jest.fn()}
        onReport={jest.fn()}
        onDirections={jest.fn()}
        onComments={jest.fn()}
        onSearch={jest.fn()}
        feedTab="viewAll"
        onFeedTabChange={jest.fn()}
      />
    );

    await fireEvent.press(screen.getByText('offers.more'));

    expect(screen.getByText('x'.repeat(200))).toBeTruthy();
    expect(screen.queryByText('offers.more')).toBeNull();
  });

  it('keeps measured page geometry stable after the first layout', async () => {
    await render(
      <ImmersiveOfferFeed
        offers={[offer]}
        onRadiusChange={jest.fn()}
        radiusMeters={1500}
        query=""
        onFavorite={jest.fn()}
        onVote={jest.fn()}
        onReport={jest.fn()}
        onDirections={jest.fn()}
        onComments={jest.fn()}
        onSearch={jest.fn()}
        feedTab="viewAll"
        onFeedTabChange={jest.fn()}
      />
    );

    const feedArea = screen.getByTestId('immersive-feed-area');
    fireEvent(feedArea, 'layout', { nativeEvent: { layout: { height: 600 } } });
    fireEvent(feedArea, 'layout', { nativeEvent: { layout: { height: 500 } } });

    await waitFor(() =>
      expect(screen.getByTestId('immersive-offer-list').props.snapToInterval).toBe(600)
    );
  });
});

describe('immersive status labels (APP.PLATFORM.CHROME.001-R18)', () => {
  it('uses the Material 3 Chip component instead of hand-built status pills', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveOfferFeed.tsx'),
      'utf8'
    );
    expect(source).toMatch(/import\s*\{[^}]*\bChip\b[^}]*\}\s*from\s*'react-native-paper'/u);
    expect(source).toMatch(/<Chip[\s\S]*?offers\.promoted/u);
    expect(source).toMatch(/<Chip[\s\S]*?offers\.reported/u);
    expect(source).not.toMatch(/styles\.badge[\s\S]{0,200}<Text variant="labelSmall"/u);
  });
});
