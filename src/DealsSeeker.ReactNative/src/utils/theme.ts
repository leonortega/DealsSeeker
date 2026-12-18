import { ThemeMode } from '../api/types';

export interface Palette {
  mode: 'light' | 'dark';
  background: string;
  backgroundRaised: string;
  panel: string;
  panelAlt: string;
  card: string;
  border: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentMuted: string;
  accentText: string;
  onAccent: string;
  onDanger: string;
  footerActive: string;
  highlight: string;
  onHighlight: string;
  success: string;
  danger: string;
  shadow: string;
  overlay: string;
  backdrop: string;
  /** Inverse surface roles for elevated transient surfaces (snackbars). */
  inverseSurface: string;
  inverseOnSurface: string;
  /** Remaining Material 3 roles (APP.THEME.001-R18/R23): chips, tertiary accents, error containers, scrim. */
  secondary: string;
  onSecondary: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  errorContainer: string;
  onErrorContainer: string;
  scrim: string;
  surfaceTint: string;
}

const tangerineLight: Palette = {
  mode: 'light',
  background: '#faf8f5',
  backgroundRaised: '#f1ede7',
  panel: '#ffffff',
  panelAlt: '#e7f7f1',
  card: '#ffffff',
  border: '#8b857e',
  ink: '#18181b',
  inkMuted: '#52525b',
  accent: '#ce4719',
  accentMuted: '#fbe6df',
  accentText: '#b83b12',
  onAccent: '#ffffff',
  onDanger: '#ffffff',
  footerActive: '#5a2e20',
  highlight: '#0d7a5f',
  onHighlight: '#ffffff',
  success: '#0d7a5f',
  danger: '#b42318',
  shadow: 'rgba(24, 24, 27, 0.16)',
  overlay: 'rgba(9, 9, 11, 0.52)',
  backdrop: '#121417',
  inverseSurface: '#392d2a',
  inverseOnSurface: '#ffede9',
  secondary: '#77574d',
  onSecondary: '#ffffff',
  tertiary: '#6b5e2f',
  onTertiary: '#ffffff',
  tertiaryContainer: '#f0e2b8',
  onTertiaryContainer: '#4d3f00',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',
  scrim: '#000000',
  surfaceTint: '#ce4719',
};

const tangerineDark: Palette = {
  mode: 'dark',
  background: '#121417',
  backgroundRaised: '#191c21',
  panel: '#232830',
  panelAlt: '#24382f',
  card: '#1e2228',
  border: '#71717a',
  ink: '#f4f4f6',
  inkMuted: '#a1a1aa',
  accent: '#ff8a65',
  accentMuted: '#5a2e20',
  accentText: '#ff8a65',
  onAccent: '#121417',
  onDanger: '#121417',
  footerActive: '#5a2e20',
  highlight: '#4ade80',
  onHighlight: '#121417',
  success: '#4ade80',
  danger: '#f87171',
  shadow: 'rgba(0, 0, 0, 0.3)',
  overlay: 'rgba(0, 0, 0, 0.66)',
  backdrop: '#121417',
  inverseSurface: '#f1dfda',
  inverseOnSurface: '#392d2a',
  secondary: '#e7bdb1',
  onSecondary: '#442a20',
  tertiary: '#d8c68d',
  onTertiary: '#3a3114',
  tertiaryContainer: '#544a26',
  onTertiaryContainer: '#f3e9c8',
  errorContainer: '#7a1f1a',
  onErrorContainer: '#ffb4ab',
  scrim: '#000000',
  surfaceTint: '#ff8a65',
};


/** White-on-photo text for the immersive overlay; independent of the active palette. */
export const immersiveInk = '#f7f1e8';
/** Translucent surface behind the immersive text overlay: light ink stays readable on bright photos (OFFERS.FEED.IMMERSIVE.001-R57). */
export const immersiveTextSurface = 'rgba(0, 0, 0, 0.6)';
export const immersivePhotoNav = 'rgba(0, 0, 0, 0.45)';
export const immersiveDot = 'rgba(255, 255, 255, 0.45)';

/**
 * A theme color at the given 8-bit alpha, in the `#RRGGBBAA` form the Compose
 * and React Native renderers parse. Lets the frame renderer draw theme-derived
 * scrims and hairlines instead of hardcoded neutrals (APP.M3E.001 via the UI/UX
 * theme rules).
 */
export function withAlpha(color: string, alpha: string): `#${string}` {
  return `#${color.replace('#', '').slice(0, 6)}${alpha}` as `#${string}`;
}

/** The single Tangerine & Mint palette: light and dark appearances of one seed (APP.THEME.005-R12). */
export function resolveTheme(
  themeMode: ThemeMode,
  systemScheme: 'light' | 'dark' | null | undefined
): Palette {
  if (themeMode === 'dark') {
    return tangerineDark;
  }
  if (themeMode === 'light') {
    return tangerineLight;
  }
  return systemScheme === 'dark' ? tangerineDark : tangerineLight;
}

type ShellSurface = 'standard' | 'immersive' | 'auth' | 'splash';

/** Status bar chrome follows the rendered surface, never a global immersive flag. */
export function resolveRouteChrome(surface: ShellSurface, palette: Palette) {
  const dark = palette.mode === 'dark';
  const immersive = surface === 'immersive';
  return {
    background: immersive && !dark ? palette.inverseSurface : palette.background,
    statusBarStyle: immersive || dark ? ('light' as const) : ('dark' as const),
  };
}

