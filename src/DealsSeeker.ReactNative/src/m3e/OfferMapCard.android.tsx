/**
 * The shared offer card of the standard Offers list (APP.M3E.001-R11), used by the Map
 * presentation and by Favorites: photo with its corner indicator, title, address line,
 * tag pills, distance/availability line and the trailing action in the opposite tint.
 * Cards alternate peach and mint tints; tags, indicator and trailing button take the
 * opposite tint — rose on a mint card, mint on a peach card.
 */
import { Shape } from '@expo/ui/jetpack-compose';
import { align, clickable, clip, rotate, weight } from '@expo/ui/jetpack-compose/modifiers';
import type { OfferItemDto } from '../api/types';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { formatDistanceMeters, shorten } from '../utils/format';
import type { Palette } from '../utils/theme';
import {
  Box,
  Column,
  FlowRow,
  Icon,
  Image,
  M3eIconButton,
  M3ePromotedPill,
  M3eTag,
  M3eText,
  M3E_SHAPE,
  M3E_SPACE,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  offset,
  padding,
  size,
  testIdModifier,
  m3eClipShape,
  m3eShape,
} from './kit.android';
import { m3eAndroidIconSource, type M3eAndroidIconName } from './m3eAndroidIcons.android';
import { referenceColorsForMode } from './referenceDesign';

/** A small bar at the list edge that says more offers continue in that direction (OFFERS.MAP.001-R24). */
export function ListEdgeIndicator({
  direction,
  palette,
  testIDPrefix = 'of_map',
}: {
  direction: 'up' | 'down';
  palette: Palette;
  testIDPrefix?: string;
}) {
  return (
    <Surface
      color={palette.card}
      contentColor={palette.ink}
      shape={Shape.Pill({})}
      modifiers={[
        align(direction === 'up' ? 'topCenter' : 'bottomCenter'),
        // The down indicator lifts clear of the floating footer pill, which now
        // stands taller and higher than the list band's bottom edge.
        ...(direction === 'down' ? [offset(0, -20)] : []),
        size(56, 22),
        testIdModifier(`${testIDPrefix}:list-${direction}`),
      ]}
    >
      <Box
        contentAlignment="center"
        modifiers={[fillMaxSize(), ...(direction === 'up' ? [rotate(180)] : [])]}
      >
        <Icon source={m3eAndroidIconSource('expand_more')} />
      </Box>
    </Surface>
  );
}

export interface OfferMapCardProps {
  offer: OfferItemDto;
  index: number;
  palette: Palette;
  t: (key: string) => string;
  /** Selected rows show the check language on the indicator (Favorites). */
  selected?: boolean;
  onPress: () => void;
  /** Optional trailing action (directions); favorites cards present none. */
  trailingIcon?: M3eAndroidIconName;
  trailingLabel?: string;
  onTrailing?: () => void;
  /** Optional second trailing action stacked under the first (Favorites' view-detail eye). */
  secondaryTrailingIcon?: M3eAndroidIconName;
  secondaryTrailingLabel?: string;
  onSecondaryTrailing?: () => void;
  /**
   * Replaces the distance/availability line when the list has no distance to
   * show (owned offers): the label stands with a status dot.
   */
  metaLabel?: string;
  metaTone?: 'neutral' | 'success' | 'warning';
  testIDPrefix?: string;
}

/** One offer as a card in the standard list: photo, indicator, address, tags and status. */
export function OfferMapCard({
  offer,
  index,
  palette,
  t,
  selected = false,
  onPress,
  trailingIcon,
  trailingLabel,
  onTrailing,
  secondaryTrailingIcon,
  secondaryTrailingLabel,
  onSecondaryTrailing,
  metaLabel,
  metaTone = 'neutral',
  testIDPrefix = 'm3e-offers-map-row',
}: OfferMapCardProps) {
  const imageUri = useOfferImageUri(offer.imageUrl ?? offer.imageUrls?.[0]);
  const available = offer.isActive && offer.positiveAvailabilityCount >= offer.negativeAvailabilityCount;
  const mintCard = index % 2 === 1;
  const refColors = referenceColorsForMode(palette.mode);
  const oppositeTint = mintCard ? refColors.accentSoft : refColors.mintSoft;
  const tagPalette = { ...palette, accentMuted: oppositeTint, accentText: refColors.ink };
  const metaColor =
    metaTone === 'success'
      ? palette.success
      : metaTone === 'warning'
        ? palette.accentText
        : palette.inkMuted;
  return (
    <Surface
      color={mintCard ? refColors.mintSoft : palette.accentMuted}
      contentColor={palette.ink}
      shape={m3eShape(M3E_SHAPE.card)}
      modifiers={[fillMaxWidth()]}
    >
      <Box
        modifiers={[
          clickable(onPress),
          testIdModifier(`${testIDPrefix}-${index}`),
        ]}
      >
        <Row
          modifiers={[padding(M3E_SPACE.sm, M3E_SPACE.sm, M3E_SPACE.sm, M3E_SPACE.sm)]}
          verticalAlignment="top"
          horizontalArrangement={{ spacedBy: M3E_SPACE.md }}
        >
          {/* The photo is a rounded square with the position indicator at its corner. */}
          <Box modifiers={[size(118, 118)]}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                contentScale="crop"
                modifiers={[fillMaxSize(), clip(m3eClipShape(M3E_SHAPE.card))]}
              />
            ) : (
              <Surface color={palette.panelAlt} shape={m3eShape(M3E_SHAPE.card)} modifiers={[fillMaxSize()]} />
            )}
            <Box modifiers={[align('topStart')]}>
              <Surface
                color={oppositeTint}
                contentColor={palette.ink}
                shape={Shape.Circle({ radius: 1 })}
                modifiers={[size(24, 24)]}
              >
                <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                  {selected ? (
                    <Icon source={m3eAndroidIconSource('check')} modifiers={[size(16, 16)]} />
                  ) : (
                    <M3eText size={12} bold>
                      {String(index + 1)}
                    </M3eText>
                  )}
                </Box>
              </Surface>
            </Box>
          </Box>

          <Column modifiers={[weight(1)]} verticalArrangement={{ spacedBy: M3E_SPACE.xs }}>
            <M3eText size={16} bold maxLines={1}>
              {shorten(offer.title?.trim() || offer.description, 42)}
            </M3eText>
            {/* The location icon leads the address line. */}
            <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}>
              <Icon source={m3eAndroidIconSource('location_on')} />
              <M3eText color={palette.inkMuted} size={13} maxLines={1}>
                {offer.businessName}
              </M3eText>
            </Row>
            {(offer.tags ?? []).length > 0 ? (
              <FlowRow
                horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}
                verticalArrangement={{ spacedBy: M3E_SPACE.xs }}
              >
                {(offer.tags ?? []).map((tag) => (
                  <M3eTag key={tag} label={`#${tag}`} palette={tagPalette} />
                ))}
              </FlowRow>
            ) : null}
            <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.sm }}>
              {metaLabel ? (
                <>
                  <Surface
                    color={metaColor}
                    shape={Shape.Circle({ radius: 1 })}
                    modifiers={[size(8, 8)]}
                  />
                  <M3eText color={metaColor} size={12}>
                    {metaLabel}
                  </M3eText>
                </>
              ) : (
                <>
                  <M3eText color={palette.inkMuted} size={12}>
                    {formatDistanceMeters(offer.distanceMeters ?? 0)}
                  </M3eText>
                  <Surface
                    color={available ? palette.success : palette.danger}
                    shape={Shape.Circle({ radius: 1 })}
                    modifiers={[size(8, 8)]}
                  />
                  <M3eText color={available ? palette.success : palette.danger} size={12}>
                    {available ? t('offers.availableNow') : t('offers.action.unavailable')}
                  </M3eText>
                </>
              )}
            </Row>
            {/* The promoted marker under the distance and availability line, in the
                card's own small space below it, so the photo and layout stay intact. */}
            {offer.isPromoted ? <M3ePromotedPill compact label={t('offers.promoted')} /> : null}
            {offer.isReported ? (
              <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: M3E_SPACE.xs }}>
                <Icon source={m3eAndroidIconSource('report')} modifiers={[size(16, 16)]} />
                <M3eText color={palette.danger} size={12}>
                  {t('offers.reported')}
                </M3eText>
              </Row>
            ) : null}
          </Column>

          {trailingIcon || secondaryTrailingIcon ? (
            <Column verticalArrangement={{ spacedBy: 8 }}>
              {trailingIcon ? (
                <Surface
                  color={oppositeTint}
                  contentColor={palette.ink}
                  shape={Shape.Circle({ radius: 1 })}
                  modifiers={[size(48, 48)]}
                >
                  <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                    <M3eIconButton
                      icon={trailingIcon}
                      label={trailingLabel ?? ''}
                      variant="standard"
                      onClick={onTrailing}
                      testID={`${testIDPrefix}-${index}:trailing`}
                    />
                  </Box>
                </Surface>
              ) : null}
              {secondaryTrailingIcon ? (
                <Surface
                  color={oppositeTint}
                  contentColor={palette.ink}
                  shape={Shape.Circle({ radius: 1 })}
                  modifiers={[size(48, 48)]}
                >
                  <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                    <M3eIconButton
                      icon={secondaryTrailingIcon}
                      label={secondaryTrailingLabel ?? ''}
                      variant="standard"
                      onClick={onSecondaryTrailing}
                      testID={`${testIDPrefix}-${index}:secondary`}
                    />
                  </Box>
                </Surface>
              ) : null}
            </Column>
          ) : null}
        </Row>
      </Box>
    </Surface>
  );
}
