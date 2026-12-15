/**
 * The approved reference design shared by the pre-session account surfaces (APP.THEME.001-R21):
 * Login, Create User, and the password recovery surface opened from Login.
 *
 * These surfaces present the authored backdrop, filled pill fields with leading icon chips and
 * authored action colors identically in both appearances, independent of the active scheme. The
 * colors are authored once here so every surface using the reference design stays identical.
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
  guestText: '#453c31',
  iconGreen: '#14663c',
  sageLine: '#9db8a8',
  sageInk: '#5f7a6a',
  promotedRed: '#d92d20',
} as const;

/** Rose fill of the circular back/close top chips (APP.M3E.001-R11). */
export const ROSE_CHIP_COLOR = REFERENCE_COLORS.accentSoft;

/** The fixed reference palette: the active scheme's roles replaced by the authored colors. */
export function referencePalette(palette: Palette): Palette {
  return {
    ...palette,
    background: REFERENCE_COLORS.background,
    panel: REFERENCE_COLORS.fieldFill,
    panelAlt: REFERENCE_COLORS.mintSoft,
    card: REFERENCE_COLORS.background,
    border: REFERENCE_COLORS.line,
    ink: REFERENCE_COLORS.ink,
    inkMuted: REFERENCE_COLORS.inkMuted,
    accent: REFERENCE_COLORS.accent,
    accentMuted: REFERENCE_COLORS.accentSoft,
    accentText: REFERENCE_COLORS.accentInk,
    onAccent: '#ffffff',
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

export const referenceBackdropUri =
  RNImage.resolveAssetSource(require('../../assets/brand/login-bg.png'))?.uri ?? 'login-bg';

export const mapBackdropUri =
  RNImage.resolveAssetSource(require('../../assets/brand/map-bg.png'))?.uri ?? 'map-bg';

export const favHeartUri =
  RNImage.resolveAssetSource(require('../../assets/brand/fav-heart.png'))?.uri ?? 'fav-heart';

export const favBagUri =
  RNImage.resolveAssetSource(require('../../assets/brand/fav-bag.png'))?.uri ?? 'fav-bag';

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
