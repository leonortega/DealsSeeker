/**
 * APP.M3E.001 `of_map` / O2 · Map (standard) for Android.
 *
 * The frame comes straight from design.json; this screen binds the real offer
 * data, the native map renderer and the existing Offers actions to the designed
 * items. The frame/data mapping lives in `offersMapBindings` (testable without
 * Compose or a device); this view owns the one non-designed piece: the scrolling
 * list band for offers that outgrow the designed rows (OFFERS.LAYOUT.001,
 * OFFERS.MAP.001, OFFERS.FEED.PROMOTED.001, OFFERS.LIST.ITEM.001).
 */
import { useRef, useState } from 'react';
import { Image as RNImage, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Shape } from '@expo/ui/jetpack-compose';
import { align, clickable, clip, onGloballyPositioned, rotate, semantics, weight } from '@expo/ui/jetpack-compose/modifiers';
import { BusinessMarkerDto, GeoPoint, OfferItemDto, type MainTab } from '../api/types';
import { type HelpTopic } from '../components/HelpSheet';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import type { Palette } from '../utils/theme';
import { formatDistanceMeters, shorten } from '../utils/format';
import { M3eFrame, type M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  FlowRow,
  Icon,
  Image,
  M3eIconButton,
  M3eTag,
  M3eText,
  M3E_SHAPE,
  M3E_SPACE,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  offset,
  padding,
  size,
  testIdModifier,
  verticalScroll,
  m3eClipShape,
  m3eShape,
} from './kit.android';
import { m3eAndroidIconSource } from './m3eAndroidIcons.android';
import { ListEdgeIndicator, OfferMapCard } from './OfferMapCard.android';
import {
  mapBackdropUriFor,
  referenceBackdropStyle,
  referenceColorsForMode,
  referencePalette,
} from './referenceDesign';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { offersStateSwitchExtra } from './offersStateSwitch';
import { createOfferRefreshGesture, refreshZoneStyle } from './offerRefreshGesture';
import { stateHeroExtras } from './stateHero';
import {
  offersMapFrameBindings,
  offersMapStateFrame,
  type OffersMapStateKind,
} from '../screens/offersMapBindings';

export interface M3eOffersMapNotice {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ListLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Trailing scroll space so the last offer clears the floating create action and status surface. */
const LIST_BOTTOM_PADDING = 110;

/** The Offers view states that have their own approved frame (APP.M3E.001). */
export type M3eOffersMapStateKind = OffersMapStateKind;

export interface M3eOffersMapScreenProps {
  offers: OfferItemDto[];
  businesses: BusinessMarkerDto[];
  userLocation: GeoPoint | null;
  palette: Palette;
  t: (key: string) => string;
  radiusMeters: number;
  favoritesOnly: boolean;
  /** OFFERS.GUEST.001-R8: the standard presentation carries the guest mark too. */
  isGuest?: boolean;
  loading: boolean;
  stateKind?: M3eOffersMapStateKind;
  locationUnavailable?: boolean;
  notice?: M3eOffersMapNotice;
  onDirections: (offer: OfferItemDto) => void;
  onSelectMarker: (marker: BusinessMarkerDto) => void;
  onOpenDetail: (offer: OfferItemDto) => void;
  onCreate: () => void;
  onCycleDistance: () => void;
  onOpenFeed: () => void;
  onOpenHelp: (topic?: HelpTopic) => void;
  /** Hold, then pull down: re-runs the active search (APP.SHELL.001-R46). */
  onRefresh: () => void;
  onToggleFavoritesOnly: () => void;
  onNavigate: (tab: MainTab) => void;
  onRetry: () => void;
  onRetryLocation: () => void;
  onClearFilters: () => void;
  onWidenSearch: () => void;
}

export function M3eOffersMapScreen({
  offers,
  businesses,
  userLocation,
  palette,
  t,
  radiusMeters,
  favoritesOnly,
  isGuest = false,
  loading,
  stateKind = 'none',
  locationUnavailable = false,
  notice,
  onDirections,
  onSelectMarker,
  onOpenDetail,
  onCreate,
  onCycleDistance,
  onOpenFeed,
  onOpenHelp,
  onToggleFavoritesOnly,
  onNavigate,
  onRefresh,
  onRetry,
  onRetryLocation,
  onClearFilters,
  onWidenSearch,
}: M3eOffersMapScreenProps) {
  // Scroll-edge state for the offer band (OFFERS.MAP.001-R24): the Compose scroll
  // position is reported back through onGloballyPositioned.
  const insets = useSafeAreaInsets();
  const listViewport = useRef<ListLayout | undefined>(undefined);
  const listContent = useRef<ListLayout | undefined>(undefined);
  const [listEdges, setListEdges] = useState({ above: false, below: false });
  // The held pull-down stretches the presented surface elastically behind the
  // finger (APP.SHELL.001-R48); reduced motion keeps the surface at rest.
  const reduceMotion = useReduceMotion();
  const viewport = useWindowDimensions();
  const refreshStretch = useSharedValue(0);
  const refreshStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: refreshStretch.value }],
  }));

  function syncListEdges() {
    const viewport = listViewport.current;
    const content = listContent.current;
    const above = !!viewport && !!content && content.y < viewport.y - 1;
    const below =
      !!viewport &&
      !!content &&
      content.y + content.height - LIST_BOTTOM_PADDING > viewport.y + viewport.height + 1;
    setListEdges((previous) =>
      previous.above === above && previous.below === below ? previous : { above, below }
    );
  }

  // The standard presentation presents the approved reference design (APP.THEME.001-R21):
  // fixed authored colors with peach filter pills over the authored backdrop.
  const refColors = referenceColorsForMode(palette.mode);
  const surfacePalette: Palette = { ...referencePalette(palette), panelAlt: refColors.accentSoft };

  const state = offersMapStateFrame({
    favoritesOnly,
    locationUnavailable,
    notice,
    offerCount: offers.length,
    onClearFilters,
    onCreate,
    onNavigate,
    onOpenFeed,
    onOpenHelp,
    onRetry,
    onRetryLocation,
    onWidenSearch,
    mode: palette.mode,
    radiusMeters,
    stateKind,
    t,
    loading,
  });

  if (state) {
    // The loading frames draw the switch themselves; every other state keeps it
    // after its own parts (APP.M3E.001-R9) — except the filtered-empty state,
    // which carries none (OFFERS.MODE.SWITCH.001-R3).
    const stateSwitch = offersStateSwitchExtra({ frameId: state.frameId, presentation: 'map', t, onOpenFeed, onOpenMap: () => undefined });
    const extras =
      state.loading
        ? []
        : [
            ...(state.hero ? stateHeroExtras(state.frameId, state.hero, palette.mode) : []),
            ...(stateSwitch ? [stateSwitch] : []),
          ];
    return (
      <M3eFrame
        extras={extras}
        frameId={state.frameId}
        palette={palette}
        bindings={state.bindings}
        footer="native"
        testID="m3e-offers-map-state"
      />
    );
  }

  const bindings = offersMapFrameBindings({
    mode: palette.mode,
    businesses,
    favoritesOnly,
    notice,
    onDirections,
    onOpenDetail,
    onOpenFeed,
    onOpenHelp,
    onCycleDistance,
    onCreate,
    onToggleFavoritesOnly,
    onSelectMarker,
    offers,
    radiusMeters,
    t,
    userLocation,
  });

  // The offer list is app-drawn as cards in a band that scrolls down to the
  // shared footer, so no offer is hidden and the floating layers stay reachable
  // above it (APP.M3E.001 edge cases, OFFERS.MAP.001-R23/R24).
  const extras: M3eFrameExtra[] = [
    // OFFERS.GUEST.001-R8: the same mint guest mark the immersive feed carries,
    // centered in the header row aligned with the help control in the standard
    // presentation (the `of_map` frame depicts no guest mark of its own).
    ...(isGuest
      ? [
          {
            id: 'of_map:guest-chip',
            // Sized to the measured guest label at large font scales (no truncation, no slack).
            width: 208,
            height: 36,
            x: 102,
            y: 38,
            render: () => (
              <Surface
                color={refColors.mintChip}
                contentColor={refColors.ink}
                shape={Shape.Pill({})}
                modifiers={[fillMaxSize(), semantics({ contentDescription: t('offers.guest.browsing') })]}
              >
                <Row
                  modifiers={[fillMaxSize(), padding(16, 0, 16, 0)]}
                  verticalAlignment="center"
                  horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}
                >
                  <Icon source={m3eAndroidIconSource('person_off')} />
                  <M3eText size={13} bold maxLines={1}>
                    {t('offers.guest.browsing')}
                  </M3eText>
                </Row>
              </Surface>
            ),
          } satisfies M3eFrameExtra,
        ]
      : []),
    {
      id: 'of_map:list-band',
      width: 380,
      // The band ends above the floating footer (the frame reserves only
      // the navigation bar, the footer adds the system inset), so the last
      // row and the scroll-edge chevron are never drawn under it.
      height: 383 - insets.bottom,
      x: 16,
      y: 429,
      render: () => (
        <Box
          modifiers={[
            fillMaxSize(),
            onGloballyPositioned((layout) => {
              listViewport.current = layout;
              syncListEdges();
            }),
          ]}
        >
          <Column
            modifiers={[
              verticalScroll(),
              padding(0, 0, 0, LIST_BOTTOM_PADDING),
              onGloballyPositioned((layout) => {
                listContent.current = layout;
                syncListEdges();
              }),
            ]}
          >
            {offers.map((offer, index) => (
              <Box key={offer.offerId} modifiers={[padding(0, 0, 0, M3E_SPACE.sm)]}>
                <OfferMapCard
                  offer={offer}
                  index={index}
                  palette={surfacePalette}
                  t={t}
                  onPress={() => onOpenDetail(offer)}
                  trailingIcon="directions"
                  trailingLabel={t('offers.action.directions')}
                  onTrailing={() => onDirections(offer)}
                />
              </Box>
            ))}
          </Column>
          {listEdges.above ? <ListEdgeIndicator direction="up" palette={surfacePalette} /> : null}
          {listEdges.below ? <ListEdgeIndicator direction="down" palette={surfacePalette} /> : null}
        </Box>
      ),
    },
  ];

  return (
    // A held press pulled down refreshes the result set; the map and the offer
    // band keep their own scroll and drag because a normal drag fails this pan
    // before the hold elapses (APP.SHELL.001-R46).
    <GestureDetector gesture={createOfferRefreshGesture(onRefresh, reduceMotion ? undefined : refreshStretch)}>
      <Animated.View style={[{ flex: 1 }, refreshStyle]} testID="m3e-offers-map">
        <RNImage
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          source={{ uri: mapBackdropUriFor(palette.mode) }}
          resizeMode="stretch"
          style={referenceBackdropStyle}
        />
        <M3eFrame
          bindings={bindings}
          canvasBackground="transparent"
          extras={extras}
          frameId="of_map"
          palette={surfacePalette}
          footer="native"
        />
        {/* The guaranteed top-middle pull zone (APP.SHELL.001-R48): the map
            surface and the offer band take their own drags, so this strip
            sits above them where a pull-down naturally starts. */}
        <GestureDetector gesture={createOfferRefreshGesture(onRefresh, reduceMotion ? undefined : refreshStretch)}>
          <View pointerEvents="box-only" style={refreshZoneStyle(viewport)} testID="m3e-offers-map-refresh-zone" />
        </GestureDetector>
      </Animated.View>
    </GestureDetector>
  );
}