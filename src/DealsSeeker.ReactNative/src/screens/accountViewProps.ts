import type { M3eFramePalette } from '../m3e/frame.android';

export interface M3eAccountOffer {
  offerId: string;
  businessName: string;
  description: string;
}

export type M3eThemeWorld = 'golden' | 'market' | 'tangerine';

export interface M3eAccountViewProps {
  palette: M3eFramePalette;
  t: (key: string) => string;
  displayName: string;
  email: string;
  avatarId: string;
  themeWorld: M3eThemeWorld;
  systemTheme: boolean;
  carMode: boolean;
  language: string;
  offers: M3eAccountOffer[];
  status: string | null;
  pendingRemoval: M3eAccountOffer | null;
  onLogout: () => void;
  onSelectWorld: (world: M3eThemeWorld) => void;
  onToggleSystemTheme: () => void;
  onToggleNavigationMode: () => void;
  onToggleLanguage: () => void;
  onAddOffer: () => void;
  onEditOffer: (offerId: string) => void;
  onRemoveOffer: (offerId: string) => void;
  onConfirmRemove: () => void;
  onDismissRemove: () => void;
  onSelectAvatar: (avatarId: string) => void;
}
