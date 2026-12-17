import fs from 'fs';
import path from 'path';

import { motion } from '../../../src/DealsSeeker.ReactNative/src/theme';

const srcRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src');
const appRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/app');
const readSrc = (file: string) => fs.readFileSync(path.join(srcRoot, file), 'utf8');
const readApp = (file: string) => fs.readFileSync(path.join(appRoot, file), 'utf8');

function zeta(spring: { damping: number; stiffness: number; mass: number }): number {
  return spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass));
}

describe('unified M3E motion tokens (APP.MOTION.001-R1)', () => {
  it('defines named spring presets with the sheet preset overshoot-free', () => {
    expect(zeta(motion.spring.standard)).toBeGreaterThanOrEqual(0.8);
    expect(zeta(motion.spring.sheet)).toBeGreaterThanOrEqual(1);
    expect(zeta(motion.spring.expressive)).toBeLessThan(zeta(motion.spring.standard));
    expect(motion.spring.press.stiffness).toBeGreaterThan(motion.spring.standard.stiffness);
    expect(motion.navSpring.stiffness).toBeGreaterThan(0);
  });

  it('orders durations and defines the emphasized easing curve', () => {
    expect(motion.duration.short).toBeLessThan(motion.duration.fade);
    expect(motion.duration.fade).toBeLessThanOrEqual(motion.duration.medium);
    expect(motion.easing.emphasized).toEqual([0.2, 0, 0, 1]);
  });
});

describe('every animation site uses the shared tokens (APP.MOTION.001-R1)', () => {
  it('cross-fades use the shared fade duration, with no hard-coded durations left', () => {
    for (const file of ['screens/accountView.tsx', 'screens/AddOfferScreen.tsx', 'm3e/M3eOffersFeedScreen.android.tsx']) {
      const source = readSrc(file);
      expect(source).toMatch(/Fade(I|Ou)n\.duration\(motion\.duration\.fade\)/);
      expect(source).not.toMatch(/Fade(I|Ou)n\.duration\(\d+/);
    }
  });

  it('springs come from the presets, not per-view constants', () => {
    expect(readSrc('m3e/M3eRisingSheet.android.tsx')).not.toMatch(/const SPRING/);
    expect(readSrc('m3e/M3eRisingSheet.android.tsx')).toMatch(/motion\.spring\.sheet/);
    expect(readSrc('screens/OffersScreen.tsx')).toMatch(/motion\.spring\.standard/);
    expect(readSrc('components/PhotoGrid.tsx')).toMatch(/motion\.spring\.(standard|expressive|press)/);
    expect(readApp('(tabs)/_layout.tsx')).toMatch(/motion\.navSpring/);
  });

  it('the sheet exit uses the shared medium duration with the emphasized easing', () => {
    const source = readSrc('m3e/M3eRisingSheet.android.tsx');
    expect(source).toMatch(/withTiming\(\s*OFF_SCREEN,\s*\{\s*duration: motion\.duration\.medium/);
    expect(source).not.toMatch(/duration: 220/);
  });
});

describe('selection color changes tween (APP.MOTION.001-R5/R7)', () => {
  it('segmented switch and pills animate their container color', () => {
    const kit = readSrc('m3e/kit.android.tsx');
    expect(kit).toMatch(/background\(.*animationSpec/s);
    expect(kit).toMatch(/tween\(\{ durationMillis: motion\.duration\.fade/);
  });

  it('the pill animated background wraps content instead of filling loose frame constraints (R9)', () => {
    const kit = readSrc('m3e/kit.android.tsx');
    const pill = kit.slice(kit.indexOf('export function M3ePill'), kit.indexOf('export interface M3eTagProps'));
    expect(pill).toMatch(/background\(selected \? colors\.tertiaryContainer/);
    expect(pill).not.toMatch(/fillMaxSize\(\),\s*background\(selected/);
  });
});

describe('reduced motion replaces every animation (APP.MOTION.001-R8)', () => {
  it('the rising panel snaps instead of springing when reduced motion is on', () => {
    const source = readSrc('m3e/M3eRisingSheet.android.tsx');
    expect(source).toMatch(/useReduceMotion/);
    expect(source).toMatch(/reduceMotion \? 0 : withSpring\(0, motion\.spring\.sheet\)|reduceMotion[\s\S]{0,80}translateY\.value = 0/);
  });

  it('tab transitions complete immediately when reduced motion is on', () => {
    const source = readApp('(tabs)/_layout.tsx');
    expect(source).toMatch(/useReduceMotion/);
    expect(source).toMatch(/duration: 0/);
  });

  it('photo grid layout animation is spring-based and system-reduced', () => {
    const source = readSrc('components/PhotoGrid.tsx');
    expect(source).toMatch(/LinearTransition\.springify\(\)/);
  });
});
