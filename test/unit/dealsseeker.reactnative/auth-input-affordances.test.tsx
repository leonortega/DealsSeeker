import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { LoginScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/LoginScreen';

const mockLogin = jest.fn();
const mockSetSession = jest.fn();
const mockShowRegister = jest.fn();
const mockEnterGuestMode = jest.fn();
const mockHelpSheet = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/HelpSheet', () => ({
  HelpSheet: (props: unknown) => {
    mockHelpSheet(props);
    return null;
  },
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: { login: mockLogin },
    enterGuestMode: mockEnterGuestMode,
    openTab: jest.fn(),
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      accentText: '#8d2f2f',
      background: '#f4efe6',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      inverseOnSurface: '#fff9f0',
      inverseSurface: '#1f3128',
      onAccent: '#fffdf8',
      onDanger: '#ffffff',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      success: '#0d7a5f',
    },
    sessionNotice: null,
    setSession: mockSetSession,
    showRegister: mockShowRegister,
    t: (key: string) => key,
  }),
}));

const session = { accessToken: 'tok' } as never;

type HelpSheetProps = { visible?: boolean; topic?: string; onClose?: () => void };

function latestHelpProps(): HelpSheetProps {
  return (mockHelpSheet.mock.calls.at(-1)?.[0] ?? {}) as HelpSheetProps;
}

describe('Sign-in guard contextual help (APP.HELP.CONTEXTUAL.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogin.mockResolvedValue(session);
    mockSetSession.mockResolvedValue(undefined);
  });

  it('opens the shared help surface with the contribution topic first without touching the form', async () => {
    await render(<LoginScreen />);

    await fireEvent(screen.getByTestId('login-email'), 'valueChange', 'user@example.com');
    await fireEvent(screen.getByTestId('login-password'), 'valueChange', 'correct horse');
    expect(latestHelpProps().visible).toBe(false);

    await fireEvent.press(screen.getByTestId('m3e-ac_login:i0_0-action'));

    expect(latestHelpProps().visible).toBe(true);
    expect(latestHelpProps().topic).toBe('help.account');
    expect(mockShowRegister).not.toHaveBeenCalled();
    expect(mockSetSession).not.toHaveBeenCalled();
    expect(mockLogin).not.toHaveBeenCalled();

    // Both entries survived the help visit: signing in sends them untouched.
    await fireEvent.press(screen.getByTestId('m3e-ac_login:i5_0'));

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({ email: 'user@example.com', password: 'correct horse' })
    );
  });

  it('closes back to the sign-in form without signing in', async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByTestId('m3e-ac_login:i0_0-action'));
    expect(latestHelpProps().visible).toBe(true);

    // The Compose sheet owns focus while it is open and restores the tapped
    // control on dismissal, so the screen only has to close it.
    const { onClose } = latestHelpProps();
    await act(async () => onClose?.());

    expect(latestHelpProps().visible).toBe(false);
    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockSetSession).not.toHaveBeenCalled();
  });
});
