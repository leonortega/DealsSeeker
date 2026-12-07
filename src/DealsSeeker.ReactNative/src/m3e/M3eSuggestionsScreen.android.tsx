/**
 * APP.M3E.001 `fb_suggest` / `fb_suggest_done` (S1/S2 · Suggestions) for Android.
 *
 * The form is the designed bottom sheet anchored in the Suggestions destination
 * (SUGGESTIONS.SUBMIT.001-R1/R11); the completion frame waits for the explicit
 * "Back to Offers" control and never redirects on a timer (R5).
 */
import { StyleSheet, View } from 'react-native';
import type { Palette } from '../utils/theme';
import { M3eFrame } from './frame.android';
import type { M3eFrameBinding } from './frame.android';
import { M3eTextField } from './kit.android';
import type { SuggestionFrameId } from '../screens/feedbackBindings';

/** The design canvas of `fb_suggest` (sheet bottom) and `fb_suggest_done`. */
const CANVAS_HEIGHT = 892;
/** The designed fields: message box then contact box (380 x 112 each). */
const MESSAGE_FIELD = { x: 16, y: 460, width: 380, height: 112 };
const CONTACT_FIELD = { x: 16, y: 584, width: 380, height: 56 };

export interface M3eSuggestionsScreenProps {
  palette: Palette;
  t: (key: string) => string;
  frameId: SuggestionFrameId;
  bindings: Record<string, M3eFrameBinding>;
  message: string;
  messageMaxLength: number;
  contact: string;
  contactMaxLength: number;
  onMessageChange: (value: string) => void;
  onContactChange: (value: string) => void;
  onSubmit: () => void;
}

export function M3eSuggestionsScreen(props: M3eSuggestionsScreenProps) {
  const { bindings, contact, contactMaxLength, frameId, message, messageMaxLength, onContactChange, onMessageChange, onSubmit, palette, t } =
    props;

  const sheetBindings: Record<string, M3eFrameBinding> = { ...bindings };
  if (frameId === 'fb_suggest') {
    sheetBindings['fb_suggest:i9_0'] = { label: t('suggestions.submit'), onPress: onSubmit };
  }

  return (
    <View style={styles.host} testID={`m3e-${frameId}`}>
      <M3eFrame
        bindings={sheetBindings}
        /* The sheet draws no footer of its own: the whole canvas is the surface. */
        contentHeight={CANVAS_HEIGHT}
        extras={
          frameId === 'fb_suggest'
            ? [
                {
                  id: 'fb_suggest:message',
                  ...MESSAGE_FIELD,
                  render: () => (
                    <M3eTextField
                      label={t('suggestions.message')}
                      maxLength={messageMaxLength}
                      minLines={3}
                      multiline
                      onValueChange={onMessageChange}
                      supporting={`${message.length}/${messageMaxLength}`}
                      value={message}
                      testID="m3e-suggestion-message"
                    />
                  ),
                },
                {
                  id: 'fb_suggest:contact',
                  ...CONTACT_FIELD,
                  render: () => (
                    <M3eTextField
                      label={t('suggestions.contact')}
                      maxLength={contactMaxLength}
                      onValueChange={onContactChange}
                      supporting={`${contact.length}/${contactMaxLength}`}
                      value={contact}
                      testID="m3e-suggestion-contact"
                    />
                  ),
                },
              ]
            : []
        }
        footer="native"
        frameId={frameId}
        palette={palette}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
});
