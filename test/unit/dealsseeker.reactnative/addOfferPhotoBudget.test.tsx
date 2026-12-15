import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

const mockLaunchCameraAsync = jest.fn();
const mockLaunchImageLibraryAsync = jest.fn();

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: (...args: unknown[]) => mockLaunchCameraAsync(...args),
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchImageLibraryAsync(...args),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: { createOffer: jest.fn(), updateOffer: jest.fn(), getMyOfferDraft: jest.fn().mockResolvedValue(null) },
    isPending: () => false,
    closeOverlay: jest.fn(),
    openTab: jest.fn(),
    overlayRoute: { name: 'add-offer' },
    palette: {
      accent: '#ce4719',
      accentMuted: '#fbe6df',
      accentText: '#8a5a00',
      background: '#fbf6ec',
      border: '#8b857e',
      card: '#ffffff',
      danger: '#b42318',
      ink: '#18181b',
      inkMuted: '#52525b',
      inverseOnSurface: '#ffede7',
      inverseSurface: '#392e2b',
      mode: 'light',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      panel: '#ffffff',
      panelAlt: '#e7f7f1',
      success: '#2e7d52',
    },
    preferences: { language: 'en', navigationMode: 'pedestrian' },
    t: (key: string) => key,
  }),
}));

describe('Add Offer photo budget (ADD.OFFER.IMAGE.SIZE.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLaunchCameraAsync.mockResolvedValue({ canceled: true, assets: [] });
    mockLaunchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: [] });
  });

  it('requests reduced quality when capturing', async () => {
    await render(<AddOfferScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i5_0'));

    await waitFor(() => expect(mockLaunchCameraAsync).toHaveBeenCalled());
    expect(mockLaunchCameraAsync).toHaveBeenCalledWith(expect.objectContaining({ quality: 0.5 }));
  });

  it('requests reduced quality and only the remaining slots from the gallery', async () => {
    await render(<AddOfferScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));

    await waitFor(() => expect(mockLaunchImageLibraryAsync).toHaveBeenCalled());
    expect(mockLaunchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ quality: 0.5, selectionLimit: 4 })
    );
  });

  it('keeps photo entry reachable once a photo is attached (ADD.OFFER.IMAGE.001-R1)', async () => {
    mockLaunchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ base64: 'AAA', uri: 'file://photo.jpg', mimeType: 'image/jpeg' }],
    });

    await render(<AddOfferScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));
    await screen.findByTestId('m3e-add-photo-preview');
    expect(screen.queryByTestId('m3e-ad_step_photo:i5_0')).toBeNull();
    expect(screen.getByText('add.addMorePhotos')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));

    await waitFor(() => expect(mockLaunchImageLibraryAsync).toHaveBeenCalledTimes(2));
    expect(mockLaunchImageLibraryAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ selectionLimit: 3 })
    );
  });

  it('offers the camera only on the empty photo step', async () => {
    mockLaunchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ base64: 'AAA', uri: 'file://photo.jpg', mimeType: 'image/jpeg' }],
    });

    await render(<AddOfferScreen />);
    expect(screen.getByTestId('m3e-ad_step_photo:i5_0')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));
    await screen.findByTestId('m3e-add-photo-preview');

    expect(screen.queryByTestId('m3e-ad_step_photo:i5_0')).toBeNull();
    expect(mockLaunchCameraAsync).not.toHaveBeenCalled();
  });

  it('states the photo limit at the cap and asks for no more photos', async () => {
    mockLaunchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [
        { base64: 'AAA', uri: 'file://a.jpg', mimeType: 'image/jpeg' },
        { base64: 'BBB', uri: 'file://b.jpg', mimeType: 'image/jpeg' },
        { base64: 'CCC', uri: 'file://c.jpg', mimeType: 'image/jpeg' },
        { base64: 'DDD', uri: 'file://d.jpg', mimeType: 'image/jpeg' },
      ],
    });

    await render(<AddOfferScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));
    await screen.findByTestId('m3e-add-photo-grid');

    expect(await screen.findByText('add.maxPhotos')).toBeTruthy();
    expect(screen.queryByTestId('m3e-add-photo-add')).toBeNull();
    expect(screen.queryByTestId('m3e-ad_step_photo:i6_0')).toBeNull();
    expect(mockLaunchImageLibraryAsync).toHaveBeenCalledTimes(1);
  });
});
