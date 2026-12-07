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

export type AccountDestination = 'profile' | 'settings' | 'settings-more' | 'my-offers' | 'owned-actions';

export type AccountFrameId =
  | 'ac_profile'
  | 'ac_settings'
  | 'ac_settings_more'
  | 'ac_my_offers'
  | 'ac_my_offers_empty'
  | 'ac_owned_actions';

export interface AccountFrameActions {
  toProfile: () => void;
  toSettings: () => void;
  toSettingsMore: () => void;
  toMyOffers: () => void;
  toOwnedActions: (offerId: string) => void;
  selectWorld: (world: M3eThemeWorld) => void;
  toggleSystemTheme: () => void;
  toggleNavigationMode: () => void;
  toggleLanguage: () => void;
  addOffer: () => void;
  editOffer: (offerId: string) => void;
  removeOffer: (offerId: string) => void;
  logout: () => void;
  openAvatarPicker: () => void;
}

export interface AccountFrameInput {
  t: (key: string) => string;
  displayName: string;
  email: string;
  themeWorld: M3eThemeWorld;
  systemTheme: boolean;
  carMode: boolean;
  language: string;
  offers: AccountFrameOffer[];
  status: string | null;
  selectedOfferId?: string;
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

const WORLDS: Array<{ world: M3eThemeWorld; labelKey: string; hintKey: string; icon: 'light_mode' | 'wb_sunny' | 'palette' }> = [
  { world: 'golden', labelKey: 'theme.golden', hintKey: 'settings.world.golden', icon: 'light_mode' },
  { world: 'market', labelKey: 'theme.market', hintKey: 'settings.world.market', icon: 'wb_sunny' },
  { world: 'tangerine', labelKey: 'theme.tangerine', hintKey: 'settings.world.tangerine', icon: 'palette' },
];

function profileBindings(input: AccountFrameInput): Record<string, M3eFrameBinding> {
  const { actions, t } = input;
  return {
    'ac_profile:i0_0': accountNavBinding(t),
    'ac_profile:i1_0': {
      label: '',
      actionLabel: t('account.settings'),
      onActionPress: actions.toSettings,
    },
    'ac_profile:i2_0': { imageUri: null, onPress: actions.openAvatarPicker, testID: 'account-avatar' },
    'ac_profile:i3_0': { label: input.displayName },
    'ac_profile:i4_0': { label: input.email },
    'ac_profile:i5_0': { label: t('account.offers'), onPress: actions.toMyOffers },
    'ac_profile:i6_0': { label: t('account.logout'), onPress: actions.logout },
    'ac_profile:i7_0': statusBinding(input.status),
  };
}

function settingsBindings(input: AccountFrameInput): Record<string, M3eFrameBinding> {
  const { actions, t } = input;
  const bindings: Record<string, M3eFrameBinding> = {
    'ac_settings:i0_0': accountNavBinding(t),
    'ac_settings:i1_0': backBinding(t, actions.toProfile),
    'ac_settings:i2_0': { label: t('settings.world') },
    'ac_settings:i4_0': {
      label: t('nav.systemTheme'),
      checked: input.systemTheme,
      onCheckedChange: actions.toggleSystemTheme,
    },
    'ac_settings:i5_0': {
      label: t('nav.navigation'),
      supporting: t('settings.directionsHint'),
      onPress: actions.toSettingsMore,
    },
    'ac_settings:i6_0': {
      label: t('nav.language'),
      supporting: input.language.toUpperCase(),
      icon: 'translate',
      onPress: actions.toSettingsMore,
    },
  };

  WORLDS.forEach((entry, index) => {
    bindings[`ac_settings:i3_${index}`] = {
      label: t(entry.labelKey),
      supporting: t(entry.hintKey),
      icon: entry.icon,
      trailingIcon: entry.world === input.themeWorld ? 'check' : null,
      onPress: () => actions.selectWorld(entry.world),
    };
  });

  return bindings;
}

function settingsMoreBindings(input: AccountFrameInput): Record<string, M3eFrameBinding> {
  const { actions, carMode, language, t } = input;
  return {
    'ac_settings_more:i0_0': accountNavBinding(t),
    'ac_settings_more:i1_0': backBinding(t, actions.toSettings),
    'ac_settings_more:i2_0': {
      label: t('nav.language'),
      supporting: language === 'es' ? 'Español' : 'English',
      onPress: actions.toggleLanguage,
    },
    'ac_settings_more:i3_0': {
      selected: carMode ? 1 : 0,
      tabs: [{ label: t('nav.pedestrian') }, { label: t('nav.car') }],
      onSelect: (index: number) => {
        if ((index === 1) !== carMode) {
          actions.toggleNavigationMode();
        }
      },
    },
    'ac_settings_more:i4_0': {
      label: carMode ? t('settings.directionsCar') : t('settings.directionsWalk'),
      onPress: actions.toSettings,
    },
  };
}

function myOffersBindings(input: AccountFrameInput): AccountFrameResult {
  const { actions, offers, t } = input;
  if (offers.length === 0) {
    return {
      frameId: 'ac_my_offers_empty',
      bindings: {
        'ac_my_offers_empty:i0_0': accountNavBinding(t),
        'ac_my_offers_empty:i1_0': backBinding(t, actions.toProfile),
        'ac_my_offers_empty:i2_0': { label: t('account.noOffers') },
        'ac_my_offers_empty:i3_0': { label: t('account.noOffersHint') },
        'ac_my_offers_empty:i4_0': { label: t('add.title'), onPress: actions.addOffer },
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
    case 'settings-more':
      return { frameId: 'ac_settings_more', bindings: settingsMoreBindings(input) };
    case 'my-offers':
      return myOffersBindings(input);
    case 'owned-actions':
      return { frameId: 'ac_owned_actions', bindings: ownedActionsBindings(input) };
    default:
      return { frameId: 'ac_profile', bindings: profileBindings(input) };
  }
}
