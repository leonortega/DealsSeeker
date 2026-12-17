import type { RefObject } from 'react';
import { M3eFirstRunSheet } from '../m3e/M3eFirstRunSheet.android';

export interface FirstRunSheetProps {
  visible: boolean;
  onDismiss: () => void;
  returnFocusRef?: RefObject<unknown>;
}

/**
 * First-run guidance (APP.ONBOARD.001): the Android app draws the approved M3E
 * frame through the common sheet system (APP.MODALITY.UNIFICATION.001).
 */
export function FirstRunSheet(props: FirstRunSheetProps) {
  return <M3eFirstRunSheet {...props} />;
}
