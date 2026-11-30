import { type ReactNode, useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';
import { useTheme } from 'react-native-paper';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import { useApp } from '../hooks/useApp';

interface NativeBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function NativeBottomSheet({ visible, onClose, children }: NativeBottomSheetProps) {
  const { openSheet, closeSheet } = useApp();
  const theme = useTheme();
  const sheetRef = useRef<BottomSheetMethods>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      sheetRef.current?.expand();
      openSheet();
      // The sheet owns system Back while open; otherwise the router exits the app.
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        onCloseRef.current();
        return true;
      });
      return () => {
        subscription.remove();
        closeSheet();
      };
    }
    sheetRef.current?.close();
  }, [visible, openSheet, closeSheet]);

  return (
    <BottomSheet
      ref={sheetRef}
      index={visible ? 0 : -1}
      snapPoints={['65%', '90%']}
      enablePanDownToClose
      onClose={onClose}
      backdropComponent={(props) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.52} />
      )}
      backgroundStyle={{ backgroundColor: theme.colors.surface }}
      containerStyle={{ zIndex: 1000 }}
      handleIndicatorStyle={{ backgroundColor: theme.colors.onSurfaceVariant }}
    >
      <BottomSheetView>{children}</BottomSheetView>
    </BottomSheet>
  );
}
