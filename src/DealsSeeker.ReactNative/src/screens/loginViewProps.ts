import type { RefObject } from 'react';
import type { MainTab } from '../api/types';
import type { Palette } from '../utils/theme';

/** Shared props for the platform Login compositions (APP.M3E.001 `ac_login`). */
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
  /** Leaves the validation state and returns to the C1 frame. */
  onDismissRejection?: () => void;
  onOpenHelp: () => void;
  onShowRegister: () => void;
  onGuest: () => void;
  onNavigate: (tab: MainTab) => void;
  helpRef: RefObject<unknown>;
}
