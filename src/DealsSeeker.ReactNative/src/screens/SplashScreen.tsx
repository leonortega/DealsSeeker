import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { spacing } from '../theme';
import { useApp } from '../hooks/useApp';
import { referenceBackdropStyle, referenceBackdropUriFor } from '../m3e/referenceDesign';

// APP.BRAND.001-R4/R10: the stacked lockup is the single startup identity; the dark
// appearance swaps in its inverse so the mark keeps contrast on the dark surface.
const brandLockup = require('../../assets/brand/logo-stacked.png');
const brandLockupInverse = require('../../assets/brand/logo-stacked-inverse.png');

/** APP.BRAND.001-R10: both startup surfaces render the lockup 320dp wide. */
const LOCKUP_WIDTH_DP = 320;

export function SplashScreen() {
  const { palette, t } = useApp();
  const window = useWindowDimensions();
  // Both dimensions are set explicitly in dp (capped to the padded content
  // width): a width-only lockup can fall back to the asset's intrinsic size
  // and overflow the view.
  const lockupWidth = Math.min(LOCKUP_WIDTH_DP, window.width * 0.8);
  const lockupHeight = (lockupWidth * 405) / 640;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]} testID="splash-surface">
      {/* The authored backdrop carries the startup surface like every reference view (R14). */}
      <Image
        accessible={false}
        resizeMode="stretch"
        source={{ uri: referenceBackdropUriFor(palette.mode) }}
        style={referenceBackdropStyle}
      />
      <Image
        accessibilityLabel={t('app.title')}
        accessibilityRole="image"
        resizeMode="contain"
        source={palette.mode === 'dark' ? brandLockupInverse : brandLockup}
        style={[styles.lockup, { width: lockupWidth, height: lockupHeight }]}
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
    maxWidth: '100%',
  },
});


