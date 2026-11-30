import type { TextStyle } from 'react-native';

/** The single bundled family for every Material 3 type role. */
export const FONT_FAMILY = 'RobotoFlex';

/** 4dp baseline. Values live here, never in screens. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** M3 Expressive shape tokens. */
export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 20,
  xl: 32,
  xxl: 48,
  full: 9999,
} as const;

/** Material 3 type scale; sizes follow the system reading-size setting. */
const role = (fontSize: number, lineHeight: number, fontWeight: '400' | '500'): TextStyle => ({
  fontFamily: FONT_FAMILY,
  fontSize,
  lineHeight,
  fontWeight,
});

export const typeScale = {
  displayLarge: role(57, 64, '400'),
  displayMedium: role(45, 52, '400'),
  displaySmall: role(36, 44, '400'),
  headlineLarge: role(32, 40, '400'),
  headlineMedium: role(28, 36, '400'),
  headlineSmall: role(24, 32, '400'),
  titleLarge: role(22, 28, '400'),
  titleMedium: role(16, 24, '500'),
  titleSmall: role(14, 20, '500'),
  bodyLarge: role(16, 24, '400'),
  bodyMedium: role(14, 20, '400'),
  bodySmall: role(12, 16, '400'),
  labelLarge: role(14, 20, '500'),
  labelMedium: role(12, 16, '500'),
  labelSmall: role(11, 16, '500'),
} as const;

export type TypeRole = keyof typeof typeScale;

/** Spring physics and named durations for the whole app. */
export const motion = {
  springStandard: { damping: 20, stiffness: 180, mass: 1 },
  springExpressive: { damping: 14, stiffness: 220, mass: 1 },
  duration: { fast: 150, base: 250, slow: 400 },
} as const;

/** Tonal elevation is a role choice, not a numeric elevation or shadow. */
export const elevationRoles = [
  'surface',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
] as const;
