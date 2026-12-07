import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Platform, StatusBar, StyleSheet, useColorScheme } from 'react-native';
import { PaperProvider, Surface } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, usePathname, useRouter } from 'expo-router';
import { MAIN_TAB_DESTINATIONS, resolveTabFromRoute } from '../src/navigation/tabs';
import { shouldShowShellCreateAction } from '../src/navigation/createActionVisibility';
import { BackNavigationHandler } from '../src/components/BackNavigationHandler';
import { CreateOfferFab } from '../src/components/CreateOfferFab';
import { LoadingOverlay } from '../src/components/LoadingOverlay';
import { SplashScreen } from '../src/screens/SplashScreen';
import { AppProvider } from '../src/context/AppContext';
import { useApp } from '../src/hooks/useApp';
import { useAppStatus } from '../src/hooks/useAppStatus';
import { spacing } from '../src/theme';
import { platformTouchFloor } from '../src/utils/layout';
import { resolvePaperTheme, resolveRouteChrome } from '../src/utils/theme';

function AppStatusBar() {
  const { activeTab, bootstrapped, guestMode, immersiveOffers, isAuthenticated, palette } = useApp();
  const surface =
    !bootstrapped
      ? 'splash'
      : !isAuthenticated && !guestMode
        ? 'auth'
        : immersiveOffers && activeTab === 'offers'
          ? 'immersive'
          : 'standard';
  const chrome = resolveRouteChrome(surface, palette);
  return <StatusBar barStyle={chrome.statusBarStyle === 'light' ? 'light-content' : 'dark-content'} />;
}

function Providers({ children }: { children: ReactNode }) {
  const { preferences } = useApp();
  const systemScheme = useColorScheme();
  const theme = useMemo(
    () => resolvePaperTheme(preferences.themeMode, systemScheme, preferences.themeWorld),
    [preferences.themeMode, preferences.themeWorld, systemScheme]
  );
  return <PaperProvider theme={theme}>{children}</PaperProvider>;
}

/** Mirrors the active file-based tab into the app context once per route change. */
function RouteSync() {
  const pathname = usePathname();
  const router = useRouter();
  const { activeTab, openTab, overlayRoute } = useApp();
  const syncedPath = useRef<string | null>(null);
  const syncedOverlay = useRef<string | null>(null);

  useEffect(() => {
    const segment = pathname.split('/')[1] ?? '';
    const tab = resolveTabFromRoute(segment);
    if (!tab || syncedPath.current === pathname) {
      return;
    }
    syncedPath.current = pathname;
    openTab(tab);
  }, [pathname]);

  // openTab() is the one navigation entry point screens use (APP.SHELL.001-R21/R24).
  // The navigation waits one macrotask so a tab-bar press (which changes the path and then the tab
  // state in the same commit) is adopted first; reacting immediately made the two bounce forever.
  useEffect(() => {
    const segment = pathname.split('/')[1] ?? '';
    if (!resolveTabFromRoute(segment) || segment === activeTab) {
      return undefined;
    }
    const timer = setTimeout(() => {
      const destination = MAIN_TAB_DESTINATIONS.find((tab) => tab.name === activeTab);
      if (destination) {
        router.navigate(`/${destination.name}`);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [activeTab, pathname, router]);

  useEffect(() => {
    const key = overlayRoute?.name ?? null;
    if (syncedOverlay.current === key) {
      return;
    }
    syncedOverlay.current = key;
    if (key === 'add-offer' && pathname !== '/add-offer') {
      router.push('/add-offer');
    } else if (key === null && pathname === '/add-offer') {
      router.back();
    }
  }, [overlayRoute, pathname, router]);

  return null;
}

/** One Create action outside the native tab bar, hidden while a sheet is open. */
function CreateAction() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { openAddOffer, t } = useApp();
  const { sheetCount } = useAppStatus();
  const showCreate = shouldShowShellCreateAction({ platform: Platform.OS, pathname, sheetCount });

  if (!showCreate) {
    return null;
  }

  return (
    <Surface
      elevation={0}
      style={{
        bottom: insets.bottom + platformTouchFloor * 2,
        position: 'absolute',
        right: spacing.lg,
      }}
    >
      <CreateOfferFab label={t('nav.createOffer')} onPress={() => openAddOffer()} />
    </Surface>
  );
}

function AuthGate({ children }: { children: ReactNode }) {
  const { authScreen, bootstrapped, guestMode, isAuthenticated } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const inAuth = pathname.startsWith('/login') || pathname.startsWith('/register');
  const signedIn = isAuthenticated || guestMode;

  useEffect(() => {
    if (!bootstrapped) {
      return;
    }
    if (!signedIn && !inAuth) {
      router.replace('/login');
    } else if (signedIn && inAuth) {
      router.replace('/offers');
    } else if (!signedIn && authScreen === 'register' && pathname === '/login') {
      router.replace('/register');
    } else if (!signedIn && authScreen === 'login' && pathname === '/register') {
      router.replace('/login');
    }
  }, [authScreen, bootstrapped, inAuth, pathname, router, signedIn]);

  if (!bootstrapped) {
    return <SplashScreen />;
  }
  return <>{children}</>;
}

/**
 * APP.SHELL.001: the tab navigator only exists for a signed-in session (a real account
 * or guest browsing). Mounting it behind the auth screen made its tab triggers preload
 * routes nobody was focused on, which surfaced as "action PRELOAD was not handled".
 */
function RootStack() {
  const { guestMode, isAuthenticated } = useApp();
  const signedIn = isAuthenticated || guestMode;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-offer" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppProvider>
          <Providers>
            <AppStatusBar />
            <BackNavigationHandler />
            <AuthGate>
              <RouteSync />
              <RootStack />
            </AuthGate>
            <CreateAction />
            <LoadingOverlay />
          </Providers>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
