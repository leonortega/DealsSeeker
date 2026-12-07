import { Host } from '@expo/ui';
import { Column } from '@expo/ui/jetpack-compose';
import { View, type ViewProps } from 'react-native';

/** Material 3 Expressive Android touch floor. */
export const M3E_ANDROID_TOUCH_TARGET = 48;

/** 4dp spacing baseline from m3e-build/design.json. */
export const M3E_ANDROID_SPACING = {
  base: 4,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** M3 Expressive shape tokens; pill controls, 20dp cards, 28dp dialogs. */
export const M3E_ANDROID_SHAPE = {
  full: 9999,
  card: 20,
  dialog: 28,
  sheet: 28,
  button: 9999,
} as const;

/** Single bundled typeface mapped onto the M3 type scale. */
export const M3E_ANDROID_FONT_FAMILY = 'RobotoFlex';

/** Fallback Coral Material 3 scheme; dynamic color may replace it on Android 12+. */
export const m3eCoralTheme = {
  fontFamily: M3E_ANDROID_FONT_FAMILY,
  motion: 'expressive',
  dynamicColor: true,
  shape: M3E_ANDROID_SHAPE,
  light: {
    primary: '#984061',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFD9E2',
    onPrimaryContainer: '#3E001D',
    secondary: '#74575F',
    secondaryContainer: '#F6DDE4',
    onSecondaryContainer: '#31101D',
    tertiaryContainer: '#FFDBCA',
    onTertiaryContainer: '#2C1600',
    surface: '#FFF8F8',
    surfaceContainerLow: '#FCF0F2',
    surfaceContainer: '#F6EBED',
    surfaceContainerHigh: '#F3E5E9',
    surfaceContainerHighest: '#EEE0E3',
    onSurface: '#201A1B',
    onSurfaceVariant: '#524346',
    outline: '#847377',
    outlineVariant: '#D5C2C6',
    inverseSurface: '#352F30',
    inverseOnSurface: '#FAEEEF',
    inversePrimary: '#FFB0C8',
    error: '#B3261E',
    onError: '#FFFFFF',
    errorContainer: '#F9DEDC',
    onErrorContainer: '#410E0B',
  },
  dark: {
    primary: '#FEB1C9',
    onPrimary: '#620833',
    primaryContainer: '#7D2649',
    onPrimaryContainer: '#FED9E4',
    secondary: '#DFBEC7',
    secondaryContainer: '#5B3F48',
    onSecondaryContainer: '#FCDAE3',
    tertiaryContainer: '#5E402C',
    onTertiaryContainer: '#FFDBC6',
    surface: '#181213',
    surfaceContainerLow: '#201A1C',
    surfaceContainer: '#241E20',
    surfaceContainerHigh: '#2E282A',
    surfaceContainerHighest: '#393335',
    onSurface: '#E8E1E3',
    onSurfaceVariant: '#D4C2C7',
    outline: '#9D8D91',
    outlineVariant: '#514347',
    inverseSurface: '#E8E1E3',
    inverseOnSurface: '#352F30',
    inversePrimary: '#984061',
    error: '#F2B8B5',
    onError: '#601410',
    errorContainer: '#8C1D18',
    onErrorContainer: '#F9DEDC',
  },
} as const;

export interface M3eAndroidScreenProps extends ViewProps {
  /** `m3e-build/design.json` frame id. */
  frameId: string;
  /** `m3e-build/design.json` frame name. */
  name: string;
  children?: React.ReactNode;
}

/** Android-only M3E screen wrapper; every Compose tree is inside `Host`. */
export function M3eAndroidScreen({ frameId, name, children, style, ...rest }: M3eAndroidScreenProps) {
  return (
    <View
      {...rest}
      accessibilityLabel={name}
      style={[{ flex: 1 }, style]}
      testID={`m3e-screen-${frameId}`}
    >
      <Host style={{ flex: 1 }}>
        <Column>{children}</Column>
      </Host>
    </View>
  );
}
