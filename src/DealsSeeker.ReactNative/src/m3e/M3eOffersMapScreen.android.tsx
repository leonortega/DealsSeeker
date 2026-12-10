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
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Shape } from '@expo/ui/jetpack-compose';
import { align, onGloballyPositioned, rotate } from '@expo/ui/jetpack-compose/modifiers';
import { BusinessMarkerDto, GeoPoint, OfferItemDto, type MainTab } from '../api/types';
import { type HelpTopic } from '../components/HelpSheet';
import type { Palette } from '../utils/theme';
import { shorten } from '../utils/format';
import { M3eFrame, type M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  Icon,
  M3eListItem,
  Surface,
  fillMaxSize,
  padding,
  size,
  testIdModifier,
  verticalScroll,
} from './kit.android';
import { m3eAndroidIconSource } from './m3eAndroidIcons.android';
import { offersStateSwitchExtra } from './offersStateSwitch';
import {
  LIST_ROW_SLOTS,
  offerSupporting,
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

/** A small bar at the list edge that says more offers continue in that direction (OFFERS.MAP.001-R24). */
function ListEdgeIndicator({ direction, palette }: { direction: 'up' | 'down'; palette: Palette }) {
  return (
    <Surface
      color={palette.card}
      contentColor={palette.ink}
      shape={Shape.Pill({})}
      modifiers={[
        align(direction === 'up' ? 'topCenter' : 'bottomCenter'),
        size(56, 22),
        testIdModifier(`of_map:list-${direction}`),
      ]}
    >
      <Box
        contentAlignment="center"
        modifiers={[fillMaxSize(), ...(direction === 'up' ? [rotate(180)] : [])]}
      >
        <Icon source={m3eAndroidIconSource('expand_more')} />
      </Box>
    </Surface>
  );
}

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
  loading: boolean;
  stateKind?: M3eOffersMapStateKind;
  locationUnavailable?: boolean;
  notice?: M3eOffersMapNotice;
  onDirections: (offer: OfferItemDto) => void;
  onSelectMarker: (marker: BusinessMarkerDto) => void;
  onOpenDetail: (offer: OfferItemDto) => void;
  onCreate: () => void;
  onOpenSearch: () => void;
  onOpenFeed: () => void;
  onOpenHelp: (topic?: HelpTopic) => void;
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
  loading,
  stateKind = 'none',
  locationUnavailable = false,
  notice,
  onDirections,
  onSelectMarker,
  onOpenDetail,
  onCreate,
  onOpenSearch,
  onOpenFeed,
  onOpenHelp,
  onToggleFavoritesOnly,
  onNavigate,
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

  const state = offersMapStateFrame({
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
    radiusMeters,
    stateKind,
    t,
    loading,
  });

  if (state) {
    // The loading frames draw the switch themselves; every other state keeps it
    // after its own parts (APP.M3E.001-R9).
    const extras =
      state.frameId === 'st_loading_map'
        ? []
        : [offersStateSwitchExtra({ frameId: state.frameId, presentation: 'map', t, onOpenFeed, onOpenMap: () => undefined })];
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
    businesses,
    favoritesOnly,
    notice,
    onDirections,
    onOpenDetail,
    onOpenFeed,
    onOpenHelp,
    onOpenSearch,
    onCreate,
    onToggleFavoritesOnly,
    onSelectMarker,
    offers,
    radiusMeters,
    t,
    userLocation,
  });

  // A list longer than the designed rows scrolls down to the shared footer, so
  // no offer is hidden and the floating layers stay reachable above it
  // (APP.M3E.001 edge cases, OFFERS.MAP.001-R23/R24).
  const listOverflows = offers.length > LIST_ROW_SLOTS;
  const extras: M3eFrameExtra[] = listOverflows
    ? [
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
                  <M3eListItem
                    key={offer.offerId}
                    title={shorten(offer.description, 60)}
                    supporting={offerSupporting(offer)}
                    leadingNumber={index + 1}
                    trailingIcon="directions"
                    trailingLabel={t('offers.action.directions')}
                    onClick={() => onOpenDetail(offer)}
                    onTrailingClick={() => onDirections(offer)}
                    testID={`m3e-offers-map-row-${index}`}
                  />
                ))}
              </Column>
              {listEdges.above ? <ListEdgeIndicator direction="up" palette={palette} /> : null}
              {listEdges.below ? <ListEdgeIndicator direction="down" palette={palette} /> : null}
            </Box>
          ),
        },
      ]
    : [];

  return (
    <View style={{ flex: 1 }} testID="m3e-offers-map">
      <M3eFrame bindings={bindings} extras={extras} frameId="of_map" palette={palette} footer="native" />
    </View>
  );
}