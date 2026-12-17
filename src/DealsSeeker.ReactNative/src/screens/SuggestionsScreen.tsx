import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { useDelayedOffersRedirect } from '../hooks/useDelayedOffersRedirect';
import { announceStatus } from '../utils/announce';
import { registerBackHandler } from '../utils/backHandlers';
import { successFeedback } from '../utils/haptics';
import type { StatusTone } from '../utils/statusNotice';
import { M3eSuggestionsScreen } from '../m3e/M3eSuggestionsScreen.android';
import { suggestionBindings, suggestionFrameId } from './feedbackBindings';

const messageMaxLength = 120;
const contactMaxLength = 254;

export function SuggestionsScreen() {
  const { activeTab, api, openTab, palette, t } = useApp();
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { status, statusTone, reportStatus: reportNotice } = useStatusNotice();
  const returnToOffers = useDelayedOffersRedirect(activeTab, 'suggestions', openTab);

  // The completion surface covers the shell, so Back follows its explicit
  // control back to Offers instead of leaving the app (R5).
  useEffect(() => {
    if (!submitted) {
      return;
    }
    return registerBackHandler(() => {
      returnToOffers();
      return true;
    });
  }, [returnToOffers, submitted]);

  function reportStatus(message: string | null, tone: StatusTone = 'neutral') {
    reportNotice(message, tone);
    announceStatus(message);
  }

  async function submit() {
    // A guest reaches this sheet without a session; the read-only guest rules
    // require a signed-in contributor for suggestions, so the attempt stays a
    // recoverable failure instead of an unhandled rejection
    // (SUGGESTIONS.SUBMIT.001-R6, OFFERS.GUEST.001-R4).
    try {
      const result = await api.submitSuggestion({
        message: message.trim(),
        contact: contact.trim() || null,
      });

      if (!result.success) {
        reportStatus(t('suggestions.failed'), 'error');
        return;
      }
    } catch {
      reportStatus(t('suggestions.failed'), 'error');
      return;
    }

    setMessage('');
    setContact('');
    setSubmitted(true);
    reportStatus(t('suggestions.success'));
    successFeedback();
  }

  if (activeTab !== 'suggestions') {
    return null;
  }

  // APP.M3E.001 S1/S2: the Suggestions destination draws the designed rising
  // panel and its explicit completion; the mapping lives in `feedbackBindings`.
  const frameId = suggestionFrameId({ submitted });
  const notice = statusTone === 'error' ? status : null;
  const bindings = suggestionBindings({
    t,
    frameId,
    actions: { backToOffers: returnToOffers },
  });

  return (
    <M3eSuggestionsScreen
      bindings={bindings}
      contact={contact}
      contactMaxLength={contactMaxLength}
      frameId={frameId}
      message={message}
      messageMaxLength={messageMaxLength}
      onContactChange={(value) => setContact(value.slice(0, contactMaxLength))}
      onMessageChange={(value) => setMessage(value.slice(0, messageMaxLength))}
      onClose={returnToOffers}
      onSubmit={() => void submit()}
      palette={palette}
      status={notice}
      t={t}
    />
  );
}
