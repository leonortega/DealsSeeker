import { formatDistanceMeters } from '../utils/format';

export const COVERAGE_DISTANCE_OPTIONS = [500, 1000, 1500, 2500, 5000];

/** Plain-language coverage used by the Offers summary chip (OFFERS.FILTER.SIMPLIFICATION.001-R4). */
export function formatCoverageDistance(radiusMeters: number) {
  if (radiusMeters < 1000) {
    return formatDistanceMeters(radiusMeters);
  }
  const kilometers = radiusMeters / 1000;
  return `${Number.isInteger(kilometers) ? kilometers : kilometers.toFixed(1)} km`;
}
