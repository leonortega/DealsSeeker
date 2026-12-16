import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { OfferReportDraft } from '../api/types';
import { useApp } from '../hooks/useApp';
import { useOfferImageUri } from '../hooks/useOfferImageUri';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import { restoreFocus } from '../utils/focusReturn';
import { successFeedback } from '../utils/haptics';
import { HelpSheet } from './HelpSheet';
import { M3eReportSheet } from '../m3e/M3eReportSheet.android';
import {
  reportBindings,
  reportConfirmationLines,
  reportFrameId,
  type ReportReasonKey,
} from '../screens/feedbackBindings';

const messageMaxLength = 120;

type StatusTone = 'neutral' | 'error' | 'success';

interface OfferReportSheetProps {
  draft: OfferReportDraft | null;
  visible: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<unknown>;
}

/**
 * Offer report sheet (REPORTS.SHEET.001, REPORTS.REASONS.001): the Android app
 * draws the approved M3E frames (`fb_report`, `fb_report_done`) with the
 * designed confirmation (`fb_report_confirm`); every designed part is bound in
 * `feedbackBindings` so this component only holds the state and the API call.
 */
export function OfferReportSheet({ draft, visible, onClose, returnFocusRef }: OfferReportSheetProps) {
  const { api, clearReportDraft, openTab, palette, session, t } = useApp();
  // The offer preview row leads with the offer photo, the same rounded square as
  // the map rows (REPORTS.SHEET.001).
  const offerImageUri = useOfferImageUri(draft?.offer.imageUrl ?? draft?.offer.imageUrls?.[0]);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState<string | null>(null);
  const [reason, setReason] = useState<ReportReasonKey | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [reportedAtUtc] = useState(new Date().toISOString());
  const { status, reportStatus: reportNotice } = useStatusNotice();
  const [submitted, setSubmitted] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const apiRef = useRef(api);
  const tRef = useRef(t);
  const helpButtonRef = useRef<unknown>(null);
  apiRef.current = api;
  tRef.current = t;

  useEffect(() => {
    if (!visible || !draft) {
      return;
    }
    setMessage(draft.initialMessage);
    setMessageError(null);
    setReason(null);
    setConfirming(false);
    setSubmitted(false);
  }, [visible, draft]);

  useEffect(() => {
    if (!visible || !confirming || submitted) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setConfirming(false);
      return true;
    });
    return () => subscription.remove();
  }, [confirming, visible, submitted]);

  function reportStatus(value: string | null, tone: StatusTone = 'neutral') {
    reportNotice(value, tone);
    announceStatus(value);
  }

  function close() {
    onClose();
    restoreFocus(returnFocusRef);
  }

  function finish() {
    clearReportDraft();
    close();
    openTab('offers');
  }

  function requestSend() {
    const trimmed = message.trim();
    if (!trimmed) {
      reportStatus(tRef.current('reports.messageRequired'), 'error');
      return;
    }
    if (!reason) {
      return;
    }
    setConfirming(false);
    reportStatus(null);
    void submit(trimmed);
  }

  async function submit(trimmedMessage: string) {
    if (!draft) {
      return;
    }

    try {
      const result = await apiRef.current.submitReport({
        message: trimmedMessage,
        offerId: draft.offer.offerId,
        userId: session?.userId ?? draft.userId,
        reportedAtUtc,
      });

      console.log('[report-debug] submit result', JSON.stringify(result));
      if (!result.success) {
        reportStatus(tRef.current('reports.failed'), 'error');
        return;
      }

      setMessage('');
      setConfirming(false);
      setSubmitted(true);
      reportStatus(tRef.current('reports.success'), 'success');
      successFeedback();
    } catch (error) {
      console.log('[report-debug] submit threw', String(error));
      reportStatus(tRef.current('reports.failed'), 'error');
    }
  }

  useEffect(() => {
    console.log('[report-debug] submitted state', submitted, 'frame', reportFrameId({ submitted }));
  }, [submitted]);

  if (!draft || !visible) {
    return null;
  }

  const canReview = Boolean(reason) && message.trim().length > 0 && !submitted;
  // The inline guidance stays beside the field until the decision is settled:
  // a reason chosen and a message written (APP.HELP.CONTEXTUAL.001-R12).
  const guidance = canReview || submitted ? null : t('reports.guidance');
  const frameId = reportFrameId({ submitted });
  const bindings = reportBindings({
    t,
    frameId,
    offerDescription: draft.offer.description,
    offerBusiness: draft.offer.businessName,
    offerImageUri,
    reason,
    actions: {
      selectReason: (key: ReportReasonKey) => {
        setReason(key);
        announceStatus(t(key));
      },
      backToOffers: finish,
    },
  });

  return (
    <>
      <M3eReportSheet
        bindings={bindings}
        canReview={canReview}
        confirmationLines={reportConfirmationLines({
          t,
          reason,
          message,
          offerBusiness: draft.offer.businessName,
        })}
        confirming={confirming}
        frameId={frameId}
        guidance={guidance}
        message={message}
        messageError={Boolean(messageError)}
        messageMaxLength={messageMaxLength}
        onBackToOffers={finish}
        onCancel={close}
        onConfirmSend={requestSend}
        onDismissConfirmation={() => setConfirming(false)}
        onMessageChange={(value) => {
          const next = value.slice(0, messageMaxLength);
          setMessage(next);
          setMessageError(next.trim() ? null : t('reports.messageRequired'));
        }}
        onOpenHelp={() => setHelpVisible(true)}
        // A disabled Review stays inert even where the control is reachable.
        onReview={() => {
          if (canReview) {
            setConfirming(true);
          }
        }}
        palette={palette}
        status={status}
        t={t}
      />
      <HelpSheet
        onClose={() => setHelpVisible(false)}
        returnFocusRef={helpButtonRef}
        topic="help.report"
        visible={helpVisible}
      />
    </>
  );
}
