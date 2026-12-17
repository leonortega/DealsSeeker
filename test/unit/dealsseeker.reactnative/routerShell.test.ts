import fs from 'fs';
import path from 'path';

/**
 * The live shell is the Expo Router tree: `app/_layout.tsx` (stack, status bar,
 * predictive back) plus `app/(tabs)/_layout.tsx` (the app's Material 3 footer).
 * The old Paper navigator is gone, so these source-level checks keep the
 * contracts that used to be asserted through it (APP.SHELL.001,
 * APP.THEME.001-R10, OFFERS.NAV.ADD.001-R43).
 */
const read = (file: string) =>
  fs.readFileSync(path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative', file), 'utf8');

const layout = read('app/_layout.tsx');
const tabs = read('app/(tabs)/_layout.tsx');

describe('router shell (APP.SHELL.001)', () => {
  it('draws the five footer destinations from the shared tab list', () => {
    expect(layout).toMatch(/MAIN_TAB_DESTINATIONS/);
    expect(layout).toMatch(/resolveTabFromRoute/);
    expect(tabs).toMatch(/expo-router\/js-tabs/);
    expect(tabs).toMatch(/<AppFooter/);
    for (const route of ['offers', 'favorites', 'search', 'suggestions', 'account']) {
      expect(tabs).toMatch(new RegExp(`<Tabs\\.Screen[^>]*name="${route}"`));
    }
  });

  it('derives the status bar from the rendered route', () => {
    expect(layout).toMatch(/resolveRouteChrome/);
    expect(layout).not.toMatch(/resolveShellChrome\(immersiveOffers/);
    expect(layout).toMatch(/'auth'/);
  });

  it('keeps the predictive-back handler and no hardware Back interceptor', () => {
    expect(layout).toMatch(/BackNavigationHandler/);
    expect(layout).not.toMatch(/hardwareBackPress/);
  });

  it('never renders a shell-level Create action (OFFERS.NAV.ADD.001-R43)', () => {
    // The create action belongs to the Offers frames (of_feed:i19_0 /
    // of_map:i7_0) and must not appear on Favorites, Search, Suggestions or
    // My Account.
    for (const source of [layout, tabs]) {
      expect(source).not.toMatch(/CreateOfferFab|FloatingActionButton|nav\.createOffer/);
    }
  });
});
