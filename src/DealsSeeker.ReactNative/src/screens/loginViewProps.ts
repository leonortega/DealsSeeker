import type { PasswordRecoveryView } from '../components/PasswordRecoverySheet';
import type { Palette } from '../utils/theme';

/** Shared props for the platform Login composition (APP.M3E.001 `ac_login`). */
export interface LoginViewProps {
  palette: Palette;
  t: (key: string) => string;
  email: string;
  password: string;
  showPassword: boolean;
  status: string | null;
  sessionMessage: string | null;
  /** A rejected sign-in: the view draws the C3 validation frame (APP.VALIDATION.001). */
  rejected?: boolean;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: () => void;
  /** ACCOUNT.AUTH.LOGIN.001-R11: opens the help surface on why an account is needed. */
  onOpenHelp: () => void;
  /** ACCOUNT.AUTH.LOGIN.001-R12: starts the password recovery request. */
  onOpenRecovery: () => void;
  onShowRegister: () => void;
  onGuest: () => void;
  /** ACCOUNT.AUTH.GOOGLE.001-R2: runs the platform Google account flow. */
  onGoogle: () => void;
  /** ACCOUNT.AUTH.PASSWORD.001: the recovery surface state and actions. */
  recovery: PasswordRecoveryView;
}
