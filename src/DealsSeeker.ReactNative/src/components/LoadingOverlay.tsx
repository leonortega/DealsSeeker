import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '../theme';
import { useApp } from '../hooks/useApp';
import { useAppStatus } from '../hooks/useAppStatus';
import { M3eLoading, M3eText, M3eTheme, Row } from '../m3e/kit.android';

/**
 * The shell's one loading surface (APP.FEEDBACK.001-R10): a Material loading
 * indicator on the card role, drawn with the same Compose primitives as the
 * screens so it follows the dynamic palette.
 */
export function LoadingOverlay({ visible = false }: { visible?: boolean }) {
  const { palette, t } = useApp();
  const { loadingCount } = useAppStatus();

  if (loadingCount <= 0 && !visible) {
    return null;
  }

  return (
    <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
      <View
        style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}
        testID="loading-overlay-panel"
      >
        {/* The Compose host sits inside the card: the RN panel cannot come
            between the host and its Compose children. */}
        <M3eTheme palette={palette} style={styles.host}>
          <Row horizontalArrangement={{ spacedBy: 12 }} verticalAlignment="center">
            <M3eLoading testID="loading-indicator" />
            <M3eText color={palette.ink} size={16}>
              {t('app.loading')}
            </M3eText>
          </Row>
        </M3eTheme>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 40,
  },
  host: {
    flex: 0,
    height: 48,
    width: 220,
  },
  panel: {
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
