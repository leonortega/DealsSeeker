import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import * as Location from 'expo-location';
import { RegisterScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/RegisterScreen';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

const mockRegisterUser = jest.fn();
const mockLogin = jest.fn();
const mockReverseLocation = jest.fn();
const mockCreateOffer = jest.fn();
const mockSetSession = jest.fn();
const mockShowLogin = jest.fn();
const mockCloseOverlay = jest.fn();
const mockOpenTab = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    openSheet: jest.fn(),
    closeSheet: jest.fn(),
    api: {
      registerUser: mockRegisterUser,
      login: mockLogin,
      reverseLocation: mockReverseLocation,
      createOffer: mockCreateOffer,
      getMyOfferDraft: jest.fn().mockResolvedValue(null),
    },
    closeOverlay: mockCloseOverlay,
    openTab: mockOpenTab,
    overlayRoute: { name: 'add-offer' },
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
    setSession: mockSetSession,
    showLogin: mockShowLogin,
    t: (key: string) => key,
  }),
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useOfferImageUri', () => ({
  useOfferImageUri: jest.fn(() => null),
}));

describe('accessible contribution and auth surfaces (APP.ACCESSIBILITY.UX.002)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockReverseLocation.mockResolvedValue(null);
    mockRegisterUser.mockResolvedValue({ success: true });
    mockLogin.mockResolvedValue({ accessToken: 'tok' });
  });

  it('labels every registration input and announces validation errors', async () => {
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    await render(<RegisterScreen />);

    expect(within(screen.getByTestId('register-name')).getByText('auth.displayName')).toBeTruthy();
    expect(within(screen.getByTestId('register-email')).getByText('auth.email')).toBeTruthy();
    expect(within(screen.getByTestId('register-password')).getByText('auth.password')).toBeTruthy();
    expect(screen.getByTestId('register-login')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-ac_register:i4_0'));
    await waitFor(() =>
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('auth.nameRequired')
    );
  });

  it('offers a labelled accessible action to set the location from the current position', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');

    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue({
      coords: { latitude: 3, longitude: 4 },
    });
    mockReverseLocation.mockResolvedValue({ label: 'Pinned Street' });
    // The location action belongs to the Place step, which is mounted only when active.
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_1'));
    await fireEvent.press(screen.getByTestId('m3e-ad_step_place:i6_0'));
    expect(await screen.findByText('Pinned Street')).toBeTruthy();
  });
});
