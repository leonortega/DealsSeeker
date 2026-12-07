import { immersiveScrim } from '../utils/theme';
import { radius, spacing } from '../theme';
import { platformTouchFloor } from '../utils/layout';
import { type ElementRef, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SectionList, StyleSheet, Platform, BackHandler, useWindowDimensions, View } from 'react-native';
import {
  Button,
  Chip,
  IconButton,
  ProgressBar,
  Snackbar,
  Text,
  TouchableRipple,
} from 'react-native-paper';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isRequestAborted } from '../api/client';
import { type DevicePosition, getDevicePositionAsync } from '../utils/deviceLocation';
import { OfferAvailabilityVoteType, OfferItemDto, SearchOffersResponse } from '../api/types';
import { COVERAGE_DISTANCE_OPTIONS, formatCoverageDistance } from '../components/CoverageDistanceControl';
import { ImmersiveOfferFeed, NARROW_BREAKPOINT } from '../components/ImmersiveOfferFeed';
import { ImmersiveFeedTab } from '../components/ImmersiveFeedTabs';
import { M3eOffersFeedScreen } from '../m3e/M3eOffersFeedScreen.android';
import { M3eOffersMapScreen } from '../m3e/M3eOffersMapScreen.android';
import { M3eOfferDetail } from '../m3e/M3eOfferDetail.android';
import { M3eOffersBatchScreen } from '../m3e/M3eOffersBatchScreen.android';
import { M3ePhotoZoomOverlay } from '../m3e/M3ePhotoZoomOverlay.android';
import { M3eDetailStatusSheet } from '../m3e/M3eDetailStatusSheet.android';
import { M3eSignInGuard } from '../m3e/M3eSignInGuard.android';
import { M3eCommentsSheet } from '../m3e/M3eCommentsSheet.android';
import { NativeMapPreview } from '../components/NativeMapPreview';
import { OfferTopBar } from '../components/OfferTopBar';
import { OfferCard } from '../components/OfferCard';
import { OfferFeedSkeleton } from '../components/OfferFeedSkeleton';
import { OfferDetailModal } from '../components/OfferDetailModal';
import { OfferCommentsModal } from '../components/OfferCommentsModal';
import { OfferReportSheet } from '../components/OfferReportSheet';
import { FirstRunSheet } from '../components/FirstRunSheet';
import { HelpSheet, type HelpTopic } from '../components/HelpSheet';
import { OffersStatePanel } from '../components/OffersStatePanel';
import { OFFER_ACTION_LABEL_KEYS } from '../components/OfferActionVocabulary';
import { PresentationModeSwitch, type PresentationMode } from '../components/PresentationModeSwitch';
import { useAbortableRequest } from '../hooks/useAbortableRequest';
import { useApp } from '../hooks/useApp';
import { STATUS_DWELL_MS, useStatusNotice } from '../hooks/useStatusNotice';
import { formatDistanceMeters, partitionOffers } from '../utils/format';
import { selectionFeedback, successFeedback } from '../utils/haptics';
import { openDirections } from '../utils/maps';
import { resolveOffersViewState } from '../utils/offersState';
import { statusColor } from '../utils/statusNotice';
import { resolveOffersGridColumns } from '../utils/layout';
import { loadFirstRunCompleted, saveFirstRunCompleted } from '../utils/storage';
import { resolveEmulatorLocation } from '../utils/emulatorLocation';
import { restoreFocus } from '../utils/focusReturn';

const searchDebounceMs = 300;

export function OffersScreen() {
  const { activeTab, api, clearReportDraft, closeImmersiveOffers, immersiveOffers, isAuthenticated, openAddOffer, openImmersiveOffers, openTab, palette, preferences, reportDraft, runOperation, search: searchState, session, setReportDraft, showLogin, t } =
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
  const { width: viewportWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [feedTab, setFeedTab] = useState<ImmersiveFeedTab>('viewAll');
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
    persistentTone,
    persistentAction,
    statusPersistent,
    reportStatus: setActionStatus,
    reportPending,
    dismissStatus,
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
  const voteTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedOfferIds, setSelectedOfferIds] = useState<string[]>([]);
  const activeUserId = session?.userId ?? 'guest';

  const helpButtonRef = useRef<ElementRef<typeof View> | null>(null);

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
  useEffect(() => {
    if (!photoZoom && !statusSheetOffer && !commentsOffer && !signInGuardVisible) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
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
    });
    return () => subscription.remove();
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
      try {
        const location = await resolveCurrentLocation();
        if (!location) {
          return;
        }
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
        setOffline(false);
      } catch (error) {
        if (!isRequestAborted(error)) {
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
  const listSections = useMemo(
    () => [
      ...(sections.promoted.length > 0
        ? [{ key: 'promoted', title: t('offers.promoted'), data: sections.promoted }]
        : []),
      ...(sections.feed.length > 0 ? [{ key: 'feed', title: t('nav.offers'), data: sections.feed }] : []),
    ],
    [sections, t]
  );
  const combinedOffers = useMemo(() => [...sections.promoted, ...sections.feed], [sections]);

  const state = resolveOffersViewState({
    hasActiveFilters: query.trim().length > 0 || favoritesOnly,
    hasOffers: results.offers.length > 0,
    searchFailed,
    offline,
  });

  const presentationMode: PresentationMode = immersiveOffers ? 'feed' : 'map';
  function changePresentationMode(nextMode: PresentationMode) {
    if (nextMode === 'feed') {
      openImmersiveOffers();
      return;
    }
    closeImmersiveOffers();
  }

  const modeSwitch = (
    <PresentationModeSwitch
      feedLabel={t('offers.mode.feed')}
      mapLabel={t('offers.mode.map')}
      onChange={changePresentationMode}
      palette={palette}
      value={presentationMode}
    />
  );

  const helpButton = (
    <IconButton
      ref={helpButtonRef as never}
      accessibilityLabel={t('common.help')}
      accessibilityRole="button"
      icon="help"
      iconColor={palette.ink}
      onPress={() => setHelpVisible(true)}
      size={20}
      style={[styles.helpButton, { backgroundColor: palette.panel, borderColor: palette.border }]}
      testID="offers-help"
    />
  );

  const locationUnavailablePanel = (
    <View>
      <OffersStatePanel
        actionLabel={t('offers.retry')}
        hint={t('offers.locationUnavailableHint')}
        onAction={() => void retryLocation()}
        palette={palette}
        title={t('offers.locationUnavailable')}
      />
      <Button
        accessibilityLabel={t('common.why')}
        accessibilityRole="button"
        mode="text"
        onPress={() => openContextHelp('help.find')}
        style={styles.whyButton}
        textColor={palette.accentText}
      >
        {t('common.why')}
      </Button>
    </View>
  );

  function dismissFirstRun() {
    setFirstRunVisible(false);
    void saveFirstRunCompleted();
  }

  function clearFilters() {
    setQuery('');
    setFavoritesOnly(false);
    setFeedTab('viewAll');
    void search('', radiusMeters, false);
  }

  function openContextHelp(topic?: HelpTopic) {
    setHelpTopic(topic);
    setHelpVisible(true);
  }

  function panel(title: string, hint: string, actionLabel: string, onAction: () => void) {
    return (
      <View>
        <OffersStatePanel
          actionLabel={actionLabel}
          hint={hint}
          onAction={onAction}
          palette={palette}
          title={title}
        />
        <Button
          accessibilityLabel={t('common.why')}
          accessibilityRole="button"
          mode="text"
          onPress={() => openContextHelp('help.find')}
          style={styles.whyButton}
          textColor={palette.accentText}
        >
          {t('common.why')}
        </Button>
      </View>
    );
  }

  function requireSession(): boolean {
    if (isAuthenticated) {
      return true;
    }
    // OFFERS.GUEST.001-R5: one persistent sign-in gate that keeps the query,
    // radius, presentation mode and open offer (APP.M3E.001 `of_sign_in_guard`
    // on Android; the standard view keeps its status surface).
    if (Platform.OS === 'android') {
      setSignInGuardVisible(true);
    } else {
      setActionStatus(t('auth.signInToContribute'), 'error', null, { persistent: true });
    }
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

  function renderStatePanel() {
    if (state.kind === 'empty') {
      return panel(t('offers.emptyTitle'), t('offers.emptyHint'), t('offers.createFirstOffer'), () => {
        if (requireSession()) {
          openAddOffer();
        }
      });
    }

    if (state.kind === 'offline') {
      return panel(t('offers.offlineTitle'), t('offers.offlineHint'), t('offers.retry'), () => void search());
    }

    if (state.kind === 'search-error') {
      return panel(t('offers.searchFailed'), t('offers.searchFailedHint'), t('offers.retry'), () => void search());
    }

    if (state.kind === 'no-results-filtered') {
      return panel(t('offers.noResults'), t('offers.noResultsHint'), t('offers.clearFilters'), clearFilters);
    }

    return null;
  }

  const gridColumns = resolveOffersGridColumns(viewportWidth);
  const cardWidth = Math.max(
    220,
    (Math.max(320, viewportWidth - 32) - (gridColumns - 1) * 12) / gridColumns
  );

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

  function handleFeedTabChange(tab: ImmersiveFeedTab) {
    const nextFavoritesOnly = tab === 'favorites';
    setFeedTab(tab);
    setFavoritesOnly(nextFavoritesOnly);
    void search(query, radiusMeters, nextFavoritesOnly);
  }

  const hasStatus = Boolean(pending || status || persistentStatus);
  const statusSurface =
    hasStatus ? (
      <Snackbar visible onDismiss={() => undefined} style={styles.statusSurface} testID="offers-status-surface">
        <View style={[styles.statusCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
          {persistentStatus ? (
            <View style={styles.statusLine}>
              <Text
                accessibilityLiveRegion="polite"
                variant="bodyMedium"
                style={{ color: statusColor(palette, persistentTone) }}
              >
                {persistentStatus}
              </Text>
              {persistentAction ? (
                <Button
                  accessibilityLabel={persistentAction.label}
                  accessibilityRole="button"
                  mode="text"
                  onPress={persistentAction.onPress}
                  textColor={palette.ink}
                >
                  {persistentAction.label}
                </Button>
              ) : null}
              <Button
                accessibilityLabel={t('offers.dismissNotice')}
                accessibilityRole="button"
                mode="text"
                onPress={dismissStatus}
                testID="status-dismiss"
                textColor={palette.ink}
              >
                {t('offers.dismissNotice')}
              </Button>
            </View>
          ) : null}
          {pending ? (
            <View>
              <ProgressBar color={palette.accent} />
              <Text accessibilityLiveRegion="polite" variant="bodyMedium" style={{ color: palette.ink }}>
                {pendingLabel}
              </Text>
            </View>
          ) : status ? (
            <View style={styles.statusLine}>
              <Text
                accessibilityLiveRegion="polite"
                variant="bodyMedium"
                style={{ color: statusColor(palette, statusTone) }}
              >
                {status}
              </Text>
              {statusAction ? (
                <Button
                  accessibilityLabel={statusAction.label}
                  accessibilityRole="button"
                  mode="text"
                  onPress={statusAction.onPress}
                  textColor={palette.ink}
                >
                  {statusAction.label}
                </Button>
              ) : null}
            </View>
          ) : null}
        </View>
      </Snackbar>
    ) : null;

  // APP.M3E.001 + OFFERS.COMMENTS.001: Android presents comments through the
  // approved st_comments sheet in every Offers presentation (immersive feed and map).
  const commentsSheet = commentsOffer ? (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: immersiveScrim }]} testID="m3e-comments-overlay">
      <M3eCommentsSheet
        offer={commentsOffer}
        palette={palette}
        t={t}
        createComment={(offerId, body) => api.createOfferComment(offerId, { body })}
        getComments={(offerId, limit, after) => api.getOfferComments(offerId, limit, after)}
        onClose={() => setCommentsOffer(null)}
      />
    </View>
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
    const androidFeed = Platform.OS === 'android';
    const statusMessage = pending ? pendingLabel : status ?? persistentStatus;
    const statusActionLabel = pending ? undefined : statusAction?.label ?? persistentAction?.label;
    const statusActionHandler = pending ? undefined : statusAction?.onPress ?? persistentAction?.onPress;

    return (
      <View style={[styles.immersiveWrapper, { backgroundColor: palette.backdrop }]} testID="immersive-content">
        {androidFeed ? null : locationUnavailable ||
        (state.kind !== 'none' && !(state.kind === 'empty' && initialLoading)) ? (
          <View pointerEvents="box-none" style={styles.immersiveStateOverlay} testID="immersive-state-overlay">
            {locationUnavailable ? locationUnavailablePanel : renderStatePanel()}
          </View>
        ) : null}
        {androidFeed ? null : statusSurface}
        {androidFeed ? (
          selectionMode ? (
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
                setFeedTab(next ? 'favorites' : 'viewAll');
                void search(query, radiusMeters, next);
              }}
              onVote={vote}
            />
          )
        ) : (
        <ImmersiveOfferFeed
          feedTab={feedTab}
          loading={initialLoading && combinedOffers.length === 0}
          headerControl={modeSwitch}
          helpControl={helpButton}
          returnFocusRef={helpButtonRef}
          offers={combinedOffers}
          onComments={openOfferComments}
          onDirections={openOfferDirections}
          onFavorite={toggleFavorite}
          onFeedTabChange={handleFeedTabChange}
          onRadiusChange={(nextRadius) => {
            setRadiusMeters(nextRadius);
            void search(query, nextRadius, favoritesOnly);
          }}
          onReport={(offer) => { if (requireSession()) { setReportDraft(offer); } }}
          onSearch={(nextQuery) => {
            setQuery(nextQuery);
            void search(nextQuery, radiusMeters, favoritesOnly);
          }}
          onVote={vote}
          query={query}
          radiusMeters={radiusMeters}
          onOpenSearchDestination={() => openTab('search')}
          selectionMode={selectionMode}
          selectedOfferIds={selectedOfferIds}
          onToggleSelection={toggleSelection}
          onExitSelection={exitSelection}
        />
        )}
        {androidFeed && detailOffer ? (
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
        {androidFeed && photoZoom ? (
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
        {androidFeed && statusSheetOffer ? (
          <M3eDetailStatusSheet
            offer={statusSheetOffer}
            onDirections={openOfferDirections}
            onClose={() => setStatusSheetOffer(null)}
            palette={palette}
            t={t}
          />
        ) : null}
        {androidFeed ? commentsSheet : null}
        {androidFeed ? signInGuard : null}
        {androidFeed ? null : (
          <>
            <OfferDetailModal
              offer={detailOffer}
              onClose={() => setDetailOffer(null)}
              onComments={openOfferComments}
              onDirections={openOfferDirections}
              onFavorite={toggleFavorite}
              onVote={vote}
              onReport={(offer) => { if (requireSession()) { setReportDraft(offer); } }}
              returnFocusRef={helpButtonRef}
              visible={detailOffer !== null}
            />
            <OfferCommentsModal
              offer={commentsOffer}
              onClose={() => setCommentsOffer(null)}
              returnFocusRef={helpButtonRef}
              visible={commentsOffer !== null}
            />
          </>
        )}
        <HelpSheet onClose={() => setHelpVisible(false)} returnFocusRef={helpButtonRef} topic={helpTopic} visible={helpVisible} />
        <OfferReportSheet
          draft={reportDraft}
          onClose={() => {
            clearReportDraft();
            restoreFocus(helpButtonRef);
          }}
          returnFocusRef={helpButtonRef}
          visible={reportDraft !== null}
        />
        <FirstRunSheet onDismiss={dismissFirstRun} returnFocusRef={helpButtonRef} visible={firstRunVisible} />
      </View>
    );
  }

  // APP.M3E.001 `of_map` (O2 · Map standard): the Android standard presentation.
  if (Platform.OS === 'android') {
    const mapStatusMessage = pending ? pendingLabel : status ?? persistentStatus;
    const mapStatusActionLabel = pending ? undefined : statusAction?.label ?? persistentAction?.label;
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
          onSelectMarker={(marker) => void openDirections(marker.location, preferences.navigationMode)}
          onToggleFavoritesOnly={() => {
            const next = !favoritesOnly;
            setFavoritesOnly(next);
            setFeedTab(next ? 'favorites' : 'viewAll');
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
        <HelpSheet
          onClose={() => setHelpVisible(false)}
          returnFocusRef={helpButtonRef}
          topic={helpTopic}
          visible={helpVisible}
        />
        <OfferReportSheet
          draft={reportDraft}
          onClose={() => {
            clearReportDraft();
            restoreFocus(helpButtonRef);
          }}
          returnFocusRef={helpButtonRef}
          visible={reportDraft !== null}
        />
      </View>
    );
  }

  return (
    <View style={styles.screenRoot}>
      <View pointerEvents="box-none" style={styles.topBar}>
        <OfferTopBar
          headerControl={null}
          helpControl={helpButton}
          isNarrow={viewportWidth < NARROW_BREAKPOINT}
          onSearch={() => openTab('search')}
          palette={palette}
          searchLabel={t('offers.search')}
          surfaceColor={palette.background}
          title={t('app.title')}
          titleColor={palette.ink}
        />
      </View>
      {statusSurface}
      <SectionList
        testID="offers-scroll"
        contentContainerStyle={[styles.content, { paddingBottom: 180 + insets.bottom, paddingHorizontal: spacing.lg, paddingTop: 68 }]}
        sections={listSections}
        keyExtractor={(item) => item.offerId}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={{ backgroundColor: palette.background }}
        ListHeaderComponent={
          <>
            <View style={styles.modeRow} testID="offers-mode-row">
              {modeSwitch}
            </View>
            <View style={styles.filterRow} testID="offers-filter-row">
              <Chip
                accessibilityLabel={`${t('offers.withinDistance')} ${formatCoverageDistance(radiusMeters)}`}
                accessibilityRole="button"
                icon="near-me"
                onPress={() => openTab('search')}
                style={[styles.filterChip, { backgroundColor: palette.accentMuted, borderColor: palette.border }]}
                testID="offers-coverage-summary"
                textStyle={{ color: palette.accentText }}
              >
                {`${t('offers.withinDistance')} ${formatCoverageDistance(radiusMeters)}`}
              </Chip>
              <Chip
                accessibilityLabel={t('offers.favoritesOnly')}
                accessibilityRole="button"
                accessibilityState={{ selected: favoritesOnly }}
                icon="heart"
                onPress={() => {
                  const next = !favoritesOnly;
                  setFavoritesOnly(next);
                  setFeedTab(next ? 'favorites' : 'viewAll');
                  void search(query, radiusMeters, next);
                }}
                selected={favoritesOnly}
                style={[styles.filterChip, { backgroundColor: favoritesOnly ? palette.accentMuted : palette.panel, borderColor: palette.border }]}
                testID="offers-favorites-only"
                textStyle={{ color: favoritesOnly ? palette.accentText : palette.ink }}
              >
                {t('offers.favoritesOnly')}
              </Chip>
              {selectionMode ? null : (
                <IconButton
                  accessibilityLabel={t('offers.select')}
                  accessibilityRole="button"
                  icon="playlist-check"
                  iconColor={palette.ink}
                  onPress={() => setSelectionMode(true)}
                  style={[styles.filterChip, { backgroundColor: palette.panel, borderColor: palette.border }]}
                  testID="offers-select-mode"
                />
              )}
            </View>

            {selectionMode ? (
              <View style={styles.actionRow} testID="offers-batch-actions">
                <Button
                  accessibilityLabel={t('offers.batchDone')}
                  accessibilityRole="button"
                  buttonColor={palette.panel}
                  mode="contained"
                  onPress={exitSelection}
                  style={styles.actionButton}
                  textColor={palette.ink}
                >
                  {t('offers.batchDone')}
                </Button>
                <Button
                  accessibilityLabel={t('offers.batchFavorite')}
                  accessibilityRole="button"
                  buttonColor={palette.panel}
                  disabled={selectedOfferIds.length === 0}
                  mode="contained"
                  onPress={() => void saveSelectedFavorites()}
                  style={styles.actionButton}
                  textColor={palette.ink}
                >
                  {t('offers.batchFavorite')}
                </Button>
                <Button
                  accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.available)}
                  accessibilityRole="button"
                  buttonColor={palette.panel}
                  disabled={selectedOfferIds.length === 0}
                  mode="contained"
                  onPress={() => void voteSelectedAvailable()}
                  style={styles.actionButton}
                  textColor={palette.ink}
                >
                  {t(OFFER_ACTION_LABEL_KEYS.available)}
                </Button>
              </View>
            ) : null}

            {locationUnavailable ? locationUnavailablePanel : null}

            {initialLoading && results.offers.length === 0 && !offline ? (
              <OfferFeedSkeleton />
            ) : (
              renderStatePanel()
            )}

            {userLocation ? (
              <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border, padding: 0 }]}>
                <NativeMapPreview
                  businesses={results.businesses}
                  center={userLocation}
                  height={150}
                  onSelectMarker={(marker) => void openDirections(marker.location, preferences.navigationMode)}
                  radiusMeters={radiusMeters}
                />
              </View>
            ) : null}
          </>
        }
        renderSectionHeader={({ section }) =>
          section.key === 'promoted' ? (
            <Text variant="titleMedium" style={{ color: palette.ink }}>
              {section.title}
            </Text>
          ) : null
        }
        renderItem={({ item: offer }) => (
          <View style={gridColumns === 1 ? styles.gridCellFull : [styles.gridCell, { width: cardWidth }]}>
            <OfferCard
              compact
              offer={offer}
              onComments={openOfferComments}
              onDirections={openOfferDirections}
              onFavorite={toggleFavorite}
              onOpenDetail={setDetailOffer}
              onReport={(offer) => { if (requireSession()) { setReportDraft(offer); } }}
              onVote={vote}
              query={query}
              selectionMode={selectionMode}
              selected={selectionMode && selectedOfferIds.includes(offer.offerId)}
              onToggleSelection={toggleSelection}
            />
          </View>
        )}
      />

      <OfferDetailModal
        offer={detailOffer}
        onClose={() => setDetailOffer(null)}
        onComments={openOfferComments}
        onDirections={openOfferDirections}
        onFavorite={toggleFavorite}
        onVote={vote}
        onReport={(offer) => { if (requireSession()) { setReportDraft(offer); } }}
        returnFocusRef={helpButtonRef}
        visible={detailOffer !== null}
      />
      <OfferCommentsModal
        offer={commentsOffer}
        onClose={() => setCommentsOffer(null)}
        returnFocusRef={helpButtonRef}
        visible={commentsOffer !== null}
      />
      <HelpSheet onClose={() => setHelpVisible(false)} returnFocusRef={helpButtonRef} topic={helpTopic} visible={helpVisible} />
      <OfferReportSheet
        draft={reportDraft}
        onClose={() => {
          clearReportDraft();
          restoreFocus(helpButtonRef);
        }}
        returnFocusRef={helpButtonRef}
        visible={reportDraft !== null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
    paddingBottom: 24,
  },
  immersiveWrapper: {
    flex: 1,
  },
  immersiveStateOverlay: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 176,
    zIndex: 3,
  },
  filterChip: {
    alignSelf: 'center',
  },
  screenRoot: {
    flex: 1,
  },
  topBar: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 2,
  },
  helpButton: {
    alignItems: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    height: platformTouchFloor,
    justifyContent: 'center',
    width: platformTouchFloor,
  },
  fallbackNotice: {
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.xs,
    marginHorizontal: 16,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  statusSurface: {
    left: spacing.lg,
    position: 'absolute',
    right: spacing.lg,
    top: 116,
    zIndex: 6,
  },
  statusCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  statusLine: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  feedbackToast: {
    alignItems: 'flex-start',
    bottom: 176,
    left: spacing.lg,
    maxWidth: '70%',
    position: 'absolute',
    right: spacing.lg,
    zIndex: 5,
  },
  panel: {
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  modeRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginRight: spacing.lg,
  },
  actionButton: {
    borderRadius: radius.full,
    flex: 1,
    flexShrink: 1,
    minHeight: platformTouchFloor,
    paddingHorizontal: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridCell: {
    minWidth: 0,
  },
  gridCellFull: {
    width: '100%',
  },
  whyButton: {
    alignSelf: 'flex-start',
    minHeight: platformTouchFloor,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
});
