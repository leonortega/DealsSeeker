import type { RefObject } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { platformTouchFloor } from '../utils/layout';
import { useApp } from '../hooks/useApp';
import { restoreFocus } from '../utils/focusReturn';
import { typeScale } from '../theme';
import { NativeBottomSheet } from './NativeBottomSheet';
import { M3eFirstRunSheet } from '../m3e/M3eFirstRunSheet.android';

export interface FirstRunSheetProps {
  visible: boolean;
  onDismiss: () => void;
  returnFocusRef?: RefObject<unknown>;
}

function PaperFirstRunSheet({ visible, onDismiss, returnFocusRef }: FirstRunSheetProps) {
  const { palette, t } = useApp();

  function close() {
    onDismiss();
    restoreFocus(returnFocusRef);
  }

  return (
    <NativeBottomSheet visible={visible} onClose={close}>
      <View
        accessibilityViewIsModal
        testID="first-run-sheet"
        style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}
      >
        <Text variant="headlineSmall" style={styles.title}>
          {t('onboarding.title')}
        </Text>
        <Text variant="bodyMedium" style={[styles.body, { color: palette.inkMuted }]}>
          {t('onboarding.body')}
        </Text>
        <Button
          accessibilityLabel={t('onboarding.gotIt')}
          accessibilityRole="button"
          buttonColor={palette.accent}
          labelStyle={styles.actionLabel}
          mode="contained"
          onPress={close}
          style={styles.action}
          testID="first-run-action"
          textColor={palette.onAccent}
        >
          {t('onboarding.gotIt')}
        </Button>
      </View>
    </NativeBottomSheet>
  );
}

/**
 * First-run guidance (APP.ONBOARD.001): Android draws the approved M3E frame,
 * other platforms keep the shared Paper sheet. Both follow the common sheet
 * system (APP.MODALITY.UNIFICATION.001).
 */
export function FirstRunSheet(props: FirstRunSheetProps) {
  if (Platform.OS === 'android') {
    return <M3eFirstRunSheet {...props} />;
  }
  return <PaperFirstRunSheet {...props} />;
}

const styles = StyleSheet.create({
  sheet: {
    borderRadius: 24,
    borderWidth: 1,
    gap: 12,
    maxWidth: 420,
    padding: 20,
    width: '100%',
  },
  title: {
    ...typeScale.headlineSmall,
  },
  body: {
    ...typeScale.bodyMedium,
  },
  action: {
    alignItems: 'center',
    borderRadius: 28,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    minWidth: platformTouchFloor,
    paddingHorizontal: 20,
  },
  actionLabel: {
    ...typeScale.labelLarge,
  },
});