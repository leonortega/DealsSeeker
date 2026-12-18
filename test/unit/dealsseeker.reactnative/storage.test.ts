const STORAGE_PATH = '../../../src/DealsSeeker.ReactNative/src/utils/storage';

const store = new Map<string, string>();
const mockSecureStore = {
  getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    store.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    store.delete(key);
  }),
};

jest.mock('expo-secure-store', () => mockSecureStore);

describe('session and preference storage on native', () => {
  let storage: typeof import('../../../src/DealsSeeker.ReactNative/src/utils/storage');

  beforeEach(() => {
    jest.resetModules();
    store.clear();
    mockSecureStore.getItemAsync.mockClear();
    mockSecureStore.setItemAsync.mockClear();
    mockSecureStore.deleteItemAsync.mockClear();
    storage = require(STORAGE_PATH);
  });

  it('round-trips a session through secure storage', async () => {
    const session = { userId: 'usr-1', accessToken: 'tok-1' };
    await storage.saveSession(session);

    expect(await storage.loadSession()).toEqual(session);
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith('dealseeker.auth.session', JSON.stringify(session));
  });

  it('returns null and clears an unreadable session', async () => {
    store.set('dealseeker.auth.session', '{broken');

    expect(await storage.loadSession()).toBeNull();
    expect(store.has('dealseeker.auth.session')).toBe(false);
  });

  it('clears the session', async () => {
    await storage.saveSession({ token: 'x' });
    await storage.clearSession();

    expect(await storage.loadSession()).toBeNull();
  });

  it('loads normalized preference defaults', async () => {
    expect(await storage.loadPreferences('es')).toEqual(storage.DEFAULT_PREFERENCES);
    expect(await storage.loadPreferences('en')).toEqual({ ...storage.DEFAULT_PREFERENCES, language: 'en' });
  });

  it('normalizes stored preference values', async () => {
    store.set('dealseeker.theme.usr-1', 'dark');
    store.set('dealseeker.language.usr-1', 'es-AR');
    store.set('dealseeker.navigation.usr-1', 'car');
    store.set('dealseeker.presentation.usr-1', 'map');

    expect(await storage.loadPreferences('en', 'usr-1')).toEqual({
      themeMode: 'dark',
      language: 'es',
      navigationMode: 'car',
      defaultPresentation: 'map',
    });
  });

  it('saves preferences under a per-user key', async () => {
    await storage.savePreferences(
      { themeMode: 'light', language: 'es', navigationMode: 'car', defaultPresentation: 'map' },
      ' usr-1 '
    );

    expect(store.get('dealseeker.theme.usr-1')).toBe('light');
    expect(store.get('dealseeker.world.usr-1')).toBeUndefined();
    expect(store.get('dealseeker.language.usr-1')).toBe('es');
    expect(store.get('dealseeker.navigation.usr-1')).toBe('car');
    expect(store.get('dealseeker.presentation.usr-1')).toBe('map');
  });

  it('round-trips an Add Offer draft snapshot and stores it as JSON', async () => {
    const snapshot = {
      description: 'fresh coffee',
      tags: ['coffee'],
      images: [],
      location: { source: 'search', label: 'Main Street', position: { lat: 1.25, lng: 2.5 } },
      locationQuery: 'Main Street',
      locationConfirmed: true,
      mapCenter: { lat: 1.25, lng: 2.5 },
    };

    await storage.saveAddOfferDraft(snapshot);

    expect(await storage.loadAddOfferDraft()).toEqual(snapshot);
    expect(JSON.parse(store.get('dealseeker.addOffer.draft') ?? 'null')).toEqual(snapshot);
  });

  it('clears an unreadable Add Offer draft instead of returning broken data', async () => {
    store.set('dealseeker.addOffer.draft', '{broken');

    expect(await storage.loadAddOfferDraft()).toBeNull();
    expect(store.has('dealseeker.addOffer.draft')).toBe(false);
  });

  it('clears the stored Add Offer draft for good', async () => {
    await storage.saveAddOfferDraft({ description: 'draft', tags: [], images: [], location: null });

    await storage.clearAddOfferDraft();

    expect(await storage.loadAddOfferDraft()).toBeNull();
  });

  it('round-trips recent searches and presets per user in secure storage (OFFERS.SEARCH.RECENTS.001-R12)', async () => {
    const accelerators = {
      recentSearches: ['coffee', 'tacos'],
      presets: [{ id: 'p1', radiusMeters: 2500, favoritesOnly: true, showReported: false, showUnavailable: true }],
    };

    await storage.saveSearchAccelerators(accelerators, 'usr-1');

    expect(await storage.loadSearchAccelerators('usr-1')).toEqual(accelerators);
    expect(await storage.loadSearchAccelerators('usr-2')).toEqual({ recentSearches: [], presets: [] });
    expect(store.get('dealseeker.recents.usr-1')).toBe(JSON.stringify(accelerators.recentSearches));
    expect(store.get('dealseeker.presets.usr-1')).toBe(JSON.stringify(accelerators.presets));
  });

  it('stores guest accelerators under the global key and ignores unreadable data', async () => {
    await storage.saveSearchAccelerators({ recentSearches: ['tea'], presets: [] });

    expect(await storage.loadSearchAccelerators()).toEqual({ recentSearches: ['tea'], presets: [] });
    expect(store.has('dealseeker.recents.global')).toBe(true);

    store.set('dealseeker.recents.global', '{broken');
    store.set('dealseeker.presets.global', 'nope');

    expect(await storage.loadSearchAccelerators()).toEqual({ recentSearches: [], presets: [] });
  });
});
