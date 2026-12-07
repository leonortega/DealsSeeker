import { shouldShowShellCreateAction } from '../../../src/DealsSeeker.ReactNative/src/navigation/createActionVisibility';

describe('shouldShowShellCreateAction (OFFERS.NAV.ADD.001-R3/R5)', () => {
  it('never shows the shell Create action on Android Offers (feed and map frames draw their own)', () => {
    expect(
      shouldShowShellCreateAction({ platform: 'android', pathname: '/offers', sheetCount: 0 })
    ).toBe(false);
    expect(
      shouldShowShellCreateAction({ platform: 'android', pathname: '/offers/map', sheetCount: 0 })
    ).toBe(false);
    expect(
      shouldShowShellCreateAction({ platform: 'android', pathname: '/offers', sheetCount: 2 })
    ).toBe(false);
  });

  it('shows the shell Create action on iOS Offers while no sheet is open', () => {
    expect(
      shouldShowShellCreateAction({ platform: 'ios', pathname: '/offers', sheetCount: 0 })
    ).toBe(true);
  });

  it('hides the shell Create action while a sheet is open', () => {
    expect(
      shouldShowShellCreateAction({ platform: 'ios', pathname: '/offers', sheetCount: 1 })
    ).toBe(false);
  });

  it('keeps the Create action on the Offers destination only', () => {
    for (const pathname of ['/favorites', '/search', '/account', '/login', '/add-offer']) {
      expect(shouldShowShellCreateAction({ platform: 'ios', pathname, sheetCount: 0 })).toBe(false);
    }
  });
});
