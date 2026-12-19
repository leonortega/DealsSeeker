/**
 * The Offers refresh gesture: press and hold, then pull down.
 *
 * `activateAfterLongPress` keeps it from stealing a plain swipe (the feed's
 * offer/photo pages) or a scroll (the map's offer band): those start moving
 * before the hold elapses and the refresh pan then fails. A held press that
 * drags down past the threshold refreshes the result set in both Offers
 * presentations (APP.SHELL.001-R46).
 *
 * While the pull runs, the presented surface stretches elastically behind the
 * shared stretch value (APP.SHELL.001-R48): it travels less than the finger,
 * with resistance that grows the further the pull goes, and springs back to
 * rest on release. Stretch updates stay on the UI thread; only the refresh
 * itself is scheduled back to JS, once, on release past the threshold.
 */
import type { ViewStyle } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { runOnJS, withSpring, type SharedValue } from 'react-native-reanimated';
import { motion } from '../theme';

/** How long the finger rests before the pull becomes a refresh. */
export const REFRESH_HOLD_MS = 250;
/** How far the held finger travels down before releasing refreshes. */
export const REFRESH_DISTANCE = 120;
/** The most the surface ever stretches, however far the finger travels. */
export const REFRESH_STRETCH_MAX = 96;

/**
 * The elastic stretch for a pull of `translationY` px: it starts by following
 * the finger almost 1:1, then resists more and more, approaching the cap
 * asymptotically — the surface feels like it is being pulled like gum.
 */
export function refreshStretchFor(translationY: number): number {
  'worklet';
  if (translationY <= 0) {
    return 0;
  }
  return REFRESH_STRETCH_MAX * (1 - Math.exp(-translationY / REFRESH_STRETCH_MAX));
}

/**
 * The guaranteed pull zone: a transparent strip across the top-middle of the
 * presented surface, below the header controls (APP.SHELL.001-R48). Areas the
 * surface itself handles — the feed's text overlay, the map's own pan, the
 * offer cards' scroll — never reach the surface-level gesture, so this zone
 * overlays them at the top-middle, where a pull-down naturally starts, and
 * takes the held pull first. A quick swipe still fails the held pan and
 * belongs to the surface beneath.
 */
export function refreshZoneStyle(viewport: { width: number; height: number }): ViewStyle {
  return {
    position: 'absolute',
    top: viewport.height * 0.24,
    left: viewport.width * 0.3,
    width: viewport.width * 0.4,
    height: viewport.height * 0.16,
  };
}

export function createOfferRefreshGesture(onRefresh: () => void, stretch?: SharedValue<number>) {
  return Gesture.Pan()
    .activateAfterLongPress(REFRESH_HOLD_MS)
    .onUpdate((event) => {
      if (stretch) {
        stretch.value = refreshStretchFor(event.translationY);
      }
    })
    .onEnd((event) => {
      if (event.translationY > REFRESH_DISTANCE) {
        runOnJS(onRefresh)();
      }
    })
    // Released, failed or cancelled: the surface always springs back to rest.
    .onFinalize(() => {
      if (stretch) {
        stretch.value = withSpring(0, motion.spring.expressive);
      }
    });
}
