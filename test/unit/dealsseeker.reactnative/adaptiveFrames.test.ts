import {
  resolveAddOfferAdaptiveFrame,
  resolveOffersAdaptiveFrame,
} from '../../../src/DealsSeeker.ReactNative/src/screens/adaptiveFrames';

/** The phone emulator in portrait, the same phone in landscape, and a tablet. */
const PHONE_PORTRAIT = { width: 412, height: 892 };
const PHONE_LANDSCAPE = { width: 892, height: 412 };
const TABLET = { width: 1280, height: 800 };

describe('resolveOffersAdaptiveFrame', () => {
  test('portrait phones keep the standard Offers frame', () => {
    expect(resolveOffersAdaptiveFrame(PHONE_PORTRAIT)).toBeNull();
  });

  test('a short landscape viewport gets the landscape frame', () => {
    expect(resolveOffersAdaptiveFrame(PHONE_LANDSCAPE)).toBe('adp_landscape');
  });

  test('a wide viewport gets the tablet frame before the landscape one', () => {
    expect(resolveOffersAdaptiveFrame(TABLET)).toBe('adp_tablet');
    // A small tablet is still wide and tall enough for the rail layout.
    expect(resolveOffersAdaptiveFrame({ width: 900, height: 700 })).toBe('adp_tablet');
  });

  test('an expanded but short window is not mistaken for a tablet', () => {
    expect(resolveOffersAdaptiveFrame({ width: 900, height: 460 })).toBe('adp_landscape');
  });
});

describe('resolveAddOfferAdaptiveFrame', () => {
  test('only the place step has a designed tablet presentation', () => {
    expect(resolveAddOfferAdaptiveFrame({ ...TABLET, step: 'place' })).toBe('adp_add_tablet');
    expect(resolveAddOfferAdaptiveFrame({ ...TABLET, step: 'photo' })).toBeNull();
    expect(resolveAddOfferAdaptiveFrame({ ...TABLET, step: 'details' })).toBeNull();
  });

  test('the place step keeps its phone frame on compact viewports', () => {
    expect(resolveAddOfferAdaptiveFrame({ ...PHONE_PORTRAIT, step: 'place' })).toBeNull();
    expect(resolveAddOfferAdaptiveFrame({ ...PHONE_LANDSCAPE, step: 'place' })).toBeNull();
  });
});
