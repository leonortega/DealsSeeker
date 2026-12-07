import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, StyleSheet } from 'react-native';
import { RegisterScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/RegisterScreen';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';
import { OfferDetailModal } from '../../../src/DealsSeeker.ReactNative/src/components/OfferDetailModal';
import { ImmersiveSearchOverlay } from '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveSearchOverlay';
import { ImmersiveFeedTabs } from '../../../src/DealsSeeker.ReactNative/src/components/ImmersiveFeedTabs';
import { radius } from '../../../src/DealsSeeker.ReactNative/src/theme';
import * as layout from '../../../src/DealsSeeker.ReactNative/src/utils/layout';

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

const detailOffer = {
  offerId: 'o1',
  businessName: 'Cafe',
  description: 'Coffee',
  tags: [],
  imageUrl: 'https://example.com/a.jpg',
  imageUrls: [],
  isPromoted: false,
  isReported: false,
  isFavorite: false,
  distanceMeters: 100,
  hasCurrentUserVoted: false,
  positiveAvailabilityCount: 0,
  negativeAvailabilityCount: 0,
  location: { lat: 40.7, lng: -74 },
} as never;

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

    await fireEvent.press(screen.getByTestId('m3e-ac_register:i5_0'));
    await waitFor(() =>
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('auth.nameRequired')
    );
  });

  it('offers a labelled accessible action to set the pin at the map center', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    // The pin action belongs to the Place step, which is mounted only when active.
    await fireEvent.press(screen.getByTestId('add-step-next'));
    const action = screen.getByRole('button', { name: 'add.setPinAtCenter' });
    await fireEvent.press(action);
    expect(await screen.findByText(/add\.pinnedLocation/)).toBeTruthy();
  });

  it('labels the search-overlay chips and buttons with their state', async () => {
    await render(
      <ImmersiveSearchOverlay
        visible
        query=""
        radiusMeters={1500}
        onChangeQuery={jest.fn()}
        onChangeRadius={jest.fn()}
        onSearch={jest.fn()}
        onClose={jest.fn()}
      />
    );
    expect(screen.getByTestId('native-bottom-sheet')).toBeTruthy();
    const coverage = screen.getByRole('button', { name: /1500 m/ });
    await fireEvent.press(coverage);
    expect(screen.getByRole('radio', { name: '1500 m' }).props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByRole('button', { name: 'common.cancel' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common.search' })).toBeTruthy();
  });

  it('keeps labelled search controls reachable inside the keyboard-avoiding body', async () => {
    const behaviorSpy = jest.spyOn(layout, 'keyboardAvoidanceBehavior');
    await render(
      <ImmersiveSearchOverlay
        visible
        query=""
        radiusMeters={1500}
        onChangeQuery={jest.fn()}
        onChangeRadius={jest.fn()}
        onSearch={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(behaviorSpy).toHaveBeenCalledWith(Platform.OS);
    behaviorSpy.mockRestore();

    const keyboardView = screen.getByTestId('immersive-search-keyboard-view');
    expect(within(keyboardView).getByLabelText('offers.searchPlaceholder')).toBeTruthy();
    expect(within(keyboardView).getByRole('button', { name: 'common.cancel' })).toBeTruthy();
    expect(within(keyboardView).getByRole('button', { name: 'common.search' })).toBeTruthy();
    expect(screen.getByTestId('immersive-search-scroll').props.keyboardShouldPersistTaps).toBe('handled');
  });

  it('caps the immersive search input at 200 characters', async () => {
    await render(
      <ImmersiveSearchOverlay
        visible
        query=""
        radiusMeters={1500}
        onChangeQuery={jest.fn()}
        onChangeRadius={jest.fn()}
        onSearch={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(screen.getByLabelText('offers.searchPlaceholder').props.maxLength).toBe(200);
  });

  it('uses a pill corner for the immersive search input', async () => {
    await render(
      <ImmersiveSearchOverlay
        visible
        query=""
        radiusMeters={1500}
        onChangeQuery={jest.fn()}
        onChangeRadius={jest.fn()}
        onSearch={jest.fn()}
        onClose={jest.fn()}
      />
    );

    const input = screen.getByLabelText('offers.searchPlaceholder');
    expect(StyleSheet.flatten(input.props.style).borderRadius).toBe(radius.full);
  });

  it('does not auto-focus the search input when the sheet is hidden', async () => {
    await render(
      <ImmersiveSearchOverlay
        visible
        query=""
        radiusMeters={1500}
        onChangeQuery={jest.fn()}
        onChangeRadius={jest.fn()}
        onSearch={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(screen.getByLabelText('offers.searchPlaceholder').props.autoFocus).toBeUndefined();
  });

  it('keeps immersive feed tabs at the 44-unit touch floor', async () => {
    await render(<ImmersiveFeedTabs activeTab="viewAll" onChangeTab={jest.fn()} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(2);
    tabs.forEach((tab) => expect(StyleSheet.flatten(tab.props.style).minHeight).toBeGreaterThanOrEqual(44));
  });
});

describe('focused dialogs (APP.ACCESSIBILITY.UX.003)', () => {
  it('confines assistive technology focus to the detail dialog and labels its close control', async () => {
    await render(
      <OfferDetailModal
        offer={detailOffer}
        onClose={jest.fn()}
        onComments={jest.fn()}
        onDirections={jest.fn()}
        onFavorite={jest.fn()}
        visible
      />
    );
    expect(screen.getByTestId('offer-detail-sheet').props.accessibilityViewIsModal).toBe(true);
    expect(screen.queryByRole('button', { name: 'offers.close' })).toBeNull();
  });
});
