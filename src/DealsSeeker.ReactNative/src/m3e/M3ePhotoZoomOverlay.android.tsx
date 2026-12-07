/**
 * APP.M3E.001 `of_carousel_zoom` (O17 · Photo zoom) for Android.
 *
 * The image viewer the offer image opens (OFFERS.DETAIL.ACTIONS.001-R1/R10):
 * swipeable photos with the designed dot control and the full-screen handoff.
 * The viewer stays an in-view overlay of the Offers surfaces (one sheet system,
 * no separate full-screen modal); "Open full screen" delegates to the system
 * viewer so no second in-app modal is introduced.
 */
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { OfferItemDto } from '../api/types';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import type { Palette } from '../utils/theme';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import { M3eChip, Row, horizontalScroll } from './kit.android';

export interface M3ePhotoZoomOverlayProps {
  offer: OfferItemDto;
  initialPhotoIndex: number;
  palette: Palette;
  t: (key: string) => string;
  onClose: () => void;
}

export function M3ePhotoZoomOverlay({
  offer,
  initialPhotoIndex,
  palette,
  t,
  onClose,
}: M3ePhotoZoomOverlayProps) {
  const images = (offer.imageUrls?.length ? offer.imageUrls : [offer.imageUrl]).filter(Boolean);
  const [photoIndex, setPhotoIndex] = useState(() =>
    Math.min(Math.max(0, initialPhotoIndex), Math.max(0, images.length - 1))
  );
  const photo = images[Math.min(photoIndex, Math.max(0, images.length - 1))];
  const imageUri = useOfferImageUri(photo);

  function movePhoto(delta: number) {
    setPhotoIndex((previous) => {
      if (images.length === 0) {
        return 0;
      }
      return (previous + delta + images.length) % images.length;
    });
  }

  const gesture = Gesture.Pan()
    .runOnJS(true)
    .onEnd((event) => {
      if (Math.abs(event.translationX) > 48) {
        movePhoto(event.translationX < 0 ? 1 : -1);
      }
    });

  const positionLabel =
    images.length > 0
      ? `${t('offers.photoWord')} ${Math.min(photoIndex, images.length - 1) + 1} ${t('offers.photoOfWord')} ${images.length}; ${t('offers.photoSwipeHint')}`
      : t('offers.offerImage');

  function openFullScreen() {
    if (!imageUri) {
      return;
    }
    Linking.openURL(imageUri).catch(() => undefined);
  }

  const bindings: Record<string, M3eFrameBinding> = {
    'of_carousel_zoom:i0_0': { label: t('common.back'), onPress: onClose },
    'of_carousel_zoom:i1_0': { imageUri, label: positionLabel, testID: 'm3e-photo-zoom-image' },
    'of_carousel_zoom:i3_0': { label: t('offers.photoFullScreen'), onPress: openFullScreen },
  };

  // The designed dots stand in for the photo selector; only as many as the offer
  // has photos are drawn, and the active photo keeps the filled treatment.
  const extras: M3eFrameExtra[] = [];
  const dotsOverflow = images.length > 3;
  for (let chip = 0; chip < 3; chip += 1) {
    bindings[`of_carousel_zoom:i2_${chip}`] = dotsOverflow || chip >= images.length
      ? { hidden: true }
      : {
          label: String(chip + 1),
          variant: photoIndex === chip ? 'filled' : 'tonal',
          checked: photoIndex === chip,
          onPress: () => setPhotoIndex(chip),
        };
  }
  // With more photos than the three designed dots, the same row scrolls so every
  // photo keeps a visible, labelled selector (APP.M3E.001-R3/-R9).
  if (dotsOverflow) {
    extras.push({
      id: 'of_carousel_zoom:dot-row',
      x: 16,
      y: 430,
      width: 380,
      height: 40,
      render: () => (
        <Row modifiers={[horizontalScroll()]}>
          {images.map((_, index) => (
            <M3eChip
              key={`dot-${index + 1}`}
              label={String(index + 1)}
              onClick={() => setPhotoIndex(index)}
              selected={photoIndex === index}
              testID={`m3e-photo-dot-${index + 1}`}
              variant={photoIndex === index ? 'filled' : 'tonal'}
            />
          ))}
        </Row>
      ),
    });
  }

  // The pan gesture needs a concrete, non-flattened child (react-native-gesture-handler
  // warns otherwise and the gesture misbehaves), so the frame sits in a real View.
  return (
    <GestureDetector gesture={gesture}>
      <View style={{ flex: 1 }} testID="m3e-photo-zoom">
        <M3eFrame bindings={bindings} extras={extras} footer="frame" frameId="of_carousel_zoom" palette={palette} />
      </View>
    </GestureDetector>
  );
}
