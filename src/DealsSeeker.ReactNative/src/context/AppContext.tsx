import {
  PropsWithChildren,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { AppState, useColorScheme } from 'react-native';
import * as Localization from 'expo-localization';
import { RequestOptions, createDealsSeekerApi } from '../api/client';
import { apiConfig } from '../api/config';
import {
  AuthSessionDto,
  Language,
  MainTab,
  OfferItemDto,
  OfferReportDraft,
  DefaultOffersView,
  ThemeMode,
  UserPreferences,
  UserProfileDto,
} from '../api/types';
import {
  DEFAULT_PREFERENCES,
  clearSession,
  loadPreferences,
  loadSearchAccelerators,
  loadSession,
  savePreferences,
  saveSearchAccelerators,
  saveSession,
} from '../utils/storage';
import { translate } from '../utils/translations';
import { resolveTheme } from '../utils/theme';
import { DEFAULT_AVATAR_ID } from '../utils/avatars';

const STARTUP_SAFETY_CAP_MS = 800;

type AuthScreen = 'login' | 'register';
type OverlayRoute = { name: 'add-offer'; offerId?: string } | null;

export interface SearchPreset {
  id: string;
  radiusMeters: number;
  favoritesOnly: boolean;
  showReported: boolean;
  showUnavailable: boolean;
}

/** Search inputs shared by the Offers view and the Search footer destination (APP.SHELL.001-R39). */
export interface SearchSlice {
  query: string;
  radiusMeters: number;
  favoritesOnly: boolean;
  showReported: boolean;
  showUnavailable: boolean;
  recentSearches: string[];
  presets: SearchPreset[];
  revision: number;
  setQuery: Dispatch<SetStateAction<string>>;
  setRadiusMeters: Dispatch<SetStateAction<number>>;
  setFavoritesOnly: Dispatch<SetStateAction<boolean>>;
  setShowReported: Dispatch<SetStateAction<boolean>>;
  setShowUnavailable: Dispatch<SetStateAction<boolean>>;
  setRecentSearches: Dispatch<SetStateAction<string[]>>;
  setPresets: Dispatch<SetStateAction<SearchPreset[]>>;
  /** Applies the search; `queryOverride` records a query the state has not committed yet. */
  apply: (queryOverride?: string) => void;
}

interface AppContextValue {
  authScreen: AuthScreen;
  overlayRoute: OverlayRoute;
  activeTab: MainTab;
  bootstrapped: boolean;
  session: AuthSessionDto | null;
  sessionNotice: string | null;
  isAuthenticated: boolean;
  guestMode: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  preferences: UserPreferences;
  search: SearchSlice;
  palette: ReturnType<typeof resolveTheme>;
  reportDraft: OfferReportDraft | null;
  openSheet: () => void;
  closeSheet: () => void;
  runOperation: <T>(operationKey: string | null, task: () => Promise<T>) => Promise<T>;
  api: ReturnType<typeof createDealsSeekerApi>;
  t: (key: string) => string;
  showRegister: () => void;
  showLogin: () => void;
  openTab: (tab: MainTab) => void;
  openAddOffer: (offerId?: string) => void;
  immersiveOffers: boolean;
  openImmersiveOffers: () => void;
  closeImmersiveOffers: () => void;
  closeOverlay: () => void;
  /** Pending offer-detail request from another surface (for example Favorites' eye action). */
  detailOfferId: string | null;
  openDetail: (offerId: string) => void;
  clearDetailRequest: () => void;
  setReportDraft: (offer: OfferItemDto | null) => void;
  clearReportDraft: () => void;
  setThemeMode: (themeMode: ThemeMode) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setNavigationMode: (mode: UserPreferences['navigationMode']) => Promise<void>;
  setDefaultPresentation: (mode: DefaultOffersView) => Promise<void>;
  avatarId: string;
  saveAvatar: (avatarId: string) => Promise<boolean>;
  setSession: (session: AuthSessionDto) => Promise<void>;
  logout: () => Promise<void>;
}

export const AppContext = createContext<AppContextValue | null>(null);

export interface AppStatusValue {
  loadingCount: number;
  sheetCount: number;
  pendingOperations: string[];
  isPending: (operationKey: string) => boolean;
}

export const AppStatusContext = createContext<AppStatusValue | null>(null);

function resolveDeviceLanguage(): Language {
  const locale = Localization.getLocales()[0];
  return locale?.languageCode?.toLowerCase() === 'es' ? 'es' : 'en';
}

export function AppProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [bootstrapped, setBootstrapped] = useState(false);
  const [session, setSessionState] = useState<AuthSessionDto | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    ...DEFAULT_PREFERENCES,
    language: resolveDeviceLanguage(),
  });
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');
  const [guestMode, setGuestMode] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTab>('offers');
  const [overlayRoute, setOverlayRoute] = useState<OverlayRoute>(null);
  const [detailOfferId, setDetailOfferId] = useState<string | null>(null);
  // Approved default per OFFERS.MODE.SWITCH.001-R4 and OFFERS.FEED.IMMERSIVE.001-R43.
  const [immersiveOffers, setImmersiveOffers] = useState(true);
  const [sheetCount, setSheetCount] = useState(0);
  const openSheet = useCallback(() => setSheetCount((count) => count + 1), []);
  const closeSheet = useCallback(() => setSheetCount((count) => Math.max(0, count - 1)), []);
  const [loadingCount, setLoadingCount] = useState(0);
  const [pendingOperations, setPendingOperations] = useState<string[]>([]);
  const [cachedProfile, setCachedProfile] = useState<UserProfileDto | null>(null);
  const [reportDraft, setReportDraftState] = useState<OfferReportDraft | null>(null);
  const [avatarId, setAvatarId] = useState<string>(DEFAULT_AVATAR_ID);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchRadiusMeters, setSearchRadiusMeters] = useState(1500);
  const [searchFavoritesOnly, setSearchFavoritesOnly] = useState(false);
  // Both visibility filters start on (OFFERS.SEARCH.VISIBILITY.001-R1).
  const [searchShowReported, setSearchShowReported] = useState(true);
  const [searchShowUnavailable, setSearchShowUnavailable] = useState(true);
  const [searchRecentSearches, setSearchRecentSearches] = useState<string[]>([]);
  const [searchPresets, setSearchPresets] = useState<SearchPreset[]>([]);
  const [searchRevision, setSearchRevision] = useState(0);
  // Applying from the Search destination records the query as a recent (OFFERS.SEARCH.RECENTS.001-R1/R5).
  const applySearch = useCallback(
    (queryOverride?: string) => {
      const value = (queryOverride ?? searchQuery).trim();
      if (value.length >= 2 && value.length <= 200) {
        setSearchRecentSearches((current) =>
          [value, ...current.filter((entry) => entry.toLowerCase() !== value.toLowerCase())].slice(0, 5)
        );
      }
      setSearchRevision((revision) => revision + 1);
    },
    [searchQuery]
  );
  // Recent searches and presets persist per account in the same secure
  // storage as preferences (OFFERS.SEARCH.RECENTS.001-R7/R12).
  const acceleratorUserId = session?.userId ?? null;
  const acceleratorsLoadedFor = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void loadSearchAccelerators(acceleratorUserId).then(({ recentSearches, presets }) => {
      if (!active) {
        return;
      }
      setSearchRecentSearches(recentSearches);
      setSearchPresets(presets);
      acceleratorsLoadedFor.current = acceleratorUserId ?? 'global';
    });
    return () => {
      active = false;
    };
  }, [acceleratorUserId]);

  useEffect(() => {
    if (acceleratorsLoadedFor.current !== (acceleratorUserId ?? 'global')) {
      return;
    }
    void saveSearchAccelerators(
      { recentSearches: searchRecentSearches, presets: searchPresets },
      acceleratorUserId
    );
  }, [acceleratorUserId, searchRecentSearches, searchPresets]);

  const persistPreferences = useCallback(
    async (nextPreferences: UserPreferences, nextUserId?: string | null) => {
      setPreferences(nextPreferences);
      await savePreferences(nextPreferences, nextUserId ?? session?.userId);
    },
    [session?.userId]
  );

  const handleUnauthorized = useCallback(async () => {
    await clearSession();
    setSessionState(null);
    setCachedProfile(null);
    setOverlayRoute(null);
    setActiveTab('offers');
    setAuthScreen('login');
    setSessionNotice('account.sessionExpired');
  }, []);

  /**
   * Runs an operation.
   *
   * When an operation key is supplied the operation is tracked as a scoped, non-blocking
   * indicator, so the user can keep interacting while a lookup is in flight. Without a key the
   * operation shows the global blocking indicator.
   */
  const runOperation = useCallback(async <T,>(operationKey: string | null, task: () => Promise<T>) => {
    if (operationKey) {
      setPendingOperations((current) => [...current, operationKey]);
    } else {
      setLoadingCount((current) => current + 1);
    }

    try {
      return await task();
    } finally {
      if (operationKey) {
        // Keep the same array identity when the key is already gone, so a
        // completion never forces a rerender on its own (update-depth guard).
        setPendingOperations((current) =>
          current.includes(operationKey) ? current.filter((key) => key !== operationKey) : current
        );
      } else {
        setLoadingCount((current) => Math.max(0, current - 1));
      }
    }
  }, []);

  const isPending = useCallback(
    (operationKey: string) => pendingOperations.includes(operationKey),
    [pendingOperations]
  );

  const apiBase = useMemo(
    () =>
      createDealsSeekerApi({
        baseUrl: apiConfig.baseUrl,
        getAccessToken: () => session?.accessToken ?? null,
        onUnauthorized: handleUnauthorized,
      }),
    [session?.accessToken, handleUnauthorized]
  );

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await apiBase.getMyProfile();
      if (!profile) {
        await handleUnauthorized();
        return;
      }
      setCachedProfile(profile);
      setAvatarId(profile.avatarId ?? DEFAULT_AVATAR_ID);
    } catch {
      // A transient failure must not discard a valid session.
    }
  }, [apiBase, handleUnauthorized]);

  useEffect(() => {
    if (!bootstrapped || !session?.accessToken) {
      return;
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshProfile();
      }
    });

    return () => subscription.remove();
  }, [bootstrapped, refreshProfile, session?.accessToken]);

  // Profile-dependent controls settle after the first frame instead of holding it up.
  useEffect(() => {
    if (!bootstrapped || !session?.accessToken) {
      return;
    }
    void refreshProfile();
  }, [bootstrapped, refreshProfile, session?.accessToken]);

  const api: ReturnType<typeof createDealsSeekerApi> = useMemo(
    () => ({
      registerUser: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.registerUser(requestBody, requestOptions)),
      login: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.login(requestBody, requestOptions)),
      loginWithGoogle: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.loginWithGoogle(requestBody, requestOptions)),
      requestPasswordReset: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.requestPasswordReset(requestBody, requestOptions)),
      logout: (requestOptions) => runOperation(null, () => apiBase.logout(requestOptions)),
      getMyProfile: (requestOptions) =>
        runOperation(null, async () => {
          const cached = cachedProfile;
          if (cached && cached.userId === session?.userId) {
            return cached;
          }

          const profile = await apiBase.getMyProfile(requestOptions);
          if (profile) {
            setCachedProfile(profile);
          }
          return profile;
        }),
      getMyOffers: (requestOptions) =>
        runOperation(null, () => apiBase.getMyOffers(requestOptions)),
      getMyOfferDraft: (offerId, requestOptions) =>
        runOperation(null, () => apiBase.getMyOfferDraft(offerId, requestOptions)),
      setMyAvatar: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.setMyAvatar(requestBody, requestOptions)),
      // Scoped like 'offers-search': the comments sheet and the detail preview
      // own their loading presentation (skeletons, OFFERS.COMMENTS.001-R24), so
      // comment calls never raise the global blocking overlay over the offers.
      getOfferComments: (offerId, limit, after, requestOptions) =>
        runOperation('offer-comments', () => apiBase.getOfferComments(offerId, limit, after, requestOptions)),
      createOfferComment: (offerId, requestBody, requestOptions) =>
        runOperation('offer-comments', () => apiBase.createOfferComment(offerId, requestBody, requestOptions)),
      updateOfferComment: (offerId, commentId, requestBody, requestOptions) =>
        runOperation('offer-comments', () => apiBase.updateOfferComment(offerId, commentId, requestBody, requestOptions)),
      deleteOfferComment: (offerId, commentId, requestOptions) =>
        runOperation('offer-comments', () => apiBase.deleteOfferComment(offerId, commentId, requestOptions)),
      searchOffers: (requestBody, requestOptions) =>
        runOperation('offers-search', () => apiBase.searchOffers(requestBody, requestOptions)),
      voteOfferAvailability: (offerId, requestBody, requestOptions) =>
        runOperation(null, () => apiBase.voteOfferAvailability(offerId, requestBody, requestOptions)),
      reportOffer: (offerId, requestBody, requestOptions) =>
        runOperation(null, () => apiBase.reportOffer(offerId, requestBody, requestOptions)),
      setOfferFavorite: (offerId, requestBody, requestOptions) =>
        runOperation(null, () => apiBase.setOfferFavorite(offerId, requestBody, requestOptions)),
      createOffer: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.createOffer(requestBody, requestOptions)),
      updateOffer: (offerId, requestBody, requestOptions) =>
        runOperation(null, () => apiBase.updateOffer(offerId, requestBody, requestOptions)),
      deleteOffer: (offerId, requestOptions) =>
        runOperation(null, () => apiBase.deleteOffer(offerId, requestOptions)),
      searchLocations: (query, requestOptions) =>
        runOperation('locations-search', () => apiBase.searchLocations(query, requestOptions)),
      // Scoped like the searches: a reverse lookup is a background refinement
      // of a label the caller already framed (skeleton, locating notice or a
      // pinned fallback), so it must never raise the blocking overlay over
      // another destination's loading state (APP.SHELL.001-R30).
      reverseLocation: (lat, lng, requestOptions) =>
        runOperation('reverse-location', () => apiBase.reverseLocation(lat, lng, requestOptions)),
      submitSuggestion: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.submitSuggestion(requestBody, requestOptions)),
      submitReport: (requestBody, requestOptions) =>
        runOperation(null, () => apiBase.submitReport(requestBody, requestOptions)),
    }),
    [apiBase, runOperation, cachedProfile, session?.userId]
  );

  const translateKey = useCallback((key: string) => translate(preferences.language, key), [preferences.language]);

  useEffect(() => {
    let isMounted = true;
    let capTimer: ReturnType<typeof setTimeout> | null = null;

    async function bootstrap() {
      const deviceLanguage = resolveDeviceLanguage();
      const safetyCap = new Promise<null>((resolve) => {
        capTimer = setTimeout(() => resolve(null), STARTUP_SAFETY_CAP_MS);
      });
      const readiness = (async () => {
        const storedSession = await loadSession<AuthSessionDto>();
        const loadedPreferences = await loadPreferences(deviceLanguage, storedSession?.userId);
        return { storedSession, loadedPreferences };
      })();

      const outcome = await Promise.race([
        readiness.then((result) => ({ ...result, timedOut: false })),
        safetyCap.then(() => ({ storedSession: null, loadedPreferences: null, timedOut: true })),
      ]);

      if (capTimer) {
        clearTimeout(capTimer);
      }
      if (!isMounted) {
        return;
      }

      setSessionState(outcome.storedSession ?? null);
      const nextPreferences = outcome.loadedPreferences ?? { ...DEFAULT_PREFERENCES, language: deviceLanguage };
      setPreferences(nextPreferences);
      // The saved default view selects the presentation on cold start
      // (OFFERS.MODE.SWITCH.001-R4).
      setImmersiveOffers(nextPreferences.defaultPresentation !== 'map');
      setAvatarId(DEFAULT_AVATAR_ID);
      setAuthScreen('login');
      setActiveTab('offers');
      setBootstrapped(true);
    }

    void bootstrap();

    return () => {
      isMounted = false;
      if (capTimer) {
        clearTimeout(capTimer);
      }
    };
  }, []);

  const setSession = useCallback(async (nextSession: AuthSessionDto) => {
    await saveSession(nextSession);
    const nextPreferences = await loadPreferences(resolveDeviceLanguage(), nextSession.userId);
    setSessionState(nextSession);
    setGuestMode(false);
    setSessionNotice(null);
    setPreferences(nextPreferences);
    setImmersiveOffers(nextPreferences.defaultPresentation !== 'map');
    try {
      const profileApi = createDealsSeekerApi({
        baseUrl: apiConfig.baseUrl,
        getAccessToken: () => nextSession.accessToken,
      });
      const profile = await profileApi.getMyProfile();
      setAvatarId(profile?.avatarId ?? DEFAULT_AVATAR_ID);
    } catch {
      setAvatarId(DEFAULT_AVATAR_ID);
    }
    setAuthScreen('login');
    setActiveTab('offers');
    setImmersiveOffers(true);
    setOverlayRoute(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      await clearSession();
      setSessionState(null);
      setGuestMode(false);
      setSessionNotice(null);
      setCachedProfile(null);
      setOverlayRoute(null);
      setActiveTab('offers');
      setAuthScreen('login');
    }
  }, [api]);

  const saveAvatar = useCallback(async (nextAvatarId: string) => {
    const result = await api.setMyAvatar({ avatarId: nextAvatarId });
    if (result.success) {
      setAvatarId(nextAvatarId);
      return true;
    }

    return false;
  }, [api]);

  const setReportDraft = useCallback((offer: OfferItemDto | null) => {
    if (!offer) {
      setReportDraftState(null);
      return;
    }

    const now = new Date().toISOString();
    const userId = session?.userId ?? translate(preferences.language, 'common.unknown');
    // The form starts empty: no machine timestamp or identifier may appear in
    // user-facing text (REPORTS.REASONS.001-R7); the stamp stays in the payload.
    const initialMessage = '';

    setReportDraftState({
      offer,
      userId,
      reportedAtUtc: now,
      initialMessage,
    });
  }, [preferences.language, session?.userId]);

  const value: AppContextValue = useMemo(() => ({
    authScreen,
    overlayRoute,
    activeTab,
    bootstrapped,
    session,
    sessionNotice,
    isAuthenticated: Boolean(session?.accessToken),
    guestMode,
    enterGuestMode: () => setGuestMode(true),
    exitGuestMode: () => {
      setGuestMode(false);
      setAuthScreen('login');
    },
    preferences,
    search: {
      query: searchQuery,
      radiusMeters: searchRadiusMeters,
      favoritesOnly: searchFavoritesOnly,
      showReported: searchShowReported,
      showUnavailable: searchShowUnavailable,
      recentSearches: searchRecentSearches,
      presets: searchPresets,
      revision: searchRevision,
      setQuery: setSearchQuery,
      setRadiusMeters: setSearchRadiusMeters,
      setFavoritesOnly: setSearchFavoritesOnly,
      setShowReported: setSearchShowReported,
      setShowUnavailable: setSearchShowUnavailable,
      setRecentSearches: setSearchRecentSearches,
      setPresets: setSearchPresets,
      apply: applySearch,
    },
    palette: resolveTheme(
      preferences.themeMode,
      systemScheme === 'light' ? 'light' : systemScheme === 'dark' ? 'dark' : null
    ),
    reportDraft,
    openSheet,
    closeSheet,
    runOperation,
    api,
    t: translateKey,
    showRegister: () => {
      // Choosing an account from a guest session opens the auth entry instead of
      // staying in discovery; the search context is kept for the return
      // (OFFERS.GUEST.001-R5/R6, APP.SHELL.001-R2).
      setGuestMode(false);
      setAuthScreen('register');
    },
    showLogin: () => {
      setGuestMode(false);
      setAuthScreen('login');
    },
    openTab: (tab) => {
      setOverlayRoute(null);
      setActiveTab(tab);
    },
    immersiveOffers,
    openImmersiveOffers: () => setImmersiveOffers(true),
    closeImmersiveOffers: () => setImmersiveOffers(false),
    openAddOffer: (offerId) =>
      setOverlayRoute({
        name: 'add-offer',
        offerId: typeof offerId === 'string' ? offerId : undefined,
      }),
    closeOverlay: () => setOverlayRoute(null),
    detailOfferId,
    openDetail: (offerId) => setDetailOfferId(offerId),
    clearDetailRequest: () => setDetailOfferId(null),
    setReportDraft,
    clearReportDraft: () => setReportDraftState(null),
    setThemeMode: async (themeMode) => {
      const nextPreferences = { ...preferences, themeMode };
      await persistPreferences(nextPreferences);
    },
    setLanguage: async (language) => {
      const nextPreferences = { ...preferences, language };
      await persistPreferences(nextPreferences);
    },
    setNavigationMode: async (navigationMode) => {
      const nextPreferences = { ...preferences, navigationMode };
      await persistPreferences(nextPreferences);
    },
    setDefaultPresentation: async (defaultPresentation) => {
      const nextPreferences = { ...preferences, defaultPresentation };
      await persistPreferences(nextPreferences);
      // Choosing a default also switches the current presentation now
      // (OFFERS.MODE.SWITCH.001-R8).
      setImmersiveOffers(defaultPresentation !== 'map');
    },
    avatarId,
    saveAvatar,
    setSession,
    logout,
  }), [
    authScreen,
    overlayRoute,
    detailOfferId,
    activeTab,
    bootstrapped,
    session,
    sessionNotice,
    guestMode,
    preferences,
    searchQuery,
    searchRadiusMeters,
    searchFavoritesOnly,
    searchShowReported,
    searchShowUnavailable,
    searchRecentSearches,
    searchPresets,
    searchRevision,
    applySearch,
    systemScheme,
    reportDraft,
    openSheet,
    closeSheet,
    runOperation,
    api,
    translateKey,
    immersiveOffers,
    setReportDraft,
    persistPreferences,
    avatarId,
    saveAvatar,
    setSession,
    logout,
  ]);

  const statusValue: AppStatusValue = useMemo(
    () => ({ loadingCount, sheetCount, pendingOperations, isPending }),
    [loadingCount, sheetCount, pendingOperations, isPending]
  );

  return (
    <AppStatusContext.Provider value={statusValue}>
      <AppContext.Provider value={value}>{children}</AppContext.Provider>
    </AppStatusContext.Provider>
  );
}
