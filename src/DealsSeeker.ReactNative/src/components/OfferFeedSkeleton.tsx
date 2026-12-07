import { StyleSheet, View } from 'react-native';

import { useApp } from '../hooks/useApp';
import { radius, spacing } from '../theme';

/** Content skeleton for the initial offers load; a spinner is reserved for short waits. */
export function OfferFeedSkeleton() {
  const { palette } = useApp();

  return (
    <View testID="offer-feed-skeleton" importantForAccessibility="no-hide-descendants" style={styles.container}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[styles.card, { backgroundColor: palette.panelAlt, borderRadius: radius.md }]}
        >
          <View style={[styles.image, { backgroundColor: palette.card, borderRadius: radius.sm }]} />
          <View style={[styles.line, { backgroundColor: palette.border, width: '82%' }]} />
          <View style={[styles.line, { backgroundColor: palette.card, width: '56%' }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  card: { gap: spacing.xs, padding: spacing.md },
  image: { height: 96 },
  line: { borderRadius: radius.xs, height: spacing.md },
});
