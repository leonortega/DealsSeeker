/**
 * APP.M3E.001 D1/D2 (Offers landscape and tablet) for Android.
 *
 * Both frames are presentation variants of the same Offers destination: a short
 * viewport keeps the photo as the page and hides the secondary actions behind one
 * labelled More disclosure; a wide viewport shows the bounded column with the map
 * and the offer cards. The designed navigation rail is the app's own shell chrome,
 * which this app provides with its native footer (APP.PLATFORM.CHROME.001), so the
 * rail is not drawn (APP.M3E.001-R9 keeps the listed parts otherwise unchanged).
 */
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import type { BusinessMarkerDto, OfferAvailabilityVoteType, OfferItemDto } from '../api/types';
import type { Palette } from '../utils/theme';
import { formatDistanceMeters, shorten } from '../utils/format';
import { NativeMapPreview } from '../components/NativeMapPreview';
import { M3eFrame, type M3eFrameBinding } from './frame.android';
import { Column, M3eCard, M3eExtendedFab, M3eListItem, M3eSheet, M3eTheme, Row } from './kit.android';
import { resolveOffersGridColumns } from '../utils/layout';

const LANDSCAPE_CANVAS = 412;
const TABLET_CANVAS = 800;
/** The designed card row starts under the map. */
const TABLET_CARDS = { x: 244, y: 536, width: 1032, height: 240 };
const CARD_GAP = 12;

export interface M3eOffersAdaptiveProps {
  mode: 'feed' | 'map';
  offers: OfferItemDto[];
  palette: Palette;
  t: (key: string) => string;
  radiusMeters: number;
  favoritesOnly: boolean;
  onCreate: () => void;
  onSelectOffer: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  onOpenFeed: () => void;
  onOpenMap: () => void;
  onOpenSearch: () => void;
  onToggleFavoritesOnly: () => void;
  onOpenHelp: () => void;
}

/** D1: the offer photo is the page; Directions and More stay on the short viewport. */
export function M3eOffersLandscape(props: M3eOffersAdaptiveProps) {
  const { mode, offers, palette, t } = props;
  const viewport = useWindowDimensions();
  const offer = offers[0];
  const [moreOpen, setMoreOpen] = useState(false);

  const bindings: Record<string, M3eFrameBinding> = {
    'adp_landscape:i0_0': {
      hidden: !offer,
      imageUri: offer?.imageUrl ?? null,
      label: offer ? shorten(offer.description, 90) : t('offers.emptyTitle'),
    },
    'adp_landscape:i2_0': {
      label: t('nav.offers'),
      icon2: 'help',
      actionLabel: t('help.heading'),
      onActionPress: props.onOpenHelp,
    },
    'adp_landscape:i3_0': {
      tabs: [{ label: t('offers.mode.feed') }, { label: t('offers.mode.map') }],
      selected: mode === 'map' ? 1 : 0,
      onSelect: (index) => (index === 1 ? props.onOpenMap() : props.onOpenFeed()),
    },
    'adp_landscape:i4_0': { label: offer ? shorten(offer.description, 60) : '' },
    'adp_landscape:i5_0': {
      label: t('offers.action.directions'),
      disabled: !offer,
      onPress: () => offer && props.onDirections(offer),
    },
    'adp_landscape:i5_1': {
      label: t('offers.action.more'),
      disabled: !offer,
      onPress: () => setMoreOpen(true),
    },
  };

  return (
    <View style={styles.host} testID="m3e-adp_landscape">
      <M3eFrame
        bindings={bindings}
        extras={[
          // The adaptive frames draw no create action of their own; the required
          // one stays available after the listed parts (APP.M3E.001-R9,
          // OFFERS.NAV.ADD.001-R3).
          {
            id: 'adp_landscape:create',
            x: 736,
            y: 264,
            width: 140,
            height: 56,
            render: () => (
              <M3eExtendedFab icon="add" label={t('nav.createOffer')} onClick={props.onCreate} testID="m3e-adp_landscape-create" />
            ),
          },
        ]}
        footer="native"
        frameId="adp_landscape"
        height={viewport.height}
        palette={palette}
      />
      {moreOpen ? (
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <M3eTheme palette={palette}>
            <M3eSheet onDismiss={() => setMoreOpen(false)} skipPartiallyExpanded visible>
              <M3eListItem
                icon="favorite"
                onClick={() => offer && props.onFavorite(offer)}
                title={t('offers.action.favorite')}
              />
              <M3eListItem
                icon="thumb_up"
                onClick={() => offer && props.onVote(offer, 1)}
                title={t('offers.action.available')}
              />
              <M3eListItem
                icon="thumb_down"
                onClick={() => offer && props.onVote(offer, 2)}
                title={t('offers.action.unavailable')}
              />
              <M3eListItem
                icon="chat"
                onClick={() => offer && props.onComments(offer)}
                title={t('offers.action.comments')}
              />
              <M3eListItem
                icon="report"
                onClick={() => offer && props.onReport(offer)}
                title={t('offers.action.report')}
              />
            </M3eSheet>
          </M3eTheme>
        </View>
      ) : null}
    </View>
  );
}

/** D2: bounded column with the map and the offer cards, then the wide details. */
export function M3eOffersTablet(props: M3eOffersAdaptiveProps) {
  const { mode, offers, palette, t } = props;
  const viewport = useWindowDimensions();
  const markers: BusinessMarkerDto[] = offers.map((offer) => ({
    businessId: offer.businessId,
    distanceMeters: offer.distanceMeters,
    location: offer.location,
    name: offer.businessName,
  }));
  const center = offers[0]?.location;

  const bindings: Record<string, M3eFrameBinding> = {
    // The shell owns navigation; its rail part is not drawn.
    'adp_tablet:i0_0': { hidden: true },
    'adp_tablet:i1_0': {
      label: t('nav.offers'),
      icon2: 'help',
      actionLabel: t('help.heading'),
      onActionPress: props.onOpenHelp,
    },
    'adp_tablet:i2_0': {
      tabs: [{ label: t('offers.mode.feed') }, { label: t('offers.mode.map') }],
      selected: mode === 'map' ? 1 : 0,
      onSelect: (index) => (index === 1 ? props.onOpenMap() : props.onOpenFeed()),
    },
    'adp_tablet:i3_0': {
      label: formatDistanceMeters(props.radiusMeters),
      icon: 'near_me',
      onPress: props.onOpenSearch,
    },
    'adp_tablet:i3_1': {
      label: t('offers.favoritesOnlyChip'),
      icon: 'favorite',
      checked: props.favoritesOnly,
      onPress: props.onToggleFavoritesOnly,
    },
    'adp_tablet:i4_0': { label: t('offers.searchPlaceholder'), onPress: props.onOpenSearch },
    'adp_tablet:i5_0': center
      ? {
          render: () => (
            <NativeMapPreview
              businesses={markers}
              center={center}
              radiusMeters={props.radiusMeters}
              showCoverage
              showUserMarker
            />
          ),
        }
      : { hidden: true },
    // The designed two-card row becomes the real offer grid (APP.M3E.001-R3).
    'adp_tablet:i6_0': { hidden: true },
    'adp_tablet:i7_0': { hidden: true },
  };

  const columns = resolveOffersGridColumns(TABLET_CARDS.width);
  const cardWidth = Math.floor((TABLET_CARDS.width - CARD_GAP * (columns - 1)) / columns);
  const rows: OfferItemDto[][] = [];
  for (let index = 0; index < offers.length; index += columns) {
    rows.push(offers.slice(index, index + columns));
  }

  return (
    <View style={styles.host} testID="m3e-adp_tablet">
      <M3eFrame
        bindings={bindings}
        contentHeight={TABLET_CANVAS}
        extras={[
          {
            id: 'adp_tablet:cards',
            ...TABLET_CARDS,
            render: () => (
              <Column verticalArrangement={{ spacedBy: CARD_GAP }}>
                {rows.map((row) => (
                  <Row horizontalArrangement={{ spacedBy: CARD_GAP }} key={row[0].offerId}>
                    {row.map((offer) => (
                      <M3eCard
                        key={offer.offerId}
                        imageUri={offer.imageUrl}
                        onClick={() => props.onSelectOffer(offer)}
                        supporting={offer.businessName}
                        title={shorten(offer.description, 48)}
                        width={cardWidth}
                      />
                    ))}
                  </Row>
                ))}
              </Column>
            ),
          },
          // The wide frame draws no create action of its own; keep the required
          // one available (APP.M3E.001-R9, OFFERS.NAV.ADD.001-R3).
          {
            id: 'adp_tablet:create',
            x: 1084,
            y: 640,
            width: 180,
            height: 56,
            render: () => (
              <M3eExtendedFab icon="add" label={t('nav.createOffer')} onClick={props.onCreate} testID="m3e-adp_tablet-create" />
            ),
          },
        ]}
        footer="native"
        frameId="adp_tablet"
        height={viewport.height}
        palette={palette}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
});
