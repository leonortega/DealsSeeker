import {
  LayoutChangeEvent,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Card,
  Chip,
  IconButton,
  Text,
  TouchableRipple,
} from 'react-native-paper';
import { OfferAvailabilityVoteType, OfferItemDto } from '../api/types';
import { useApp } from '../hooks/useApp';
import { OfferFeedSkeleton } from './OfferFeedSkeleton';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { isSvgImageUri, resolveOfferImageUri } from '../utils/images';
import { formatDistanceMeters, shorten } from '../utils/format';
import { formatCoverageDistance } from './CoverageDistanceControl';
import { resolveFeedRestoreIndex } from '../utils/feedPosition';
import { radius, spacing } from '../theme';
import { platformTouchFloor } from '../utils/layout';
import { openDirections } from '../utils/maps';
import {
  ensureMinContrast,
  immersiveDot,
  immersiveInk,
  immersiveInkMuted,
  immersivePhotoNav,
  immersiveScrim,
  immersiveTagSurface,
} from '../utils/theme';
import { ImmersiveActionIconGlyph } from './ImmersiveActionGlyphs';
import { OFFER_ACTION_LABEL_KEYS } from './OfferActionVocabulary';
import { ImmersiveFeedTab } from './ImmersiveFeedTabs';
import { ImmersiveSearchOverlay } from './ImmersiveSearchOverlay';
import { OfferTopBar } from './OfferTopBar';
import { PlatformTabIcon } from './PlatformTabIcon';

export const NARROW_BREAKPOINT = 768;

export function shouldShowImmersiveCaptions(availableHeight: number, fontScale = 1) {
  return fontScale < 1.4 && availableHeight >= 560;
}

type RailGlyph = 'comments' | 'directions' | 'favorite' | 'report' | 'voteNegative' | 'votePositive';

interface FeedProps {
  offers: OfferItemDto[];
  onRadiusChange: (radiusMeters: number) => void;
  radiusMeters: number;
  query: string;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  onSearch: (query: string) => void;
  feedTab: ImmersiveFeedTab;
  loading?: boolean;
  onFeedTabChange: (tab: ImmersiveFeedTab) => void;
  headerControl?: ReactNode;
  helpControl?: ReactNode;
  returnFocusRef?: RefObject<unknown>;
  onOpenSearchDestination: () => void;
  selectionMode?: boolean;
  selectedOfferIds?: string[];
  onToggleSelection?: (offerId: string) => void;
  onExitSelection?: () => void;
}

interface OfferPageProps {
  offer: OfferItemDto;
  showCaptions: boolean;
  showPhotoArrows: boolean;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelection?: (offerId: string) => void;
}

type OfferActions = Pick<
  OfferPageProps,
  'offer' | 'showCaptions' | 'onFavorite' | 'onVote' | 'onReport' | 'onDirections' | 'onComments'
>;

function ImmersiveEmptyState({ onWiden }: { onWiden: () => void }) {
  const { isAuthenticated, openAddOffer, palette, t } = useApp();

  return (
    <Card
      accessibilityLiveRegion="polite"
      mode="contained"
      style={[styles.emptyState, { backgroundColor: palette.backdrop }]}
      testID="immersive-empty-state"
    >
      <Text variant="headlineSmall" style={{ color: palette.ink }}>
        {t('offers.emptyTitle')}
      </Text>
      <Text variant="bodyMedium" style={{ color: palette.inkMuted }}>
        {t('offers.emptyHint')}
      </Text>
      <Button
        accessibilityLabel={t('offers.createFirstOffer')}
        accessibilityRole="button"
        buttonColor={palette.accent}
        mode="contained"
        onPress={() => {
          if (isAuthenticated) {
            openAddOffer();
          }
        }}
        style={styles.emptyAction}
        textColor={palette.onAccent}
      >
        {t('offers.createFirstOffer')}
      </Button>
      <Button
        accessibilityLabel={t('offers.widenSearch')}
        accessibilityRole="button"
        mode="text"
        onPress={onWiden}
        style={styles.emptyAction}
        textColor={palette.accentText}
      >
        {t('offers.widenSearch')}
      </Button>
    </Card>
  );
}

function RailActionButton({
  accessibilityLabel,
  disabled,
  glyph,
  label,
  onPress,
  prominent,
  selected,
  testID,
  count,
  showLabel = true,
}: {
  accessibilityLabel: string;
  disabled?: boolean;
  glyph: RailGlyph;
  label: string;
  onPress: () => void;
  prominent?: boolean;
  selected?: boolean;
  testID: string;
  count?: number;
  showLabel?: boolean;
}) {
  const { palette } = useApp();
  const icon = () => <ImmersiveActionIconGlyph active={selected} kind={glyph} prominent={prominent} />;

  return (
    <TouchableRipple
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      rippleColor={palette.accent}
      style={[styles.railAction, disabled && styles.disabled]}
      testID={testID}
    >
      <View style={styles.railActionContent}>
        <View
          testID={prominent ? 'rail-primary-action' : 'rail-secondary-action'}
          style={[
            styles.railButton,
            {
              backgroundColor: prominent
                ? ensureMinContrast(palette.accent, palette.backdrop, 3)
                : palette.panel,
            },
          ]}
        >
          <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
            {prominent ? (
              <Button children={null} icon={icon} onPress={onPress} style={styles.railM3Button} />
            ) : (
              <IconButton disabled={disabled} icon={icon} onPress={onPress} style={styles.railM3Button} />
            )}
          </View>
        </View>
        {count === undefined ? null : (
          <Text variant="labelSmall" style={[styles.railCount, { color: immersiveInkMuted }]}>
            {count}
          </Text>
        )}
        {showLabel ? (
          <Text variant="labelSmall" style={[styles.railCaption, { color: immersiveInkMuted }]}>
            {label}
          </Text>
        ) : null}
      </View>
    </TouchableRipple>
  );
}

function ImmersiveOfferImage({ imageUrl }: { imageUrl: string }) {
  const { palette, t } = useApp();
  const imageUri = useOfferImageUri(imageUrl);
  const canRenderImage = Boolean(imageUri) && !isSvgImageUri(imageUri);
  const [imageFailed, setImageFailed] = useState(false);

  if (canRenderImage && !imageFailed) {
    return (
      <Image
        accessible
        accessibilityLabel={t('offers.offerImage')}
        contentFit="cover"
        source={{ uri: imageUri ?? undefined }}
        testID="offer-image"
        style={[styles.backgroundImage, { backgroundColor: palette.backdrop }]}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <View
      style={[
        styles.backgroundImage,
        { alignItems: 'center', backgroundColor: palette.backdrop, justifyContent: 'center' },
      ]}
    >
      <Card
        mode="contained"
        style={[styles.placeholderPanel, { backgroundColor: palette.panel, borderColor: palette.border }]}
      >
        <Text variant="labelSmall" style={{ color: palette.inkMuted }}>
          {t('add.photoPlaceholder')}
        </Text>
      </Card>
    </View>
  );
}

function MoreActionGlyph() {
  const { palette, t } = useApp();

  return (
    <View>
      <View style={[styles.railButton, { backgroundColor: palette.panel }]}>
        <Text variant="titleLarge" style={{ color: palette.ink }}>
          …
        </Text>
      </View>
      <Text variant="labelSmall" style={[styles.railCaption, { color: immersiveInkMuted }]}>
        {t('offers.action.more')}
      </Text>
    </View>
  );
}

function MoreActions({ offer, showCaptions, onFavorite, onVote, onReport, onDirections, onComments }: OfferActions) {
  const { palette, t } = useApp();

  return (
    <Card
      elevation={1}
      style={[styles.morePanel, { backgroundColor: palette.panel, borderColor: palette.border }]}
    >
      {!showCaptions ? (
        <>
          <RailActionButton
            accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.directions)}
            glyph="directions"
            label={t(OFFER_ACTION_LABEL_KEYS.directions)}
            onPress={() => void onDirections(offer)}
            prominent
            testID="rail-action-directions"
          />
          <RailActionButton
            accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.favorite)}
            glyph="favorite"
            label={t(OFFER_ACTION_LABEL_KEYS.favorite)}
            onPress={() => onFavorite(offer)}
            selected={offer.isFavorite}
            testID="rail-action-favorite"
          />
          <RailActionButton
            accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.comments)}
            glyph="comments"
            label={t(OFFER_ACTION_LABEL_KEYS.comments)}
            onPress={() => onComments(offer)}
            testID="rail-action-comments"
          />
        </>
      ) : null}
      <RailActionButton
        accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.available)}
        count={offer.positiveAvailabilityCount}
        disabled={offer.hasCurrentUserVoted}
        glyph="votePositive"
        label={t(OFFER_ACTION_LABEL_KEYS.available)}
        onPress={() => onVote(offer, 1)}
        testID="offer-available-button"
      />
      <RailActionButton
        accessibilityLabel={t('offers.action.unavailable')}
        count={offer.negativeAvailabilityCount}
        disabled={offer.hasCurrentUserVoted}
        glyph="voteNegative"
        label={t('offers.action.unavailable')}
        onPress={() => onVote(offer, 2)}
        testID="offer-unavailable-button"
      />
      <RailActionButton
        accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.report)}
        glyph="report"
        label={t(OFFER_ACTION_LABEL_KEYS.report)}
        onPress={() => onReport(offer)}
        testID="rail-action-report"
      />
    </Card>
  );
}

function PhotoNavigation({
  selectedImageIndex,
  imageCount,
  showPhotoArrows,
  onSelect,
}: {
  selectedImageIndex: number;
  imageCount: number;
  showPhotoArrows: boolean;
  onSelect: (index: number) => void;
}) {
     const { palette, t } = useApp();
 
   return (
     <View pointerEvents="box-none" style={styles.immersivePhotoNav}>
      {showPhotoArrows ? (
        <IconButton
          accessibilityLabel={t('offers.previousImage')}
          accessibilityRole="button"
          contentStyle={styles.immersivePhotoNavTouchable}
          icon={() => <PlatformTabIcon color={immersiveInk} name="chevronBackward" size={24} />}
          onPress={() => onSelect(selectedImageIndex - 1)}
          size={24}
          style={styles.immersivePhotoNavButton}
        />
      ) : null}
      <View style={styles.immersivePhotoDots}>
        {Array.from({ length: imageCount }, (_, index) => (
          <TouchableRipple
            key={`photo-dot-${index}`}
            accessibilityLabel={`${t('offers.goToImage')} ${index + 1}`}
            accessibilityRole="button"
            accessibilityState={{ selected: index === selectedImageIndex }}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            onPress={() => onSelect(index)}
            rippleColor={palette.accent}
            style={[
              styles.immersivePhotoDot,
              index === selectedImageIndex ? styles.immersivePhotoDotActive : null,
            ]}
          >
            <View style={styles.immersivePhotoDotFill} />
          </TouchableRipple>
        ))}
      </View>
      {showPhotoArrows ? (
        <IconButton
          accessibilityLabel={t('offers.nextImage')}
          accessibilityRole="button"
          contentStyle={styles.immersivePhotoNavTouchable}
          icon={() => <PlatformTabIcon color={immersiveInk} name="chevronForward" size={24} />}
          onPress={() => onSelect(selectedImageIndex + 1)}
          size={24}
          style={styles.immersivePhotoNavButton}
        />
      ) : null}
    </View>
  );
}

function OfferDetails({
  offer,
  expanded,
  showCaptions,
  onExpand,
}: {
  offer: OfferItemDto;
  expanded: boolean;
  showCaptions: boolean;
  onExpand: () => void;
}) {
  const { palette, t } = useApp();

  return (
    <View style={[styles.bottomOverlayText, showCaptions && styles.bottomOverlayTextWithCaptions]}>
      {offer.isPromoted ? (
        <Chip
          mode="flat"
          style={[styles.badge, { backgroundColor: palette.highlight }]}
          textStyle={{ color: palette.onHighlight }}
        >
          {t('offers.promoted')}
        </Chip>
      ) : null}
      {offer.isReported ? (
        <Chip
          mode="flat"
          style={[styles.badge, { backgroundColor: palette.danger }]}
          textStyle={{ color: palette.onDanger }}
        >
          {t('offers.reported')}
        </Chip>
      ) : null}
      <Text variant="titleLarge" style={styles.businessName}>
        {offer.businessName}
      </Text>
      <Text variant="labelMedium" style={styles.distance}>
        {t('offers.distance')}: {formatDistanceMeters(offer.distanceMeters)}
      </Text>
      <Text variant="bodyMedium" style={styles.description}>
        {expanded ? offer.description : shorten(offer.description, 100)}
      </Text>
      {offer.tags.length > 0 && expanded ? (
        <Text variant="bodySmall" style={styles.tagsText}>
          {offer.tags.map((tag) => `#${tag}`).join(' ')}
        </Text>
      ) : null}
      {!expanded ? (
        <TouchableRipple
          accessibilityLabel={t('offers.more')}
          accessibilityRole="button"
          onPress={onExpand}
          rippleColor={palette.accent}
          style={styles.moreAction}
        >
          <Text variant="labelLarge" style={styles.moreButton}>
            {t('offers.more')}
          </Text>
        </TouchableRipple>
      ) : null}
    </View>
  );
}

function ImmersiveOfferPage({
  offer,
  showCaptions,
  showPhotoArrows,
  onFavorite,
  onVote,
  onReport,
  onDirections,
  onComments,
  selectionMode = false,
  selected = false,
  onToggleSelection,
}: OfferPageProps) {
  const { palette, t } = useApp();
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const sourceImages = Array.isArray(offer.imageUrls) && offer.imageUrls.length > 0 ? offer.imageUrls : [offer.imageUrl];
  const detailImages = sourceImages.filter((imageUrl) => resolveOfferImageUri(imageUrl) !== null);
  const images = detailImages.length > 0 ? detailImages : [offer.imageUrl];
  const hasMultipleImages = images.length > 1;
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [actionsExpanded, setActionsExpanded] = useState(false);
  const [pageWidth, setPageWidth] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const selectedImageIndexRef = useRef(0);
  const pageMeasured = useRef(false);

  const carouselWidth = Math.max(320, pageWidth || viewportWidth - 220);
  const carouselHeight = pageHeight || Math.max(320, viewportHeight);

  function handlePageLayout(event: LayoutChangeEvent) {
    if (pageMeasured.current) {
      return;
    }
    const { width, height } = event.nativeEvent.layout;
    pageMeasured.current = true;
    setPageWidth(width);
    setPageHeight(height);
  }

  function updateSelectedImage(index: number) {
    const nextIndex = Math.max(0, Math.min(index, images.length - 1));
    selectedImageIndexRef.current = nextIndex;
    setSelectedImageIndex(nextIndex);
  }

  function selectImage(index: number) {
    updateSelectedImage(((index % images.length) + images.length) % images.length);
  }

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(hasMultipleImages)
        .activeOffsetX([-12, 12])
        .failOffsetY([-12, 12])
        .onStart(() => runOnJS(setDragOffset)(0))
        .onUpdate((event) => runOnJS(setDragOffset)(event.translationX))
        .onEnd((event) => {
          const threshold = Math.max(40, carouselWidth * 0.18);
          const swipe = Math.abs(event.translationX) > threshold ? Math.sign(event.translationX) : 0;
          runOnJS(setDragOffset)(0);
          if (swipe === 0) {
            return;
          }
          runOnJS(selectImage)(
            (selectedImageIndexRef.current + (swipe < 0 ? 1 : -1) + images.length) % images.length,
          );
        })
        .onFinalize(() => runOnJS(setDragOffset)(0)),
    [carouselWidth, hasMultipleImages, images.length],
  );

  useEffect(() => {
    selectedImageIndexRef.current = 0;
    setSelectedImageIndex(0);
    setDragOffset(0);
    setActionsExpanded(false);
  }, [offer.offerId]);

  const moreActionsProps: OfferActions = {
    offer,
    showCaptions,
    onFavorite,
    onVote,
    onReport,
    onDirections,
    onComments,
  };

  return (
    <View
      testID="immersive-offer-page"
      style={[styles.page, { backgroundColor: palette.backdrop }]}
      onLayout={handlePageLayout}
    >
      {selectionMode ? (
        <TouchableRipple
          accessibilityLabel={`${t('offers.select')} ${offer.businessName}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          onPress={() => onToggleSelection?.(offer.offerId)}
          rippleColor={palette.accent}
          style={styles.selectionToggle}
          testID="immersive-selection-toggle"
        >
          <Text variant="labelLarge" style={{ color: immersiveInk }}>
            {selected ? '✓' : '○'}
          </Text>
        </TouchableRipple>
      ) : null}
      {hasMultipleImages ? (
        <GestureDetector gesture={panGesture}>
          <View
            style={[
              styles.photoTrack,
              {
                height: carouselHeight,
                transform: [{ translateX: -selectedImageIndex * carouselWidth + dragOffset }],
                width: carouselWidth * images.length,
              },
            ]}
          >
            {images.map((imageUrl, index) => (
              <View key={`photo-${index}`} style={{ height: carouselHeight, width: carouselWidth }}>
                <ImmersiveOfferImage imageUrl={imageUrl} />
              </View>
            ))}
          </View>
        </GestureDetector>
      ) : (
        <ImmersiveOfferImage imageUrl={images[0] ?? offer.imageUrl} />
      )}

      <View pointerEvents="none" style={styles.overlay} />

      <View style={[styles.rightRail, showCaptions && styles.rightRailWithCaptions]}>
        <RailActionButton
          accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.directions)}
          glyph="directions"
          label={t(OFFER_ACTION_LABEL_KEYS.directions)}
          onPress={() => void onDirections(offer)}
          prominent
          showLabel={showCaptions}
          testID="rail-action-directions"
        />
        <RailActionButton
          accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.favorite)}
          glyph="favorite"
          label={t(OFFER_ACTION_LABEL_KEYS.favorite)}
          onPress={() => onFavorite(offer)}
          selected={offer.isFavorite}
          showLabel={showCaptions}
          testID="rail-action-favorite"
        />
        <RailActionButton
          accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.comments)}
          glyph="comments"
          label={t(OFFER_ACTION_LABEL_KEYS.comments)}
          onPress={() => onComments(offer)}
          showLabel={showCaptions}
          testID="rail-action-comments"
        />
        <RailActionButton
          accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.available)}
          disabled={offer.hasCurrentUserVoted}
          glyph="votePositive"
          label={t(OFFER_ACTION_LABEL_KEYS.available)}
          onPress={() => onVote(offer, 1)}
          showLabel={showCaptions}
          testID="rail-action-available"
        />
        <IconButton
          accessibilityLabel={t('offers.action.more')}
          accessibilityRole="button"
          accessibilityState={{ expanded: actionsExpanded }}
          icon={MoreActionGlyph}
          onPress={() => setActionsExpanded((current) => !current)}
          style={styles.railAction}
          testID="offer-more-actions"
        />
      </View>
      {actionsExpanded ? <MoreActions {...moreActionsProps} /> : null}

      <View style={styles.bottomOverlay}>
        {hasMultipleImages ? (
          <PhotoNavigation
            imageCount={images.length}
            selectedImageIndex={selectedImageIndex}
            showPhotoArrows={showPhotoArrows}
            onSelect={selectImage}
          />
        ) : null}
        <OfferDetails
          offer={offer}
          expanded={expanded}
          showCaptions={showCaptions}
          onExpand={() => setExpanded(true)}
        />
      </View>
    </View>
  );
}

export function ImmersiveOfferFeed({
  offers,
  onRadiusChange,
  radiusMeters,
  query,
  onFavorite,
  onVote,
  onReport,
  onDirections,
  onComments,
  onSearch,
  feedTab,
  loading = false,
  onFeedTabChange,
  headerControl,
  helpControl,
  returnFocusRef,
  selectionMode = false,
  selectedOfferIds = [],
  onToggleSelection,
  onExitSelection,
  onOpenSearchDestination,
}: FeedProps) {
  const { fontScale, height, width } = useWindowDimensions();
  const { palette, t } = useApp();
  const [searchQuery, setSearchQuery] = useState(query);
  const [searchVisible, setSearchVisible] = useState(false);
  const [feedHeight, setFeedHeight] = useState(0);
  const isNarrow = width < NARROW_BREAKPOINT;
  const pageHeight = Math.max(320, feedHeight || height);
  const listRef = useRef<FlashListRef<OfferItemDto> | null>(null);
  const activeOfferId = useRef<string | null>(null);
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ isViewable?: boolean | null; item: unknown }> }) => {
      const visible = viewableItems.find((token) => token.isViewable);
      activeOfferId.current = (visible?.item as OfferItemDto | undefined)?.offerId ?? null;
    },
  ).current;
  const feedAreaMeasured = useRef(false);

  useEffect(() => {
    const index = resolveFeedRestoreIndex(offers, activeOfferId.current);
    if (index === null) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      listRef.current?.scrollToIndex({ index, animated: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [offers, pageHeight]);

  function handleFeedAreaLayout(event: LayoutChangeEvent) {
    if (feedAreaMeasured.current) {
      return;
    }
    feedAreaMeasured.current = true;
    setFeedHeight(event.nativeEvent.layout.height);
  }

  function handleApplySearch() {
    onSearch(searchQuery);
    setSearchVisible(false);
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.backdrop }]}>
      <View style={styles.contentRow}>
        <View
          testID="immersive-feed-area"
          onLayout={handleFeedAreaLayout}
          style={[styles.feedArea, { backgroundColor: palette.backdrop }]}
        >
          <FlashList
            ref={listRef}
            style={{ flex: 1 }}
            testID="immersive-offer-list"
            data={offers}
            keyExtractor={(item) => item.offerId}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            snapToInterval={pageHeight}
            decelerationRate="fast"
            renderItem={({ item }) => (
              <View style={{ height: pageHeight }}>
                <ImmersiveOfferPage
                  offer={item}
                  showCaptions={shouldShowImmersiveCaptions(pageHeight, fontScale)}
                  showPhotoArrows={!isNarrow}
                  onDirections={onDirections}
                  onFavorite={onFavorite}
                  onComments={onComments}
                  onReport={onReport}
                  onVote={onVote}
                  selectionMode={selectionMode}
                  selected={selectedOfferIds.includes(item.offerId)}
                  onToggleSelection={onToggleSelection}
                />
              </View>
            )}
            ListEmptyComponent={
              loading ? (
                <OfferFeedSkeleton />
              ) : (
                <ImmersiveEmptyState
                  onWiden={() => onRadiusChange(Math.min(radiusMeters + 1000, 10000))}
                />
              )
            }
          />

          <View pointerEvents="box-none" style={styles.topBar}>
            <OfferTopBar
              headerControl={headerControl}
              helpControl={helpControl}
              isNarrow={isNarrow}
              onSearch={() => setSearchVisible(true)}
              palette={palette}
              searchLabel={t('offers.search')}
              title={t('app.title')}
              titleColor={immersiveInk}
            />
            <View style={styles.filterRow} testID="immersive-filter-row">
              <Chip
                accessibilityLabel={`${t('offers.withinDistance')} ${formatCoverageDistance(radiusMeters)}`}
                accessibilityRole="button"
                icon="near-me"
                onPress={onOpenSearchDestination}
                style={styles.filterChip}
                testID="immersive-coverage-summary"
                textStyle={{ color: immersiveInk }}
              >
                {`${t('offers.withinDistance')} ${formatCoverageDistance(radiusMeters)}`}
              </Chip>
              <Chip
                accessibilityLabel={t('offers.favoritesOnly')}
                accessibilityRole="button"
                accessibilityState={{ selected: feedTab === 'favorites' }}
                icon="heart"
                onPress={() => onFeedTabChange(feedTab === 'favorites' ? 'viewAll' : 'favorites')}
                selected={feedTab === 'favorites'}
                style={styles.filterChip}
                testID="immersive-favorites-only"
                textStyle={{ color: immersiveInk }}
              >
                {t('offers.favoritesOnly')}
              </Chip>
              {selectionMode ? (
                <IconButton
                  accessibilityLabel={t('offers.batchDone')}
                  accessibilityRole="button"
                  icon="check"
                  iconColor={immersiveInk}
                  onPress={onExitSelection}
                  style={styles.filterChip}
                  testID="immersive-selection-done"
                />
              ) : null}
            </View>
          </View>
        </View>
      </View>

      <ImmersiveSearchOverlay
        onChangeQuery={setSearchQuery}
        onChangeRadius={onRadiusChange}
        onClose={() => setSearchVisible(false)}
        onSearch={handleApplySearch}
        query={searchQuery}
        returnFocusRef={returnFocusRef}
        radiusMeters={radiusMeters}
        visible={searchVisible}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentRow: {
    flex: 1,
    flexDirection: 'row',
  },
  feedArea: {
    flex: 1,
    position: 'relative',
  },
  topBar: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 2,
  },
  filterRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  filterChip: {
    backgroundColor: immersiveTagSurface,
  },
  selectionToggle: {
    alignItems: 'center',
    borderRadius: radius.full,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    minWidth: platformTouchFloor,
    position: 'absolute',
    right: spacing.md,
    top: 150,
    zIndex: 3,
  },
  page: {
    flex: 1,
    position: 'relative',
  },
  backgroundImage: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  placeholderPanel: {
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.lg,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  photoTrack: {
    flexDirection: 'row',
    left: 0,
    position: 'absolute',
    top: 0,
  },
  overlay: {
    backgroundColor: immersiveScrim,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  railAction: {
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: platformTouchFloor,
    minWidth: platformTouchFloor,
  },
  railActionContent: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  railM3Button: {
    margin: 0,
  },
  railButton: {
    alignItems: 'center',
    borderRadius: radius.lg,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    minWidth: 52,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  railCount: {
    marginTop: spacing.xs,
  },
  railCaption: {
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  rightRail: {
    alignItems: 'center',
    bottom: 140,
    gap: spacing.md,
    position: 'absolute',
    right: spacing.sm,
  },
  rightRailWithCaptions: {
    right: spacing.lg,
  },
  morePanel: {
    borderWidth: 1,
    borderRadius: radius.xl,
    bottom: 220,
    gap: spacing.sm,
    padding: spacing.sm,
    position: 'absolute',
    right: 84,
    zIndex: 4,
  },
  bottomOverlay: {
    bottom: spacing.lg,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  bottomOverlayText: {
    paddingLeft: spacing.md,
    paddingRight: 70,
  },
  bottomOverlayTextWithCaptions: {
    paddingRight: 110,
  },
  businessName: {
    color: immersiveInk,
  },
  distance: {
    color: immersiveInk,
    marginTop: spacing.xs,
  },
  description: {
    color: immersiveInk,
    marginTop: spacing.sm,
  },
  tagsText: {
    color: immersiveInk,
    marginTop: spacing.sm,
  },
  tag: {
    backgroundColor: immersiveTagSurface,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  moreAction: {
    justifyContent: 'center',
    minHeight: platformTouchFloor,
  },
  moreButton: {
    color: immersiveInk,
    marginTop: spacing.sm,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.md,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  emptyAction: {
    alignItems: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    minHeight: platformTouchFloor,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  disabled: {
    opacity: 0.45,
  },
  immersivePhotoNav: {
    alignItems: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  immersivePhotoNavButton: {
    backgroundColor: immersivePhotoNav,
    borderRadius: radius.full,
    height: platformTouchFloor,
    width: platformTouchFloor,
  },
  immersivePhotoNavTouchable: {
    height: platformTouchFloor,
    width: platformTouchFloor,
  },
  immersivePhotoDots: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  immersivePhotoDot: {
    backgroundColor: immersiveDot,
    borderRadius: radius.full,
    height: 8,
    width: 8,
  },
  immersivePhotoDotActive: {
    backgroundColor: immersiveInk,
    height: 10,
    width: 10,
  },
  immersivePhotoDotFill: {
    borderRadius: radius.full,
    height: '100%',
    width: '100%',
  },
});
