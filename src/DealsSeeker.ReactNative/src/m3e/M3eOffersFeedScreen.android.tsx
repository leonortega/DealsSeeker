/**
 * APP.M3E.001 `of_feed` / O1 · Feed (immersive) for Android.
 *
 * The frame comes straight from design.json; this screen only binds the real
 * offer data and the existing Offers actions to the designed items.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Modal, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { motion } from '../theme';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { clickable } from '@expo/ui/jetpack-compose/modifiers';
import { RNHostView, Shape } from '@expo/ui/jetpack-compose';
import { OfferAvailabilityVoteType, OfferItemDto, type MainTab } from '../api/types';
import {
  MAX_COVERAGE_DISTANCE_METERS,
  formatCoverageDistance,
} from '../components/CoverageDistanceControl';
import { type HelpTopic } from '../components/HelpSheet';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import {
  immersiveDot,
  immersiveInk,
  immersivePhotoNav,
  immersiveTextSurface,
  resolveRouteChrome,
  withAlpha,
  type Palette,
} from '../utils/theme';
import { formatDistanceMeters, shorten } from '../utils/format';
import { M3eFrame, m3eDesign, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  CreateAction,
  Icon,
  Image,
  M3eButton,
  M3ePill,
  M3ePromotedPill,
  ModeSwitch,
  M3eSnackbar,
  M3eText,
  M3E_SHAPE,
  M3E_SPACE,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  offset,
  padding,
  semantics,
  size,
  testIdModifier,
  verticalScroll,
  width,
} from './kit.android';
import { offersStateSwitchExtra } from './offersStateSwitch';
import { createOfferRefreshGesture, refreshZoneStyle } from './offerRefreshGesture';
import { OfferPhotoTransition } from './OfferPhotoTransition';
import { stateHeroExtras, type StateHeroHeading } from './stateHero';
import { referenceColorsForMode, referencePalette } from './referenceDesign';
import { m3eAndroidIconSource } from './m3eAndroidIcons.android';
import { M3eOffersLandscape, M3eOffersTablet } from './M3eOffersAdaptive.android';
import { resolveOffersAdaptiveFrame } from '../screens/adaptiveFrames';

export interface M3eOffersFeedNotice {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** The Offers view states that have their own approved frame (APP.M3E.001). */
export type M3eOffersStateKind = 'none' | 'empty' | 'offline' | 'search-error' | 'no-results-filtered';

export interface M3eOffersFeedScreenProps {
  offers: OfferItemDto[];
  palette: Palette;
  t: (key: string) => string;
  radiusMeters: number;
  favoritesOnly: boolean;
  loading: boolean;
  /** Guest session: the standard feed shows the guest mark; contributions prompt sign-in (OFFERS.GUEST.001-R8/R14). */
  isGuest?: boolean;
  stateKind?: M3eOffersStateKind;
  locationUnavailable?: boolean;
  notice?: M3eOffersFeedNotice;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, voteType: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  onOpenDetail: (offer: OfferItemDto) => void;
  onCreate: () => void;
  onOpenSearch: () => void;
  onCycleDistance: () => void;
  onOpenMap: () => void;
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

const TOUCH_SLOP = 8;

const NAV: Array<{ icon: 'explore' | 'favorite' | 'search' | 'chat' | 'person'; labelKey: string; tab: MainTab }> = [
  { icon: 'explore', labelKey: 'nav.offers', tab: 'offers' },
  { icon: 'favorite', labelKey: 'nav.favorites.short', tab: 'favorites' },
  { icon: 'search', labelKey: 'nav.search', tab: 'search' },
  { icon: 'chat', labelKey: 'nav.suggestions.short', tab: 'suggestions' },
  { icon: 'person', labelKey: 'nav.account.short', tab: 'account' },
];

/**
 * The two-finger-held photo is the page alone (OFFERS.FEED.IMMERSIVE.001-R63): every designed
 * part of `of_feed` is hidden except the image, so no default label, rail control
 * or snackbar leaks in. Derived from the design so a new part is hidden too.
 */
function cleanPhotoBindings(imageUri: string | null, label: string): Record<string, M3eFrameBinding> {
  const bindings: Record<string, M3eFrameBinding> = {};
  for (const group of m3eDesign.groups) {
    if (!group.id.startsWith('of_feed:')) {
      continue;
    }
    for (const item of group.items) {
      bindings[item.id] =
        item.id === 'of_feed:i0_0' ? { imageUri, label, bleedToEdge: true } : { hidden: true };
    }
  }
  return bindings;
}

/**
 * An availability counter over the photo: the number keeps the same grey
 * translucent surface as the text overlay, so it stays readable on any image
 * (OFFERS.FEED.IMMERSIVE.001).
 */
function availabilityBadge(count: number, testID: string): ReactNode {
  return (
    <Box contentAlignment="center" modifiers={[width(48)]}>
      <Surface color={immersiveTextSurface} shape={Shape.Pill({})}>
        <Box contentAlignment="center" modifiers={[padding(6, 1, 6, 1)]}>
          <M3eText bold color={immersiveInk} size={12} testID={testID}>
            {String(count)}
          </M3eText>
        </Box>
      </Surface>
    </Box>
  );
}

export function M3eOffersFeedScreen({
  offers,
  palette,
  t,
  radiusMeters,
  favoritesOnly,
  loading,
  isGuest = false,
  stateKind = 'none',
  locationUnavailable = false,
  notice,
  onFavorite,
  onVote,
  onReport,
  onDirections,
  onComments,
  onOpenDetail,
  onCreate,
  onOpenSearch,
  onCycleDistance,
  onOpenMap,
  onOpenHelp,
  onToggleFavoritesOnly,
  onNavigate,
  onRefresh,
  onRetry,
  onRetryLocation,
  onClearFilters,
  onWidenSearch,
}: M3eOffersFeedScreenProps) {
  const reduceMotion = useReduceMotion();
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  // Travel direction of a photo change, so the old photo leaves the way the
  // gallery moved (next: to the left, previous: to the right).
  const [photoDirection, setPhotoDirection] = useState<1 | -1>(1);
  // The lower-left text overlay: two lines until `more` reveals everything
  // (OFFERS.FEED.IMMERSIVE.001-R10/R39).
  const [textExpanded, setTextExpanded] = useState(false);
  // Pressing with two fingers clears the page down to the image; lifting
  // either finger restores it (OFFERS.FEED.IMMERSIVE.001-R63).
  const [cleanPhoto, setCleanPhoto] = useState(false);
  // `st_reported`'s designed undo control: reports are irreversible, so the
  // control answers with a status instead of a reversal (OFFERS.ACTION.UNDO.001-R12).
  const [reportUndoUnavailable, setReportUndoUnavailable] = useState(false);
  const viewport = useWindowDimensions();
  // The held pull-down stretches the presented surface elastically behind the
  // finger (APP.SHELL.001-R48); reduced motion keeps the surface at rest.
  const refreshStretch = useSharedValue(0);
  const refreshStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: refreshStretch.value }],
  }));

  const currentOfferId = offers[Math.min(index, Math.max(0, offers.length - 1))]?.offerId;
  useEffect(() => {
    // A new feed page starts collapsed again.
    setTextExpanded(false);
  }, [currentOfferId]);

  const navBinding: M3eFrameBinding = {
    selected: 0,
    tabs: NAV.map((item) => ({ icon: item.icon, label: t(item.labelKey) })),
    onSelect: (selectedIndex) => onNavigate(NAV[selectedIndex]?.tab ?? 'offers'),
  };

  // The loaded header controls, shared with the loading presentation so the
  // switch and pills never move or change shape when offers arrive (R4).
  const helpBinding: M3eFrameBinding = {
    icon2: 'help',
    actionLabel: t('common.help'),
    onActionPress: () => onOpenHelp(),
  };
  const feedTabsBinding: M3eFrameBinding = {
    selected: 0,
    tabs: [
      { icon: 'check', label: t('offers.mode.feed') },
      { icon: 'location_on', label: t('offers.mode.map') },
    ],
    onSelect: (tabIndex) => {
      if (tabIndex === 1) {
        onOpenMap();
      }
    },
    render: () => (
      <ModeSwitch
        selected={0}
        testIDPrefix="m3e-of_feed:i3_0"
        feedLabel={t('offers.mode.feed')}
        mapLabel={t('offers.mode.map')}
        onSelect={(tabIndex) => {
          if (tabIndex === 1) {
            onOpenMap();
          }
        }}
      />
    ),
  };
  const distancePillBinding = (interactive: boolean): M3eFrameBinding => ({
    render: () => (
      <M3ePill
        icon="near_me"
        selectedIcon="near_me_filled"
        label={`${t('offers.withinDistance')} ${formatCoverageDistance(radiusMeters)}`}
        selected={radiusMeters >= MAX_COVERAGE_DISTANCE_METERS}
        {...(interactive ? { onClick: onCycleDistance } : {})}
        testID="m3e-of_feed:i4_0"
      />
    ),
  });
  const favoritesPillBinding = (interactive: boolean): M3eFrameBinding => ({
    render: () => (
      <M3ePill
        icon="favorite"
        selectedIcon="favorite_filled"
        label={t(favoritesOnly ? 'offers.favoritesOnlyActive' : 'offers.favoritesOnly')}
        selected={favoritesOnly}
        {...(interactive ? { onClick: onToggleFavoritesOnly } : {})}
        testID="m3e-of_feed:i4_1"
      />
    ),
  });

  // The loading presentation previews the offer content in the same gray
  // skeleton role the design uses (`st_loading_immersive` is the reference):
  // the photo, the action-rail controls and the three description lines.
  const skeletonColor = withAlpha(palette.ink, '73');
  const skeletonBlock = (w: number, h: number, radius: number, testID?: string) => (
    <Surface
      color={skeletonColor}
      shape={Shape.RoundedCorner({
        cornerRadii: { topStart: radius, topEnd: radius, bottomStart: radius, bottomEnd: radius },
      })}
      modifiers={[size(w, h), ...(testID ? [testIdModifier(testID)] : [])]}
    />
  );
  const skeletonCircle = (diameter: number) => (
    <Surface color={skeletonColor} shape={Shape.Circle({ radius: 1 })} modifiers={[size(diameter, diameter)]} />
  );

  // Design frames O9-O14: each state keeps the shared chrome and swaps the body.
  // Their designed snackbar carries the view's transient status and stays hidden
  // while no notice stands (APP.M3E.001).
  function stateNotice(): M3eFrameBinding {
    return notice
      ? { label: notice.message, supporting: notice.actionLabel, onPress: notice.onAction }
      : { hidden: true };
  }
  function stateFrame(): { frameId: string; bindings: Record<string, M3eFrameBinding>; hero?: StateHeroHeading; loading?: boolean } | null {
    if (locationUnavailable) {
      return {
        frameId: 'of_no_position',
        hero: { title: t('offers.locationUnavailable'), hints: [t('offers.locationUnavailableHint')] },
        bindings: {
          'of_no_position:i0_0': navBinding,
          // The frame's own help action opens finding deals first
          // (APP.HELP.CONTEXTUAL.001-R3).
          'of_no_position:i1_0': { actionLabel: t('common.help'), onActionPress: () => onOpenHelp('help.find') },
          // The hero heading draws title and hint centered under the illustration (R14).
          'of_no_position:i2_0': { hidden: true },
          'of_no_position:i3_0': { hidden: true },
          'of_no_position:i4_0': { hidden: true },
          'of_no_position:i5_0': { label: t('offers.retryLocation'), onPress: onRetryLocation },
          'of_no_position:i6_0': stateNotice(),
        },
      };
    }

    if (stateKind === 'offline') {
      return {
        frameId: 'st_offline',
        hero: { title: t('offers.offlineTitle'), hints: [t('offers.offlineHint')] },
        bindings: {
          'st_offline:i0_0': navBinding,
          'st_offline:i2_0': { hidden: true },
          'st_offline:i3_0': { hidden: true },
          'st_offline:i4_0': { hidden: true },
          'st_offline:i5_0': { label: t('offers.retry'), onPress: onRetry },
          'st_offline:i6_0': stateNotice(),
        },
      };
    }

    if (stateKind === 'search-error') {
      return {
        frameId: 'st_error',
        hero: { title: t('offers.searchFailed'), hints: [t('offers.searchFailedHint')] },
        bindings: {
          'st_error:i0_0': navBinding,
          'st_error:i1_0': { icon2: 'help', actionLabel: t('common.help'), onActionPress: () => onOpenHelp() },
          'st_error:i2_0': { hidden: true },
          'st_error:i3_0': { hidden: true },
          'st_error:i4_0': { hidden: true },
          'st_error:i5_0': { label: t('offers.retry'), onPress: onRetry },
          'st_error:i6_0': stateNotice(),
        },
      };
    }

    if (stateKind === 'no-results-filtered') {
      return {
        frameId: 'of_no_results',
        hero: { title: t('offers.noResults'), hints: [t('offers.noResultsHint')] },
        bindings: {
          'of_no_results:i0_0': navBinding,
          'of_no_results:i1_0': { icon2: 'help', actionLabel: t('common.help'), onActionPress: () => onOpenHelp('help.find') },
          'of_no_results:i2_0': { hidden: true },
          'of_no_results:i3_0': { hidden: true },
          'of_no_results:i4_0': { label: t('offers.clearFilters'), onPress: onClearFilters },
          'of_no_results:i5_0': { label: t('offers.widenSearch'), onPress: onWidenSearch },
          'of_no_results:i6_0': stateNotice(),
        },
      };
    }

    if (loading) {
      // Loading reuses the loaded feed frame and its real controls at their
      // designed positions (R4): only the photo area is a skeleton and the
      // offer-dependent rail, overlay and dots stay hidden.
      return {
        frameId: 'of_feed',
        loading: true,
        bindings: {
          'of_feed:i0_0': {
            // The content area previews the offer photo with the skeleton
            // placeholder role, never a blank band (R14).
            bleedToEdge: true,
            render: () => (
              <Surface
                color={withAlpha(palette.ink, '73')}
                modifiers={[
                  fillMaxSize(),
                  testIdModifier('m3e-feed-loading-photo'),
                  semantics({ contentDescription: t('offers.loading') }),
                ]}
              />
            ),
          },
          'of_feed:i1_0': navBinding,
          'of_feed:i2_0': helpBinding,
          'of_feed:i3_0': feedTabsBinding,
          'of_feed:i4_0': distancePillBinding(false),
          'of_feed:i4_1': favoritesPillBinding(false),
          'of_feed:i5_0': { render: () => skeletonCircle(48) },
          'of_feed:i6_0': { render: () => skeletonCircle(48) },
          'of_feed:i7_0': { render: () => skeletonCircle(48) },
          'of_feed:i8_0': { render: () => skeletonCircle(48) },
          'of_feed:i9_0': { render: () => <Box modifiers={[offset(14, 0)]}>{skeletonBlock(20, 8, 4)}</Box> },
          'of_feed:i10_0': { render: () => skeletonCircle(48) },
          'of_feed:i11_0': { render: () => <Box modifiers={[offset(14, 0)]}>{skeletonBlock(20, 8, 4)}</Box> },
          'of_feed:i12_0': { render: () => skeletonCircle(48) },
          // The promoted chip and the photo dots belong to loaded offer data.
          'of_feed:i13_0': { hidden: true },
          'of_feed:i14_0': { hidden: true },
          'of_feed:i14_1': { hidden: true },
          'of_feed:i14_2': { hidden: true },
          'of_feed:i15_0': { render: () => skeletonBlock(280, 18, 9, 'm3e-feed-loading-line-0') },
          'of_feed:i16_0': { render: () => skeletonBlock(236, 14, 7, 'm3e-feed-loading-line-1') },
          'of_feed:i17_0': { render: () => skeletonBlock(196, 14, 7, 'm3e-feed-loading-line-2') },
          'of_feed:i18_0': { hidden: true },
          'of_feed:i19_0': {
            label: t('nav.createOffer'),
            onPress: onCreate,
            render: () => (
              <CreateAction label={t('nav.createOffer')} onCreate={onCreate} testID="m3e-of_feed:i19_0" />
            ),
          },
          'of_feed:i20_0': { hidden: true },
        },
      };
    }

    if (stateKind === 'empty' || offers.length === 0) {
      return {
        frameId: 'of_empty',
        hero: { title: t('offers.emptyTitle'), hints: [t('offers.emptyHint')] },
        bindings: {
          'of_empty:i0_0': navBinding,
          // The frame's own help action opens finding deals first (APP.HELP.001-R1).
          'of_empty:i1_0': { icon2: 'help', actionLabel: t('common.help'), onActionPress: () => onOpenHelp('help.find') },
          'of_empty:i2_0': { hidden: true },
          'of_empty:i3_0': { hidden: true },
          'of_empty:i4_0': { hidden: true },
          'of_empty:i5_0': { label: t('offers.createFirstOffer'), onPress: onCreate },
          'of_empty:i6_0': { label: t('offers.widenSearch'), onPress: onWidenSearch },
        },
      };
    }

    return null;
  }

  const offer = offers[Math.min(index, Math.max(0, offers.length - 1))];
  // The overlay's first line is the offer title when one stands, falling
  // back to the description for offers saved before titles existed.
  const headline = offer?.title?.trim() || offer?.description || '';
  const hasDistinctTitle = Boolean(offer?.title?.trim()) && headline !== offer.description.trim();
  const images = useMemo(() => {
    if (!offer) {
      return [];
    }
    return (offer.imageUrls?.length ? offer.imageUrls : [offer.imageUrl]).filter(Boolean);
  }, [offer]);
  const photo = images[Math.min(photoIndex, Math.max(0, images.length - 1))];
  const imageUri = useOfferImageUri(photo);

  // Adapt only the normal listing; the required empty, error, loading and
  // no-position states keep their designed frames (APP.M3E.001-R9).
  const adaptiveFrame =
    offers.length > 0 && stateKind === 'none' && !loading && !locationUnavailable
      ? resolveOffersAdaptiveFrame(viewport)
      : null;

  if (adaptiveFrame === 'adp_landscape') {
    return (
      <M3eOffersLandscape
        favoritesOnly={favoritesOnly}
        onCreate={onCreate}
        offers={offers}
        onComments={onComments}
        onDirections={onDirections}
        onFavorite={onFavorite}
        onOpenFeed={() => undefined}
        onOpenHelp={() => onOpenHelp()}
        onOpenMap={onOpenMap}
        onOpenSearch={onOpenSearch}
        onReport={onReport}
        onSelectOffer={onOpenDetail}
        onToggleFavoritesOnly={onToggleFavoritesOnly}
        onVote={onVote}
        palette={palette}
        radiusMeters={radiusMeters}
        t={t}
      />
    );
  }

  if (adaptiveFrame === 'adp_tablet') {
    return (
      <M3eOffersTablet
        favoritesOnly={favoritesOnly}
        onCreate={onCreate}
        offers={offers}
        onComments={onComments}
        onDirections={onDirections}
        onFavorite={onFavorite}
        onOpenFeed={() => undefined}
        onOpenHelp={() => onOpenHelp()}
        onOpenMap={onOpenMap}
        onOpenSearch={onOpenSearch}
        onReport={onReport}
        onSelectOffer={onOpenDetail}
        onToggleFavoritesOnly={onToggleFavoritesOnly}
        onVote={onVote}
        palette={palette}
        radiusMeters={radiusMeters}
        t={t}
      />
    );
  }

  const state = stateFrame();
  if (state) {
    // The loading frames draw the switch themselves; every other state keeps it
    // after its own parts (APP.M3E.001-R9) — except the filtered-empty state,
    // which carries none (OFFERS.MODE.SWITCH.001-R3).
    const stateSwitch = offersStateSwitchExtra({ frameId: state.frameId, presentation: 'feed', t, onOpenFeed: () => undefined, onOpenMap });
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
        testID="m3e-offers-state"
      />
    );
  }

  if (offers.length === 0) {
    return null;
  }

  function move(delta: number) {
    setIndex((previous) => Math.min(offers.length - 1, Math.max(0, previous + delta)));
    setPhotoIndex(0);
    setReportUndoUnavailable(false);
  }

  function movePhoto(delta: number) {
    if (images.length === 0) {
      return;
    }
    setPhotoDirection(delta < 0 ? -1 : 1);
    setPhotoIndex((previous) => (previous + delta + images.length) % images.length);
  }

  const gesture = Gesture.Race(
    // Pressing with two fingers clears the page to the photo alone for as
    // long as both fingers stay down; lifting either one restores it
    // (OFFERS.FEED.IMMERSIVE.001-R63).
    Gesture.LongPress()
      .numberOfPointers(2)
      .minDuration(0)
      .runOnJS(true)
      .onStart(() => setCleanPhoto(true))
      .onFinalize(() => setCleanPhoto(false)),
    // A held press pulled down refreshes the result set; a plain swipe starts
    // moving before the hold elapses, so it keeps paging (APP.SHELL.001-R46).
    createOfferRefreshGesture(onRefresh, reduceMotion ? undefined : refreshStretch).enabled(!textExpanded),
    Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-TOUCH_SLOP, TOUCH_SLOP])
      .activeOffsetY([-TOUCH_SLOP, TOUCH_SLOP])
      // While the text is expanded the page does not change: a vertical drag
      // scrolls the text instead (OFFERS.FEED.IMMERSIVE.001-R10).
      .enabled(!textExpanded)
      .onEnd((event) => {
        if (Math.abs(event.translationX) > Math.abs(event.translationY)) {
          if (Math.abs(event.translationX) > 48) {
            movePhoto(event.translationX < 0 ? 1 : -1);
          }
          return;
        }
        if (event.translationY < -48) {
          move(1);
        } else if (event.translationY > 48) {
          move(-1);
        }
      })
  );

  // The guaranteed top-middle pull zone (APP.SHELL.001-R48): the text overlay
  // and rail controls take their own touches, so this strip sits above the
  // surface where a pull-down naturally starts.
  const refreshZoneGesture = createOfferRefreshGesture(onRefresh, reduceMotion ? undefined : refreshStretch);
  const refreshZone = (
    <GestureDetector gesture={refreshZoneGesture}>
      <View pointerEvents="box-only" style={refreshZoneStyle(viewport)} testID="m3e-offers-feed-refresh-zone" />
    </GestureDetector>
  );

  // APP.M3E.001 `st_reported` (O15 · Reported offer): a reported offer keeps the
  // shared chrome and states the demotion in text (OFFERS.REPORTED.DEMOTION.001-R3/R4).
  // The designed undo control cannot reverse a report (no unreport action exists and
  // OFFERS.ACTION.UNDO.001-R12 forbids an undo for irreversible actions), so it
  // answers with a status instead of a fake reversal.
  if (offer.isReported) {
    const reportedBindings: Record<string, M3eFrameBinding> = {
      'st_reported:i0_0': navBinding,
      'st_reported:i1_0': { icon2: 'help', actionLabel: t('common.help'), onActionPress: () => onOpenHelp() },
      'st_reported:i2_0': { label: t('offers.reported'), checked: true },
      'st_reported:i3_0': {
        label: shorten(offer.description, 60),
        supporting: `${formatDistanceMeters(offer.distanceMeters)} · ${t('offers.reported.lowerInFeed')}`,
        imageUri,
        onPress: () => onOpenDetail(offer),
      },
      'st_reported:i4_0': { label: t('offers.reported.text') },
      'st_reported:i5_0': { label: t('offers.reported.lowerNow') },
      'st_reported:i6_0': { label: t('offers.reported.undo'), onPress: () => setReportUndoUnavailable(true) },
      // The designed snackbar states the demotion; it carries no undo action, and
      // reports are irreversible, so the answer to the undo control stands in for
      // it only after that control is used (OFFERS.ACTION.UNDO.001-R12). The empty
      // supporting value overrides the design's own Undo action.
      'st_reported:i7_0': {
        label: reportUndoUnavailable ? t('offers.reported.undoUnavailable') : t('offers.reported.snackbar'),
        supporting: '',
      },
    };

    // Swiping between offers still works here: the state keeps the feed operable
    // (APP.M3E.001-R9, OFFERS.FEED.IMMERSIVE.001).
    const reportedSwitch = offersStateSwitchExtra({ frameId: 'st_reported', presentation: 'feed', t, onOpenFeed: () => undefined, onOpenMap });
    return (
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ flex: 1 }, refreshStyle]} testID="m3e-offers-reported">
          <M3eFrame bindings={reportedBindings} extras={reportedSwitch ? [reportedSwitch] : []} footer="native" frameId="st_reported" palette={palette} />
          {refreshZone}
        </Animated.View>
      </GestureDetector>
    );
  }

  const bindings: Record<string, M3eFrameBinding> = {
    // The photo itself is inert: a tap opens nothing, and the full-image
    // preview is the two-finger press (OFFERS.FEED.IMMERSIVE.001-R63). A photo
    // change slides the old image out and the new one in, which needs the
    // animated layers hosted from React Native (APP.MOTION.001-R3/R9).
    'of_feed:i0_0': {
      bleedToEdge: true,
      render: () => (
        <RNHostView modifiers={[fillMaxSize()]}>
          <OfferPhotoTransition
            accessibilityLabel={t('offers.offerImage')}
            direction={photoDirection}
            uri={imageUri}
            testID="m3e-feed-photo"
          />
        </RNHostView>
      ),
    },
    'of_feed:i1_0': navBinding,
    // APP.HELP.001-R1: the header help control the frame does not depict
    // (APP.M3E.001-R9), offered in the app bar's action slot.
    'of_feed:i2_0': helpBinding,
    'of_feed:i3_0': feedTabsBinding,
    // The filter row under the Feed/Map switch draws rounded pills that keep
    // their actions (OFFERS.MAP.001-R26 pattern).
    'of_feed:i4_0': distancePillBinding(true),
    'of_feed:i4_1': favoritesPillBinding(true),
    'of_feed:i5_0': {
      icon: 'chat',
      label: t('comments.title'),
      onPress: () => onComments(offer),
    },
    'of_feed:i6_0': {
      icon: 'favorite',
      variant: offer.isFavorite ? 'filled' : 'tonal',
      label: offer.isFavorite ? t('offers.favoriteRemove') : t('offers.action.favorite'),
      onPress: () => onFavorite(offer),
    },
    'of_feed:i7_0': {
      icon: 'directions',
      label: t('offers.action.directions'),
      onPress: () => onDirections(offer),
    },
    'of_feed:i8_0': {
      icon: 'thumb_up',
      label: t('offers.action.available'),
      // One vote per offer: after voting, both availability actions are spent
      // (OFFERS.LIST.ACTIONS.001).
      disabled: offer.hasCurrentUserVoted,
      onPress: () => onVote(offer, 1),
    },
    'of_feed:i9_0': {
      render: () => availabilityBadge(offer.positiveAvailabilityCount, 'm3e-of_feed:i9_0'),
    },
    'of_feed:i10_0': {
      icon: 'thumb_down',
      label: t('offers.action.unavailable'),
      disabled: offer.hasCurrentUserVoted,
      onPress: () => onVote(offer, 2),
    },
    'of_feed:i11_0': {
      render: () => availabilityBadge(offer.negativeAvailabilityCount, 'm3e-of_feed:i11_0'),
    },
    'of_feed:i12_0': {
      icon: 'report',
      label: t('offers.action.report'),
      onPress: () => onReport(offer),
    },
    // The promoted marker is drawn as a red pill extra over the text overlay
    // (below), so the designed chip stays hidden.
    'of_feed:i13_0': { hidden: true },
    // The lower-left text overlay is drawn as one bounded extra (below), so the
    // designed text slots and the more control stay hidden.
    'of_feed:i15_0': { hidden: true },
    'of_feed:i16_0': { hidden: true },
    'of_feed:i17_0': { hidden: true },
    'of_feed:i18_0': { hidden: true },
    'of_feed:i19_0': {
      label: t('nav.createOffer'),
      onPress: onCreate,
      render: () => (
        <CreateAction label={t('nav.createOffer')} onCreate={onCreate} testID="m3e-of_feed:i19_0" />
      ),
    },
    // The notice is drawn as an extra after the text, so it keeps its place above it.
    'of_feed:i20_0': { hidden: true },
  };

  // One translucent surface behind the overlay text so light ink stays readable
  // on bright photos (OFFERS.FEED.IMMERSIVE.001-R57). The photo stays visible
  // through it; it is not an opaque box. The expanded reading area scrolls
  // inside the surface.
  const textSurface = (children: ReactNode, scrollable = false) => (
    <Surface
      color={immersiveTextSurface}
      shape={Shape.RoundedCorner({
        cornerRadii: {
          topStart: M3E_SHAPE.card,
          topEnd: M3E_SHAPE.card,
          bottomStart: M3E_SHAPE.card,
          bottomEnd: M3E_SHAPE.card,
        },
      })}
      modifiers={[fillMaxWidth(), testIdModifier('m3e-feed-text-surface')]}
    >
      <Column
        modifiers={[
          fillMaxWidth(),
          ...(scrollable ? [verticalScroll()] : []),
          padding(M3E_SPACE.md, M3E_SPACE.xs, M3E_SPACE.md, M3E_SPACE.xs),
        ]}
      >
        {children}
      </Column>
    </Surface>
  );

  const textOverlayExtras: M3eFrameExtra[] = [
    // OFFERS.GUEST.001-R8/R14: guests browse this standard feed; the compact
    // guest pill sits centered in the header row, aligned with the help control.
    ...(isGuest
      ? [
          {
            id: 'of_feed:guest-chip',
            // Sized to the measured guest label at large font scales (no truncation, no slack).
            width: 208,
            height: 36,
            x: 102,
            y: 38,
            render: () => (
              <Surface
                color={referenceColorsForMode(palette.mode).mintChip}
                contentColor={referenceColorsForMode(palette.mode).ink}
                shape={Shape.Pill({})}
                modifiers={[fillMaxSize(), semantics({ contentDescription: t('offers.guest.browsing') })]}
              >
                <Row
                  modifiers={[fillMaxSize(), padding(16, 0, 16, 0)]}
                  verticalAlignment="center"
                  horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}
                >
                  <Icon source={m3eAndroidIconSource('person_off')} modifiers={[size(18, 18)]} />
                  <M3eText size={13} bold maxLines={1}>
                    {t('offers.guest.browsing')}
                  </M3eText>
                </Row>
              </Surface>
            ),
          },
        ]
      : []),
    // The promoted marker: a red pill in the filter-pill design sitting over
    // the text overlay with a small gap above it (APP.M3E.001-R11); it keeps
    // the designed chip's press behavior (opens the detail).
    ...(offer.isPromoted && !textExpanded
      ? [
          {
            id: 'of_feed:promoted',
            x: 16,
            y: 629,
            width: 170,
            height: 48,
            render: () => (
              <M3ePromotedPill
                label={t('offers.promoted')}
                onClick={() => onOpenDetail(offer)}
                testID="m3e-of_feed:i13_0"
              />
            ),
          },
        ]
      : []),
    // One point per photo, on the designed photo-indicator line above the text
    // overlay (OFFERS.FEED.IMMERSIVE.001-R37/R52; `of_feed:i14_0` y=633). It is
    // an indicator: the photo changes by swipe or arrow keys, and each point is
    // smaller than the minimum touch target, so the row announces the position
    // instead of offering tiny targets.
    ...(images.length > 1 && !textExpanded
      ? [
          {
            id: 'of_feed:photo-dots',
            x: 16,
            y: 633,
            width: 380,
            height: 20,
            render: () => (
              <Row modifiers={[fillMaxWidth()]} horizontalArrangement="center">
                <Surface
                  color={immersivePhotoNav}
                  shape={Shape.RoundedCorner({
                    cornerRadii: { topStart: 10, topEnd: 10, bottomStart: 10, bottomEnd: 10 },
                  })}
                  modifiers={[
                    semantics({ contentDescription: `${photoIndex + 1}/${images.length}` }),
                    testIdModifier('m3e-feed-photo-dots'),
                  ]}
                >
                  <Row
                    modifiers={[padding(8, 6, 8, 6)]}
                    horizontalArrangement={{ spacedBy: 12 }}
                    verticalAlignment="center"
                  >
                    {images.map((_, dot) => (
                      <Surface
                        key={dot}
                        color={dot === photoIndex ? immersiveInk : immersiveDot}
                        shape={Shape.Circle({ radius: 3 })}
                        modifiers={[size(6, 6), testIdModifier(`m3e-feed-photo-dot-${dot}`)]}
                      />
                    ))}
                  </Row>
                </Surface>
              </Row>
            ),
          },
        ]
      : []),
    {
      id: 'of_feed:text',
      x: 16,
      // Expanded, the reading area grows upward over the photo from below the
      // filter chips to just above the Create action; collapsed it stays the
      // preview block above the More control (OFFERS.FEED.IMMERSIVE.001-R10/R62).
      // Both forms bottom-align with the Create action (OFFERS.FEED.IMMERSIVE.001):
      // the collapsed block ends on the Create action's bottom line (y757), the
      // expanded reading area ends where the Create action begins (y706).
      ...(textExpanded ? { y: 214, width: 316, height: 492 } : { y: 646, width: 254, height: 111 }),
      render: () =>
        textExpanded ? (
          // Anchored to the bottom: a short text stays where the preview was,
          // and a long one grows upward and scrolls within the area.
          <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
            {textSurface(
              <>
                {hasDistinctTitle ? (
                  <M3eText color={immersiveInk} size={18} bold testID="m3e-feed-title">
                    {headline}
                  </M3eText>
                ) : null}
                <Box modifiers={[clickable(() => onOpenDetail(offer))]}>
                  <M3eText color={immersiveInk} size={18} testID="m3e-feed-description">
                    {offer.description}
                  </M3eText>
                </Box>
                <M3eText color={immersiveInk} size={14} testID="m3e-feed-address">
                  {`${offer.businessName} · ${formatDistanceMeters(offer.distanceMeters)}`}
                </M3eText>
                {offer.tags.length > 0 ? (
                  <M3eText color={immersiveInk} size={14} testID="m3e-feed-tags">
                    {offer.tags.map((tag) => `#${tag}`).join('  ')}
                  </M3eText>
                ) : null}
                {/* Once everything is shown, the next line folds it back to the
                    two-line preview (OFFERS.FEED.IMMERSIVE.001-R10). */}
                <M3eButton
                  label={t('offers.action.less')}
                  onClick={() => setTextExpanded(false)}
                  variant="text"
                  width="auto"
                  testID="m3e-feed-less"
                />
              </>,
              true
            )}
          </Box>
        ) : (
          // Anchored to the bottom of the slot so the preview's last line always
          // sits on the Create action's bottom line, whatever its line count.
          <Box contentAlignment="bottomStart" modifiers={[fillMaxSize()]}>
            {textSurface(
              <>
                <Box modifiers={[clickable(() => onOpenDetail(offer))]}>
                  <M3eText color={immersiveInk} maxLines={2} size={18} testID="m3e-feed-description">
                    {headline}
                  </M3eText>
                </Box>
                {/* The more control sits on the line under the two-line preview,
                    because the address and tags stay hidden until it is used
                    (OFFERS.FEED.IMMERSIVE.001-R10). */}
                <M3eButton
                  label={t('offers.action.more')}
                  onClick={() => setTextExpanded(true)}
                  variant="text"
                  width="auto"
                  testID="m3e-feed-more"
                />
              </>
            )}
          </Box>
        ),
    },
    ...(notice
      ? [
          {
            id: 'of_feed:notice',
            x: 34,
            y: 682,
            width: 344,
            height: 48,
            // Above the create action (zIndex 1) where the designed slots overlap.
            zIndex: 2,
            render: () => (
              <M3eSnackbar
                action={notice.actionLabel}
                containerColor={palette.inverseSurface}
                contentColor={palette.inverseOnSurface}
                message={notice.message}
                onAction={notice.onAction}
                testID="m3e-feed-notice"
              />
            ),
          },
        ]
      : []),
  ];

  // The photo indicator is the centered dot row (above), so the designed
  // numbered chips stay hidden.
  bindings['of_feed:i14_0'] = { hidden: true };
  bindings['of_feed:i14_1'] = { hidden: true };
  bindings['of_feed:i14_2'] = { hidden: true };

  // The immersive presentation presents the same reference controls as Map
  // (APP.M3E.001-R11): cream filter pills and pale rail buttons from the
  // reference palette over the full-bleed photo.
  const surfacePalette: Palette = { ...referencePalette(palette), panelAlt: referenceColorsForMode(palette.mode).fieldFill };

  return (
    <>
      <GestureDetector gesture={gesture}>
        {/* A new offer cross-fades in over the one leaving instead of cutting
            (APP.M3E.001-R13); reduced motion presents without animation. */}
        <Animated.View
          key={offer.offerId}
          entering={reduceMotion ? undefined : FadeIn.duration(motion.duration.fade).easing(Easing.bezier(...motion.easing.emphasized))}
          exiting={reduceMotion ? undefined : FadeOut.duration(motion.duration.fade).easing(Easing.bezier(...motion.easing.emphasized))}
          style={[{ flex: 1 }, refreshStyle]}
          testID="m3e-offers-feed"
        >
          <M3eFrame
            bindings={bindings}
            /* The 25 dp band above the photo is the immersive status-bar chrome
               (OFFERS.FEED.IMMERSIVE.001-R36/R60), never a light strip. */
            canvasBackground={resolveRouteChrome('immersive', palette).background}
            extras={textOverlayExtras}
            footer="native"
            frameId="of_feed"
            palette={surfacePalette}
          />
          {refreshZone}
        </Animated.View>
      </GestureDetector>
      {cleanPhoto ? (
          // While both fingers hold the page down, it is the photo alone: the same
          // frame with only its image, in its own window so the floating footer
          // and every other control are out of the way (OFFERS.FEED.IMMERSIVE.001-R63).
          <Modal
            animationType="none"
            navigationBarTranslucent
            onRequestClose={() => setCleanPhoto(false)}
            statusBarTranslucent
            transparent
            visible
          >
            <View style={{ flex: 1 }} testID="m3e-feed-clean-photo">
              <M3eFrame
                bindings={cleanPhotoBindings(imageUri, t('offers.offerImage'))}
                canvasBackground={resolveRouteChrome('immersive', palette).background}
                footer="native"
                frameId="of_feed"
                palette={palette}
              />
            </View>
          </Modal>
      ) : null}
    </>
  );
}



