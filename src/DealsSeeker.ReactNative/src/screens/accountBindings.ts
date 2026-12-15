/**
 * APP.M3E.001 C4-C9: the mapping between the approved account frames and the live
 * account state. Kept free of rendering so the frame wiring can be checked on its own
 * and the Android view only draws what it gets.
 */
import type { M3eFrameBinding } from '../m3e/frame.android';
import type { M3eThemeWorld } from './accountViewProps';

export interface AccountFrameOffer {
  offerId: string;
  businessName: string;
  description: string;
}

export type AccountDestination = 'profile' | 'settings' | 'my-offers' | 'owned-actions';

export type AccountFrameId =
  | 'ac_profile'
  | 'ac_settings'
  | 'ac_my_offers'
  | 'ac_my_offers_empty'
  | 'ac_owned_actions';

export interface AccountFrameActions {
  toProfile: () => void;
  toSettings: () => void;
  toMyOffers: () => void;
  toOwnedActions: (offerId: string) => void;
  selectWorld: (world: M3eThemeWorld) => void;
  toggleSystemTheme: () => void;
  selectAppearance: (appearance: 'light' | 'dark') => void;
  toggleNavigationMode: () => void;
  selectLanguage: (language: 'en' | 'es') => void;
  selectDefaultPresentation: (mode: 'feed' | 'map') => void;
  addOffer: () => void;
  editOffer: (offerId: string) => void;
  removeOffer: (offerId: string) => void;
  logout: () => void;
  openAvatarPicker: () => void;
  /** Retries a failed profile load; only bound while `loadFailed` stands (ACCOUNT.PROFILE.001-R17). */
  retryLoad?: () => void;
}

export interface AccountFrameInput {
  t: (key: string) => string;
  displayName: string;
  email: string;
  themeWorld: M3eThemeWorld;
  appearance: 'system' | 'light' | 'dark';
  systemTheme: boolean;
  carMode: boolean;
  language: string;
  defaultPresentation: 'feed' | 'map';
  offers: AccountFrameOffer[];
  status: string | null;
  selectedOfferId?: string;
  /** True only while no profile has arrived yet for this visit; gates fallback identity and the empty state (ACCOUNT.PROFILE.001-R17). */
  loading?: boolean;
  /** True only when that first load failed and no profile stands; presents the recoverable error with Refresh (R17). */
  loadFailed?: boolean;
  actions: AccountFrameActions;
}

export interface AccountFrameResult {
  frameId: AccountFrameId;
  bindings: Record<string, M3eFrameBinding>;
}

const NAV_TABS: Array<{ icon: 'explore' | 'favorite' | 'search' | 'chat' | 'person'; labelKey: string }> = [
  { icon: 'explore', labelKey: 'nav.offers' },
  { icon: 'favorite', labelKey: 'nav.favorites.short' },
  { icon: 'search', labelKey: 'nav.search' },
  { icon: 'chat', labelKey: 'nav.suggestions.short' },
  { icon: 'person', labelKey: 'nav.account.short' },
];

/** The tab bar is the real native one, so the frame's selected tab mirrors the app. */
export function accountNavBinding(t: (key: string) => string, selected = 4): M3eFrameBinding {
  return {
    selected,
    tabs: NAV_TABS.map((tab) => ({ icon: tab.icon, label: t(tab.labelKey) })),
  };
}

function backBinding(t: (key: string) => string, onBack: () => void): M3eFrameBinding {
  return { label: '', actionLabel: t('common.back'), onPress: onBack };
}

function statusBinding(status: string | null): M3eFrameBinding {
  return status ? { label: status } : { hidden: true };
}

const WORLDS: Array<{ world: M3eThemeWorld; labelKey: string; hintKey: string }> = [
  { world: 'golden', labelKey: 'theme.golden', hintKey: 'settings.world.golden' },
  { world: 'market', labelKey: 'theme.market', hintKey: 'settings.world.market' },
  { world: 'tangerine', labelKey: 'theme.tangerine', hintKey: 'settings.world.tangerine' },
];

function profileBindings(input: AccountFrameInput): Record<string, M3eFrameBinding> {
  const { actions, loadFailed, loading, t } = input;
  // Before the first load settles there is no identity to draw: the name slot
  // carries the loading/error copy instead of fallback data (R17), and the
  // My Offers button slot becomes the Refresh retry once the load has failed.
  return {
    'ac_profile:i0_0': accountNavBinding(t),
    'ac_profile:i1_0': {
      label: '',
      actionLabel: t('account.settings'),
      onActionPress: actions.toSettings,
    },
    'ac_profile:i2_0': { imageUri: null, onPress: actions.openAvatarPicker, testID: 'account-avatar' },
    'ac_profile:i3_0': {
      label: loadFailed ? t('account.offersLoadFailed') : loading ? t('account.loading') : input.displayName,
    },
    'ac_profile:i4_0': { label: loading || loadFailed ? '' : input.email },
    'ac_profile:i5_0': loadFailed
      ? { label: t('account.refresh'), onPress: actions.retryLoad }
      : { label: t('account.offers'), onPress: actions.toMyOffers },
    'ac_profile:i6_0': { label: t('account.logout'), onPress: actions.logout },
    'ac_profile:i7_0': statusBinding(input.status),
  };
}

function settingsBindings(input: AccountFrameInput): Record<string, M3eFrameBinding> {
  const { actions, appearance, carMode, defaultPresentation, language, systemTheme, t } = input;
  const bindings: Record<string, M3eFrameBinding> = {
    'ac_settings:i0_0': accountNavBinding(t),
    'ac_settings:i1_0': backBinding(t, actions.toProfile),
    'ac_settings:i2_0': { label: t('settings.world') },
    'ac_settings:i4_0': { label: t('nav.navigation') },
    'ac_settings:i5_0': {
      selected: carMode ? 1 : 0,
      tabs: [{ label: t('nav.pedestrian') }, { label: t('nav.car') }],
      onSelect: (index: number) => {
        if ((index === 1) !== carMode) {
          actions.toggleNavigationMode();
        }
      },
    },
    'ac_settings:i6_0': { label: t('nav.language') },
    'ac_settings:i7_0': {
      selected: language === 'es' ? 1 : 0,
      tabs: [{ label: t('language.en') }, { label: t('language.es') }],
      onSelect: (index: number) => actions.selectLanguage(index === 1 ? 'es' : 'en'),
    },
    'ac_settings:i8_0': {
      label: t('nav.systemTheme'),
      checked: systemTheme,
      onCheckedChange: actions.toggleSystemTheme,
    },
  };

  // The default offers view (OFFERS.MODE.SWITCH.001-R8) sits above the
  // appearance choice, which exists only while the system option is off and
  // sits last so hiding it never leaves a hole in the designed layout.
  bindings['ac_settings:i9_0'] = { label: t('settings.defaultView') };
  bindings['ac_settings:i10_0'] = {
    selected: defaultPresentation === 'map' ? 1 : 0,
    tabs: [{ label: t('offers.mode.feed') }, { label: t('offers.mode.map') }],
    onSelect: (index: number) => actions.selectDefaultPresentation(index === 1 ? 'map' : 'feed'),
  };
  bindings['ac_settings:i11_0'] = { label: t('settings.appearance'), hidden: systemTheme };
  bindings['ac_settings:i12_0'] = {
    hidden: systemTheme,
    selected: appearance === 'dark' ? 1 : 0,
    tabs: [{ label: t('settings.light') }, { label: t('settings.dark') }],
    onSelect: (index: number) => actions.selectAppearance(index === 1 ? 'dark' : 'light'),
  };

  WORLDS.forEach((entry, index) => {
    bindings[`ac_settings:i3_${index}`] = {
      label: t(entry.labelKey),
      supporting: t(entry.hintKey),
      icon: 'palette',
      trailingIcon: entry.world === input.themeWorld ? 'check' : null,
      onPress: () => actions.selectWorld(entry.world),
    };
  });

  return bindings;
}

function myOffersBindings(input: AccountFrameInput): AccountFrameResult {
  const { actions, loadFailed, loading, offers, t } = input;
  if (offers.length === 0) {
    // The empty frame is presented only once a completed load settles empty;
    // while loading or after a failure its slots carry that state instead (R17).
    return {
      frameId: 'ac_my_offers_empty',
      bindings: {
        'ac_my_offers_empty:i0_0': accountNavBinding(t),
        'ac_my_offers_empty:i1_0': backBinding(t, actions.toProfile),
        // Once settled empty, the hero heading draws title and hint under the illustration (APP.M3E.001-R14).
        'ac_my_offers_empty:i2_0': loading || loadFailed
          ? { label: loadFailed ? t('account.offersLoadFailed') : t('account.loading') }
          : { hidden: true },
        'ac_my_offers_empty:i3_0': loading || loadFailed ? { label: '' } : { hidden: true },
        'ac_my_offers_empty:i4_0': loading
          ? { hidden: true }
          : loadFailed
            ? { label: t('account.refresh'), onPress: actions.retryLoad }
            : { label: t('add.title'), onPress: actions.addOffer },
      },
    };
  }

  const bindings: Record<string, M3eFrameBinding> = {
    'ac_my_offers:i0_0': accountNavBinding(t),
    'ac_my_offers:i1_0': backBinding(t, actions.toProfile),
    'ac_my_offers:i3_0': { label: t('add.title'), onPress: actions.addOffer },
  };

  // The frame draws two rows; further offers stay reachable through the add action.
  offers.slice(0, 2).forEach((offer, index) => {
    bindings[`ac_my_offers:i2_${index}`] = {
      label: offer.businessName,
      supporting: offer.description,
      icon: 'restaurant',
      onPress: () => actions.toOwnedActions(offer.offerId),
    };
  });

  return { frameId: 'ac_my_offers', bindings };
}

function ownedActionsBindings(input: AccountFrameInput): Record<string, M3eFrameBinding> {
  const { actions, offers, selectedOfferId, status, t } = input;
  const selected = offers.find((offer) => offer.offerId === selectedOfferId);
  return {
    'ac_owned_actions:i0_0': accountNavBinding(t),
    'ac_owned_actions:i1_0': backBinding(t, actions.toMyOffers),
    'ac_owned_actions:i2_0': {
      label: selected?.businessName ?? '',
      supporting: selected?.description ?? '',
      icon: 'restaurant',
      onPress: actions.toMyOffers,
    },
    'ac_owned_actions:i3_0': {
      label: t('account.editOffer'),
      onPress: () => selected && actions.editOffer(selected.offerId),
    },
    'ac_owned_actions:i3_1': {
      label: t('account.removeOffer'),
      onPress: () => selected && actions.removeOffer(selected.offerId),
    },
    // The destructive confirmation is a real Compose dialog, not a drawn item.
    'ac_owned_actions:i4_0': { hidden: true },
    'ac_owned_actions:i5_0': statusBinding(status),
  };
}

export function accountFrame(destination: AccountDestination, input: AccountFrameInput): AccountFrameResult {
  switch (destination) {
    case 'settings':
      return { frameId: 'ac_settings', bindings: settingsBindings(input) };
    case 'my-offers':
      return myOffersBindings(input);
    case 'owned-actions':
      return { frameId: 'ac_owned_actions', bindings: ownedActionsBindings(input) };
    default:
      return { frameId: 'ac_profile', bindings: profileBindings(input) };
  }
}
