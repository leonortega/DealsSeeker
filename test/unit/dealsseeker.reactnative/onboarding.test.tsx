import { fireEvent, render, screen } from '@testing-library/react-native';
import { FirstRunSheet } from '../../../src/DealsSeeker.ReactNative/src/components/FirstRunSheet';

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

/** APP.M3E.001 `sh_onboarding` (APP.ONBOARD.001). */
describe('first-run guidance (APP.ONBOARD.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('presents the designed guidance with both completion controls', async () => {
    await render(<FirstRunSheet onDismiss={jest.fn()} visible />);

    expect(screen.getByText('onboarding.title')).toBeTruthy();
    expect(screen.getByText('onboarding.bodySwipe')).toBeTruthy();
    expect(screen.getByText('onboarding.bodyFilters')).toBeTruthy();
    expect(screen.getByText('onboarding.gotIt')).toBeTruthy();
    expect(screen.getByText('onboarding.skip')).toBeTruthy();
  });

  it('renders nothing when guidance is not visible', async () => {
    await render(<FirstRunSheet onDismiss={jest.fn()} visible={false} />);
    expect(screen.queryByText('onboarding.title')).toBeNull();
  });

  it('completes the guidance from Got it', async () => {
    const onDismiss = jest.fn();
    await render(<FirstRunSheet onDismiss={onDismiss} visible />);

    await fireEvent.press(screen.getByTestId('m3e-sh_onboarding:i4_0'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('completes the guidance from Skip', async () => {
    const onDismiss = jest.fn();
    await render(<FirstRunSheet onDismiss={onDismiss} visible />);

    await fireEvent.press(screen.getByTestId('m3e-sh_onboarding:i5_0'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('returns focus through the shared dismissal path', async () => {
    const returnFocusRef = { current: null };
    await render(
      <FirstRunSheet onDismiss={jest.fn()} returnFocusRef={returnFocusRef as never} visible />
    );

    await fireEvent.press(screen.getByTestId('m3e-sh_onboarding:i4_0'));
    expect(mockRestoreFocus).toHaveBeenCalledWith(returnFocusRef);
  });
});
