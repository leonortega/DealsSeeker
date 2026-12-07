import { StyleSheet, View } from 'react-native';

import { radius, spacing } from '../theme';
import { Text, TouchableRipple } from 'react-native-paper';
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

export function PresentationModeSwitch({ feedLabel, mapLabel, onChange, palette, value }: PresentationModeSwitchProps) {
  const options = [
    { key: 'feed' as const, label: feedLabel },
    { key: 'map' as const, label: mapLabel },
  ];

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.container, { backgroundColor: palette.card, borderColor: palette.border }]}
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
            rippleColor={palette.accent}
            style={[
              styles.segment,
              { backgroundColor: selected ? palette.accentMuted : palette.card },
            ]}
          >
            <Text
              style={{ color: selected ? palette.accentText : palette.inkMuted }}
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
