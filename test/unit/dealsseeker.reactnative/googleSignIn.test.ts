/**
 * ACCOUNT.AUTH.GOOGLE.001: the entry point exists only while its client identifiers are
 * configured, and the identity token comes from the platform account flow.
 */
describe('Google sign-in entry (ACCOUNT.AUTH.GOOGLE.001)', () => {
  const clientModule = '../../../src/DealsSeeker.ReactNative/src/auth/googleSignIn';

  beforeEach(() => {
    jest.resetModules();
    delete process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  });

  afterEach(() => {
    delete process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  });

  it('stays unconfigured while no client identifier is set (R1)', () => {
    const { isGoogleSignInConfigured, requestGoogleIdToken } = require(clientModule);

    expect(isGoogleSignInConfigured()).toBe(false);
    expect(requestGoogleIdToken).toBeDefined();
  });

  it('reports a failure instead of throwing while it is unconfigured', async () => {
    const { requestGoogleIdToken } = require(clientModule);

    await expect(requestGoogleIdToken()).resolves.toEqual({ kind: 'failed' });
  });

  it('returns the provider identity token when the flow succeeds', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID = 'android-client';
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client';
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'web-client';
    const promptAsync = jest.fn().mockResolvedValue({ type: 'success', params: { id_token: 'id-token' } });
    jest.doMock('expo-auth-session', () => ({
      AuthRequest: jest.fn().mockImplementation(() => ({ promptAsync })),
      ResponseType: { IdToken: 'id_token' },
      makeRedirectUri: () => 'dealsseeker://google-auth',
    }));
    jest.doMock('expo-crypto', () => ({ randomUUID: () => 'nonce' }));

    const { isGoogleSignInConfigured, requestGoogleIdToken } = require(clientModule);

    expect(isGoogleSignInConfigured()).toBe(true);
    await expect(requestGoogleIdToken()).resolves.toEqual({ kind: 'token', idToken: 'id-token' });
    expect(promptAsync).toHaveBeenCalledTimes(1);
  });

  it('reports a cancelled flow silently (R6)', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID = 'android-client';
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client';
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'web-client';
    jest.doMock('expo-auth-session', () => ({
      AuthRequest: jest.fn().mockImplementation(() => ({
        promptAsync: jest.fn().mockResolvedValue({ type: 'dismiss' }),
      })),
      ResponseType: { IdToken: 'id_token' },
      makeRedirectUri: () => 'dealsseeker://google-auth',
    }));
    jest.doMock('expo-crypto', () => ({ randomUUID: () => 'nonce' }));

    const { requestGoogleIdToken } = require(clientModule);

    await expect(requestGoogleIdToken()).resolves.toEqual({ kind: 'cancelled' });
  });

  it('reports a failure when the provider returns no identity token (R7)', async () => {
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID = 'android-client';
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = 'ios-client';
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = 'web-client';
    jest.doMock('expo-auth-session', () => ({
      AuthRequest: jest.fn().mockImplementation(() => ({
        promptAsync: jest.fn().mockResolvedValue({ type: 'success', params: {} }),
      })),
      ResponseType: { IdToken: 'id_token' },
      makeRedirectUri: () => 'dealsseeker://google-auth',
    }));
    jest.doMock('expo-crypto', () => ({ randomUUID: () => 'nonce' }));

    const { requestGoogleIdToken } = require(clientModule);

    await expect(requestGoogleIdToken()).resolves.toEqual({ kind: 'failed' });
  });
});
