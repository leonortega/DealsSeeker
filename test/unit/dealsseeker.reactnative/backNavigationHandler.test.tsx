import { Alert, BackHandler } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { BackNavigationHandler } from '../../../src/DealsSeeker.ReactNative/src/components/BackNavigationHandler';

let mockState = {
  activeTab: 'offers' as 'offers' | 'suggestions' | 'account',
  immersiveOffers: false,
  isAuthenticated: true,
  overlayRoute: null as { name: string } | null,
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
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('asks before leaving the app from the Offers view', async () => {
    await render(<BackNavigationHandler />);

    expect(addEventListener).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));
    expect(await back()).toBe(true);
    expect(Alert.alert).toHaveBeenCalledWith(
      'app.exitTitle',
      'app.exitBody',
      expect.arrayContaining([
        expect.objectContaining({ text: 'common.cancel' }),
        expect.objectContaining({ text: 'app.exit' }),
      ])
    );
    expect(BackHandler.exitApp).not.toHaveBeenCalled();

    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as Array<{ text: string; onPress?: () => void }>;
    const exit = buttons.find((button) => button.text === 'app.exit');
    await act(async () => exit?.onPress?.());
    expect(BackHandler.exitApp).toHaveBeenCalledTimes(1);
  });

  it('returns the immersive feed to the standard view first', async () => {
    mockState.immersiveOffers = true;
    await render(<BackNavigationHandler />);

    expect(await back()).toBe(true);
    expect(mockState.closeImmersiveOffers).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('closes an open overlay or report draft instead of leaving them to the platform', async () => {
    mockState.overlayRoute = { name: 'add-offer' };
    const overlayView = await render(<BackNavigationHandler />);
    expect(await back()).toBe(true);
    expect(mockState.closeOverlay).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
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

    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('renders no competing chrome', async () => {
    const view = await render(<BackNavigationHandler />);
    expect(view.toJSON()).toBeNull();
  });
});
