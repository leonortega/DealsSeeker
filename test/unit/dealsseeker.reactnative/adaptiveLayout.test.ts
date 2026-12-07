import { resolveOffersGridColumns } from '../../../src/DealsSeeker.ReactNative/src/utils/layout';
import {
  ADAPTIVE_TABLET_MIN_HEIGHT,
  ADAPTIVE_TABLET_MIN_WIDTH,
  resolveAddOfferAdaptiveFrame,
} from '../../../src/DealsSeeker.ReactNative/src/screens/adaptiveFrames';

describe('device-class grid columns (APP.ADAPTIVE.UX.001)', () => {
  it('uses one column on phone-sized widths', () => {
    expect(resolveOffersGridColumns(390)).toBe(1);
    expect(resolveOffersGridColumns(719)).toBe(1);
  });

  it('uses two columns on tablet-sized widths', () => {
    expect(resolveOffersGridColumns(720)).toBe(2);
    expect(resolveOffersGridColumns(1079)).toBe(2);
  });

  it('uses three columns on wide screens', () => {
    expect(resolveOffersGridColumns(1080)).toBe(3);
  });
});

describe('Add Offer tablet presentation (ADD.OFFER.TABLET.LAYOUT.001)', () => {
  it('keeps the phone composition below the shared tablet breakpoint', () => {
    expect(resolveAddOfferAdaptiveFrame({ width: 412, height: 892, step: 'place' })).toBeNull();
    expect(resolveAddOfferAdaptiveFrame({ width: ADAPTIVE_TABLET_MIN_WIDTH - 1, height: 900, step: 'place' })).toBeNull();
  });

  it('uses the designed tablet place frame from the shared breakpoint upward', () => {
    expect(
      resolveAddOfferAdaptiveFrame({
        width: ADAPTIVE_TABLET_MIN_WIDTH,
        height: ADAPTIVE_TABLET_MIN_HEIGHT,
        step: 'place',
      })
    ).toBe('adp_add_tablet');
    expect(resolveAddOfferAdaptiveFrame({ width: 1280, height: 800, step: 'place' })).toBe('adp_add_tablet');
  });

  it('keeps one bounded form column for the steps without a wide frame', () => {
    expect(resolveAddOfferAdaptiveFrame({ width: 1280, height: 800, step: 'photo' })).toBeNull();
    expect(resolveAddOfferAdaptiveFrame({ width: 1280, height: 800, step: 'details' })).toBeNull();
  });
});
