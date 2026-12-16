/**
 * APP.M3E.001 `fb_suggest` / `fb_suggest_done` (S1/S2 · Suggestions) for Android.
 *
 * The form is the same rising panel as the offer comments sheet
 * (SUGGESTIONS.SUBMIT.001-R1/R11/R13): grabber, title and close action in its
 * top app bar, the message and contact fields under that bar, and the submit
 * action pinned as the panel footer so it stays usable above the keyboard (R7).
 * The completion frame keeps its explicit "Back to Offers" control and never
 * redirects on a timer (R5).
 */
import { padding as paddingModifier } from '@expo/ui/jetpack-compose/modifiers';
import { StyleSheet, View } from 'react-native';
import type { Palette } from '../utils/theme';
import { M3eFrame } from './frame.android';
import type { M3eFrameBinding, M3eFrameExtra } from './frame.android';
import { M3eRisingSheet } from './M3eRisingSheet.android';
import { completionTextExtras } from './stateHero';
import { Box, M3eButton, M3eSheetFooter, M3eSnackbar, M3eTextField, fillMaxWidth } from './kit.android';
import { referenceFieldColorsForMode, referenceFieldShape, referenceLeadingChipForMode } from './referenceDesign';
import type { SuggestionFrameId } from '../screens/feedbackBindings';

/** The design canvas of `fb_suggest` and `fb_suggest_done`. */
const CANVAS_HEIGHT = 892;
/** The designed fields under the panel bar: message area then contact field. */
const MESSAGE_FIELD = { x: 16, y: 116, width: 380, height: 112 };
// The designed contact container is 112 high: a 56 dp field plus the room its
// supporting counter needs, so the counter is never cut in the middle.
const CONTACT_FIELD = { x: 16, y: 240, width: 380, height: 112 };
/** Recoverable failure stated between the contact field and the footer (R6). */
const STATUS_BAND = { x: 34, y: 360, width: 344, height: 48 };

export interface M3eSuggestionsScreenProps {
  palette: Palette;
  t: (key: string) => string;
  frameId: SuggestionFrameId;
  bindings: Record<string, M3eFrameBinding>;
  message: string;
  messageMaxLength: number;
  contact: string;
  contactMaxLength: number;
  /** Recoverable failure the panel states under the fields; `null` hides it. */
  status: string | null;
  onMessageChange: (value: string) => void;
  onContactChange: (value: string) => void;
  onSubmit: () => void;
  /** Dismissal through the bar's close action, system Back or a header drag. */
  onClose: () => void;
}

export function M3eSuggestionsScreen(props: M3eSuggestionsScreenProps) {
  const {
    bindings,
    contact,
    contactMaxLength,
    frameId,
    message,
    messageMaxLength,
    onClose,
    onContactChange,
    onMessageChange,
    onSubmit,
    palette,
    status,
    t,
  } = props;

  // The completion is its own destination state, not part of the form panel.
  if (frameId === 'fb_suggest_done') {
    return (
      <View style={styles.host} testID={`m3e-${frameId}`}>
        <M3eFrame
          bindings={bindings}
          contentHeight={CANVAS_HEIGHT}
          extras={completionTextExtras('fb_suggest_done', 'lightbulb', {
            title: t('suggestions.success'),
            hints: [t('suggestions.doneBody'), t('suggestions.doneHint')],
          }, palette.mode)}
          footer="native"
          frameId={frameId}
          palette={palette}
        />
      </View>
    );
  }

  const extras: M3eFrameExtra[] = [
    {
      id: 'fb_suggest:message',
      ...MESSAGE_FIELD,
      render: () => (
        <M3eTextField
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="chat"
          label={t('suggestions.message')}
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          maxLength={messageMaxLength}
          minLines={3}
          multiline
          onValueChange={onMessageChange}
          shape={referenceFieldShape}
          supporting={`${message.length}/${messageMaxLength}`}
          value={message}
          variant="filled"
          testID="m3e-suggestion-message"
        />
      ),
    },
    {
      id: 'fb_suggest:contact',
      ...CONTACT_FIELD,
      render: () => (
        <M3eTextField
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="person"
          label={t('suggestions.contact')}
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          maxLength={contactMaxLength}
          onValueChange={onContactChange}
          shape={referenceFieldShape}
          supporting={`${contact.length}/${contactMaxLength}`}
          value={contact}
          variant="filled"
          testID="m3e-suggestion-contact"
        />
      ),
    },
    ...(status
      ? [
          {
            id: 'fb_suggest:status',
            ...STATUS_BAND,
            render: () => (
              <M3eSnackbar
                containerColor={palette.inverseSurface}
                contentColor={palette.inverseOnSurface}
                message={status}
                testID="m3e-suggestion-status"
              />
            ),
          },
        ]
      : []),
  ];

  return (
    <M3eRisingSheet
      title={t('suggestions.title')}
      closeLabel={t('common.close')}
      palette={palette}
      testIDPrefix="m3e-suggestions"
      onClose={onClose}
      footer={
        <M3eSheetFooter palette={palette}>
          <Box modifiers={[fillMaxWidth(), paddingModifier(16, 4, 16, 8)]}>
            <M3eButton
              label={t('suggestions.submit')}
              onClick={onSubmit}
              testID="m3e-fb_suggest:i9_0"
            />
          </Box>
        </M3eSheetFooter>
      }
    >
      <M3eFrame
        bindings={bindings}
        canvasBackground={palette.background}
        extras={extras}
        footer="frame"
        frameId={frameId}
        palette={palette}
        testID={`m3e-${frameId}`}
      />
    </M3eRisingSheet>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
});
