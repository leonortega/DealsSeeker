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
import { View } from 'react-native';
import { BusinessMarkerDto, GeoPoint, OfferItemDto, type MainTab } from '../api/types';
import { type HelpTopic } from '../components/HelpSheet';
import type { Palette } from '../utils/theme';
import { shorten } from '../utils/format';
import { M3eFrame, type M3eFrameExtra } from './frame.android';
import { Column, M3eListItem, verticalScroll } from './kit.android';
import { offersStateSwitchExtra } from './offersStateSwitch';
import {
  LIST_ROW_SLOTS,
  offerIcon,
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

  // A list longer than the designed rows scrolls inside the same area, so no
  // offer is hidden (APP.M3E.001 edge cases).
  const listOverflows = offers.length > LIST_ROW_SLOTS;
  const extras: M3eFrameExtra[] = listOverflows
    ? [
        {
          id: 'of_map:list-band',
          width: 380,
          height: 258,
          x: 16,
          y: 394,
          render: () => (
            <Column modifiers={[verticalScroll()]}>
              {offers.map((offer, index) => (
                <M3eListItem
                  key={offer.offerId}
                  title={shorten(offer.description, 60)}
                  supporting={offerSupporting(offer)}
                  icon={offerIcon(offer)}
                  trailingIcon="directions"
                  trailingLabel={t('offers.action.directions')}
                  onClick={() => onOpenDetail(offer)}
                  onTrailingClick={() => onDirections(offer)}
                  testID={`m3e-offers-map-row-${index}`}
                />
              ))}
            </Column>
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