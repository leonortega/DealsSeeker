/**
 * APP.M3E.001 `of_detail_status` (S6 · Detail status) for Android.
 *
 * The compact status sheet the detail's Promoted/Reported chips open: the feed's
 * status mirrored into the sheet and stated in text (OFFERS.DETAIL.ACTIONS.001-R7,
 * OFFERS.REPORTED.DEMOTION.001, OFFERS.UX.003-R7), with the one full-width
 * Directions action the frame lists.
 */
import { Pressable, StyleSheet, View } from 'react-native';
import { OfferItemDto } from '../api/types';
import { shorten } from '../utils/format';
import { M3eFrame, type M3eFrameBinding, type M3eFramePalette } from './frame.android';

export interface M3eDetailStatusSheetProps {
  offer: OfferItemDto;
  palette: M3eFramePalette;
  t: (key: string) => string;
  onClose: () => void;
  onDirections: (offer: OfferItemDto) => void;
}

export function M3eDetailStatusSheet({
  offer,
  palette,
  t,
  onClose,
  onDirections,
}: M3eDetailStatusSheetProps) {
  const bindings: Record<string, M3eFrameBinding> = {
    'of_detail_status:i1_0': { label: t('offers.promoted'), checked: offer.isPromoted },
    'of_detail_status:i1_1': { label: t('offers.reported'), checked: offer.isReported },
    'of_detail_status:i2_0': { label: shorten(offer.description || offer.businessName, 60) },
    'of_detail_status:i3_0': {
      label: offer.isReported
        ? t('offers.detailStatus.reported')
        : t('offers.detailStatus.promoted'),
    },
    'of_detail_status:i4_0': {
      label: t('offers.action.directions'),
      onPress: () => onDirections(offer),
    },
  };

  return (
    <View style={StyleSheet.absoluteFill} testID="m3e-detail-status-sheet">
      <M3eFrame
        bindings={bindings}
        canvasBackground="transparent"
        footer="frame"
        frameId="of_detail_status"
        palette={palette}
      />
      {/* The area above the designed sheet (552 of 892dp) is the scrim: it closes. */}
      <Pressable
        accessibilityLabel={t('common.close')}
        accessibilityRole="button"
        onPress={onClose}
        style={[StyleSheet.absoluteFill, { height: `${(552 / 892) * 100}%` }]}
        testID="m3e-detail-status-scrim"
      />
    </View>
  );
}
