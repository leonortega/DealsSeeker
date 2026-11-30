import type { MD3Theme } from 'react-native-paper';

/** Non-Android platforms keep the authored Material 3 role tables. */
export function useDynamicPaperColors(): Partial<MD3Theme['colors']> | null {
  return null;
}
