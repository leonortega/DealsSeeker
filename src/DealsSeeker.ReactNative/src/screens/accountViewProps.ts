import type { StatusAction } from '../hooks/useStatusNotice';
import type { M3eFramePalette } from '../m3e/frame.android';
import type { AccountDestination } from './accountBindings';

export interface M3eAccountOffer {
  offerId: string;
  businessName: string;
  description: string;
}

export interface M3eAccountViewProps {
  palette: M3eFramePalette;
  t: (key: string) => string;
  displayName: string;
  email: string;
  avatarId: string;
  appearance: 'system' | 'light' | 'dark';
  systemTheme: boolean;
  carMode: boolean;
  language: string;
  defaultPresentation: 'feed' | 'map';
  offers: M3eAccountOffer[];
  /** True only while no profile has arrived yet for this visit (ACCOUNT.PROFILE.001-R17). */
  loading?: boolean;
  /** True only when that first load failed and no profile stands (ACCOUNT.PROFILE.001-R17). */
  loadFailed?: boolean;
  onRetryLoad?: () => void;
  /** Guest session: land on settings with a settings icon; back exits (OFFERS.GUEST.001-R15). */
  guest?: boolean;
  initialDestination?: AccountDestination;
  onExitGuestSettings?: () => void;
  status: string | null;
  statusAction?: StatusAction | null;
  pendingRemoval: M3eAccountOffer | null;
  onLogout: () => void;
  onToggleSystemTheme: () => void;
  onSelectAppearance: (appearance: 'light' | 'dark') => void;
  onToggleNavigationMode: () => void;
  onSelectLanguage: (language: 'en' | 'es') => void;
  onSelectDefaultPresentation: (mode: 'feed' | 'map') => void;
  onAddOffer: () => void;
  onEditOffer: (offerId: string) => void;
  onRemoveOffer: (offerId: string) => void;
  onConfirmRemove: () => void;
  onDismissRemove: () => void;
  /** Resolves true when the avatar was saved, so the picker can close on success. */
  onSelectAvatar: (avatarId: string) => Promise<boolean>;
}
