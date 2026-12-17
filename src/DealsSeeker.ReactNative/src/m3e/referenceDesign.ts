/**
 * The approved reference design shared by the pre-session account surfaces (APP.THEME.001-R21):
 * Login, Create User, and the password recovery surface opened from Login.
 *
 * These surfaces present the authored backdrop, filled pill fields with leading icon chips and
 * authored action colors, independent of the active scheme within each appearance. The light
 * authored colors are the true design in light appearance; in dark appearance the same design
 * presents its designed dark counterpart (APP.THEME.001-R23): deep charcoal surfaces, tonal
 * fields, orange primary actions and dark green/mint secondary accents over the dark backdrop
 * variant — designed, not inverted. Colors are authored once here so every surface using the
 * reference design stays identical within its appearance.
 */
import { Shape } from '@expo/ui/jetpack-compose';
import { Image as RNImage, StyleSheet } from 'react-native';
import type { Palette } from '../utils/theme';

/** Pale blue fill of the circular help chip (APP.M3E.001-R11). */
export const HELP_CHIP_COLOR = '#eaf3fa';

export const REFERENCE_COLORS = {
  background: '#fffbf3',
  fieldFill: '#fbf2e4',
  mintChip: '#ddeee2',
  mintSoft: '#e6f1e8',
  ink: '#2e2a24',
  inkMuted: '#7a6f62',
  accent: '#e85d04',
  accentSoft: '#fde7d8',
  accentInk: '#9a3b00',
  line: '#ddd2c2',
  dividerText: '#97897b',
  iconGreen: '#14663c',
  sageLine: '#9db8a8',
  sageInk: '#5f7a6a',
  promotedRed: '#d92d20',
  helpChip: '#eaf3fa',
  helpInk: '#2e2a24',
  roseChip: '#fde7d8',
} as const;

/**
 * The designed dark counterpart of the reference colors (APP.THEME.001-R23): deep charcoal
 * surfaces instead of pure black, tonal charcoal fields, dark green/mint chips, saturated
 * orange primary actions, slate-blue help chips and rose-brown back chips. Every text pairing
 * meets 4.5:1 and essential glyphs 3:1 against its surface.
 */
export const REFERENCE_COLORS_DARK = {
  background: '#101211',
  fieldFill: '#26292e',
  mintChip: '#224636',
  mintSoft: '#1c2b24',
  ink: '#f4f0e9',
  inkMuted: '#bdb7ae',
  accent: '#ec6a12',
  accentSoft: '#5c2d12',
  accentInk: '#ffb38a',
  line: '#6d727b',
  dividerText: '#aaa59d',
  iconGreen: '#a5dcbc',
  sageLine: '#46685a',
  sageInk: '#a9cbb8',
  promotedRed: '#d92d20',
  helpChip: '#26394d',
  helpInk: '#c2dcf5',
  roseChip: '#5a2e1a',
} as const;

export type ReferenceMode = 'light' | 'dark';

/** The authored reference colors for one appearance. */
export function referenceColorsForMode(mode: ReferenceMode) {
  return mode === 'dark' ? REFERENCE_COLORS_DARK : REFERENCE_COLORS;
}

/** Rose fill of the circular back/close top chips (APP.M3E.001-R11), light appearance. */
export const ROSE_CHIP_COLOR = REFERENCE_COLORS.roseChip;

/** Top circular chip containers/content per appearance: pale blue help, rose back/close. */
export function topChipColorsForMode(mode: ReferenceMode) {
  const c = referenceColorsForMode(mode);
  return {
    help: { container: c.helpChip, content: c.helpInk },
    rose: { container: c.roseChip, content: c.ink },
  };
}

/** The reference palette for the palette's appearance: authored colors replace the scheme roles. */
export function referencePalette(palette: Palette): Palette {
  const c = referenceColorsForMode(palette.mode);
  return {
    ...palette,
    background: c.background,
    panel: c.fieldFill,
    panelAlt: c.mintSoft,
    card: c.background,
    border: c.line,
    ink: c.ink,
    inkMuted: c.inkMuted,
    accent: c.accent,
    accentMuted: c.accentSoft,
    accentText: c.accentInk,
    onAccent: '#ffffff',
    secondary: c.mintChip,
    onSecondary: c.iconGreen,
    tertiary: c.iconGreen,
    onTertiary: c.mintChip,
    // Selected filter pills: mint container in light, brown-orange container in dark (R23 map reference).
    tertiaryContainer: palette.mode === 'dark' ? c.accentSoft : c.mintChip,
    onTertiaryContainer: palette.mode === 'dark' ? c.accentInk : c.ink,
  };
}

/** Pill shape of the reference fields. */
export const referenceFieldShape = Shape.RoundedCorner({
  cornerRadii: { topStart: 28, topEnd: 28, bottomStart: 28, bottomEnd: 28 },
});

/** The leading icon sits inside a mint circle chip on the reference fields. */
export const referenceLeadingChip = {
  container: REFERENCE_COLORS.mintChip,
  content: REFERENCE_COLORS.iconGreen,
};

/** The leading chip for one appearance: pale mint in light, dark green with a mint glyph in dark. */
export function referenceLeadingChipForMode(mode: ReferenceMode) {
  const c = referenceColorsForMode(mode);
  return { container: c.mintChip, content: c.iconGreen };
}

/** The reference fields are plain filled pills: no underline indicator in the resting state. */
export const referenceFieldColors = {
  focusedContainerColor: REFERENCE_COLORS.fieldFill,
  unfocusedContainerColor: REFERENCE_COLORS.fieldFill,
  errorContainerColor: REFERENCE_COLORS.fieldFill,
  focusedIndicatorColor: REFERENCE_COLORS.fieldFill,
  unfocusedIndicatorColor: REFERENCE_COLORS.fieldFill,
  disabledIndicatorColor: REFERENCE_COLORS.fieldFill,
  cursorColor: REFERENCE_COLORS.accent,
};

/** The filled-pill field colors for one appearance (tonal charcoal fill in dark). */
export function referenceFieldColorsForMode(mode: ReferenceMode) {
  const c = referenceColorsForMode(mode);
  return {
    focusedContainerColor: c.fieldFill,
    unfocusedContainerColor: c.fieldFill,
    errorContainerColor: c.fieldFill,
    focusedIndicatorColor: c.fieldFill,
    unfocusedIndicatorColor: c.fieldFill,
    disabledIndicatorColor: c.fieldFill,
    cursorColor: c.accent,
  };
}

export const referenceBackdropUri =
  RNImage.resolveAssetSource(require('../../assets/brand/login-bg.png'))?.uri ?? 'login-bg';

export const mapBackdropUri =
  RNImage.resolveAssetSource(require('../../assets/brand/map-bg.png'))?.uri ?? 'map-bg';

/** Dark backdrop variants: muted orange/green organic shapes over deep charcoal. */
const referenceBackdropDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/login-bg-dark.png'))?.uri ?? 'login-bg-dark';
const mapBackdropDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/map-bg-dark.png'))?.uri ?? 'map-bg-dark';

/** The Login backdrop artwork for one appearance. */
export function referenceBackdropUriFor(mode: ReferenceMode): string {
  return mode === 'dark' ? referenceBackdropDarkUri : referenceBackdropUri;
}

/** The shared map backdrop artwork for one appearance. */
export function mapBackdropUriFor(mode: ReferenceMode): string {
  return mode === 'dark' ? mapBackdropDarkUri : mapBackdropUri;
}

/** Picks the light or dark variant of an authored illustration pair. */
export function artUriForMode(mode: ReferenceMode, lightUri: string, darkUri: string): string {
  return mode === 'dark' ? darkUri : lightUri;
}

export const favHeartUri =
  RNImage.resolveAssetSource(require('../../assets/brand/fav-heart.png'))?.uri ?? 'fav-heart';

export const favBagUri =
  RNImage.resolveAssetSource(require('../../assets/brand/fav-bag.png'))?.uri ?? 'fav-bag';

export const favHeartDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/fav-heart-dark.png'))?.uri ?? 'fav-heart-dark';

export const favBagDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/fav-bag-dark.png'))?.uri ?? 'fav-bag-dark';

export const referenceHeroUri =
  RNImage.resolveAssetSource(require('../../assets/brand/login-hero.png'))?.uri ?? 'login-hero';

/** State illustrations in the fav-empty style (APP.M3E.001-R14); sources in `m3e-build/illustrations/`. */
export const stateOffersEmptyUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-offers-empty.png'))?.uri ?? 'state-offers-empty';

export const stateNoResultsUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-no-results.png'))?.uri ?? 'state-no-results';

export const stateNoPositionUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-no-position.png'))?.uri ?? 'state-no-position';

export const stateOfflineUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-offline.png'))?.uri ?? 'state-offline';

export const stateErrorUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-error.png'))?.uri ?? 'state-error';

export const stateCommentsUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-comments.png'))?.uri ?? 'state-comments';

export const stateMyOffersUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-my-offers.png'))?.uri ?? 'state-my-offers';

export const stateLocationSearchUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-location-search.png'))?.uri ?? 'state-location-search';

export const stateFavoritesErrorUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-favorites-error.png'))?.uri ?? 'state-favorites-error';

/** Dark variants of the state illustrations: muted shapes on charcoal, brand glyphs kept vivid. */
export const stateOffersEmptyDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-offers-empty-dark.png'))?.uri ?? 'state-offers-empty-dark';
export const stateNoResultsDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-no-results-dark.png'))?.uri ?? 'state-no-results-dark';
export const stateNoPositionDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-no-position-dark.png'))?.uri ?? 'state-no-position-dark';
export const stateOfflineDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-offline-dark.png'))?.uri ?? 'state-offline-dark';
export const stateErrorDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-error-dark.png'))?.uri ?? 'state-error-dark';
export const stateCommentsDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-comments-dark.png'))?.uri ?? 'state-comments-dark';
export const stateMyOffersDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-my-offers-dark.png'))?.uri ?? 'state-my-offers-dark';
export const stateLocationSearchDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-location-search-dark.png'))?.uri ?? 'state-location-search-dark';
export const stateFavoritesErrorDarkUri =
  RNImage.resolveAssetSource(require('../../assets/brand/state-favorites-error-dark.png'))?.uri ?? 'state-favorites-error-dark';

/**
 * Bleeds past the screen padding that hosts the frame so the authored backdrop reaches the
 * screen edges like the reference artwork; the screen itself clips the overflow.
 */
export const referenceBackdropStyle = StyleSheet.create({
  backdrop: {
    bottom: -48,
    left: -48,
    position: 'absolute',
    right: -48,
    top: -48,
  },
}).backdrop;
