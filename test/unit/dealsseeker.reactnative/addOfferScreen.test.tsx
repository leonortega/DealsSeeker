import fs from 'fs';
import path from 'path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';
import { translate } from '../../../src/DealsSeeker.ReactNative/src/utils/translations';

let mockOverlayRoute: { name: string; offerId?: string } | null = { name: 'add-offer' };
const mockCloseOverlay = jest.fn();
const mockOpenTab = jest.fn();
const mockCreateOffer = jest.fn();
const mockUpdateOffer = jest.fn();
const mockGetMyOfferDraft = jest.fn();
const mockReverseLocation = jest.fn().mockResolvedValue(null);

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => {
  const { translate } = jest.requireActual('../../../src/DealsSeeker.ReactNative/src/utils/translations');
  return {
    useApp: () => ({
      api: {
        createOffer: mockCreateOffer,
        updateOffer: mockUpdateOffer,
        getMyOfferDraft: mockGetMyOfferDraft,
        reverseLocation: mockReverseLocation,
      },
      closeOverlay: mockCloseOverlay,
      closeSheet: jest.fn(),
      openSheet: jest.fn(),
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
      t: (key: string) => translate('en', key),
    }),
  };
});

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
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

describe('AddOfferScreen on the approved M3E frames (APP.M3E.001 A1-A11)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOverlayRoute = { name: 'add-offer' };
    mockCreateOffer.mockResolvedValue({ success: true });
    mockGetMyOfferDraft.mockResolvedValue(null);
  });

  it('opens contextual help from the frame affordance without losing the draft', async () => {
    await render(<AddOfferScreen />);

    await press('m3e-add-help');

    expect(screen.getByTestId('m3e-help-sheet-sheet')).toBeTruthy();
    expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy();
  });

  it('shows a locating indication while the initial auto-population resolves (ADD.OFFER.LOCATION.001-R27)', async () => {
    const requestPermission = Location.requestForegroundPermissionsAsync as jest.Mock;
    const getPosition = Location.getCurrentPositionAsync as jest.Mock;
    requestPermission.mockResolvedValue({ granted: true });
    let resolvePosition: (value: unknown) => void = () => {};
    getPosition.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePosition = resolve;
        })
    );

    await render(<AddOfferScreen />);

    expect(await screen.findByText('Finding your location…')).toBeTruthy();

    await act(async () => {
      resolvePosition({ coords: { latitude: 40.7128, longitude: -74.006 } });
    });
    expect(await screen.findByText('Current location loaded.')).toBeTruthy();
    expect(screen.queryByText('Finding your location…')).toBeNull();

    // Restore the file-wide permission-denied default for the other tests.
    requestPermission.mockResolvedValue({ granted: false });
  });

  it('renders nothing when the overlay is closed', async () => {
    mockOverlayRoute = null;
    await render(<AddOfferScreen />);

    expect(screen.queryByTestId('m3e-ad_step_photo')).toBeNull();
  });

  it('shows only the Photo step at first render (ADD.OFFER.PROGRESSIVE.DISCLOSURE.001-R1/R2)', async () => {
    await render(<AddOfferScreen />);

    expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_step_place')).toBeNull();
    expect(screen.queryByTestId('m3e-ad_step_details')).toBeNull();
    expect(screen.getByText('No photo selected')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_step_details:i20_1')).toBeNull();
  });

  it('advancing reveals the next step only (ADD.OFFER.PROGRESSIVE.DISCLOSURE.001-R2/R3)', async () => {
    await render(<AddOfferScreen />);

    await goToPlace();

    expect(screen.getByTestId('m3e-ad_step_place')).toBeTruthy();
    expect(screen.queryByTestId('m3e-ad_step_photo')).toBeNull();
    expect(screen.queryByTestId('m3e-ad_step_details')).toBeNull();
    expect(screen.getByText('2 of 3 · Place')).toBeTruthy();
    // One segment per step: the flow's progress is drawn as segments, not as a
    // percentage (ADD.OFFER.SEQUENCED.001).
    expect(screen.getAllByTestId(/^m3e-ad_step_place:i2_\d$/u)).toHaveLength(3);
    expect(screen.queryByTestId('m3e-ad_step_details:i20_1')).toBeNull();
  });

  it('keeps Next, Back and progress available on every step (ADD.OFFER.PROGRESSIVE.DISCLOSURE.001-R9)', async () => {
    await render(<AddOfferScreen />);

    expect(screen.getByTestId('m3e-ad_step_photo:i7_1')).toBeTruthy();
    expect(screen.getByTestId('m3e-ad_step_photo:i7_0')).toBeTruthy();
    expect(screen.getAllByTestId(/^m3e-ad_step_photo:i2_\d$/u)).toHaveLength(3);

    await goToPlace();
    expect(screen.getByTestId('m3e-ad_step_place:i8_1')).toBeTruthy();
    expect(screen.getByTestId('m3e-ad_step_place:i8_0')).toBeTruthy();
    expect(screen.getAllByTestId(/^m3e-ad_step_place:i2_\d$/u)).toHaveLength(3);

    await press('m3e-ad_step_place:i8_1');
    expect(screen.getByTestId('m3e-ad_step_details:i20_0')).toBeTruthy();
    expect(screen.getByText('3 of 3 · Details')).toBeTruthy();
    expect(screen.getAllByTestId(/^m3e-ad_step_details:i2_\d$/u)).toHaveLength(3);
  });

  it('presents the three named steps with visible progress (ADD.OFFER.SEQUENCED.001-R1/R2)', async () => {
    await render(<AddOfferScreen />);

    expect(screen.getByText('1 of 3 · Photo')).toBeTruthy();
    expect(screen.getAllByTestId(/^m3e-ad_step_photo:i2_\d$/u)).toHaveLength(3);
  });

  it('shows the save action only on the Details step (ADD.OFFER.PROGRESSIVE.DISCLOSURE.001-R6)', async () => {
    await render(<AddOfferScreen />);
    expect(screen.queryByTestId('m3e-ad_step_details:i20_1')).toBeNull();

    await goToPlace();
    expect(screen.queryByTestId('m3e-ad_step_details:i20_1')).toBeNull();

    await press('m3e-ad_step_place:i8_1');
    expect(screen.getByTestId('m3e-ad_step_details:i20_1')).toBeTruthy();
    expect(screen.getByText('Create')).toBeTruthy();
  });

  it('moves between steps with explicit Next and Back without discarding data (ADD.OFFER.SEQUENCED.001-R4)', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'coffee and tea');

    expect(screen.getByText('14 / 500')).toBeTruthy();

    await press('m3e-ad_step_details:i20_0');
    await press('m3e-ad_step_place:i8_0');
    expect(screen.getByText('1 of 3 · Photo')).toBeTruthy();

    await goToDetails();
    expect(screen.getByText('14 / 500')).toBeTruthy();
  });

  it('blocks submission and attaches a message to each missing field (ADD.OFFER.UX.001-R1/R2)', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();

    await press('m3e-ad_step_details:i20_1');

    expect(screen.getByTestId('m3e-ad_add_validation')).toBeTruthy();
    expect(screen.getByText('Check these details')).toBeTruthy();
    expect(screen.getByText('Add a photo')).toBeTruthy();
    expect(screen.getByText('Add a title')).toBeTruthy();
    expect(screen.getByText('Add a description')).toBeTruthy();
    expect(screen.getByText('Add a tag')).toBeTruthy();
    expect(screen.getByText('Set a location')).toBeTruthy();
    expect(screen.getByText('Nothing was sent')).toBeTruthy();
    expect(mockCreateOffer).not.toHaveBeenCalled();

    await press('m3e-ad_add_validation:i5_0');
    expect(screen.getByText('At least one photo is required.')).toBeTruthy();

    await goToPlace();
    expect(screen.getByText('Set a location before saving.')).toBeTruthy();

    await press('m3e-ad_step_place:i8_1');
    expect(screen.getByText('Description is required.')).toBeTruthy();
    expect(screen.getByText('At least one tag is required.')).toBeTruthy();
  });

  it('uses the designed progress indicator and dialog for guarded discard', async () => {
    await render(<AddOfferScreen />);
    expect(screen.getByTestId('m3e-ad_step_photo:i2_0')).toBeTruthy();

    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'draft');
    await press('m3e-ad_step_details:i20_0');
    await press('m3e-ad_step_place:i8_0');
    await press('m3e-ad_step_photo:i7_0');

    expect(screen.getByTestId('m3e-add-discard:confirm')).toBeTruthy();
    expect(screen.getByText('Discard this draft?')).toBeTruthy();
    expect(screen.getByText('Your photos, description, tags, and location will be lost.')).toBeTruthy();
  });

  it('offers related tags as opt-in suggestions with an explicit Add action', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'coffee ');

    expect(screen.getByText('Offer tags')).toBeTruthy();
    expect(screen.getByText('cafe')).toBeTruthy();
    expect(screen.queryByTestId('m3e-add-tag-cafe')).toBeNull();

    await press('m3e-add-suggestion-cafe');

    expect(screen.getByTestId('m3e-add-tag-cafe')).toBeTruthy();
    expect(screen.getByText('Press a tag to remove it.')).toBeTruthy();
    expect(screen.getByText('Selected tags')).toBeTruthy();
  });

  it('restores values of not-yet-visited steps in edit mode (ADD.OFFER.PROGRESSIVE.DISCLOSURE.001-R7)', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({
      description: 'saved tea',
      tags: ['tea'],
      images: [
        {
          source: 'gallery',
          mimeType: 'image/jpeg',
          sizeBytes: 1,
          width: 1,
          height: 1,
          order: 0,
          fileName: 'photo.jpg',
          dataUrl: 'https://example.com/photo.jpg',
        },
      ],
      location: { source: 'search', label: 'Saved Street', position: { lat: 12.345678, lng: 98.765432 } },
    });

    await render(<AddOfferScreen />);
    await waitFor(() => expect(mockGetMyOfferDraft).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId('m3e-add-photo-preview')).toBeTruthy());
    expect(screen.queryByText(/Saved Street/u)).toBeNull();

    await press('m3e-ad_step_photo:i7_1');
    expect(screen.getByText(/Saved Street/u)).toBeTruthy();

    await press('m3e-ad_step_place:i8_1');
    expect(screen.getByText('9 / 500')).toBeTruthy();
    expect(screen.getByTestId('m3e-add-tag-tea')).toBeTruthy();
    expect(screen.getByText('Save changes')).toBeTruthy();
  });

  it('never shows raw coordinates on any step (ADD.OFFER.PROGRESSIVE.DISCLOSURE.001-R8)', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({
      description: 'saved tea',
      tags: ['tea'],
      images: [],
      location: { source: 'search', label: 'Saved Street', position: { lat: 12.345678, lng: 98.765432 } },
    });

    await render(<AddOfferScreen />);
    await waitFor(() => expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy());

    for (let step = 0; step < 3; step += 1) {
      expect(screen.queryByText(/12\.345678/u)).toBeNull();
      expect(screen.queryByText(/98\.765432/u)).toBeNull();
      if (step < 2) {
        await press(step === 0 ? 'm3e-ad_step_photo:i7_1' : 'm3e-ad_step_place:i8_1');
      }
    }
  });

  it('draws the edit mode actions instead of the create actions for an owned offer', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({
      description: 'saved tea',
      tags: ['tea'],
      images: [],
      location: null,
    });

    await render(<AddOfferScreen />);
    await waitFor(() => expect(mockGetMyOfferDraft).toHaveBeenCalled());
    await goToDetails();

    expect(screen.getByText('Save changes')).toBeTruthy();
    expect(screen.queryByText('Create')).toBeNull();
  });
});

describe('Material 3 contribution screens (APP.PLATFORM.CHROME.001-R14/R18/R19, APP.TYPOGRAPHY.001-R1/R7)', () => {
  const sourceRoot = path.resolve(__dirname, '../../../src/DealsSeeker.ReactNative/src/screens');

  it.each(['AddOfferScreen.tsx', 'SuggestionsScreen.tsx'])(
    'keeps %s on the approved Material 3 components',
    (file) => {
      const source = fs.readFileSync(path.join(sourceRoot, file), 'utf8');
      expect(source).not.toMatch(/from 'react-native-paper'/u);
      expect(source).not.toMatch(/\bPressable\b/u);
      expect(source).not.toMatch(/font(Size|Weight):/u);
      expect(source).not.toMatch(/landmarkFontFamily/u);
    }
  );
});
