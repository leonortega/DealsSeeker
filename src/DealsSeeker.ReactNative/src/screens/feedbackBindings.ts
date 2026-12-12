/**
 * APP.M3E.001 `fb_*` (S1–S5 · Feedback) frame selection and bindings.
 *
 * The suggestion form is one Material 3 sheet inside the Suggestions destination
 * (SUGGESTIONS.SUBMIT.001-R1/R11) and the report sheet restates its reason,
 * message and offer before sending (REPORTS.REASONS.001-R3/R4). Every designed
 * part is bound here so the Android views stay thin renderers.
 */
import type { M3eFrameBinding } from '../m3e/frame.android';

export type SuggestionFrameId = 'fb_suggest' | 'fb_suggest_done';
export type ReportFrameId = 'fb_report' | 'fb_report_done';

/** The five reason categories the design lists (REPORTS.REASONS.001-R1). */
export const REPORT_REASON_KEYS = [
  'reports.reason.gone',
  'reports.reason.location',
  'reports.reason.details',
  'reports.reason.content',
  'reports.reason.other',
] as const;

export type ReportReasonKey = (typeof REPORT_REASON_KEYS)[number];

export function suggestionFrameId(input: { submitted: boolean }): SuggestionFrameId {
  return input.submitted ? 'fb_suggest_done' : 'fb_suggest';
}

/** Designed parts the suggestion panel and its own fields replace. */
const SUGGESTION_FORM_HIDDEN_IDS = [
  'fb_suggest:i0_0', // surface: the rising panel draws it
  'fb_suggest:i1_0', // title: drawn by the panel's top app bar
  'fb_suggest:i2_0', // message container: the screen's own field draws it
  'fb_suggest:i3_0', // message label
  'fb_suggest:i4_0', // message counter rides as supporting text
  'fb_suggest:i5_0', // contact container
  'fb_suggest:i6_0', // contact label
  'fb_suggest:i7_0', // contact counter rides as supporting text
  'fb_suggest:i8_0', // contact placeholder
  'fb_suggest:i9_0', // submit: the panel footer, above the keyboard (R7)
  'fb_suggest:i10_0', // failure: stated under the fields
  'fb_suggest:i11_0', // bar: drawn by the panel
] as const;

export interface SuggestionBindingsInput {
  t: (key: string) => string;
  frameId: SuggestionFrameId;
  actions: {
    backToOffers: () => void;
  };
}

export function suggestionBindings(input: SuggestionBindingsInput): Record<string, M3eFrameBinding> {
  const { t, frameId, actions } = input;

  if (frameId === 'fb_suggest') {
    return Object.fromEntries(
      SUGGESTION_FORM_HIDDEN_IDS.map((id) => [id, { hidden: true }])
    ) as Record<string, M3eFrameBinding>;
  }

  const bindings: Record<string, M3eFrameBinding> = {};

  // Completion: explicit control back to Offers, never a timer (SUGGESTIONS.SUBMIT.001-R5).
  // The designed close control leaves the completion the same way (no back on a
  // primary destination, APP.SHELL.001-R24/R40).
  bindings['fb_suggest_done:i1_0'] = { label: t('common.close'), onPress: actions.backToOffers };
  bindings['fb_suggest_done:i2_0'] = { label: t('suggestions.success') };
  bindings['fb_suggest_done:i3_0'] = { label: t('suggestions.doneBody') };
  bindings['fb_suggest_done:i4_0'] = { label: t('suggestions.doneHint') };
  bindings['fb_suggest_done:i5_0'] = {
    label: t('suggestions.backToOffers'),
    onPress: actions.backToOffers,
  };
  return bindings;
}

export function reportFrameId(input: { submitted: boolean }): ReportFrameId {
  return input.submitted ? 'fb_report_done' : 'fb_report';
}

export interface ReportBindingsInput {
  t: (key: string) => string;
  frameId: ReportFrameId;
  offerDescription: string;
  offerBusiness: string;
  /** The offer photo shown as the preview row's leading visual. */
  offerImageUri?: string | null;
  reason: ReportReasonKey | null;
  actions: {
    selectReason: (reason: ReportReasonKey) => void;
    backToOffers: () => void;
  };
}

export function reportBindings(input: ReportBindingsInput): Record<string, M3eFrameBinding> {
  const { t, frameId, actions } = input;
  const bindings: Record<string, M3eFrameBinding> = {};

  if (frameId === 'fb_report') {
    // Designed parts the rising panel, its own field and its footer replace
    // (REPORTS.SHEET.001-R1/R2).
    [
      'fb_report:i0_0', // bar: drawn by the panel, with the help and close actions
      'fb_report:i1_0', // surface: the rising panel draws it
      'fb_report:i2_0', // title: drawn by the panel's top app bar
      'fb_report:i9_0', // message container: the screen's own field draws it
      'fb_report:i10_0', // message label
      'fb_report:i11_0', // message counter rides as supporting text
      'fb_report:i12_0', // cancel: the panel footer, above the keyboard
      'fb_report:i12_1', // review: the panel footer, above the keyboard
    ].forEach((id) => {
      bindings[id] = { hidden: true };
    });

    bindings['fb_report:i3_0'] = {
      label: input.offerDescription,
      supporting: input.offerBusiness,
      leadingImageUri: input.offerImageUri,
    };
    REPORT_REASON_KEYS.forEach((key, index) => {
      bindings[`fb_report:i${4 + index}_0`] = {
        label: t(key),
        checked: input.reason === key,
        onPress: () => actions.selectReason(key),
      };
    });
    return bindings;
  }

  bindings['fb_report_done:i2_0'] = { label: t('reports.doneTitle') };
  bindings['fb_report_done:i3_0'] = { label: t('reports.doneBody') };
  bindings['fb_report_done:i4_0'] = { label: t('reports.doneHint') };
  bindings['fb_report_done:i5_0'] = {
    label: t('reports.backToOffers'),
    onPress: actions.backToOffers,
  };
  bindings['fb_report_done:i6_0'] = { label: t('reports.doneSnackbar') };
  return bindings;
}

/** The confirmation restates the reason, the message and the offer (R3/R4). */
export function reportConfirmationLines(input: {
  t: (key: string) => string;
  reason: ReportReasonKey | null;
  message: string;
  offerBusiness: string;
}): string[] {
  return [input.reason ? input.t(input.reason) : '', input.message.trim(), input.offerBusiness].filter(
    (line) => line.length > 0
  );
}
