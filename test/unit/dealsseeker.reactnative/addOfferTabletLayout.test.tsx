import { fireEvent, render, screen } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

let mockViewport = { width: 412, height: 892 };

jest.spyOn(require('react-native'), 'useWindowDimensions').mockImplementation(() => ({
  ...mockViewport,
  scale: 2,
  fontScale: 1,
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      createOffer: jest.fn(),
      updateOffer: jest.fn(),
      getMyOfferDraft: jest.fn().mockResolvedValue(null),
      searchLocations: jest.fn(),
      reverseLocation: jest.fn(),
    },
    isPending: () => false,
    closeOverlay: jest.fn(),
    openTab: jest.fn(),
    overlayRoute: { name: 'add-offer' },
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

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

describe('Add Offer tablet composition (ADD.OFFER.TABLET.LAYOUT.001)', () => {
  beforeEach(() => {
    mockViewport = { width: 412, height: 892 };
  });

  it('keeps the phone composition on a phone viewport', async () => {
    await render(<AddOfferScreen />);

    expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy();
    await press('m3e-ad_step_photo:i7_1');
    expect(screen.getByTestId('m3e-ad_step_place')).toBeTruthy();
    expect(screen.queryByTestId('m3e-adp_add_tablet')).toBeNull();
  });

  it('uses the designed tablet place frame with the same controls once', async () => {
    mockViewport = { width: 1280, height: 800 };
    await render(<AddOfferScreen />);
    await press('m3e-ad_step_photo:i7_1');

    expect(screen.getByTestId('m3e-adp_add_tablet')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_step_place')).toBeNull();
    expect(screen.getByTestId('m3e-adp_add_tablet:i4_0')).toBeTruthy();
    expect(screen.getByText('add.locationUnavailable')).toBeTruthy();
    expect(screen.getAllByTestId('m3e-adp_add_tablet:i7_0')).toHaveLength(1);
    expect(screen.getAllByTestId('m3e-adp_add_tablet:i7_1')).toHaveLength(1);
    expect(screen.getByTestId('m3e-adp_add_tablet:i8_0')).toBeTruthy();
    expect(screen.getByTestId('m3e-adp_add_tablet:i8_1')).toBeTruthy();
  });

  it('keeps one bounded form column for the steps without a wide frame', async () => {
    mockViewport = { width: 1280, height: 800 };
    await render(<AddOfferScreen />);

    expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy();
    await press('m3e-ad_step_photo:i7_1');
    await press('m3e-adp_add_tablet:i8_1');

    expect(screen.getByTestId('m3e-ad_step_details')).toBeTruthy();
    expect(screen.getAllByTestId('m3e-add-description')).toHaveLength(1);
    expect(screen.getAllByTestId('m3e-ad_step_details:i12_1')).toHaveLength(1);
  });

  it('keeps the same validation and navigation rules in the tablet composition', async () => {
    mockViewport = { width: 1280, height: 800 };
    await render(<AddOfferScreen />);
    await press('m3e-ad_step_photo:i7_1');
    await press('m3e-adp_add_tablet:i8_1');

    await press('m3e-ad_step_details:i12_1');

    expect(screen.getByTestId('m3e-ad_add_validation')).toBeTruthy();
    expect(screen.getByText('add.missing.photo')).toBeTruthy();
    await press('m3e-ad_add_validation:i5_0');
    expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy();
  });
});
