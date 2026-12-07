import { useEffect } from 'react';
import { Alert, BackHandler } from 'react-native';
import { useApp } from '../hooks/useApp';

/**
 * System Back on the Offers view (APP.SHELL.001-R18): overlays keep their own
 * dismissal, the immersive presentation returns to the standard one, and at the
 * root the app asks before leaving. `backBehavior="history"` still handles Back
 * on the other destinations, and the Android predictive gesture stays enabled.
 */
export function BackNavigationHandler() {
  const { activeTab, closeImmersiveOffers, immersiveOffers, overlayRoute, reportDraft, t } = useApp();

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (overlayRoute || reportDraft) {
        return false;
      }
      if (activeTab !== 'offers') {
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
    });

    return () => subscription.remove();
  }, [activeTab, closeImmersiveOffers, immersiveOffers, overlayRoute, reportDraft, t]);

  return null;
}
