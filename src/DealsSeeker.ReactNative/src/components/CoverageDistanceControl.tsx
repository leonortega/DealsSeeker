import { formatDistanceMeters } from '../utils/format';

export const COVERAGE_DISTANCE_OPTIONS = [500, 1000, 1500, 2500, 5000];

/** The default coverage radius the Offers views start from. */
export const DEFAULT_COVERAGE_DISTANCE_METERS = 1500;

/** The maximum coverage radius, toggled inline from the Offers filter row. */
export const MAX_COVERAGE_DISTANCE_METERS =
  COVERAGE_DISTANCE_OPTIONS[COVERAGE_DISTANCE_OPTIONS.length - 1];

/** Plain-language coverage used by the Offers summary chip (OFFERS.FILTER.SIMPLIFICATION.001-R4). */
export function formatCoverageDistance(radiusMeters: number) {
  if (radiusMeters < 1000) {
    return formatDistanceMeters(radiusMeters);
  }
  const kilometers = radiusMeters / 1000;
  return `${Number.isInteger(kilometers) ? kilometers : kilometers.toFixed(1)} km`;
}
