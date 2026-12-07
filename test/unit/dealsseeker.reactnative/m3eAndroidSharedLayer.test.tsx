import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

const composeMock = {
  Host: ({ children, ...rest }: any) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, { testID: 'm3e-compose-host', ...rest }, children);
  },
  Column: ({ children, ...rest }: any) => {
    const React = require('react');
    const { View } = require('react-native');
    return React.createElement(View, rest, children);
  },
};

jest.mock('@expo/ui', () => ({ Host: composeMock.Host }));
jest.mock('@expo/ui/jetpack-compose', () => composeMock);

describe('APP.M3E.001 Android shared layer', () => {
  it('wraps an Android M3E screen in a Compose Host with source-frame identity', async () => {
    const { M3eAndroidScreen } = require('../../../src/DealsSeeker.ReactNative/src/m3e/m3eAndroid.android');

    await render(
      <M3eAndroidScreen frameId="ac_login" name="C1 · Login">
        <Text>Sign in</Text>
      </M3eAndroidScreen>
    );

    expect(screen.getByTestId('m3e-screen-ac_login')).toBeTruthy();
    expect(screen.getByTestId('m3e-compose-host')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
  });

  it('provides M3 Expressive tokens, 48dp targets, and exact Coral fallback schemes', () => {
    const {
      M3E_ANDROID_TOUCH_TARGET,
      M3E_ANDROID_SPACING,
      m3eCoralTheme,
    } = require('../../../src/DealsSeeker.ReactNative/src/m3e/m3eAndroid.android');

    expect(M3E_ANDROID_TOUCH_TARGET).toBe(48);
    expect(M3E_ANDROID_SPACING.base).toBe(4);
    expect(m3eCoralTheme.light.primary).toBe('#984061');
    expect(m3eCoralTheme.light.onPrimary).toBe('#FFFFFF');
    expect(m3eCoralTheme.light.primaryContainer).toBe('#FFD9E2');
    expect(m3eCoralTheme.light.onPrimaryContainer).toBe('#3E001D');
    expect(m3eCoralTheme.light.surface).toBe('#FFF8F8');
    expect(m3eCoralTheme.light.surfaceContainerLow).toBe('#FCF0F2');
    expect(m3eCoralTheme.light.surfaceContainer).toBe('#F6EBED');
    expect(m3eCoralTheme.light.surfaceContainerHigh).toBe('#F3E5E9');
    expect(m3eCoralTheme.light.surfaceContainerHighest).toBe('#EEE0E3');
    expect(m3eCoralTheme.light.onSurface).toBe('#201A1B');
    expect(m3eCoralTheme.light.onSurfaceVariant).toBe('#524346');
    expect(m3eCoralTheme.light.outline).toBe('#847377');
    expect(m3eCoralTheme.light.outlineVariant).toBe('#D5C2C6');
    expect(m3eCoralTheme.dark.primary).toBe('#FEB1C9');
    expect(m3eCoralTheme.dark.onPrimary).toBe('#620833');
    expect(m3eCoralTheme.dark.primaryContainer).toBe('#7D2649');
    expect(m3eCoralTheme.dark.onPrimaryContainer).toBe('#FED9E4');
    expect(m3eCoralTheme.dark.surface).toBe('#181213');
    expect(m3eCoralTheme.dark.surfaceContainerLow).toBe('#201A1C');
    expect(m3eCoralTheme.dark.surfaceContainer).toBe('#241E20');
    expect(m3eCoralTheme.dark.surfaceContainerHigh).toBe('#2E282A');
    expect(m3eCoralTheme.dark.surfaceContainerHighest).toBe('#393335');
    expect(m3eCoralTheme.dark.onSurface).toBe('#E8E1E3');
    expect(m3eCoralTheme.dark.onSurfaceVariant).toBe('#D4C2C7');
    expect(m3eCoralTheme.dark.outline).toBe('#9D8D91');
    expect(m3eCoralTheme.dark.outlineVariant).toBe('#514347');
    expect(m3eCoralTheme.motion).toBe('expressive');
    expect(m3eCoralTheme.fontFamily).toBe('RobotoFlex');
  });
});
