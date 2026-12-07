import type { RefObject } from 'react';
import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type {
  GestureResponderEvent,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { Badge, Button, Chip, IconButton, Surface, Text, TouchableRipple } from 'react-native-paper';
import { OfferAvailabilityVoteType, OfferItemDto } from '../api/types';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { useApp } from '../hooks/useApp';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { formatDistanceMeters } from '../utils/format';
import { restoreFocus } from '../utils/focusReturn';
import { isSvgImageUri, resolveOfferImageUri } from '../utils/images';
import { motion as motionTokens, radius, spacing } from '../theme';
import { platformTouchFloor } from '../utils/layout';
import { resolveMotionPreferences } from '../utils/motion';
import { immersiveInk } from '../utils/theme';
import { NativeBottomSheet } from './NativeBottomSheet';
import { OfferActionGlyph, OFFER_ACTION_GLYPHS, OFFER_ACTION_LABEL_KEYS } from './OfferActionVocabulary';
import { PlatformTabIcon } from './PlatformTabIcon';

interface OfferDetailModalProps {
  visible: boolean;
  offer: OfferItemDto | null;
  onClose: () => void;
  returnFocusRef?: RefObject<unknown>;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
}

type GestureMode = 'none' | 'pan' | 'pinch';

interface GestureState {
  mode: GestureMode;
  startDistance: number;
  startScale: number;
  startX: number;
  startY: number;
  startTranslateX: number;
  startTranslateY: number;
}

interface DetailActionProps {
  accessibilityLabel: string;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
  backgroundColor: string;
  glyph: React.ReactNode;
  label: string;
  labelColor: string;
  onPress: () => void;
  testID: string;
}

function clampScale(value: number) {
  return Math.max(1, Math.min(4, value));
}

function getTouchDistance(touches: readonly { pageX: number; pageY: number }[]) {
  if (touches.length < 2) {
    return 0;
  }

  const [firstTouch, secondTouch] = touches;
  return Math.hypot(secondTouch.pageX - firstTouch.pageX, secondTouch.pageY - firstTouch.pageY);
}

function firstTouchPosition(event: GestureResponderEvent) {
  const touch = event.nativeEvent.touches[0];
  return {
    x: touch?.pageX ?? event.nativeEvent.pageX,
    y: touch?.pageY ?? event.nativeEvent.pageY,
  };
}

function ZoomableImage({
  imageUrl,
  placeholderSymbol,
}: {
  imageUrl?: string | null;
  placeholderSymbol: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const motion = resolveMotionPreferences(useReduceMotion());
  const imageUri = useOfferImageUri(imageUrl);
  const canRenderImage = Boolean(imageUri) && !isSvgImageUri(imageUri);
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));
  const scaleRef = useRef(1);
  const translateRef = useRef({ x: 0, y: 0 });
  const boundsRef = useRef({ width: 1, height: 1 });
  const gestureRef = useRef<GestureState>({
    mode: 'none',
    startDistance: 0,
    startScale: 1,
    startX: 0,
    startY: 0,
    startTranslateX: 0,
    startTranslateY: 0,
  });

  useEffect(() => {
    setImageFailed(false);
    scaleRef.current = 1;
    translateRef.current = { x: 0, y: 0 };
    scale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
  }, [imageUri]);

  function clampOffset(axis: 'x' | 'y', value: number, nextScale = scaleRef.current) {
    const size = axis === 'x' ? boundsRef.current.width : boundsRef.current.height;
    const maxOffset = Math.max(0, (size * (nextScale - 1)) / 2);
    return Math.max(-maxOffset, Math.min(maxOffset, value));
  }

  function applyTransform(nextScale: number, nextTranslateX: number, nextTranslateY: number) {
    scaleRef.current = nextScale;
    translateRef.current = { x: nextTranslateX, y: nextTranslateY };
    scale.value = nextScale;
    translateX.value = nextTranslateX;
    translateY.value = nextTranslateY;
  }

  function zoomTarget(toValue: number) {
    return motion.springEnabled ? withSpring(toValue, motionTokens.springStandard) : toValue;
  }

  function settleTransform() {
    const nextScale = clampScale(scaleRef.current);
    const nextTranslateX = nextScale <= 1.01 ? 0 : clampOffset('x', translateRef.current.x, nextScale);
    const nextTranslateY = nextScale <= 1.01 ? 0 : clampOffset('y', translateRef.current.y, nextScale);

    scaleRef.current = nextScale <= 1.01 ? 1 : nextScale;
    translateRef.current = { x: nextTranslateX, y: nextTranslateY };

    scale.value = zoomTarget(scaleRef.current);
    translateX.value = zoomTarget(translateRef.current.x);
    translateY.value = zoomTarget(translateRef.current.y);
  }

  function beginGesture(event: GestureResponderEvent) {
    const touches = event.nativeEvent.touches;

    if (touches.length >= 2) {
      gestureRef.current = {
        mode: 'pinch',
        startDistance: Math.max(1, getTouchDistance(touches)),
        startScale: scaleRef.current,
        startX: 0,
        startY: 0,
        startTranslateX: translateRef.current.x,
        startTranslateY: translateRef.current.y,
      };
      return;
    }

    const position = firstTouchPosition(event);
    gestureRef.current = {
      mode: 'pan',
      startDistance: 0,
      startScale: scaleRef.current,
      startX: position.x,
      startY: position.y,
      startTranslateX: translateRef.current.x,
      startTranslateY: translateRef.current.y,
    };
  }

  function updateGesture(event: GestureResponderEvent) {
    const touches = event.nativeEvent.touches;

    if (touches.length >= 2) {
      if (gestureRef.current.mode !== 'pinch') {
        beginGesture(event);
      }

      const nextScale = clampScale(
        gestureRef.current.startScale * (getTouchDistance(touches) / Math.max(1, gestureRef.current.startDistance))
      );
      applyTransform(
        nextScale,
        clampOffset('x', gestureRef.current.startTranslateX, nextScale),
        clampOffset('y', gestureRef.current.startTranslateY, nextScale)
      );
      return;
    }

    if (scaleRef.current <= 1.01) {
      return;
    }

    if (gestureRef.current.mode !== 'pan') {
      beginGesture(event);
    }

    const position = firstTouchPosition(event);
    const nextX = position.x - gestureRef.current.startX;
    const nextY = position.y - gestureRef.current.startY;
    applyTransform(
      scaleRef.current,
      clampOffset('x', gestureRef.current.startTranslateX + nextX),
      clampOffset('y', gestureRef.current.startTranslateY + nextY)
    );
  }

  function endGesture() {
    gestureRef.current.mode = 'none';
    settleTransform();
  }

  if (canRenderImage && !imageFailed) {
    return (
      <View
        testID="offer-zoom-surface"
        style={styles.zoomSurface}
        onLayout={(event: LayoutChangeEvent) => {
          boundsRef.current = event.nativeEvent.layout;
        }}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={beginGesture}
        onResponderMove={updateGesture}
        onResponderRelease={endGesture}
        onResponderTerminate={endGesture}
        onStartShouldSetResponder={() => true}
      >
        <Animated.Image
          resizeMode="contain"
          source={{ uri: imageUri ?? undefined }}
          style={[styles.zoomImage, animatedImageStyle]}
          onError={() => setImageFailed(true)}
        />
      </View>
    );
  }

  return (
    <View style={styles.fullscreenPlaceholder}>
      <Text variant="displayLarge" style={styles.gallerySymbol}>
        {placeholderSymbol}
      </Text>
    </View>
  );
}

function OfferGalleryImage({
  imageUrl,
  placeholderSymbol,
}: {
  imageUrl?: string | null;
  placeholderSymbol: string;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = useOfferImageUri(imageUrl);
  const canRenderImage = Boolean(imageUri) && !isSvgImageUri(imageUri);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUri]);

  if (canRenderImage && !imageFailed) {
    return (
      <Image
        contentFit="cover"
        source={{ uri: imageUri ?? undefined }}
        style={styles.galleryImage}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <View style={styles.galleryPanel}>
      <Text variant="displayLarge" style={styles.gallerySymbol}>
        {placeholderSymbol}
      </Text>
    </View>
  );
}

function M3DetailAction({
  accessibilityLabel,
  accessibilityState,
  backgroundColor,
  glyph,
  label,
  labelColor,
  onPress,
  testID,
}: DetailActionProps) {
  const { palette } = useApp();
  return (
    <TouchableRipple
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      onPress={onPress}
      rippleColor={palette.accent}
      style={[styles.actionButton, { backgroundColor }]}
      testID={testID}
    >
      <View style={styles.actionContent}>
        <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
          <Button children={null} icon={() => glyph} onPress={onPress} style={styles.m3Action} />
        </View>
        <Text variant="labelLarge" style={{ color: labelColor }}>
          {label}
        </Text>
      </View>
    </TouchableRipple>
  );
}

interface GalleryNavButtonProps {
  label: string;
  disabled?: boolean;
  name: 'chevronBackward' | 'chevronForward';
  onPress: () => void;
  fullscreen?: boolean;
}

function GalleryNavButton({ label, disabled, name, onPress, fullscreen = false }: GalleryNavButtonProps) {
  const { palette } = useApp();
  return (
    <IconButton
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={disabled === undefined ? undefined : { disabled }}
      contentStyle={styles.galleryTouchable}
      disabled={disabled}
      icon={() => <PlatformTabIcon color={palette.ink} name={name} size={24} />}
      onPress={onPress}
      size={24}
      style={[
        fullscreen ? styles.fullscreenNavButton : styles.galleryButton,
        disabled && styles.galleryButtonDisabled,
      ]}
    />
  );
}

function ImageCounter({ total, selected, fullscreen = false }: { total: number; selected: number; fullscreen?: boolean }) {
  const { palette } = useApp();
  return (
    <View style={[styles.galleryCounter, fullscreen && styles.fullscreenCounter, { backgroundColor: palette.overlay }]}>
      <Text style={styles.galleryCounterLabel} variant="labelSmall">
        {total === 0 ? '0 / 0' : `${selected + 1} / ${total}`}
      </Text>
    </View>
  );
}

function StatusBadges({ promoted, reported }: { promoted: boolean; reported: boolean }) {
  const { palette, t } = useApp();
  return (
    <View testID="offer-detail-badges" style={styles.badges}>
      {promoted ? (
        <Badge style={[styles.badge, { backgroundColor: palette.highlight, color: palette.onHighlight }]}>
          {t('offers.promoted')}
        </Badge>
      ) : null}
      {reported ? (
        <Badge style={[styles.badge, { backgroundColor: palette.danger, color: palette.onDanger }]}>
          {t('offers.reported')}
        </Badge>
      ) : null}
    </View>
  );
}

export function OfferDetailModal({
  offer,
  onClose,
  onDirections,
  onFavorite,
  onVote,
  onReport,
  onComments,
  visible,
  returnFocusRef,
}: OfferDetailModalProps) {
  const { palette, preferences, t } = useApp();
  const motion = resolveMotionPreferences(useReduceMotion());
  const { width: viewportWidth } = useWindowDimensions();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const detailScrollRef = useRef<FlatList<string> | null>(null);
  const fullscreenReturnRef = useRef<React.ComponentRef<typeof View> | null>(null);

  useEffect(() => {
    setSelectedImageIndex(0);
    setFullscreenVisible(false);
  }, [offer?.offerId, visible]);

  const detailImages = offer
    ? (offer.imageUrls.length > 0 ? offer.imageUrls : [offer.imageUrl]).filter(
        (imageUrl) => resolveOfferImageUri(imageUrl) !== null
      )
    : [];
  const carouselWidth = Math.max(220, viewportWidth - 132);
  const hasMultipleImages = detailImages.length > 1;
  const currentImage = detailImages[Math.min(selectedImageIndex, Math.max(detailImages.length - 1, 0))] ?? offer?.imageUrl;

  function close() {
    onClose();
    restoreFocus(returnFocusRef);
  }

  function closeFullscreen() {
    setFullscreenVisible(false);
    restoreFocus(fullscreenReturnRef);
  }

  function scrollToImage(index: number, animated: boolean) {
    detailScrollRef.current?.scrollToOffset({ offset: index * carouselWidth, animated: animated && motion.animatedScroll });
  }

  function updateSelectedImage(index: number, animated: boolean) {
    setSelectedImageIndex(index);
    scrollToImage(index, animated);
  }

  function showPreviousImage() {
    if (!hasMultipleImages) {
      return;
    }
    updateSelectedImage((selectedImageIndex - 1 + detailImages.length) % detailImages.length, true);
  }

  function showNextImage() {
    if (!hasMultipleImages) {
      return;
    }
    updateSelectedImage((selectedImageIndex + 1) % detailImages.length, true);
  }

  function handleCarouselEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (carouselWidth <= 0) {
      return;
    }
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / carouselWidth);
    setSelectedImageIndex(Math.max(0, Math.min(nextIndex, Math.max(detailImages.length - 1, 0))));
  }

  useEffect(() => {
    if (!visible) {
      return;
    }
    const handle = setTimeout(() => {
      scrollToImage(selectedImageIndex, false);
    }, 0);
    return () => clearTimeout(handle);
  }, [carouselWidth, selectedImageIndex, visible]);

  if (!offer) {
    return null;
  }

  return (
    <>
      <NativeBottomSheet visible={visible} onClose={close}>
        <Surface
          accessibilityViewIsModal
          elevation={0}
          testID="offer-detail-sheet"
          style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <View style={styles.header}>
            <Text numberOfLines={2} variant="headlineSmall" style={{ color: palette.ink, flex: 1, marginRight: spacing.md }}>
              {offer.businessName}
            </Text>
          </View>

          <View style={[styles.gallery, { backgroundColor: palette.accentMuted }]}>
            <GalleryNavButton
              disabled={!hasMultipleImages}
              label={t('offers.previousImage')}
              name="chevronBackward"
              onPress={showPreviousImage}
            />

            <View style={styles.galleryPanel}>
              <FlatList
                ref={detailScrollRef}
                data={detailImages}
                horizontal
                keyExtractor={(imageUrl, index) => `${imageUrl ?? 'placeholder'}-${index}`}
                pagingEnabled
                renderItem={({ item: imageUrl, index }: { item: string; index: number }) => (
                  <TouchableRipple
                    ref={selectedImageIndex === index ? (fullscreenReturnRef as never) : undefined}
                    testID="offer-gallery-slide"
                    onPress={() => setFullscreenVisible(true)}
                    rippleColor={palette.accent}
                    style={[styles.gallerySlide, { width: carouselWidth }]}
                  >
                    <OfferGalleryImage imageUrl={imageUrl} placeholderSymbol={hasMultipleImages ? '▣' : '▤'} />
                  </TouchableRipple>
                )}
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleCarouselEnd}
              />
              <ImageCounter selected={selectedImageIndex} total={detailImages.length} />
            </View>

            <GalleryNavButton
              disabled={!hasMultipleImages}
              label={t('offers.nextImage')}
              name="chevronForward"
              onPress={showNextImage}
            />
          </View>

          <StatusBadges promoted={offer.isPromoted} reported={offer.isReported} />
          <Text variant="bodyMedium" style={{ color: palette.ink }}>
            {offer.description}
          </Text>
          <Text variant="bodySmall" style={{ color: palette.inkMuted }}>
            {t('offers.distance')}: {formatDistanceMeters(offer.distanceMeters)}
          </Text>
          {offer.isReported ? (
            <Text variant="bodySmall" style={{ color: palette.danger }}>
              {t('offers.reportedWarning')}
            </Text>
          ) : null}

          <View style={styles.tags}>
            {offer.tags.map((tag) => (
              <Chip
                key={tag}
                style={[styles.tag, { backgroundColor: palette.panel, borderColor: palette.border }]}
                textStyle={{ color: palette.inkMuted }}
              >
                {tag}
              </Chip>
            ))}
          </View>

          <View style={styles.actions}>
            <M3DetailAction
              accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.directions)}
              backgroundColor={palette.accentMuted}
              glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.directions} prominent testID="offer-detail-action-glyph" />}
              label={preferences.navigationMode === 'car' ? t('offers.directions.car') : t('offers.directions.walk')}
              labelColor={palette.accentText}
              onPress={() => onDirections(offer)}
              testID="offer-detail-action-directions"
            />
            <M3DetailAction
              accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.favorite)}
              accessibilityState={{ selected: offer.isFavorite }}
              backgroundColor={palette.panel}
              glyph={<OfferActionGlyph active={offer.isFavorite} glyph={OFFER_ACTION_GLYPHS.favorite} testID="offer-detail-action-glyph" />}
              label={t('offers.favorite')}
              labelColor={palette.ink}
              onPress={() => onFavorite(offer)}
              testID="offer-detail-action-favorite"
            />
            <M3DetailAction
              accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.comments)}
              backgroundColor={palette.panel}
              glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.comments} testID="offer-detail-action-glyph" />}
              label={t('offers.action.comments')}
              labelColor={palette.ink}
              onPress={() => onComments(offer)}
              testID="offer-detail-action-comments"
            />
            <M3DetailAction
              accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.available)}
              accessibilityState={{ disabled: offer.hasCurrentUserVoted }}
              backgroundColor={palette.panel}
              glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.available} testID="offer-detail-action-glyph" />}
              label={t('offers.action.available')}
              labelColor={palette.ink}
              onPress={() => onVote(offer, 1)}
              testID="offer-detail-action-available"
            />
            <M3DetailAction
              accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.report)}
              backgroundColor={palette.panel}
              glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.report} testID="offer-detail-action-glyph" />}
              label={t('offers.action.report')}
              labelColor={palette.ink}
              onPress={() => onReport(offer)}
              testID="offer-detail-action-report"
            />
          </View>
        </Surface>
      </NativeBottomSheet>

      <NativeBottomSheet visible={fullscreenVisible} onClose={closeFullscreen}>
        <Surface
          accessibilityViewIsModal
          elevation={0}
          testID="offer-fullscreen-sheet"
          style={[styles.fullscreenSheet, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <View style={styles.header}>
            <Text numberOfLines={1} variant="headlineSmall" style={{ color: palette.ink, flex: 1, marginRight: spacing.md }}>
              {offer.businessName}
            </Text>
            <Button
              accessibilityLabel={t('offers.fullscreenClose')}
              accessibilityRole="button"
              hitSlop={8}
              mode="text"
              onPress={closeFullscreen}
              style={styles.closeButton}
              testID="offer-fullscreen-close"
              textColor={palette.ink}
            >
              {t('offers.fullscreenClose')}
            </Button>
          </View>

          <View style={styles.fullscreenFrame}>
            {hasMultipleImages ? (
              <GalleryNavButton label={t('offers.previousImage')} name="chevronBackward" onPress={showPreviousImage} fullscreen />
            ) : null}

            <View style={styles.fullscreenImageWrap}>
              <ZoomableImage imageUrl={currentImage} placeholderSymbol={hasMultipleImages ? '▣' : '▤'} />
              <ImageCounter fullscreen selected={selectedImageIndex} total={detailImages.length} />
            </View>

            {hasMultipleImages ? (
              <GalleryNavButton label={t('offers.nextImage')} name="chevronForward" onPress={showNextImage} fullscreen />
            ) : null}
          </View>
        </Surface>
      </NativeBottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    flex: 1,
    gap: spacing.md,
    padding: spacing.xl,
  },
  fullscreenSheet: {
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.md,
    maxHeight: '94%',
    padding: spacing.xl,
    width: '100%',
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  closeButton: {
    alignSelf: 'flex-start',
    flexShrink: 0,
    minHeight: platformTouchFloor,
    minWidth: platformTouchFloor,
  },
  gallery: {
    alignItems: 'center',
    borderRadius: radius.lg,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 220,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  galleryButton: {
    alignItems: 'center',
    borderRadius: radius.full,
    height: platformTouchFloor,
    justifyContent: 'center',
    width: platformTouchFloor,
  },
  galleryButtonDisabled: {
    opacity: 0.35,
  },
  galleryPanel: {
    alignItems: 'center',
    flex: 1,
    height: 200,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  gallerySlide: {
    height: 200,
  },
  galleryImage: {
    height: '100%',
    width: '100%',
  },
  galleryCounter: {
    borderRadius: radius.full,
    bottom: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    position: 'absolute',
    right: spacing.md,
  },
  galleryCounterLabel: {
    color: immersiveInk,
  },
  galleryTouchable: {
    height: platformTouchFloor,
    width: platformTouchFloor,
  },
  gallerySymbol: {
    opacity: 0.45,
  },
  fullscreenFrame: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: 320,
  },
  fullscreenImageWrap: {
    flex: 1,
    minHeight: 320,
    overflow: 'hidden',
    position: 'relative',
  },
  fullscreenPlaceholder: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  fullscreenNavButton: {
    alignItems: 'center',
    borderRadius: radius.full,
    height: platformTouchFloor,
    justifyContent: 'center',
    width: platformTouchFloor,
  },
  fullscreenCounter: {
    bottom: spacing.lg,
    right: spacing.lg,
  },
  zoomSurface: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  zoomImage: {
    height: '100%',
    width: '100%',
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tag: {
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badge: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionContent: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: radius.lg,
    flex: 1,
    minHeight: platformTouchFloor,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  m3Action: {
    margin: 0,
  },
});
