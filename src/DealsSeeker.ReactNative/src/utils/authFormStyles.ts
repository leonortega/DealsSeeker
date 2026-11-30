import { platformTouchFloor } from './layout';
import { StyleSheet } from 'react-native';

export const authFormStyles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  formCard: {
    borderRadius: 28,
    borderWidth: 1,
    gap: 12,
    padding: 20,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: 28,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    paddingVertical: 15,
  },
  primaryButtonLabel: {
    textAlign: 'center',
  },
  link: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    textAlign: 'center',
  },
});
