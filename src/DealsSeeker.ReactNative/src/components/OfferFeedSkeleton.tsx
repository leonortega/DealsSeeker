import { StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import { radius, spacing } from '../theme';

/** Content skeleton for the initial offers load; a spinner is reserved for short waits. */
export function OfferFeedSkeleton() {
  const theme = useTheme();

  return (
    <View testID="offer-feed-skeleton" importantForAccessibility="no-hide-descendants" style={styles.container}>
      {[0, 1, 2].map((index) => (
        <View
          key={index}
          style={[styles.card, { backgroundColor: theme.colors.surfaceVariant, borderRadius: radius.md }]}
        >
          <View style={[styles.image, { backgroundColor: theme.colors.surface, borderRadius: radius.sm }]} />
          <View style={[styles.line, { backgroundColor: theme.colors.outlineVariant, width: '82%' }]} />
          <View style={[styles.line, { backgroundColor: theme.colors.surface, width: '56%' }]} />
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
