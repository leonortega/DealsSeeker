/**
 * APP.SHELL.001-R44 / APP.PLATFORM.CHROME.001-R21: the app's shared footer.
 * A real Material 3 NavigationBar from the platform component library, on a
 * surface with rounded top corners and a shadow, used as the tab bar of the JS
 * tabs so the footer's top edge can carry the app's shape. The bar floats over
 * the tab scene (the layout gives it no column space) and its corners stay
 * transparent, so the view behind - the immersive offer photo included - shows
 * through them.
 */
import { Host, Shape } from '@expo/ui/jetpack-compose';
import { StyleSheet } from 'react-native';
import type { MainTab } from '../api/types';
import { useApp } from '../hooks/useApp';
import {
  Column,
  M3E_SHAPE,
  M3eBottomNav,
  Surface,
  fillMaxWidth,
  m3eColorOverrides,
  padding,
  type M3eNavItem,
} from './kit.android';
import type { M3eAndroidIconName } from './m3eAndroidIcons.android';

/** The five destinations in the spec order (APP.SHELL.001-R1), labelled as the frames draw them. */
const FOOTER_ITEMS: Array<{ name: MainTab; icon: M3eAndroidIconName; labelKey: string }> = [
  { name: 'offers', icon: 'attach_money', labelKey: 'nav.offers' },
  { name: 'favorites', icon: 'favorite', labelKey: 'nav.favorites.short' },
  { name: 'search', icon: 'search', labelKey: 'nav.search' },
  { name: 'suggestions', icon: 'lightbulb', labelKey: 'nav.suggestions.short' },
  { name: 'account', icon: 'person', labelKey: 'nav.account.short' },
];

/** Same elevation as the Material 3 extended FAB ("+ Create"). */
const FOOTER_ELEVATION = 6;
/** Space above the bar where the elevation shadow is drawn, instead of clipped. */
const SHADOW_ROOM = 12;

export interface AppFooterProps {
  selected: MainTab;
  onSelect: (tab: MainTab) => void;
}

export function AppFooter({ selected, onSelect }: AppFooterProps) {
  const { palette, t } = useApp();
  const items: M3eNavItem[] = FOOTER_ITEMS.map((item) => ({ icon: item.icon, label: t(item.labelKey) }));
  const index = Math.max(
    0,
    FOOTER_ITEMS.findIndex((item) => item.name === selected)
  );

  return (
    <Host
      colorScheme={palette.mode}
      colorOverrides={m3eColorOverrides(palette)}
      matchContents={{ horizontal: false, vertical: true }}
      seedColor={palette.accent}
      style={styles.host}
    >
      {/* Transparent outside the rounded bar, so the corners reveal the view
          behind instead of painting a second background over it. */}
      <Surface color="#00000000" modifiers={[fillMaxWidth()]}>
        <Column modifiers={[fillMaxWidth(), padding(0, SHADOW_ROOM, 0, 0)]}>
          <Surface
            color={palette.background}
            modifiers={[fillMaxWidth()]}
            shadowElevation={FOOTER_ELEVATION}
            shape={Shape.RoundedCorner({
              cornerRadii: {
                topStart: M3E_SHAPE.card,
                topEnd: M3E_SHAPE.card,
                bottomStart: 0,
                bottomEnd: 0,
              },
            })}
          >
            <M3eBottomNav
              containerColor="#00000000"
              items={items}
              selected={index}
              onSelect={(next) => onSelect(FOOTER_ITEMS[next].name)}
              testID="app-footer"
            />
          </Surface>
        </Column>
      </Surface>
    </Host>
  );
}

const styles = StyleSheet.create({
  // The footer floats over the tab scene: the layout keeps no column space for
  // it, so the scene (and the immersive photo) runs behind the bar.
  host: { width: '100%', position: 'absolute', left: 0, right: 0, bottom: 0 },
});
