import { FAB } from 'react-native-paper';

export function CreateOfferFab({
  label,
  onPress,
  visible = true,
}: {
  label: string;
  onPress: () => void;
  visible?: boolean;
}) {
  if (!visible) {
    return null;
  }

  return <FAB icon="plus" accessibilityLabel={label} onPress={onPress} testID="create-offer-fab" />;
}
