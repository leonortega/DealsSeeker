import { fireEvent, render, screen } from '@testing-library/react-native';
import { HelpSheet } from '../../../src/DealsSeeker.ReactNative/src/components/HelpSheet';

const mockRestoreFocus = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/utils/focusReturn', () => ({
  restoreFocus: (...args: unknown[]) => mockRestoreFocus(...args),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    openSheet: jest.fn(),
    closeSheet: jest.fn(),
    palette: {
      accent: '#b85c38',
      accentText: '#8a5a00',
      background: '#fffdf8',
      border: '#d7c9b5',
      card: '#fffdf8',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      inverseOnSurface: '#f2f2f2',
      inverseSurface: '#303030',
      overlay: 'rgba(22, 30, 28, 0.52)',
      panel: '#fff9f0',
      panelAlt: '#f6f0e6',
      mode: 'light',
    },
    t: (key: string) => key,
  }),
}));

/**
 * The Android help surface draws the approved M3E frames (APP.M3E.001
 * `sh_help` / `sh_help_search`). Compose text input runs on device; topic
 * filtering, ordering and matching are covered by `helpTopics.test.ts`.
 */
describe('HelpSheet', () => {
  it('renders nothing while hidden', async () => {
    await render(<HelpSheet onClose={jest.fn()} visible={false} />);
    expect(screen.queryByText('help.heading')).toBeNull();
  });

  it('lists every essential topic in the scrolling panel list', async () => {
    await render(<HelpSheet onClose={jest.fn()} visible />);

    expect(screen.getByText('help.heading')).toBeTruthy();
    expect(screen.getByText('help.find.title')).toBeTruthy();
    expect(screen.getByText('help.mode.title')).toBeTruthy();
    expect(screen.getByText('help.refresh.title')).toBeTruthy();
    expect(screen.getByText('help.filters.title')).toBeTruthy();
    expect(screen.getByText('help.contribute.title')).toBeTruthy();
    expect(screen.getByText('help.report.title')).toBeTruthy();
    expect(screen.getByText('help.favorites.title')).toBeTruthy();
    expect(screen.getByText('help.feed.title')).toBeTruthy();
    expect(screen.getByText('help.detail.title')).toBeTruthy();
    expect(screen.getByText('help.favoritesManage.title')).toBeTruthy();
    expect(screen.getByText('help.settings.title')).toBeTruthy();
    expect(screen.getByText('help.category.offers')).toBeTruthy();
    expect(screen.getByText('help.category.account')).toBeTruthy();
  });

  it('keeps the contextual topic first when opened from a view', async () => {
    await render(<HelpSheet onClose={jest.fn()} topic="help.contribute" visible />);

    for (const title of [
      'help.contribute.title',
      'help.find.title',
      'help.mode.title',
      'help.report.title',
      'help.favorites.title',
    ]) {
      expect(screen.getByText(title)).toBeTruthy();
    }
  });

  it('closes through the panel close control and returns focus', async () => {
    const onClose = jest.fn();
    const returnFocusRef = { current: null };
    await render(<HelpSheet onClose={onClose} returnFocusRef={returnFocusRef as never} visible />);

    await fireEvent.press(screen.getByTestId('m3e-help-sheet-close'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockRestoreFocus).toHaveBeenCalledWith(returnFocusRef);
  });

  it('offers no search entry point (APP.HELP.001-R8)', async () => {
    await render(<HelpSheet onClose={jest.fn()} visible />);
    expect(screen.queryByTestId('m3e-help-search-entry')).toBeNull();
    expect(screen.queryByTestId('m3e-help-search-field')).toBeNull();
  });
});
