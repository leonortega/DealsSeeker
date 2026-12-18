/**
 * APP.M3E.001 `of_map`: the mapping between the approved map frame and the real
 * Offers data. Pure, so the frame wiring can be checked without Compose or a
 * device (the `searchBindings`/`accountBindings` pattern).
 */
import { Shape } from '@expo/ui/jetpack-compose';
import { clickable } from '@expo/ui/jetpack-compose/modifiers';
import { View } from 'react-native';
import { BusinessMarkerDto, GeoPoint, OfferItemDto, type MainTab } from '../api/types';
import {
  MAX_COVERAGE_DISTANCE_METERS,
  formatCoverageDistance,
} from '../components/CoverageDistanceControl';
import { type HelpTopic } from '../components/HelpSheet';
import { NativeMapPreview } from '../components/NativeMapPreview';
import type { M3eFrameBinding } from '../m3e/frame.android';
import {
  Box,
  CreateAction,
  Icon,
  M3ePill,
  ModeSwitch,
  M3eText,
  Row,
  Surface,
  fillMaxSize,
  padding,
  testIdModifier,
} from '../m3e/kit.android';
import { m3eAndroidIconSource } from '../m3e/m3eAndroidIcons.android';
import { referenceColorsForMode, type ReferenceMode } from '../m3e/referenceDesign';
import { formatDistanceMeters } from '../utils/format';
import { withAlpha } from '../utils/theme';

/** The designed list rows; the app draws the offer cards in its own scrolling band. */
export const LIST_ROW_SLOTS = 3;

export const OFFERS_MAP_NAV: Array<{
  icon: 'explore' | 'favorite' | 'search' | 'chat' | 'person';
  labelKey: string;
  tab: MainTab;
}> = [
  { icon: 'explore', labelKey: 'nav.offers', tab: 'offers' },
  { icon: 'favorite', labelKey: 'nav.favorites.short', tab: 'favorites' },
  { icon: 'search', labelKey: 'nav.search', tab: 'search' },
  { icon: 'chat', labelKey: 'nav.suggestions.short', tab: 'suggestions' },
  { icon: 'person', labelKey: 'nav.account.short', tab: 'account' },
];

export function offersMapNavBinding(
  t: (key: string) => string,
  onNavigate: (tab: MainTab) => void
): M3eFrameBinding {
  return {
    selected: 0,
    tabs: OFFERS_MAP_NAV.map((item) => ({ icon: item.icon, label: t(item.labelKey) })),
    onSelect: (selectedIndex) => onNavigate(OFFERS_MAP_NAV[selectedIndex]?.tab ?? 'offers'),
  };
}

export type OffersMapStateKind = 'none' | 'empty' | 'offline' | 'search-error' | 'no-results-filtered';

export interface OffersMapStateArgs {
  /** Appearance of the host view, so the segmented track and placeholders resolve dark colors. */
  mode?: ReferenceMode;
  locationUnavailable: boolean;
  stateKind: OffersMapStateKind;
  loading: boolean;
  /** Offers in the current result set; none means the designed empty frame. */
  offerCount: number;
  /** Current favorites-only filter, so the loading pills match the loaded ones. */
  favoritesOnly?: boolean;
  radiusMeters: number;
  t: (key: string) => string;
  onNavigate: (tab: MainTab) => void;
  onOpenFeed: () => void;
  onRetry: () => void;
  onRetryLocation: () => void;
  onClearFilters: () => void;
  onWidenSearch: () => void;
  onOpenHelp: (topic?: HelpTopic) => void;
  onCreate: () => void;
  notice?: { message: string; actionLabel?: string; onAction?: () => void };
}

/** The designed state snackbar: the view's transient status, hidden with no notice. */
function stateNotice(args: OffersMapStateArgs): M3eFrameBinding {
  return args.notice
    ? {
        label: args.notice.message,
        supporting: args.notice.actionLabel,
        onPress: args.notice.onAction,
      }
    : { hidden: true };
}

/** The list-area skeleton card of the loading map, at a designed offer row slot (APP.M3E.001-R4/R14). */
function skeletonRow(
  testID: string,
  refColors: ReturnType<typeof referenceColorsForMode>
): M3eFrameBinding {
  return {
    render: () => (
      <Box modifiers={[fillMaxSize(), padding(0, 0, 0, 8)]}>
        <Surface
          color={withAlpha(refColors.ink, '73')}
          shape={Shape.RoundedCorner({
            cornerRadii: { topStart: 20, topEnd: 20, bottomStart: 20, bottomEnd: 20 },
          })}
          modifiers={[fillMaxSize(), testIdModifier(testID)]}
        />
      </Box>
    ),
  };
}

/** Design frames O9-O14: each state keeps the shared chrome and swaps the body. */
export function offersMapStateFrame(args: OffersMapStateArgs): {
  frameId: string;
  bindings: Record<string, M3eFrameBinding>;
  hero?: { title: string; hints: string[] };
  loading?: boolean;
} | null {
  const refColors = referenceColorsForMode(args.mode ?? 'light');
  const navBinding = offersMapNavBinding(args.t, args.onNavigate);

  if (args.locationUnavailable) {
    return {
      frameId: 'of_no_position',
      hero: { title: args.t('offers.locationUnavailable'), hints: [args.t('offers.locationUnavailableHint')] },
      bindings: {
        'of_no_position:i0_0': navBinding,
        // The frame's own help action opens finding deals first
        // (APP.HELP.CONTEXTUAL.001-R3).
        'of_no_position:i1_0': {
          actionLabel: args.t('common.help'),
          onActionPress: () => args.onOpenHelp('help.find'),
        },
        // The hero heading draws title and hint centered under the illustration (APP.M3E.001-R14).
        'of_no_position:i2_0': { hidden: true },
        'of_no_position:i3_0': { hidden: true },
        'of_no_position:i4_0': { hidden: true },
        'of_no_position:i5_0': { label: args.t('offers.retryLocation'), onPress: args.onRetryLocation },
        'of_no_position:i6_0': stateNotice(args),
      },
    };
  }

  if (args.stateKind === 'offline') {
    return {
      frameId: 'st_offline',
      hero: { title: args.t('offers.offlineTitle'), hints: [args.t('offers.offlineHint')] },
      bindings: {
        'st_offline:i0_0': navBinding,
        'st_offline:i2_0': { hidden: true },
        'st_offline:i3_0': { hidden: true },
        'st_offline:i4_0': { hidden: true },
        'st_offline:i5_0': { label: args.t('offers.retry'), onPress: args.onRetry },
        'st_offline:i6_0': stateNotice(args),
      },
    };
  }

  if (args.stateKind === 'search-error') {
    return {
      frameId: 'st_error',
      hero: { title: args.t('offers.searchFailed'), hints: [args.t('offers.searchFailedHint')] },
      bindings: {
        'st_error:i0_0': navBinding,
        'st_error:i1_0': {
          icon2: 'help',
          actionLabel: args.t('common.help'),
          onActionPress: () => args.onOpenHelp(),
        },
        'st_error:i2_0': { hidden: true },
        'st_error:i3_0': { hidden: true },
        'st_error:i4_0': { hidden: true },
        'st_error:i5_0': { label: args.t('offers.retry'), onPress: args.onRetry },
        'st_error:i6_0': stateNotice(args),
      },
    };
  }

  if (args.stateKind === 'no-results-filtered') {
    return {
      frameId: 'of_no_results',
      hero: { title: args.t('offers.noResults'), hints: [args.t('offers.noResultsHint')] },
      bindings: {
        'of_no_results:i0_0': navBinding,
        'of_no_results:i1_0': {
          icon2: 'help',
          actionLabel: args.t('common.help'),
          onActionPress: () => args.onOpenHelp('help.find'),
        },
        'of_no_results:i2_0': { hidden: true },
        'of_no_results:i3_0': { hidden: true },
        'of_no_results:i4_0': { label: args.t('offers.clearFilters'), onPress: args.onClearFilters },
        'of_no_results:i5_0': { label: args.t('offers.widenSearch'), onPress: args.onWidenSearch },
        'of_no_results:i6_0': stateNotice(args),
      },
    };
  }

  if (args.loading) {
    // Loading reuses the loaded map frame and its real controls at their
    // designed positions (R4): only the map slot is a skeleton placeholder
    // and the list/promoted/snackbar items stay hidden.
    return {
      frameId: 'of_map',
      loading: true,
      bindings: {
        'of_map:i0_0': navBinding,
        'of_map:i1_0': {
          icon2: 'help',
          actionLabel: args.t('common.help'),
          onActionPress: () => args.onOpenHelp(),
        },
        'of_map:i2_0': {
          selected: 1,
          trackColor: refColors.mintSoft,
          tabs: [
            { icon: 'check', label: args.t('offers.mode.feed') },
            { icon: 'location_on', label: args.t('offers.mode.map') },
          ],
          onSelect: (tabIndex) => {
            if (tabIndex === 0) {
              args.onOpenFeed();
            }
          },
          render: () => (
            <ModeSwitch
              selected={1}
              testIDPrefix="m3e-of_map:i2_0"
              feedLabel={args.t('offers.mode.feed')}
              mapLabel={args.t('offers.mode.map')}
              onSelect={(tabIndex) => {
                if (tabIndex === 0) {
                  args.onOpenFeed();
                }
              }}
            />
          ),
        },
        'of_map:i3_0': {
          render: () => (
            <M3ePill
              icon="near_me"
              selectedIcon="near_me_filled"
              label={`${args.t('offers.withinDistance')} ${formatCoverageDistance(args.radiusMeters)}`}
              selected={args.radiusMeters >= MAX_COVERAGE_DISTANCE_METERS}
              testID="m3e-of_map:i3_0"
            />
          ),
        },
        'of_map:i3_1': {
          render: () => (
            <M3ePill
              icon="favorite"
              selectedIcon="favorite_filled"
              label={args.t(args.favoritesOnly ? 'offers.favoritesOnlyActive' : 'offers.favoritesOnly')}
              selected={args.favoritesOnly ?? false}
              testID="m3e-of_map:i3_1"
            />
          ),
        },
        'of_map:i4_0': {
          // The map slot is the skeleton placeholder while results load; it is
          // a plain view so the native map host can wrap it (R4).
          render: () => (
            <View
              style={{ flex: 1, borderRadius: 28, backgroundColor: withAlpha(refColors.ink, '73') }}
              testID="m3e-of_map:loading-map"
            />
          ),
        },
        'of_map:i5_0': { hidden: true },
        'of_map:i6_0': skeletonRow('m3e-of_map:loading-row-0', refColors),
        'of_map:i6_1': skeletonRow('m3e-of_map:loading-row-1', refColors),
        'of_map:i6_2': skeletonRow('m3e-of_map:loading-row-2', refColors),
        'of_map:i7_0': {
          label: args.t('nav.createOffer'),
          onPress: args.onCreate,
          render: () => (
            <CreateAction label={args.t('nav.createOffer')} onCreate={args.onCreate} testID="m3e-of_map:i7_0" />
          ),
        },
        'of_map:i8_0': { hidden: true },
      },
    };
  }

  if (args.stateKind === 'empty' || args.offerCount === 0) {
    return {
      frameId: 'of_empty',
      hero: { title: args.t('offers.emptyTitle'), hints: [args.t('offers.emptyHint')] },
      bindings: {
        'of_empty:i0_0': navBinding,
        // The frame's own help action opens finding deals first (APP.HELP.001-R1).
        'of_empty:i1_0': {
          icon2: 'help',
          actionLabel: args.t('common.help'),
          onActionPress: () => args.onOpenHelp('help.find'),
        },
        'of_empty:i2_0': { hidden: true },
        'of_empty:i3_0': { hidden: true },
        'of_empty:i4_0': { hidden: true },
        'of_empty:i5_0': { label: args.t('offers.createFirstOffer'), onPress: args.onCreate },
        'of_empty:i6_0': { label: args.t('offers.widenSearch'), onPress: args.onWidenSearch },
      },
    };
  }

  return null;
}

export function offerSupporting(offer: OfferItemDto) {
  const firstLine = [formatDistanceMeters(offer.distanceMeters), offer.businessName].join(' · ');
  if (offer.tags.length === 0) {
    return firstLine;
  }
  return `${firstLine}\n${offer.tags.map((tag) => `#${tag}`).join(' ')}`;
}

/** The offer a map marker opens: the first offer of that business in display order (OFFERS.MAP.001-R6). */
export function markerOffer(offers: OfferItemDto[], marker: BusinessMarkerDto): OfferItemDto | undefined {
  return offers.find((offer) => offer.businessId === marker.businessId);
}

export interface OffersMapFrameArgs {
  /** Appearance of the host view, so the segmented track resolves dark colors. */
  mode?: ReferenceMode;
  offers: OfferItemDto[];
  userLocation: GeoPoint | null;
  businesses: BusinessMarkerDto[];
  radiusMeters: number;
  favoritesOnly: boolean;
  t: (key: string) => string;
  notice?: { message: string; actionLabel?: string; onAction?: () => void };
  onCycleDistance: () => void;
  onToggleFavoritesOnly: () => void;
  onOpenFeed: () => void;
  onOpenHelp: (topic?: HelpTopic) => void;
  onOpenDetail: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onCreate: () => void;
  onSelectMarker: (marker: BusinessMarkerDto) => void;
}

export function offersMapFrameBindings(args: OffersMapFrameArgs): Record<string, M3eFrameBinding> {
  const refColors = referenceColorsForMode(args.mode ?? 'light');
  const promotedBusinessIds = args.offers.filter((offer) => offer.isPromoted).map((offer) => offer.businessId);
  const bindings: Record<string, M3eFrameBinding> = {
    // APP.HELP.001-R1: the header help control the frame does not depict
    // (APP.M3E.001-R9), offered in the app bar's action slot.
    'of_map:i1_0': {
      icon2: 'help',
      actionLabel: args.t('common.help'),
      onActionPress: () => args.onOpenHelp(),
    },
    'of_map:i2_0': {
      selected: 1,
      trackColor: refColors.mintSoft,
      tabs: [
        { icon: 'check', label: args.t('offers.mode.feed') },
        { icon: 'location_on', label: args.t('offers.mode.map') },
      ],
      onSelect: (tabIndex) => {
        if (tabIndex === 0) {
          args.onOpenFeed();
        }
      },
      render: () => (
        <ModeSwitch
          selected={1}
          testIDPrefix="m3e-of_map:i2_0"
          feedLabel={args.t('offers.mode.feed')}
          mapLabel={args.t('offers.mode.map')}
          onSelect={(tabIndex) => {
            if (tabIndex === 0) {
              args.onOpenFeed();
            }
          }}
        />
      ),
    },
    'of_map:i3_0': {
      render: () => (
        <M3ePill
          icon="near_me"
          selectedIcon="near_me_filled"
          label={`${args.t('offers.withinDistance')} ${formatCoverageDistance(args.radiusMeters)}`}
          selected={args.radiusMeters >= MAX_COVERAGE_DISTANCE_METERS}
          onClick={args.onCycleDistance}
          testID="m3e-of_map:i3_0"
        />
      ),
    },
    'of_map:i3_1': {
      render: () => (
        <M3ePill
          icon="favorite"
          selectedIcon="favorite_filled"
          label={args.t(args.favoritesOnly ? 'offers.favoritesOnlyActive' : 'offers.favoritesOnly')}
          selected={args.favoritesOnly}
          onClick={args.onToggleFavoritesOnly}
          testID="m3e-of_map:i3_1"
        />
      ),
    },
    // The native map renderer of OFFERS.MAP.001-R4 lives at the designed slot,
    // clipped to the rounded map card.
    'of_map:i4_0': args.userLocation
      ? {
          render: () => (
            <View style={{ flex: 1, borderRadius: 28, overflow: 'hidden' }}>
              <NativeMapPreview
                businesses={args.businesses}
                center={args.userLocation as GeoPoint}
                onSelectMarker={args.onSelectMarker}
                promotedBusinessIds={promotedBusinessIds}
                radiusMeters={args.radiusMeters}
                showCoverage
                showUserMarker
              />
            </View>
          ),
        }
      : { hidden: true },
    // The promoted label heads the list and appears only while promoted offers
    // exist (OFFERS.FEED.PROMOTED.001).
    'of_map:i5_0': {
      label: args.t('offers.promoted'),
      hidden: !args.offers.some((offer) => offer.isPromoted),
    },
    'of_map:i7_0': {
      label: args.t('nav.createOffer'),
      onPress: args.onCreate,
      render: () => (
        <CreateAction label={args.t('nav.createOffer')} onCreate={args.onCreate} testID="m3e-of_map:i7_0" />
      ),
    },
    'of_map:i8_0': args.notice
      ? {
          label: args.notice.message,
          supporting: args.notice.actionLabel,
          onPress: args.notice.onAction,
        }
      : { hidden: true },
  };

  // The app draws the offer list as cards in its own scrolling band, so the
  // designed rows stay hidden.
  for (let slot = 0; slot < LIST_ROW_SLOTS; slot += 1) {
    bindings[`of_map:i6_${slot}`] = { hidden: true };
  }

  return bindings;
}