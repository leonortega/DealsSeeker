/**
 * APP.M3E.001-R14 standing-state heroes: the authored backdrop of the frame
 * carries a state illustration above the title and hint, with the designed
 * recovery action below (the `sh_fav_empty` pattern of R11, generalized).
 * The illustrations are decorative; the heading text carries the meaning.
 */
import type { M3eFrameExtra } from './frame.android';
import {
  Box,
  Column,
  Image,
  M3eText,
  Surface,
  M3E_SHAPE,
  fillMaxSize,
  fillMaxWidth,
  height,
  m3eShape,
  testIdModifier,
} from './kit.android';
import {
  REFERENCE_COLORS,
  stateErrorUri,
  stateFavoritesErrorUri,
  stateMyOffersUri,
  stateNoPositionUri,
  stateNoResultsUri,
  stateOffersEmptyUri,
  stateOfflineUri,
} from './referenceDesign';

export interface StateHeroHeading {
  title: string;
  hints: string[];
}

const STATE_HERO_URIS: Record<string, string> = {
  of_empty: stateOffersEmptyUri,
  of_no_results: stateNoResultsUri,
  of_no_position: stateNoPositionUri,
  st_offline: stateOfflineUri,
  st_error: stateErrorUri,
  ac_my_offers_empty: stateMyOffersUri,
  sh_fav_error: stateFavoritesErrorUri,
};

/** Illustration + centered heading extras for a full-canvas state frame. */
export function stateHeroExtras(frameId: string, heading: StateHeroHeading): M3eFrameExtra[] {
  const uri = STATE_HERO_URIS[frameId];
  if (!uri) {
    return [];
  }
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
            <M3eText size={20} bold color={REFERENCE_COLORS.ink}>
              {heading.title}
            </M3eText>
          </Box>
          {heading.hints.map((hint) => (
            <Box key={hint} contentAlignment="center" modifiers={[fillMaxWidth()]}>
              <M3eText size={14} color={REFERENCE_COLORS.inkMuted} align="center">
                {hint}
              </M3eText>
            </Box>
          ))}
        </Column>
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
