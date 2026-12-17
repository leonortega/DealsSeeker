/**
 * APP.M3E.001: the Feed/Map switch on the Offers state frames.
 *
 * When no offers are shown the mode control is not presented at all
 * (OFFERS.MODE.SWITCH.001-R3): the empty, filtered-empty (`of_no_results`),
 * error, offline and no-position frames draw no switch. Only the reported
 * state (`st_reported`), which presents an offer, keeps the switch, following
 * the listed parts at the first free band under its content (APP.M3E.001-R9).
 */
import type { M3eFrameExtra } from './frame.android';
import { ModeSwitch } from './kit.android';

/** First free band under the reported state's content, in design dp. */
const STATE_SWITCH_Y: Record<string, number> = {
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
  // No offers are shown in any standing state except the reported-offer one:
  // without an offers view there is nothing to switch between (R3).
  if (frameId !== 'st_reported') {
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
