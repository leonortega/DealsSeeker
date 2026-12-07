import { StyleSheet } from 'react-native';
import { Surface, Text } from 'react-native-paper';
import { useApp } from '../hooks/useApp';

export function SplashScreen() {
  const { palette, t } = useApp();

  return (
    <Surface
      elevation={0}
      style={[styles.root, { backgroundColor: palette.background }]}
      testID="splash-surface"
    >
      <Text
        accessibilityRole="header"
        style={{ color: palette.ink }}
        testID="brand-mark"
        variant="displaySmall"
      >
        {t('app.title')}
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
