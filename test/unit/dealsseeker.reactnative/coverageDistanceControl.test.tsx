import {
  COVERAGE_DISTANCE_OPTIONS,
  formatCoverageDistance,
} from '../../../src/DealsSeeker.ReactNative/src/components/CoverageDistanceControl';

describe('coverage distance formatting (OFFERS.FILTER.SIMPLIFICATION.001)', () => {
  it('offers the five radii in ascending order', () => {
    expect(COVERAGE_DISTANCE_OPTIONS).toEqual([500, 1000, 1500, 2500, 5000]);
  });

  it('names sub-kilometre coverage in metres', () => {
    expect(formatCoverageDistance(500)).toBe('500 m');
  });

  it('names whole kilometres without a decimal (OFFERS.SEARCH.001-R16)', () => {
    expect(formatCoverageDistance(1000)).toBe('1 km');
    expect(formatCoverageDistance(5000)).toBe('5 km');
  });

  it('names fractional kilometres in plain language instead of a bare number', () => {
    expect(formatCoverageDistance(1500)).toBe('1.5 km');
    expect(formatCoverageDistance(2500)).toBe('2.5 km');
  });
});
