/**
 * APP.M3E.001 `adp_*` (D1–D3 · Adaptive) frame selection.
 *
 * The three frames are presentation variants for a short landscape viewport and
 * for a wide (tablet) viewport. The designed navigation rail belongs to the app's
 * own shell chrome, which this app provides with its native footer, so the rail
 * part is not drawn and the content keeps its bounded column
 * (APP.PLATFORM.CHROME.001, APP.ADAPTIVE.UX.001).
 */

export interface AdaptiveViewport {
  width: number;
  height: number;
}

export type OffersAdaptiveFrame = 'adp_landscape' | 'adp_tablet';
export type AddOfferAdaptiveFrame = 'adp_add_tablet';

/** Expanded widths get the tablet presentation, short landscape the landscape one. */
export const ADAPTIVE_TABLET_MIN_WIDTH = 840;
export const ADAPTIVE_TABLET_MIN_HEIGHT = 600;
export const ADAPTIVE_SHORT_VIEWPORT_HEIGHT = 500;

/** The designed rail band; the content column starts after it. */
export const ADAPTIVE_RAIL_WIDTH = 220;

export function resolveOffersAdaptiveFrame(viewport: AdaptiveViewport): OffersAdaptiveFrame | null {
  if (viewport.width >= ADAPTIVE_TABLET_MIN_WIDTH && viewport.height >= ADAPTIVE_TABLET_MIN_HEIGHT) {
    return 'adp_tablet';
  }
  if (viewport.width > viewport.height && viewport.height < ADAPTIVE_SHORT_VIEWPORT_HEIGHT) {
    return 'adp_landscape';
  }
  return null;
}

export function resolveAddOfferAdaptiveFrame(
  viewport: AdaptiveViewport & { step: 'photo' | 'place' | 'details' }
): AddOfferAdaptiveFrame | null {
  // Only the place step has a designed tablet presentation.
  if (
    viewport.step !== 'place' ||
    viewport.width < ADAPTIVE_TABLET_MIN_WIDTH ||
    viewport.height < ADAPTIVE_TABLET_MIN_HEIGHT
  ) {
    return null;
  }
  return 'adp_add_tablet';
}
