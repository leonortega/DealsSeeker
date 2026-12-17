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

/**
 * The single motion token set for the whole app (APP.MOTION.001-R1): named spring presets
 * for spatial tokens and named durations with the emphasized easing for effect tokens
 * (opacity/color, which never overshoot). Views consume these; no per-view physics.
 */
export const motion = {
  spring: {
    /** Near-critical spring for cross-fades, layout changes and host handoffs. */
    standard: { damping: 26, stiffness: 260, mass: 0.9 },
    /** Bouncier spring reserved for deliberate moments (drag lift, playful feedback). */
    expressive: { damping: 18, stiffness: 320, mass: 0.9 },
    /** Overdamped sheet preset: rises and settles without overshooting past rest. */
    sheet: { damping: 32, stiffness: 200, mass: 0.9 },
    /** Quick press-feedback spring for scale responses. */
    press: { damping: 22, stiffness: 380, mass: 1 },
  },
  /** React-navigation spring spec for tab scene transitions (same physics family). */
  navSpring: { stiffness: 200, damping: 22, mass: 0.9 },
  duration: {
    /** Short state feedback. */
    short: 150,
    /** Shared cross-fade and color-tween duration. */
    fade: 200,
    /** Sheet exits and larger effect transitions. */
    medium: 220,
    /** Long layout/effect transitions. */
    slow: 300,
  },
  /** Emphasized easing cubic-bezier control points for effect tokens. */
  easing: {
    emphasized: [0.2, 0, 0, 1] as const,
  },
} as const;
