/**
 * APP.M3E.001 C4-C9 account wiring: the pure mapping from account state to the
 * approved frames, checked without rendering any Compose view.
 */
import { accountFrame, type AccountDestination, type AccountFrameActions } from '../../../src/DealsSeeker.ReactNative/src/screens/accountBindings';
import type { M3eThemeWorld } from '../../../src/DealsSeeker.ReactNative/src/screens/accountViewProps';
import { m3eDesign } from '../../../src/DealsSeeker.ReactNative/src/m3e/frame.android';

const OFFERS = [
  { offerId: 'o1', businessName: 'Main Street Cafe', description: 'Flat white for a euro' },
  { offerId: 'o2', businessName: 'Taco Tuesday', description: 'Two for one' },
];

function actions(): AccountFrameActions {
  return {
    toProfile: jest.fn(),
    toSettings: jest.fn(),
    toMyOffers: jest.fn(),
    toOwnedActions: jest.fn(),
    selectWorld: jest.fn(),
    toggleSystemTheme: jest.fn(),
    selectAppearance: jest.fn(),
    toggleNavigationMode: jest.fn(),
    selectLanguage: jest.fn(),
    selectDefaultPresentation: jest.fn(),
    addOffer: jest.fn(),
    editOffer: jest.fn(),
    removeOffer: jest.fn(),
    logout: jest.fn(),
    openAvatarPicker: jest.fn(),
    retryLoad: jest.fn(),
  };
}

function frameFor(
  destination: AccountDestination,
  overrides: Record<string, unknown> = {},
): { actions: AccountFrameActions; frameId: string; bindings: Record<string, any> } {
  const acts = actions();
  const result = accountFrame(destination, {
    actions: acts,
    appearance: 'light',
    carMode: false,
    defaultPresentation: 'feed',
    displayName: 'Tester',
    email: 'tester@example.com',
    language: 'en',
    offers: OFFERS,
    selectedOfferId: undefined,
    status: null,
    systemTheme: false,
    t: (key: string) => key,
    themeWorld: 'tangerine' as M3eThemeWorld,
    ...overrides,
  });
  return { actions: acts, frameId: result.frameId, bindings: result.bindings };
}

describe('APP.M3E.001 account frames (Android)', () => {
  it('maps every account destination onto an approved frame', () => {
    const destinations: AccountDestination[] = ['profile', 'settings', 'my-offers', 'owned-actions'];
    for (const destination of destinations) {
      const { frameId, bindings } = frameFor(destination);
      const designed = m3eDesign.frames.find((frame: { id: string }) => frame.id === frameId);
      expect(designed).toBeTruthy();
      // Every bound item really is part of that frame.
      for (const itemId of Object.keys(bindings)) {
        expect({ itemId, designed: itemId.includes(frameId) }).toEqual({
          itemId,
          designed: true,
        });
      }
    }
  });

  it('draws the signed-in identity on the profile frame', () => {
    const { bindings } = frameFor('profile');

    expect(bindings['ac_profile:i3_0'].label).toBe('Tester');
    expect(bindings['ac_profile:i4_0'].label).toBe('tester@example.com');
    expect(bindings['ac_profile:i2_0'].testID).toBe('account-avatar');
    expect(bindings['ac_profile:i1_0'].actionLabel).toBe('account.settings');
    // The designed bottom navigation is replaced by the real native tab bar.
    expect(bindings['ac_profile:i0_0'].tabs.map((tab: { label: string }) => tab.label)).toEqual([
      'nav.offers',
      'nav.favorites.short',
      'nav.search',
      'nav.suggestions.short',
      'nav.account.short',
    ]);
    expect(bindings['ac_profile:i7_0'].hidden).toBe(true);
  });

  it('opens the avatar picker from the profile avatar and logs out', () => {
    const { actions: acts, bindings } = frameFor('profile');

    bindings['ac_profile:i2_0'].onPress();
    expect(acts.openAvatarPicker).toHaveBeenCalledTimes(1);

    bindings['ac_profile:i6_0'].onPress();
    expect(acts.logout).toHaveBeenCalledTimes(1);
  });

  it('presents the loading state instead of fallback identity while the profile loads (ACCOUNT.PROFILE.001-R17)', () => {
    const { bindings } = frameFor('profile', { loadFailed: false, loading: true });

    expect(bindings['ac_profile:i3_0'].label).toBe('account.loading');
    expect(bindings['ac_profile:i4_0'].label).toBe('');
  });

  it('presents a Refresh retry instead of fallback identity when the load fails (ACCOUNT.PROFILE.001-R17)', () => {
    const { actions: acts, bindings } = frameFor('profile', { loadFailed: true, loading: false });

    expect(bindings['ac_profile:i3_0'].label).toBe('account.offersLoadFailed');
    expect(bindings['ac_profile:i5_0'].label).toBe('account.refresh');
    bindings['ac_profile:i5_0'].onPress();
    expect(acts.retryLoad).toHaveBeenCalledTimes(1);
  });

  it('does not present the owned-offers empty state while loading or after a failed load (ACCOUNT.PROFILE.001-R17)', () => {
    const loading = frameFor('my-offers', { loadFailed: false, loading: true, offers: [] });
    expect(loading.bindings['ac_my_offers_empty:i2_0'].label).toBe('account.loading');
    expect(loading.bindings['ac_my_offers_empty:i4_0'].hidden).toBe(true);

    const failed = frameFor('my-offers', { loadFailed: true, loading: false, offers: [] });
    expect(failed.bindings['ac_my_offers_empty:i2_0'].label).toBe('account.offersLoadFailed');
    expect(failed.bindings['ac_my_offers_empty:i4_0'].label).toBe('account.refresh');
    failed.bindings['ac_my_offers_empty:i4_0'].onPress();
    expect(failed.actions.retryLoad).toHaveBeenCalledTimes(1);
  });

  it('shows a status line only once there is one', () => {
    const { bindings } = frameFor('profile', { status: 'account.avatarSaveFailed' });
    expect(bindings['ac_profile:i7_0'].label).toBe('account.avatarSaveFailed');
  });

  it('lists the three theme worlds with the current one marked', () => {
    const { bindings } = frameFor('settings');

    expect(bindings['ac_settings:i2_0'].label).toBe('settings.world');
    expect(bindings['ac_settings:i3_0'].label).toBe('theme.golden');
    expect(bindings['ac_settings:i3_0'].trailingIcon).toBeNull();
    expect(bindings['ac_settings:i3_2'].trailingIcon).toBe('check');
    expect(bindings['ac_settings:i8_0'].checked).toBe(false);
  });

  it('selects a world and toggles the system theme', () => {
    const { actions: acts, bindings } = frameFor('settings', { systemTheme: true });

    bindings['ac_settings:i3_0'].onPress();
    expect(acts.selectWorld).toHaveBeenCalledWith('golden');
    expect(bindings['ac_settings:i8_0'].checked).toBe(true);
    bindings['ac_settings:i8_0'].onCheckedChange?.(false);
    expect(acts.toggleSystemTheme).toHaveBeenCalledTimes(1);
  });

  it('offers the Light/Dark choice only while the system option is off', () => {
    const system = frameFor('settings', { systemTheme: true, appearance: 'system' });
    expect(system.bindings['ac_settings:i11_0'].hidden).toBe(true);
    expect(system.bindings['ac_settings:i12_0'].hidden).toBe(true);

    const explicit = frameFor('settings', { systemTheme: false, appearance: 'dark' });
    expect(explicit.bindings['ac_settings:i11_0'].hidden).toBe(false);
    expect(explicit.bindings['ac_settings:i12_0'].hidden).toBe(false);
    expect(explicit.bindings['ac_settings:i12_0'].tabs.map((tab: { label: string }) => tab.label)).toEqual([
      'settings.light',
      'settings.dark',
    ]);
    expect(explicit.bindings['ac_settings:i12_0'].selected).toBe(1);

    explicit.bindings['ac_settings:i12_0'].onSelect(0);
    expect(explicit.actions.selectAppearance).toHaveBeenCalledWith('light');
    explicit.bindings['ac_settings:i12_0'].onSelect(1);
    expect(explicit.actions.selectAppearance).toHaveBeenCalledWith('dark');
  });

  it('offers the default offers view above the appearance choice (OFFERS.MODE.SWITCH.001-R8)', () => {
    const feedDefault = frameFor('settings', { defaultPresentation: 'feed' });
    expect(feedDefault.bindings['ac_settings:i9_0'].label).toBe('settings.defaultView');
    expect(feedDefault.bindings['ac_settings:i10_0'].selected).toBe(0);
    expect(feedDefault.bindings['ac_settings:i10_0'].tabs.map((tab: { label: string }) => tab.label)).toEqual([
      'offers.mode.feed',
      'offers.mode.map',
    ]);

    const mapDefault = frameFor('settings', { defaultPresentation: 'map' });
    expect(mapDefault.bindings['ac_settings:i10_0'].selected).toBe(1);
    mapDefault.bindings['ac_settings:i10_0'].onSelect(0);
    expect(mapDefault.actions.selectDefaultPresentation).toHaveBeenCalledWith('feed');
    mapDefault.bindings['ac_settings:i10_0'].onSelect(1);
    expect(mapDefault.actions.selectDefaultPresentation).toHaveBeenCalledWith('map');
  });

  it('keeps the language and travel mode on the settings screen', () => {
    const { actions: acts, bindings } = frameFor('settings', { carMode: true, language: 'es' });

    expect(bindings['ac_settings:i4_0'].label).toBe('nav.navigation');
    expect(bindings['ac_settings:i5_0'].tabs.map((tab: { label: string }) => tab.label)).toEqual([
      'nav.pedestrian',
      'nav.car',
    ]);
    expect(bindings['ac_settings:i5_0'].selected).toBe(1);
    expect(bindings['ac_settings:i6_0'].label).toBe('nav.language');
    expect(bindings['ac_settings:i7_0'].tabs.map((tab: { label: string }) => tab.label)).toEqual([
      'language.en',
      'language.es',
    ]);
    expect(bindings['ac_settings:i7_0'].selected).toBe(1);

    bindings['ac_settings:i7_0'].onSelect(0);
    expect(acts.selectLanguage).toHaveBeenCalledWith('en');
    bindings['ac_settings:i7_0'].onSelect(1);
    expect(acts.selectLanguage).toHaveBeenCalledWith('es');
  });

  it('applies the travel mode only when the segment actually changes', () => {
    const { actions: acts, bindings } = frameFor('settings');
    expect(bindings['ac_settings:i5_0'].selected).toBe(0);

    bindings['ac_settings:i5_0'].onSelect(0);
    expect(acts.toggleNavigationMode).not.toHaveBeenCalled();

    bindings['ac_settings:i5_0'].onSelect(1);
    expect(acts.toggleNavigationMode).toHaveBeenCalledTimes(1);
  });

  it('offers an empty owned-offers frame with a next action', () => {
    const { actions: acts, frameId, bindings } = frameFor('my-offers', { offers: [] });

    expect(frameId).toBe('ac_my_offers_empty');
    // Title and hint move to the hero heading under the illustration (APP.M3E.001-R14).
    expect(bindings['ac_my_offers_empty:i2_0'].hidden).toBe(true);
    expect(bindings['ac_my_offers_empty:i3_0'].hidden).toBe(true);

    bindings['ac_my_offers_empty:i4_0'].onPress();
    expect(acts.addOffer).toHaveBeenCalledTimes(1);
  });

  it('lists owned offers and opens the selected one for action', () => {
    const { actions: acts, frameId, bindings } = frameFor('my-offers');

    expect(frameId).toBe('ac_my_offers');
    expect(bindings['ac_my_offers:i2_0'].label).toBe('Main Street Cafe');
    expect(bindings['ac_my_offers:i2_1'].label).toBe('Taco Tuesday');
    // The frame draws two rows; a third offer stays reachable through the add action.
    expect(bindings['ac_my_offers:i2_2']).toBeUndefined();
    expect(bindings['ac_my_offers:i3_0'].label).toBe('add.title');

    bindings['ac_my_offers:i2_1'].onPress();
    expect(acts.toOwnedActions).toHaveBeenCalledWith('o2');
  });

  it('edits and removes the owned offer the user picked', () => {
    const { actions: acts, bindings } = frameFor('owned-actions', { selectedOfferId: 'o2' });

    expect(bindings['ac_owned_actions:i2_0'].label).toBe('Taco Tuesday');
    expect(bindings['ac_owned_actions:i4_0'].hidden).toBe(true);

    bindings['ac_owned_actions:i3_0'].onPress();
    expect(acts.editOffer).toHaveBeenCalledWith('o2');

    bindings['ac_owned_actions:i3_1'].onPress();
    expect(acts.removeOffer).toHaveBeenCalledWith('o2');
  });

  it('goes back one frame at a time', () => {
    const settings = frameFor('settings');
    settings.bindings['ac_settings:i1_0'].onPress();
    expect(settings.actions.toProfile).toHaveBeenCalledTimes(1);

    const owned = frameFor('owned-actions');
    owned.bindings['ac_owned_actions:i1_0'].onPress();
    expect(owned.actions.toMyOffers).toHaveBeenCalledTimes(1);
  });
});
