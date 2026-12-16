import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { typeScale } from '../../../src/DealsSeeker.ReactNative/src/theme';
import { LoadingOverlay } from '../../../src/DealsSeeker.ReactNative/src/components/LoadingOverlay';
import { SplashScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/SplashScreen';

let mockLoadingCount = 0;

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    activeTab: 'offers',
    loadingCount: mockLoadingCount,
    overlayRoute: null,
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      background: '#f4efe6',
      backgroundRaised: '#efe5d8',
      border: '#d7c9b5',
      card: '#fffdf8',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      overlay: 'rgba(22, 30, 28, 0.52)',
      panel: '#fff9f0',
    },
    t: (key: string) => key,
  }),
}));

describe('LoadingOverlay', () => {
  it('renders nothing when no operation is pending', async () => {
    mockLoadingCount = 0;
    await render(<LoadingOverlay />);
    expect(screen.queryByText('app.loading')).toBeNull();
  });

  it('shows the loading message while an operation is pending', async () => {
    mockLoadingCount = 1;
    await render(<LoadingOverlay />);
    expect(screen.getByText('app.loading')).toBeTruthy();
  });

  it('shows the contained morphing loading indicator while an operation is pending', async () => {
    mockLoadingCount = 1;
    await render(<LoadingOverlay />);
    const indicator = screen.getByTestId('loading-indicator');
    expect(indicator.props.composeComponentName).toBe('ContainedLoadingIndicator');
    expect(indicator.props.composeModifiers).toContainEqual({ type: 'size', args: [48, 96] });
  });

  it('renders the pending message on the Material type scale, with no hand-picked typography', async () => {
    mockLoadingCount = 1;
    await render(<LoadingOverlay />);

    expect(screen.getByText('app.loading')).toBeTruthy();
    expect(screen.getByTestId('loading-indicator')).toBeTruthy();

    const source = fs.readFileSync(
      path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/components/LoadingOverlay.tsx'),
      'utf8'
    );
    expect(source).not.toMatch(/fontSize\s*:/);
    expect(source).not.toMatch(/fontWeight\s*:/);
    expect(source).not.toMatch(/'#/);
  });
});

describe('SplashScreen', () => {
  it('shows only the stacked lockup with no text lines', async () => {
    await render(<SplashScreen />);
    expect(screen.getByTestId('brand-mark')).toBeTruthy();
    expect(screen.queryByTestId('splash-icon')).toBeNull();
    expect(screen.getByLabelText('app.title')).toBeTruthy();
    expect(screen.queryByText('app.title')).toBeNull();
    expect(screen.queryByText('app.subtitle')).toBeNull();
    expect(screen.queryByText('splash.cta')).toBeNull();
  });
});
