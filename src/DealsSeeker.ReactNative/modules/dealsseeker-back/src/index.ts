import { type EventSubscription, NativeModule, requireNativeModule } from 'expo';

interface DealsSeekerBackModule extends NativeModule<{ backInvoked: () => void }> {
  /**
   * Asks the platform to route Back through this module while the shell wants it
   * (Offers root, no overlay). `false` restores the default Back behaviour.
   */
  setEnabled(enabled: boolean): void;
  addListener(event: 'backInvoked', listener: () => void): EventSubscription;
}

let native: DealsSeekerBackModule | null = null;
try {
  native = requireNativeModule<DealsSeekerBackModule>('DealsSeekerBack');
} catch {
  // A build without the native module (or a test run) keeps the legacy path.
  native = null;
}

export function isBackInterceptionAvailable(): boolean {
  return native !== null;
}

export function setBackInterceptionEnabled(enabled: boolean): void {
  native?.setEnabled(enabled);
}

/** Subscribes to the platform Back the module receives; returns an unsubscribe. */
export function addBackInvokedListener(listener: () => void): () => void {
  const subscription = native?.addListener('backInvoked', listener);

  return () => subscription?.remove();
}
