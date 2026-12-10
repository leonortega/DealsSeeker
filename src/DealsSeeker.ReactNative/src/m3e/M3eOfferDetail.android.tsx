/**
 * APP.M3E.001 `of_detail` (O4 · Detail) for Android.
 *
 * The frame comes straight from design.json; every action the app already owns for
 * an offer is bound to its designed control.
 */
import { View } from 'react-native';
import { OfferAvailabilityVoteType, OfferItemDto } from '../api/types';
import { formatDistanceMeters, shorten } from '../utils/format';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { M3eFrame, type M3eFrameBinding, type M3eFramePalette } from './frame.android';

export interface M3eOfferDetailProps {
  offer: OfferItemDto;
  palette: M3eFramePalette;
  t: (key: string) => string;
  onClose: () => void;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  /** The Promoted/Reported chips open the detail status sheet (APP.M3E.001 `of_detail_status`). */
  onOpenStatusSheet?: (offer: OfferItemDto) => void;
  /** Tapping the photo opens the image viewer (OFFERS.DETAIL.ACTIONS.001-R1). */
  onOpenPhotoZoom?: (offer: OfferItemDto, photoIndex: number) => void;
}

export function M3eOfferDetail({
  offer,
  palette,
  t,
  onClose,
  onFavorite,
  onVote,
  onReport,
  onDirections,
  onComments,
  onOpenStatusSheet,
  onOpenPhotoZoom,
}: M3eOfferDetailProps) {
  const imageUri = useOfferImageUri(offer.imageUrl ?? offer.imageUrls?.[0]);
  const tags = offer.tags.length ? offer.tags.map((tag) => `#${tag}`).join(' ') : '';

  const bindings: Record<string, M3eFrameBinding> = {
    'of_detail:i0_0': { selected: 0 },
    'of_detail:i1_0': { label: '', actionLabel: t('common.back'), onPress: onClose },
    'of_detail:i2_0': {
      imageUri,
      label: t('offers.offerImage'),
      onPress: () => onOpenPhotoZoom?.(offer, 0),
    },
    'of_detail:i3_0': {
      label: t('offers.promoted'),
      hidden: !offer.isPromoted,
      onPress: () => onOpenStatusSheet?.(offer),
    },
    'of_detail:i3_1': {
      label: t('offers.reported'),
      hidden: !offer.isReported,
      onPress: () => onOpenStatusSheet?.(offer),
    },
    'of_detail:i4_0': { label: offer.businessName },
    'of_detail:i5_0': { label: formatDistanceMeters(offer.distanceMeters) },
    'of_detail:i6_0': { label: tags, hidden: tags.length === 0 },
    'of_detail:i7_0': { label: shorten(offer.description, 160) },
    'of_detail:i8_0': { label: t('offers.action.directions'), onPress: () => onDirections(offer) },
    'of_detail:i9_0': {
      icon: 'favorite',
      label: offer.isFavorite ? t('offers.favoriteRemove') : t('offers.action.favorite'),
      variant: offer.isFavorite ? 'filled' : 'tonal',
      onPress: () => onFavorite(offer),
    },
    'of_detail:i9_1': { icon: 'chat', label: t('comments.title'), onPress: () => onComments(offer) },
    'of_detail:i10_0': { label: t('offers.available') },
    'of_detail:i11_0': {
      icon: 'thumb_up',
      label: String(offer.positiveAvailabilityCount),
      // One vote per offer: after voting, both availability actions are spent.
      disabled: offer.hasCurrentUserVoted,
      onPress: () => onVote(offer, 1),
    },
    'of_detail:i11_1': {
      icon: 'thumb_down',
      label: String(offer.negativeAvailabilityCount),
      disabled: offer.hasCurrentUserVoted,
      onPress: () => onVote(offer, 2),
    },
    'of_detail:i11_2': {
      icon: 'report',
      label: t('offers.action.report'),
      onPress: () => onReport(offer),
    },
  };

  return (
    <View style={{ flex: 1 }} testID="m3e-offer-detail">
      <M3eFrame bindings={bindings} footer="native" frameId="of_detail" palette={palette} />
    </View>
  );
}
