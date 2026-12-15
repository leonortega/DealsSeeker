/**
 * APP.M3E.001: the Feed/Map switch on the Offers state frames.
 *
 * The approved state frames (`st_error`, `st_offline`,
 * `of_empty`, `of_no_position`, `st_reported`) draw no mode control of their
 * own, while OFFERS.MODE.SWITCH.001 keeps the two presentations reachable from
 * the Offers view in every state — except the filtered-empty (`of_no_results`)
 * state, which carries no mode control (OFFERS.MODE.SWITCH.001-R3). The switch
 * therefore follows the listed parts, at the first free band under the state's
 * own content (APP.M3E.001-R9), and this helper returns `null` for the
 * filtered-empty frame.
 */
import type { M3eFrameExtra } from './frame.android';
import { ModeSwitch } from './kit.android';

/** First free band under each state's content, in design dp. */
const STATE_SWITCH_Y: Record<string, number> = {
  of_no_position: 410,
  st_error: 410,
  st_offline: 410,
  of_empty: 490,
  st_reported: 501,
};

export interface OffersStateSwitchInput {
  frameId: string;
  /** Which presentation the frame is being drawn in. */
  presentation: 'feed' | 'map';
  t: (key: string) => string;
  onOpenFeed: () => void;
  onOpenMap: () => void;
}

export function offersStateSwitchExtra({
  frameId,
  presentation,
  t,
  onOpenFeed,
  onOpenMap,
}: OffersStateSwitchInput): M3eFrameExtra | null {
  // The filtered-empty state carries no mode control (OFFERS.MODE.SWITCH.001-R3).
  if (frameId === 'of_no_results') {
    return null;
  }
  return {
    id: `${frameId}:switch`,
    x: 16,
    y: STATE_SWITCH_Y[frameId] ?? 252,
    width: 380,
    height: 48,
    render: () => (
      <ModeSwitch
        feedLabel={t('offers.mode.feed')}
        mapLabel={t('offers.mode.map')}
        onSelect={(index) => {
          if (index === 0) {
            onOpenFeed();
            return;
          }
          onOpenMap();
        }}
        selected={presentation === 'map' ? 1 : 0}
        testIDPrefix={`m3e-${frameId}:switch`}
      />
    ),
  };
}
