import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

let mockOverlayRoute: { name: string; offerId?: string } | null = { name: 'add-offer' };
const mockStore: { draft: unknown } = { draft: null };
const mockCloseOverlay = jest.fn();
const mockOpenTab = jest.fn();
const mockCreateOffer = jest.fn();
const mockSearchLocations = jest.fn();
const mockLaunchImageLibraryAsync = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/utils/storage', () => ({
  loadAddOfferDraft: jest.fn(async () => mockStore.draft),
  saveAddOfferDraft: jest.fn(async (draft: unknown) => {
    mockStore.draft = draft;
  }),
  clearAddOfferDraft: jest.fn(async () => {
    mockStore.draft = null;
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      createOffer: mockCreateOffer,
      updateOffer: jest.fn(),
      getMyOfferDraft: jest.fn().mockResolvedValue(null),
      searchLocations: mockSearchLocations,
      reverseLocation: jest.fn(),
    },
    isPending: () => false,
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

const storage = require('../../../src/DealsSeeker.ReactNative/src/utils/storage');

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

async function goToDetails() {
  await press('m3e-ad_step_photo:i7_1');
  await press('m3e-ad_step_place:i8_1');
}

function pickedPhoto() {
  mockLaunchImageLibraryAsync.mockResolvedValue({
    canceled: false,
    assets: [{ base64: 'AAA', uri: 'file://photo.jpg', mimeType: 'image/jpeg' }],
  });
}

async function fillValidDraft() {
  pickedPhoto();
  await press('m3e-ad_step_photo:i6_0');
  await screen.findByTestId('m3e-add-photo-preview');
  await press('m3e-ad_step_photo:i7_1');
  mockSearchLocations.mockResolvedValue([{ label: 'Main Street', position: { lat: 1, lng: 2 } }]);
  await fireEvent(screen.getByTestId('m3e-ad_step_place:i4_0'), 'valueChange', 'main');
  await screen.findByText('Main Street');
  await press('m3e-add-result-Main Street');
  await press('m3e-ad_step_place:i8_1');
  await fireEvent(screen.getByTestId('m3e-add-title-input'), 'valueChange', 'Fresh coffee');
  await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee ');
}

describe('Add Offer draft recovery (APP.DRAFT.RECOVERY.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStore.draft = null;
    mockOverlayRoute = { name: 'add-offer' };
    mockCreateOffer.mockResolvedValue({ success: true });
    mockSearchLocations.mockResolvedValue([]);
  });

  afterEach(() => jest.restoreAllMocks());

  it('persists the draft as the user types without waiting for submit', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee ');

    await waitFor(() =>
      expect(storage.saveAddOfferDraft).toHaveBeenCalledWith(expect.objectContaining({ description: 'fresh coffee ' }))
    );
  });

  it('offers Resume and Discard before starting a new offer after relaunch', async () => {
    mockStore.draft = {
      description: 'saved tea',
      tags: ['tea'],
      images: [],
      location: { source: 'search', label: 'Saved Street', position: { lat: 12.345678, lng: 98.765432 } },
      locationQuery: 'Saved Street',
      locationConfirmed: true,
      mapCenter: { lat: 12.345678, lng: 98.765432 },
    };

    await render(<AddOfferScreen />);

    expect(await screen.findByText('add.draftResumeTitle')).toBeTruthy();
    expect(screen.getByTestId('m3e-add-resume:confirm')).toBeTruthy();
    expect(screen.getByTestId('m3e-add-resume:dismiss')).toBeTruthy();
    expect(mockCreateOffer).not.toHaveBeenCalled();
    expect(mockStore.draft).toEqual(expect.objectContaining({ description: 'saved tea' }));

    await press('m3e-add-resume:confirm');
    await goToDetails();

    expect(screen.getByText('9 / 500')).toBeTruthy();
    expect(screen.queryByText('12.345678')).toBeNull();
    expect(screen.queryByText('98.765432')).toBeNull();
  });

  it('clears a discarded draft only after the existing discard confirmation', async () => {
    mockStore.draft = { description: 'saved tea', tags: ['tea'], images: [], location: null };

    await render(<AddOfferScreen />);
    await screen.findByText('add.draftResumeTitle');
    await press('m3e-add-resume:dismiss');

    expect(screen.getByTestId('m3e-add-discard:confirm')).toBeTruthy();
    expect(storage.clearAddOfferDraft).not.toHaveBeenCalled();

    await press('m3e-add-discard:confirm');

    await waitFor(() => expect(storage.clearAddOfferDraft).toHaveBeenCalledTimes(1));
    expect(mockStore.draft).toBeNull();

    const view = await render(<AddOfferScreen />);
    await waitFor(() => expect(screen.queryByText('add.draftResumeTitle')).toBeNull());
    view.unmount();
  });

  it('does not offer a draft that only holds an auto-populated location', async () => {
    mockStore.draft = {
      description: '',
      tags: [],
      images: [],
      location: { source: 'auto', label: 'Current area', position: { lat: 1, lng: 2 } },
    };

    await render(<AddOfferScreen />);

    expect(screen.queryByText('add.draftResumeTitle')).toBeNull();
    expect(screen.getByTestId('m3e-ad_step_photo')).toBeTruthy();
  });

  it('clears the retained draft after a successful submission', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    await fillValidDraft();
    await press('m3e-ad_step_details:i20_1');

    await screen.findByText('add.created');
    await waitFor(() => expect(storage.clearAddOfferDraft).toHaveBeenCalledTimes(1));
    expect(mockStore.draft).toBeNull();
  });

  it('validates the edited field inline, keeps other values and clears the error when corrected', async () => {
    pickedPhoto();
    await render(<AddOfferScreen />);
    await press('m3e-ad_step_photo:i6_0');
    await screen.findByTestId('m3e-add-photo-preview');
    await press('m3e-ad_step_photo:i7_1');
    await press('m3e-ad_step_place:i8_1');
    const input = screen.getByTestId('m3e-add-description');
    await fireEvent(input, 'valueChange', 'fresh coffee ');

    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', '');

    expect(screen.getByText('add.validationDescription')).toBeTruthy();
    expect((mockStore.draft as { images: unknown[] }).images).toHaveLength(1);

    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh tea');

    expect(screen.queryByText('add.validationDescription')).toBeNull();
    expect(screen.getByText('9 / 500')).toBeTruthy();
    expect((mockStore.draft as { images: unknown[] }).images).toHaveLength(1);
  });

  it('focuses the first offending field on a rejected submission', async () => {
    pickedPhoto();
    await render(<AddOfferScreen />);
    await press('m3e-ad_step_photo:i6_0');
    await screen.findByTestId('m3e-add-photo-preview');
    await press('m3e-ad_step_photo:i7_1');
    await press('m3e-ad_step_place:i8_1');

    await press('m3e-ad_step_details:i20_1');
    expect(screen.getByTestId('m3e-ad_add_validation')).toBeTruthy();
    expect(mockCreateOffer).not.toHaveBeenCalled();

    await press('m3e-ad_add_validation:i5_0');

    expect(screen.getByTestId('m3e-add-title-input').props.autoFocus).toBe(true);
    expect(screen.getByTestId('m3e-add-title-input').props.maxLength).toBe(80);
  });

  it('keeps a persistent label and the field’s own supporting line on the labelled fields', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();

    const description = screen.getByTestId('m3e-add-description');
    expect(within(description).getByText('add.description')).toBeTruthy();
    expect(within(description).getByText('0 / 500')).toBeTruthy();

    const tagField = screen.getByTestId('m3e-add-tag-input');
    expect(within(tagField).getByText('add.addTag')).toBeTruthy();

    await press('m3e-ad_step_details:i20_1');
    await press('m3e-ad_add_validation:i5_0');
    expect(screen.getByText('add.photoRequired')).toBeTruthy();
    await press('m3e-ad_step_photo:i7_1');
    await press('m3e-ad_step_place:i8_1');

    expect(within(screen.getByTestId('m3e-add-description')).getByText('add.validationDescription')).toBeTruthy();
    expect(within(screen.getByTestId('m3e-add-tag-input')).getByText('add.validationTags')).toBeTruthy();
  });
});
