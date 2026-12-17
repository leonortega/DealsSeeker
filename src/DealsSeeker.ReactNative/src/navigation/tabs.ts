import type { MainTab } from '../api/types';

/** Icon roles for the footer destinations, in the shared Material Symbols vocabulary. */
export type PlatformTabIconName =
  | 'account'
  | 'suggestions'
  | 'offers'
  | 'explore'
  | 'create'
  | 'search'
  | 'help'
  | 'favorites'
  | 'report'
  | 'chat'
  | 'thumbUp'
  | 'eventAvailable'
  | 'chevronForward'
  | 'chevronBackward';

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

/**
 * Footer destinations that open as rising panels over the current view instead
 * of switching the tab scene (APP.BOTTOM_SHEET.001, OFFERS.SEARCH.001-R26,
 * SUGGESTIONS.SUBMIT.001-R1): the view behind them stays visible, like the
 * comments and report sheets over the offers context.
 */
export const PANEL_DESTINATIONS: readonly MainTab[] = ['favorites', 'search', 'suggestions'];

export function isPanelDestination(tab: MainTab): boolean {
  return PANEL_DESTINATIONS.includes(tab);
}
