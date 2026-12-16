import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { OfferItemDto } from '../api/types';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import { selectionFeedback } from '../utils/haptics';
import { openDirections } from '../utils/maps';
import { resolveEmulatorLocation } from '../utils/emulatorLocation';
import { HelpSheet, type HelpTopic } from '../components/HelpSheet';
import { M3eFavoritesScreen } from '../m3e/M3eFavoritesScreen.android';
import { M3eSignInGuard } from '../m3e/M3eSignInGuard.android';
import { M3eRisingSheet } from '../m3e/M3eRisingSheet.android';
import { referencePalette } from '../m3e/referenceDesign';

type Tone = 'neutral' | 'error' | 'success';
type StatusAction = { label: string; onPress: () => void };

export function FavoritesScreen() {
  const { activeTab, api, isAuthenticated, openDetail, openTab, palette, preferences, showLogin, t } = useApp();
  const [offers, setOffers] = useState<OfferItemDto[]>([]);
  // True from mount until this visit's load settles, so the initial empty
  // `offers` cannot present the empty state before the saved set arrives
  // (OFFERS.FAVORITES.001-R22); the Offers/comments screens use the same gate.
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);
  const [helpTopic, setHelpTopic] = useState<HelpTopic | undefined>(undefined);
  const {
    status,
    statusAction,
    pending,
    pendingLabel,
    reportStatus: reportNotice,
    reportPending,
    clearStatus,
  } = useStatusNotice();

  function reportStatus(message: string | null, tone: Tone = 'neutral', action: StatusAction | null = null) {
    reportNotice(message, tone, action);
    announceStatus(message);
  }

  async function resolveLocation() {
    const override = resolveEmulatorLocation();
    if (override) {
      return override;
    }

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.LocationAccuracy.Balanced,
      });
      return { lat: position.coords.latitude, lng: position.coords.longitude };
    } catch {
      return null;
    }
  }

  async function load(isRetry = false) {
    // OFFERS.GUEST.001-R9: a guest never loads saved data (or asks for location).
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    // A fresh attempt replaces the standing no-position state with the
    // loading state until it settles (APP.LOCATION.UNAVAILABLE.001-R13); a
    // failed attempt below restores that state.
    setLocationUnavailable(false);
    setLoadFailed(false);
    try {
      const userLocation = await resolveLocation();
      if (!userLocation) {
        setOffers([]);
        setLocationUnavailable(true);
        if (isRetry) {
          reportStatus(t('offers.locationRetryFailed'), 'error');
        }
        return;
      }

      setLocationUnavailable(false);
      try {
        const response = await api.searchOffers({
          query: '',
          userLocation,
          radiusMeters: 5000,
          locale: preferences.language,
          favoritesOnly: true,
        });
        setOffers(response.offers);
      } catch {
        // A failed load presents the error state with retry, never the empty one (R23).
        setLoadFailed(true);
        announceStatus(t('favorites.loadFailed'));
      }
    } finally {
      setLoading(false);
    }
  }

  async function removeFavorite(offer: OfferItemDto) {
    reportPending(t('common.saving'));
    const previousIndex = offers.findIndex((item) => item.offerId === offer.offerId);
    let result;
    try {
      result = await api.setOfferFavorite(offer.offerId, { isFavorite: false });
    } catch {
      reportStatus(t('favorites.removeFailed'), 'error');
      return;
    }

    if (!result.success) {
      reportStatus(t('favorites.removeFailed'), 'error');
      return;
    }

    setOffers((current) => current.filter((item) => item.offerId !== offer.offerId));
    setSelectedOfferId((current) => (current === offer.offerId ? null : current));
    reportStatus(t('offers.favoriteReverted'), 'neutral', {
      label: t('common.undo'),
      onPress: () => {
        void api
          .setOfferFavorite(offer.offerId, { isFavorite: true })
          .then((undoResult) => {
            if (!undoResult.success) {
              reportStatus(t('favorites.removeFailed'), 'error');
              return;
            }
            setOffers((current) => {
              if (current.some((item) => item.offerId === offer.offerId)) {
                return current;
              }
              const restored = current.slice();
              restored.splice(previousIndex < 0 ? restored.length : previousIndex, 0, offer);
              return restored;
            });
            reportStatus(t('offers.favoriteUpdated'), 'success');
          })
          .catch(() => {
            // The undo is optional; a rejected request leaves the saved state as
            // it is and says so instead of escaping as an unhandled rejection.
            reportStatus(t('favorites.removeFailed'), 'error');
          });
      },
    });
    selectionFeedback();
  }

  function toggleSelection(offerId: string) {
    selectionFeedback();
    setSelectedOfferId((current) => (current === offerId ? null : offerId));
  }

  // Every visit lists the current saved set (OFFERS.FAVORITES.001-R4/R5). Native
  // tabs keep this screen mounted, so mount is not a visit: focusing is the only
  // trigger, including the first one, so a saved set changed since boot is not
  // shown stale (the spec's "no list left over from a previous visit").
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [preferences.language])
  );

  useEffect(() => () => clearStatus(), [clearStatus]);

  // APP.M3E.001 H2/H3: the Favorites destination draws the approved frames; the
  // frame/data mapping lives in `favoritesBindings`.
  const notice = pending
    ? pendingLabel
      ? { message: pendingLabel }
      : undefined
    : status
      ? { message: status, actionLabel: statusAction?.label, onAction: statusAction?.onPress }
      : undefined;

  // The Favorites view is a modal panel: while another destination is active it
  // stays unmounted, so it enters cleanly on every visit instead of keeping a
  // stale open window mounted (the Search/Suggestions pattern).
  if (activeTab !== 'favorites') {
    return null;
  }

  // OFFERS.GUEST.001-R4/R5: the saved set is user-scoped, so a guest gets the
  // sign-in gate instead of a misleading empty saved state.
  if (!isAuthenticated) {
    return (
      <>
        <M3eSignInGuard
          palette={referencePalette(palette)}
          t={t}
          onSignIn={() => showLogin()}
          onKeepBrowsing={() => openTab('offers')}
          onHelp={() => {
            setHelpTopic('help.contribute');
            setHelpVisible(true);
          }}
        />
        <HelpSheet onClose={() => setHelpVisible(false)} topic={helpTopic} visible={helpVisible} />
      </>
    );
  }

  return (
    <>
      {/* Favorites is one of the shared panels: the same rising container as
          Search, Suggestions, Report and Offer detail, closing back to Offers.
          The destination presents the reference palette (APP.THEME.001-R21). */}
      <M3eRisingSheet
        title={t('nav.favorites.short')}
        closeLabel={t('common.close')}
        palette={referencePalette(palette)}
        testIDPrefix="m3e-favorites-panel"
        onClose={() => openTab('offers')}
      >
        <M3eFavoritesScreen
          loadFailed={loadFailed}
          loading={loading}
          locationUnavailable={locationUnavailable}
          onRetryLoad={() => void load(true)}
          notice={notice}
          offers={offers}
          palette={referencePalette(palette)}
          selectedOfferId={selectedOfferId}
          t={t}
          onBrowseOffers={() => openTab('offers')}
          onDirections={(offer) => void openDirections(offer.location, preferences.navigationMode)}
          onOpenDetail={(offer) => {
            openDetail(offer.offerId);
            openTab('offers');
          }}
          onOpenHelp={(topic) => {
            setHelpTopic(topic);
            setHelpVisible(true);
          }}
          onRemoveSelected={() => {
            const offer = offers.find((item) => item.offerId === selectedOfferId);
            if (offer) {
              void removeFavorite(offer);
            }
          }}
          onRetryLocation={() => void load(true)}
          onToggleSelection={toggleSelection}
        />
      </M3eRisingSheet>
      <HelpSheet onClose={() => setHelpVisible(false)} topic={helpTopic} visible={helpVisible} />
    </>
  );
}
