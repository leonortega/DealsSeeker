import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';
import { AddOfferScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AddOfferScreen';

const mockCloseOverlay = jest.fn();
const mockGetMyOfferDraft = jest.fn();
let backHandler: (() => boolean) | undefined;

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    api: {
      createOffer: jest.fn(),
      updateOffer: jest.fn(),
      getMyOfferDraft: mockGetMyOfferDraft,
      searchLocations: jest.fn(),
      reverseLocation: jest.fn(),
    },
    isPending: () => false,
    closeOverlay: mockCloseOverlay,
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

async function goToPlace() {
  await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_1'));
}

async function goToDetails() {
  await goToPlace();
  await fireEvent.press(screen.getByTestId('m3e-ad_step_place:i8_1'));
}

describe('Add Offer system Back (ADD.OFFER.EXIT.001-R8)', () => {
  it('offers the cancel path from the in-app Back control on the first step', async () => {
    await render(<AddOfferScreen />);
    await fireEvent.press(screen.getByTestId('m3e-ad_step_photo:i7_0'));
    expect(mockCloseOverlay).toHaveBeenCalledTimes(1);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    backHandler = undefined;
    mockGetMyOfferDraft.mockResolvedValue(null);
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backHandler = handler as () => boolean;
      return { remove: jest.fn() };
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('closes an empty draft and consumes the Back event', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');

    let consumed = false;
    await act(async () => {
      consumed = backHandler?.() ?? false;
    });

    expect(consumed).toBe(true);
    expect(mockCloseOverlay).toHaveBeenCalledTimes(1);
  });

  it('registers a platform-dismiss guard that blocks discarding a dirty draft', async () => {
    let guard: (() => boolean) | undefined;
    const registerGuard = jest.fn((next: () => boolean) => {
      guard = next;
    });

    await render(<AddOfferScreen onDismissGuard={registerGuard} />);
    await screen.findByText('add.currentLocationUnavailable');
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee');

    expect(guard).toBeDefined();
    let allowed = true;
    await act(async () => {
      allowed = guard?.() ?? true;
    });

    expect(allowed).toBe(false);
    expect(screen.getByTestId('m3e-add-discard:confirm')).toBeTruthy();
    expect(screen.getByText('add.discardTitle')).toBeTruthy();
    expect(mockCloseOverlay).not.toHaveBeenCalled();
  });

  it('guards the route removal itself so a system Back cannot bypass the confirmation', async () => {
    const { usePreventRemove } = require('expo-router');
    const lastGuardCall = () => {
      const calls = (usePreventRemove as jest.Mock).mock.calls;
      return calls[calls.length - 1];
    };

    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');

    // An empty draft leaves the view freely.
    expect(lastGuardCall()[0]).toBe(false);

    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee');

    const [preventRemove, onRemove] = lastGuardCall();
    expect(preventRemove).toBe(true);

    await act(async () => {
      onRemove({ data: { action: {} } });
    });
    expect(screen.getByTestId('m3e-add-discard:confirm')).toBeTruthy();
    expect(mockCloseOverlay).not.toHaveBeenCalled();

    // Confirming the discard stands the guard down for the actual removal.
    await fireEvent.press(screen.getByTestId('m3e-add-discard:confirm'));
    expect(lastGuardCall()[0]).toBe(false);
  });

  it('treats Back as Cancel and confirms before discarding a draft with content', async () => {
    await render(<AddOfferScreen />);
    await screen.findByText('add.currentLocationUnavailable');
    await goToDetails();
    await fireEvent(screen.getByTestId('m3e-add-description'), 'valueChange', 'fresh coffee');

    let consumed = false;
    await act(async () => {
      consumed = backHandler?.() ?? false;
    });

    expect(consumed).toBe(true);
    expect(screen.getByTestId('m3e-add-discard:confirm')).toBeTruthy();
    expect(mockCloseOverlay).not.toHaveBeenCalled();
  });
});
