import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { LoginScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/LoginScreen';

const mockLogin = jest.fn();
const mockSetSession = jest.fn();
const mockShowRegister = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: { login: mockLogin },
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      background: '#f4efe6',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      overlay: 'rgba(0,0,0,0.5)',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      shadow: 'rgba(0,0,0,0.1)',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    setSession: mockSetSession,
    showRegister: mockShowRegister,
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useOfferImageUri', () => ({
  useOfferImageUri: jest.fn(() => 'https://example.com/photo.jpg'),
}));

describe('accessible control semantics (APP.ACCESSIBILITY.UX.002)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogin.mockResolvedValue({ accessToken: 'tok' });
    mockSetSession.mockResolvedValue(undefined);
  });

  it('labels both auth inputs', async () => {
    await render(<LoginScreen />);

    expect(within(screen.getByTestId('login-email')).getByText('auth.email')).toBeTruthy();
    expect(within(screen.getByTestId('login-password')).getByText('auth.password')).toBeTruthy();
  });

  it('draws the sign-in action and the registration action', async () => {
    await render(<LoginScreen />);

    expect(screen.getByTestId('m3e-ac_login:i5_0')).toBeTruthy();
    expect(screen.getByText('auth.loginButton')).toBeTruthy();
    expect(screen.getByTestId('m3e-ac_login:i6_0')).toBeTruthy();
    expect(screen.getByText('auth.createAccountLink')).toBeTruthy();
  });
});

describe('announced feedback (APP.ACCESSIBILITY.UX.003)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  });

  it('announces a login failure without requiring focus movement', async () => {
    mockLogin.mockResolvedValue(null);
    await render(<LoginScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ac_login:i5_0'));
    await waitFor(() =>
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('auth.invalidCredentials')
    );
  });
});
