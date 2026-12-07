import { StyleSheet, Text, View } from 'react-native';
import { spacing, typeScale } from '../theme';
import { useApp } from '../hooks/useApp';

export function SplashScreen() {
  const { palette, t } = useApp();

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]} testID="splash-surface">
      <Text
        accessibilityRole="header"
        style={[typeScale.displaySmall, { color: palette.ink }]}
        testID="brand-mark"
      >
        {t('app.title')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
});
