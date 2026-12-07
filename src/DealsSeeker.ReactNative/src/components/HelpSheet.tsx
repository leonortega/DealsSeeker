import type { RefObject } from 'react';
import { M3eHelpSheet } from '../m3e/M3eHelpSheet.android';
import type { HelpTopic } from '../utils/helpTopics';

export type { HelpTopic };

export interface HelpSheetProps {
  visible: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<unknown>;
  topic?: HelpTopic;
}

/**
 * The single help surface (APP.HELP.001-R2): the Android app draws the approved
 * M3E frames. The topic set, order and matching rules live in `helpTopics`
 * (APP.HELP.001-R3/R9, APP.HELP.SEARCH.001).
 */
export function HelpSheet(props: HelpSheetProps) {
  return <M3eHelpSheet {...props} />;
}
