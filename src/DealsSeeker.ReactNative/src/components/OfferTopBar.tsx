import type { ReactNode } from 'react';
import { radius, spacing } from '../theme';
import { Image, StyleSheet, View } from 'react-native';
import { IconButton, Text, useTheme } from 'react-native-paper';
import { useApp } from '../hooks/useApp';
import { platformTouchFloor } from '../utils/layout';
import type { Palette } from '../utils/theme';

export interface OfferTopBarProps {
  headerControl: ReactNode;
  helpControl: ReactNode;
  isNarrow: boolean;
  onSearch?: () => void;
  palette: Palette;
  searchLabel: string;
  surfaceColor?: string;
  title: string;
  titleColor: string;
}

export function OfferTopBar({
  headerControl,
  helpControl,
  isNarrow,
  onSearch,
  palette,
  searchLabel,
  surfaceColor,
  title,
  titleColor,
}: OfferTopBarProps) {
  const theme = useTheme();
  const { t } = useApp();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.content, surfaceColor ? { backgroundColor: surfaceColor } : null]}
      testID="offer-top-bar"
    >
      <Image
        accessible
        accessibilityLabel={t('app.title')}
        source={require('../../assets/brand/logo-icon.png')}
        style={[styles.logo, { backgroundColor: palette.panel }]}
        testID="brand-mark"
      />
      {isNarrow ? null : (
        <Text style={{ color: titleColor }} variant="titleLarge">
          {title}
        </Text>
      )}
      <View pointerEvents="box-none" style={styles.modeSlot}>
        {headerControl}
      </View>
      <View pointerEvents="box-none" style={styles.actions}>
        {onSearch ? (
          <IconButton
            accessibilityLabel={searchLabel}
            accessibilityRole="button"
            contentStyle={styles.iconButton}
            icon="magnify"
            iconColor={theme.colors.onSurface}
            onPress={onSearch}
            rippleColor={theme.colors.primary}
            size={20}
            style={[
              styles.iconButton,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline },
            ]}
          />
        ) : (
          <View style={styles.searchSlot} />
        )}
        {helpControl}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  logo: {
    borderRadius: radius.full,
    height: 40,
    resizeMode: 'contain',
    width: 40,
  },
  modeSlot: {
    maxWidth: 360,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconButton: {
    alignItems: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    height: platformTouchFloor,
    justifyContent: 'center',
    width: platformTouchFloor,
  },
  searchSlot: {
    height: platformTouchFloor,
    width: platformTouchFloor,
  },
});
