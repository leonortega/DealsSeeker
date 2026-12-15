export type Language = 'en' | 'es';
export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeWorld = 'golden' | 'market' | 'tangerine';
export type NavigationMode = 'pedestrian' | 'car';
export type MainTab = 'account' | 'favorites' | 'offers' | 'search' | 'suggestions';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface BusinessMarkerDto {
  businessId: string;
  name: string;
  location: GeoPoint;
  distanceMeters: number;
}

export interface OfferItemDto {
  offerId: string;
  businessId: string;
  businessName: string;
  description: string;
  tags: string[];
  imageUrl: string;
  imageUrls: string[];
  isActive: boolean;
  isPromoted: boolean;
  isFavorite: boolean;
  isReported: boolean;
  relevanceScore: number;
  matchStrategies: string[];
  location: GeoPoint;
  distanceMeters: number;
  positiveAvailabilityCount: number;
  negativeAvailabilityCount: number;
  hasCurrentUserVoted: boolean;
  /** Headline shown first in feed/list; absent on pre-title responses (fall back to description). */
  title?: string;
}

export interface SearchOffersRequest {
  query: string;
  userLocation: GeoPoint;
  radiusMeters?: number;
  locale?: string | null;
  favoritesOnly?: boolean;
  includeReported?: boolean;
  includeUnavailable?: boolean;
  page?: number;
  pageSize?: number;
}

export interface SearchOffersResponse {
  offers: OfferItemDto[];
  businesses: BusinessMarkerDto[];
  page?: number;
  pageSize?: number;
  hasMore?: boolean;
}

export interface CommandResult {
  success: boolean;
  message: string;
}

export interface RegisterUserRequest {
  displayName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** ACCOUNT.AUTH.PASSWORD.001: recovery request body; the reply never reveals account existence. */
export interface PasswordResetRequest {
  email: string;
}

/** ACCOUNT.AUTH.GOOGLE.001: identity token exchanged for a session. */
export interface GoogleSignInRequest {
  idToken: string;
}

export interface AuthSessionDto {
  userId: string;
  displayName: string;
  email: string;
  accessToken: string;
}

export interface UserProfileDto {
  userId: string;
  displayName: string;
  email: string;
  avatarId: string;
}

export interface SetAvatarRequest {
  avatarId: string;
}

export interface OfferCommentDto {
  commentId: string;
  offerId: string;
  userId: string;
  displayName: string;
  avatarId: string;
  body: string;
  createdAtUtc: string;
}

export interface OfferCommentsResponseDto {
  comments: OfferCommentDto[];
  hasMore?: boolean;
  nextCursor?: string | null;
}

export interface CreateCommentRequest {
  body: string;
}

export interface OfferImageDto {
  source: string;
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  order: number;
  fileName?: string | null;
  dataUrl?: string | null;
}

export interface OfferLocationDto {
  source: string;
  label?: string | null;
  position: GeoPoint;
}

export interface AddOfferRequest {
  description: string;
  tags: string[];
  images: OfferImageDto[];
  location?: OfferLocationDto | null;
  title?: string;
}

export interface LocationSearchResultDto {
  label: string;
  position: GeoPoint;
}

export interface SuggestionRequest {
  message: string;
  contact?: string | null;
}

export interface ReportRequest {
  message: string;
  offerId?: string | null;
  userId?: string | null;
  reportedAtUtc?: string | null;
}

export interface SetFavoriteRequest {
  isFavorite: boolean;
}

export type OfferAvailabilityVoteType = 1 | 2;

export interface OfferAvailabilityVoteRequest {
  vote: OfferAvailabilityVoteType;
}

export interface ReportOfferRequest {
  reason: string;
}

/** The Offers presentation chosen as the default view in Settings. */
export type DefaultOffersView = 'feed' | 'map';

export interface UserPreferences {
  themeMode: ThemeMode;
  themeWorld: ThemeWorld;
  language: Language;
  navigationMode: NavigationMode;
  defaultPresentation: DefaultOffersView;
}

export interface OfferReportDraft {
  offer: OfferItemDto;
  userId: string;
  reportedAtUtc: string;
  initialMessage: string;
}
