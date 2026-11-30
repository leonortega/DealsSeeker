import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useMaterialColors } from '@expo/ui/jetpack-compose';
import type { MD3Theme } from 'react-native-paper';

/** Material You roles from the device wallpaper (or the M3 baseline fallback). */
export function useDynamicPaperColors(): Partial<MD3Theme['colors']> | null {
  const scheme = useColorScheme();
  const colors = useMaterialColors({ colorScheme: scheme === 'dark' ? 'dark' : 'light' });

  return useMemo(
    () => ({
      primary: colors.primary,
      onPrimary: colors.onPrimary,
      primaryContainer: colors.primaryContainer,
      onPrimaryContainer: colors.onPrimaryContainer,
      secondary: colors.secondary,
      onSecondary: colors.onSecondary,
      secondaryContainer: colors.secondaryContainer,
      onSecondaryContainer: colors.onSecondaryContainer,
      tertiary: colors.tertiary,
      onTertiary: colors.onTertiary,
      tertiaryContainer: colors.tertiaryContainer,
      onTertiaryContainer: colors.onTertiaryContainer,
      background: colors.background,
      onBackground: colors.onBackground,
      surface: colors.surface,
      onSurface: colors.onSurface,
      surfaceVariant: colors.surfaceVariant,
      onSurfaceVariant: colors.onSurfaceVariant,
      error: colors.error,
      onError: colors.onError,
      errorContainer: colors.errorContainer,
      onErrorContainer: colors.onErrorContainer,
      outline: colors.outline,
      inverseSurface: colors.inverseSurface,
      inverseOnSurface: colors.inverseOnSurface,
      inversePrimary: colors.inversePrimary,
    }),
    [colors]
  );
}
