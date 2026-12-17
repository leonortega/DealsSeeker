import {
  REFERENCE_COLORS_DARK,
  referenceBackdropUriFor,
  referenceColorsForMode,
  referenceFieldColorsForMode,
  referenceLeadingChipForMode,
  referencePalette,
  topChipColorsForMode,
} from '../../../src/DealsSeeker.ReactNative/src/m3e/referenceDesign';
import { m3eColorOverrides } from '../../../src/DealsSeeker.ReactNative/src/m3e/kit.android';
import { resolveTheme, type Palette } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const isDark = (hex: string) => luminance(hex) < 0.08;
const isLight = (hex: string) => luminance(hex) > 0.35;

describe('dark theme for every view (APP.THEME.001-R23/R24)', () => {
  it('the single tangerine dark palette: every used foreground/background pair meets contrast', () => {
    const p: Palette = resolveTheme('dark', 'dark');
    const textPairs: Array<[string, string]> = [
      [p.ink, p.background], [p.ink, p.card], [p.ink, p.panel], [p.ink, p.panelAlt],
      [p.inkMuted, p.background], [p.inkMuted, p.card], [p.inkMuted, p.panelAlt],
      [p.accentText, p.accentMuted], [p.accentText, p.panelAlt], [p.accentText, p.background],
      [p.danger, p.background], [p.danger, p.card], [p.success, p.background],
      [p.onHighlight, p.highlight], [p.inverseOnSurface, p.inverseSurface],
      [p.onSecondary, p.secondary], [p.onTertiary, p.tertiary],
      [p.onTertiaryContainer, p.tertiaryContainer], [p.onErrorContainer, p.errorContainer],
    ];
    for (const [fg, bg] of textPairs) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.onAccent, p.accent)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.onDanger, p.danger)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.accent, p.background)).toBeGreaterThanOrEqual(3);
    expect(contrast(p.border, p.background)).toBeGreaterThanOrEqual(3);
  });

  it('dark palette: tonal ladder ascends and background is deep charcoal, not black', () => {
    const p = resolveTheme('dark', 'dark');
    const ladder = [p.background, p.backgroundRaised, p.card, p.panel, p.panelAlt].map(luminance);
    for (let i = 1; i < ladder.length; i += 1) expect(ladder[i]).toBeGreaterThan(ladder[i - 1]);
    expect(p.background).not.toBe('#000000');
    expect(luminance(p.background)).toBeLessThan(0.02);
  });

  it('dark reference palette is the designed dark counterpart, not the light cream design', () => {
    const dark = referencePalette(resolveTheme('dark', 'dark'));
    expect(isDark(dark.background)).toBe(true);
    expect(isDark(dark.panel)).toBe(true); // tonal field fill
    expect(isDark(dark.panelAlt)).toBe(true); // mintSoft track
    expect(isLight(dark.ink)).toBe(true);
    expect(contrast(dark.ink, dark.panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.inkMuted, dark.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.accentText, dark.accentMuted)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(dark.accentText, dark.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', dark.accent)).toBeGreaterThanOrEqual(3);
    // orange primary: red dominant, vivid
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(dark.accent.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g); expect(g).toBeGreaterThan(b);
    // light appearance keeps the authored cream reference design
    const light = referencePalette(resolveTheme('light', 'light'));
    expect(isLight(light.background)).toBe(true);
    expect(isLight(light.panel)).toBe(true);
  });

  it('dark reference colors: every colored control pairing meets contrast (R23)', () => {
    const c = REFERENCE_COLORS_DARK;
    const pairs: Array<[string, string, number]> = [
      [c.ink, c.background, 4.5], [c.ink, c.fieldFill, 4.5], [c.inkMuted, c.background, 4.5],
      [c.inkMuted, c.fieldFill, 4.5], [c.ink, c.mintChip, 4.5], [c.iconGreen, c.mintChip, 3],
      [c.ink, c.accentSoft, 4.5], [c.accentInk, c.accentSoft, 4.5], [c.accentInk, c.background, 4.5],
      ['#ffffff', c.accent, 3], [c.ink, c.mintSoft, 4.5], [c.inkMuted, c.mintSoft, 4.5],
      [c.sageInk, c.mintSoft, 3], [c.dividerText, c.background, 4.5], ['#ffffff', c.promotedRed, 3],
      [c.helpInk, c.helpChip, 4.5], [c.ink, c.roseChip, 4.5],
    ];
    for (const [fg, bg, min] of pairs) expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
    expect(contrast(c.line, c.background)).toBeGreaterThanOrEqual(3);
    expect(isDark(c.background)).toBe(true);
    expect(isDark(c.mintChip)).toBe(true);
    expect(isDark(c.fieldFill)).toBe(true);
  });

  it('mode-aware reference helpers resolve dark fields, leading chips and top chips', () => {
    const fieldColors = referenceFieldColorsForMode('dark');
    expect(isDark(fieldColors.focusedContainerColor as string)).toBe(true);
    expect(isDark(fieldColors.unfocusedContainerColor as string)).toBe(true);
    const chip = referenceLeadingChipForMode('dark');
    expect(isDark(chip.container)).toBe(true);
    expect(contrast(chip.content, chip.container)).toBeGreaterThanOrEqual(3);
    const top = topChipColorsForMode('dark');
    expect(contrast(top.help.content, top.help.container)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(top.rose.content, top.rose.container)).toBeGreaterThanOrEqual(4.5);
    expect(isDark(top.help.container)).toBe(true);
    expect(isDark(top.rose.container)).toBe(true);
    expect(referenceColorsForMode('dark')).toBe(REFERENCE_COLORS_DARK);
  });

  it('dark backdrop differs from the light backdrop artwork', () => {
    expect(referenceBackdropUriFor('dark')).not.toBe(referenceBackdropUriFor('light'));
  });

  it('Host color overrides carry the full dark role set with an ascending container ladder', () => {
    const p = resolveTheme('dark', 'dark');
    const o = m3eColorOverrides(p);
    for (const role of ['secondary', 'onSecondary', 'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer', 'errorContainer', 'onErrorContainer', 'scrim'] as const) {
      expect(o[role]).toBeTruthy();
    }
    const ladder = [o.surfaceContainerLow, o.surfaceContainer, o.surfaceContainerHigh, o.surfaceContainerHighest].map(luminance);
    for (let i = 1; i < ladder.length; i += 1) expect(ladder[i]).toBeGreaterThan(ladder[i - 1]);
    expect(contrast(o.onSecondaryContainer, o.secondaryContainer)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(o.onTertiary, o.tertiary)).toBeGreaterThanOrEqual(3);
  });
});
