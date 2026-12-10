import { useCallback, useEffect } from 'react';
import { Alert, BackHandler, Platform } from 'react-native';
import { useApp } from '../hooks/useApp';
import { isPanelDestination } from '../navigation/tabs';
import { dispatchBack, registerBackHandler } from '../utils/backHandlers';
import {
  addBackInvokedListener,
  setBackInterceptionEnabled,
} from '../utils/backInterception';

/**
 * System Back at the app shell (APP.SHELL.001-R18).
 *
 * Precedence: an open sheet or zoom overlay answers first (registered by the
 * screen that owns it), then the immersive presentation returns to the standard
 * one, and finally the app asks before leaving. Back on the other destinations
 * stays with the router history, and an open overlay route (Add Offer, a
 * report) keeps its own dismissal by turning this interception off.
 */
export function BackNavigationHandler() {
  const { activeTab, closeImmersiveOffers, immersiveOffers, isAuthenticated, overlayRoute, reportDraft, t } = useApp();

  const handleBack = useCallback((): boolean => {
    if (overlayRoute || reportDraft) {
      return false;
    }
    // Only the Offers view (and the unauthenticated entry) asks before leaving;
    // the other destinations keep the router's history behaviour.
    if (activeTab !== 'offers' && isAuthenticated) {
      return false;
    }
    if (immersiveOffers) {
      closeImmersiveOffers();
      return true;
    }

    Alert.alert(t('app.exitTitle'), t('app.exitBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('app.exit'), style: 'destructive', onPress: () => BackHandler.exitApp() },
    ]);
    return true;
  }, [activeTab, closeImmersiveOffers, immersiveOffers, isAuthenticated, overlayRoute, reportDraft, t]);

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

  // Predictive back: ask the platform to send Back to the shell only while the
  // shell answers it itself (no overlay route or draft, on the Offers view or
  // the unauthenticated entry).
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    // A panel destination keeps the Offers route behind its panel, so the shell
    // still answers Back there (a completion surface can register its own).
    const intercept =
      !overlayRoute && !reportDraft && (activeTab === 'offers' || !isAuthenticated || isPanelDestination(activeTab));
    setBackInterceptionEnabled(intercept);
    if (!intercept) {
      return;
    }

    const unsubscribe = addBackInvokedListener(() => {
      dispatchBack();
    });

    return () => {
      unsubscribe();
      setBackInterceptionEnabled(false);
    };
  }, [activeTab, isAuthenticated, overlayRoute, reportDraft]);

  return null;
}
