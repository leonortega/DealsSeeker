/**
 * The shared rising panel chrome used by full-height sheets (Android): a
 * full-window surface that enters from the bottom with a spring, carries a
 * centered grabber and a top app bar with its title and close action, follows a
 * downward header drag, and leaves with the matching exit animation.
 *
 * The caller mounts the panel while it should be open and unmounts it from
 * `onClose`; the panel owns its Modal window, so it covers the whole screen
 * (including the app footer) and keeps gestures inside that window working
 * (OFFERS.COMMENTS.001-R16/R23).
 */
import { padding as paddingModifier, weight } from '@expo/ui/jetpack-compose/modifiers';
import { Shape } from '@expo/ui/jetpack-compose';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { motion } from '../theme';
import { useReduceMotion } from '../hooks/useReduceMotion';
import type { M3eFramePalette } from './frame.android';
import { topChipColorsForMode } from './referenceDesign';
import { Box, M3eIconButton, M3eText, M3eTheme, Row, Surface, fillMaxSize, size } from './kit.android';

/** The surface stops this far below the top of the window (R16). */
const SHEET_GAP = 12;
/** The header strip that accepts the dismiss drag: grabber plus top app bar. */
const DRAG_ZONE_HEIGHT = 76;
/** Downward travel, in dp, that dismisses the surface on release (R23). */
const DISMISS_DRAG = 120;
/** A fast downward flick also dismisses, even under the travel threshold. */
const DISMISS_VELOCITY = 1000;
/** Keeps the drag zone clear of the close action at the bar's end. */
const DRAG_ZONE_END_INSET = 96;
/** Two bar actions (a contextual help and the close action) widen that clearance. */
const DRAG_ZONE_WITH_ACTIONS_INSET = 152;
/** A translation that is guaranteed to be below any window. */
const OFF_SCREEN = 2000;

// The sheet spring (motion.spring.sheet) is overdamped (zeta > 1): the surface
// settles without overshooting past its resting place, so the strip of the
// underlying app visible above the sheet never bounces or tilts.

export interface M3eRisingSheetProps {
  /** Top app bar title, already localized by the caller. */
  title: string;
  /** Accessible label of the close action, already localized. */
  closeLabel: string;
  palette: M3eFramePalette;
  /** Test ids the panel exposes as `<prefix>-surface`, `-sheet`, `-grabber`, `-close`, `-drag-zone`. */
  testIDPrefix: string;
  /** Runs once the exit animation has finished. */
  onClose: () => void;
  /**
   * Optional bar actions drawn before the close action, such as the report's
   * contextual help (REPORTS.SHEET.001-R7). The drag zone shrinks to stay clear
   * of them.
   */
  barActions?: ReactNode;
  /** Panel content; fills the space between the bar and the footer. */
  children: ReactNode;
  /** Optional bar pinned above the keyboard, such as a composer. */
  footer?: ReactNode;
  /**
   * Optional surface drawn above the panel chrome, such as the report's review
   * confirmation, so it covers the bar and its drag zone while it stands.
   */
  overlay?: ReactNode;
  /**
   * Answers system Back before the panel dismisses. Provide it while a surface
   * above the panel (its overlay) should close first; omit it to dismiss.
   */
  onBackRequest?: () => void;
  /**
   * Incrementing signal asking the panel to close through its exit animation
   * (for example after a keyboard search submit). `onClose` still runs only
   * once that animation finishes.
   */
  closeRequestKey?: number;
}

export function M3eRisingSheet({
  title,
  closeLabel,
  palette,
  testIDPrefix,
  onClose,
  barActions,
  children,
  footer,
  overlay,
  onBackRequest,
  closeRequestKey,
}: M3eRisingSheetProps) {
  const translateY = useSharedValue(OFF_SCREEN);
  const [measured, setMeasured] = useState(false);
  const closing = useRef(false);
  const reduceMotion = useReduceMotion();
  // The panel is status-bar translucent, so its top must clear the system
  // status area instead of drawing the handle over the Android icons.
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!measured) {
      return;
    }
    // Reduced motion: present at rest immediately (APP.MOTION.001-R8).
    translateY.value = reduceMotion ? 0 : withSpring(0, motion.spring.sheet);
  }, [measured, reduceMotion, translateY]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // An external close request (keyboard submit) takes the same animated exit
  // as the close action, drag dismiss and system Back.
  useEffect(() => {
    if (closeRequestKey) {
      requestClose();
    }
    // requestClose is stable for the panel's lifetime via the closing ref guard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeRequestKey]);

  function requestClose() {
    if (closing.current) {
      return;
    }
    closing.current = true;
    if (reduceMotion) {
      translateY.value = OFF_SCREEN;
      onClose();
      return;
    }
    translateY.value = withTiming(
      OFF_SCREEN,
      { duration: motion.duration.medium, easing: Easing.bezier(...motion.easing.emphasized) },
      (finished) => {
        if (finished) {
          runOnJS(onClose)();
        }
      }
    );
  }

  // Dragging the header moves the surface with the finger; a release past the
  // threshold finishes the exit animation, otherwise it springs back (R23).
  const drag = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((event) => {
      translateY.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (event.translationY > DISMISS_DRAG || event.velocityY > DISMISS_VELOCITY) {
        runOnJS(requestClose)();
        return;
      }
      translateY.value = reduceMotion ? 0 : withSpring(0, motion.spring.sheet);
    });

  return (
    <Modal
      animationType="none"
      navigationBarTranslucent
      onRequestClose={() => {
        if (onBackRequest) {
          onBackRequest();
          return;
        }
        requestClose();
      }}
      statusBarTranslucent
      transparent
      visible
    >
      <GestureHandlerRootView style={styles.modal}>
        <Animated.View
          onLayout={() => setMeasured(true)}
          style={[styles.overlay, { paddingTop: SHEET_GAP - 5 + insets.top }, sheetStyle]}
          testID={`${testIDPrefix}-surface`}
        >
          {/* The footer is the last laid-out child, so the keyboard shrinks this
              container and leaves the footer flush above it. */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={[styles.sheet, { backgroundColor: palette.background }]}
            testID={`${testIDPrefix}-sheet`}
          >
            <View style={styles.content}>{children}</View>
            {footer}
            <View
              pointerEvents="none"
              style={[styles.grabber, { backgroundColor: palette.inkMuted }]}
              testID={`${testIDPrefix}-grabber`}
            />
            {/* The bar carries the sheet's own background so scrolling content
                is clipped behind the title and close action, never over them. */}
            <View pointerEvents="box-none" style={[styles.header, { backgroundColor: palette.background }]}>
              <M3eTheme palette={palette}>
                <Row
                  modifiers={[fillMaxSize(), paddingModifier(16, 0, 4, 0)]}
                  verticalAlignment="center"
                >
                  <M3eText bold color={palette.ink} maxLines={1} size={22}>
                    {title}
                  </M3eText>
                  <Box modifiers={[weight(1)]} />
                  {barActions}
                  {/* The close action wears a tinted circular chip (APP.M3E.001-R11). */}
                  <Surface
                    color={topChipColorsForMode(palette.mode).rose.container}
                    contentColor={topChipColorsForMode(palette.mode).rose.content}
                    shape={Shape.Circle({ radius: 1 })}
                    modifiers={[size(40, 40)]}
                  >
                    <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                      <M3eIconButton
                        icon="close"
                        label={closeLabel}
                        onClick={requestClose}
                        testID={`${testIDPrefix}-close`}
                        variant="standard"
                      />
                    </Box>
                  </Surface>
                </Row>
              </M3eTheme>
            </View>
            <View
              style={[
                styles.dragLayer,
                { right: barActions ? DRAG_ZONE_WITH_ACTIONS_INSET : DRAG_ZONE_END_INSET },
              ]}
              pointerEvents="box-none"
              testID={`${testIDPrefix}-drag-zone`}
            >
              <GestureDetector gesture={drag}>
                <View style={styles.dragSurface} />
              </GestureDetector>
            </View>
          </KeyboardAvoidingView>
          {overlay ? <View style={StyleSheet.absoluteFill}>{overlay}</View> : null}
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: { flex: 1 },
  overlay: { flex: 1 },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
  },
  content: { flex: 1 },
  grabber: {
    position: 'absolute',
    top: 8,
    left: '50%',
    marginLeft: -16,
    width: 32,
    height: 4,
    borderRadius: 2,
    zIndex: 2,
  },
  header: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    height: 56,
    zIndex: 2,
  },
  dragLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: DRAG_ZONE_HEIGHT,
    zIndex: 3,
  },
  dragSurface: { flex: 1 },
});
