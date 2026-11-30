import { elevationRoles, motion, radius, spacing, typeScale } from '../../../src/DealsSeeker.ReactNative/src/theme';

describe('M3 Expressive theme tokens', () => {
  it('keeps spacing on a 4dp baseline', () => {
    expect(Object.values(spacing).every((value) => value % 4 === 0)).toBe(true);
    expect(spacing.xs).toBe(4);
    expect(spacing.xxl).toBe(24);
  });

  it('exposes the M3 expressive shape scale including full', () => {
    expect(radius.full).toBeGreaterThan(9000);
    expect(radius.lg).toBe(20);
    expect(radius.xl).toBe(32);
    expect(radius.xxl).toBe(48);
  });

  it('maps every type role onto the single bundled font', () => {
    const roles = Object.values(typeScale);
    expect(roles.length).toBeGreaterThanOrEqual(15);
    expect(roles.every((role) => role.fontFamily === 'RobotoFlex')).toBe(true);
    expect(roles.every((role) => role.lineHeight >= role.fontSize)).toBe(true);
    expect(typeScale.displayLarge.fontSize).toBeGreaterThan(typeScale.labelSmall.fontSize);
  });

  it('defines spring presets and named durations', () => {
    expect(motion.springStandard.damping).toBeGreaterThan(0);
    expect(motion.springExpressive.damping).toBeGreaterThan(0);
    expect(motion.duration.fast).toBeLessThan(motion.duration.slow);
  });

  it('names tonal elevation roles instead of hardcoding elevation values', () => {
    expect(elevationRoles).toContain('surfaceContainerLow');
    expect(elevationRoles).toContain('surfaceContainerHighest');
  });
});
