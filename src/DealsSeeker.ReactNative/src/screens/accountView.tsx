/**
 * APP.M3E.001 C4-C9 on Android: the account destination draws the approved frames.
 * The frame/data mapping lives in `accountBindings`; this view renders it and owns
 * only the Compose-only parts (the avatar surface and the overlays).
 */
import { useEffect, useState } from 'react';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { motion } from '../theme';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { Shape } from '@expo/ui/jetpack-compose';
import { clickable, padding, size } from '@expo/ui/jetpack-compose/modifiers';
import { M3eFrame } from '../m3e/frame.android';
import {
  Box,
  Column,
  FlowRow,
  M3eDialog,
  M3eSheet,
  M3eSnackbar,
  M3eText,
  M3E_SPACE,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  semantics,
  testIdModifier,
} from '../m3e/kit.android';
import { stateHeroExtras } from '../m3e/stateHero';
import { AVATAR_OPTIONS, avatarEmoji } from '../utils/avatars';
import { registerBackHandler } from '../utils/backHandlers';
import { accountFrame, type AccountDestination, type AccountFrameActions } from './accountBindings';
import type { M3eAccountViewProps } from './accountViewProps';

export function AccountView(props: M3eAccountViewProps) {
  const {
    palette,
    t,
    avatarId,
    offers,
    status,
    pendingRemoval,
    onAddOffer,
    onConfirmRemove,
    onDismissRemove,
    onEditOffer,
    onLogout,
    onRemoveOffer,
    onSelectAvatar,
    onSelectAppearance,
    onSelectLanguage,
    onSelectDefaultPresentation,
    onToggleNavigationMode,
    onToggleSystemTheme,
    guest = false,
    onExitGuestSettings,
  } = props;

  const reduceMotion = useReduceMotion();
  const [destination, setDestination] = useState<AccountDestination>(props.initialDestination ?? 'profile');
  const [selectedOfferId, setSelectedOfferId] = useState<string>();
  const [avatarSheet, setAvatarSheet] = useState(false);

  // System Back walks the account destinations back instead of leaving the app:
  // sheet first, then the removal confirmation, then owned-actions -> my-offers
  // -> profile (APP.SHELL.001-R19). Registered after the shell handler, so it
  // runs before the shell fallback.
  useEffect(() => {
    if (destination === 'profile' && !avatarSheet && !pendingRemoval) {
      return;
    }

    return registerBackHandler(() => {
      if (avatarSheet) {
        setAvatarSheet(false);
        return true;
      }
      if (pendingRemoval) {
        onDismissRemove();
        return true;
      }
      if (guest) {
        onExitGuestSettings?.();
        return true;
      }
      setDestination(destination === 'owned-actions' ? 'my-offers' : 'profile');
      return true;
    });
  }, [avatarSheet, destination, guest, onDismissRemove, onExitGuestSettings, pendingRemoval]);

  const actions: AccountFrameActions = {
    toProfile: guest ? () => onExitGuestSettings?.() : () => setDestination('profile'),
    toSettings: () => setDestination('settings'),
    toMyOffers: () => setDestination('my-offers'),
    toOwnedActions: (offerId) => {
      setSelectedOfferId(offerId);
      setDestination('owned-actions');
    },
    toggleSystemTheme: onToggleSystemTheme,
    selectAppearance: onSelectAppearance,
    toggleNavigationMode: onToggleNavigationMode,
    selectLanguage: onSelectLanguage,
    selectDefaultPresentation: onSelectDefaultPresentation,
    addOffer: onAddOffer,
    editOffer: onEditOffer,
    removeOffer: onRemoveOffer,
    logout: onLogout,
    openAvatarPicker: () => setAvatarSheet(true),
    retryLoad: props.onRetryLoad,
  };

  const frame = accountFrame(destination, {
    actions,
    appearance: props.appearance,
    carMode: props.carMode,
    defaultPresentation: props.defaultPresentation,
    displayName: props.displayName,
    email: props.email,
    language: props.language,
    loadFailed: props.loadFailed,
    loading: props.loading,
    offers: offers.map((offer) => ({
      description: offer.description,
      offerId: offer.offerId,
      businessName: offer.businessName,
    })),
    selectedOfferId,
    // While the avatar sheet states a failed save inside it, the frame snackbar stays silent.
    status: avatarSheet && status === t('account.avatarSaveFailed') ? null : status,
    statusAction: props.statusAction,
    systemTheme: props.systemTheme,
    t,
  });

  const avatar = avatarEmoji(avatarId);

  /** The design draws the avatar as an image; the app's avatars are emoji presets. */
  const avatarSurface = (
    <Surface
      color={props.loading ? palette.panelAlt : palette.accentMuted}
      contentColor={palette.accentText}
      shape={Shape.Circle({ radius: 1 })}
      modifiers={[fillMaxSize(), semantics({ contentDescription: t('settings.avatar') })]}
    >
      <Column modifiers={[fillMaxSize()]} horizontalAlignment="center" verticalArrangement="center">
        {props.loading ? null : <M3eText size={56}>{avatar}</M3eText>}
      </Column>
    </Surface>
  );

  frame.bindings['ac_profile:i2_0'] = {
    ...frame.bindings['ac_profile:i2_0'],
    render: () => avatarSurface,
  };

  // OFFERS.GUEST.001-R15: the guest configuration carries no leading settings
  // button — the user is already in configuration, and the footer destinations
  // and system Back leave the view.
  if (guest && destination === 'settings') {
    frame.bindings['ac_settings:i1_0'] = {
      ...frame.bindings['ac_settings:i1_0'],
      icon: null,
      label: '',
    };
  }

  return (
    /* A destination change cross-fades instead of cutting (APP.M3E.001-R13);
       reduced motion presents without animation. */
    <Animated.View
      key={frame.frameId}
      entering={reduceMotion ? undefined : FadeIn.duration(motion.duration.fade).easing(Easing.bezier(...motion.easing.emphasized))}
      style={{ flex: 1 }}
      testID={`m3e-screen-${frame.frameId}`}
    >
      <M3eFrame
        bindings={frame.bindings}
        extras={[
          ...(frame.frameId === 'ac_my_offers_empty' && !props.loading && !props.loadFailed
            ? stateHeroExtras('ac_my_offers_empty', {
                title: t('account.noOffers'),
                hints: [t('account.noOffersHint')],
              }, props.palette.mode)
            : []),
          // The settings frame draws no status surface of its own, so a saved
          // setting (with its undo) stands as an extra in the same band.
          ...(destination === 'settings' && status
            ? [
                {
                  id: 'ac_settings:notice',
                  x: 34,
                  // Above the floating footer pill, which covers the band at 758.
                  y: 700,
                  width: 344,
                  height: 48,
                  zIndex: 2,
                  render: () => (
                    <M3eSnackbar
                      action={props.statusAction?.label}
                      containerColor={palette.inverseSurface}
                      contentColor={palette.inverseOnSurface}
                      message={status}
                      onAction={props.statusAction?.onPress}
                      testID="m3e-ac-settings-notice"
                    />
                  ),
                },
              ]
            : []),
        ]}
        footer="native"
        frameId={frame.frameId}
        palette={palette}
        testID={`m3e-account-${props.email}`}
      >
        {pendingRemoval ? (
          <M3eDialog
            confirmLabel={t('common.yes')}
            confirmTestID="account-remove-confirm"
            dismissLabel={t('common.no')}
            dismissTestID="account-remove-cancel"
            supporting={pendingRemoval.businessName}
            title={t('account.removePrompt')}
            onConfirm={onConfirmRemove}
            onDismiss={onDismissRemove}
          />
        ) : null}
        <M3eSheet visible={avatarSheet} onDismiss={() => setAvatarSheet(false)}>
          <M3eText size={20} bold>
            {t('settings.avatar')}
          </M3eText>
          {status === t('account.avatarSaveFailed') ? (
            <M3eText color={palette.danger} size={14} testID="account-avatar-error">
              {status}
            </M3eText>
          ) : null}
          {/* Every face avatar in wrapped rows, centered; the emoji is the avatar id. */}
          <FlowRow
            modifiers={[fillMaxWidth()]}
            horizontalArrangement="center"
            verticalArrangement={{ spacedBy: M3E_SPACE.xs }}
          >
            {AVATAR_OPTIONS.map((option) => {
              const selected = option.avatarId === avatarId;
              return (
                <Box key={option.avatarId} modifiers={[padding(M3E_SPACE.xs, 0, M3E_SPACE.xs, 0)]}>
                  <Surface
                    color={selected ? palette.accentMuted : palette.card}
                    contentColor={selected ? palette.accentText : palette.ink}
                    shape={Shape.Circle({ radius: 1 })}
                    modifiers={[
                      size(48, 48),
                      clickable(async () => {
                        const saved = await onSelectAvatar(option.avatarId);
                        if (saved) {
                          setAvatarSheet(false);
                        }
                      }),
                      semantics({ contentDescription: `${t('settings.avatar')} ${option.emoji}` }),
                      testIdModifier(`m3e-avatar-option-${option.avatarId}`),
                    ]}
                  >
                    <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                      <M3eText size={24}>{option.emoji}</M3eText>
                    </Box>
                  </Surface>
                </Box>
              );
            })}
          </FlowRow>
        </M3eSheet>
      </M3eFrame>
    </Animated.View>
  );
}
