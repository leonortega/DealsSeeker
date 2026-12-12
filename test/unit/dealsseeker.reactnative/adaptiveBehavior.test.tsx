import { render, screen } from '@testing-library/react-native';
import { NativeMapPreview } from '../../../src/DealsSeeker.ReactNative/src/components/NativeMapPreview';
import { LoginScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/LoginScreen';
import { resolveMotionPreferences } from '../../../src/DealsSeeker.ReactNative/src/utils/motion';

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    openSheet: jest.fn(),
    closeSheet: jest.fn(),
    api: { login: jest.fn() },
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      background: '#f4efe6',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      overlay: 'rgba(0,0,0,0.5)',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      shadow: 'rgba(0,0,0,0.1)',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    setSession: jest.fn(),
    showRegister: jest.fn(),
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useOfferImageUri', () => ({
  useOfferImageUri: jest.fn(() => null),
}));

describe('adaptive behavior (APP.ADAPTIVE.UX.002)', () => {
  it('uses the native map view instead of an embedded web page', async () => {
    await render(
      <NativeMapPreview
        businesses={[]}
        center={{ lat: 40.7, lng: -74 }}
        onSelectMarker={jest.fn()}
        radiusMeters={1500}
      />
    );

    expect(screen.getByTestId('native-map')).toBeTruthy();
    expect(screen.queryByTestId('map-webview')).toBeNull();
  });

  it('uses non-animated motion when the system requests reduced motion', () => {
    expect(resolveMotionPreferences(true)).toEqual({
      modalAnimation: 'fade',
      springEnabled: false,
      animatedScroll: false,
    });
    expect(resolveMotionPreferences(false)).toEqual({
      modalAnimation: 'slide',
      springEnabled: true,
      animatedScroll: true,
    });
  });

  it('keeps the auth link at the touch floor', async () => {
    const { m3eDesign, m3eDesignedHeight } = require('../../../src/DealsSeeker.ReactNative/src/m3e/frame.android');
    const frame = m3eDesign.frames.find((entry: { id: string }) => entry.id === 'ac_login');
    const group = m3eDesign.groups.find(
      (entry: { id: string; items: Array<{ id: string }> }) =>
        entry.id.startsWith('ac_login:') && entry.items.some((item) => item.id === 'ac_login:i8_0')
    );
    const item = group.items.find((entry: { id: string }) => entry.id === 'ac_login:i8_0');

    // The designed registration action is a full-width Material 3 text button,
    // so the frame gives it the 48dp touch floor rather than a text-sized row.
    expect(m3eDesignedHeight(item, frame)).toBeGreaterThanOrEqual(48);
    expect(item.size).toBeGreaterThanOrEqual(48);

    await render(<LoginScreen />);
    expect(screen.getByText('auth.createAccountLink')).toBeTruthy();
  });
});
