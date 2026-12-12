import { useEffect, useState } from 'react';
import { OfferItemDto, ThemeMode, ThemeWorld, UserProfileDto } from '../api/types';
import { AccountView } from './accountView';
import { LoginScreen } from './LoginScreen';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import type { StatusTone } from '../utils/statusNotice';
import { shorten } from '../utils/format';

export function AccountScreen() {
  const { activeTab, api, avatarId, isAuthenticated, logout, openAddOffer, overlayRoute, palette, preferences, saveAvatar, setDefaultPresentation, setLanguage, setNavigationMode, setThemeMode, setThemeWorld, t } =
    useApp();
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [offers, setOffers] = useState<OfferItemDto[]>([]);
  // True from mount until this visit's load settles, so the initial null
  // profile and empty offers cannot present fallback identity or the
  // owned-offers empty state before the data arrives (ACCOUNT.PROFILE.001-R17).
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<OfferItemDto | null>(null);
  const { status, reportStatus: reportNotice } = useStatusNotice();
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

  // A guest has no profile or owned offers, so My Account offers the sign-in
  // entry instead of that user-scoped data (OFFERS.GUEST.001-R9, APP.SHELL.001-R2).
  if (!isAuthenticated) {
    return <LoginScreen />;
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
      appearance={preferences.themeMode}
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
      onSelectLanguage={(language) => void setLanguage(language)}
      onSelectDefaultPresentation={(mode) => void setDefaultPresentation(mode)}
      onSelectAppearance={(appearance) => void setThemeMode(appearance)}
      onToggleNavigationMode={toggleNavigationMode}
      onToggleSystemTheme={() =>
        void setThemeMode(preferences.themeMode === 'system' ? 'light' : 'system')
      }
    />
  );
}
