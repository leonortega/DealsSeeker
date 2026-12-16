/**
 * APP.M3E.001 `of_feed` / O1 · Feed (immersive) for Android.
 *
 * The frame comes straight from design.json; this screen only binds the real
 * offer data and the existing Offers actions to the designed items.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Modal, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { clickable } from '@expo/ui/jetpack-compose/modifiers';
import { Shape } from '@expo/ui/jetpack-compose';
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
  type Palette,
} from '../utils/theme';
import { announceStatus } from '../utils/announce';
import { formatDistanceMeters, shorten } from '../utils/format';
import { M3eFrame, m3eDesign, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  CreateAction,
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
} from './kit.android';
import { offersStateSwitchExtra } from './offersStateSwitch';
import { stateHeroExtras, type StateHeroHeading } from './stateHero';
import { referencePalette } from './referenceDesign';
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
  /** Read-only guest discovery (`of_guest`, OFFERS.GUEST.001). */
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
  /** Reports the tap-to-hide chrome state so the shell can hide the footer. */
  onChromeHiddenChange?: (hidden: boolean) => void;
  onOpenMap: () => void;
  onOpenHelp: (topic?: HelpTopic) => void;
  onToggleFavoritesOnly: () => void;
  onNavigate: (tab: MainTab) => void;
  onSignIn: () => void;
  onWhySignIn: () => void;
  onRetry: () => void;
  onRetryLocation: () => void;
  onClearFilters: () => void;
  onWidenSearch: () => void;
}

// A press released within this window (with this much finger drift) is a
// short press that toggles the chrome; holding past it previews the clean
// photo instead (OFFERS.FEED.IMMERSIVE.001-R63/R64). The window is generous
// so a deliberate press still toggles on release rather than only previewing
// while held. Past the platform touch slop the photo's own press is
// cancelled, so the pan takes over from there and reports the short press.
const PHOTO_PRESS_MS = 800;
const PHOTO_PRESS_DRIFT = 20;
const TOUCH_SLOP = 8;

const NAV: Array<{ icon: 'explore' | 'favorite' | 'search' | 'chat' | 'person'; labelKey: string; tab: MainTab }> = [
  { icon: 'explore', labelKey: 'nav.offers', tab: 'offers' },
  { icon: 'favorite', labelKey: 'nav.favorites.short', tab: 'favorites' },
  { icon: 'search', labelKey: 'nav.search', tab: 'search' },
  { icon: 'chat', labelKey: 'nav.suggestions.short', tab: 'suggestions' },
  { icon: 'person', labelKey: 'nav.account.short', tab: 'account' },
];

/**
 * The held photo is the page alone (OFFERS.FEED.IMMERSIVE.001-R63): every designed
 * part of `of_feed` is hidden except the image, so no default label, rail control
 * or snackbar leaks in. Derived from the design so a new part is hidden too.
 */
function cleanPhotoBindings(
  imageUri: string | null,
  label: string,
  onPress?: () => void
): Record<string, M3eFrameBinding> {
  const bindings: Record<string, M3eFrameBinding> = {};
  for (const group of m3eDesign.groups) {
    if (!group.id.startsWith('of_feed:')) {
      continue;
    }
    for (const item of group.items) {
      bindings[item.id] = item.id === 'of_feed:i0_0' ? { imageUri, label, onPress } : { hidden: true };
    }
  }
  return bindings;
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
  onChromeHiddenChange,
  onOpenMap,
  onOpenHelp,
  onToggleFavoritesOnly,
  onNavigate,
  onSignIn,
  onWhySignIn,
  onRetry,
  onRetryLocation,
  onClearFilters,
  onWidenSearch,
}: M3eOffersFeedScreenProps) {
  const reduceMotion = useReduceMotion();
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  // The lower-left text overlay: two lines until `more` reveals everything
  // (OFFERS.FEED.IMMERSIVE.001-R10/R39).
  const [textExpanded, setTextExpanded] = useState(false);
  // Holding the photo clears the page down to the image; releasing restores it.
  const [cleanPhoto, setCleanPhoto] = useState(false);
  // A short tap on the photo toggles the chrome off until tapped again
  // (OFFERS.FEED.IMMERSIVE.001-R64).
  const [controlsHidden, setControlsHidden] = useState(false);
  // The photo's own press and the pan's short-press report can both fire for
  // the same press; a second report within this window is that press, not a
  // re-toggle.
  const lastChromeToggleAt = useRef(0);
  // Touch-down time of the current pan, so its release can tell a short
  // press (toggle) from a sustained hold or a swipe.
  const panStartedAt = useRef(0);

  useEffect(() => {
    onChromeHiddenChange?.(controlsHidden);
  }, [controlsHidden, onChromeHiddenChange]);

  useEffect(
    () => () => {
      onChromeHiddenChange?.(false);
    },
    [onChromeHiddenChange]
  );
  // `st_reported`'s designed undo control: reports are irreversible, so the
  // control answers with a status instead of a reversal (OFFERS.ACTION.UNDO.001-R12).
  const [reportUndoUnavailable, setReportUndoUnavailable] = useState(false);
  const viewport = useWindowDimensions();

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
      // designed positions (R4): only the photo area is a skeleton (no image
      // URI) and the offer-dependent rail, overlay and dots stay hidden.
      return {
        frameId: 'of_feed',
        loading: true,
        bindings: {
          'of_feed:i0_0': { label: '' },
          'of_feed:i1_0': navBinding,
          'of_feed:i2_0': helpBinding,
          'of_feed:i3_0': feedTabsBinding,
          'of_feed:i4_0': distancePillBinding(false),
          'of_feed:i4_1': favoritesPillBinding(false),
          'of_feed:i5_0': { hidden: true },
          'of_feed:i6_0': { hidden: true },
          'of_feed:i7_0': { hidden: true },
          'of_feed:i8_0': { hidden: true },
          'of_feed:i9_0': { hidden: true },
          'of_feed:i10_0': { hidden: true },
          'of_feed:i11_0': { hidden: true },
          'of_feed:i12_0': { hidden: true },
          'of_feed:i13_0': { hidden: true },
          'of_feed:i14_0': { hidden: true },
          'of_feed:i14_1': { hidden: true },
          'of_feed:i14_2': { hidden: true },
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
  const guestOffer = offers[0];
  const guestImageUri = useOfferImageUri(guestOffer?.imageUrls?.[0] ?? guestOffer?.imageUrl);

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
            ...(state.hero ? stateHeroExtras(state.frameId, state.hero) : []),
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

  // APP.M3E.001 `of_guest` (O6): read-only discovery for a guest, with the
  // sign-in prompt in place of the contribution rail (OFFERS.GUEST.001-R4/R8).
  if (isGuest) {
    const guestBindings: Record<string, M3eFrameBinding> = {
      'of_guest:i0_0': navBinding,
      'of_guest:i1_0': {
        icon2: 'help',
        actionLabel: t('common.help'),
        onActionPress: () => onOpenHelp(),
      },
      'of_guest:i2_0': { label: t('offers.guest.browsing'), checked: true },
      'of_guest:i3_0': {
        label: shorten(guestOffer.description, 60),
        supporting: guestOffer.tags.length
          ? `${formatDistanceMeters(guestOffer.distanceMeters)} · ${guestOffer.tags[0]}`
          : formatDistanceMeters(guestOffer.distanceMeters),
        imageUri: guestImageUri,
        onPress: () => onOpenDetail(guestOffer),
      },
      'of_guest:i4_0': { label: t('offers.guest.prompt') },
      'of_guest:i5_0': { label: t('auth.loginButton'), onPress: onSignIn },
      'of_guest:i6_0': { label: t('offers.guest.whySignIn'), onPress: onWhySignIn },
    };

    // The guest frame depicts no mode control; the map stays reachable after the
    // listed parts (APP.M3E.001-R9, OFFERS.GUEST.001-R1).
    const guestExtras: M3eFrameExtra[] = [
      {
        id: 'of_guest:map-action',
        width: 380,
        height: 48,
        x: 16,
        y: 541,
        render: () => (
          <M3eButton
            icon="near_me"
            label={t('offers.mode.map')}
            onClick={onOpenMap}
            variant="tonal"
            width={380}
          />
        ),
      },
    ];

    return (
      <View style={{ flex: 1 }} testID="m3e-offers-guest">
        <M3eFrame
          bindings={guestBindings}
          extras={guestExtras}
          footer="native"
          frameId="of_guest"
          palette={palette}
        />
      </View>
    );
  }

  function move(delta: number) {
    setIndex((previous) => Math.min(offers.length - 1, Math.max(0, previous + delta)));
    setPhotoIndex(0);
    setReportUndoUnavailable(false);
    setControlsHidden(false);
  }

  function movePhoto(delta: number) {
    setPhotoIndex((previous) => {
      if (images.length === 0) {
        return 0;
      }
      return (previous + delta + images.length) % images.length;
    });
  }

  // A short press on the photo toggles the chrome off until pressed again
  // (OFFERS.FEED.IMMERSIVE.001-R64). The photo's own press reports taps that
  // land on it directly; the pan below reports the same press when a
  // deliberate press drifts past the touch slop (which cancels the photo's
  // own press) — both used to lose to the hold preview and do nothing.
  function toggleChrome() {
    const now = Date.now();
    if (now - lastChromeToggleAt.current < 300) {
      return;
    }
    lastChromeToggleAt.current = now;
    const next = !controlsHidden;
    setControlsHidden(next);
    announceStatus(t(next ? 'offers.controlsHidden' : 'offers.controlsShown'));
  }

  const gesture = Gesture.Race(
    // Holding the offer past a short press clears the page to the photo
    // alone; the release ends it (OFFERS.FEED.IMMERSIVE.001-R63).
    Gesture.LongPress()
      .minDuration(PHOTO_PRESS_MS)
      .maxDistance(PHOTO_PRESS_DRIFT)
      .runOnJS(true)
      .onStart(() => setCleanPhoto(true))
      .onFinalize(() => setCleanPhoto(false)),
    Gesture.Pan()
      .runOnJS(true)
      .activeOffsetX([-TOUCH_SLOP, TOUCH_SLOP])
      .activeOffsetY([-TOUCH_SLOP, TOUCH_SLOP])
      // While the text is expanded the page does not change: a vertical drag
      // scrolls the text instead (OFFERS.FEED.IMMERSIVE.001-R10).
      .enabled(!textExpanded)
      .onBegin(() => {
        panStartedAt.current = Date.now();
      })
      .onEnd((event) => {
        // A short press that drifted past the touch slop reaches the pan
        // instead of the photo's own press: released within the short-press
        // window and distance on the photo — not the top chrome, the right
        // rail or the lower text overlay — it toggles the chrome (R64).
        // Pure taps never activate the pan, so the controls above the photo
        // keep receiving theirs.
        const startedAt = panStartedAt.current;
        const isShortPress =
          startedAt > 0 &&
          Date.now() - startedAt <= PHOTO_PRESS_MS &&
          Math.max(Math.abs(event.translationX), Math.abs(event.translationY)) <= PHOTO_PRESS_DRIFT;
        if (isShortPress && !offer.isReported && (!textExpanded || controlsHidden)) {
          const { width, height } = viewport;
          const onPhoto =
            event.absoluteY > height * 0.22 &&
            event.absoluteY < height * 0.68 &&
            event.absoluteX < width * 0.87;
          if (onPhoto) {
            toggleChrome();
            return;
          }
        }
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
        <View style={{ flex: 1 }} testID="m3e-offers-reported">
          <M3eFrame bindings={reportedBindings} extras={reportedSwitch ? [reportedSwitch] : []} footer="native" frameId="st_reported" palette={palette} />
        </View>
      </GestureDetector>
    );
  }

  const bindings: Record<string, M3eFrameBinding> = {
    // A short tap on the photo toggles the chrome (R64); holding it clears
    // the page temporarily instead (R63).
    'of_feed:i0_0': {
      imageUri,
      label: t('offers.offerImage'),
      onPress: toggleChrome,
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
    'of_feed:i9_0': { color: immersiveInk, label: String(offer.positiveAvailabilityCount) },
    'of_feed:i10_0': {
      icon: 'thumb_down',
      label: t('offers.action.unavailable'),
      disabled: offer.hasCurrentUserVoted,
      onPress: () => onVote(offer, 2),
    },
    'of_feed:i11_0': { color: immersiveInk, label: String(offer.negativeAvailabilityCount) },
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
    // The promoted marker: a red pill in the filter-pill design sitting over
    // the text overlay with a small gap above it (APP.M3E.001-R11); it keeps
    // the designed chip's press behavior (opens the detail).
    ...(offer.isPromoted && !textExpanded
      ? [
          {
            id: 'of_feed:promoted',
            x: 16,
            y: 612,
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
    // One point per photo, centered 15 dp above the text overlay
    // (OFFERS.FEED.IMMERSIVE.001-R37/R52). It is an indicator: the photo
    // changes by swipe or arrow keys, and each point is smaller than the
    // minimum touch target, so the row announces the position instead of
    // offering tiny targets.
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
      ...(textExpanded ? { y: 180, width: 316, height: 526 } : { y: 668, width: 254, height: 111 }),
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
          <Column modifiers={[fillMaxSize()]}>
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
          </Column>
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
  const surfacePalette: Palette = { ...referencePalette(palette), panelAlt: '#fdf6ec' };

  return (
    <>
      <GestureDetector gesture={gesture}>
        {/* A new offer cross-fades in over the one leaving instead of cutting
            (APP.M3E.001-R13); reduced motion presents without animation. */}
        <Animated.View
          key={offer.offerId}
          entering={reduceMotion ? undefined : FadeIn.duration(180)}
          exiting={reduceMotion ? undefined : FadeOut.duration(180)}
          style={{ flex: 1 }}
          testID="m3e-offers-feed"
        >
          <M3eFrame
            bindings={
              controlsHidden ? cleanPhotoBindings(imageUri, t('offers.offerImage'), toggleChrome) : bindings
            }
            /* The 25 dp band above the photo is the immersive status-bar chrome
               (OFFERS.FEED.IMMERSIVE.001-R36/R60), never a light strip. */
            canvasBackground={resolveRouteChrome('immersive', palette).background}
            extras={controlsHidden ? [] : textOverlayExtras}
            footer="native"
            frameId="of_feed"
            palette={surfacePalette}
          />
        </Animated.View>
      </GestureDetector>
      {cleanPhoto ? (
          // While the photo is held, the page is the photo alone: the same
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



