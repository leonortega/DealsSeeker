import type { ReactNode } from 'react';
import { memo, useEffect, useMemo, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Badge, Button, Card, Chip, IconButton, Text, TouchableRipple } from 'react-native-paper';
import { Badge as ExpoBadge, Host, Text as ExpoText } from '@expo/ui/jetpack-compose';
import { testID as expoTestID } from '@expo/ui/jetpack-compose/modifiers';
import { OfferAvailabilityVoteType, OfferItemDto } from '../api/types';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { useApp } from '../hooks/useApp';
import { formatDistanceMeters, shorten } from '../utils/format';
import { isSvgImageUri } from '../utils/images';
import { radius, spacing } from '../theme';
import { platformTouchFloor } from '../utils/layout';
import { immersiveInk } from '../utils/theme';
import { ImmersiveActionIconGlyph } from './ImmersiveActionGlyphs';
import { OfferActionGlyph, OFFER_ACTION_GLYPHS, OFFER_ACTION_LABEL_KEYS } from './OfferActionVocabulary';

interface OfferCardProps {
  offer: OfferItemDto;
  query: string;
  onFavorite: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
  onReport: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onOpenDetail: (offer: OfferItemDto) => void;
  onComments: (offer: OfferItemDto) => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelection?: (offerId: string) => void;
  compact?: boolean;
}

interface M3CardActionProps {
  accessibilityLabel: string;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
  children?: ReactNode;
  disabled?: boolean;
  glyph: ReactNode;
  onPress: () => void;
  style: StyleProp<ViewStyle>;
  testID: string;
}

function HighlightedDescription({ description, query }: { description: string; query: string }) {
  const { palette } = useApp();
  const words = useMemo(
    () => Array.from(new Set(query.split(/\s+/u).map((word) => word.trim()).filter(Boolean))),
    [query]
  );
  const reduced = useMemo(() => shorten(description), [description]);
  const parts = useMemo(() => {
    if (words.length === 0) {
      return [reduced];
    }
    const pattern = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
    return reduced.split(new RegExp(`(${pattern})`, 'giu'));
  }, [reduced, words]);

  if (words.length === 0) {
    return (
      <Text variant="bodyMedium" style={{ color: palette.ink }}>
        {reduced}
      </Text>
    );
  }

  return (
    <Text variant="bodyMedium" style={{ color: palette.ink }}>
      {parts.map((part, index) => {
        const highlighted = words.some((word) => part.toLowerCase() === word.toLowerCase());
        return (
          <Text
            key={`${part}-${index}`}
            style={highlighted ? { backgroundColor: palette.accentMuted, color: palette.accentText } : undefined}
          >
            {part}
          </Text>
        );
      })}
    </Text>
  );
}

function M3CardAction({
  accessibilityLabel,
  accessibilityState,
  children,
  disabled,
  glyph,
  onPress,
  style,
  testID,
}: M3CardActionProps) {
  const { palette } = useApp();
  return (
    <TouchableRipple
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      disabled={disabled}
      onPress={onPress}
      rippleColor={palette.accent}
      style={style}
      testID={testID}
    >
      <View style={styles.actionContent}>
        <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
          <Button children={null} icon={() => glyph} onPress={onPress} style={styles.m3Action} />
        </View>
        {children}
      </View>
    </TouchableRipple>
  );
}

function VisualBadges({ promoted, reported }: { promoted: boolean; reported: boolean }) {
  const { palette, t } = useApp();
  return (
    <View style={styles.badgeRow}>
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

function CardTags({ tags }: { tags: string[] }) {
  const { palette } = useApp();
  return (
    <View style={styles.tags}>
      {tags.slice(0, 4).map((tag) => (
        <Chip
          key={tag}
          style={[styles.tag, { backgroundColor: palette.panel, borderColor: palette.border }]}
          textStyle={{ color: palette.inkMuted }}
        >
          {tag}
        </Chip>
      ))}
    </View>
  );
}

interface CardActionsProps {
  offer: OfferItemDto;
  stackActions: boolean;
  onComments: (offer: OfferItemDto) => void;
  onDirections: (offer: OfferItemDto) => void;
  onFavorite: (offer: OfferItemDto) => void;
}

function CardActions({ offer, stackActions, onComments, onDirections, onFavorite }: CardActionsProps) {
  const { palette, preferences, t } = useApp();
  const actionStyle = [styles.actionButton, !stackActions && styles.actionButtonRow];
  return (
    <View style={[styles.actions, stackActions && styles.actionsStacked]}>
      <M3CardAction
        accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.directions)}
        glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.directions} prominent testID="offer-action-glyph" />}
        onPress={() => onDirections(offer)}
        style={[...actionStyle, { backgroundColor: palette.accentMuted }]}
        testID="offer-card-action-directions"
      >
        <Text variant="labelLarge" style={[styles.actionLabel, { color: palette.accentText }]}>
          {preferences.navigationMode === 'car' ? t('offers.directions.car') : t('offers.directions.walk')}
        </Text>
      </M3CardAction>
      <M3CardAction
        accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.favorite)}
        accessibilityState={{ selected: offer.isFavorite }}
        glyph={<OfferActionGlyph active={offer.isFavorite} glyph={OFFER_ACTION_GLYPHS.favorite} testID="offer-action-glyph" />}
        onPress={() => onFavorite(offer)}
        style={[...actionStyle, { backgroundColor: offer.isFavorite ? palette.accentMuted : palette.panel }]}
        testID="offer-card-action-favorite"
      >
        <Text
          variant="labelLarge"
          style={[styles.actionLabel, { color: offer.isFavorite ? palette.accentText : palette.ink }]}
        >
          {t('offers.favorite')}
        </Text>
      </M3CardAction>
      <M3CardAction
        accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.comments)}
        glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.comments} testID="offer-action-glyph" />}
        onPress={() => onComments(offer)}
        style={[...actionStyle, { backgroundColor: palette.panel }]}
        testID="offer-card-action-comments"
      >
        <Text variant="labelLarge" style={[styles.actionLabel, { color: palette.ink }]}>
          {t('offers.action.comments')}
        </Text>
      </M3CardAction>
    </View>
  );
}

interface MaintenanceActionsProps {
  offer: OfferItemDto;
  onReport: (offer: OfferItemDto) => void;
  onVote: (offer: OfferItemDto, vote: OfferAvailabilityVoteType) => void;
}

function MaintenanceActions({ offer, onReport, onVote }: MaintenanceActionsProps) {
  const { palette, t } = useApp();
  const voteStyle = [
    styles.voteButton,
    { backgroundColor: palette.panel },
    offer.hasCurrentUserVoted && styles.disabled,
  ];
  return (
    <View style={[styles.voteSection, { borderColor: palette.border }]}>
      <Text variant="labelLarge" style={{ color: palette.ink }}>
        {t('offers.available')}
      </Text>
      <View style={styles.voteRow}>
        <M3CardAction
          accessibilityLabel={`${t('offers.action.available')} ${offer.positiveAvailabilityCount}`}
          accessibilityState={{ disabled: offer.hasCurrentUserVoted }}
          disabled={offer.hasCurrentUserVoted}
          glyph={<ImmersiveActionIconGlyph kind="votePositive" />}
          onPress={() => onVote(offer, 1)}
          style={voteStyle}
          testID="offer-card-vote-available"
        >
          <View style={styles.voteContent}>
            <Text variant="labelLarge" style={{ color: palette.ink }}>
              {offer.positiveAvailabilityCount}
            </Text>
          </View>
        </M3CardAction>
        <M3CardAction
          accessibilityLabel={`${t('offers.action.unavailable')} ${offer.negativeAvailabilityCount}`}
          accessibilityState={{ disabled: offer.hasCurrentUserVoted }}
          disabled={offer.hasCurrentUserVoted}
          glyph={<ImmersiveActionIconGlyph kind="voteNegative" />}
          onPress={() => onVote(offer, 2)}
          style={voteStyle}
          testID="offer-card-vote-unavailable"
        >
          <View style={styles.voteContent}>
            <Text variant="labelLarge" style={{ color: palette.ink }}>
              {offer.negativeAvailabilityCount}
            </Text>
          </View>
        </M3CardAction>
        <M3CardAction
          accessibilityLabel={t('offers.report')}
          glyph={<ImmersiveActionIconGlyph kind={OFFER_ACTION_GLYPHS.report} />}
          onPress={() => onReport(offer)}
          style={[styles.voteButton, { backgroundColor: palette.panel }]}
          testID="offer-card-report"
        >
          <View style={styles.voteContent}>
            <Text variant="labelLarge" style={{ color: palette.ink }}>
              {t('offers.report')}
            </Text>
          </View>
        </M3CardAction>
      </View>
    </View>
  );
}

function OfferCardRow({
  offer,
  query,
  onFavorite,
  onVote,
  onReport,
  onDirections,
  onOpenDetail,
  onComments,
  selectionMode = false,
  selected = false,
  onToggleSelection,
  compact = false,
}: OfferCardProps) {
  const { palette, preferences, t } = useApp();
  const { width } = useWindowDimensions();
  const stackActions = width < 720;
  const imageUri = useOfferImageUri(offer.imageUrl);
  const canRenderImage = Boolean(imageUri) && !isSvgImageUri(imageUri);
  const [imageFailed, setImageFailed] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    setMaintenanceOpen(false);
  }, [imageUri, offer.offerId]);

  return (
    <Card style={styles.card}>
      {selectionMode ? (
        <TouchableRipple
          accessibilityLabel={`${t('offers.select')} ${offer.businessName}`}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          onPress={() => onToggleSelection?.(offer.offerId)}
          rippleColor={palette.accent}
          style={styles.selectionToggle}
          testID="offer-card-selection"
        >
          <Text variant="labelLarge" style={{ color: palette.ink }}>
            {selected ? '✓' : '○'}
          </Text>
        </TouchableRipple>
      ) : null}
      <TouchableRipple
        accessibilityLabel={t('offers.openDetail')}
        accessibilityRole="button"
        style={[styles.visual, { backgroundColor: palette.accentMuted, height: compact ? 88 : 160 }]}
        onPress={() => onOpenDetail(offer)}
        onLongPress={() => onOpenDetail(offer)}
        rippleColor={palette.accent}
      >
        <View style={styles.visualContent}>
          {canRenderImage && !imageFailed ? (
            <Image
              accessible
              accessibilityLabel={t('offers.offerImage')}
              contentFit="cover"
              source={{ uri: imageUri ?? undefined }}
              style={styles.visualImage}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View
              style={[styles.visualPlaceholder, { backgroundColor: palette.panel, borderColor: palette.border }]}
            >
              <Text variant="labelSmall" style={{ color: palette.inkMuted }}>
                {t('add.photoPlaceholder')}
              </Text>
            </View>
          )}
          <VisualBadges promoted={offer.isPromoted} reported={offer.isReported} />
          <View style={styles.visualMeta}>
            <Host colorScheme={palette.mode === 'dark' ? 'dark' : 'light'} matchContents>
                              <ExpoBadge containerColor={palette.overlay} contentColor={immersiveInk} modifiers={[expoTestID('offer-card-distance-badge')]}>
                <ExpoText color={immersiveInk}>{formatDistanceMeters(offer.distanceMeters)}</ExpoText>
              </ExpoBadge>
            </Host>
            {offer.imageUrls.length > 1 ? (
              <Host colorScheme={palette.mode === 'dark' ? 'dark' : 'light'} matchContents>
                <ExpoBadge containerColor={palette.overlay} contentColor={immersiveInk} modifiers={[expoTestID('offer-card-image-count-badge')]}>
                  <ExpoText color={immersiveInk}>{String(offer.imageUrls.length)}</ExpoText>
                </ExpoBadge>
              </Host>
            ) : null}
          </View>
        </View>
      </TouchableRipple>

      <Card.Content style={styles.body}>
        <Text variant="titleLarge" style={{ color: palette.ink }}>
          {offer.businessName}
        </Text>
        <HighlightedDescription description={offer.description} query={query} />

        {offer.tags.length > 0 ? <CardTags tags={offer.tags} /> : null}

        <Text variant="bodySmall" style={{ color: palette.inkMuted }}>
          {t('offers.distance')}: {formatDistanceMeters(offer.distanceMeters)}
        </Text>
        {offer.isReported ? (
          <Text variant="bodySmall" style={{ color: palette.danger }}>
            {t('offers.reportedWarning')}
          </Text>
        ) : null}

        {compact ? (
          <M3CardAction
            accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.directions)}
            glyph={<OfferActionGlyph glyph={OFFER_ACTION_GLYPHS.directions} prominent testID="offer-action-glyph" />}
            onPress={() => onDirections(offer)}
            style={[styles.actionButton, { backgroundColor: palette.accentMuted }]}
            testID="offer-card-action-directions"
          >
            <Text variant="labelLarge" style={[styles.actionLabel, { color: palette.accentText }]}>
              {preferences.navigationMode === 'car' ? t('offers.directions.car') : t('offers.directions.walk')}
            </Text>
          </M3CardAction>
        ) : (
          <>
            <CardActions
              offer={offer}
              stackActions={stackActions}
              onComments={onComments}
              onDirections={onDirections}
              onFavorite={onFavorite}
            />

            <IconButton
              accessibilityLabel={t('offers.action.more')}
              accessibilityRole="button"
              accessibilityState={{ expanded: maintenanceOpen }}
              icon={() => (
                <Text variant="labelLarge" style={[styles.actionLabel, { color: palette.ink }]}>
                  {t('offers.cardMoreActions')}
                </Text>
              )}
              onPress={() => setMaintenanceOpen((current) => !current)}
              style={[styles.actionButton, { backgroundColor: palette.panelAlt }]}
              testID="offer-card-more"
            />
            {maintenanceOpen ? (
              <MaintenanceActions offer={offer} onReport={onReport} onVote={onVote} />
            ) : null}
          </>
        )}
      </Card.Content>
    </Card>
  );
}

export const OfferCard = memo(OfferCardRow);

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  selectionToggle: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    borderRadius: radius.full,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    minWidth: platformTouchFloor,
  },
  visual: {
    height: 160,
    overflow: 'hidden',
    padding: spacing.md,
    position: 'relative',
  },
  visualContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  visualImage: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  visualPlaceholder: {
    alignItems: 'center',
    borderWidth: 1,
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  visualMeta: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'flex-end',
    marginTop: 'auto',
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  metaChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  body: {
    gap: spacing.sm,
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
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionsStacked: {
    flexDirection: 'column',
    gap: spacing.sm,
  },
  actionContent: {
    alignItems: 'center',
    gap: spacing.xs,
    justifyContent: 'center',
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: radius.md,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  actionButtonRow: {
    flex: 1,
  },
  m3Action: {
    margin: 0,
  },
  actionLabel: {
    textAlign: 'center',
  },
  voteSection: {
    borderTopWidth: 1,
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  voteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  voteContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  voteButton: {
    alignItems: 'center',
    borderRadius: radius.md,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  disabled: {
    opacity: 0.45,
  },
});
