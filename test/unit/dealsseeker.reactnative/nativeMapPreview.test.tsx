import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { radius } from '../../../src/DealsSeeker.ReactNative/src/theme';
import { NativeMapPreview } from '../../../src/DealsSeeker.ReactNative/src/components/NativeMapPreview';

/** The resolved app appearance the mock shell reports (APP.THEME.001-R25). */
let mockPaletteMode: 'light' | 'dark' = 'light';

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      card: '#fffdf8',
      danger: '#8d2f2f',
      mode: mockPaletteMode,
      success: '#2f6e46',
    },
  }),
}));

const businesses = [
  { businessId: 'b1', name: 'Cafe', location: { lat: 40.7, lng: -74 } },
  { businessId: 'b2', name: 'Shop', location: { lat: 40.71, lng: -74.01 } },
] as never;

const baseProps = {
  center: { lat: 40.7, lng: -74 },
  businesses,
  radiusMeters: 1000,
};

describe('NativeMapPreview', () => {
  beforeEach(() => {
    mockPaletteMode = 'light';
  });

  it('takes its interface style from the app appearance, never the system default (APP.THEME.001-R25)', async () => {
    await render(<NativeMapPreview {...baseProps} />);
    expect(screen.getByTestId('rn-map').props.userInterfaceStyle).toBe('light');
    expect(screen.getByTestId('rn-map').props.customMapStyle).toBeUndefined();
  });

  it('uses the branded dark style with the dark interface style in dark appearance (APP.THEME.001-R23/R25)', async () => {
    mockPaletteMode = 'dark';
    await render(<NativeMapPreview {...baseProps} />);

    expect(screen.getByTestId('rn-map').props.userInterfaceStyle).toBe('dark');
    expect(screen.getByTestId('rn-map').props.customMapStyle).toEqual(
      expect.arrayContaining([expect.objectContaining({ elementType: 'geometry' })])
    );
  });

  it('renders a native map rather than a web view', async () => {
    await render(<NativeMapPreview {...baseProps} />);

    expect(screen.getByTestId('native-map')).toBeTruthy();
    expect(screen.getByTestId('rn-map')).toBeTruthy();
  });

  it('uses a Material 3 type role for its text (APP.TYPOGRAPHY.001-R7)', () => {
    const source = require('fs').readFileSync(
      require('path').resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/components/NativeMapPreview.tsx'),
      'utf8'
    ) as string;
    expect(source).toMatch(/typeScale\.bodyMedium/);
    expect(source).toMatch(/palette\.ink/);
    expect(source).not.toMatch(/font(Size|Weight):/u);
  });

  it('clips the map surface to structural panel corners', async () => {
    await render(<NativeMapPreview {...baseProps} />);

    expect(StyleSheet.flatten(screen.getByTestId('native-map').props.style)).toMatchObject({
      borderRadius: radius.xl,
      overflow: 'hidden',
    });
  });

  it('shows business markers and coverage', async () => {
    await render(<NativeMapPreview {...baseProps} showCoverage showUserMarker />);

    expect(screen.getByTestId('native-map-marker-b1')).toBeTruthy();
    expect(screen.getByTestId('native-map-marker-b2')).toBeTruthy();
    expect(screen.getByTestId('native-map-user')).toBeTruthy();
    expect(screen.getByTestId('native-map-circle')).toBeTruthy();
    // The coverage ring must not hide the streets underneath.
    expect(screen.getByTestId('native-map-circle').props.fillColor).toBe('transparent');
  });

  it('keeps marker selection behavior', async () => {
    const onSelectMarker = jest.fn();
    await render(<NativeMapPreview {...baseProps} onSelectMarker={onSelectMarker} />);

    await fireEvent.press(screen.getByTestId('native-map-marker-b1'));

    expect(onSelectMarker).toHaveBeenCalledWith(businesses[0]);
  });

  it('sets the pin from a map tap', async () => {
    const onMapTap = jest.fn();
    await render(<NativeMapPreview {...baseProps} onMapTap={onMapTap} />);

    await fireEvent(screen.getByTestId('rn-map'), 'press', {
      nativeEvent: { coordinate: { latitude: 40.72, longitude: -74.02 } },
    });

    expect(onMapTap).toHaveBeenCalledWith({ lat: 40.72, lng: -74.02 });
  });

  it('renders the selected pin', async () => {
    await render(<NativeMapPreview {...baseProps} pin={{ lat: 40.73, lng: -74.03 }} />);

    expect(screen.getByTestId('native-map-pin')).toBeTruthy();
  });

  it('reports the final center when a drag ends', async () => {
    const onMapDragEnd = jest.fn();
    await render(<NativeMapPreview {...baseProps} interactive onMapDragEnd={onMapDragEnd} />);

    await fireEvent(screen.getByTestId('rn-map'), 'regionChangeComplete', {
      latitude: 40.74,
      longitude: -74.04,
    });

    expect(onMapDragEnd).toHaveBeenCalledWith({ lat: 40.74, lng: -74.04 });
  });
});
