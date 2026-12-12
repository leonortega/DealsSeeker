import { usePathname } from 'expo-router';
import { SceneStyleInterpolators, Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { AppFooter } from '../../src/m3e/AppFooter.android';
import { useApp } from '../../src/hooks/useApp';
import { isPanelDestination, resolveTabFromRoute } from '../../src/navigation/tabs';
import { SearchScreen } from '../../src/screens/SearchScreen';
import { SuggestionsScreen } from '../../src/screens/SuggestionsScreen';
import { FavoritesScreen } from '../../src/screens/FavoritesScreen';

/**
 * APP.SHELL.001-R44 / APP.PLATFORM.CHROME.001-R21: file-based tabs whose bar is
 * the app's own Material 3 footer, so its top edge can carry the rounded,
 * shadowed surface the specs require.
 *
 * Search, Suggestions and Favorites open as rising panels over the current
 * view, like the comments and report sheets over the offers context, instead of
 * switching the tab scene behind them (OFFERS.SEARCH.001-R26,
 * SUGGESTIONS.SUBMIT.001-R1, OFFERS.FAVORITES.001-R18). The footer press opens
 * the panel, and the panels render beside the navigator so the view underneath
 * stays visible. A route that already owns its panel keeps it: the overlay then
 * stays out of the way.
 */
export default function TabsLayout() {
  const { activeTab, offersChromeHidden, openTab } = useApp();
  const segment = usePathname().split('/')[1] ?? '';

  return (
    <View style={styles.root}>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          sceneStyleInterpolator: SceneStyleInterpolators.forFade,
          // The panels' spring (M3eRisingSheet SPRING), so tab scenes
          // cross-fade with the same motion (APP.M3E.001-R13).
          transitionSpec: { animation: 'spring', config: { stiffness: 200, damping: 22, mass: 0.9 } },
        }}
        tabBar={({ navigateToTab, state }) =>
          // While the immersive photo hides the chrome on tap, the footer
          // leaves the screen without changing the scene height.
          offersChromeHidden ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={styles.chromeHidden}
            >
              <AppFooter
                selected={resolveTabFromRoute(state.routes[state.index]?.name ?? '') ?? 'offers'}
                onSelect={() => undefined}
              />
            </View>
          ) : (
          <AppFooter
            selected={resolveTabFromRoute(state.routes[state.index]?.name ?? '') ?? 'offers'}
            onSelect={(tab) => {
              // A panel destination opens over the current view; switching its
              // scene would replace that view behind the panel.
              if (isPanelDestination(tab)) {
                openTab(tab);
                return;
              }
              const route = state.routes.find((candidate) => candidate.name === tab);
              if (route) {
                navigateToTab(route.key);
              }
            }}
          />
        )}
      >
        <Tabs.Screen name="offers" />
        <Tabs.Screen name="favorites" />
        <Tabs.Screen name="search" />
        <Tabs.Screen name="suggestions" />
        <Tabs.Screen name="account" />
      </Tabs>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {activeTab === 'favorites' && segment !== 'favorites' ? <FavoritesScreen /> : null}
        {activeTab === 'search' && segment !== 'search' ? <SearchScreen /> : null}
        {activeTab === 'suggestions' && segment !== 'suggestions' ? <SuggestionsScreen /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  chromeHidden: { opacity: 0 },
});
