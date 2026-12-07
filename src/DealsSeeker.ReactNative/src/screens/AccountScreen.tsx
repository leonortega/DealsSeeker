import {
  Avatar,
  Button,
  Dialog,
  Divider,
  List,
  Portal,
  RadioButton,
  Snackbar,
  Surface,
  Switch,
  Text,
} from 'react-native-paper';
import { useEffect, useState } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { OfferItemDto, ThemeMode, ThemeWorld, UserProfileDto } from '../api/types';
import { AvatarPicker } from '../components/AvatarPicker';
import { AccountView } from './accountView.android';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import type { StatusTone } from '../utils/statusNotice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { avatarEmoji } from '../utils/avatars';
import { shorten } from '../utils/format';
import { platformTouchFloor } from '../utils/layout';
import { radius, spacing } from '../theme';

const themeOptions: Array<{ mode: ThemeMode; labelKey: string }> = [
  { mode: 'system', labelKey: 'nav.systemTheme' },
  { mode: 'light', labelKey: 'nav.lightTheme' },
  { mode: 'dark', labelKey: 'nav.darkTheme' },
];

const themeWorlds: Array<{ world: ThemeWorld; labelKey: string }> = [
  { world: 'golden', labelKey: 'theme.golden' },
  { world: 'market', labelKey: 'theme.market' },
  { world: 'tangerine', labelKey: 'theme.tangerine' },
];

export function AccountScreen() {
  const { activeTab, api, avatarId, logout, openAddOffer, palette, preferences, saveAvatar, setLanguage, setNavigationMode, setThemeMode, setThemeWorld, t } =
    useApp();
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [offers, setOffers] = useState<OfferItemDto[]>([]);
  const [pendingRemoval, setPendingRemoval] = useState<OfferItemDto | null>(null);
  const { status, statusTone, reportStatus: reportNotice } = useStatusNotice();
  const carMode = preferences.navigationMode === 'car';

  function reportStatus(message: string | null, tone: StatusTone = 'neutral') {
    reportNotice(message, tone);
    announceStatus(message);
  }

  function toggleNavigationMode() {
    void setNavigationMode(carMode ? 'pedestrian' : 'car');
  }

  async function selectAvatar(nextAvatarId: string) {
    const saved = await saveAvatar(nextAvatarId);
    if (!saved) {
      reportStatus(t('account.avatarSaveFailed'), 'error');
      return;
    }

    setProfile((current) => (current ? { ...current, avatarId: nextAvatarId } : current));
  }

  async function confirmRemoval() {
    const offer = pendingRemoval;
    setPendingRemoval(null);
    if (!offer) {
      return;
    }

    const result = await api.deleteOffer(offer.offerId);
    if (!result.success) {
      reportStatus(t('account.offerRemoveFailed'), 'error');
      return;
    }

    setOffers((current) => current.filter((item) => item.offerId !== offer.offerId));
    reportStatus(t('account.offerRemoved'));
  }

  useEffect(() => {
    if (activeTab !== 'account') {
      return;
    }

    async function load() {
      const nextProfile = await api.getMyProfile();
      const nextOffers = await api.getMyOffers();
      setProfile(nextProfile);
      setOffers(nextOffers ?? []);
    }

    void load();
  }, [activeTab]);

  if (activeTab !== 'account') {
    return null;
  }

  if (Platform.OS === 'android') {
    // APP.M3E.001 C4-C9: the Android account destination is the designed frames.
    return (
      <AccountView
        avatarId={avatarId}
        carMode={carMode}
        displayName={profile?.displayName ?? t('account.title')}
        email={profile?.email ?? ''}
        language={preferences.language}
        offers={offers.map((offer) => ({
          businessName: offer.businessName,
          description: shorten(offer.description, 100),
          offerId: offer.offerId,
        }))}
        palette={palette}
        pendingRemoval={
          pendingRemoval
            ? {
                businessName: pendingRemoval.businessName,
                description: shorten(pendingRemoval.description, 100),
                offerId: pendingRemoval.offerId,
              }
            : null
        }
        status={status}
        systemTheme={preferences.themeMode === 'system'}
        t={t}
        themeWorld={preferences.themeWorld}
        onAddOffer={() => openAddOffer()}
        onConfirmRemove={() => void confirmRemoval()}
        onDismissRemove={() => setPendingRemoval(null)}
        onEditOffer={(offerId) => openAddOffer(offerId)}
        onLogout={() => void logout()}
        onRemoveOffer={(offerId) => {
          const target = offers.find((offer) => offer.offerId === offerId);
          if (target) {
            setPendingRemoval(target);
          }
        }}
        onSelectAvatar={(nextAvatarId) => void selectAvatar(nextAvatarId)}
        onSelectWorld={(world) => void setThemeWorld(world)}
        onToggleLanguage={() => void setLanguage(preferences.language === 'en' ? 'es' : 'en')}
        onToggleNavigationMode={toggleNavigationMode}
        onToggleSystemTheme={() =>
          void setThemeMode(preferences.themeMode === 'system' ? 'light' : 'system')
        }
      />
    );
  }

  const statusColor =
    statusTone === 'error'
      ? palette.danger
      : statusTone === 'success'
        ? palette.success
        : palette.inkMuted;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <FlatList
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl * 2 + insets.bottom }]}
        data={offers}
        keyExtractor={(item) => item.offerId}
        style={{ backgroundColor: palette.background }}
        testID="account-scroll"
        ListHeaderComponent={
          <>
            <Surface elevation={1} style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <View style={styles.heroTop}>
                <Avatar.Text
                  color={palette.onAccent}
                  label={avatarEmoji(profile?.avatarId ?? avatarId)}
                  size={56}
                  style={{ backgroundColor: palette.accentMuted }}
                />
                <Text variant="titleLarge" style={{ color: palette.ink }}>
                  {profile?.displayName ?? t('account.title')}
                </Text>
              </View>
              <View style={styles.accountDetails}>
                <Text numberOfLines={2} variant="bodyMedium" style={{ color: palette.inkMuted }}>
                  {profile?.email ?? ''}
                </Text>
                <Button
                  accessibilityLabel={t('account.logout')}
                  buttonColor={palette.danger}
                  contentStyle={styles.buttonContent}
                  mode="contained"
                  onPress={() => void logout()}
                  style={styles.logout}
                  textColor={palette.onDanger}
                >
                  {t('account.logout')}
                </Button>
              </View>
            </Surface>

            <Surface elevation={1} style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text variant="titleLarge" style={{ color: palette.ink }}>
                {t('account.settings')}
              </Text>
              <List.Section>
                <List.Subheader style={{ color: palette.inkMuted }}>{t('settings.world')}</List.Subheader>
                <RadioButton.Group
                  onValueChange={(value) => void setThemeWorld(value as ThemeWorld)}
                  value={preferences.themeWorld}
                >
                  {themeWorlds.map(({ world, labelKey }) => (
                    <RadioButton.Item
                      accessibilityLabel={t(labelKey)}
                      key={world}
                      label={t(labelKey)}
                      style={styles.choice}
                      value={world}
                    />
                  ))}
                </RadioButton.Group>
                <Divider style={{ backgroundColor: palette.border }} />
                <List.Subheader style={{ color: palette.inkMuted }}>{t('settings.theme')}</List.Subheader>
                <RadioButton.Group
                  onValueChange={(value) => void setThemeMode(value as ThemeMode)}
                  value={preferences.themeMode}
                >
                  {themeOptions.map(({ mode, labelKey }) => (
                    <RadioButton.Item
                      accessibilityLabel={t(labelKey)}
                      key={mode}
                      label={t(labelKey)}
                      style={styles.choice}
                      value={mode}
                    />
                  ))}
                </RadioButton.Group>
                <Divider style={{ backgroundColor: palette.border }} />
                <List.Item
                  accessibilityLabel={t('nav.language')}
                  accessibilityRole="button"
                  left={() => <Text variant="labelLarge" style={{ color: palette.ink }}>{preferences.language.toUpperCase()}</Text>}
                  onPress={() => void setLanguage(preferences.language === 'en' ? 'es' : 'en')}
                  right={() => <List.Icon color={palette.inkMuted} icon="chevron-right" />}
                  style={styles.listItem}
                  title={t('nav.language')}
                  titleStyle={{ color: palette.ink }}
                />
                <List.Item
                  accessibilityLabel={carMode ? t('nav.car') : t('nav.pedestrian')}
                  accessibilityRole="button"
                  onPress={toggleNavigationMode}
                  right={() => (
                    <View style={styles.navAffordance}>
                      <Switch
                        accessibilityLabel={carMode ? t('nav.car') : t('nav.pedestrian')}
                        onValueChange={toggleNavigationMode}
                        testID="navigation-mode-switch"
                        value={carMode}
                      />
                      <List.Icon color={palette.inkMuted} icon="chevron-right" />
                    </View>
                  )}
                  style={styles.listItem}
                  title={carMode ? t('nav.car') : t('nav.pedestrian')}
                  titleStyle={{ color: palette.ink }}
                />
              </List.Section>
            </Surface>

            <Surface elevation={1} style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text variant="titleLarge" style={{ color: palette.ink }}>
                {t('settings.avatar')}
              </Text>
              <AvatarPicker
                selectedAvatarId={avatarId}
                onSelect={(nextAvatarId) => void selectAvatar(nextAvatarId)}
              />
            </Surface>

            <Surface elevation={1} style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Text variant="titleLarge" style={{ color: palette.ink }}>
                {t('account.offers')}
              </Text>
              {offers.length === 0 ? <Text variant="bodyMedium" style={{ color: palette.inkMuted }}>{t('account.noOffers')}</Text> : null}
            </Surface>
          </>
        }
        renderItem={({ item: offer }) => (
          <Surface elevation={1} style={[styles.offerCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text variant="titleMedium" style={{ color: palette.ink }}>
              {offer.businessName}
            </Text>
            <Text variant="bodyMedium" style={{ color: palette.inkMuted }}>
              {shorten(offer.description, 100)}
            </Text>
            <View style={styles.actionRow}>
              <Button
                accessibilityLabel={t('account.editOffer')}
                contentStyle={styles.buttonContent}
                mode="contained-tonal"
                onPress={() => openAddOffer(offer.offerId)}
                style={styles.smallButton}
              >
                {t('account.editOffer')}
              </Button>
              <Button
                accessibilityLabel={t('account.removeOffer')}
                contentStyle={styles.buttonContent}
                mode="text"
                onPress={() => setPendingRemoval(offer)}
                style={styles.smallButton}
                textColor={palette.danger}
              >
                {t('account.removeOffer')}
              </Button>
            </View>
          </Surface>
        )}
      />

      <Portal>
        <Dialog onDismiss={() => setPendingRemoval(null)} visible={pendingRemoval !== null}>
          <Dialog.Title>{t('account.removeOffer')}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">{t('account.removePrompt')}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setPendingRemoval(null)}>{t('common.no')}</Button>
            <Button onPress={() => void confirmRemoval()}>{t('common.yes')}</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        duration={Number.POSITIVE_INFINITY}
        onDismiss={() => reportStatus(null)}
        visible={Boolean(status)}
        wrapperStyle={styles.statusWrapper}
      >
        <Text style={{ color: statusColor }} variant="labelLarge">
          {status}
        </Text>
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  panel: {
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  heroTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  accountDetails: {
    alignItems: 'flex-start',
    flexDirection: 'column',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  logout: {
    alignSelf: 'flex-start',
  },
  buttonContent: {
    minHeight: platformTouchFloor,
  },
  choice: {
    backgroundColor: 'transparent',
    minHeight: platformTouchFloor,
  },
  listItem: {
    minHeight: platformTouchFloor,
  },
  navAffordance: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  offerCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  smallButton: {
    flex: 1,
  },
  statusWrapper: {
    paddingHorizontal: spacing.lg,
  },
});
