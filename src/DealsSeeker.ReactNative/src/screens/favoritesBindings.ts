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
 * - Tapping a row selects it (the `of_batch` checkbox language); the designed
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

export type FavoritesFrameId = 'sh_favorites' | 'sh_fav_empty' | 'of_no_position';

export interface FavoritesStatusNotice {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface FavoritesFrameActions {
  browseOffers: () => void;
  retryLocation: () => void;
  openOverflow: (offer: OfferItemDto) => void;
  removeFavorite: (offer: OfferItemDto) => void;
  toggleSelection: (offerId: string) => void;
  removeSelected: () => void;
  openHelp: (topic?: HelpTopic) => void;
}

export interface FavoritesFrameInput {
  t: (key: string) => string;
  offers: OfferItemDto[];
  selectedOfferId: string | null;
  notice?: FavoritesStatusNotice;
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
      'sh_fav_empty:i2_0': { label: t('favorites.emptyTitle') },
      'sh_fav_empty:i3_0': { label: t('favorites.emptyHint') },
      'sh_fav_empty:i4_0': { label: t('favorites.browse'), onPress: actions.browseOffers },
    },
  };
}

export function favoritesFrame(input: FavoritesFrameInput): FavoritesFrameResult {
  const { actions, notice, offers, selectedOfferId, t } = input;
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

  // The designed rows stand in for the saved list; when it outgrows them the
  // band replaces the slots and keeps every offer reachable.
  const rowsOverflow = offers.length > FAVORITES_ROW_SLOTS;
  for (let slot = 0; slot < FAVORITES_ROW_SLOTS; slot += 1) {
    const offer = offers[slot];
    bindings[`sh_favorites:i2_${slot}`] =
      !offer || rowsOverflow
        ? { hidden: true }
        : {
            // The selection state uses the `of_batch` checkbox language; the
            // trailing `more_vert` stays the row's labelled disclosure.
            icon: selectedOfferId === offer.offerId ? 'check_box' : 'favorite',
            label: favoritesRowLabel(offer),
            supporting: favoritesRowSupporting(t, offer),
            actionLabel: t('offers.action.more'),
            onPress: () => actions.toggleSelection(offer.offerId),
            onTrailingPress: () => actions.openOverflow(offer),
          };
  }

  return { frameId: 'sh_favorites', bindings };
}