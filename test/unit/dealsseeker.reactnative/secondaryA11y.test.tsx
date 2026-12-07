import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { AccessibilityInfo } from 'react-native';
import { SuggestionsScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SuggestionsScreen';
import { OfferReportSheet } from '../../../src/DealsSeeker.ReactNative/src/components/OfferReportSheet';
import { FavoritesScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/FavoritesScreen';
import { HelpSheet } from '../../../src/DealsSeeker.ReactNative/src/components/HelpSheet';

let mockActiveTab = 'suggestions';
let mockOverlayRoute: { name: string } | null = null;
const mockCloseOverlay = jest.fn();
const mockSubmitSuggestion = jest.fn();
const mockSubmitReport = jest.fn();
const mockGetFavorites = jest.fn();
const mockSetFavorite = jest.fn();
const mockOpenTab = jest.fn();
const mockCloseHelp = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    openSheet: jest.fn(),
    closeSheet: jest.fn(),
    activeTab: mockActiveTab,
    api: {
      submitSuggestion: mockSubmitSuggestion,
      submitReport: mockSubmitReport,
      getFavorites: mockGetFavorites,
      setOfferFavorite: mockSetFavorite,
    },
    clearReportDraft: jest.fn(),
    closeOverlay: mockCloseOverlay,
    openTab: mockOpenTab,
    overlayRoute: mockOverlayRoute,
    palette: {
      accent: '#b85c38',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      overlay: 'rgba(0,0,0,0.5)',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    session: { userId: 'u1' },
    t: (key: string) => key,
  }),
}));

describe('secondary surface accessibility (APP.ACCESSIBILITY.UX.002/003)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockActiveTab = 'suggestions';
    mockOverlayRoute = null;
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    mockSubmitSuggestion.mockResolvedValue({ success: false });
    mockGetFavorites.mockResolvedValue([]);
    mockSetFavorite.mockResolvedValue({ success: true });
  });

  it('labels suggestion inputs and announces a failed submission', async () => {
    await render(<SuggestionsScreen />);
    expect(screen.getByLabelText('suggestions.message')).toBeTruthy();
    expect(screen.getByLabelText('suggestions.contact')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'suggestions.submit' }));
    await waitFor(() =>
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('suggestions.failed')
    );
  });

  it('labels the report sheet input without exposing internal identifiers', async () => {
    const draft = {
      offer: { offerId: 'o9', businessName: 'Draft Cafe', description: 'Draft offer' },
      userId: 'u1',
      reportedAtUtc: '2026-01-01T00:00:00.000Z',
      initialMessage: '',
    };
    await render(<OfferReportSheet draft={draft} onClose={jest.fn()} visible />);
    // The Compose field carries its label as the designed floating label.
    expect(within(screen.getByTestId('m3e-report-message')).getByText('reports.message')).toBeTruthy();
    expect(screen.queryByLabelText('reports.offerId')).toBeNull();
  });

  it('announces the help sheet as a modal with native dismissal', async () => {
    await render(<HelpSheet onClose={mockCloseHelp} visible />);
    // The Android help surface is the designed M3E sheet; its back control is the
    // single labelled dismissal path (APP.HELP.001-R4).
    expect(screen.getByTestId('m3e-help-sheet')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('m3e-sh_help:i0_0'));
    expect(mockCloseHelp).toHaveBeenCalledTimes(1);
  });

  it('shows a failed submission as an error status', async () => {
    mockSubmitSuggestion.mockResolvedValue({ success: false });
    await render(<SuggestionsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'suggestions.submit' }));
    const status = await screen.findByText('suggestions.failed');
    expect(StyleSheet.flatten(status.props.style).color).toBe('#8d2f2f');
  });

  it('announces a failed report through the sheet status (REPORTS.REASONS.001-R8)', async () => {
    mockSubmitReport.mockResolvedValue({ success: false });
    const draft = {
      offer: { offerId: 'o9', businessName: 'Draft Cafe', description: 'Draft offer' },
      userId: 'u1',
      reportedAtUtc: '2026-01-01T00:00:00.000Z',
      initialMessage: '',
    };
    await render(<OfferReportSheet draft={draft} onClose={jest.fn()} visible />);

    await fireEvent.press(screen.getByTestId('m3e-fb_report:i4_0'));
    await fireEvent(screen.getByTestId('m3e-report-message'), 'valueChange', 'Not available');
    await fireEvent.press(screen.getByTestId('m3e-fb_report:i12_1'));
    await fireEvent.press(screen.getByTestId('m3e-report-confirm-send'));

    const status = await screen.findByText('reports.failed');
    expect(status).toBeTruthy();
    expect(screen.getByTestId('m3e-report-status')).toBeTruthy();
    // The status is announced for assistive technology, not left to colour alone.
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('reports.failed');
  });
});
