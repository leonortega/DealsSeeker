/**
 * APP.M3E.001 `sh_onboarding` (H6 · First run) for Android.
 *
 * The brief first-run guidance (APP.ONBOARD.001): one sheet, one dismissal
 * path — Got it and Skip both complete the guidance (R2/R3), the scrim and the
 * system Back dismiss it through the shared sheet rules
 * (APP.MODALITY.UNIFICATION.001-R4/R6).
 *
 * It is presented in its own Modal window like every other sheet, so the
 * guidance stands above the Offers presentations and the shared footer
 * instead of being painted behind them.
 */
import { type RefObject } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useApp } from '../hooks/useApp';
import { restoreFocus } from '../utils/focusReturn';
import { M3eFrame, type M3eFrameBinding } from './frame.android';

/** The designed guidance box starts at y=572 of the 892dp canvas. */
const SHEET_TOP = 572;
const CANVAS_HEIGHT = 892;

export interface M3eFirstRunSheetProps {
  visible: boolean;
  onDismiss: () => void;
  returnFocusRef?: RefObject<unknown>;
}

export function M3eFirstRunSheet({ visible, onDismiss, returnFocusRef }: M3eFirstRunSheetProps) {
  const { palette, t } = useApp();

  function dismiss() {
    onDismiss();
    restoreFocus(returnFocusRef);
  }

  if (!visible) {
    return null;
  }

  const bindings: Record<string, M3eFrameBinding> = {
    'sh_onboarding:i1_0': { label: t('onboarding.title') },
    'sh_onboarding:i2_0': { label: t('onboarding.bodySwipe') },
    'sh_onboarding:i3_0': { label: t('onboarding.bodyFilters') },
    'sh_onboarding:i4_0': { label: t('onboarding.gotIt'), onPress: dismiss },
    'sh_onboarding:i5_0': { label: t('onboarding.skip'), onPress: dismiss },
  };

  return (
    <Modal
      animationType="none"
      navigationBarTranslucent
      onRequestClose={dismiss}
      statusBarTranslucent
      transparent
      visible
    >
      <View style={StyleSheet.absoluteFill} testID="m3e-first-run-sheet">
        <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
          <M3eFrame
            bindings={bindings}
            canvasBackground="transparent"
            /* The guidance sheet draws no footer of its own: the whole canvas is the surface. */
            contentHeight={CANVAS_HEIGHT}
            footer="native"
            frameId="sh_onboarding"
            palette={palette}
          />
          {/* Everything above the design's guidance box is the scrim: it dismisses. */}
          <Pressable
            accessibilityLabel={t('onboarding.skip')}
            accessibilityRole="button"
            onPress={dismiss}
            style={[StyleSheet.absoluteFill, { height: `${(SHEET_TOP / CANVAS_HEIGHT) * 100}%` }]}
            testID="m3e-first-run-scrim"
          />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
