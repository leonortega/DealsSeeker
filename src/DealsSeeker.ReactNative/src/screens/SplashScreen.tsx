import { Image, StyleSheet, View } from 'react-native';
import { spacing } from '../theme';
import { useApp } from '../hooks/useApp';

// APP.BRAND.001-R4/R10: the stacked lockup is the single startup identity; the dark
// appearance swaps in its inverse so the mark keeps contrast on the dark surface.
const brandLockup = require('../../assets/brand/logo-stacked.png');
const brandLockupInverse = require('../../assets/brand/logo-stacked-inverse.png');

export function SplashScreen() {
  const { palette, t } = useApp();

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]} testID="splash-surface">
      <Image
        accessibilityLabel={t('app.title')}
        accessibilityRole="image"
        resizeMode="contain"
        source={palette.mode === 'dark' ? brandLockupInverse : brandLockup}
        style={styles.lockup}
        testID="brand-mark"
      />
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
  lockup: {
    aspectRatio: 640 / 405,
    width: '30%',
  },
});
