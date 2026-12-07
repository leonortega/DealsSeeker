import type { MainTab } from '../api/types';
import type { PlatformTabIconName } from '../components/PlatformTabIcon';

export interface TabDestination {
  name: MainTab;
  labelKey: string;
  icon: PlatformTabIconName;
}

/** Footer order from the M3E design (APP.SHELL.001-R1): Offers, Favorites, Search, Suggestions, My Account. */
export const MAIN_TAB_DESTINATIONS: readonly TabDestination[] = [
  { name: 'offers', labelKey: 'nav.offers', icon: 'offers' },
  { name: 'favorites', labelKey: 'nav.favorites', icon: 'favorites' },
  { name: 'search', labelKey: 'nav.search', icon: 'search' },
  { name: 'suggestions', labelKey: 'nav.suggestions', icon: 'suggestions' },
  { name: 'account', labelKey: 'nav.account', icon: 'account' },
];

export function resolveTabFromRoute(routeName: string): MainTab | null {
  return MAIN_TAB_DESTINATIONS.find((destination) => destination.name === routeName)?.name ?? null;
}
