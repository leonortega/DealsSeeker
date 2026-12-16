import { useEffect, useState } from 'react';
import { OfferItemDto, ThemeMode, UserProfileDto } from '../api/types';
import { AccountView } from './accountView';
import { useApp } from '../hooks/useApp';
import { useStatusNotice, type StatusAction } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import type { StatusTone } from '../utils/statusNotice';
import { shorten } from '../utils/format';

export function AccountScreen() {
  const { activeTab, api, avatarId, isAuthenticated, logout, openAddOffer, openTab, overlayRoute, palette, preferences, saveAvatar, setDefaultPresentation, setLanguage, setNavigationMode, setThemeMode, t } =
    useApp();
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [offers, setOffers] = useState<OfferItemDto[]>([]);
  // True from mount until this visit's load settles, so the initial null
  // profile and empty offers cannot present fallback identity or the
  // owned-offers empty state before the data arrives (ACCOUNT.PROFILE.001-R17).
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<OfferItemDto | null>(null);
  const { status, statusAction, reportStatus: reportNotice } = useStatusNotice();
  const carMode = preferences.navigationMode === 'car';

  function reportStatus(message: string | null, tone: StatusTone = 'neutral', action: StatusAction | null = null) {
    reportNotice(message, tone, action);
    announceStatus(message);
  }

  /** A saved setting reports itself with one undo that restores the previous value (APP.FEEDBACK.001-R14). */
  function reportSavedPreference(restore: () => Promise<void>) {
    reportStatus(t('account.preferenceSaved'), 'neutral', {
      label: t('common.undo'),
      onPress: () => {
        void (async () => {
          await restore();
          reportStatus(t('account.preferenceReverted'));
        })();
      },
    });
  }

  async function applyPreference(restore: () => Promise<void>, apply: () => Promise<void>) {
    await apply();
    reportSavedPreference(restore);
  }

  function toggleNavigationMode() {
    const previous = carMode ? 'car' : 'pedestrian';
    void applyPreference(
      () => setNavigationMode(previous),
      () => setNavigationMode(carMode ? 'pedestrian' : 'car')
    );
  }

  async function selectAvatar(nextAvatarId: string): Promise<boolean> {
    const previousAvatarId = profile?.avatarId ?? avatarId;
    const saved = await saveAvatar(nextAvatarId);
    if (!saved) {
      reportStatus(t('account.avatarSaveFailed'), 'error');
      return false;
    }

    setProfile((current) => (current ? { ...current, avatarId: nextAvatarId } : current));
    reportStatus(t('account.avatarSaved'), 'neutral', {
      label: t('common.undo'),
      onPress: () => {
        void saveAvatar(previousAvatarId).then((restored) => {
          if (restored) {
            setProfile((current) => (current ? { ...current, avatarId: previousAvatarId } : current));
            reportStatus(t('account.avatarReverted'));
          } else {
            reportStatus(t('account.avatarSaveFailed'), 'error');
          }
        });
      },
    });
    return true;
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

  const overlayName = overlayRoute?.name ?? null;

  async function loadAccount() {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [nextProfile, nextOffers] = await Promise.all([api.getMyProfile(), api.getMyOffers()]);
      setProfile(nextProfile);
      setOffers(nextOffers ?? []);
    } catch {
      setLoadFailed(true);
      // A failed reload keeps the standing profile on screen and says so on
      // the status surface; a failed first load presents the Refresh error.
      if (profile) {
        reportStatus(t('account.offersLoadFailed'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab !== 'account' || !isAuthenticated) {
      return;
    }

    void loadAccount();
    // Returning from a view that changes the user's offers (create, edit, remove)
    // reloads them, so "My Offers" never shows a stale list (ACCOUNT.PROFILE.001).
  }, [activeTab, isAuthenticated, overlayName]);

  if (activeTab !== 'account') {
    return null;
  }

  // A guest has no profile or owned offers, so the Account destination presents
  // configuration instead of the sign-in form (OFFERS.GUEST.001-R15).
  if (!isAuthenticated) {
    return (
      <AccountView
        guest
        initialDestination="settings"
        onExitGuestSettings={() => openTab('offers')}
        avatarId={avatarId}
        carMode={carMode}
        displayName={t('account.title')}
        email=""
        language={preferences.language}
        loading={false}
        loadFailed={false}
        defaultPresentation={preferences.defaultPresentation}
        offers={[]}
        palette={palette}
        pendingRemoval={null}
        status={status}
        statusAction={statusAction}
        appearance={preferences.themeMode}
        systemTheme={preferences.themeMode === 'system'}
        t={t}
        onAddOffer={() => openAddOffer()}
        onConfirmRemove={() => undefined}
        onDismissRemove={() => undefined}
        onEditOffer={() => undefined}
        onLogout={() => undefined}
        onRemoveOffer={() => undefined}
        onSelectAvatar={async () => false}
        onSelectLanguage={(language) => {
          if (language !== preferences.language) {
            const previous = preferences.language;
            void applyPreference(
              () => setLanguage(previous),
              () => setLanguage(language)
            );
          }
        }}
        onSelectDefaultPresentation={(mode) => {
          if (mode !== preferences.defaultPresentation) {
            const previous = preferences.defaultPresentation;
            void applyPreference(
              () => setDefaultPresentation(previous),
              () => setDefaultPresentation(mode)
            );
          }
        }}
        onSelectAppearance={(appearance) => {
          if (appearance !== preferences.themeMode) {
            const previous = preferences.themeMode;
            void applyPreference(
              () => setThemeMode(previous),
              () => setThemeMode(appearance)
            );
          }
        }}
        onToggleNavigationMode={toggleNavigationMode}
        onToggleSystemTheme={() => {
          const previous = preferences.themeMode;
          void applyPreference(
            () => setThemeMode(previous),
            () => setThemeMode(previous === 'system' ? 'light' : 'system')
          );
        }}
      />
    );
  }

  // APP.M3E.001 C4-C9: the account destination is the designed frames.
  return (
    <AccountView
      avatarId={profile?.avatarId ?? avatarId}
      carMode={carMode}
      displayName={profile?.displayName ?? t('account.title')}
      email={profile?.email ?? ''}
      language={preferences.language}
      // The loading/error presentation stands only until a profile exists;
      // reloads keep the standing data (and report failures on the status surface).
      loading={loading && profile === null}
      loadFailed={loadFailed && profile === null}
      onRetryLoad={() => void loadAccount()}
      defaultPresentation={preferences.defaultPresentation}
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
      statusAction={statusAction}
      appearance={preferences.themeMode}
      systemTheme={preferences.themeMode === 'system'}
      t={t}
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
      onSelectAvatar={(nextAvatarId) => selectAvatar(nextAvatarId)}
      onSelectLanguage={(language) => {
        if (language !== preferences.language) {
          const previous = preferences.language;
          void applyPreference(
            () => setLanguage(previous),
            () => setLanguage(language)
          );
        }
      }}
      onSelectDefaultPresentation={(mode) => {
        if (mode !== preferences.defaultPresentation) {
          const previous = preferences.defaultPresentation;
          void applyPreference(
            () => setDefaultPresentation(previous),
            () => setDefaultPresentation(mode)
          );
        }
      }}
      onSelectAppearance={(appearance) => {
        if (appearance !== preferences.themeMode) {
          const previous = preferences.themeMode;
          void applyPreference(
            () => setThemeMode(previous),
            () => setThemeMode(appearance)
          );
        }
      }}
      onToggleNavigationMode={toggleNavigationMode}
      onToggleSystemTheme={() => {
        const previous = preferences.themeMode;
        void applyPreference(
          () => setThemeMode(previous),
          () => setThemeMode(previous === 'system' ? 'light' : 'system')
        );
      }}
    />
  );
}
