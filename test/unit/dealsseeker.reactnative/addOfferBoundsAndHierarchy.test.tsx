import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';
import { m3eDesignedHeight, type M3eDesignFrame, type M3eDesignItem } from '../../../src/DealsSeeker.ReactNative/src/m3e/frame.android';
import design from '../../../src/DealsSeeker.ReactNative/src/m3e/design.json';

let mockOverlayRoute: { name: string; offerId?: string } | null = { name: 'add-offer' };
const mockGetMyOfferDraft = jest.fn();
const mockLaunchImageLibraryAsync = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => {
  const { translate } = jest.requireActual('../../../src/DealsSeeker.ReactNative/src/utils/translations');
  return {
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
      t: (key: string) => translate('en', key),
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

async function goToPlace() {
  await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_1'));
}

async function goToDetails() {
  await goToPlace();
  await fireEvent.press(screen.getByTestId('m3e-ad_step_place:i8_1'));
}

const frames = (design as { frames: M3eDesignFrame[] }).frames;
const groups = (design as { groups: Array<{ id: string; items: M3eDesignItem[] }> }).groups;

function designedItem(frameId: string, itemId: string): M3eDesignItem {
  const item = groups
    .filter((group) => group.id.startsWith(`${frameId}:`))
    .flatMap((group) => group.items)
    .find((candidate) => candidate.id === `${frameId}:${itemId}`);
  if (!item) {
    throw new Error(`missing designed item ${frameId}:${itemId}`);
  }
  return item;
}

function designedFrame(frameId: string): M3eDesignFrame {
  const frame = frames.find((candidate) => candidate.id === frameId);
  if (!frame) {
    throw new Error(`missing designed frame ${frameId}`);
  }
  return frame;
}

describe('Add Offer input bounds (ADD.OFFER.INPUT.BOUNDS.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOverlayRoute = { name: 'add-offer' };
    mockGetMyOfferDraft.mockResolvedValue(null);
  });

  it('bounds the description at 500 characters and discloses the limit', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();

    expect(screen.getByTestId('m3e-add-description').props.maxLength).toBe(500);
    expect(screen.getByText('0 / 500')).toBeTruthy();
  });

  it('shows a live description counter that stops at 500 characters', async () => {
    await render(<AddOfferScreen />);
    await goToDetails();

    const input = screen.getByTestId('m3e-add-description');
    expect(screen.getByText('0 / 500')).toBeTruthy();

    await fireEvent(input, 'valueChange', 'Short');
    expect(screen.getByText('5 / 500')).toBeTruthy();

    await fireEvent(input, 'valueChange', 'x'.repeat(600));
    expect(screen.getByText('500 / 500')).toBeTruthy();
  });

  it('bounds the location search at 120 characters', async () => {
    await render(<AddOfferScreen />);
    await goToPlace();

    expect(screen.getByTestId('m3e-ad_step_place:i4_0').props.maxLength).toBe(120);
  });

  it('keeps the bound in edit mode', async () => {
    mockOverlayRoute = { name: 'add-offer', offerId: 'o1' };
    mockGetMyOfferDraft.mockResolvedValue({ description: 'prefilled', tags: [], images: [], location: null });

    await render(<AddOfferScreen />);
    await waitFor(() => expect(mockGetMyOfferDraft).toHaveBeenCalled());
    await goToDetails();

    await waitFor(() => expect(screen.getByText('9 / 500')).toBeTruthy());
    expect(screen.getByTestId('m3e-add-description').props.maxLength).toBe(500);
  });
});

describe('Add Offer image hierarchy (ADD.OFFER.VISUAL.HIERARCHY.001)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOverlayRoute = { name: 'add-offer' };
    mockGetMyOfferDraft.mockResolvedValue(null);
    mockLaunchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [{ base64: 'AAA', uri: 'file://photo.jpg', mimeType: 'image/jpeg' }],
    });
  });

  it('gives photo entry the strongest emphasis and quiets cancel', () => {
    expect(designedItem('ad_step_photo', 'i5_0').variant).toBe('filled');
    expect(designedItem('ad_step_photo', 'i6_0').variant).toBe('tonal');
    expect(designedItem('ad_step_photo', 'i7_0').variant).toBe('text');
  });

  it('keeps every image-panel control at the 48dp touch floor', () => {
    const frame = designedFrame('ad_step_photo');
    for (const id of ['i5_0', 'i6_0', 'i7_0', 'i7_1']) {
      expect(m3eDesignedHeight(designedItem('ad_step_photo', id), frame)).toBeGreaterThanOrEqual(48);
    }
  });

  it('shows only the photo-entry actions while the Photo step is active', async () => {
    await render(<AddOfferScreen />);

    expect(screen.getByTestId('m3e-ad_step_photo:i5_0')).toBeTruthy();
    expect(screen.getByTestId('m3e-ad_step_photo:i6_0')).toBeTruthy();
    expect(screen.queryByText('Move left')).toBeNull();
    expect(screen.queryByText('Remove photo')).toBeNull();
  });

  it('presents labeled remove and move actions once photos are attached', async () => {
    mockLaunchImageLibraryAsync.mockResolvedValue({
      canceled: false,
      assets: [
        { base64: 'AAA', uri: 'file://a.jpg', mimeType: 'image/jpeg' },
        { base64: 'BBB', uri: 'file://b.jpg', mimeType: 'image/jpeg' },
      ],
    });
    await render(<AddOfferScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i6_0'));
    await screen.findByTestId('m3e-add-photo-grid');

    const tile = screen.getByTestId('m3e-add-photo-tile-0');
    expect(screen.getByTestId('m3e-add-remove-photo-0').props.accessibilityLabel).toBe('Remove photo');
    expect(tile.props.accessibilityActions).toEqual(
      expect.arrayContaining([
        { name: 'moveForward', label: 'Move right' },
        { name: 'moveBackward', label: 'Move left' },
      ])
    );
  });
});
