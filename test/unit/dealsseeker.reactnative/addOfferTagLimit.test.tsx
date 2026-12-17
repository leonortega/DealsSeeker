import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

const mockGetMyOfferDraft = jest.fn();
const mockCreateOffer = jest.fn();
const mockSearchLocations = jest.fn();
const mockLaunchImageLibraryAsync = jest.fn();
let mockOverlayRoute: { name: string; offerId?: string } | null = { name: 'add-offer' };
const words = 'coffee discount fresh bakery';

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      createOffer: mockCreateOffer,
      updateOffer: jest.fn(),
      getMyOfferDraft: mockGetMyOfferDraft,
      searchLocations: mockSearchLocations,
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
  launchImageLibraryAsync: (...args: unknown[]) => mockLaunchImageLibraryAsync(...args),
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

jest.mock('expo-location', () => ({
  LocationAccuracy: { Balanced: 3 },
  getCurrentPositionAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn().mockResolvedValue({ granted: false }),
}));

const tagChips = () => screen.queryAllByTestId(/^m3e-add-tag-(?!input$)/u);

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

async function goToDetails() {
  await press('m3e-ad_step_photo:i7_1');
  await press('m3e-ad_step_place:i8_1');
}

describe('Add Offer tag limit (ADD.OFFER.TAG.LIMIT.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOverlayRoute = { name: 'add-offer' };
    mockGetMyOfferDraft.mockResolvedValue(null);
    mockCreateOffer.mockResolvedValue({ offerId: 'o-new' });
    mockSearchLocations.mockResolvedValue([{ label: 'Main Street', position: { lat: 1, lng: 2 } }]);
  });

  it('keeps description-derived tags while suggestions stay opt-in', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();
    const input = screen.getByTestId('m3e-add-description');
    let value = '';
    for (const word of words.split(' ')) {
      value = `${value}${word} `;
      await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', value);
    }

    await waitFor(() => expect(tagChips()).toHaveLength(4));
    expect(screen.getByText('add.tagsSelectedHint')).toBeTruthy();
    expect(screen.getByText('add.tags')).toBeTruthy();
    expect(input.props.maxLength).toBe(500);
  });

  it('caps each automatic tag at 40 normalized characters', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();

    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', `${'x'.repeat(50)} `);

    await waitFor(() => expect(tagChips()).toHaveLength(1));
    // The tag stands once, in the selected group.
    expect(screen.getAllByText('x'.repeat(40))).toHaveLength(1);
  });

  it('caps prefilled draft tags by count and length', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    const longTag = 'z'.repeat(50);
    mockGetMyOfferDraft.mockResolvedValue({
      description: 'prefilled',
      tags: [longTag, 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'],
      images: [],
      location: null,
    });

    await render(<AddOfferScreen />);
    await waitFor(() => expect(mockGetMyOfferDraft).toHaveBeenCalled());
    await goToDetails();
    await waitFor(() => expect(tagChips().length).toBeGreaterThan(0));

    expect(tagChips()).toHaveLength(10);
    expect(screen.queryByText(longTag)).toBeNull();
    expect(screen.getByText('z'.repeat(40))).toBeTruthy();
  });

  it('refuses a suggestion at the limit and frees a slot when a tag is removed', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({
      description: 'prefilled',
      tags: ['coffee', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
      images: [],
      location: null,
    });
    await render(<AddOfferScreen />);
    await waitFor(() => expect(mockGetMyOfferDraft).toHaveBeenCalled());
    await goToDetails();
    await waitFor(() => expect(tagChips()).toHaveLength(10));

    await fireEvent.press(screen.getAllByTestId(/^m3e-add-suggestion-/u)[0]);
    expect(tagChips()).toHaveLength(10);

    await press('m3e-add-tag-ten');
    expect(tagChips()).toHaveLength(9);

    await fireEvent.press(screen.getAllByTestId(/^m3e-add-suggestion-/u)[0]);
    expect(tagChips()).toHaveLength(10);
  });

  it('never submits more tags than the declared limit', async () => {
    mockLaunchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ base64: 'AAA', uri: 'file://photo.jpg', mimeType: 'image/jpeg' }],
    });

    await render(<AddOfferScreen />);
    await press('m3e-ad_step_photo:i6_0');
    await screen.findByTestId('m3e-add-photo-preview');
    await press('m3e-ad_step_photo:i7_1');

    await fireEvent(screen.getByTestId('m3e-ad_step_place:i4_0'), 'valueChange', 'main');
    await waitFor(() => expect(mockSearchLocations).toHaveBeenCalled());
    await screen.findByText('Main Street');
    await press('m3e-add-result-Main Street');
    await press('m3e-ad_step_place:i8_1');

    await fireEvent(screen.getByTestId('m3e-add-title-input'), 'valueChange', 'Fresh coffee');
    let value = '';
    for (const word of words.split(' ')) {
      value = `${value}${word} `;
      await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', value);
    }
    await waitFor(() => expect(tagChips()).toHaveLength(4));

    await press('m3e-ad_step_details:i20_1');

    await waitFor(() => expect(mockCreateOffer).toHaveBeenCalled());
    const payload = mockCreateOffer.mock.calls[0][0];
    expect(payload.tags.length).toBeLessThanOrEqual(10);
    expect(payload.tags.every((tag: string) => tag.length <= 40)).toBe(true);
  });
});
