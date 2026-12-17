import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

let mockOverlayRoute: { name: string; offerId?: string } | null = { name: 'add-offer' };
let mockIsPending = false;
const mockCloseOverlay = jest.fn();
const mockOpenTab = jest.fn();
const mockCreateOffer = jest.fn();
const mockUpdateOffer = jest.fn();
const mockDeleteOffer = jest.fn();
const mockGetMyOfferDraft = jest.fn();
const mockSearchLocations = jest.fn();
const mockLaunchImageLibraryAsync = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      createOffer: mockCreateOffer,
      updateOffer: mockUpdateOffer,
      deleteOffer: mockDeleteOffer,
      getMyOfferDraft: mockGetMyOfferDraft,
      searchLocations: mockSearchLocations,
      reverseLocation: jest.fn(),
    },
    isPending: () => mockIsPending,
    closeOverlay: mockCloseOverlay,
    openTab: mockOpenTab,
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
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchImageLibraryAsync(...args),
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

async function goToPlace() {
  await press('m3e-ad_step_photo:i7_1');
}

async function goToDetails() {
  await goToPlace();
  await press('m3e-ad_step_place:i8_1');
}

async function fillValidDraft() {
  mockLaunchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [
      {
        base64: 'AAA',
        uri: 'file://photo.jpg',
        mimeType: 'image/jpeg',
        fileSize: 10,
        width: 10,
        height: 10,
        fileName: 'photo.jpg',
      },
    ],
  });
  await press('m3e-ad_step_photo:i6_0');
  await screen.findByTestId('m3e-add-photo-preview');
  await press('m3e-ad_step_photo:i7_1');
  mockSearchLocations.mockResolvedValue([{ label: 'Main Street', position: { lat: 1, lng: 2 } }]);
  mockIsPending = false;
  await fireEvent(screen.getByTestId('m3e-ad_step_place:i4_0'), 'valueChange', 'main');
  await waitFor(() => expect(mockSearchLocations).toHaveBeenCalled());
  await screen.findByText('Main Street');
  await press('m3e-add-result-Main Street');
  await press('m3e-ad_step_place:i8_1');
  await fireEvent(screen.getByTestId('m3e-add-title-input'), 'valueChange', 'Fresh coffee');
  await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee ');
}

describe('Add Offer lifecycle on the designed frames', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOverlayRoute = { name: 'add-offer' };
    mockIsPending = false;
    mockCreateOffer.mockResolvedValue({ success: true });
    mockUpdateOffer.mockResolvedValue({ success: true });
    mockDeleteOffer.mockResolvedValue({ success: true });
    mockGetMyOfferDraft.mockResolvedValue(null);
    mockSearchLocations.mockResolvedValue([]);
  });

  it('shows a recoverable error, blocks submit, and retries when the edit draft fails to load', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockRejectedValue(new Error('boom'));

    await render(<AddOfferScreen />);

    expect(await screen.findByText('add.loadFailed')).toBeTruthy();
    expect(screen.getByTestId('m3e-ad_edit')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_step_details:i20_1')).toBeNull();

    await press('m3e-ad_edit:i10_1');
    await waitFor(() => expect(mockGetMyOfferDraft).toHaveBeenCalledTimes(2));
  });

  it('shows a searching indicator while a location lookup is in flight', async () => {
    mockSearchLocations.mockReturnValue(new Promise(() => undefined));
    mockIsPending = true;

    await render(<AddOfferScreen />);
    await goToPlace();
    await fireEvent(screen.getByTestId('m3e-ad_step_place:i4_0'), 'valueChange', 'main');
    await waitFor(() => expect(mockSearchLocations).toHaveBeenCalled());

    expect(await screen.findByTestId('m3e-add-searching')).toBeTruthy();
  });

  it('shows a no-results message when a lookup returns nothing', async () => {
    await render(<AddOfferScreen />);
    await goToPlace();
    await fireEvent(screen.getByTestId('m3e-ad_step_place:i4_0'), 'valueChange', 'main');

    expect(await screen.findByText('add.noLocationResults', {}, { timeout: 2000 })).toBeTruthy();
  });

  it('shows a retry on lookup failure and keeps the selected location', async () => {
    mockSearchLocations.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);

    await render(<AddOfferScreen />);
    await goToPlace();
    await fireEvent(screen.getByTestId('m3e-ad_step_place:i4_0'), 'valueChange', 'main');

    expect(await screen.findByText('add.locationSearchFailed', {}, { timeout: 2000 })).toBeTruthy();
    await press('m3e-add-search-retry');
    await waitFor(() => expect(mockSearchLocations).toHaveBeenCalledTimes(2));
  });

  it('exposes an operable Use my location action when no location stands', async () => {
    await render(<AddOfferScreen />);
    await goToPlace();
    await screen.findByText('add.locationUnavailable');

    expect(screen.getByTestId('m3e-ad_step_place:i6_0').props.enabled).not.toBe(false);
    await press('m3e-ad_step_place:i6_0');
    expect(await screen.findByText('add.currentLocationUnavailable')).toBeTruthy();
  });

  it('closes an empty draft without a confirmation step', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');

    await press('m3e-ad_step_photo:i7_0');

    expect(screen.queryByTestId('m3e-add-discard:confirm')).toBeNull();
    expect(mockCloseOverlay).toHaveBeenCalledTimes(1);
  });

  it('confirms before discarding a draft with content and keeps it when declined', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee');

    await press('m3e-ad_step_details:i20_0');
    await press('m3e-ad_step_place:i8_0');
    await press('m3e-ad_step_photo:i7_0');
    expect(await screen.findByText('add.discardTitle')).toBeTruthy();

    await press('m3e-add-discard:dismiss');
    expect(mockCloseOverlay).not.toHaveBeenCalled();
    await goToDetails();
    expect(screen.getByText('12 / 500')).toBeTruthy();

    await press('m3e-ad_step_details:i20_0');
    await press('m3e-ad_step_place:i8_0');
    await press('m3e-ad_step_photo:i7_0');
    expect(await screen.findByTestId('m3e-add-discard:confirm')).toBeTruthy();
    await press('m3e-add-discard:confirm');
    expect(mockCloseOverlay).toHaveBeenCalledTimes(1);
  });

  it('shows the selected group with its removal hint once a tag is selected', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee ');
    await screen.findByTestId('m3e-add-tag-coffee');

    expect(screen.getByText('add.tagsSelectedHint')).toBeTruthy();
    expect(screen.getByText('add.tagsSelectedTitle')).toBeTruthy();
  });

  it('holds a success confirmation until an explicit completion control (ADD.OFFER.UX.001-R5)', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    await fillValidDraft();

    await press('m3e-ad_step_details:i20_1');
    const confirmation = await screen.findByText('add.created');
    expect(confirmation).toBeTruthy();
    expect(screen.getByTestId('m3e-ad_created')).toBeTruthy();
    expect(screen.getByTestId('ad_created:completion')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_created:i2_0')).toBeNull();
    expect(mockCloseOverlay).not.toHaveBeenCalled();

    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(mockCloseOverlay).not.toHaveBeenCalled();
    expect(screen.getByText('add.created')).toBeTruthy();

    await press('m3e-ad_created:i4_0');
    expect(mockCloseOverlay).toHaveBeenCalledTimes(1);
    expect(mockOpenTab).toHaveBeenCalledWith('offers');
  });

  it('undoes a creation by deleting the created offer (ADD.OFFER.LAYOUT.001-R21)', async () => {
    mockCreateOffer.mockResolvedValue({ offerId: 'o-new' });

    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    await fillValidDraft();

    await press('m3e-ad_step_details:i20_1');
    expect(await screen.findByText('add.created')).toBeTruthy();

    await press('m3e-add-status:action');

    await waitFor(() => expect(mockDeleteOffer).toHaveBeenCalledWith('o-new'));
    expect(await screen.findByText('add.createdUndone')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_created')).toBeNull();
  });

  it('undoes an update by resubmitting the previous values (ADD.OFFER.LAYOUT.001-R22)', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({
      title: 'Old title',
      description: 'old description',
      tags: ['coffee'],
      images: [
        {
          source: 'remote',
          mimeType: 'image/jpeg',
          sizeBytes: 10,
          order: 0,
          dataUrl: 'https://example.test/1.jpg',
        },
      ],
      location: { source: 'manual', label: 'Main Street', position: { lat: 1, lng: 2 } },
    });

    await render(<AddOfferScreen />);
    await screen.findByTestId('m3e-ad_step_photo');
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'brand new description');

    await press('m3e-ad_step_details:i20_1');
    expect(await screen.findByText('add.updated')).toBeTruthy();
    expect(mockUpdateOffer).toHaveBeenCalledTimes(1);

    await press('m3e-add-status:action');

    await waitFor(() =>
      expect(mockUpdateOffer).toHaveBeenLastCalledWith(
        'o1',
        expect.objectContaining({ description: 'old description' })
      )
    );
    expect(await screen.findByText('add.updatedUndone')).toBeTruthy();
  });

  it('closes the published offer on Done without opening the feed', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    await fillValidDraft();

    await press('m3e-ad_step_details:i20_1');
    await screen.findByText('add.created');
    await press('m3e-ad_created:i4_1');

    expect(mockCloseOverlay).toHaveBeenCalledTimes(1);
    expect(mockOpenTab).not.toHaveBeenCalled();
  });
});
