/**
 * APP.M3E.001-R12: a frame is drawn at its settled geometry from its first
 * presentation. Compose size modifiers are not observable through the jest
 * mocks, so this checks the two wirings that make the first paint final:
 * the frame canvas starts from the measured window size instead of an
 * unmeasured provisional scale, and the shell hands the safe-area provider
 * the synchronous initial metrics instead of zero insets that arrive later.
 */
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative');
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');

describe('frame first-paint geometry (APP.M3E.001-R12)', () => {
  it('seeds the frame canvas size from the window instead of an unmeasured fallback', () => {
    const frame = read('src/m3e/frame.android.tsx');

    expect(frame).toMatch(/width: window\.width,\s+height: window\.height/);
  });

  it('does not paint frame content before the host has been measured', () => {
    const frame = read('src/m3e/frame.android.tsx');

    expect(frame).toMatch(/layoutReady/);
    expect(frame).toMatch(/setLayoutReady\(true\)/);
  });

  it('reserves icon boxes in intrinsic containers so async icon loads cannot resize them', () => {
    const kit = read('src/m3e/kit.android.tsx');

    // @expo/ui loads each icon asynchronously (painter starts empty), so an
    // unwrapped icon occupies no space until its glyph arrives: intrinsic
    // containers next to it (Create pill, filter pills) would grow once.
    expect(kit).toMatch(/CreateAction[\s\S]*?<Box modifiers=\{\[size\(24, 24\)\]\}>/);
    expect(kit).toMatch(/M3ePill[\s\S]*?<Box modifiers=\{\[size\(24, 24\)\]\}>/);
    expect(kit).toMatch(/ModeSwitch[\s\S]*?<Box modifiers=\{\[size\(20, 20\)\]\}>/);
  });

  it('animates auth replacements direction-aware with the navigation direction (APP.M3E.001-R13)', () => {
    const layout = read('app/_layout.tsx');

    expect(layout).toMatch(/slide_from_right/);
    expect(layout).toMatch(/slide_from_left/);
    expect(layout).toMatch(/animationTypeForReplace: 'push'/);
    expect(layout).toMatch(/animationTypeForReplace: 'pop'/);
  });

  it('cross-fades tab scenes with the same spring (APP.M3E.001-R13)', () => {
    const tabs = read('app/(tabs)/_layout.tsx');

    expect(tabs).toMatch(/sceneStyleInterpolator/);
    expect(tabs).toMatch(/transitionSpec/);
  });

  it('cross-fades the Feed/Map presentations and within-view content changes (APP.M3E.001-R13)', () => {
    const offers = read('src/screens/OffersScreen.tsx');
    expect(offers).toMatch(/Animated\.View/);
    expect(offers).toMatch(/withSpring/);

    const feed = read('src/m3e/M3eOffersFeedScreen.android.tsx');
    expect(feed).toMatch(/key=\{offer\.offerId\}/);
    expect(feed).toMatch(/FadeIn/);

    const addOffer = read('src/screens/AddOfferScreen.tsx');
    expect(addOffer).toMatch(/FadeIn/);

    const account = read('src/screens/accountView.tsx');
    expect(account).toMatch(/FadeIn/);
  });

  it('draws the first Add Offer step from the reference design (segmented progress, photo illustration)', () => {
    const design = read('../../m3e-build/screens-add-account.mjs');
    expect(design).toMatch(/ad_step_photo[\s\S]*?\['bar', 'Add Offer', 'arrow_back'\]/);
    expect(design).toMatch(/\['steps', 3, 0\]/);

    const screen = read('src/m3e/M3eAddOfferScreen.android.tsx');
    expect(screen).toMatch(/photo_placeholder/);
    expect(screen).toMatch(/ad_step_photo:i4_0/);
  });

  it('gives the safe-area provider the synchronous initial metrics', () => {
    const layout = read('app/_layout.tsx');

    expect(layout).toMatch(/initialWindowMetrics/);
    expect(layout).toMatch(/initialMetrics=\{initialWindowMetrics\}/);
  });
});
