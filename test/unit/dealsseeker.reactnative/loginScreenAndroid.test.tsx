import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockLogin = jest.fn();
const mockRegisterUser = jest.fn();
const mockSetSession = jest.fn();
const mockShowRegister = jest.fn();
const mockShowLogin = jest.fn();
const mockEnterGuestMode = jest.fn();
const mockHelpSheet = jest.fn();
const mockRequestPasswordReset = jest.fn();
const mockLoginWithGoogle = jest.fn();
const mockKeyboardAvoidanceBehavior = jest.fn((os: string) => (os === 'ios' ? 'padding' : 'height'));

jest.mock('../../../src/DealsSeeker.ReactNative/src/utils/layout', () => ({
  ...jest.requireActual('../../../src/DealsSeeker.ReactNative/src/utils/layout'),
  keyboardAvoidanceBehavior: (os: string) => mockKeyboardAvoidanceBehavior(os),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/components/HelpSheet', () => ({
  HelpSheet: (props: unknown) => {
    mockHelpSheet(props);
    return null;
  },
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      login: mockLogin,
      loginWithGoogle: mockLoginWithGoogle,
      registerUser: mockRegisterUser,
      requestPasswordReset: mockRequestPasswordReset,
    },
    enterGuestMode: mockEnterGuestMode,
    openTab: jest.fn(),
    palette: {
      accent: '#b85c38',
      background: '#f4efe6',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
    },
    sessionNotice: null,
    setSession: mockSetSession,
    showLogin: mockShowLogin,
    showRegister: mockShowRegister,
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/m3e/m3eAndroidIcons.android', () => ({
  m3eAndroidIconSource: () => 1,
}));

jest.mock('@expo/ui', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Host: ({ children, ...rest }: any) =>
      React.createElement(View, { testID: 'm3e-compose-host', ...rest }, children),
  };
});

jest.mock('@expo/ui/jetpack-compose', () => {
  const React = require('react');
  const { Text: RNText, TextInput, View } = require('react-native');

  const textOf = (node: any): string => {
    if (node === null || node === undefined || typeof node === 'boolean') return '';
    if (typeof node === 'string' || typeof node === 'number') return String(node);
    if (Array.isArray(node)) return node.map(textOf).join('');
    if (React.isValidElement(node)) return textOf(node.props.children);
    return '';
  };

  const testIdOf = (rest: any): string | undefined =>
    (rest.modifiers ?? [])
      .map((modifier: any) =>
        modifier?.$type === 'testID'
          ? modifier.testID
          : modifier?.type === 'testID'
            ? modifier.args?.[0]
            : undefined
      )
      .find(Boolean);

  const semanticsLabelOf = (rest: any): string | undefined =>
    (rest.modifiers ?? [])
      .map((modifier: any) =>
        modifier?.$type === 'semantics'
          ? modifier.contentDescription
          : modifier?.type === 'semantics'
            ? modifier.args?.[0]?.contentDescription
            : undefined
      )
      .find(Boolean);

  const box = (name: string) => ({ children, ...rest }: any) =>
    React.createElement(View, { testID: testIdOf(rest) ?? `compose-${name}`, ...rest }, children);

  const pressable = (name: string, role = 'button') => ({ children, onClick, ...rest }: any) =>
    React.createElement(
      View,
      {
        testID: testIdOf(rest) ?? `compose-${name}`,
        accessible: true,
        accessibilityRole: role,
        accessibilityLabel: semanticsLabelOf(rest) ?? textOf(children),
        ...(rest.selected === undefined ? {} : { accessibilityState: { selected: rest.selected } }),
        onPress: onClick,
        ...rest,
      },
      children
    );

  const Label = ({ children }: any) => React.createElement(View, { testID: 'field-label' }, children);
  const LeadingIcon = ({ children }: any) => React.createElement(View, null, children);
  const TrailingIcon = ({ children }: any) => React.createElement(View, null, children);
  const SupportingText = ({ children }: any) => React.createElement(View, null, children);
  const Prefix = ({ children }: any) => React.createElement(View, null, children);
  const Suffix = ({ children }: any) => React.createElement(View, null, children);

  const field = ({ children, onValueChange, visualTransformation, ...rest }: any) => {
    const label = React.Children.toArray(children).find(
      (child: any) => React.isValidElement(child) && child.type === Label
    );
    return React.createElement(
      TextInput,
      {
        ...rest,
        testID: testIdOf(rest) ?? 'compose-field',
        accessibilityLabel: label ? textOf(label) : undefined,
        secureTextEntry: visualTransformation === 'password',
        onChangeText: onValueChange,
      },
      children
    );
  };
  Object.assign(field, { Label, LeadingIcon, TrailingIcon, SupportingText, Prefix, Suffix });

  const TopAppBar = ({ children, ...rest }: any) =>
    React.createElement(View, { testID: testIdOf(rest) ?? 'compose-TopAppBar', ...rest }, children);
  Object.assign(TopAppBar, {
    Title: box('TopAppBar.Title'),
    NavigationIcon: box('TopAppBar.NavigationIcon'),
    Actions: box('TopAppBar.Actions'),
  });

  const NavigationBarItem = pressable('NavigationBarItem');
  Object.assign(NavigationBarItem, {
    Icon: box('NavigationBarItem.Icon'),
    SelectedIcon: box('NavigationBarItem.SelectedIcon'),
    Label: box('NavigationBarItem.Label'),
  });

  return {
    Host: box('Host'),
    Column: box('Column'),
    Row: box('Row'),
    Box: box('Box'),
    Surface: box('Surface'),
    Card: box('Card'),
    OutlinedCard: box('OutlinedCard'),
    Text: ({ children, ...rest }: any) => React.createElement(RNText, rest, children),
    Button: pressable('Button'),
    FilledTonalButton: pressable('FilledTonalButton'),
    OutlinedButton: pressable('OutlinedButton'),
    TextButton: pressable('TextButton'),
    IconButton: pressable('IconButton'),
    FilledIconButton: pressable('FilledIconButton'),
    FilledTonalIconButton: pressable('FilledTonalIconButton'),
    NavigationBar: box('NavigationBar'),
    NavigationBarItem,
    OutlinedTextField: field,
    TextField: field,
    Icon: box('Icon'),
    Image: box('Image'),
    Snackbar: box('Snackbar'),
    LoadingIndicator: box('LoadingIndicator'),
    ContainedLoadingIndicator: box('ContainedLoadingIndicator'),
    LinearProgressIndicator: box('LinearProgressIndicator'),
    CircularProgressIndicator: box('CircularProgressIndicator'),
    HorizontalDivider: box('HorizontalDivider'),
    VerticalDivider: box('VerticalDivider'),
    ListItem: box('ListItem'),
    Switch: box('Switch'),
    Checkbox: box('Checkbox'),
    RadioButton: box('RadioButton'),
    ModalBottomSheet: box('ModalBottomSheet'),
    AlertDialog: box('AlertDialog'),
    BasicAlertDialog: box('BasicAlertDialog'),
    LazyColumn: box('LazyColumn'),
    LazyRow: box('LazyRow'),
    FlowRow: box('FlowRow'),
    SearchBar: box('SearchBar'),
    SegmentedButton: box('SegmentedButton'),
    SingleChoiceSegmentedButtonRow: box('SingleChoiceSegmentedButtonRow'),
    FloatingActionButton: box('FloatingActionButton'),
    ExtendedFloatingActionButton: box('ExtendedFloatingActionButton'),
    ExposedDropdownMenuBox: box('ExposedDropdownMenuBox'),
    AssistChip: box('AssistChip'),
    FilterChip: box('FilterChip'),
    InputChip: box('InputChip'),
    SuggestionChip: box('SuggestionChip'),
    RNHostView: box('RNHostView'),
    Shape: { RoundedCorner: box('RoundedCorner'), Circle: box('Circle'), Pill: box('Pill') },
    useNativeState: (initialValue: any) => {
      let current = initialValue;
      return {
        value: initialValue,
        get: () => current,
        set: (next: any) => {
          current = next;
        },
        onChange: null,
      };
    },
  };
});

const session = { accessToken: 'tok' } as never;

describe('APP.M3E.001 C1 · Login wired into LoginScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLogin.mockResolvedValue(session);
    mockSetSession.mockResolvedValue(undefined);
  });

  it('renders the M3E frame with a titleless app bar and the brand identity', async () => {
    await render(<LoginScreenUnderTest />);

    expect(screen.getByTestId('m3e-screen-ac_login')).toBeTruthy();
    expect(screen.getByLabelText('C1 · Login')).toBeTruthy();
    expect(screen.getByTestId('brand-mark')).toBeTruthy();
    expect(screen.queryByText('auth.loginTitle')).toBeNull();
  });

  it('labels the fields and shows the M3E supporting text', async () => {
    await render(<LoginScreenUnderTest />);

    expect(screen.getByLabelText('auth.email')).toBeTruthy();
    expect(screen.getByLabelText('auth.password')).toBeTruthy();
    expect(screen.getByText('auth.emailSupporting')).toBeTruthy();
    expect(screen.getByText('auth.passwordSupporting')).toBeTruthy();
  });

  it('keeps the Why affordance on the shared help surface with the account topic first', async () => {
    await render(<LoginScreenUnderTest />);

    const helpProps = () => mockHelpSheet.mock.calls.at(-1)?.[0] as { visible?: boolean; topic?: string };
    expect(helpProps().visible).toBe(false);

    await fireEvent.press(screen.getByTestId('m3e-ac_login:i0_0-action'));

    expect(helpProps().visible).toBe(true);
    expect(helpProps().topic).toBe('help.account');
  });

  it('reveals and masks the password', async () => {
    await render(<LoginScreenUnderTest />);

    expect(screen.getByLabelText('auth.password').props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'auth.showPassword' }));
    expect(screen.getByLabelText('auth.password').props.secureTextEntry).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'auth.hidePassword' }));
    expect(screen.getByLabelText('auth.password').props.secureTextEntry).toBe(true);
  });

  it('signs in with a trimmed email and establishes the session', async () => {
    await render(<LoginScreenUnderTest />);

    await fireEvent.changeText(screen.getByLabelText('auth.email'), '  user@example.com  ');
    await fireEvent.changeText(screen.getByLabelText('auth.password'), 'password1');
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({ email: 'user@example.com', password: 'password1' })
    );
    expect(mockSetSession).toHaveBeenCalledWith(session);
  });

  it('caps email at 254 and password at 200 characters (ACCOUNT.AUTH.INPUT.001)', async () => {
    await render(<LoginScreenUnderTest />);

    await fireEvent.changeText(screen.getByLabelText('auth.email'), 'a'.repeat(300));
    await fireEvent.changeText(screen.getByLabelText('auth.password'), 'b'.repeat(250));
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({ email: 'a'.repeat(254), password: 'b'.repeat(200) })
    );
  });

  it('reports invalid credentials and a failed request', async () => {
    mockLogin.mockResolvedValue(null);
    await render(<LoginScreenUnderTest />);
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));
    expect(await screen.findByText('auth.invalidCredentials')).toBeTruthy();

    mockLogin.mockRejectedValue(new Error('offline'));
    await render(<LoginScreenUnderTest />);
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));
    expect(await screen.findByText('auth.loginFailed')).toBeTruthy();
  });

  it('warns on the third failure and shows the block on the fourth (ACCOUNT.AUTH.LOGIN.001-R17)', async () => {
    const { ApiRequestError } = require('../../../src/DealsSeeker.ReactNative/src/api/client');

    mockLogin.mockRejectedValueOnce(
      new ApiRequestError(401, 'Unauthorized', 'Invalid credentials.', '{"code":"LOGIN_ATTEMPT_WARNING"}', {}, null)
    );
    await render(<LoginScreenUnderTest />);
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));
    expect(await screen.findByText('auth.loginWarning')).toBeTruthy();

    mockLogin.mockRejectedValueOnce(
      new ApiRequestError(429, 'Too Many Requests', 'Account blocked.', '{"code":"ACCOUNT_BLOCKED"}', {}, 900)
    );
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));
    expect(await screen.findByText('auth.loginBlocked')).toBeTruthy();
  });

  it('shows the failure in place on Login without replacing the view (ACCOUNT.AUTH.LOGIN.001-R16)', async () => {
    mockLogin.mockResolvedValue(null);
    await render(<LoginScreenUnderTest />);
    await fireEvent.changeText(screen.getByTestId('login-email'), 'user@example.com');
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));

    expect(await screen.findByText('auth.invalidCredentials')).toBeTruthy();
    // The same Login view stays mounted; there is no separate validation view.
    expect(screen.getByTestId('m3e-screen-ac_login')).toBeTruthy();
    expect(screen.queryByTestId('m3e-screen-ac_auth_validation')).toBeNull();

    // The same controls stay reachable in place.
    expect(screen.getByTestId('login-email')).toBeTruthy();
    expect(screen.getByTestId('login-password')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'auth.browseGuest' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'auth.createAccountLink' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'nav.offers' })).toBeNull();

    // Correcting a field clears the error in place, on the same view.
    await fireEvent(screen.getByTestId('login-email'), 'valueChange', 'user@example.com');
    expect(screen.getByTestId('m3e-screen-ac_login')).toBeTruthy();
    expect(screen.queryByText('auth.invalidCredentials')).toBeNull();
  });

  it('keeps the entered credentials in place after a failed sign-in (ACCOUNT.AUTH.LOGIN.001-R16)', async () => {
    mockLogin.mockResolvedValue(null);
    await render(<LoginScreenUnderTest />);
    await fireEvent.changeText(screen.getByTestId('login-email'), 'user@example.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'password1');
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));
    await screen.findByText('auth.invalidCredentials');

    // Resubmitting sends the same entries untouched.
    await fireEvent.press(screen.getByRole('button', { name: 'auth.loginButton' }));
    await waitFor(() =>
      expect(mockLogin).toHaveBeenLastCalledWith({ email: 'user@example.com', password: 'password1' })
    );
    expect(screen.getByTestId('m3e-screen-ac_login')).toBeTruthy();
  });

  it('links to registration and offers read-only guest browsing', async () => {
    await render(<LoginScreenUnderTest />);

    await fireEvent.press(screen.getByRole('button', { name: 'auth.createAccountLink' }));
    expect(mockShowRegister).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'auth.browseGuest' }));
    expect(mockEnterGuestMode).toHaveBeenCalledTimes(1);
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('draws no footer navigation on the pre-session surface (ACCOUNT.AUTH.LOGIN.001-R10)', async () => {
    await render(<LoginScreenUnderTest />);

    expect(screen.queryByRole('button', { name: 'nav.offers' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'nav.search' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'nav.account.short' })).toBeNull();
    // The leading help control explains why an account is needed (R11).
    expect(screen.getByLabelText('auth.whyAccount')).toBeTruthy();
  });

  it('delegates keyboard avoidance to the platform strategy', async () => {
    await render(<LoginScreenUnderTest />);

    expect(mockKeyboardAvoidanceBehavior).toHaveBeenCalled();
  });

  it('opens password recovery prefilled and rejects a malformed address in place (ACCOUNT.AUTH.PASSWORD.001-R2/R4)', async () => {
    mockRequestPasswordReset.mockResolvedValue({ success: true, message: 'neutral' });
    await render(<LoginScreenUnderTest />);

    await fireEvent.changeText(screen.getByTestId('login-email'), 'user@example.com');
    await fireEvent.press(screen.getByTestId('m3e-ac_login:i4_0'));

    expect(screen.getByText('auth.forgotPasswordTitle')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('password-recovery-email'), 'not-an-email');
    await fireEvent.press(screen.getByTestId('password-recovery-submit'));

    expect(screen.getByText('auth.recoveryEmailRequired')).toBeTruthy();
    expect(mockRequestPasswordReset).not.toHaveBeenCalled();
    // The surface stays open on the recovery frame (R4).
    expect(screen.getByText('auth.forgotPasswordTitle')).toBeTruthy();

    // R2: reopening with a valid typed address prefills the request target.
    await fireEvent.changeText(screen.getByTestId('password-recovery-email'), 'user@example.com');
    await fireEvent.press(screen.getByTestId('password-recovery-submit'));
    await waitFor(() =>
      expect(mockRequestPasswordReset).toHaveBeenCalledWith({ email: 'user@example.com' })
    );
  });

  it('sends one neutral recovery request and keeps the typed credentials (ACCOUNT.AUTH.PASSWORD.001-R3/R5/R6)', async () => {
    mockRequestPasswordReset.mockResolvedValue({ success: true, message: 'neutral' });
    await render(<LoginScreenUnderTest />);

    await fireEvent.changeText(screen.getByTestId('login-email'), 'user@example.com');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'password1');
    await fireEvent.press(screen.getByTestId('m3e-ac_login:i4_0'));
    expect(screen.getByText('auth.forgotPasswordBody')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('password-recovery-submit'));

    expect(await screen.findByText('auth.forgotPasswordSent')).toBeTruthy();
    // The preamble repeats the confirmation's account-existence sentence, so
    // the sent state shows the confirmation alone (ACCOUNT.AUTH.PASSWORD.001-R3).
    expect(screen.queryByText('auth.forgotPasswordBody')).toBeNull();
    expect(mockRequestPasswordReset).toHaveBeenCalledTimes(1);
    expect(mockRequestPasswordReset).toHaveBeenCalledWith({ email: 'user@example.com' });
    expect(mockLogin).not.toHaveBeenCalled();
    expect(mockSetSession).not.toHaveBeenCalled();

    // Dismissal returns to the sign-in form with both entries unchanged.
    await fireEvent.press(screen.getByTestId('password-recovery-close'));
    await fireEvent.press(screen.getByTestId('m3e-ac_login:i5_0'));

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith({ email: 'user@example.com', password: 'password1' })
    );
  });

  it('keeps the email and shows a retryable error when recovery fails (ACCOUNT.AUTH.PASSWORD.001-R7)', async () => {
    mockRequestPasswordReset.mockResolvedValue({ success: false, message: 'offline' });
    await render(<LoginScreenUnderTest />);

    await fireEvent.changeText(screen.getByTestId('login-email'), 'user@example.com');
    await fireEvent.press(screen.getByTestId('m3e-ac_login:i4_0'));
    await fireEvent.press(screen.getByTestId('password-recovery-submit'));

    expect(await screen.findByText('auth.forgotPasswordFailed')).toBeTruthy();
    expect(screen.queryByTestId('password-recovery-sent')).toBeNull();

    // The entered email is kept, so the same request can be retried.
    await fireEvent.press(screen.getByTestId('password-recovery-submit'));
    await waitFor(() => expect(mockRequestPasswordReset).toHaveBeenCalledTimes(2));
    expect(mockRequestPasswordReset).toHaveBeenLastCalledWith({ email: 'user@example.com' });
  });

  it('always draws the Google action below the divider; unconfigured it reports the failure (ACCOUNT.AUTH.GOOGLE.001-R1)', async () => {
    await render(<LoginScreenUnderTest />);

    expect(screen.getByText('auth.orContinueWith')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'auth.googleButton' })).toBeTruthy();

    await fireEvent.press(screen.getByTestId('login-google'));

    expect(await screen.findByText('auth.googleFailed')).toBeTruthy();
    expect(mockLoginWithGoogle).not.toHaveBeenCalled();
    expect(mockSetSession).not.toHaveBeenCalled();
  });
});

function LoginScreenUnderTest() {
  const { LoginScreen } = require('../../../src/DealsSeeker.ReactNative/src/screens/LoginScreen');
  return <LoginScreen />;
}

describe('APP.M3E.001 C2 · Register wired into RegisterScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRegisterUser.mockResolvedValue({ success: true });
    mockLogin.mockResolvedValue(session);
    mockSetSession.mockResolvedValue(undefined);
  });

  function RegisterScreenUnderTest() {
    const { RegisterScreen } = require('../../../src/DealsSeeker.ReactNative/src/screens/RegisterScreen');
    return <RegisterScreen />;
  }

  it('renders the designed Create User frame with the labelled fields', async () => {
    await render(<RegisterScreenUnderTest />);

    expect(screen.getByTestId('m3e-screen-ac_register')).toBeTruthy();
    expect(screen.getByLabelText('C2 · Register')).toBeTruthy();
    expect(screen.getByText('auth.displayNameSupporting')).toBeTruthy();
    expect(screen.getByText('auth.emailSupporting')).toBeTruthy();
    expect(screen.getByText('auth.passwordSupporting')).toBeTruthy();
    expect(screen.queryByText('auth.registerTitle')).toBeNull();
  });

  it('reveals and masks the password', async () => {
    await render(<RegisterScreenUnderTest />);

    expect(screen.getByLabelText('auth.password').props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'auth.showPassword' }));
    expect(screen.getByLabelText('auth.password').props.secureTextEntry).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'auth.hidePassword' }));
    expect(screen.getByLabelText('auth.password').props.secureTextEntry).toBe(true);
  });

  it('draws no footer navigation on the pre-session register view (ACCOUNT.AUTH.REGISTER.001-R7)', async () => {
    await render(<RegisterScreenUnderTest />);

    expect(screen.queryByRole('button', { name: 'nav.offers' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'nav.account.short' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'nav.search' })).toBeNull();
  });
});
