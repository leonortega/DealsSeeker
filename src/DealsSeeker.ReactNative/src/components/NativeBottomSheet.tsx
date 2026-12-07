import { type ReactNode, useEffect, useRef } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import { useApp } from '../hooks/useApp';

interface NativeBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function NativeBottomSheet({ visible, onClose, children }: NativeBottomSheetProps) {
  const { openSheet, closeSheet, palette } = useApp();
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
    // The sheet stays mounted at index -1 while closed, and its full-screen backdrop is
    // an accessible button that keeps answering taps. RN hit testing gives it the touch
    // before the Compose views underneath, which made whole screens untappable, so the
    // hidden subtree is taken out of hit testing entirely.
    <View pointerEvents={visible ? 'auto' : 'none'} style={StyleSheet.absoluteFill}>
      <BottomSheet
        ref={sheetRef}
        index={visible ? 0 : -1}
        snapPoints={['65%', '90%']}
        enablePanDownToClose
        onClose={onClose}
        backdropComponent={(props) => (
          <BottomSheetBackdrop
            {...props}
            appearsOnIndex={0}
            disappearsOnIndex={-1}
            opacity={0.52}
          />
        )}
        backgroundStyle={{ backgroundColor: palette.card }}
        containerStyle={{ zIndex: 1000 }}
        handleIndicatorStyle={{ backgroundColor: palette.inkMuted }}
      >
        <BottomSheetView>{children}</BottomSheetView>
      </BottomSheet>
    </View>
  );
}
