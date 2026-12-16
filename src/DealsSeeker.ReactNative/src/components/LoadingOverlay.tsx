import { StyleSheet, View } from 'react-native';
import { useApp } from '../hooks/useApp';
import { useAppStatus } from '../hooks/useAppStatus';
import {
  M3E_SHAPE,
  M3eLoading,
  M3eText,
  M3eTheme,
  Row,
  Surface,
  m3eShape,
  padding,
} from '../m3e/kit.android';

/**
 * The shell's one loading surface (APP.FEEDBACK.001-R10): a Material loading
 * indicator on the card role, drawn entirely with Compose primitives inside
 * the Material theme host so it follows the dynamic palette (APP.M3E.001-R14).
 */
export function LoadingOverlay({ visible = false }: { visible?: boolean }) {
  const { palette, t } = useApp();
  const { loadingCount } = useAppStatus();

  if (loadingCount <= 0 && !visible) {
    return null;
  }

  return (
    <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
      <M3eTheme palette={palette} style={styles.host}>
        <Surface
          color={palette.card}
          contentColor={palette.ink}
          shape={m3eShape(M3E_SHAPE.card)}
          modifiers={[padding(20, 14, 20, 14)]}
        >
          <Row horizontalArrangement={{ spacedBy: 12 }} verticalAlignment="center">
            <M3eLoading testID="loading-indicator" />
            <M3eText color={palette.ink} size={16}>
              {t('app.loading')}
            </M3eText>
          </Row>
        </Surface>
      </M3eTheme>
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
    // Indicator (48x96dp) plus the card's vertical padding (14dp x2).
    flex: 0,
    height: 124,
    width: 240,
  },
});
