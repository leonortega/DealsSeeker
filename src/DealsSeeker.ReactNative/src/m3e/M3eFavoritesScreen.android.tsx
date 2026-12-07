/**
 * APP.M3E.001 `sh_favorites` / `sh_fav_empty` (H2/H3 · Favorites) for Android.
 *
 * The saved-offers destination draws the designed frames; the frame/data
 * mapping lives in `favoritesBindings` (testable without Compose or a device).
 * This view owns the two non-designed pieces: the per-row overflow sheet the
 * designed `more_vert` opens (OFFERS.FAVORITES.001-R7/R8,
 * OFFERS.ACTIONS.LABELS.001-R13) and the scrolling row band for lists longer
 * than the designed slots (the `of_map`/`of_batch` precedent).
 */
import { useState } from 'react';
import { View } from 'react-native';
import { OfferItemDto } from '../api/types';
import type { Palette } from '../utils/theme';
import type { HelpTopic } from '../utils/helpTopics';
import { M3eFrame, type M3eFrameExtra } from './frame.android';
import { Column, M3eListItem, M3eSheet, M3eSnackbar, M3eText, verticalScroll } from './kit.android';
import {
  FAVORITES_ROW_SLOTS,
  favoritesFrame,
  favoritesNoPositionFrame,
  favoritesRowLabel,
  favoritesRowSupporting,
  type FavoritesStatusNotice,
} from '../screens/favoritesBindings';

/** The designed rows occupy y=100..244; the Remove favorite button starts at y=258. */
const ROW_BAND = { x: 16, y: 100, width: 380, height: FAVORITES_ROW_SLOTS * 72 };

export interface M3eFavoritesScreenProps {
  offers: OfferItemDto[];
  palette: Palette;
  t: (key: string) => string;
  selectedOfferId: string | null;
  notice?: FavoritesStatusNotice;
  locationUnavailable?: boolean;
  onBrowseOffers: () => void;
  onDirections: (offer: OfferItemDto) => void;
  onOpenHelp: (topic?: HelpTopic) => void;
  onRemoveFavorite: (offer: OfferItemDto) => void;
  onRetryLocation: () => void;
  onToggleSelection: (offerId: string) => void;
  onRemoveSelected: () => void;
}

export function M3eFavoritesScreen({
  offers,
  palette,
  t,
  selectedOfferId,
  notice,
  locationUnavailable = false,
  onBrowseOffers,
  onDirections,
  onOpenHelp,
  onRemoveFavorite,
  onRetryLocation,
  onToggleSelection,
  onRemoveSelected,
}: M3eFavoritesScreenProps) {
  const [overflowOffer, setOverflowOffer] = useState<OfferItemDto | null>(null);

  const frame = locationUnavailable
    ? favoritesNoPositionFrame({
        actions: {
          browseOffers: onBrowseOffers,
          openHelp: onOpenHelp,
          openOverflow: setOverflowOffer,
          removeFavorite: onRemoveFavorite,
          removeSelected: onRemoveSelected,
          retryLocation: onRetryLocation,
          toggleSelection: onToggleSelection,
        },
        notice,
        offers,
        selectedOfferId,
        t,
      })
    : favoritesFrame({
        actions: {
          browseOffers: onBrowseOffers,
          openHelp: onOpenHelp,
          openOverflow: setOverflowOffer,
          removeFavorite: onRemoveFavorite,
          removeSelected: onRemoveSelected,
          retryLocation: onRetryLocation,
          toggleSelection: onToggleSelection,
        },
        notice,
        offers,
        selectedOfferId,
        t,
      });

  // A list longer than the designed rows scrolls inside the same area, so no
  // saved offer is hidden (APP.M3E.001 edge cases).
  const rowsOverflow = offers.length > FAVORITES_ROW_SLOTS;
  const extras: M3eFrameExtra[] = [];
  if (rowsOverflow && frame.frameId === 'sh_favorites') {
    extras.push({
      id: 'sh_favorites:rows-band',
      ...ROW_BAND,
      render: () => (
        <Column modifiers={[verticalScroll()]}>
          {offers.map((offer, index) => (
            <M3eListItem
              key={offer.offerId}
              icon={selectedOfferId === offer.offerId ? 'check_box' : 'favorite'}
              supporting={favoritesRowSupporting(t, offer)}
              title={favoritesRowLabel(offer)}
              trailingIcon="more_vert"
              trailingLabel={t('offers.action.more')}
              onClick={() => onToggleSelection(offer.offerId)}
              onTrailingClick={() => setOverflowOffer(offer)}
              testID={`m3e-favorites-row-${index}`}
            />
          ))}
        </Column>
      ),
    });
  }
  if (frame.frameId === 'sh_fav_empty' && notice) {
    // The empty frame does not draw the status surface, but the removal status
    // with its single undo (OFFERS.FAVORITES.001-R12) is required; it stays
    // available at the designed snackbar position (APP.M3E.001-R9).
    extras.push({
      id: 'sh_fav_empty:notice',
      x: 34,
      y: 732,
      width: 344,
      height: 48,
      render: () => (
        <M3eSnackbar
          action={notice.actionLabel}
          containerColor={palette.inverseSurface}
          contentColor={palette.inverseOnSurface}
          message={notice.message}
          onAction={notice.onAction}
          testID="m3e-fav-empty-notice"
        />
      ),
    });
  }

  return (
    <View style={{ flex: 1 }} testID="m3e-favorites">
      <M3eFrame
        bindings={frame.bindings}
        extras={extras}
        footer="native"
        frameId={frame.frameId}
        palette={palette}
        testID={`m3e-screen-${frame.frameId}`}
      >
        <M3eSheet visible={overflowOffer !== null} onDismiss={() => setOverflowOffer(null)}>
          {overflowOffer ? (
            <>
              <M3eText size={20} bold>
                {favoritesRowLabel(overflowOffer)}
              </M3eText>
              <M3eListItem
                icon="directions"
                title={t('offers.action.directions')}
                onClick={() => {
                  const offer = overflowOffer;
                  setOverflowOffer(null);
                  onDirections(offer);
                }}
                testID="m3e-fav-overflow-directions"
              />
              <M3eListItem
                icon="favorite_border"
                title={t('offers.favoriteRemove')}
                onClick={() => {
                  const offer = overflowOffer;
                  setOverflowOffer(null);
                  onRemoveFavorite(offer);
                }}
                testID="m3e-fav-overflow-remove"
              />
            </>
          ) : null}
        </M3eSheet>
      </M3eFrame>
    </View>
  );
}