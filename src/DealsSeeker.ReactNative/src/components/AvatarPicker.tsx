import { StyleSheet, View } from 'react-native';
import { Avatar, TouchableRipple } from 'react-native-paper';
import { platformTouchFloor } from '../utils/layout';
import { useApp } from '../hooks/useApp';
import { AVATAR_OPTIONS } from '../utils/avatars';

interface AvatarPickerProps {
  selectedAvatarId: string;
  onSelect: (avatarId: string) => void;
}

export function AvatarPicker({ selectedAvatarId, onSelect }: AvatarPickerProps) {
  const { palette, t } = useApp();

  return (
    <View style={styles.row}>
      {AVATAR_OPTIONS.map((option) => {
        const active = option.avatarId === selectedAvatarId;
        return (
          <TouchableRipple
            key={option.avatarId}
            accessibilityLabel={`${t('settings.avatar')} ${option.avatarId}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.avatarId)}
            rippleColor={palette.accent}
            style={[
              styles.option,
              {
                backgroundColor: active ? palette.accentMuted : palette.card,
                borderColor: active ? palette.accent : palette.border,
              },
            ]}
          >
            <Avatar.Text label={option.emoji} size={platformTouchFloor - 8} />
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    height: platformTouchFloor,
    justifyContent: 'center',
    width: platformTouchFloor,
  },
});
