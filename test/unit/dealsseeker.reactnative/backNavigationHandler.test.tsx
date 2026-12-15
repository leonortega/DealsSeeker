import { BackHandler } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackNavigationHandler } from '../../../src/DealsSeeker.ReactNative/src/components/BackNavigationHandler';
import { resolveTheme } from '../../../src/DealsSeeker.ReactNative/src/utils/theme';

let mockState = {
  activeTab: 'offers' as 'offers' | 'suggestions' | 'account',
  immersiveOffers: false,
  isAuthenticated: true,
  overlayRoute: null as { name: string } | null,
  palette: resolveTheme('system', 'light', 'tangerine'),
  reportDraft: null as object | null,
  closeImmersiveOffers: jest.fn(),
  closeOverlay: jest.fn(),
  clearReportDraft: jest.fn(),
  t: (key: string) => key,
};

let mockPathname = '/(tabs)/offers';
const mockRouter = { canGoBack: jest.fn(() => false), back: jest.fn() };

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => mockState,
}));

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  usePathname: () => mockPathname,
}));

describe('BackNavigationHandler (APP.SHELL.001-R18)', () => {
  let handler: (() => boolean) | undefined;
  let addEventListener: jest.SpyInstance;

  async function back(): Promise<boolean> {
    let consumed = false;
    await act(async () => {
      consumed = handler?.() ?? false;
    });
    return consumed;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockState = {
      activeTab: 'offers',
      immersiveOffers: false,
      isAuthenticated: true,
      overlayRoute: null,
      palette: resolveTheme('system', 'light', 'tangerine'),
      reportDraft: null,
      closeImmersiveOffers: jest.fn(),
      closeOverlay: jest.fn(),
      clearReportDraft: jest.fn(),
      t: (key: string) => key,
    };
    mockPathname = '/(tabs)/offers';
    handler = undefined;
    addEventListener = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, next) => {
      handler = next as () => boolean;
      return { remove: jest.fn() };
    });
    jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('asks before leaving the app from the Offers view', async () => {
    await render(<BackNavigationHandler />);

    expect(addEventListener).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));
    expect(await back()).toBe(true);
    // The exit confirmation is the shared Material 3 dialog (APP.M3E.001-R14).
    expect(screen.getByTestId('app-exit-confirm')).toBeTruthy();
    expect(screen.getByTestId('app-exit-cancel')).toBeTruthy();
    expect(BackHandler.exitApp).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('app-exit-confirm'));
    expect(BackHandler.exitApp).toHaveBeenCalledTimes(1);
  });

  it('returns the immersive feed to the standard view first', async () => {
    mockState.immersiveOffers = true;
    await render(<BackNavigationHandler />);

    expect(await back()).toBe(true);
    expect(mockState.closeImmersiveOffers).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('app-exit-confirm')).toBeNull();
  });

  it('closes an open overlay or report draft instead of leaving them to the platform', async () => {
    mockState.overlayRoute = { name: 'add-offer' };
    const overlayView = await render(<BackNavigationHandler />);
    expect(await back()).toBe(true);
    expect(mockState.closeOverlay).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('app-exit-confirm')).toBeNull();
    await overlayView.unmount();

    mockState.overlayRoute = null;
    mockState.reportDraft = { offerId: 'o1' };
    const reportView = await render(<BackNavigationHandler />);
    expect(await back()).toBe(true);
    expect(mockState.clearReportDraft).toHaveBeenCalledTimes(1);
    await reportView.unmount();

    mockState.reportDraft = null;
    mockState.activeTab = 'suggestions';
    await render(<BackNavigationHandler />);
    expect(await back()).toBe(false);

    expect(screen.queryByTestId('app-exit-confirm')).toBeNull();
  });

  it('renders no competing chrome', async () => {
    const view = await render(<BackNavigationHandler />);
    expect(view.toJSON()).toBeNull();
  });
});
