import { Tabs } from 'expo-router/js-tabs';
import { AppFooter } from '../../src/m3e/AppFooter.android';
import { resolveTabFromRoute } from '../../src/navigation/tabs';

/**
 * APP.SHELL.001-R44 / APP.PLATFORM.CHROME.001-R21: file-based tabs whose bar is
 * the app's own Material 3 footer, so its top edge can carry the rounded,
 * shadowed surface the specs require.
 */
export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{ headerShown: false }}
      tabBar={({ navigateToTab, state }) => (
        <AppFooter
          selected={resolveTabFromRoute(state.routes[state.index]?.name ?? '') ?? 'offers'}
          onSelect={(tab) => {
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
  );
}
