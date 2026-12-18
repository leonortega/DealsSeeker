import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { AccountScreen } from '../../../src/DealsSeeker.ReactNative/src/screens/AccountScreen';

function renderAccount() {
  return render(<AccountScreen />);
}

let mockActiveTab = 'account';
let mockIsAuthenticated = true;
let mockPreferences = { defaultPresentation: 'feed', language: 'en', navigationMode: 'pedestrian', themeMode: 'light' };
const mockGetMyProfile = jest.fn();
const mockGetMyOffers = jest.fn();
const mockDeleteOffer = jest.fn();
const mockLogout = jest.fn();
const mockOpenAddOffer = jest.fn();
const mockSaveAvatar = jest.fn();
const mockSetLanguage = jest.fn();
const mockSetNavigationMode = jest.fn();
const mockSetThemeMode = jest.fn();
const mockSetDefaultPresentation = jest.fn();

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => ({
    activeTab: mockActiveTab,
    isAuthenticated: mockIsAuthenticated,
    api: {
      deleteOffer: mockDeleteOffer,
      getMyOffers: mockGetMyOffers,
      getMyProfile: mockGetMyProfile,
    },
    avatarId: 'avatar-1',
    logout: mockLogout,
    openAddOffer: mockOpenAddOffer,
    palette: {
      accent: '#b85c38',
      accentMuted: '#e9c9b8',
      background: '#17201d',
      backgroundRaised: '#efe5d8',
      border: '#d7c9b5',
      card: '#fffdf8',
      danger: '#8d2f2f',
      ink: '#1f3128',
      inkMuted: '#5f6d63',
      onAccent: '#ffffff',
      onDanger: '#ffffff',
      overlay: 'rgba(0,0,0,0.5)',
      success: '#0d7a5f',
      panel: '#fff9f0',
      panelAlt: '#e6f0e6',
      shadow: 'rgba(0,0,0,0.1)',
    },
    preferences: mockPreferences,
    saveAvatar: mockSaveAvatar,
    setLanguage: mockSetLanguage,
    setNavigationMode: mockSetNavigationMode,
    setThemeMode: mockSetThemeMode,
    setDefaultPresentation: mockSetDefaultPresentation,
    t: (key: string) => key,
  }),
}));

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useOfferImageUri', () => ({
  useOfferImageUri: jest.fn(() => null),
}));

const offer = {
  offerId: 'o1',
  businessId: 'b1',
  businessName: 'Main Street Cafe',
  description: 'Coffee and snacks',
  tags: ['coffee', 'snacks'],
  imageUrl: '',
  imageUrls: [],
  isPromoted: true,
  isReported: false,
  isFavorite: false,
  distanceMeters: 500,
  hasCurrentUserVoted: false,
  positiveAvailabilityCount: 3,
  negativeAvailabilityCount: 1,
  location: { lat: 40.7, lng: -74 },
} as never;

describe('AccountScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockActiveTab = 'account';
    mockIsAuthenticated = true;
    mockPreferences = { language: 'en', navigationMode: 'pedestrian', themeMode: 'light' };
    mockGetMyProfile.mockResolvedValue({
      displayName: 'Tester',
      email: 'tester@example.com',
      avatarId: 'avatar-2',
    });
    mockGetMyOffers.mockResolvedValue([offer]);
    mockDeleteOffer.mockResolvedValue({ success: true });
  });

  async function openSettings() {
    await screen.findByText('Tester');
    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i1_0-action'));
  }

  it('draws the designed profile frame with the loaded identity', async () => {
    await renderAccount();

    expect(await screen.findByTestId('m3e-account-tester@example.com')).toBeTruthy();
    expect(screen.getByText('Tester')).toBeTruthy();
    expect(screen.getByText('tester@example.com')).toBeTruthy();
  });

  it('shows the loading state and no fallback identity while the profile loads (ACCOUNT.PROFILE.001-R17)', async () => {
    mockGetMyProfile.mockImplementation(() => new Promise(() => {}));

    await renderAccount();

    expect(await screen.findByText('account.loading')).toBeTruthy();
    expect(screen.queryByText('account.title')).toBeNull();
    expect(screen.queryByText('account.noOffers')).toBeNull();
  });

  it('shows a recoverable Refresh error when the profile load fails and retries (ACCOUNT.PROFILE.001-R17)', async () => {
    mockGetMyProfile.mockRejectedValueOnce(new Error('offline'));

    await renderAccount();

    expect(await screen.findByText('account.offersLoadFailed')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i5_0'));

    expect(await screen.findByText('Tester')).toBeTruthy();
    expect(mockGetMyProfile).toHaveBeenCalledTimes(2);
  });

  it('keeps the email on the designed single line', async () => {
    await renderAccount();

    const email = await screen.findByText('tester@example.com');
    expect(email.props.maxLines).toBe(1);
  });

  it('renders nothing outside the account tab', async () => {
    mockActiveTab = 'offers';
    await renderAccount();
    expect(screen.queryByText('account.logout')).toBeNull();
  });

  it('shows configuration instead of sign-in to a guest (OFFERS.GUEST.001-R15)', async () => {
    mockIsAuthenticated = false;
    await renderAccount();

    expect(screen.getByTestId('m3e-screen-ac_settings')).toBeTruthy();
    // No leading settings button re-enters configuration (OFFERS.GUEST.001-R15).
    expect(screen.queryByTestId('m3e-ac_settings:i1_0')).toBeNull();
    expect(screen.queryByTestId('m3e-screen-ac_login')).toBeNull();
    expect(screen.queryByText('Tester')).toBeNull();
    expect(mockGetMyProfile).not.toHaveBeenCalled();
    expect(mockGetMyOffers).not.toHaveBeenCalled();
  });

  it('opens the settings frame from the profile app bar and returns', async () => {
    await renderAccount();
    await openSettings();

    expect(screen.getByTestId('m3e-screen-ac_settings')).toBeTruthy();
    expect(screen.getByText('nav.navigation')).toBeTruthy();
    expect(screen.queryByText('settings.world')).toBeNull();
    expect(screen.queryByText('theme.golden')).toBeNull();

    await fireEvent.press(screen.getByTestId('m3e-ac_settings:i1_0'));
    expect(screen.getByTestId('m3e-screen-ac_profile')).toBeTruthy();
  });

  it('keeps the email bounded so no fragment is stranded', async () => {
    await renderAccount();

    expect(await screen.findByText('tester@example.com')).toBeTruthy();
    // One line with ellipsis: a long address can never strand a fragment.
    expect(screen.getByText('tester@example.com').props.maxLines).toBe(1);
  });

  it('loads the profile and owned offers', async () => {
    await renderAccount();
    expect(await screen.findByText('Tester')).toBeTruthy();
    expect(screen.getByText('tester@example.com')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i5_0'));

    expect(await screen.findByText('Main Street Cafe')).toBeTruthy();
  });

  it('reports a failed avatar save in the profile status area (APP.FEEDBACK.001)', async () => {
    mockSaveAvatar.mockResolvedValue(false);
    await renderAccount();

    await screen.findByText('Tester');
    await fireEvent.press(screen.getByTestId('account-avatar'));
    await fireEvent.press(await screen.findByTestId('m3e-avatar-option-🐱'));

    expect(await screen.findByText('account.avatarSaveFailed')).toBeTruthy();
  });

  it('opens the avatar picker from the change affordance under the avatar', async () => {
    await renderAccount();

    await screen.findByText('Tester');
    await fireEvent.press(screen.getByTestId('account-change-avatar'));

    expect(await screen.findByTestId('m3e-avatar-option-🐱')).toBeTruthy();
  });

  it('shows the waiting indicator over the avatar table while the save answers', async () => {
    let resolveSave: (value: boolean) => void = () => {};
    mockSaveAvatar.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          resolveSave = resolve;
        })
    );
    await renderAccount();
    await screen.findByText('Tester');

    await fireEvent.press(screen.getByTestId('account-avatar'));
    const option = await screen.findByTestId('m3e-avatar-option-🐱');
    // The option press starts the pending save; it is not awaited, the
    // indicator is the visible part of the wait.
    await act(async () => {
      fireEvent.press(option);
    });

    // The shell overlay sits behind the sheet's modal window, so the sheet
    // shows the wait itself instead of leaving the table looking idle.
    expect(screen.getByTestId('avatar-saving')).toBeTruthy();
    expect(screen.queryByTestId('m3e-avatar-option-🙂')).toBeNull();

    await act(async () => {
      resolveSave(true);
    });
    await waitFor(() => expect(screen.queryByTestId('avatar-saving')).toBeNull());
  });

  it('shows a saved message with undo after an avatar change and restores the previous avatar (ACCOUNT.PROFILE.AVATAR.001-R10)', async () => {
    mockGetMyProfile.mockResolvedValue({
      displayName: 'Tester',
      email: 'tester@example.com',
      avatarId: '🙂',
    });
    mockSaveAvatar.mockResolvedValue(true);

    await renderAccount();
    await screen.findByText('Tester');

    await fireEvent.press(screen.getByTestId('account-avatar'));
    await fireEvent.press(await screen.findByTestId('m3e-avatar-option-🐱'));

    expect(await screen.findByText('account.avatarSaved')).toBeTruthy();
    expect(screen.queryByTestId('m3e-avatar-option-🐱')).toBeNull();

    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i7_0:action'));

    expect(mockSaveAvatar).toHaveBeenLastCalledWith('🙂');
    expect(await screen.findByText('account.avatarReverted')).toBeTruthy();
  });

  it('shows a newly saved avatar immediately', async () => {
    mockGetMyProfile.mockResolvedValue({
      displayName: 'Tester',
      email: 'tester@example.com',
      avatarId: '🙂',
    });
    mockSaveAvatar.mockResolvedValue({ success: true });

    await renderAccount();
    await screen.findByText('Tester');
    expect(screen.getAllByText('🙂')).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('account-avatar'));
    await fireEvent.press(await screen.findByTestId('m3e-avatar-option-🐱'));

    // The selection closes on save (ACCOUNT.PROFILE.AVATAR.001-R10), so the
    // new avatar shows only in the hero.
    await waitFor(() => expect(screen.getAllByText('🐱')).toHaveLength(1));
    expect(mockSaveAvatar).toHaveBeenCalledWith('🐱');
  });

  it('toggles the system theme', async () => {
    await renderAccount();
    await openSettings();

    await fireEvent(screen.getByTestId('m3e-ac_settings:i8_0'), 'valueChange', true);

    expect(mockSetThemeMode).toHaveBeenCalledWith('system');
  });

  it('shows the Light/Dark choice only while the system option is off', async () => {
    await renderAccount();
    await openSettings();

    expect(screen.getByTestId('m3e-ac_settings:i10_0')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('m3e-ac_settings:i10_0:1'));
    expect(mockSetThemeMode).toHaveBeenCalledWith('dark');
  });

  it('hides the Light/Dark choice while the system theme is active', async () => {
    mockPreferences = { ...mockPreferences, themeMode: 'system' };
    await renderAccount();
    await openSettings();

    expect(screen.queryByTestId('m3e-ac_settings:i10_0')).toBeNull();
    expect(screen.queryByTestId('m3e-ac_settings:i9_0')).toBeNull();
  });

  it('selects the default offers view (OFFERS.MODE.SWITCH.001-R8)', async () => {
    await renderAccount();
    await openSettings();

    await fireEvent.press(screen.getByTestId('m3e-ac_settings:i7_0:1'));

    expect(mockSetDefaultPresentation).toHaveBeenCalledWith('map');
  });

  it('selects a language and a navigation mode on the same settings frame', async () => {
    await renderAccount();
    await openSettings();

    await fireEvent.press(screen.getByTestId('m3e-ac_settings:i5_0:1'));
    expect(mockSetLanguage).toHaveBeenCalledWith('es');

    await fireEvent.press(screen.getByTestId('m3e-ac_settings:i3_0:1'));
    expect(mockSetNavigationMode).toHaveBeenCalledWith('car');
  });

  it('logs out from the profile frame', async () => {
    await renderAccount();
    await screen.findByText('Tester');

    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i6_0'));

    expect(mockLogout).toHaveBeenCalled();
  });

  it('opens the selected offer for editing', async () => {
    await renderAccount();
    await screen.findByText('Tester');

    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i5_0'));
    await screen.findByText('Main Street Cafe');
    // The card carries its own edit control; no intermediate actions view remains.
    await fireEvent.press(screen.getByTestId('m3e-ac_my_offers-row-0:trailing'));

    expect(mockOpenAddOffer).toHaveBeenCalledWith('o1');
  });

  it('removes an offer through the designed confirmation dialog', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await renderAccount();
    await screen.findByText('Tester');

    await fireEvent.press(screen.getByTestId('m3e-ac_profile:i5_0'));
    await screen.findByText('Main Street Cafe');
    // The card carries its own remove control; no intermediate actions view remains.
    await fireEvent.press(screen.getByTestId('m3e-ac_my_offers-row-0:secondary'));

    expect(screen.getByText('account.removePrompt')).toBeTruthy();
    expect(screen.getByTestId('account-remove-cancel')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('account-remove-confirm'));

    await waitFor(() => expect(mockDeleteOffer).toHaveBeenCalledWith('o1'));
    expect(await screen.findByText('account.offerRemoved')).toBeTruthy();
    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});
