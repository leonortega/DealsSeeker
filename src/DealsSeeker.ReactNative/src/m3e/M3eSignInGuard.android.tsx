/**
 * APP.M3E.001 `of_sign_in_guard` (O7 · Sign-in guard) for Android.
 *
 * One persistent sign-in gate for contribution actions (OFFERS.GUEST.001-R5):
 * the sheet keeps the query, radius, presentation mode and open offer because it
 * never leaves the Offers view. "Keep browsing" returns to the same place.
 */
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { M3eFrame, type M3eFrameBinding, type M3eFramePalette } from './frame.android';

export interface M3eSignInGuardProps {
  palette: M3eFramePalette;
  t: (key: string) => string;
  onSignIn: () => void;
  onKeepBrowsing: () => void;
  onHelp: () => void;
}

export function M3eSignInGuard({
  palette,
  t,
  onSignIn,
  onKeepBrowsing,
  onHelp,
}: M3eSignInGuardProps) {
  const window = useWindowDimensions();
  const bindings: Record<string, M3eFrameBinding> = {
    'of_sign_in_guard:i0_0': {
      icon2: 'help',
      actionLabel: t('common.help'),
      onActionPress: onHelp,
    },
    'of_sign_in_guard:i2_0': { label: t('offers.guard.title') },
    // No subtitle: the invitation only (OFFERS.GUEST.001-R16).
    'of_sign_in_guard:i3_0': { hidden: true },
    'of_sign_in_guard:i4_0': { label: t('auth.loginButton'), onPress: onSignIn },
    'of_sign_in_guard:i5_0': { label: t('offers.guard.keepBrowsing'), onPress: onKeepBrowsing },
  };

  return (
    // Above the active presentation (which carries zIndex 1), and seeded with the
    // window size so the late-mounted frame paints its settled geometry at once.
    <View style={[StyleSheet.absoluteFill, { zIndex: 20 }]} testID="m3e-sign-in-guard">
      <M3eFrame
        bindings={bindings}
        canvasBackground="transparent"
        footer="frame"
        frameId="of_sign_in_guard"
        height={window.height}
        palette={palette}
        width={window.width}
      />
      {/* The area above the designed sheet (592 of 892dp) is the scrim: it closes. */}
      <Pressable
        accessibilityLabel={t('offers.guard.keepBrowsing')}
        accessibilityRole="button"
        onPress={onKeepBrowsing}
        style={[StyleSheet.absoluteFill, { height: `${(592 / 892) * 100}%` }]}
        testID="m3e-sign-in-guard-scrim"
      />
    </View>
  );
}
