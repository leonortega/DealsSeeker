import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

let mockLanguage = 'en';
const mockLaunchImageLibraryAsync = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => {
  const { translate } = jest.requireActual('../../../src/DealsSeeker.ReactNative/src/utils/translations');
  return {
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
      preferences: { language: mockLanguage, navigationMode: 'pedestrian' },
      t: (key: string) => translate(mockLanguage, key),
    }),
  };
});

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchImageLibraryAsync(...args),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

async function addPhoto() {
  mockLaunchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [{ base64: 'AAA', uri: 'file://photo.jpg', mimeType: 'image/jpeg' }],
  });
  await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));
  await screen.findByTestId('m3e-add-photo-preview');
}

async function goToDetails() {
  await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_1'));
  await fireEvent.press(screen.getByTestId('m3e-ad_step_place:i8_1'));
}

describe('Add Offer control labels (ADD.OFFER.ICONOGRAPHY.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLanguage = 'en';
  });

  it('shows a plain-language label in the empty image area', async () => {
    await render(<AddOfferScreen />);

    expect(screen.getByText('No photo selected')).toBeTruthy();
    expect(screen.queryByText('📷')).toBeNull();
  });

  it('labels reorder controls with the action they perform', async () => {
    await render(<AddOfferScreen />);
    await addPhoto();
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));
    await screen.findByTestId('m3e-add-photo-tile-1');

    const tile = screen.getByTestId('m3e-add-photo-tile-0');
    expect(tile.props.accessibilityActions).toEqual(
      expect.arrayContaining([
        { name: 'moveForward', label: 'Move right' },
        { name: 'moveBackward', label: 'Move left' },
      ])
    );
    expect(screen.getByTestId('m3e-add-remove-photo-0').props.accessibilityLabel).toBe('Remove photo');
    expect(screen.queryByText('←')).toBeNull();
    expect(screen.queryByText('→')).toBeNull();
  });

  it('renders tag chips without a trailing removal glyph', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee ');
    await screen.findByTestId('m3e-add-tag-coffee');

    expect(within(screen.getByTestId('m3e-add-tag-coffee')).getByText('coffee')).toBeTruthy();
    expect(screen.queryByText(/×/u)).toBeNull();
  });

  it('shows the labels in Spanish when the active language is Spanish', async () => {
    mockLanguage = 'es';
    await render(<AddOfferScreen />);

    expect(screen.getByText('Sin foto seleccionada')).toBeTruthy();
  });
});
