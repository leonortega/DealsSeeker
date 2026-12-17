import { fireEvent, render, screen } from '@testing-library/react-native';
import { LoginScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/LoginScreen';

const mockEnterGuestMode = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: { login: jest.fn().mockResolvedValue(null) },
    enterGuestMode: mockEnterGuestMode,
    palette: {
      accent: '#b85c38',
      accentText: '#b85c38',
      background: '#fffdf8',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#b42318',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      onAccent: '#ffffff',
      panel: '#fff9f0',
    },
    sessionNotice: null,
    setSession: jest.fn(),
    showRegister: jest.fn(),
    t: (key: string) => key,
  }),
}));

describe('guest entry point (OFFERS.GUEST.001, ACCOUNT.AUTH.LOGIN.001)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('offers read-only browsing without an account', async () => {
    await render(<LoginScreen />);

    const guestButton = screen.getByTestId('login-guest');
    expect(screen.getByText('auth.browseGuest')).toBeTruthy();
    await fireEvent.press(guestButton);
    expect(mockEnterGuestMode).toHaveBeenCalledTimes(1);
  });

  it('presents the guest entry as a button immediately after the brand lockup (ACCOUNT.AUTH.LOGIN.001-R6/R14)', async () => {
    await render(<LoginScreen />);

    const offsetYOf = (instance: any): number => {
      let node = instance;
      while (node) {
        const offset = (node.props?.composeModifiers ?? []).find(
          (modifier: any) => modifier?.type === 'offset'
        );
        if (offset) return offset.args[1];
        node = node.parent;
      }
      throw new Error('no offset modifier above element');
    };

    // A button, not the former text link.
    expect(screen.getByTestId('login-guest').props.composeComponentName).toBe('OutlinedButton');

    // First element after the DS lockup: below the lockup group, above the email field.
    const logoY = offsetYOf(screen.getByTestId('brand-mark'));
    const emailY = offsetYOf(screen.getByTestId('login-email'));
    const guestY = offsetYOf(screen.getByTestId('ac_login:guest'));
    expect(guestY).toBeGreaterThan(logoY);
    expect(guestY).toBeLessThan(emailY);

    // The account line stands directly under the guest button, above the email field (R14).
    expect(screen.getByText('auth.haveAccount')).toBeTruthy();
    const hintY = offsetYOf(screen.getByTestId('ac_login:guest-hint'));
    // Logo (canvas y100) to email field (canvas y334): 234 design dp after the gap below the account line.
    const dpUnit = (emailY - logoY) / 234;
    expect(hintY).toBeGreaterThan(guestY + 48 * dpUnit);
    expect(hintY).toBeLessThan(emailY);
  });
});
