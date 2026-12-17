import {
  resolveRouteChrome,
  resolveTheme,
} from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

const light = resolveTheme('system', 'light', 'tangerine');
const dark = resolveTheme('system', 'dark', 'tangerine');

describe('resolveRouteChrome (APP.THEME.001-R8)', () => {
  it('uses the inverse surface and light status icons for an immersive light route', () => {
    expect(resolveRouteChrome('immersive', light)).toEqual({
      background: light.inverseSurface,
      statusBarStyle: 'light',
    });
  });

  it('uses the dark surface and light status icons for an immersive dark route', () => {
    expect(resolveRouteChrome('immersive', dark)).toEqual({
      background: dark.background,
      statusBarStyle: 'light',
    });
  });

  it('keeps the light surface and dark status icons outside immersive', () => {
    expect(resolveRouteChrome('standard', light)).toEqual({
      background: light.background,
      statusBarStyle: 'dark',
    });
  });

  it('keeps the dark surface and light status icons outside immersive', () => {
    expect(resolveRouteChrome('standard', dark)).toEqual({
      background: dark.background,
      statusBarStyle: 'light',
    });
  });
});

describe('resolveRouteChrome (APP.PLATFORM.CHROME.001-R7)', () => {
  it('uses dark status icons on a light auth route even if a global immersive flag is set', () => {
    expect(resolveRouteChrome('auth', light)).toEqual({
      background: light.background,
      statusBarStyle: 'dark',
    });
    expect(resolveRouteChrome('auth', dark)).toEqual({
      background: dark.background,
      statusBarStyle: 'light',
    });
  });

  it('uses light status icons for the immersive route', () => {
    expect(resolveRouteChrome('immersive', light)).toEqual({
      background: light.inverseSurface,
      statusBarStyle: 'light',
    });
  });

  it('changes the status bar style when the rendered route changes', () => {
    expect(resolveRouteChrome('standard', light).statusBarStyle).toBe('dark');
    expect(resolveRouteChrome('immersive', light).statusBarStyle).toBe('light');
    expect(resolveRouteChrome('standard', light).statusBarStyle).toBe('dark');
  });

  it('keeps the splash background in the light surface role', () => {
    expect(resolveRouteChrome('splash', light)).toEqual({
      background: light.background,
      statusBarStyle: 'dark',
    });
  });
});

