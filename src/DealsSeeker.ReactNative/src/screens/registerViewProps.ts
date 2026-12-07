import type { Palette } from '../utils/theme';
import type { MainTab } from '../api/types';

/** Props for the approved Create User frame (APP.M3E.001 `ac_register`). */
export interface RegisterViewProps {
  palette: Palette;
  t: (key: string) => string;
  displayName: string;
  email: string;
  password: string;
  showPassword: boolean;
  status: string | null;
  onChangeDisplayName: (value: string) => void;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: () => void;
  onShowLogin: () => void;
  onNavigate: (tab: MainTab) => void;
}
