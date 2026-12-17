import fs from 'fs';
import path from 'path';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';
import { keyboardAvoidanceBehavior } from '../../../src/DealsSeeker.ReactNative/src/utils/layout';

let mockOverlayRoute: { name: string; offerId?: string } | null = { name: 'add-offer' };
const mockGetMyOfferDraft = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      createOffer: jest.fn(),
      updateOffer: jest.fn(),
      getMyOfferDraft: mockGetMyOfferDraft,
      searchLocations: jest.fn(),
      reverseLocation: jest.fn(),
    },
    isPending: () => false,
    closeOverlay: jest.fn(),
    openTab: jest.fn(),
    overlayRoute: mockOverlayRoute,
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      accentText: '#8a5a00',
      background: '#fbf6ec',
      border: '#d7c9b5',
      card: '#fffdf9',
      danger: '#a33a32',
      ink: '#1d3126',
      inkMuted: '#5b6b5e',
      inverseOnSurface: '#ffede7',
      inverseSurface: '#392e2b',
      mode: 'light',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      success: '#2e7d52',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    t: (key: string) => key,
  }),
}));

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

describe('Add Offer keyboard-safe layout (ADD.OFFER.KEYBOARD.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOverlayRoute = { name: 'add-offer' };
    mockGetMyOfferDraft.mockResolvedValue(null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('relies on the platform window resize the app declares', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/app.json'),
        'utf8'
      )
    ) as { expo: { android?: { softwareKeyboardLayoutMode?: string } } };

    expect(appConfig.expo.android?.softwareKeyboardLayoutMode).toBe('resize');
  });

  it('maps each platform to its keyboard-avoidance behavior', () => {
    expect(keyboardAvoidanceBehavior('ios')).toBe('padding');
    expect(keyboardAvoidanceBehavior('android')).toBe('height');
    expect(keyboardAvoidanceBehavior('web')).toBe('height');
    expect(keyboardAvoidanceBehavior(Platform.OS)).toBe(Platform.OS === 'ios' ? 'padding' : 'height');
  });

  it('keeps the form on the native window resize instead of a JS keyboard wrapper', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen.tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/KeyboardAvoidingView/u);
    expect(source).not.toMatch(/useSafeAreaInsets/u);
  });

  it('draws the editable fields on the designed step', async () => {
    await render(<AddOfferScreen />);

    await screen.findByText('add.currentLocationUnavailable');
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_1'));

    expect(screen.getByTestId('m3e-ad_step_place:i4_0')).toBeTruthy();
  });

  it('keeps the designed steps reachable in edit mode', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({
      description: ' prefilled ',
      tags: ['coffee'],
      images: [],
      location: null,
    });

    await render(<AddOfferScreen />);

    await screen.findByTestId('m3e-ad_step_photo');
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_1'));

    expect(screen.getByTestId('m3e-ad_step_place')).toBeTruthy();
  });
});
