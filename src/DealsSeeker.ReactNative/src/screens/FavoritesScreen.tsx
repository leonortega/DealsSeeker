import { platformTouchFloor } from '../utils/layout';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { Button, Card, List, ProgressBar, Snackbar, Text } from 'react-native-paper';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { OfferItemDto } from '../api/types';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import { statusColor } from '../utils/statusNotice';
import { selectionFeedback } from '../utils/haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { openDirections } from '../utils/maps';
import { OFFER_ACTION_LABEL_KEYS } from '../components/OfferActionVocabulary';
import { formatDistanceMeters, shorten } from '../utils/format';
import { radius, spacing } from '../theme';
import { resolveEmulatorLocation } from '../utils/emulatorLocation';
import { HelpSheet, type HelpTopic } from '../components/HelpSheet';
import { M3eFavoritesScreen } from '../m3e/M3eFavoritesScreen.android';

type Tone = 'neutral' | 'error' | 'success';
type StatusAction = { label: string; onPress: () => void };

export function FavoritesScreen() {
  const { api, openTab, palette, preferences, t } = useApp();
  const insets = useSafeAreaInsets();
  const [offers, setOffers] = useState<OfferItemDto[]>([]);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);
  const [helpTopic, setHelpTopic] = useState<HelpTopic | undefined>(undefined);
  const {
    status,
    statusTone,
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
    const userLocation = await resolveLocation();
    if (!userLocation) {
      setOffers([]);
      setLocationUnavailable(true);
      setRetryFailed(isRetry);
      return;
    }

    setLocationUnavailable(false);
    setRetryFailed(false);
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
      reportStatus(t('favorites.loadFailed'));
    }
  }

  async function removeFavorite(offer: OfferItemDto) {
    reportPending(t('common.saving'));
    const previousIndex = offers.findIndex((item) => item.offerId === offer.offerId);
    const result = await api.setOfferFavorite(offer.offerId, { isFavorite: false });
    if (!result.success) {
      reportStatus(t('favorites.removeFailed'), 'error');
      return;
    }

    setOffers((current) => current.filter((item) => item.offerId !== offer.offerId));
    setSelectedOfferId((current) => (current === offer.offerId ? null : current));
    reportStatus(t('offers.favoriteReverted'), 'neutral', {
      label: t('common.undo'),
      onPress: () => {
        void api.setOfferFavorite(offer.offerId, { isFavorite: true }).then((undoResult) => {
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
        });
      },
    });
    selectionFeedback();
  }

  function toggleSelection(offerId: string) {
    selectionFeedback();
    setSelectedOfferId((current) => (current === offerId ? null : offerId));
  }

  useEffect(() => {
    void load();
  }, [preferences.language]);

  // Reopening the destination lists the current saved set (OFFERS.FAVORITES.001-R4/R5).
  // Native tabs keep this screen mounted, so the mount effect above does not run
  // again on a later visit; the first focus is skipped because mount already loaded.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void load();
    }, [preferences.language])
  );

  useEffect(() => () => clearStatus(), [clearStatus]);

  if (Platform.OS === 'android') {
    // APP.M3E.001 H2/H3: the Android Favorites destination draws the approved
    // frames; the frame/data mapping lives in `favoritesBindings`.
    const notice = pending
      ? pendingLabel
        ? { message: pendingLabel }
        : undefined
      : status
        ? { message: status, actionLabel: statusAction?.label, onAction: statusAction?.onPress }
        : undefined;

    return (
      <>
        <M3eFavoritesScreen
          locationUnavailable={locationUnavailable}
          notice={notice}
          offers={offers}
          palette={palette}
          selectedOfferId={selectedOfferId}
          t={t}
          onBrowseOffers={() => openTab('offers')}
          onDirections={(offer) => void openDirections(offer.location, preferences.navigationMode)}
          onOpenHelp={(topic) => {
            setHelpTopic(topic);
            setHelpVisible(true);
          }}
          onRemoveFavorite={(offer) => void removeFavorite(offer)}
          onRemoveSelected={() => {
            const offer = offers.find((item) => item.offerId === selectedOfferId);
            if (offer) {
              void removeFavorite(offer);
            }
          }}
          onRetryLocation={() => void load(true)}
          onToggleSelection={toggleSelection}
        />
        <HelpSheet onClose={() => setHelpVisible(false)} topic={helpTopic} visible={helpVisible} />
      </>
    );
  }

  if (locationUnavailable) {
    return (
      <View style={[styles.unavailableScreen, { backgroundColor: palette.background }]} testID="favorites-location-unavailable">
        <Card style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Card.Title
            title={t('favorites.title')}
            titleNumberOfLines={0}
            titleStyle={{ color: palette.ink }}
            titleVariant="headlineSmall"
          />
          <Card.Content>
            <View accessible accessibilityRole="alert" style={styles.unavailableCopy}>
              <Card.Title
                title={t('offers.locationUnavailable')}
                titleNumberOfLines={0}
                titleStyle={{ color: palette.ink }}
                titleVariant="titleMedium"
                subtitle={retryFailed ? t('offers.locationRetryFailed') : t('offers.locationUnavailableHint')}
                subtitleNumberOfLines={0}
                subtitleStyle={{ color: palette.inkMuted }}
                subtitleVariant="bodyMedium"
              />
            </View>
          </Card.Content>
          <Card.Actions>
            <Button
              accessibilityLabel={t('offers.retryLocation')}
              accessibilityRole="button"
              buttonColor={palette.panelAlt}
              mode="contained"
              onPress={() => void load(true)}
              style={styles.retryButton}
              testID="favorites-location-retry"
              textColor={palette.ink}
            >
              {t('offers.retryLocation')}
            </Button>
          </Card.Actions>
        </Card>
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom, paddingTop: insets.top + spacing.sm }]}
      data={offers}
      keyExtractor={(item) => item.offerId}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text variant="headlineSmall" style={{ color: palette.ink }}>
            {t('favorites.title')}
          </Text>
          {offers.length === 0 ? (
            <View style={styles.emptyBlock} testID="favorites-empty">
              <Text variant="titleMedium" style={{ color: palette.ink }}>
                {t('favorites.emptyTitle')}
              </Text>
              <Text variant="bodyMedium" style={{ color: palette.inkMuted }}>
                {t('favorites.emptyHint')}
              </Text>
              <Button
                accessibilityLabel={t('favorites.browse')}
                accessibilityRole="button"
                icon="compass"
                mode="contained"
                onPress={() => openTab('offers')}
                style={styles.browse}
                testID="favorites-browse"
              >
                {t('favorites.browse')}
              </Button>
            </View>
          ) : null}
        </View>
      }
      ListFooterComponent={
        pending || status ? (
          <Snackbar visible onDismiss={() => undefined} style={styles.statusRow} testID="favorites-status">
            {pending ? <ProgressBar color={palette.accent} /> : null}
            <Text
              accessibilityLiveRegion="polite"
              variant="bodyMedium"
              style={{ color: statusColor(palette, statusTone) }}
            >
              {pending ? pendingLabel : status}
            </Text>
            {!pending && statusAction ? (
              <Button
                accessibilityLabel={statusAction.label}
                accessibilityRole="button"
                mode="text"
                onPress={statusAction.onPress}
                textColor={palette.accentText ?? palette.ink}
              >
                {statusAction.label}
              </Button>
            ) : null}
          </Snackbar>
        ) : undefined
      }
      renderItem={({ item: offer }) => (
        <View style={[styles.row, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.rowLead}>
            <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
              <List.Icon color={palette.accentText} icon="heart" />
            </View>
            <View style={styles.rowCopy}>
              <Text numberOfLines={2} variant="titleMedium" style={{ color: palette.ink }}>
                {offer.businessName}
              </Text>
              <Text numberOfLines={1} variant="bodyMedium" style={{ color: palette.inkMuted }}>
                {`${formatDistanceMeters(offer.distanceMeters)} · ${t('favorites.saved')}`}
              </Text>
              <Text numberOfLines={2} variant="bodySmall" style={{ color: palette.inkMuted }}>
                {shorten(offer.description, 90)}
              </Text>
            </View>
          </View>
          <View style={styles.rowActions}>
            <Button
              accessibilityLabel={t(OFFER_ACTION_LABEL_KEYS.directions)}
              accessibilityRole="button"
              icon="directions"
              mode="text"
              onPress={() => void openDirections(offer.location, preferences.navigationMode)}
              textColor={palette.ink}
            >
              {preferences.navigationMode === 'car' ? t('offers.directions.car') : t('offers.directions.walk')}
            </Button>
            <Button
              accessibilityLabel={t('offers.favoriteRemove')}
              accessibilityRole="button"
              accessibilityState={{ selected: true }}
              icon="heart-off"
              mode="text"
              onPress={() => void removeFavorite(offer)}
              textColor={palette.danger}
              testID={`favorites-remove-${offer.offerId}`}
            >
              {t('offers.favoriteRemove')}
            </Button>
          </View>
        </View>
      )}
      style={{ backgroundColor: palette.background }}
      testID="favorites-scroll"
    />
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  header: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  panel: {
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  emptyBlock: {
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  browse: {
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    minHeight: platformTouchFloor,
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  row: {
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.sm,
  },
  rowLead: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rowCopy: {
    flex: 1,
    gap: spacing.xs / 2,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'flex-end',
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  unavailableScreen: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  retryButton: {
    alignItems: 'center',
    borderRadius: radius.md,
    justifyContent: 'center',
    minHeight: platformTouchFloor,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  unavailableCopy: {
    gap: spacing.sm,
  },
});