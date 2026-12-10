import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, BackHandler, View } from 'react-native';
import * as Location from 'expo-location';
import { isRequestAborted } from '../api/client';
import { type DevicePosition, getDevicePositionAsync } from '../utils/deviceLocation';
import { OfferAvailabilityVoteType, OfferItemDto, SearchOffersResponse } from '../api/types';
import { COVERAGE_DISTANCE_OPTIONS } from '../components/CoverageDistanceControl';
import { M3eOffersFeedScreen } from '../m3e/M3eOffersFeedScreen.android';
import { M3eOffersMapScreen } from '../m3e/M3eOffersMapScreen.android';
import { M3eOfferDetail } from '../m3e/M3eOfferDetail.android';
import { M3eOffersBatchScreen } from '../m3e/M3eOffersBatchScreen.android';
import { M3ePhotoZoomOverlay } from '../m3e/M3ePhotoZoomOverlay.android';
import { M3eDetailStatusSheet } from '../m3e/M3eDetailStatusSheet.android';
import { M3eSignInGuard } from '../m3e/M3eSignInGuard.android';
import { M3eCommentsSheet } from '../m3e/M3eCommentsSheet.android';
import { OfferReportSheet } from '../components/OfferReportSheet';
import { markerOffer } from './offersMapBindings';
import { FirstRunSheet } from '../components/FirstRunSheet';
import { HelpSheet, type HelpTopic } from '../components/HelpSheet';
import { useAbortableRequest } from '../hooks/useAbortableRequest';
import { useApp } from '../hooks/useApp';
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
  const { activeTab, api, avatarId, clearReportDraft, closeImmersiveOffers, immersiveOffers, isAuthenticated, openAddOffer, openImmersiveOffers, openTab, palette, preferences, reportDraft, runOperation, search: searchState, session, setReportDraft, showLogin, t } =
    useApp();
  const {
    query,
    radiusMeters,
    favoritesOnly,
    recentSearches,
    presets,
    revision: searchRevision,
    setQuery,
    setRadiusMeters,
    setFavoritesOnly,
    setRecentSearches,
    setPresets,
  } = searchState;
  const [results, setResults] = useState<SearchOffersResponse>({ offers: [], businesses: [] });
  const [detailOffer, setDetailOffer] = useState<OfferItemDto | null>(null);
  const [commentsOffer, setCommentsOffer] = useState<OfferItemDto | null>(null);
  // APP.M3E.001 `of_carousel_zoom` / `of_detail_status` overlays.
  const [photoZoom, setPhotoZoom] = useState<{ offer: OfferItemDto; photoIndex: number } | null>(null);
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
  const [initialLoading, setInitialLoading] = useState(true);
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
  const lastRequestedSearch = useRef({ query, radiusMeters, favoritesOnly });
  const voteTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedOfferIds, setSelectedOfferIds] = useState<string[]>([]);
  const activeUserId = session?.userId ?? 'guest';

  useEffect(() => {
    setRecentSearches([]);
    setPresets([]);
    setSelectionMode(false);
    setSelectedOfferIds([]);
  }, [activeUserId]);

  useEffect(() => {
    if (activeTab !== 'offers') {
      clearStatus();
    }
  }, [activeTab, clearStatus]);

  // System back closes the topmost M3E overlay before the tab route pops, so
  // back and gesture back behave predictably on every sheet and zoom overlay.
  // The handler registers in the shared dispatcher too: Android routes Back
  // through the predictive-back callback the shell installs, not this listener.
  useEffect(() => {
    if (!photoZoom && !statusSheetOffer && !commentsOffer && !signInGuardVisible) {
      return;
    }
    const closeTopOverlay = () => {
      if (photoZoom) {
        setPhotoZoom(null);
        return true;
      }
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
  }, [photoZoom, statusSheetOffer, commentsOffer, signInGuardVisible]);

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
    void search(query, radiusMeters, favoritesOnly);
  }, [searchRevision, activeTab, userLocation]);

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
        const reverse = await api.reverseLocation(position.lat, position.lng);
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
      });
      setResults(response);
      setActionStatus(null);
      setSearchFailed(false);
    } catch {
      setSearchFailed(true);
    }
  }

  async function search(
    nextQuery = query,
    nextRadius = radiusMeters,
    nextFavoritesOnly = favoritesOnly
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

  useEffect(() => {
    if (activeTab !== 'offers') {
      return;
    }

    void loadFirstRunCompleted().then((completed) => setFirstRunVisible(!completed));
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'offers') {
      return;
    }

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
        setInitialLoading(false);
      }
    });
  }, [activeTab, preferences.language, runOperation]);

  const sections = useMemo(() => partitionOffers(results.offers, query), [results.offers, query]);
  const combinedOffers = useMemo(() => [...sections.promoted, ...sections.feed], [sections]);

  const state = resolveOffersViewState({
    hasActiveFilters: query.trim().length > 0 || favoritesOnly,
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
    void saveFirstRunCompleted();
  }

  function clearFilters() {
    setQuery('');
    setFavoritesOnly(false);
    void search('', radiusMeters, false);
  }

  function openContextHelp(topic?: HelpTopic) {
    setHelpTopic(topic);
    setHelpVisible(true);
  }

  function requireSession(): boolean {
    if (isAuthenticated) {
      return true;
    }
    // OFFERS.GUEST.001-R5: one persistent sign-in gate that keeps the query,
    // radius, presentation mode and open offer (APP.M3E.001 `of_sign_in_guard`).
    setSignInGuardVisible(true);
    return false;
  }

  function toggleSelection(offerId: string) {
    setSelectedOfferIds((current) =>
      current.includes(offerId) ? current.filter((id) => id !== offerId) : [...current, offerId]
    );
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelectedOfferIds([]);
  }

  async function voteSelectedAvailable() {
    const targets = combinedOffers.filter(
      (offer) => selectedOfferIds.includes(offer.offerId) && !offer.hasCurrentUserVoted
    );
    if (targets.length === 0) {
      exitSelection();
      return;
    }
    reportPending(t('common.saving'));
    const results = await Promise.all(
      targets.map((offer) => api.voteOfferAvailability(offer.offerId, { vote: 1 }))
    );
    const votedIds = targets.filter((_, index) => results[index]?.success).map((offer) => offer.offerId);
    if (votedIds.length === 0) {
      setActionStatus(t('offers.voteFailed'), 'error');
      return;
    }
    setResults((previous) => ({
      ...previous,
      offers: previous.offers.map((offer) =>
        votedIds.includes(offer.offerId)
          ? { ...offer, hasCurrentUserVoted: true, positiveAvailabilityCount: offer.positiveAvailabilityCount + 1 }
          : offer
      ),
    }));
    setActionStatus(t('offers.feedbackRegistered'), 'success');
    successFeedback();
    exitSelection();
  }

  async function saveSelectedFavorites() {
    const targets = combinedOffers.filter((offer) => selectedOfferIds.includes(offer.offerId) && !offer.isFavorite);
    if (targets.length === 0) {
      exitSelection();
      return;
    }
    reportPending(t('common.saving'));
    const results = await Promise.all(
      targets.map((offer) => api.setOfferFavorite(offer.offerId, { isFavorite: true }))
    );
    const savedIds = targets.filter((_, index) => results[index]?.success).map((offer) => offer.offerId);
    if (savedIds.length === 0) {
      setActionStatus(t('offers.favoriteFailed'), 'error');
      return;
    }
    setResults((previous) => ({
      ...previous,
      offers: previous.offers.map((offer) =>
        savedIds.includes(offer.offerId) ? { ...offer, isFavorite: true } : offer
      ),
    }));
    // APP.M3E.001 `of_batch`: the batch success carries the designed count and the
    // one undo action (OFFERS.ACTION.UNDO.001-R1: favorite changes are reversible).
    setActionStatus(`${savedIds.length} ${t('offers.batchSaved')}`, 'success', {
      label: t('common.undo'),
      onPress: () => {
        void undoBatchSave(savedIds);
      },
    });
    selectionFeedback();
    exitSelection();
  }

  async function undoBatchSave(ids: string[]) {
    const results = await Promise.all(
      ids.map((offerId) => api.setOfferFavorite(offerId, { isFavorite: false }))
    );
    const undoneIds = ids.filter((_, index) => results[index]?.success);
    if (undoneIds.length === 0) {
      setActionStatus(t('offers.favoriteFailed'), 'error');
      return;
    }
    setResults((previous) => ({
      ...previous,
      offers: favoritesOnly
        ? previous.offers.filter((offer) => !undoneIds.includes(offer.offerId))
        : previous.offers.map((offer) =>
            undoneIds.includes(offer.offerId) ? { ...offer, isFavorite: false } : offer
          ),
    }));
    setDetailOffer((current) =>
      current && undoneIds.includes(current.offerId) ? { ...current, isFavorite: false } : current
    );
    setCommentsOffer((current) =>
      current && undoneIds.includes(current.offerId) ? { ...current, isFavorite: false } : current
    );
    setActionStatus(t('offers.favoriteReverted'));
  }

  async function toggleFavorite(offer: OfferItemDto) {
    if (!requireSession()) {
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
    if (!requireSession()) {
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
    if (!requireSession()) {
      return;
    }
    setDetailOffer(null);
    setCommentsOffer(offer);
  }

  // APP.M3E.001 + OFFERS.COMMENTS.001: Android presents comments through the
  // approved st_comments sheet in every Offers presentation (immersive feed and map).
  const commentsSheet = commentsOffer ? (
    <M3eCommentsSheet
      offer={commentsOffer}
      palette={palette}
      t={t}
      avatarId={avatarId}
      language={preferences.language}
      currentUserId={session?.userId ?? ''}
      createComment={(offerId, body) => api.createOfferComment(offerId, { body })}
      getComments={(offerId, limit, after) => api.getOfferComments(offerId, limit, after)}
      updateComment={(offerId, commentId, body) => api.updateOfferComment(offerId, commentId, { body })}
      removeComment={(offerId, commentId) => api.deleteOfferComment(offerId, commentId)}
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

  if (immersiveOffers) {
    const statusMessage = pending ? pendingLabel : status ?? persistentStatus;
    const statusActionLabel = pending ? undefined : statusAction?.label ?? persistentAction?.label;
    const statusActionHandler = pending ? undefined : statusAction?.onPress ?? persistentAction?.onPress;

    return (
      <View style={[styles.immersiveWrapper, { backgroundColor: palette.backdrop }]} testID="immersive-content">
        {selectionMode ? (
            // APP.M3E.001 `of_batch` (O8): the long-press selection mode replaces
            // the feed with the designed checkbox list and batch actions.
            <M3eOffersBatchScreen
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
              onExit={exitSelection}
              onNavigate={openTab}
              onSaveSelected={() => {
                void saveSelectedFavorites();
              }}
              onToggleSelection={toggleSelection}
              onVoteSelected={() => {
                void voteSelectedAvailable();
              }}
              palette={palette}
              selectedOfferIds={selectedOfferIds}
              t={t}
            />
          ) : (
            <M3eOffersFeedScreen
              favoritesOnly={favoritesOnly}
              isGuest={!isAuthenticated}
              loading={initialLoading && combinedOffers.length === 0}
              locationUnavailable={locationUnavailable}
              onComments={openOfferComments}
              onLongPressOffer={(offer) => {
                setSelectionMode(true);
                setSelectedOfferIds([offer.offerId]);
              }}
              onOpenPhotoZoom={(offer, nextPhotoIndex) => setPhotoZoom({ offer, photoIndex: nextPhotoIndex })}
              onSignIn={() => showLogin()}
              onWhySignIn={() => openContextHelp('help.contribute')}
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
                if (isAuthenticated) {
                  openAddOffer();
                }
              }}
              onDirections={openOfferDirections}
              onFavorite={toggleFavorite}
              onNavigate={openTab}
              onOpenDetail={setDetailOffer}
              onOpenMap={() => changePresentationMode('map')}
              onOpenSearch={() => openTab('search')}
              onOpenHelp={openContextHelp}
              onReport={(offer) => {
                if (requireSession()) {
                  setReportDraft(offer);
                }
              }}
              onToggleFavoritesOnly={() => {
                const next = !favoritesOnly;
                setFavoritesOnly(next);
            
                void search(query, radiusMeters, next);
              }}
              onVote={vote}
            />
          )}
        {detailOffer ? (
          <View style={StyleSheet.absoluteFill} testID="m3e-offer-detail-overlay">
            <M3eOfferDetail
              offer={detailOffer}
              palette={palette}
              t={t}
              onClose={() => setDetailOffer(null)}
              onComments={openOfferComments}
              onDirections={openOfferDirections}
              onFavorite={toggleFavorite}
              onOpenPhotoZoom={(offer, nextPhotoIndex) => setPhotoZoom({ offer, photoIndex: nextPhotoIndex })}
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
        {photoZoom ? (
          <View style={StyleSheet.absoluteFill} testID="m3e-photo-zoom-overlay">
            <M3ePhotoZoomOverlay
              initialPhotoIndex={photoZoom.photoIndex}
              offer={photoZoom.offer}
              onClose={() => setPhotoZoom(null)}
              palette={palette}
              t={t}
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

  // APP.M3E.001 `of_map` (O2 · Map standard): the Android standard presentation.
  const mapStatusMessage = pending ? pendingLabel : status ?? persistentStatus;  const mapStatusActionLabel = pending ? undefined : statusAction?.label ?? persistentAction?.label;
  const mapStatusActionHandler = pending ? undefined : statusAction?.onPress ?? persistentAction?.onPress;

  return (
    <View style={styles.screenRoot} testID="offers-map-content">
      <M3eOffersMapScreen
        businesses={results.businesses}
        favoritesOnly={favoritesOnly}
        loading={initialLoading && combinedOffers.length === 0}
        locationUnavailable={locationUnavailable}
        notice={
          mapStatusMessage
            ? {
                message: mapStatusMessage,
                actionLabel: mapStatusActionLabel,
                onAction: mapStatusActionHandler,
              }
            : undefined
        }
        offers={combinedOffers}
        onClearFilters={clearFilters}
        onDirections={openOfferDirections}
        onCreate={() => {
          if (isAuthenticated) {
            openAddOffer();
          }
        }}
        onNavigate={openTab}
        onOpenDetail={setDetailOffer}
        onOpenFeed={() => changePresentationMode('feed')}
        onOpenHelp={openContextHelp}
        onOpenSearch={() => openTab('search')}
        onRetry={() => void search()}
        onRetryLocation={() => void retryLocation()}
        onSelectMarker={(marker) => {
          const matchingOffer = markerOffer(results.offers, marker);
          if (matchingOffer) {
            setDetailOffer(matchingOffer);
          }
        }}
        onToggleFavoritesOnly={() => {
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
      {detailOffer ? (
        <View style={StyleSheet.absoluteFill} testID="m3e-offer-detail-overlay">
          <M3eOfferDetail
            offer={detailOffer}
            palette={palette}
            t={t}
            onClose={() => setDetailOffer(null)}
            onComments={openOfferComments}
            onDirections={openOfferDirections}
            onFavorite={toggleFavorite}
            onOpenPhotoZoom={(offer, nextPhotoIndex) => setPhotoZoom({ offer, photoIndex: nextPhotoIndex })}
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
      {photoZoom ? (
        <View style={StyleSheet.absoluteFill} testID="m3e-photo-zoom-overlay">
          <M3ePhotoZoomOverlay
            initialPhotoIndex={photoZoom.photoIndex}
            offer={photoZoom.offer}
            onClose={() => setPhotoZoom(null)}
            palette={palette}
            t={t}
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
    </View>
  );
}

const styles = StyleSheet.create({
  immersiveWrapper: {
    flex: 1,
  },
  screenRoot: {
    flex: 1,
  },
});
