/**
 * A photo change that slides the old image out while the new one comes in.
 *
 * The offer photo sits inside the M3E Compose frames, so the animated layers
 * are React Native views hosted by the caller through `RNHostView`. Only
 * transform is animated (APP.MOTION.001-R9); reduced motion presents the new
 * photo immediately (APP.MOTION.001-R8).
 */
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { motion } from '../theme';
import { useReduceMotion } from '../hooks/useReduceMotion';

export interface OfferPhotoTransitionProps {
  uri: string | null;
  /** 1 when the gallery moved forward, -1 when it moved back. */
  direction: 1 | -1;
  /** Corner radius of the photo, in dp. */
  radius?: number;
  accessibilityLabel?: string;
  testID?: string;
}

export function OfferPhotoTransition({
  uri,
  direction,
  radius = 0,
  accessibilityLabel,
  testID,
}: OfferPhotoTransitionProps) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(1);
  const [width, setWidth] = useState(0);
  const [layers, setLayers] = useState<{ current: string | null; previous: string | null }>({
    current: uri,
    previous: null,
  });
  // The effect compares against the latest layers without re-subscribing on
  // every photo change.
  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    if (uri === layersRef.current.current) {
      return;
    }
    setLayers({ current: uri, previous: layersRef.current.current });
    progress.value = 0;
    progress.value = reduceMotion
      ? 1
      : withTiming(1, {
          duration: motion.duration.fade,
          easing: Easing.bezier(...motion.easing.emphasized),
        });
  }, [uri, progress, reduceMotion]);

  const outgoingStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -direction * width * progress.value }],
  }));
  const incomingStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: direction * width * (1 - progress.value) }],
  }));

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ flex: 1, overflow: 'hidden', borderRadius: radius }}
      testID={testID}
    >
      {layers.previous ? (
        <Animated.View
          style={[StyleSheet.absoluteFill, outgoingStyle]}
          testID={testID ? `${testID}-previous` : undefined}
        >
          <Image
            accessibilityElementsHidden
            contentFit="cover"
            importantForAccessibility="no-hide-descendants"
            source={{ uri: layers.previous }}
            style={StyleSheet.absoluteFill}
            testID={testID ? `${testID}-previous-image` : undefined}
          />
        </Animated.View>
      ) : null}
      <Animated.View
        style={[StyleSheet.absoluteFill, incomingStyle]}
        testID={testID ? `${testID}-current` : undefined}
      >
        <Image
          accessibilityLabel={accessibilityLabel}
          contentFit="cover"
          source={layers.current ? { uri: layers.current } : undefined}
          style={StyleSheet.absoluteFill}
          testID={testID ? `${testID}-current-image` : undefined}
        />
      </Animated.View>
    </View>
  );
}
