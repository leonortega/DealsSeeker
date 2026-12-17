import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * Android system Back through `OnBackInvokedDispatcher` (APP.SHELL.001-R18).
 *
 * The app enables predictive back, so the platform routes Back to the
 * `OnBackInvokedCallback` registered by the local `dealsseeker-back` module
 * instead of the activity's legacy `onBackPressed` path. The shell enables the
 * callback only while it wants to answer Back itself; disabling it restores the
 * platform behaviour (route and sheet dismissal, then leaving the app).
 */
interface NativeBackInterception {
  setEnabled(enabled: boolean): void;
  addListener(event: 'backInvoked', listener: () => void): { remove(): void };
}

/** Resolved on use so the platform check and the module lookup stay live. */
function nativeBackInterception(): NativeBackInterception | null {
  if (Platform.OS !== 'android') {
    return null;
  }

  return requireOptionalNativeModule<NativeBackInterception>('DealsSeekerBack');
}

export function setBackInterceptionEnabled(enabled: boolean): void {
  nativeBackInterception()?.setEnabled(enabled);
}

/** Subscribes to the platform Back the module receives; returns an unsubscribe. */
export function addBackInvokedListener(listener: () => void): () => void {
  const subscription = nativeBackInterception()?.addListener('backInvoked', listener);

  return () => subscription?.remove();
}
