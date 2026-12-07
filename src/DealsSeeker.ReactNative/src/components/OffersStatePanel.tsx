import { StyleSheet } from 'react-native';
import { radius, spacing } from '../theme';
import { Button, Card } from 'react-native-paper';
import { platformTouchFloor } from '../utils/layout';
import type { Palette } from '../utils/theme';

export interface OffersStatePanelProps {
  title: string;
  hint: string;
  actionLabel?: string;
  onAction?: () => void;
  palette: Palette;
}

export function OffersStatePanel({ actionLabel, hint, onAction, palette, title }: OffersStatePanelProps) {
  const hasAction = Boolean(actionLabel && onAction);

  return (
    <Card style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Card.Title
        title={title}
        titleNumberOfLines={0}
        titleStyle={{ color: palette.ink }}
        titleVariant="titleMedium"
        subtitle={hint}
        subtitleNumberOfLines={0}
        subtitleStyle={{ color: palette.inkMuted }}
        subtitleVariant="bodyMedium"
      />
      {hasAction ? (
        <Card.Actions>
          <Button
            accessibilityLabel={actionLabel}
            accessibilityRole="button"
            buttonColor={palette.accent}
            mode="contained"
            onPress={onAction}
            style={styles.action}
            textColor={palette.onAccent}
          >
            {actionLabel}
          </Button>
        </Card.Actions>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.sm,
    marginHorizontal: 16,
    marginTop: spacing.md,
    padding: spacing.lg,
  },
  action: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: radius.xl,
    minHeight: platformTouchFloor,
    justifyContent: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
});
