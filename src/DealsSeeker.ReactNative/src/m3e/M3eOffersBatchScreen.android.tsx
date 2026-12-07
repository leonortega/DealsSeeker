/**
 * APP.M3E.001 `of_batch` (O8 · Batch selection) for Android.
 *
 * The selection mode keeps the shared chrome and swaps the feed for the designed
 * checkbox list, the two batch actions and one status surface. Rows longer than the
 * three designed slots move to a scrolling band inside the same area, so no offer
 * is hidden (the `of_search` accelerator-list edge case).
 */
import { View } from 'react-native';
import { OfferItemDto, type MainTab } from '../api/types';
import type { Palette } from '../utils/theme';
import { formatDistanceMeters, shorten } from '../utils/format';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import { Column, M3eListItem, verticalScroll } from './kit.android';
import type { M3eOffersFeedNotice } from './M3eOffersFeedScreen.android';

const DESIGNED_ROW_SLOTS = 3;
/** The designed rows occupy y=126..342; the batch buttons start at y=356. */
const ROW_BAND = { x: 16, y: 126, width: 380, height: 216 };

const NAV: Array<{ icon: 'explore' | 'favorite' | 'search' | 'chat' | 'person'; labelKey: string; tab: MainTab }> = [
  { icon: 'explore', labelKey: 'nav.offers', tab: 'offers' },
  { icon: 'favorite', labelKey: 'nav.favorites.short', tab: 'favorites' },
  { icon: 'search', labelKey: 'nav.search', tab: 'search' },
  { icon: 'chat', labelKey: 'nav.suggestions.short', tab: 'suggestions' },
  { icon: 'person', labelKey: 'nav.account.short', tab: 'account' },
];

export interface M3eOffersBatchScreenProps {
  offers: OfferItemDto[];
  selectedOfferIds: string[];
  palette: Palette;
  t: (key: string) => string;
  notice?: M3eOffersFeedNotice;
  onExit: () => void;
  onToggleSelection: (offerId: string) => void;
  onSaveSelected: () => void;
  onVoteSelected: () => void;
  onNavigate: (tab: MainTab) => void;
}

export function M3eOffersBatchScreen({
  offers,
  selectedOfferIds,
  palette,
  t,
  notice,
  onExit,
  onToggleSelection,
  onSaveSelected,
  onVoteSelected,
  onNavigate,
}: M3eOffersBatchScreenProps) {
  const nothingSelected = selectedOfferIds.length === 0;

  const bindings: Record<string, M3eFrameBinding> = {
    'of_batch:i0_0': {
      selected: 0,
      tabs: NAV.map((item) => ({ icon: item.icon, label: t(item.labelKey) })),
      onSelect: (selectedIndex) => onNavigate(NAV[selectedIndex]?.tab ?? 'offers'),
    },
    'of_batch:i1_0': {
      actionLabel: t('offers.batchDone'),
      onActionPress: onExit,
    },
    'of_batch:i2_0': { label: t('offers.batchTitle') },
    'of_batch:i4_0': {
      label: t('offers.batchFavorite'),
      disabled: nothingSelected,
      onPress: onSaveSelected,
    },
    'of_batch:i5_0': {
      label: t('offers.available'),
      disabled: nothingSelected,
      onPress: onVoteSelected,
    },
    'of_batch:i6_0': notice
      ? { label: notice.message, supporting: notice.actionLabel, onPress: notice.onAction }
      : { hidden: true },
  };

  // The designed rows stand in for the selectable list; when the list outgrows
  // them the band replaces the slots and keeps every offer reachable.
  const rowsOverflow = offers.length > DESIGNED_ROW_SLOTS;
  for (let slot = 0; slot < DESIGNED_ROW_SLOTS; slot += 1) {
    const offer = offers[slot];
    bindings[`of_batch:i3_${slot}`] = !offer
      ? { hidden: true }
      : rowsOverflow
        ? { hidden: true }
        : {
            icon: selectedOfferIds.includes(offer.offerId) ? 'check_box' : 'check_box_outline_blank',
            label: shorten(offer.description || offer.businessName, 60),
            supporting: formatDistanceMeters(offer.distanceMeters),
            onPress: () => onToggleSelection(offer.offerId),
          };
  }

  const extras: M3eFrameExtra[] = rowsOverflow
    ? [
        {
          id: 'of_batch:rows-band',
          ...ROW_BAND,
          render: () => (
            <Column modifiers={[verticalScroll()]}>
              {offers.map((offer) => (
                <M3eListItem
                  icon={selectedOfferIds.includes(offer.offerId) ? 'check_box' : 'check_box_outline_blank'}
                  key={offer.offerId}
                  title={shorten(offer.description || offer.businessName, 60)}
                  supporting={formatDistanceMeters(offer.distanceMeters)}
                  onClick={() => onToggleSelection(offer.offerId)}
                  testID={`m3e-batch-row-${offer.offerId}`}
                />
              ))}
            </Column>
          ),
        },
      ]
    : [];

  return (
    <View style={{ flex: 1 }} testID="m3e-offers-batch">
      <M3eFrame bindings={bindings} extras={extras} footer="native" frameId="of_batch" palette={palette} />
    </View>
  );
}
