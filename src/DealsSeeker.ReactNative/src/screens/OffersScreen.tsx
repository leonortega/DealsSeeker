import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { isRequestAborted } from '../api/client';
import { type DevicePosition, getDevicePositionAsync } from '../utils/deviceLocation';
import { OfferAvailabilityVoteType, OfferItemDto, SearchOffersResponse } from '../api/types';
import { COVERAGE_DISTANCE_OPTIONS } from '../components/CoverageDistanceControl';
import { M3eOffersFeedScreen } from '../m3e/M3eOffersFeedScreen.android';
import { M3eOffersMapScreen } from '../m3e/M3eOffersMapScreen.android';
import { M3eOfferDetail } from '../m3e/M3eOfferDetail.android';
import { M3eDetailStatusSheet } from '../m3e/M3eDetailStatusSheet.android';
import { M3eSignInGuard } from '../m3e/M3eSignInGuard.android';
import { M3eCommentsSheet } from '../m3e/M3eCommentsSheet.android';
import { OfferReportSheet } from '../components/OfferReportSheet';
import { markerOffer } from './offersMapBindings';
import { FirstRunSheet } from '../components/FirstRunSheet';
import { HelpSheet, type HelpTopic } from '../components/HelpSheet';
import { useAbortableRequest } from '../hooks/useAbortableRequest';
import { useApp } from '../hooks/useApp';
import { useAppStatus } from '../hooks/useAppStatus';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { motion } from '../theme';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { STATUS_DWELL_MS, useStatusNotice } from '../hooks/useStatusNotice';
import { partitionOffers } from '../utils/format';
import { selectionFeedback, successFeedback } from '../utils/haptics';
import { openDirections } from '../utils/maps';
import { resolveOffersViewState } from '../utils/offersState';
import { registerBackHandler } from '../utils/backHandlers';
import { loadFirstRunCompleted, saveFirstRunCompleted } from '../utils/storage';
import { resolveEmulatorLocation } from '../utils/emulatorLocation';

const searchDebounceMs = 300;

export function OffersScreen() {
  const { activeTab, api, clearDetailRequest, clearReportDraft, closeImmersiveOffers, detailOfferId, immersiveOffers, isAuthenticated, openAddOffer, openImmersiveOffers, openTab, overlayRoute, palette, preferences, reportDraft, runOperation, search: searchState, session, setReportDraft, showLogin, t } =
    useApp();
  const { isPending } = useAppStatus();
  const {
    query,
    radiusMeters,
    favoritesOnly,
    showReported,
    showUnavailable,
    recentSearches,
    presets,
    revision: searchRevision,
    setQuery,
    setRadiusMeters,
    setFavoritesOnly,
    setShowReported,
    setShowUnavailable,
  } = searchState;
  const [results, setResults] = useState<SearchOffersResponse>({ offers: [], businesses: [] });
  const [detailOffer, setDetailOffer] = useState<OfferItemDto | null>(null);
  // A detail request from another surface (Favorites' eye action) opens the
  // matching offer once the current result set holds it.
  useEffect(() => {
    if (!detailOfferId) {
      return;
    }
    const match = results.offers.find((offer) => offer.offerId === detailOfferId);
    if (match) {
      setDetailOffer(match);
    }
    clearDetailRequest?.();
  }, [clearDetailRequest, detailOfferId, results.offers]);
  const [commentsOffer, setCommentsOffer] = useState<OfferItemDto | null>(null);
  // APP.M3E.001 `of_detail_status` overlay.
  const [statusSheetOffer, setStatusSheetOffer] = useState<OfferItemDto | null>(null);
  const [userLocation, setUserLocation] = useState<DevicePosition | null>(null);
  const [, setUserLocationLabel] = useState(t('offers.locationUnavailable'));
  const {
    status,
    statusTone,
    statusAction,
    pending,
    pendingLabel,
    persistentStatus,
    persistentAction,
    reportStatus: setActionStatus,
    reportPending,
    clearStatus,
  } = useStatusNotice();
  const [searchFailed, setSearchFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  // True while the first load, a location retry, or a later search has no
  // standing results to show; those waits present the content skeleton
  // instead of an empty/no-results state (APP.SHELL.001-R30/R45,
  // APP.LOCATION.UNAVAILABLE.001-R13).
  const [resultsLoading, setResultsLoading] = useState(true);
  // True while a foreground return revalidates the active search: the content
  // skeleton replaces standing offers until the API answers (APP.SHELL.001-R46).
  const [revalidating, setRevalidating] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const [helpTopic, setHelpTopic] = useState<HelpTopic | undefined>(undefined);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [firstRunVisible, setFirstRunVisible] = useState(false);
  const [signInGuardVisible, setSignInGuardVisible] = useState(false);
  const searchRequest = useAbortableRequest();
  const searchSequence = useRef(0);
  // The last search this screen issued. Re-entering the Offers destination
  // re-issues it, so a load that is still resolving a location can never answer
  // with a query that has since been replaced (OFFERS.SEARCH.001-R3/R9).
  const lastRequestedSearch = useRef({ query, radiusMeters, favoritesOnly, showReported, showUnavailable });
  // The initial load runs once per language (APP.SHELL.001-R47): closing a
  // footer destination (Favorites, Search, Suggestions) back to Offers
  // presents the standing result set instead of re-running the search, so an
  // unapplied Search close never reaches the API.
  const initialLoadLanguage = useRef<string | null>(null);
  const voteTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  useEffect(() => {
    if (activeTab !== 'offers') {
      clearStatus();
    }
  }, [activeTab, clearStatus]);

  // System back closes the topmost M3E overlay before the tab route pops, so
  // back and gesture back behave predictably on every sheet.
  // The handler registers in the shared dispatcher too: Android routes Back
  // through the predictive-back callback the shell installs, not this listener.
  useEffect(() => {
    if (!statusSheetOffer && !commentsOffer && !signInGuardVisible) {
      return;
    }
    const closeTopOverlay = () => {
      if (statusSheetOffer) {
        setStatusSheetOffer(null);
        return true;
      }
      if (commentsOffer) {
        setCommentsOffer(null);
        return true;
      }
      if (signInGuardVisible) {
        setSignInGuardVisible(false);
        return true;
      }
      return false;
    };
    const unregister = registerBackHandler(closeTopOverlay);
    const subscription = BackHandler.addEventListener('hardwareBackPress', closeTopOverlay);
    return () => {
      subscription.remove();
      unregister();
    };
  }, [statusSheetOffer, commentsOffer, signInGuardVisible]);

  // A change applied on the Search destination re-runs the search here (APP.SHELL.001-R39).
  // The revision is only consumed once the search actually runs, so applying from
  // another destination waits for the Offers tab (and a resolved location).
  const appliedSearchRevision = useRef(0);
  useEffect(() => {
    if (searchRevision === appliedSearchRevision.current) {
      return;
    }
    if (activeTab !== 'offers' || !userLocation) {
      return;
    }
    appliedSearchRevision.current = searchRevision;
    void search(query, radiusMeters, favoritesOnly, showReported, showUnavailable);
  }, [searchRevision, activeTab, userLocation, query, radiusMeters, favoritesOnly, showReported, showUnavailable]);

  async function resolveCurrentLocation(): Promise<DevicePosition | null> {
    const emulatorLocation = resolveEmulatorLocation();
    if (emulatorLocation) {
      setUserLocation(emulatorLocation);
      setLocationUnavailable(false);
      setUserLocationLabel(t('offers.currentLocation'));
      return emulatorLocation;
    }

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setUserLocation(null);
        setLocationUnavailable(true);
        setUserLocationLabel(t('offers.locationUnavailable'));
        return null;
      }

      const position = await getDevicePositionAsync();
      setUserLocation(position);
      setLocationUnavailable(false);
      try {
        const reverse = await api.reverseLocation(position.lat, position.lng, preferences.language);
        setUserLocationLabel(reverse?.label?.trim() || t('offers.currentLocation'));
      } catch {
        setUserLocationLabel(t('offers.currentLocation'));
      }
      return position;
    } catch {
      setUserLocation(null);
      setLocationUnavailable(true);
      setUserLocationLabel(t('offers.locationUnavailable'));
      return null;
    }
  }

  async function retryLocation() {
    // The skeleton replaces the no-position state while the retry runs;
    // resolveCurrentLocation restores that state if no position arrives.
    setResultsLoading(true);
    setLocationUnavailable(false);
    try {
      const location = await resolveCurrentLocation();

      if (!location) {
        setActionStatus(t('offers.locationRetryFailed'), 'error');
        return;
      }

      try {
        const response = await api.searchOffers({
          query,
          userLocation: location,
          radiusMeters,
          locale: preferences.language,
          favoritesOnly,
          includeReported: showReported,
          includeUnavailable: showUnavailable,
        });
        setResults(response);
        setActionStatus(null);
        setSearchFailed(false);
      } catch {
        setSearchFailed(true);
      }
    } finally {
      setResultsLoading(false);
    }
  }

  async function search(
    nextQuery = query,
    nextRadius = radiusMeters,
    nextFavoritesOnly = favoritesOnly,
    nextShowReported = showReported,
    nextShowUnavailable = showUnavailable
  ) {
    if (!userLocation) {
      setLocationUnavailable(true);
      return;
    }

    const sequence = searchSequence.current + 1;
    searchSequence.current = sequence;
    lastRequestedSearch.current = {
      query: nextQuery,
      radiusMeters: nextRadius,
      favoritesOnly: nextFavoritesOnly,
      showReported: nextShowReported,
      showUnavailable: nextShowUnavailable,
    };
    const signal = searchRequest.begin();

    try {
      const response = await api.searchOffers(
        {
          query: nextQuery,
          userLocation: userLocation,
          radiusMeters: nextRadius,
          locale: preferences.language,
          favoritesOnly: nextFavoritesOnly,
          includeReported: nextShowReported,
          includeUnavailable: nextShowUnavailable,
        },
        { signal }
      );

      if (sequence !== searchSequence.current) {
        return;
      }

      setResults(response);
      setSearchFailed(false);
    } catch (error) {
      if (isRequestAborted(error) || sequence !== searchSequence.current) {
        return;
      }

      setSearchFailed(true);
    }
  }

  // Reopening the app or pulling the Offers view down re-runs the active
  // search and presents the content skeleton until it completes, so the view
  // never shows a stale result set as current (APP.SHELL.001-R46).
  const refreshOffers = () => {
    if (activeTab !== 'offers' || !userLocation || resultsLoading || revalidating) {
      return;
    }
    setRevalidating(true);
    void search().finally(() => setRevalidating(false));
  };
  // The ref keeps the latest closure so the one AppState subscription always
  // calls the current search.
  const refreshOffersRef = useRef(refreshOffers);
  refreshOffersRef.current = refreshOffers;
  useEffect(() => {
    let previous = AppState.currentState;
    const subscription = AppState.addEventListener('change', (next) => {
      const returned = next === 'active' && (previous === 'background' || previous === 'inactive');
      previous = next;
      if (returned) {
        refreshOffersRef.current();
      }
    });
    return () => subscription?.remove();
  }, []);

  // Returning from Add Offer (create, edit or remove) re-runs the active
  // search, so the Offers list reflects the saved offer without a manual
  // retry (APP.SHELL.001-R39 pattern).
  const overlayName = overlayRoute?.name ?? null;
  const overlayWasOpen = useRef(overlayName !== null);
  useEffect(() => {
    const open = overlayName !== null;
    if (overlayWasOpen.current && !open) {
      void search();
    }
    overlayWasOpen.current = open;
  }, [overlayName]);

  // The filter-row distance pill steps through the supported distances in
  // ascending order, wrapping from the maximum back to the minimum, applying
  // immediately without opening Search (OFFERS.FILTER.SIMPLIFICATION.001-R4).
  function cycleDistance() {
    const currentIndex = COVERAGE_DISTANCE_OPTIONS.indexOf(radiusMeters);
    const first = COVERAGE_DISTANCE_OPTIONS[0] ?? radiusMeters;
    const next =
      currentIndex >= 0
        ? (COVERAGE_DISTANCE_OPTIONS[(currentIndex + 1) % COVERAGE_DISTANCE_OPTIONS.length] ?? first)
        : (COVERAGE_DISTANCE_OPTIONS.find((option) => option > radiusMeters) ?? first);
    setRadiusMeters(next);
    void search(query, next, favoritesOnly);
  }

  useEffect(() => {
    if (activeTab !== 'offers') {
      return;
    }

    void loadFirstRunCompleted().then((completed) => setFirstRunVisible(!completed));
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'offers' || initialLoadLanguage.current === preferences.language) {
      return;
    }
    initialLoadLanguage.current = preferences.language;

    // Scoped, not blocking: the first load must never cover the other destinations with a modal spinner.
    void runOperation('offers-initial-load', async () => {
      let sequence = searchSequence.current;
      try {
        const location = await resolveCurrentLocation();
        if (!location) {
          return;
        }
        // The first load takes a sequence like any other search: a later search
        // (Clear filters, a recalled recent) must win even when this response
        // lands after it, so the list keeps matching the applied search
        // (OFFERS.SEARCH.001-R3/R9). It re-issues the last requested search for
        // the same reason: its own closure may predate that search.
        const applied = lastRequestedSearch.current;
        sequence = searchSequence.current + 1;
        searchSequence.current = sequence;
        const response = await api.searchOffers({
          query: applied.query,
          userLocation: location,
          radiusMeters: applied.radiusMeters,
          locale: preferences.language,
          favoritesOnly: applied.favoritesOnly,
          includeReported: applied.showReported,
          includeUnavailable: applied.showUnavailable,
        });
        if (sequence !== searchSequence.current) {
          return;
        }
        setResults(response);
        setActionStatus(null);
        setSearchFailed(false);
        setOffline(false);
      } catch (error) {
        if (!isRequestAborted(error) && sequence === searchSequence.current) {
          const networkFailure =
            error instanceof TypeError || /network|failed to fetch/i.test(String(error));
          setOffline(networkFailure);
          setSearchFailed(!networkFailure);
        }
      } finally {
        setResultsLoading(false);
      }
    });
  }, [activeTab, preferences.language, runOperation]);

  const sections = useMemo(() => partitionOffers(results.offers, query), [results.offers, query]);
  const combinedOffers = useMemo(() => [...sections.promoted, ...sections.feed], [sections]);
  // Standing results stay visible during a later search; with none standing,
  // the skeleton replaces the empty/no-results state until the search lands.
  // A foreground revalidation presents the skeleton over standing results
  // (APP.SHELL.001-R46).
  const searching = isPending('offers-search');
  const showSkeleton = revalidating || ((resultsLoading || searching) && combinedOffers.length === 0);

  const state = resolveOffersViewState({
    hasActiveFilters: query.trim().length > 0 || favoritesOnly || !showReported || !showUnavailable,
    hasOffers: results.offers.length > 0,
    searchFailed,
    offline,
  });

  // APP.SHELL.005: Feed and Map are the two Offers presentations; the designed
  // frames carry the switch (`of_feed:i3_0`, `of_map:i2_0`).
  function changePresentationMode(nextMode: 'feed' | 'map') {
    if (nextMode === 'feed') {
      openImmersiveOffers();
      return;
    }
    closeImmersiveOffers();
  }

  function dismissFirstRun() {
    setFirstRunVisible(false);
    // A failed write only means the guidance is offered again next launch.
    void saveFirstRunCompleted().catch(() => undefined);
  }

  function clearFilters() {
    setQuery('');
    setFavoritesOnly(false);
    setShowReported(true);
    setShowUnavailable(true);
    void search('', radiusMeters, false, true, true);
  }

  function openContextHelp(topic?: HelpTopic) {
    setHelpTopic(topic);
    setHelpVisible(true);
  }

  function requireSession(): boolean {
    if (isAuthenticated) {
      return true;
    }
    // OFFERS.GUEST.001-R16: creating an offer and viewing favorites invite
    // sign-in with the guard sheet, keeping the discovery context.
    setSignInGuardVisible(true);
    return false;
  }

  /** OFFERS.GUEST.001-R5: other contributions answer with a status message, no undo. */
  function requireSessionForMessage(messageKey: string): boolean {
    if (isAuthenticated) {
      return true;
    }
    setActionStatus(t(messageKey));
    return false;
  }

  async function toggleFavorite(offer: OfferItemDto) {
    if (!requireSessionForMessage('offers.guest.favorite')) {
      return;
    }
    reportPending(t('common.saving'));
    const nextFavorite = !offer.isFavorite;
    const result = await api.setOfferFavorite(offer.offerId, { isFavorite: nextFavorite });
    if (!result.success) {
      setActionStatus(t('offers.favoriteFailed'), 'error');
      return;
    }

    setResults((previous) => ({
      ...previous,
      offers:
        favoritesOnly && !nextFavorite
          ? previous.offers.filter((item) => item.offerId !== offer.offerId)
          : previous.offers.map((item) =>
              item.offerId === offer.offerId ? { ...item, isFavorite: nextFavorite } : item
            ),
    }));
    setDetailOffer((current) =>
      current?.offerId === offer.offerId ? { ...current, isFavorite: nextFavorite } : current
    );
    setCommentsOffer((current) =>
      current?.offerId === offer.offerId ? { ...current, isFavorite: nextFavorite } : current
    );

    setActionStatus(t('offers.favoriteUpdated'), 'neutral', {
      label: t('common.undo'),
      onPress: () => {
        void api.setOfferFavorite(offer.offerId, { isFavorite: !nextFavorite }).then((undoResult) => {
          if (!undoResult.success) {
            return;
          }
          setResults((previous) => ({
            ...previous,
            offers: favoritesOnly
              ? [offer, ...previous.offers]
              : previous.offers.map((item) => (item.offerId === offer.offerId ? offer : item)),
          }));
          setDetailOffer((current) => (current?.offerId === offer.offerId ? offer : current));
          setCommentsOffer((current) => (current?.offerId === offer.offerId ? offer : current));
          setActionStatus(t('offers.favoriteReverted'));
        });
      },
    });
    selectionFeedback();
  }

  async function vote(offer: OfferItemDto, voteType: OfferAvailabilityVoteType) {
    if (!requireSessionForMessage('offers.guest.vote')) {
      return;
    }
    reportPending(t('common.saving'));

    const applyVote = (item: OfferItemDto): OfferItemDto =>
      item.offerId === offer.offerId
        ? {
            ...item,
            hasCurrentUserVoted: true,
            positiveAvailabilityCount: item.positiveAvailabilityCount + (voteType === 1 ? 1 : 0),
            negativeAvailabilityCount: item.negativeAvailabilityCount + (voteType === 2 ? 1 : 0),
          }
        : item;
    const restore = () => {
      setResults((previous) => ({
        ...previous,
        offers: previous.offers.map((item) => (item.offerId === offer.offerId ? offer : item)),
      }));
      setDetailOffer((current) => (current?.offerId === offer.offerId ? offer : current));
      setCommentsOffer((current) => (current?.offerId === offer.offerId ? offer : current));
    };

    setResults((previous) => ({ ...previous, offers: previous.offers.map(applyVote) }));
    setDetailOffer((current) => (current ? applyVote(current) : current));
    setCommentsOffer((current) => (current ? applyVote(current) : current));

    setActionStatus(t('offers.feedbackRegistered'), 'neutral', {
      label: t('common.undo'),
      onPress: () => {
        const pending = voteTimers.current[offer.offerId];
        if (pending) {
          clearTimeout(pending);
          delete voteTimers.current[offer.offerId];
        }
        restore();
        setActionStatus(t('offers.voteUndone'));
      },
    });
    const previousTimer = voteTimers.current[offer.offerId];
    if (previousTimer) {
      clearTimeout(previousTimer);
    }
    voteTimers.current[offer.offerId] = setTimeout(async () => {
      delete voteTimers.current[offer.offerId];
      const result = await api.voteOfferAvailability(offer.offerId, { vote: voteType });
      if (!result.success) {
        restore();
        setActionStatus(
          result.message.toLowerCase().includes('already')
            ? t('offers.voteAlreadySubmitted')
            : t('offers.voteFailed'),
          'error'
        );
        return;
      }
      successFeedback();
    }, STATUS_DWELL_MS + 200);
  }

  async function openOfferDirections(offer: OfferItemDto) {
    await openDirections(offer.location, preferences.navigationMode);
  }

  function openOfferComments(offer: OfferItemDto) {
    // OFFERS.GUEST.001-R13: guests read comments; publishing is gated in the sheet.
    setDetailOffer(null);
    setCommentsOffer(offer);
  }

  // Stable comment callbacks: inline arrows would change identity on every
  // OffersScreen render (itself triggered by pending-operation state), which
  // refires the sheet's load effect in a loop (maximum update depth).
  const getOfferComments = useCallback(
    (offerId: string, limit?: number, after?: string | null) => api.getOfferComments(offerId, limit, after),
    [api]
  );
  const createOfferComment = useCallback(
    (offerId: string, body: string) => api.createOfferComment(offerId, { body }),
    [api]
  );
  const updateOfferComment = useCallback(
    (offerId: string, commentId: string, body: string) => api.updateOfferComment(offerId, commentId, { body }),
    [api]
  );
  const removeOfferComment = useCallback(
    (offerId: string, commentId: string) => api.deleteOfferComment(offerId, commentId),
    [api]
  );

  // APP.M3E.001 + OFFERS.COMMENTS.001: Android presents comments through the
  // approved st_comments sheet in every Offers presentation (immersive feed and map).
  const commentsSheet = commentsOffer ? (
    <M3eCommentsSheet
      offer={commentsOffer}
      palette={palette}
      t={t}
      language={preferences.language}
      currentUserId={session?.userId ?? ''}
      isGuest={!isAuthenticated}
      createComment={createOfferComment}
      getComments={getOfferComments}
      updateComment={updateOfferComment}
      removeComment={removeOfferComment}
      onClose={() => setCommentsOffer(null)}
    />
  ) : null;

  // APP.M3E.001 `of_sign_in_guard`: the one sign-in gate for guest contributions.
  const signInGuard = signInGuardVisible ? (
    <M3eSignInGuard
      onHelp={() => {
        setSignInGuardVisible(false);
        openContextHelp('help.contribute');
      }}
      onKeepBrowsing={() => setSignInGuardVisible(false)}
      onSignIn={() => {
        setSignInGuardVisible(false);
        showLogin();
      }}
      palette={palette}
      t={t}
    />
  ) : null;

  // Both presentations stay mounted once visited (OFFERS.MODE.SWITCH.001-R9):
  // switching then only toggles visibility, preserving the map camera and
  // the feed position instead of rebuilding the native map and feed trees.
  // The adjust-during-render updates below mount a presentation in the same
  // pass that first selects it, so no blank frame intervenes.
  const [feedMounted, setFeedMounted] = useState(immersiveOffers);
  const [mapMounted, setMapMounted] = useState(!immersiveOffers);
  if (immersiveOffers && !feedMounted) {
    setFeedMounted(true);
  }
  if (!immersiveOffers && !mapMounted) {
    setMapMounted(true);
  }

  // Cross-fade the presented presentation instead of cutting to it
  // (APP.M3E.001-R13); reduced motion presents without animation.
  const reduceMotion = useReduceMotion();
  const feedOpacity = useSharedValue(immersiveOffers ? 1 : 0);
  const mapOpacity = useSharedValue(immersiveOffers ? 0 : 1);
  useEffect(() => {
    const spring = motion.spring.standard;
    feedOpacity.value = reduceMotion
      ? immersiveOffers
        ? 1
        : 0
      : withSpring(immersiveOffers ? 1 : 0, spring);
    mapOpacity.value = reduceMotion
      ? immersiveOffers
        ? 0
        : 1
      : withSpring(immersiveOffers ? 0 : 1, spring);
  }, [feedOpacity, immersiveOffers, mapOpacity, reduceMotion]);
  const feedAnimatedStyle = useAnimatedStyle(() => ({ opacity: feedOpacity.value }));
  const mapAnimatedStyle = useAnimatedStyle(() => ({ opacity: mapOpacity.value }));

  const statusMessage = pending ? pendingLabel : status ?? persistentStatus;
  const statusActionLabel = pending ? undefined : statusAction?.label ?? persistentAction?.label;
  const statusActionHandler = pending ? undefined : statusAction?.onPress ?? persistentAction?.onPress;

  const feedScreen = (
        <M3eOffersFeedScreen
          favoritesOnly={favoritesOnly}
          isGuest={!isAuthenticated}
          loading={showSkeleton}
          locationUnavailable={locationUnavailable}
          onComments={openOfferComments}

          stateKind={
            state.kind === 'empty' ||
            state.kind === 'offline' ||
            state.kind === 'search-error' ||
            state.kind === 'no-results-filtered'
              ? state.kind
              : 'none'
          }
          onClearFilters={clearFilters}
          onRetry={() => void search()}
          onRetryLocation={() => void retryLocation()}
          onWidenSearch={() => {
            const next =
              COVERAGE_DISTANCE_OPTIONS.find((option) => option > radiusMeters) ??
              COVERAGE_DISTANCE_OPTIONS[COVERAGE_DISTANCE_OPTIONS.length - 1];
            setRadiusMeters(next);
            void search(query, next, favoritesOnly);
          }}
          notice={
            statusMessage
              ? {
                  message: statusMessage,
                  actionLabel: statusActionLabel,
                  onAction: statusActionHandler,
                }
              : undefined
          }
          offers={combinedOffers}
          palette={palette}
          radiusMeters={radiusMeters}
          t={t}
          onCreate={() => {
            if (requireSession()) {
              openAddOffer();
            }
          }}
          onDirections={openOfferDirections}
          onFavorite={toggleFavorite}
          onNavigate={openTab}
          onOpenDetail={setDetailOffer}
          onOpenMap={() => changePresentationMode('map')}
          onOpenSearch={() => openTab('search')}
          onCycleDistance={cycleDistance}
          onOpenHelp={openContextHelp}
          onRefresh={refreshOffers}
          onReport={(offer) => {
            if (requireSessionForMessage('offers.guest.report')) {
              setReportDraft(offer);
            }
          }}
          onToggleFavoritesOnly={() => {
            if (!requireSession()) {
              return;
            }
            const next = !favoritesOnly;
            setFavoritesOnly(next);

            void search(query, radiusMeters, next);
          }}
          onVote={vote}
        />
  );

  // APP.M3E.001 `of_map` (O2 · Map standard): the Android standard presentation.
  const mapScreen = (
      <M3eOffersMapScreen
        businesses={results.businesses}
        favoritesOnly={favoritesOnly}
        isGuest={!isAuthenticated}
        loading={showSkeleton}
        locationUnavailable={locationUnavailable}
        notice={
          statusMessage
            ? {
                message: statusMessage,
                actionLabel: statusActionLabel,
                onAction: statusActionHandler,
              }
            : undefined
        }
        offers={combinedOffers}
        onClearFilters={clearFilters}
        onDirections={openOfferDirections}
        onCreate={() => {
          if (requireSession()) {
            openAddOffer();
          }
        }}
        onNavigate={openTab}
        onOpenDetail={setDetailOffer}
        onOpenFeed={() => changePresentationMode('feed')}
        onOpenHelp={openContextHelp}
        onRefresh={refreshOffers}
        onCycleDistance={cycleDistance}
        onRetry={() => void search()}
        onRetryLocation={() => void retryLocation()}
        onSelectMarker={(marker) => {
          const matchingOffer = markerOffer(results.offers, marker);
          if (matchingOffer) {
            setDetailOffer(matchingOffer);
          }
        }}
        onToggleFavoritesOnly={() => {
          if (!requireSession()) {
            return;
          }
          const next = !favoritesOnly;
          setFavoritesOnly(next);

          void search(query, radiusMeters, next);
        }}
        onWidenSearch={() => {
          const next =
            COVERAGE_DISTANCE_OPTIONS.find((option) => option > radiusMeters) ??
            COVERAGE_DISTANCE_OPTIONS[COVERAGE_DISTANCE_OPTIONS.length - 1];
          setRadiusMeters(next);
          void search(query, next, favoritesOnly);
        }}
        palette={palette}
        radiusMeters={radiusMeters}
        stateKind={
          state.kind === 'empty' ||
          state.kind === 'offline' ||
          state.kind === 'search-error' ||
          state.kind === 'no-results-filtered'
            ? state.kind
            : 'none'
        }
        t={t}
        userLocation={userLocation}
      />
  );

  // The visited presentations stay mounted under one root; the inactive one
  // is transparent, touch-free and hidden from assistive technology, so a
  // switch presents instantly with its view context intact (R9).
  return (
    <View style={styles.screenRoot}>
      {feedMounted ? (
        <Animated.View
          accessibilityElementsHidden={!immersiveOffers}
          importantForAccessibility={immersiveOffers ? undefined : 'no-hide-descendants'}
          pointerEvents={immersiveOffers ? 'auto' : 'none'}
          style={[
            styles.presentation,
            { backgroundColor: palette.backdrop },
            immersiveOffers ? styles.presentationActive : undefined,
            feedAnimatedStyle,
          ]}
          testID="immersive-content"
        >
          {feedScreen}
        </Animated.View>
      ) : null}
      {mapMounted ? (
        <Animated.View
          accessibilityElementsHidden={immersiveOffers}
          importantForAccessibility={immersiveOffers ? 'no-hide-descendants' : undefined}
          pointerEvents={immersiveOffers ? 'none' : 'auto'}
          style={[
            styles.presentation,
            // The backdrop shows through while the map surface stretches down
            // during the pull-to-refresh (APP.SHELL.001-R48).
            { backgroundColor: palette.backdrop },
            immersiveOffers ? undefined : styles.presentationActive,
            mapAnimatedStyle,
          ]}
          testID="offers-map-content"
        >
          {mapScreen}
        </Animated.View>
      ) : null}
      {detailOffer ? (
        <View style={StyleSheet.absoluteFill} testID="m3e-offer-detail-overlay">
          <M3eOfferDetail
            offer={detailOffer}
            palette={palette}
            t={t}
            onClose={() => setDetailOffer(null)}
            onComments={openOfferComments}
            isGuest={!isAuthenticated}
            onDirections={openOfferDirections}
            onFavorite={toggleFavorite}
            getComments={api.getOfferComments}
            language={preferences.language}
            onOpenStatusSheet={setStatusSheetOffer}
            onReport={(offer) => {
              if (requireSession()) {
                setReportDraft(offer);
              }
            }}
            onVote={vote}
          />
        </View>
      ) : null}
      {statusSheetOffer ? (
        <M3eDetailStatusSheet
          offer={statusSheetOffer}
          onDirections={openOfferDirections}
          onClose={() => setStatusSheetOffer(null)}
          palette={palette}
          t={t}
        />
      ) : null}
      {commentsSheet}
      {signInGuard}
      <HelpSheet onClose={() => setHelpVisible(false)} topic={helpTopic} visible={helpVisible} />
      <OfferReportSheet
        draft={reportDraft}
        onClose={() => {
          clearReportDraft();
        }}
        visible={reportDraft !== null}
      />
      <FirstRunSheet onDismiss={dismissFirstRun} visible={firstRunVisible} />
    </View>
  );
}

const styles = StyleSheet.create({
  presentation: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  presentationActive: {
    zIndex: 1,
  },
  screenRoot: {
    flex: 1,
  },
});
