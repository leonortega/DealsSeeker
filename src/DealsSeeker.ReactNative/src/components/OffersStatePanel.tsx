import { StyleSheet } from 'react-native';
import { radius, spacing } from '../theme';
import { Button, Card, useTheme } from 'react-native-paper';
import { platformTouchFloor } from '../utils/layout';
import type { Palette } from '../utils/theme';

export interface OffersStatePanelProps {
  title: string;
  hint: string;
  actionLabel?: string;
  onAction?: () => void;
  palette: Palette;
}

export function OffersStatePanel({ actionLabel, hint, onAction, title }: OffersStatePanelProps) {
  const hasAction = Boolean(actionLabel && onAction);
  const theme = useTheme();

  return (
    <Card style={[styles.panel, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}>
      <Card.Title
        title={title}
        titleNumberOfLines={0}
        titleStyle={{ color: theme.colors.onSurface }}
        titleVariant="titleMedium"
        subtitle={hint}
        subtitleNumberOfLines={0}
        subtitleStyle={{ color: theme.colors.onSurfaceVariant }}
        subtitleVariant="bodyMedium"
      />
      {hasAction ? (
        <Card.Actions>
          <Button
            accessibilityLabel={actionLabel}
            accessibilityRole="button"
            buttonColor={theme.colors.primary}
            mode="contained"
            onPress={onAction}
            style={styles.action}
            textColor={theme.colors.onPrimary}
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
