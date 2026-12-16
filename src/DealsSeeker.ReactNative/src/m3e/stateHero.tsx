/**
 * APP.M3E.001-R14 standing-state heroes: the authored backdrop of the frame
 * carries a state illustration above the title and hint, with the designed
 * recovery action below (the `sh_fav_empty` pattern of R11, generalized).
 * The illustrations are decorative; the heading text carries the meaning.
 */
import { Shape } from '@expo/ui/jetpack-compose';
import type { M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  Icon,
  Image,
  M3eText,
  Row,
  Surface,
  M3E_SHAPE,
  fillMaxSize,
  fillMaxWidth,
  height,
  m3eShape,
  padding,
  size,
  testIdModifier,
  weight,
} from './kit.android';
import { m3eAndroidIconSource, type M3eAndroidIconName } from './m3eAndroidIcons.android';
import {
  artUriForMode,
  referenceColorsForMode,
  stateErrorDarkUri,
  stateErrorUri,
  stateFavoritesErrorDarkUri,
  stateFavoritesErrorUri,
  stateMyOffersDarkUri,
  stateMyOffersUri,
  stateNoPositionDarkUri,
  stateNoPositionUri,
  stateNoResultsDarkUri,
  stateNoResultsUri,
  stateOffersEmptyDarkUri,
  stateOffersEmptyUri,
  stateOfflineDarkUri,
  stateOfflineUri,
  type ReferenceMode,
} from './referenceDesign';

export interface StateHeroHeading {
  title: string;
  hints: string[];
}

const STATE_HERO_URIS: Record<string, { light: string; dark: string }> = {
  of_empty: { light: stateOffersEmptyUri, dark: stateOffersEmptyDarkUri },
  of_no_results: { light: stateNoResultsUri, dark: stateNoResultsDarkUri },
  of_no_position: { light: stateNoPositionUri, dark: stateNoPositionDarkUri },
  st_offline: { light: stateOfflineUri, dark: stateOfflineDarkUri },
  st_error: { light: stateErrorUri, dark: stateErrorDarkUri },
  ac_my_offers_empty: { light: stateMyOffersUri, dark: stateMyOffersDarkUri },
  sh_fav_error: { light: stateFavoritesErrorUri, dark: stateFavoritesErrorDarkUri },
};

/** Illustration + centered heading extras for a full-canvas state frame. */
export function stateHeroExtras(frameId: string, heading: StateHeroHeading, mode: ReferenceMode = 'light'): M3eFrameExtra[] {
  const hero = STATE_HERO_URIS[frameId];
  if (!hero) {
    return [];
  }
  const uri = artUriForMode(mode, hero.light, hero.dark);
  const c = referenceColorsForMode(mode);
  return [
    {
      id: `${frameId}:hero`,
      x: 86,
      y: 96,
      width: 240,
      height: 140,
      render: () => (
        <Image source={{ uri }} contentScale="fit" modifiers={[fillMaxSize()]} />
      ),
    },
    {
      id: `${frameId}:hero-heading`,
      x: 16,
      y: 246,
      width: 380,
      height: 84,
      render: () => (
        <Column verticalArrangement={{ spacedBy: 8 }}>
          <Box contentAlignment="center" modifiers={[fillMaxWidth()]}>
            <M3eText size={20} bold color={c.ink}>
              {heading.title}
            </M3eText>
          </Box>
          {heading.hints.map((hint) => (
            <Box key={hint} contentAlignment="center" modifiers={[fillMaxWidth()]}>
              <M3eText size={14} color={c.inkMuted} align="center">
                {hint}
              </M3eText>
            </Box>
          ))}
        </Column>
      ),
    },
  ];
}

/**
 * Completion text inside a colored container with a leading icon, for the
 * thanks/published frames whose designed text parts stand down
 * (APP.M3E.001-R15). The designed actions below the container stay bound.
 */
export function completionTextExtras(
  frameId: string,
  icon: M3eAndroidIconName,
  heading: StateHeroHeading,
  mode: ReferenceMode = 'light'
): M3eFrameExtra[] {
  const c = referenceColorsForMode(mode);
  return [
    {
      id: `${frameId}:completion`,
      x: 16,
      y: 96,
      width: 380,
      // Room for a wrapped title plus three-line hints at large text sizes;
      // the designed action below starts at y=270.
      height: 164,
      render: () => (
        <Surface color={c.mintSoft} shape={m3eShape(M3E_SHAPE.card)} modifiers={[fillMaxSize()]}>
          <Row
            modifiers={[fillMaxSize(), padding(20, 20, 20, 20)]}
            verticalAlignment="center"
            horizontalArrangement={{ spacedBy: 16 }}
          >
            <Surface
              color={c.accent}
              contentColor="#ffffff"
              shape={Shape.Circle({ radius: 1 })}
              modifiers={[size(56, 56)]}
            >
              <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                <Icon source={m3eAndroidIconSource(icon)} modifiers={[size(28, 28)]} />
              </Box>
            </Surface>
            <Column modifiers={[weight(1)]} verticalArrangement={{ spacedBy: 6 }}>
              {heading.title ? (
                <M3eText size={20} bold color={c.ink}>
                  {heading.title}
                </M3eText>
              ) : null}
              {heading.hints.map((hint) => (
                <M3eText key={hint} size={14} color={c.inkMuted} maxLines={3}>
                  {hint}
                </M3eText>
              ))}
            </Column>
          </Row>
        </Surface>
      ),
    },
  ];
}

/** One centered state illustration for sheet bands (comments, location search). */
export function StateHeroImage({ uri, imageHeight = 110 }: { uri: string; imageHeight?: number }) {
  return (
    <Box contentAlignment="center" modifiers={[fillMaxWidth(), height(imageHeight)]}>
      <Image source={{ uri }} contentScale="fit" modifiers={[fillMaxSize()]} />
    </Box>
  );
}

/** Gray preview rows standing in for content that is still loading. */
export function StateSkeletonRows({
  color,
  rows = 3,
  rowHeight = 56,
  testID,
}: {
  color: string;
  rows?: number;
  rowHeight?: number;
  testID?: string;
}) {
  return (
    <Column
      verticalArrangement={{ spacedBy: 12 }}
      modifiers={testID ? [testIdModifier(testID)] : undefined}
    >
      {Array.from({ length: rows }, (_, index) => (
        <Surface
          key={index}
          color={color}
          shape={m3eShape(M3E_SHAPE.card)}
          modifiers={[fillMaxWidth(), height(rowHeight)]}
        />
      ))}
    </Column>
  );
}
