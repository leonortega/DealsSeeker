import { useMemo, type ReactNode } from 'react';
import { StatusBar, StyleSheet, useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { BackNavigationHandler } from './src/components/BackNavigationHandler';
import { useDynamicPaperColors } from './src/theme/useDynamicPaperColors';
import { LoadingOverlay } from './src/components/LoadingOverlay';
import { AppProvider } from './src/context/AppContext';
import { useApp } from './src/hooks/useApp';
import { AppNavigator } from './src/navigation/AppNavigator';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { resolvePaperTheme, resolveRouteChrome } from './src/utils/theme';

function currentSurface(
  bootstrapped: boolean,
  isAuthenticated: boolean,
  guestMode: boolean,
  immersiveOffers: boolean,
  activeTab: string
) {
  if (!bootstrapped) {
    return 'splash';
  }
  if (!isAuthenticated && !guestMode) {
    return 'auth';
  }
  if (immersiveOffers && activeTab === 'offers') {
    return 'immersive';
  }
  return 'standard';
}

function AppStatusBar() {
  const { activeTab, bootstrapped, guestMode, immersiveOffers, isAuthenticated, palette } = useApp();
  const surface = currentSurface(
    bootstrapped,
    isAuthenticated,
    guestMode,
    immersiveOffers,
    activeTab
  );
  const chrome = resolveRouteChrome(surface, palette);

  return <StatusBar barStyle={chrome.statusBarStyle === 'light' ? 'light-content' : 'dark-content'} />;
}

function AuthRoot() {
  const { authScreen, palette } = useApp();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]}>
      {authScreen === 'register' ? <RegisterScreen /> : <LoginScreen />}
      <LoadingOverlay />
    </SafeAreaView>
  );
}

function AppRoot() {
  const { bootstrapped, guestMode, isAuthenticated } = useApp();

  if (!bootstrapped) {
    return <SplashScreen />;
  }

  return isAuthenticated || guestMode ? <AppNavigator /> : <AuthRoot />;
}

function ThemedApp({ children }: { children: ReactNode }) {
  const { preferences } = useApp();
  const systemScheme = useColorScheme();
  const dynamicColors = useDynamicPaperColors();
  const theme = useMemo(() => {
    const base = resolvePaperTheme(preferences.themeMode, systemScheme, preferences.themeWorld);
    return dynamicColors ? { ...base, colors: { ...base.colors, ...dynamicColors } } : base;
  }, [preferences.themeMode, preferences.themeWorld, systemScheme, dynamicColors]);

  return <PaperProvider theme={theme}>{children}</PaperProvider>;
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppProvider>
          <ThemedApp>
            <AppStatusBar />
            <BackNavigationHandler />
            <AppRoot />
          </ThemedApp>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
