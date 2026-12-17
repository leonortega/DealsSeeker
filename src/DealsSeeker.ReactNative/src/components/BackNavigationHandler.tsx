import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useApp } from '../hooks/useApp';
import { M3eDialog, M3eTheme } from '../m3e/kit.android';
import { dispatchBack, registerBackHandler } from '../utils/backHandlers';
import {
  addBackInvokedListener,
  setBackInterceptionEnabled,
} from '../utils/backInterception';

/**
 * System Back at the app shell (APP.SHELL.001-R18, ADD.OFFER.EXIT.001-R8).
 *
 * Predictive Back is enabled at the platform level, so the platform routes Back
 * to the native `DealsSeekerBack` callback instead of the legacy `BackHandler`
 * path. The shell therefore keeps interception enabled for its whole lifetime
 * and answers Back in JS through the shared registry: screen handlers
 * registered later (Add Offer discard guard, account destinations, sheets) run
 * first, this shell handler is the fallback, and only an unconsumed Back falls
 * through to router history. Disabling interception while an overlay is open
 * would let the platform pop the single root route and leave the app, which is
 * how Back used to exit from Add Offer and Settings (both are overlays inside
 * the tabs route, not stack routes of their own).
 */
export function BackNavigationHandler() {
  const { activeTab, clearReportDraft, closeImmersiveOffers, closeOverlay, immersiveOffers, isAuthenticated, overlayRoute, palette, reportDraft, t } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [exitVisible, setExitVisible] = useState(false);

  const handleBack = useCallback((): boolean => {
    if (reportDraft) {
      clearReportDraft();
      return true;
    }
    if (overlayRoute) {
      closeOverlay();
      return true;
    }
    if (immersiveOffers) {
      closeImmersiveOffers();
      return true;
    }
    // Register -> Login is a plain stack pop, not an exit confirmation.
    if (pathname.startsWith('/register')) {
      return false;
    }
    // Only the Offers view (and the unauthenticated entry) asks before leaving;
    // the other destinations keep the router's history behaviour.
    if (activeTab !== 'offers' && isAuthenticated) {
      return false;
    }

    // The exit confirmation is the shared Material 3 dialog, not a system alert (APP.M3E.001-R14).
    setExitVisible(true);
    return true;
  }, [activeTab, clearReportDraft, closeImmersiveOffers, closeOverlay, immersiveOffers, isAuthenticated, overlayRoute, pathname, reportDraft, t]);

  // The legacy listener keeps Back working where the platform still uses it,
  // and both paths share the same registry order.
  useEffect(() => {
    const unregister = registerBackHandler(handleBack);
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => dispatchBack());

    return () => {
      subscription.remove();
      unregister();
    };
  }, [handleBack]);

  // Predictive Back: the platform sends Back to this shell for the whole
  // session. Screen handlers consume first; an unconsumed Back falls back to
  // router history (register -> login, tab history) instead of leaving.
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    setBackInterceptionEnabled(true);
    const unsubscribe = addBackInvokedListener(() => {
      if (!dispatchBack() && router.canGoBack()) {
        router.back();
      }
    });

    return () => {
      unsubscribe();
      setBackInterceptionEnabled(false);
    };
  }, [router]);

  if (!exitVisible) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <M3eTheme palette={palette} style={styles.host}>
        <M3eDialog
          confirmLabel={t('app.exit')}
          confirmTestID="app-exit-confirm"
          dismissLabel={t('common.cancel')}
          dismissTestID="app-exit-cancel"
          onConfirm={() => {
            setExitVisible(false);
            BackHandler.exitApp();
          }}
          onDismiss={() => setExitVisible(false)}
          supporting={t('app.exitBody')}
          title={t('app.exitTitle')}
        />
      </M3eTheme>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  overlay: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 50,
  },
});
