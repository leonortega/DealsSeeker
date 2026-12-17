/**
 * APP.SHELL.001-R44 / APP.PLATFORM.CHROME.001-R21: the app's shared footer.
 * A compact floating pill row of the five destinations, inset from the
 * screen edges, used as the tab bar of the JS tabs. The pill floats over the
 * tab scene (the layout gives it no column space) and the surround outside it
 * is transparent, so the view behind - the immersive offer photo and the
 * reference backdrops included - shows through around the pill. The row is
 * drawn directly at pill height instead of the platform bar's fixed height
 * plus window insets, which left dead space above and below the icons.
 */
import { Host, Shape } from '@expo/ui/jetpack-compose';
import { clickable } from '@expo/ui/jetpack-compose/modifiers';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MainTab } from '../api/types';
import { useApp } from '../hooks/useApp';
import {
  Box,
  Column,
  Icon,
  M3eText,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  height,
  m3eColorOverrides,
  padding,
  size,
  testIdModifier,
  weight,
} from './kit.android';
import { m3eAndroidIconSource, type M3eAndroidIconName } from './m3eAndroidIcons.android';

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
/** Space above the pill where the elevation shadow is drawn, instead of clipped. */
const SHADOW_ROOM = 12;
/** Pill height: icon slot, label and breathing room, with no dead inset space. */
const FOOTER_HEIGHT = 84;

export interface AppFooterProps {
  selected: MainTab;
  onSelect: (tab: MainTab) => void;
}

export function AppFooter({ selected, onSelect }: AppFooterProps) {
  const { palette, t } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <Host
      colorScheme={palette.mode}
      colorOverrides={m3eColorOverrides(palette)}
      matchContents={{ horizontal: false, vertical: true }}
      seedColor={palette.accent}
      style={styles.host}
    >
      {/* Transparent outside the floating pill, so the scene behind shows
          through the surround instead of painting a second background. */}
      <Surface color="#00000000" modifiers={[fillMaxWidth()]}>
        <Column modifiers={[fillMaxWidth(), padding(8, SHADOW_ROOM, 8, 10 + insets.bottom)]}>
          <Surface
            color={palette.background}
            modifiers={[fillMaxWidth(), height(FOOTER_HEIGHT), testIdModifier('app-footer')]}
            shadowElevation={FOOTER_ELEVATION}
            shape={Shape.Pill({})}
          >
            <Row modifiers={[fillMaxWidth(), fillMaxSize()]} verticalAlignment="center">
              {FOOTER_ITEMS.map((item) => {
                const isSelected = item.name === selected;
                return (
                  <Box
                    key={item.name}
                    modifiers={[
                      weight(1),
                      fillMaxSize(),
                      clickable(() => onSelect(item.name)),
                      testIdModifier(`app-footer:${item.name}`),
                    ]}
                  >
                    <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                      <Column verticalArrangement={{ spacedBy: 4 }}>
                        {/* Fixed icon slot: the indicator pill and the glyph keep the
                            same geometry on every item, selected or not, so the
                            icons and labels stay on one baseline row. */}
                        <Box contentAlignment="center" modifiers={[size(64, 32)]}>
                          <Surface
                            color={isSelected ? palette.panelAlt : '#00000000'}
                            contentColor={isSelected ? palette.accentText : palette.inkMuted}
                            shape={Shape.Pill({})}
                            modifiers={[size(56, 32)]}
                          >
                            <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                              <Icon source={m3eAndroidIconSource(item.icon)} />
                            </Box>
                          </Surface>
                        </Box>
                        {/* Fixed label slot: the text centers under the icon slot
                            instead of hugging the column's start edge. */}
                        <Box contentAlignment="center" modifiers={[size(64, 18)]}>
                          <M3eText size={12} maxLines={1} color={isSelected ? palette.accentText : palette.inkMuted}>
                            {t(item.labelKey)}
                          </M3eText>
                        </Box>
                      </Column>
                    </Box>
                  </Box>
                );
              })}
            </Row>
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
