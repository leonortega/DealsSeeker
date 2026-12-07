/**
 * APP.M3E.001 `fb_report` / `fb_report_confirm` / `fb_report_done` (S3–S5 · Report) for Android.
 *
 * The report sheet is the designed bottom sheet over the offer it describes, with
 * the offer preview, the fixed reason categories and the message field. Reviewing
 * restates the reason, message and offer in one confirmation; nothing is sent
 * until Send (REPORTS.REASONS.001-R3/R4/R6). The completion frame states the
 * demotion in text and waits for an explicit return (REPORTS.SUBMIT.001-R7/R14).
 */
import { Pressable, StyleSheet, View } from 'react-native';
import type { Palette } from '../utils/theme';
import { M3eFrame, type M3eFrameBinding } from './frame.android';
import { M3eDialog, M3eIconButton, M3eSnackbar, M3eTextField, M3eTheme } from './kit.android';
import type { ReportFrameId } from '../screens/feedbackBindings';

/** The design canvas of the report frames. */
const CANVAS_HEIGHT = 892;
/** The designed sheet box starts at y=332 of the canvas. */
const SHEET_TOP = 332;
/** The message box of the report sheet (380 x 112 at y=678). */
const MESSAGE_FIELD = { x: 16, y: 678, width: 380, height: 112 };
/** The sheet's title row carries the contextual help (APP.M3E.001-R9). */
const HELP_ACTION = { x: 344, y: 348, width: 48, height: 48 };

export interface M3eReportSheetProps {
  palette: Palette;
  t: (key: string) => string;
  frameId: ReportFrameId;
  bindings: Record<string, M3eFrameBinding>;
  message: string;
  messageMaxLength: number;
  messageError: boolean;
  /**
   * Inline guidance attached to the message field while the report decision is
   * incomplete (APP.HELP.CONTEXTUAL.001-R10/R12/R13). It shares the field's
   * supporting line with the live counter; `null` collapses it.
   */
  guidance: string | null;
  /** Failure feedback the design's sheet does not draw (APP.M3E.001-R9). */
  status: string | null;
  /** The sheet is open but the review confirmation stands in front of it. */
  confirming: boolean;
  confirmationLines: string[];
  onMessageChange: (value: string) => void;
  onCancel: () => void;
  onConfirmSend: () => void;
  onDismissConfirmation: () => void;
  onOpenHelp: () => void;
  onBackToOffers: () => void;
}

export function M3eReportSheet(props: M3eReportSheetProps) {
  const {
    bindings,
    confirmationLines,
    confirming,
    frameId,
    guidance,
    message,
    messageError,
    messageMaxLength,
    onBackToOffers,
    onCancel,
    onConfirmSend,
    onDismissConfirmation,
    onMessageChange,
    onOpenHelp,
    palette,
    status,
    t,
  } = props;

  return (
    <View style={StyleSheet.absoluteFill} testID={`m3e-${frameId}`}>
      <M3eFrame
        bindings={bindings}
        canvasBackground={frameId === 'fb_report' ? 'transparent' : undefined}
        contentHeight={CANVAS_HEIGHT}
        extras={
          frameId === 'fb_report'
            ? [
                {
                  id: 'fb_report:message',
                  ...MESSAGE_FIELD,
                  render: () => (
                    <M3eTextField
                      isError={messageError}
                      label={t('reports.message')}
                      maxLength={messageMaxLength}
                      minLines={3}
                      multiline
                      onValueChange={onMessageChange}
                      supporting={
                        guidance
                          ? `${guidance}\n${message.length}/${messageMaxLength}`
                          : `${message.length}/${messageMaxLength}`
                      }
                      value={message}
                      testID="m3e-report-message"
                    />
                  ),
                },
                {
                  id: 'fb_report:help',
                  ...HELP_ACTION,
                  render: () => (
                    <M3eIconButton
                      icon="help"
                      label={t('help.heading')}
                      onClick={onOpenHelp}
                      variant="standard"
                      testID="m3e-report-help"
                    />
                  ),
                },
                ...(status
                  ? [
                      {
                        id: 'fb_report:status',
                        x: 34,
                        y: 732,
                        width: 344,
                        height: 48,
                        render: () => (
                          <M3eSnackbar
                            containerColor={palette.inverseSurface}
                            contentColor={palette.inverseOnSurface}
                            message={status}
                            testID="m3e-report-status"
                          />
                        ),
                      },
                    ]
                  : []),
              ]
            : []
        }
        footer="native"
        frameId={frameId}
        palette={palette}
      />
      {frameId === 'fb_report' ? (
        /* Everything above the design's sheet box is the scrim: it cancels. */
        <Pressable
          accessibilityLabel={t('common.cancel')}
          accessibilityRole="button"
          onPress={onCancel}
          style={[StyleSheet.absoluteFill, { height: `${(SHEET_TOP / CANVAS_HEIGHT) * 100}%` }]}
          testID="m3e-report-scrim"
        />
      ) : null}
      {confirming ? (
        <View style={[StyleSheet.absoluteFill, styles.dialogWrap]}>
          <M3eTheme palette={palette}>
            <M3eDialog
              confirmLabel={t('reports.confirmSend')}
              confirmTestID="m3e-report-confirm-send"
              dismissLabel={t('common.cancel')}
              dismissTestID="m3e-report-confirm-cancel"
              onConfirm={onConfirmSend}
              onDismiss={onDismissConfirmation}
              supporting={confirmationLines.join(' · ')}
              title={t('reports.confirmTitle')}
            />
          </M3eTheme>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dialogWrap: { alignItems: 'center', justifyContent: 'center' },
});
