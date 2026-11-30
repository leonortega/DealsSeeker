import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '../theme';
import { Text, TouchableRipple, useTheme } from 'react-native-paper';
import { platformTouchFloor } from '../utils/layout';
import type { Palette } from '../utils/theme';

export type PresentationMode = 'feed' | 'map';

export interface PresentationModeSwitchProps {
  value: PresentationMode;
  feedLabel: string;
  mapLabel: string;
  onChange: (mode: PresentationMode) => void;
  palette: Palette;
}

export function PresentationModeSwitch({ feedLabel, mapLabel, onChange, value }: PresentationModeSwitchProps) {
  const theme = useTheme();
  const options = [
    { key: 'feed' as const, label: feedLabel },
    { key: 'map' as const, label: mapLabel },
  ];

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.container, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}
    >
      {options.map(({ key, label }) => {
        const selected = key === value;
        return (
          <TouchableRipple
            accessibilityLabel={label}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={key}
            onPress={() => onChange(key)}
            rippleColor={theme.colors.primary}
            style={[
              styles.segment,
              { backgroundColor: selected ? theme.colors.secondaryContainer : theme.colors.surface },
            ]}
          >
            <Text
              style={{ color: selected ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant }}
              variant="labelLarge"
            >
              {label}
            </Text>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: 2,
  },
  segment: {
    alignItems: 'center',
    borderRadius: radius.full,
    flexShrink: 1,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    minWidth: 66,
    paddingHorizontal: spacing.md,
  },
});
