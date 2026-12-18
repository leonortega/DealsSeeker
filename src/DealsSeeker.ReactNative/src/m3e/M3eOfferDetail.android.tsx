/**
 * Offer detail for the Offers surfaces (map and feed) on Android.
 *
 * The detail opens in the shared full-height rising panel (like comments and
 * suggestions) and is composed from the M3E kit: an inline photo gallery, the
 * offer information, description and availability cards, favorite, a comments
 * preview and the pinned directions action. It opens no image viewer: the
 * gallery stays on this surface (OFFERS.DETAIL.ACTIONS.001,
 * OFFERS.PHOTOS.CAROUSEL.001, OFFERS.COMMENTS.001).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Image as RNImage, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Shape, RNHostView } from '@expo/ui/jetpack-compose';
import { align, background, clickable, clip, padding, weight } from '@expo/ui/jetpack-compose/modifiers';
import { OfferAvailabilityVoteType, type OfferCommentDto, type OfferItemDto } from '../api/types';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { avatarEmoji } from '../utils/avatars';
import { formatDistanceMeters, shorten } from '../utils/format';
import { relativeTime } from '../utils/relativeTime';
import { immersiveInk, withAlpha, type Palette } from '../utils/theme';
import { M3eRisingSheet } from './M3eRisingSheet.android';
import {
  Box,
  Column,
  FlowRow,
  Icon,
  Image,
  M3eAvatar,
  M3eButton,
  M3eChip,
  M3eIconButton,
  M3ePromotedPill,
  M3eSnackbar,
  M3eTag,
  M3eText,
  M3eTheme,
  M3E_SHAPE,
  M3E_SPACE,
  m3eClipShape,
  m3eShape,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  height,
  size,
  testIdModifier,
  verticalScroll,
} from './kit.android';
import {
  mapBackdropUriFor,
  referenceBackdropStyle,
  referenceColorsForMode,
  referencePalette,
} from './referenceDesign';
import { m3eAndroidIconSource, type M3eAndroidIconName } from './m3eAndroidIcons.android';
import { OfferPhotoTransition } from './OfferPhotoTransition';

export interface M3eOfferDetailProps {
  offer: OfferItemDto;
  palette: Palette;
  t: (key: string) => string;
  onClose: () => void;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  /** Guest session: contributions answer with a sign-in message (OFFERS.GUEST.001-R5). */
  isGuest?: boolean;
  /** The Promoted/Reported chips open the detail status sheet (APP.M3E.001 `of_detail_status`). */
  onOpenStatusSheet?: (offer: OfferItemDto) => void;
  /** First page of comments for the preview; the comments sheet loads the rest (OFFERS.COMMENTS.001). */
  getComments?: (
    offerId: string,
    limit?: number,
    after?: string | null
  ) => Promise<{ comments: OfferCommentDto[]; hasMore?: boolean; nextCursor?: string | null }>;
  /** Locale used for the comment preview's "time ago" label. */
  language?: string;
}

/** A rounded section container with its leading icon and optional header action. */function SectionCard({
  palette,
  icon,
  title,
  tint,
  trailing,
  children,
}: {
  palette: Palette;
  icon: M3eAndroidIconName;
  title: string;
  tint?: string;
  trailing?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Surface color={tint ?? palette.card} contentColor={palette.ink} shape={m3eShape(M3E_SHAPE.card)} modifiers={[fillMaxWidth()]}>
      <Column
        modifiers={[padding(M3E_SPACE.md, M3E_SPACE.md, M3E_SPACE.md, M3E_SPACE.md)]}
        verticalArrangement={{ spacedBy: M3E_SPACE.sm }}
      >
        <Row
          modifiers={[fillMaxWidth()]}
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: M3E_SPACE.md }}
        >
          <Row
            modifiers={[weight(1)]}
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}
          >
            <Surface
              color={palette.accent}
              contentColor={palette.onAccent}
              shape={Shape.Circle({ radius: 1 })}
              modifiers={[size(32, 32)]}
            >
              <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                <Icon source={m3eAndroidIconSource(icon)} />
              </Box>
            </Surface>
            <M3eText size={16} bold>
              {title}
            </M3eText>
          </Row>
          {trailing}
        </Row>
        {children}
      </Column>
    </Surface>
  );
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
  isGuest = false,
  onOpenStatusSheet,
  getComments,
  language = 'en',
}: M3eOfferDetailProps) {
  const images = (offer.imageUrls?.length ? offer.imageUrls : [offer.imageUrl]).filter(Boolean);
  const [photoIndex, setPhotoIndex] = useState(0);
  // Travel direction of a photo change (next: the old photo leaves left).
  const [photoDirection, setPhotoDirection] = useState<1 | -1>(1);
  const [comments, setComments] = useState<OfferCommentDto[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState(false);
  const [commentsRetryNonce, setCommentsRetryNonce] = useState(0);
  const [gateMessage, setGateMessage] = useState<string | null>(null);

  /** OFFERS.GUEST.001-R5: a guest contribution answers with a sign-in message, no undo. */
  const guarded = (messageKey: string, action: () => void) => () => {
    if (isGuest) {
      setGateMessage(t(messageKey));
      return;
    }
    action();
  };
  const activePhoto = Math.min(photoIndex, Math.max(0, images.length - 1));
  const imageUri = useOfferImageUri(images[activePhoto]);

  // A new offer starts its gallery from the first photo.
  useEffect(() => {
    setPhotoIndex(0);
  }, [offer.offerId]);

  // The preview is the first page of comments; the sheet owns the full list.
  useEffect(() => {
    if (!getComments) {
      return;
    }
    let active = true;
    setCommentsLoading(true);
    setCommentsError(false);
    getComments(offer.offerId, 1)
      .then((response) => {
        if (active) {
          setComments(response.comments);
        }
      })
      .catch(() => {
        if (active) {
          setComments([]);
          setCommentsError(true);
        }
      })
      .finally(() => {
        if (active) {
          setCommentsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [getComments, offer.offerId, commentsRetryNonce]);

  function movePhoto(delta: number) {
    if (images.length < 2) {
      return;
    }
    setPhotoDirection(delta < 0 ? -1 : 1);
    setPhotoIndex((previous) => (previous + delta + images.length) % images.length);
  }

  // A horizontal drag changes the photo; a vertical one stays with the page
  // scroll (activeOffsetX activates only sideways, failOffsetY yields to it).
  const gesture = Gesture.Pan()
    .runOnJS(true)
    .enabled(images.length > 1)
    .activeOffsetX([-24, 24])
    .failOffsetY([-24, 24])
    .onEnd((event) => {
      if (event.translationX < -48) {
        movePhoto(1);
      } else if (event.translationX > 48) {
        movePhoto(-1);
      }
    });

  const preview = comments[0];
  const available = offer.isActive && offer.positiveAvailabilityCount >= offer.negativeAvailabilityCount;
  // The detail presents the approved reference design (APP.THEME.001-R21):
  // authored backdrop colors, peach/mint section cards and authored actions.
  const surfacePalette = referencePalette(palette);
  const refColors = referenceColorsForMode(palette.mode);
  const tagPalette = { ...surfacePalette, accentText: refColors.ink };

  return (
    // The detail shares the full-height rising panel of comments and
    // suggestions, so it has the whole window and the same close and drag paths.
    <M3eRisingSheet
      title={t('offers.details')}
      closeLabel={t('common.close')}
      palette={surfacePalette}
      testIDPrefix="m3e-offer-detail"
      onClose={onClose}
    >
      <GestureDetector gesture={gesture}>
        <View style={{ flex: 1 }} testID="m3e-offer-detail">
          <RNImage
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            source={{ uri: mapBackdropUriFor(palette.mode) }}
            resizeMode="stretch"
            style={referenceBackdropStyle}
          />
          <M3eTheme palette={surfacePalette}>
            <Column modifiers={[fillMaxSize(), background('transparent')]}>
              {/* The page scrolls below the panel header; the directions action stays pinned. */}
              <Column
                modifiers={[weight(1), verticalScroll(), padding(M3E_SPACE.lg, 80, M3E_SPACE.lg, M3E_SPACE.lg)]}
                verticalArrangement={{ spacedBy: M3E_SPACE.lg }}
              >
              {/* Inline photo gallery with its counter and dots. */}
              <Column modifiers={[fillMaxWidth()]} verticalArrangement={{ spacedBy: M3E_SPACE.sm }}>
                <Box modifiers={[fillMaxWidth(), height(288)]}>
                  {imageUri ? (
                    // The photo change slides the old image out and the new one
                    // in, so the gallery is hosted from React Native inside the
                    // designed photo slot (APP.MOTION.001-R3/R9).
                    <RNHostView modifiers={[fillMaxSize(), clip(m3eClipShape(M3E_SHAPE.card))]}>
                      <OfferPhotoTransition
                        accessibilityLabel={t('offers.offerImage')}
                        direction={photoDirection}
                        radius={M3E_SHAPE.card}
                        uri={imageUri}
                        testID="m3e-detail-photo"
                      />
                    </RNHostView>
                  ) : (
                    <Surface
                      color={surfacePalette.panelAlt}
                      shape={m3eShape(M3E_SHAPE.card)}
                      modifiers={[fillMaxSize()]}
                    >
                      <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                        <M3eText color={surfacePalette.inkMuted} size={12}>
                          {t('offers.offerImage')}
                        </M3eText>
                      </Box>
                    </Surface>
                  )}
                  <Box modifiers={[align('bottomStart'), padding(M3E_SPACE.sm, M3E_SPACE.sm, M3E_SPACE.sm, M3E_SPACE.sm)]}>
                    <Surface color={palette.overlay} contentColor={immersiveInk} shape={Shape.Pill({})}>
                      <Row
                        modifiers={[padding(M3E_SPACE.sm, M3E_SPACE.xs, M3E_SPACE.sm, M3E_SPACE.xs)]}
                        verticalAlignment="center"
                        horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}
                      >
                        <Icon source={m3eAndroidIconSource('photo_library')} />
                        <M3eText size={12}>{`${activePhoto + 1}/${Math.max(images.length, 1)}`}</M3eText>
                      </Row>
                    </Surface>
                  </Box>
                  {images.length > 1 ? (
                    <Box modifiers={[align('centerEnd'), padding(M3E_SPACE.sm, M3E_SPACE.sm, M3E_SPACE.sm, M3E_SPACE.sm)]}>
                      <Surface
                        color={withAlpha('#000000', '99')}
                        contentColor="#ffffff"
                        shape={Shape.Circle({ radius: 1 })}
                        modifiers={[size(48, 48)]}
                      >
                        <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                          <M3eIconButton
                            icon="arrow_forward"
                            label={t('offers.nextPhoto')}
                            variant="standard"
                            onClick={() => movePhoto(1)}
                            testID="m3e-detail-photo-next"
                          />
                        </Box>
                      </Surface>
                    </Box>
                  ) : null}
                </Box>
                {images.length > 1 ? (
                  <Row modifiers={[fillMaxWidth()]} verticalAlignment="center" horizontalArrangement="center">
                    {images.map((_, dot) => (
                      <Box key={dot} modifiers={[padding(M3E_SPACE.xs, 0, M3E_SPACE.xs, 0)]}>
                        <Surface
                          color={dot === activePhoto ? palette.accent : palette.border}
                          shape={Shape.Circle({ radius: 1 })}
                          modifiers={[size(dot === activePhoto ? 10 : 8, dot === activePhoto ? 10 : 8)]}
                        />
                      </Box>
                    ))}
                  </Row>
                ) : null}
              </Column>

              {/* Offer information. */}
              <Column modifiers={[fillMaxWidth()]} verticalArrangement={{ spacedBy: M3E_SPACE.xs }}>
                <M3eText size={28} bold maxLines={2}>
                  {shorten(offer.description, 60)}
                </M3eText>
                <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}>
                  <Icon source={m3eAndroidIconSource('location_on')} />
                  <M3eText color={surfacePalette.inkMuted} size={14}>
                    {`${formatDistanceMeters(offer.distanceMeters)} · ${offer.businessName}`}
                  </M3eText>
                </Row>
                {offer.tags.length > 0 ? (
                  <FlowRow
                    horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}
                    verticalArrangement={{ spacedBy: M3E_SPACE.sm }}
                  >
                    {offer.tags.map((tag) => (
                      <M3eTag key={tag} palette={tagPalette} label={`#${tag}`} />
                    ))}
                  </FlowRow>
                ) : null}
                {offer.isPromoted || offer.isReported ? (
                  <Row horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
                    {offer.isPromoted ? (
                      <M3ePromotedPill
                        label={t('offers.promoted')}
                        onClick={() => onOpenStatusSheet?.(offer)}
                        testID="m3e-detail-promoted"
                      />
                    ) : null}
                    {offer.isReported ? (
                      <M3eChip
                        icon="report"
                        label={t('offers.reported')}
                        onClick={() => onOpenStatusSheet?.(offer)}
                        variant="tonal"
                      />
                    ) : null}
                  </Row>
                ) : null}
              </Column>

              {/* Description. */}
              <SectionCard icon="description" palette={surfacePalette} tint={refColors.accentSoft} title={t('add.description')}>
                <M3eText size={14}>{offer.description}</M3eText>
              </SectionCard>

              {/* Availability with the two votes and Report. */}
              <SectionCard
                icon="check_circle"
                palette={surfacePalette}
                tint={refColors.mintSoft}
                title={t('offers.available')}
                trailing={
                  <Surface
                    color={palette.success}
                    contentColor={palette.onAccent}
                    shape={Shape.Pill({})}
                  >
                    <Box modifiers={[padding(M3E_SPACE.md, M3E_SPACE.xs, M3E_SPACE.md, M3E_SPACE.xs)]}>
                      <M3eText size={12} bold>
                        {available ? t('offers.availableNow') : t('offers.action.unavailable')}
                      </M3eText>
                    </Box>
                  </Surface>
                }
              >
                <Row modifiers={[fillMaxWidth()]} horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
                  <M3eButton
                    icon="thumb_up"
                    label={String(offer.positiveAvailabilityCount)}
                    variant="tonal"
                    disabled={offer.hasCurrentUserVoted}
                    onClick={guarded('offers.guest.vote', () => onVote(offer, 1))}
                    modifiers={[weight(1)]}
                    testID="m3e-detail-vote-up"
                  />
                  <M3eButton
                    icon="thumb_down"
                    label={String(offer.negativeAvailabilityCount)}
                    variant="tonal"
                    disabled={offer.hasCurrentUserVoted}
                    onClick={guarded('offers.guest.vote', () => onVote(offer, 2))}
                    modifiers={[weight(1)]}
                    testID="m3e-detail-vote-down"
                  />
                  {/* The widest share: its label is words, not a count, so it
                      keeps one line instead of truncating at large font scales. */}
                  <M3eButton
                    icon="report"
                    label={t('offers.action.report')}
                    variant="tonal"
                    onClick={guarded('offers.guest.report', () => onReport(offer))}
                    modifiers={[weight(2)]}
                    maxLines={1}
                    testID="m3e-detail-report"
                  />
                </Row>
              </SectionCard>

              {/* Favorite. */}
              <Surface
                color={refColors.accentSoft}
                contentColor={surfacePalette.ink}
                shape={Shape.Pill({})}
                modifiers={[
                  fillMaxWidth(),
                  clickable(guarded('offers.guest.favorite', () => onFavorite(offer))),
                  testIdModifier('m3e-detail-favorite'),
                ]}
              >
                <Box
                  contentAlignment="center"
                  modifiers={[fillMaxWidth(), padding(M3E_SPACE.md, M3E_SPACE.md, M3E_SPACE.md, M3E_SPACE.md)]}
                >
                  <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
                    <Icon source={m3eAndroidIconSource('favorite')} />
                    <M3eText size={15} bold>
                      {offer.isFavorite ? t('offers.favoriteRemove') : t('offers.action.favorite')}
                    </M3eText>
                  </Row>
                </Box>
              </Surface>

              {gateMessage ? (
                <M3eSnackbar
                  message={gateMessage}
                  containerColor={surfacePalette.inverseSurface}
                  contentColor={surfacePalette.inverseOnSurface}
                  testID="m3e-detail-gate-message"
                />
              ) : null}

              {/* Comments preview; the header opens the full sheet. */}
              <SectionCard
                icon="chat"
                palette={surfacePalette}
                tint={refColors.accentSoft}
                title={t('comments.title')}
                trailing={
                  <M3eButton
                    label={t('offers.comments.seeAll')}
                    variant="text"
                    width="auto"
                    onClick={() => onComments(offer)}
                    testID="m3e-detail-comments-all"
                  />
                }
              >
                {commentsLoading ? (
                  <Surface
                    color={surfacePalette.panelAlt}
                    shape={m3eShape(M3E_SHAPE.card)}
                    modifiers={[fillMaxWidth(), height(52)]}
                  />
                ) : commentsError ? (
                  <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
                    <M3eText color={surfacePalette.inkMuted} size={13}>
                      {t('comments.loadFailed')}
                    </M3eText>
                    <M3eButton
                      label={t('offers.retry')}
                      onClick={() => setCommentsRetryNonce((nonce) => nonce + 1)}
                      testID="m3e-detail-comments-retry"
                      variant="text"
                      width="auto"
                    />
                  </Row>
                ) : preview ? (
                  <Row verticalAlignment="top" horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
                    <M3eAvatar avatar={avatarEmoji(preview.avatarId)} diameter={34} />
                    <Column modifiers={[weight(1)]} verticalArrangement={{ spacedBy: M3E_SPACE.xs }}>
                      <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}>
                        <M3eText size={14} bold>
                          {preview.displayName}
                        </M3eText>
                        <M3eText color={surfacePalette.inkMuted} size={12}>
                          {relativeTime(preview.createdAtUtc, language, t)}
                        </M3eText>
                      </Row>
                      <M3eText size={14}>{shorten(preview.body, 140)}</M3eText>
                    </Column>
                  </Row>
                ) : (
                  <M3eText color={surfacePalette.inkMuted} size={13}>
                    {t('comments.empty')}
                  </M3eText>
                )}
              </SectionCard>
            </Column>

            {/* Pinned primary action. */}
            <Box modifiers={[fillMaxWidth(), padding(M3E_SPACE.lg, M3E_SPACE.sm, M3E_SPACE.lg, M3E_SPACE.lg)]}>
              <M3eButton
                icon="directions"
                label={t('offers.action.directions')}
                onClick={() => onDirections(offer)}
                testID="m3e-detail-directions"
              />
            </Box>
            </Column>
          </M3eTheme>
        </View>
      </GestureDetector>
    </M3eRisingSheet>
  );
}
