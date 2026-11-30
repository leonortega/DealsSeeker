import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '../theme';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';
import { useApp } from '../hooks/useApp';
import { platformTouchFloor } from '../utils/layout';
import { immersiveInk, immersiveInkMuted, immersivePhotoNav } from '../utils/theme';

export type ImmersiveFeedTab = 'favorites' | 'viewAll';

interface FeedTabDefinition {
  key: ImmersiveFeedTab;
  label: string;
}

export function ImmersiveFeedTabs({
  activeTab,
  onChangeTab,
}: {
  activeTab: ImmersiveFeedTab;
  onChangeTab: (tab: ImmersiveFeedTab) => void;
}) {
  const { t } = useApp();
  const theme = useTheme();

  const tabs: FeedTabDefinition[] = [
    { key: 'favorites', label: t('offers.tabFavorites') },
    { key: 'viewAll', label: t('offers.tabViewAll') },
  ];

  return (
    <View style={styles.tabs}>
      {tabs.map((tab) => (
        <FeedTab
          key={tab.key}
          label={tab.label}
          onPress={() => onChangeTab(tab.key)}
          rippleColor={theme.colors.primary}
          selected={tab.key === activeTab}
        />
      ))}
    </View>
  );
}

function FeedTab({
  label,
  onPress,
  rippleColor,
  selected,
}: {
  label: string;
  onPress: () => void;
  rippleColor: string;
  selected: boolean;
}) {
  const { palette } = useApp();

  return (
    <TouchableRipple
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      rippleColor={rippleColor}
      style={styles.tab}
    >
      <View style={styles.tabContent}>
        <Text
          numberOfLines={1}
          variant="labelLarge"
          style={[styles.tabLabel, { color: selected ? immersiveInk : immersiveInkMuted }]}
        >
          {label}
        </Text>
        <View
          style={[styles.tabIndicator, { backgroundColor: selected ? palette.accent : 'transparent' }]}
        />
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  tabs: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  tab: {
    justifyContent: 'center',
    maxWidth: 110,
    minHeight: platformTouchFloor,
  },
  tabContent: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  tabLabel: {
    textShadowColor: immersivePhotoNav,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  tabIndicator: {
    borderRadius: 2,
    height: 3,
    width: 18,
  },
});
