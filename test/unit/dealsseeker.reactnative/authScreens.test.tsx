import fs from 'fs';
import path from 'path';
import { Platform } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { LoginScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/LoginScreen';
import { RegisterScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/RegisterScreen';

const mockKeyboardAvoidanceBehavior = jest.fn((os: string) => (os === 'ios' ? 'padding' : 'height'));

jest.mock('../../../src/DealsSeeker.ReactNative/src/utils/layout', () => ({
  ...jest.requireActual('../../../src/DealsSeeker.ReactNative/src/utils/layout'),
  keyboardAvoidanceBehavior: (os: string) => mockKeyboardAvoidanceBehavior(os),
}));

const mockLogin = jest.fn();
const mockRegisterUser = jest.fn();
const mockSetSession = jest.fn();
const mockShowRegister = jest.fn();
const mockShowLogin = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: { login: mockLogin, registerUser: mockRegisterUser },
    enterGuestMode: jest.fn(),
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
    showLogin: mockShowLogin,
    showRegister: mockShowRegister,
    t: (key: string) => key,
  }),
}));

const session = { accessToken: 'tok' } as never;

/** The value the designed field holds (Compose keeps it in native state). */
function fieldValue(testID: string): string {
  const value = screen.getByTestId(testID).props.value;
  return typeof value === 'string' ? value : value?.value ?? '';
}

/**
 * The sign-in surface is the approved `ac_login` frame; its own behavior suite is
 * `loginScreenAndroid.test.tsx`. What remains here is the platform chrome the
 * Login screen owns (keyboard avoidance) and the shared auth copy authored in
 * the screens themselves.
 */
describe('LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogin.mockResolvedValue(session);
    mockSetSession.mockResolvedValue(undefined);
  });

  it('renders the designed sign-in frame', async () => {
    await render(<LoginScreen />);

    expect(screen.getByLabelText('C1 · Login')).toBeTruthy();
    expect(screen.getByTestId('brand-mark')).toBeTruthy();
  });
});

describe('Authentication input caps (ACCOUNT.AUTH.INPUT.001)', () => {
  it('caps register display name at 80, email at 254 and password at 200 characters', async () => {
    await render(<RegisterScreen />);

    await fireEvent(screen.getByTestId('register-name'), 'valueChange', 'c'.repeat(120));
    await fireEvent(screen.getByTestId('register-email'), 'valueChange', 'a'.repeat(300));
    await fireEvent(screen.getByTestId('register-password'), 'valueChange', 'b'.repeat(250));

    expect(fieldValue('register-name')).toHaveLength(80);
    expect(fieldValue('register-email')).toHaveLength(254);
    expect(fieldValue('register-password')).toHaveLength(200);
  });
});

describe('RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRegisterUser.mockResolvedValue({ success: true });
    mockLogin.mockResolvedValue(session);
    mockSetSession.mockResolvedValue(undefined);
  });

  async function fillValidForm() {
    await fireEvent(screen.getByTestId('register-name'), 'valueChange', 'New User');
    await fireEvent(screen.getByTestId('register-email'), 'valueChange', 'user@example.com');
    await fireEvent(screen.getByTestId('register-password'), 'valueChange', 'password1');
  }

  it('draws the designed Create User frame with the email keyboard', async () => {
    await render(<RegisterScreen />);

    expect(screen.getByTestId('m3e-screen-ac_register')).toBeTruthy();
    expect(screen.getByTestId('register-email').props.keyboardOptions.keyboardType).toBe('email');
    expect(screen.getByTestId('register-password').props.visualTransformation).toBe('password');
  });

  it('rejects an empty display name', async () => {
    await render(<RegisterScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ac_register:i5_0'));
    expect(screen.getByText('auth.nameRequired')).toBeTruthy();
  });

  it('rejects an invalid email', async () => {
    await render(<RegisterScreen />);
    await fireEvent(screen.getByTestId('register-name'), 'valueChange', 'New User');
    await fireEvent(screen.getByTestId('register-email'), 'valueChange', 'not-an-email');
    await fireEvent.press(screen.getByTestId('m3e-ac_register:i5_0'));
    expect(screen.getByText('auth.emailRequired')).toBeTruthy();
  });

  it('rejects a weak password', async () => {
    await render(<RegisterScreen />);
    await fireEvent(screen.getByTestId('register-name'), 'valueChange', 'New User');
    await fireEvent(screen.getByTestId('register-email'), 'valueChange', 'user@example.com');
    await fireEvent(screen.getByTestId('register-password'), 'valueChange', 'short');
    await fireEvent.press(screen.getByTestId('m3e-ac_register:i5_0'));
    expect(screen.getByText('auth.passwordRequired')).toBeTruthy();
  });

  it('registers, logs in and establishes the session', async () => {
    await render(<RegisterScreen />);
    await fillValidForm();

    await fireEvent.press(screen.getByTestId('m3e-ac_register:i5_0'));

    await waitFor(() =>
      expect(mockRegisterUser).toHaveBeenCalledWith({
        displayName: 'New User',
        email: 'user@example.com',
        password: 'password1',
      })
    );
    expect(mockSetSession).toHaveBeenCalledWith(session);
  });

  it('reports a failed registration', async () => {
    mockRegisterUser.mockResolvedValue({ success: false });
    await render(<RegisterScreen />);
    await fillValidForm();

    await fireEvent.press(screen.getByTestId('m3e-ac_register:i5_0'));

    expect(await screen.findByText('auth.registerFailed')).toBeTruthy();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('returns to login through the designed back action and the login link', async () => {
    await render(<RegisterScreen />);

    await fireEvent.press(screen.getByTestId('m3e-ac_register:i1_0'));
    expect(mockShowLogin).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('register-login'));
    expect(mockShowLogin).toHaveBeenCalledTimes(2);
  });
});

describe('Material 3 controls on auth screens (APP.PLATFORM.CHROME.001-R14/R18/R19, APP.TYPOGRAPHY.001-R1/R7)', () => {
  const sourceRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/screens');

  it.each(['LoginScreen.tsx', 'RegisterScreen.tsx'])(
    'replaces raw Pressable and ad-hoc text sizing in %s',
    (file) => {
      const source = fs.readFileSync(path.join(sourceRoot, file), 'utf8');
      expect(source).not.toMatch(/\bPressable\b/);
      expect(source).not.toMatch(/font(Size|Weight):/u);
      expect(source).not.toMatch(/landmarkFontFamily/u);
    }
  );
});

describe('authentication forms keyboard avoidance', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockKeyboardAvoidanceBehavior.mockClear();
  });

  it('delegates Login to the platform keyboard strategy for iOS', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    await render(<LoginScreen />);

    expect(mockKeyboardAvoidanceBehavior).toHaveBeenCalledWith('ios');
  });

  it('delegates Create User to the platform keyboard strategy for iOS', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');

    await render(<RegisterScreen />);

    expect(mockKeyboardAvoidanceBehavior).toHaveBeenCalledWith('ios');
  });

  it('delegates Login to the platform keyboard strategy for Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    await render(<LoginScreen />);

    expect(mockKeyboardAvoidanceBehavior).toHaveBeenCalledWith('android');
  });

  it('delegates Create User to the platform keyboard strategy for Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    await render(<RegisterScreen />);

    expect(mockKeyboardAvoidanceBehavior).toHaveBeenCalledWith('android');
  });
});
