import { touchFloor } from '../../../src/DealsSeeker.ReactNative/src/utils/layout';

describe('platform-native touch affordances (APP.SHELL.002-R11)', () => {
  it('uses the larger touch floor on Android and the standard floor on iOS', () => {
    expect(touchFloor('android')).toBe(48);
    expect(touchFloor('ios')).toBe(44);
  });
});
