import type { M3eFramePalette } from '../m3e/frame.android';
import type { SearchPreset } from '../context/AppContext';

export interface M3eSearchViewProps {
  palette: M3eFramePalette;
  t: (key: string) => string;
  query: string;
  radiusMeters: number;
  recentSearches: string[];
  presets: SearchPreset[];
  validationMessage: string | null;
  onQueryChange: (value: string) => void;
  onQuerySubmit: () => void;
  onSelectDistance: (radiusMeters: number) => void;
  onApplyRecent: (entry: string) => void;
  onClearRecents: () => void;
  onApplyPreset: (preset: SearchPreset) => void;
  onSavePreset: () => void;
  /** Dismissal through the panel's close action, system Back or a header drag. */
  onClose: () => void;
}
