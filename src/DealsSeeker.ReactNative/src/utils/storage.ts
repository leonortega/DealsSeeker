import * as SecureStore from 'expo-secure-store';
import {
  DefaultOffersView,
  GeoPoint,
  Language,
  NavigationMode,
  OfferImageDto,
  OfferLocationDto,
  ThemeMode,
  UserPreferences,
} from '../api/types';

const SESSION_KEY = 'dealseeker.auth.session';
const FIRST_RUN_KEY = 'dealseeker.onboarding.completed';
const ADD_OFFER_DRAFT_KEY = 'dealseeker.addOffer.draft';

export interface AddOfferDraftSnapshot {
  title?: string;
  description: string;
  tags: string[];
  images: OfferImageDto[];
  location: OfferLocationDto | null;
  locationQuery?: string;
  locationConfirmed?: boolean;
  mapCenter?: GeoPoint | null;
}
export const DEFAULT_PREFERENCES: UserPreferences = {
  themeMode: 'system',
  // Spanish is the default for a new user (APP.LOCALIZATION.001-R1).
  language: 'es',
  navigationMode: 'pedestrian',
  defaultPresentation: 'feed',
};

function userSuffix(userId?: string | null) {
  return userId?.trim() ? userId.trim() : 'global';
}

function preferenceKey(kind: 'theme' | 'language' | 'navigation' | 'presentation', userId?: string | null) {
  return `dealseeker.${kind}.${userSuffix(userId)}`;
}

function searchAcceleratorKey(kind: 'recents' | 'presets', userId?: string | null) {
  return `dealseeker.${kind}.${userSuffix(userId)}`;
}

async function readValue(key: string) {
  return SecureStore.getItemAsync(key);
}

async function writeValue(key: string, value: string) {
  await SecureStore.setItemAsync(key, value);
}

async function deleteValue(key: string) {
  await SecureStore.deleteItemAsync(key);
}

export async function loadSession<T>() {
  const raw = await readValue(SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    await deleteValue(SESSION_KEY);
    return null;
  }
}

export async function saveSession(value: unknown) {
  await writeValue(SESSION_KEY, JSON.stringify(value));
}

export async function clearSession() {
  await deleteValue(SESSION_KEY);
}

export async function loadFirstRunCompleted() {
  return (await readValue(FIRST_RUN_KEY)) === 'true';
}

export async function saveFirstRunCompleted() {
  await writeValue(FIRST_RUN_KEY, 'true');
}

function normalizeThemeMode(value?: string | null): ThemeMode {
  return value === 'light' || value === 'dark' ? value : 'system';
}

function normalizeLanguage(value?: string | null): Language {
  return value?.trim().toLowerCase().startsWith('es') ? 'es' : 'en';
}

function normalizeNavigationMode(value?: string | null): NavigationMode {
  return value?.trim().toLowerCase() === 'car' ? 'car' : 'pedestrian';
}

function normalizeDefaultPresentation(value?: string | null): DefaultOffersView {
  return value?.trim().toLowerCase() === 'map' ? 'map' : 'feed';
}

export async function loadPreferences(
  fallbackLanguage: Language,
  userId?: string | null
): Promise<UserPreferences> {
  const [themeMode, language, navigationMode, defaultPresentation] = await Promise.all([
    readValue(preferenceKey('theme', userId)),
    readValue(preferenceKey('language', userId)),
    readValue(preferenceKey('navigation', userId)),
    readValue(preferenceKey('presentation', userId)),
  ]);

  return {
    themeMode: normalizeThemeMode(themeMode),
    language: normalizeLanguage(language ?? fallbackLanguage),
    navigationMode: normalizeNavigationMode(navigationMode),
    defaultPresentation: normalizeDefaultPresentation(defaultPresentation),
  };
}

export async function savePreferences(preferences: UserPreferences, userId?: string | null) {
  await Promise.all([
    writeValue(preferenceKey('theme', userId), preferences.themeMode),
    writeValue(preferenceKey('language', userId), preferences.language),
    writeValue(preferenceKey('navigation', userId), preferences.navigationMode),
    writeValue(preferenceKey('presentation', userId), preferences.defaultPresentation),
  ]);
}

/** One saved radius/filter preset (OFFERS.SEARCH.RECENTS.001-R3). */
export interface StoredSearchPreset {
  id: string;
  radiusMeters: number;
  favoritesOnly: boolean;
  showReported: boolean;
  showUnavailable: boolean;
}

export interface StoredSearchAccelerators {
  recentSearches: string[];
  presets: StoredSearchPreset[];
}

function parseRecentSearches(raw: string | null): string[] {
  try {
    const parsed = JSON.parse(raw ?? '');
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

function parsePresets(raw: string | null): StoredSearchPreset[] {
  try {
    const parsed = JSON.parse(raw ?? '');
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (entry): entry is StoredSearchPreset =>
        typeof entry?.id === 'string' &&
        typeof entry?.radiusMeters === 'number' &&
        typeof entry?.favoritesOnly === 'boolean' &&
        typeof entry?.showReported === 'boolean' &&
        typeof entry?.showUnavailable === 'boolean'
    );
  } catch {
    return [];
  }
}

/** OFFERS.SEARCH.RECENTS.001-R12: the same per-account secure storage as preferences. */
export async function loadSearchAccelerators(userId?: string | null): Promise<StoredSearchAccelerators> {
  const [recentSearchesRaw, presetsRaw] = await Promise.all([
    readValue(searchAcceleratorKey('recents', userId)),
    readValue(searchAcceleratorKey('presets', userId)),
  ]);
  return { recentSearches: parseRecentSearches(recentSearchesRaw), presets: parsePresets(presetsRaw) };
}

export async function saveSearchAccelerators(accelerators: StoredSearchAccelerators, userId?: string | null) {
  await Promise.all([
    writeValue(searchAcceleratorKey('recents', userId), JSON.stringify(accelerators.recentSearches)),
    writeValue(searchAcceleratorKey('presets', userId), JSON.stringify(accelerators.presets)),
  ]);
}

export async function loadAddOfferDraft(): Promise<AddOfferDraftSnapshot | null> {
  const raw = await readValue(ADD_OFFER_DRAFT_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as AddOfferDraftSnapshot;
    if (!parsed || typeof parsed.description !== 'string' || !Array.isArray(parsed.tags) || !Array.isArray(parsed.images)) {
      throw new Error('Invalid draft');
    }
    return parsed;
  } catch {
    await deleteValue(ADD_OFFER_DRAFT_KEY);
    return null;
  }
}

export async function saveAddOfferDraft(draft: AddOfferDraftSnapshot) {
  await writeValue(ADD_OFFER_DRAFT_KEY, JSON.stringify(draft));
}

export async function clearAddOfferDraft() {
  await deleteValue(ADD_OFFER_DRAFT_KEY);
}
