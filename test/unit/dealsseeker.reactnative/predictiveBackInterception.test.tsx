import { Alert, Platform } from 'react-native';
import { act, render } from '@testing-library/react-native';

const mockListeners: Array<() => void> = [];
const mockSetEnabled = jest.fn();

jest.mock('expo', () => {
  const actual = jest.requireActual('expo');
  return {
    ...actual,
    requireOptionalNativeModule: (name: string) =>
      name === 'DealsSeekerBack'
        ? {
            addListener: (_event: string, listener: () => void) => {
              mockListeners.push(listener);
              return { remove: jest.fn() };
            },
            setEnabled: mockSetEnabled,
          }
        : null,
  };
});

let mockState = {
  activeTab: 'offers',
  immersiveOffers: false,
  isAuthenticated: true,
  overlayRoute: null as { name: string } | null,
  reportDraft: null as object | null,
  closeImmersiveOffers: jest.fn(),
  t: (key: string) => key,
};

jest.mock('../../../src/DealsSeeker.ReactNative/src/hooks/useApp', () => ({
  useApp: () => mockState,
}));

import { BackNavigationHandler } from '../../../src/DealsSeeker.ReactNative/src/components/BackNavigationHandler';

describe('predictive Back through OnBackInvokedCallback (APP.SHELL.001-R18)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListeners.length = 0;
    mockState = {
      activeTab: 'offers',
      immersiveOffers: false,
      isAuthenticated: true,
      overlayRoute: null,
      reportDraft: null,
      closeImmersiveOffers: jest.fn(),
      t: (key: string) => key,
    };
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('enables the platform callback while the shell answers Back', async () => {
    await render(<BackNavigationHandler />);

    expect(mockSetEnabled).toHaveBeenCalledWith(true);
    expect(mockListeners).toHaveLength(1);
  });

  it('asks before leaving when the platform invokes Back', async () => {
    await render(<BackNavigationHandler />);

    await act(async () => {
      mockListeners.forEach((listener) => listener());
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'app.exitTitle',
      'app.exitBody',
      expect.arrayContaining([expect.objectContaining({ text: 'app.exit' })])
    );
  });

  it('returns the immersive feed to the standard view on platform Back', async () => {
    mockState.immersiveOffers = true;
    await render(<BackNavigationHandler />);

    await act(async () => {
      mockListeners.forEach((listener) => listener());
    });

    expect(mockState.closeImmersiveOffers).toHaveBeenCalledTimes(1);
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('hands Back back to the platform while an overlay route is open', async () => {
    mockState.overlayRoute = { name: 'add-offer' };
    await render(<BackNavigationHandler />);

    expect(mockSetEnabled).toHaveBeenLastCalledWith(false);
  });
});
