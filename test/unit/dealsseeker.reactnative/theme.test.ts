import { FONT_FAMILY, typeScale } from '../../../src/DealsSeeker.ReactNative/src/theme';
import { resolveTheme } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

describe('theme utilities', () => {
  it('resolves explicit modes regardless of the system scheme', () => {
    const light = resolveTheme('light', 'dark');
    const dark = resolveTheme('dark', 'light');

    expect(light.mode).toBe('light');
    expect(dark.mode).toBe('dark');
    expect(light.ink).not.toBe(dark.ink);
  });

  it.each([
    ['dark', 'dark'],
    ['light', 'light'],
    [null, 'light'],
    [undefined, 'light'],
  ])('resolves system mode with scheme %p', (scheme, expectedMode) => {
    expect(resolveTheme('system', scheme).mode).toBe(expectedMode);
  });

  it('uses tangerine and mint tokens in the light palette', () => {
    const palette = resolveTheme('light', null);

    expect(palette.background).toBe('#faf8f5');
    expect(palette.accent).toBe('#ce4719');
    expect(palette.onAccent).toBe('#ffffff');
    expect(palette.highlight).toBe('#0d7a5f');
    expect(palette.onHighlight).toBe('#ffffff');
  });

  it('uses cozy dark tokens in the tangerine dark palette', () => {
    const palette = resolveTheme('dark', null);

    expect(palette.background).toBe('#121417');
    expect(palette.accent).toBe('#ff8a65');
    expect(palette.onAccent).toBe('#121417');
    expect(palette.highlight).toBe('#4ade80');
  });

  it('resolves the single tangerine palette backdrop in both appearances', () => {
    expect(resolveTheme('dark', 'dark').backdrop).toBe('#121417');
    expect(resolveTheme('dark', 'dark').background).toBe('#121417');
    expect(resolveTheme('light', 'light').background).toBe('#faf8f5');
  });

  it('maps every Material 3 type role onto the bundled font', () => {
    const fonts = typeScale as Record<string, { fontFamily?: string }>;
    expect(fonts.titleLarge.fontFamily).toBe(FONT_FAMILY);
    expect(fonts.labelSmall.fontFamily).toBe(FONT_FAMILY);
    expect(Object.keys(fonts).length).toBeGreaterThanOrEqual(15);
  });

});
