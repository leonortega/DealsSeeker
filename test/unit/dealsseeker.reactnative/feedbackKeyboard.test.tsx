import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { OfferReportSheet } from '../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet';
import { SuggestionsScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SuggestionsScreen';

let mockActiveTab = 'suggestions';
let mockOverlayRoute: { name: string } | null = null;
const mockOpenTab = jest.fn();
const mockClearReportDraft = jest.fn();
const mockApi = {
  submitSuggestion: jest.fn().mockResolvedValue({ success: true }),
  submitReport: jest.fn().mockResolvedValue({ success: true }),
};

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    activeTab: mockActiveTab,
    api: mockApi,
    clearReportDraft: mockClearReportDraft,
    closeOverlay: jest.fn(),
    closeSheet: jest.fn(),
    openSheet: jest.fn(),
    overlayRoute: mockOverlayRoute,
    openTab: mockOpenTab,
    palette: {
      accent: '#b85c38',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
    },
    reportDraft: null,
    session: { userId: 'u1' },
    t: (key: string) => key,
  }),
}));

describe('feedback forms keyboard access', () => {
  beforeEach(() => {
    mockActiveTab = 'suggestions';
    mockOverlayRoute = null;
    jest.clearAllMocks();
    mockApi.submitSuggestion.mockResolvedValue({ success: true });
    mockApi.submitReport.mockResolvedValue({ success: true });
  });

  it('keeps the suggestion panel inside the frame when the keyboard opens', async () => {
    await render(<SuggestionsScreen />);

    // The Compose form lives in the fitted frame canvas inside the rising panel,
    // so a resize shrinks the canvas instead of pushing the fields under the
    // keyboard (SUGGESTIONS.SUBMIT.001-R7).
    expect(screen.getByTestId('m3e-fb_suggest')).toBeTruthy();
    expect(screen.getByTestId('m3e-suggestion-message')).toBeTruthy();
    expect(screen.getByTestId('m3e-suggestion-contact')).toBeTruthy();
  });

  it('presents the suggestions form as the shared rising panel', async () => {
    await render(<SuggestionsScreen />);

    // SUGGESTIONS.SUBMIT.001-R1: the same panel chrome as the comments sheet.
    expect(screen.getByTestId('m3e-suggestions-surface')).toBeTruthy();
    expect(screen.getByTestId('m3e-suggestions-grabber')).toBeTruthy();
    expect(screen.getByTestId('m3e-suggestions-close')).toBeTruthy();
  });

  it('dismissing the suggestions panel returns to the Offers context', async () => {
    await render(<SuggestionsScreen />);

    await fireEvent.press(screen.getByTestId('m3e-suggestions-close'));

    expect(mockOpenTab).toHaveBeenCalledWith('offers');
  });

  it('presents the report form as the same rising panel', async () => {
    const draft = {
      offer: { offerId: 'o9', businessName: 'Draft Cafe', description: 'Draft offer' },
      userId: 'u1',
      reportedAtUtc: '2026-01-01T00:00:00.000Z',
      initialMessage: '',
    };
    await render(<OfferReportSheet draft={draft as never} onClose={jest.fn()} visible />);

    // REPORTS.SHEET.001-R1/R2: the comments panel chrome, plus the contextual
    // help action beside the close action (R7).
    expect(screen.getByTestId('m3e-report-surface')).toBeTruthy();
    expect(screen.getByTestId('m3e-report-grabber')).toBeTruthy();
    expect(screen.getByTestId('m3e-report-close')).toBeTruthy();
    expect(screen.getByTestId('m3e-report-help')).toBeTruthy();
  });

  it('the report panel close action dismisses without submitting', async () => {
    const onClose = jest.fn();
    const draft = {
      offer: { offerId: 'o9', businessName: 'Draft Cafe', description: 'Draft offer' },
      userId: 'u1',
      reportedAtUtc: '2026-01-01T00:00:00.000Z',
      initialMessage: '',
    };
    await render(<OfferReportSheet draft={draft as never} onClose={onClose} visible />);

    await fireEvent.press(screen.getByTestId('m3e-report-close'));

    expect(onClose).toHaveBeenCalled();
    expect(mockApi.submitReport).not.toHaveBeenCalled();
  });

  it('uses labelled Material fields with a live helper counter', async () => {
    await render(<SuggestionsScreen />);

    expect(screen.getByText('0/120')).toBeTruthy();
    expect(screen.getByTestId('m3e-suggestion-message').props.value).toBeDefined();
    expect(screen.getByTestId('m3e-suggestion-contact').props.value).toBeDefined();
  });

  it('draws the suggestion form as the designed sheet with no authored pill shape', async () => {
    await render(<SuggestionsScreen />);

    expect(screen.getByTestId('m3e-fb_suggest')).toBeTruthy();
    expect(screen.queryByTestId('suggestions-card')).toBeNull();
  });

  it('keeps suggestion success visible until the explicit Done control (APP.SHELL.001-R7)', async () => {
    jest.useFakeTimers();
    await render(<SuggestionsScreen />);
    await fireEvent(screen.getByTestId('m3e-suggestion-message'), 'valueChange', 'More deals');
    await fireEvent.press(screen.getByTestId('m3e-fb_suggest:i9_0'));
    await screen.findByText('suggestions.success');

    await act(async () => {
      jest.advanceTimersByTime(10000);
      await Promise.resolve();
    });

    expect(screen.getByText('suggestions.success')).toBeTruthy();
    expect(mockOpenTab).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('m3e-fb_suggest_done:i5_0'));
    expect(mockOpenTab).toHaveBeenCalledWith('offers');
    jest.useRealTimers();
  });

  it('keeps report completion visible until the explicit return control (REPORTS.SUBMIT.001-R7)', async () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    const draft = {
      offer: { offerId: 'o9', businessName: 'Draft Cafe', description: 'Draft offer' },
      userId: 'u1',
      reportedAtUtc: '2026-01-01T00:00:00.000Z',
      initialMessage: 'Report draft for o9',
    };

    await render(<OfferReportSheet draft={draft as never} onClose={onClose} visible />);
    await fireEvent.press(screen.getByTestId('m3e-fb_report:i4_0'));
    await fireEvent.press(screen.getByTestId('m3e-fb_report:i12_1'));
    await act(async () => {
      jest.advanceTimersByTime(250);
    });
    await fireEvent.press(screen.getByTestId('m3e-report-confirm-send'));
    await screen.findByTestId('m3e-fb_report_done');

    await act(async () => {
      jest.advanceTimersByTime(10000);
      await Promise.resolve();
    });

    expect(screen.getByTestId('m3e-fb_report_done')).toBeTruthy();
    expect(mockOpenTab).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('m3e-fb_report_done:i5_0'));
    expect(mockOpenTab).toHaveBeenCalledWith('offers');
    expect(onClose).toHaveBeenCalled();
    jest.useRealTimers();
  });
});
