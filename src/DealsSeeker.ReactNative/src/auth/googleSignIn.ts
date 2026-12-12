/**
 * ACCOUNT.AUTH.GOOGLE.001: the identity token comes from the platform account flow, never from
 * the app. The action itself is always presented on Login (R1); only the provider flow depends
 * on configuration.
 *
 * The provider module is loaded on first use, so an unconfigured build never evaluates it.
 */
import { Platform } from 'react-native';

const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

const clientId = Platform.select({
  android: androidClientId,
  ios: iosClientId,
  default: webClientId,
});

export type GoogleSignInOutcome =
  | { kind: 'token'; idToken: string }
  | { kind: 'cancelled' }
  | { kind: 'failed' };

/** True while at least one client identifier is configured for the running platform (R1). */
export function isGoogleSignInConfigured(): boolean {
  return Boolean(clientId);
}

interface PromptResult {
  type: string;
  params?: { id_token?: string };
  authentication?: { idToken?: string } | null;
}

interface AuthSessionModule {
  AuthRequest: new (config: Record<string, unknown>) => {
    promptAsync: (discovery: { authorizationEndpoint: string }) => Promise<PromptResult>;
  };
  ResponseType: { IdToken: string };
  makeRedirectUri: (options: { scheme?: string; path?: string }) => string;
}

function loadAuthSession(): AuthSessionModule {
  // Loaded lazily: an unconfigured build never evaluates the provider.
  return require('expo-auth-session') as AuthSessionModule;
}

function createNonce(): string {
  try {
    const { randomUUID } = require('expo-crypto') as { randomUUID: () => string };
    return randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

/**
 * Runs the platform Google account flow (R2). A cancelled flow is reported as cancelled so the
 * caller stays silent instead of announcing an error (R6).
 */
export async function requestGoogleIdToken(): Promise<GoogleSignInOutcome> {
  if (!clientId) {
    return { kind: 'failed' };
  }

  try {
    const { AuthRequest, ResponseType, makeRedirectUri } = loadAuthSession();
    const request = new AuthRequest({
      clientId,
      redirectUri: makeRedirectUri({ scheme: 'dealsseeker', path: 'google-auth' }),
      responseType: ResponseType.IdToken,
      scopes: ['openid', 'profile', 'email'],
      extraParams: { nonce: createNonce() },
    });
    const result = await request.promptAsync({
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    });

    if (result.type === 'cancel' || result.type === 'dismiss') {
      return { kind: 'cancelled' };
    }

    const idToken = result.params?.id_token ?? result.authentication?.idToken;
    return result.type === 'success' && idToken ? { kind: 'token', idToken } : { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
