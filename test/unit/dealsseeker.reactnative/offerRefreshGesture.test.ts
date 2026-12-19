import fs from 'fs';
import path from 'path';

import {
  REFRESH_DISTANCE,
  REFRESH_STRETCH_MAX,
  refreshStretchFor,
  refreshZoneStyle,
} from '../../../src/DealsSeeker.ReactNative/src/m3e/offerRefreshGesture';

const srcRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src');
const readSrc = (file: string) => fs.readFileSync(path.join(srcRoot, file), 'utf8');

describe('the offers pull-down stretch (APP.SHELL.001-R48)', () => {
  it('rests at zero and never stretches upward', () => {
    expect(refreshStretchFor(0)).toBe(0);
    expect(refreshStretchFor(-120)).toBe(0);
  });

  it('travels less than the finger, with growing resistance, up to a cap', () => {
    const atThreshold = refreshStretchFor(REFRESH_DISTANCE);
    expect(atThreshold).toBeGreaterThan(0);
    expect(atThreshold).toBeLessThan(REFRESH_DISTANCE);

    // The second equal finger step stretches the surface by less (gum-like
    // resistance) and the stretch never passes its cap.
    const doubled = refreshStretchFor(REFRESH_DISTANCE * 2);
    expect(doubled).toBeGreaterThan(atThreshold);
    expect(doubled - atThreshold).toBeLessThan(atThreshold);
    expect(refreshStretchFor(REFRESH_DISTANCE * 10)).toBeLessThanOrEqual(REFRESH_STRETCH_MAX);
  });

  it('both Offers presentations drive their surface from the shared stretch value', () => {
    for (const file of [
      'm3e/M3eOffersFeedScreen.android.tsx',
      'm3e/M3eOffersMapScreen.android.tsx',
    ]) {
      const source = readSrc(file);
      expect(source).toMatch(/createOfferRefreshGesture\(onRefresh,\s*reduceMotion \? undefined : refreshStretch\)/);
      expect(source).toMatch(/translateY: refreshStretch\.value/);
    }
  });

  it('the top-middle zone sits below the header controls and is centered (APP.SHELL.001-R48)', () => {
    const zone = refreshZoneStyle({ width: 400, height: 800 });
    expect(zone.position).toBe('absolute');
    // Horizontally centered: equal margins on both sides.
    expect(zone.left + (zone.width as number) / 2).toBeCloseTo(200);
    // Below the header controls (guest pill, Feed/Map switch and filter pills
    // occupy roughly the top quarter) and well above the offer list band.
    expect(zone.top as number).toBeGreaterThanOrEqual(800 * 0.2);
    expect((zone.top as number) + (zone.height as number)).toBeLessThan(800 * 0.5);
    expect(zone.height as number).toBeGreaterThan(0);
  });

  it('both presentations mount the top-middle zone over their surface (APP.SHELL.001-R48)', () => {
    for (const file of [
      'm3e/M3eOffersFeedScreen.android.tsx',
      'm3e/M3eOffersMapScreen.android.tsx',
    ]) {
      const source = readSrc(file);
      expect(source).toMatch(/refreshZoneStyle\(viewport\)/);
      expect(source).toMatch(/refresh-zone/);
    }
  });

  it('the gesture springs the stretch back to rest and refreshes past the threshold', () => {
    const source = readSrc('m3e/offerRefreshGesture.ts');
    expect(source).toMatch(/withSpring\(0, motion\.spring\.expressive\)/);
    expect(source).toMatch(/event\.translationY > REFRESH_DISTANCE/);
    expect(source).toMatch(/runOnJS\(onRefresh\)\(\)/);
  });
});
