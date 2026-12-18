/**
 * The Offers refresh gesture: press and hold, then pull down.
 *
 * `activateAfterLongPress` keeps it from stealing a plain swipe (the feed's
 * offer/photo pages) or a scroll (the map's offer band): those start moving
 * before the hold elapses and the refresh pan then fails. A held press that
 * drags down past the threshold refreshes the result set in both Offers
 * presentations (APP.SHELL.001-R46).
 */
import { Gesture } from 'react-native-gesture-handler';

/** How long the finger rests before the pull becomes a refresh. */
export const REFRESH_HOLD_MS = 250;
/** How far the held finger travels down before releasing refreshes. */
export const REFRESH_DISTANCE = 120;

export function createOfferRefreshGesture(onRefresh: () => void) {
  return Gesture.Pan()
    .activateAfterLongPress(REFRESH_HOLD_MS)
    .runOnJS(true)
    .onEnd((event) => {
      if (event.translationY > REFRESH_DISTANCE) {
        onRefresh();
      }
    });
}
