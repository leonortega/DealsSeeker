/**
 * APP.M3E.001 `fb_report` / `fb_report_confirm` / `fb_report_done` (S3–S5 · Report) for Android.
 *
 * The report form is the same rising panel as the offer comments sheet
 * (REPORTS.SHEET.001-R1/R2): grabber, title, contextual help and close action in
 * its top app bar, the offer preview and the fixed reasons under that bar, and
 * Cancel plus Review report pinned as the panel footer so they stay usable above
 * the keyboard. Reviewing restates the reason, message and offer in one
 * confirmation; nothing is sent until Send (REPORTS.REASONS.001-R3/R4/R6). The
 * completion surface states the demotion in text and waits for an explicit
 * return (REPORTS.SUBMIT.001-R7/R14).
 */
import { Shape } from '@expo/ui/jetpack-compose';
import { padding as paddingModifier, weight } from '@expo/ui/jetpack-compose/modifiers';
import { Modal, StyleSheet, View } from 'react-native';
import type { Palette } from '../utils/theme';
import { M3eFrame, type M3eFrameBinding, type M3eFrameExtra } from './frame.android';
import { M3eRisingSheet } from './M3eRisingSheet.android';
import { completionTextExtras } from './stateHero';
import {
  Box,
  M3eButton,
  M3eDialog,
  M3eIconButton,
  M3eSheetFooter,
  M3eSnackbar,
  M3eTextField,
  M3eTheme,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  size,
} from './kit.android';
import { referenceFieldColorsForMode, referenceFieldShape, referenceLeadingChipForMode, topChipColorsForMode } from './referenceDesign';
import type { ReportFrameId } from '../screens/feedbackBindings';

/** The design canvas of the report frames. */
const CANVAS_HEIGHT = 892;
/**
 * The message field under the designed reasons (380 wide at y=414). The slot is
 * taller than the designed 112dp box so the supporting lines under the field —
 * the counter first, then the guidance explanation — render with room instead
 * of clipping at the slot edge.
 */
const MESSAGE_FIELD = { x: 16, y: 414, width: 380, height: 164 };
/** Recoverable failure stated between the field and the footer. */
const STATUS_BAND = { x: 34, y: 586, width: 344, height: 48 };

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
  /** Failure feedback the design's panel does not draw (APP.M3E.001-R9). */
  status: string | null;
  /** The panel is open but the review confirmation stands in front of it. */
  confirming: boolean;
  confirmationLines: string[];
  /** Review stays inert until a reason is chosen and the message is written. */
  canReview: boolean;
  onMessageChange: (value: string) => void;
  onCancel: () => void;
  onReview: () => void;
  onConfirmSend: () => void;
  onDismissConfirmation: () => void;
  onOpenHelp: () => void;
  onBackToOffers: () => void;
}

export function M3eReportSheet(props: M3eReportSheetProps) {
  const {
    bindings,
    canReview,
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
    onReview,
    palette,
    status,
    t,
  } = props;

  // The completion is its own destination state, not part of the form panel.
  // It keeps its own window because the report may have been opened from the
  // offer detail, which is itself a modal surface: a plain view would be
  // covered by that detail (REPORTS.SHEET.001-R8).
  if (frameId === 'fb_report_done') {
    return (
      <Modal
        animationType="none"
        navigationBarTranslucent
        onRequestClose={onCancel}
        statusBarTranslucent
        testID="m3e-report-completion-modal"
        transparent
        visible
      >
        <View style={StyleSheet.absoluteFill} testID={`m3e-${frameId}`}>
          <M3eFrame
            bindings={bindings}
            contentHeight={CANVAS_HEIGHT}
            extras={completionTextExtras('fb_report_done', 'report', {
              title: t('reports.doneTitle'),
              hints: [t('reports.doneBody'), t('reports.doneHint')],
            }, palette.mode)}
            footer="native"
            frameId={frameId}
            palette={palette}
          />
        </View>
      </Modal>
    );
  }

  const extras: M3eFrameExtra[] = [
    {
      id: 'fb_report:message',
      ...MESSAGE_FIELD,
      render: () => (
        <M3eTextField
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="report"
          isError={messageError}
          label={t('reports.message')}
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          maxLength={messageMaxLength}
          minLines={3}
          multiline
          onValueChange={onMessageChange}
          shape={referenceFieldShape}
          variant="filled"
          supporting={
            guidance
              ? `${message.length}/${messageMaxLength}\n${guidance}`
              : `${message.length}/${messageMaxLength}`
          }
          value={message}
          testID="m3e-report-message"
        />
      ),
    },
    ...(status
      ? [
          {
            id: 'fb_report:status',
            ...STATUS_BAND,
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
  ];

  return (
    <M3eRisingSheet
      title={t('reports.sheetTitle')}
      closeLabel={t('common.close')}
      palette={palette}
      testIDPrefix="m3e-report"
      onClose={onCancel}
      // System Back answers the review confirmation first, as it did before the
      // panel owned its own window (REPORTS.SUBMIT.001-R12/R13).
      onBackRequest={confirming ? onDismissConfirmation : undefined}
      // Contextual help sits beside the close action, the same bar the comments
      // panel uses for its own actions (REPORTS.SHEET.001-R7).
      barActions={
        <Surface color={topChipColorsForMode(palette.mode).help.container} contentColor={topChipColorsForMode(palette.mode).help.content} shape={Shape.Circle({ radius: 1 })} modifiers={[size(48, 48)]}>
          <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
            <M3eIconButton
              icon="help"
              label={t('help.heading')}
              onClick={onOpenHelp}
              variant="standard"
              testID="m3e-report-help"
            />
          </Box>
        </Surface>
      }
      footer={
        <M3eSheetFooter palette={palette}>
          <Box modifiers={[fillMaxWidth(), paddingModifier(16, 4, 16, 8)]}>
            <Row horizontalArrangement={{ spacedBy: 8 }}>
              <Box modifiers={[weight(1)]}>
                <M3eButton
                  label={t('common.cancel')}
                  onClick={onCancel}
                  variant="text"
                  testID="m3e-fb_report:i12_0"
                />
              </Box>
              <Box modifiers={[weight(1)]}>
                <M3eButton
                  disabled={!canReview}
                  label={t('reports.review')}
                  onClick={onReview}
                  testID="m3e-fb_report:i12_1"
                />
              </Box>
            </Row>
          </Box>
        </M3eSheetFooter>
      }
      overlay={
        confirming ? (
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
        ) : null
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
  dialogWrap: { alignItems: 'center', justifyContent: 'center' },
});
