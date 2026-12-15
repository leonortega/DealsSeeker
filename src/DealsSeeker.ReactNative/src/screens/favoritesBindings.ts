/**
 * APP.M3E.001 `sh_favorites` / `sh_fav_empty` (H2/H3) and the shared
 * `of_no_position` state for the Favorites destination. Pure, so the frame
 * wiring can be checked without Compose or a device (the `accountBindings`
 * and `offersMapBindings` pattern).
 *
 * Mapping decisions (user-approved):
 * - Each row's `more_vert` opens that row's overflow (Directions + Remove
 *   favorite), keeping the per-item removal of OFFERS.FAVORITES.001-R7/R8 and
 *   the canonical vocabulary of OFFERS.ACTIONS.LABELS.001-R7/R13.
 * - Tapping a row selects it (checkbox language); the designed
 *   full-width "Remove favorite" button removes the selected offer, with the
 *   designed snackbar carrying the status and its single Undo (R12).
 * - The designed `arrow_back` is suppressed: Favorites is a primary footer
 *   destination without a back control (APP.SHELL.001-R24/R40,
 *   OFFERS.FAVORITES.001-R18), matching the titleless root bars the design
 *   draws for the other footer destinations.
 */
import type { OfferItemDto } from '../api/types';
import type { M3eFrameBinding } from '../m3e/frame.android';
import { formatDistanceMeters, shorten } from '../utils/format';
import type { HelpTopic } from '../utils/helpTopics';

/** The designed rows; a longer list scrolls inside the same area. */
export const FAVORITES_ROW_SLOTS = 2;

export type FavoritesFrameId = 'sh_favorites' | 'sh_fav_empty' | 'sh_fav_error' | 'of_no_position';

export interface FavoritesStatusNotice {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface FavoritesFrameActions {
  browseOffers: () => void;
  retryLoad: () => void;
  retryLocation: () => void;
  toggleSelection: (offerId: string) => void;
  removeSelected: () => void;
  openHelp: (topic?: HelpTopic) => void;
}

export interface FavoritesFrameInput {
  t: (key: string) => string;
  offers: OfferItemDto[];
  selectedOfferId: string | null;
  notice?: FavoritesStatusNotice;
  /** True while this visit's saved set is still loading; gates the empty frame (OFFERS.FAVORITES.001-R22). */
  loading?: boolean;
  /** True when this visit's load failed; presents the error frame, never the empty one (R23). */
  loadFailed?: boolean;
  actions: FavoritesFrameActions;
}

export interface FavoritesFrameResult {
  frameId: FavoritesFrameId;
  bindings: Record<string, M3eFrameBinding>;
}

/** The designed transient snackbar is bound from the status notice and hidden while none stands. */
export function favoritesNoticeBinding(notice: FavoritesStatusNotice | undefined): M3eFrameBinding {
  return notice
    ? { label: notice.message, supporting: notice.actionLabel, onPress: notice.onAction }
    : { hidden: true };
}

export function favoritesRowLabel(offer: OfferItemDto) {
  return shorten(offer.description || offer.businessName, 60);
}

export function favoritesRowSupporting(t: (key: string) => string, offer: OfferItemDto) {
  return `${formatDistanceMeters(offer.distanceMeters)} · ${t('favorites.saved')}`;
}

/** The no-position state shared with Offers (OFFERS.FAVORITES.001-R11, APP.LOCATION.UNAVAILABLE.001). */
export function favoritesNoPositionFrame(input: FavoritesFrameInput): FavoritesFrameResult {
  const { actions, t } = input;
  return {
    frameId: 'of_no_position',
    bindings: {
      // The frame's own help action opens finding deals first (APP.HELP.CONTEXTUAL.001-R3).
      'of_no_position:i1_0': { actionLabel: t('common.help'), onActionPress: () => actions.openHelp('help.find') },
      'of_no_position:i2_0': { label: t('offers.locationUnavailable') },
      'of_no_position:i3_0': { label: t('offers.locationUnavailableHint') },
      'of_no_position:i4_0': { hidden: true },
      'of_no_position:i5_0': { label: t('offers.retryLocation'), onPress: actions.retryLocation },
      'of_no_position:i6_0': favoritesNoticeBinding(input.notice),
    },
  };
}

function emptyFrame(input: FavoritesFrameInput): FavoritesFrameResult {
  const { actions, t } = input;
  return {
    frameId: 'sh_fav_empty',
    bindings: {
      // No back control on this footer destination (APP.SHELL.001-R24/R40),
      // in any of its states (OFFERS.FAVORITES.001-R18/R19).
      'sh_fav_empty:i1_0': { icon: null, label: '' },
      // The empty texts are drawn centered by the screen's illustration extras
      // (APP.M3E.001-R11); the designed slots stay hidden.
      'sh_fav_empty:i2_0': { label: t('favorites.emptyTitle'), hidden: true },
      'sh_fav_empty:i3_0': { label: t('favorites.emptyHint'), hidden: true },
      'sh_fav_empty:i4_0': { label: t('favorites.browse'), onPress: actions.browseOffers },
    },
  };
}

function errorFrame(input: FavoritesFrameInput): FavoritesFrameResult {
  const { actions, t } = input;
  return {
    frameId: 'sh_fav_error',
    bindings: {
      // No back control on this footer destination, in any of its states (R18/R19 pattern).
      'sh_fav_error:i1_0': { icon: null, label: '' },
      // Title and hint are drawn centered under the illustration by the screen's hero extras (R14).
      'sh_fav_error:i2_0': { label: t('favorites.loadFailedTitle'), hidden: true },
      'sh_fav_error:i3_0': { label: t('favorites.loadFailedHint'), hidden: true },
      'sh_fav_error:i4_0': { label: t('offers.retry'), onPress: actions.retryLoad },
    },
  };
}

export function favoritesFrame(input: FavoritesFrameInput): FavoritesFrameResult {
  const { actions, loading, notice, offers, selectedOfferId, t } = input;
  // While loading, the saved set is not known yet: present the list frame (the
  // screen draws skeleton cards in its band) instead of the empty state, so
  // `offers: []` as the initial state never flashes "no favorites" (R22).
  if (loading && offers.length === 0) {
    const bindings: Record<string, M3eFrameBinding> = {
      'sh_favorites:i1_0': { icon: null },
      'sh_favorites:i3_0': { hidden: true },
      'sh_favorites:i4_0': { hidden: true },
    };
    for (let slot = 0; slot < FAVORITES_ROW_SLOTS; slot += 1) {
      bindings[`sh_favorites:i2_${slot}`] = { hidden: true };
    }
    return { frameId: 'sh_favorites', bindings };
  }

  // A failed load presents the error frame, never the empty one (R23).
  if (input.loadFailed) {
    return errorFrame(input);
  }

  if (offers.length === 0) {
    return emptyFrame(input);
  }

  const selected = offers.find((offer) => offer.offerId === selectedOfferId) ?? null;
  const bindings: Record<string, M3eFrameBinding> = {
    // No back control on this footer destination (APP.SHELL.001-R24/R40).
    'sh_favorites:i1_0': { icon: null },
    'sh_favorites:i3_0': {
      label: t('offers.favoriteRemove'),
      disabled: selected === null,
      onPress: actions.removeSelected,
    },
    'sh_favorites:i4_0': favoritesNoticeBinding(notice),
  };

  // The saved list is drawn by the screen as standard offer cards in its own
  // scrolling band (APP.M3E.001-R11), so the designed rows stay hidden.
  for (let slot = 0; slot < FAVORITES_ROW_SLOTS; slot += 1) {
    bindings[`sh_favorites:i2_${slot}`] = { hidden: true };
  }

  return { frameId: 'sh_favorites', bindings };
}