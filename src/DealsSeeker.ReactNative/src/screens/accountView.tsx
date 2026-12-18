/**
 * APP.M3E.001 C4-C9 on Android: the account destination draws the approved frames.
 * The frame/data mapping lives in `accountBindings`; this view renders it and owns
 * only the Compose-only parts (the avatar surface and the overlays).
 */
import { Image as RNImage } from 'react-native';
import { useEffect, useState } from 'react';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { motion } from '../theme';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { RNHostView, Shape } from '@expo/ui/jetpack-compose';
import { clickable, padding, size } from '@expo/ui/jetpack-compose/modifiers';
import { M3eFrame } from '../m3e/frame.android';
import {
  Box,
  Column,
  CreateAction,
  FlowRow,
  Icon,
  M3eButton,
  M3eDialog,
  M3eLoading,
  M3eSheet,
  M3eSnackbar,
  M3eText,
  M3E_SPACE,
  Row,
  Surface,
  fillMaxSize,
  fillMaxWidth,
  semantics,
  testIdModifier,
  verticalScroll,
} from '../m3e/kit.android';
import { m3eAndroidIconSource } from '../m3e/m3eAndroidIcons.android';
import { OfferMapCard } from '../m3e/OfferMapCard.android';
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
  const [avatarSheet, setAvatarSheet] = useState(false);
  // True while the chosen avatar is being saved, so the sheet itself shows
  // the waiting indicator (the shell's overlay sits behind the modal sheet).
  const [avatarSaving, setAvatarSaving] = useState(false);

  // System Back walks the account destinations back instead of leaving the app:
  // sheet first, then the removal confirmation, then my-offers -> profile
  // (APP.SHELL.001-R19). Registered after the shell handler, so it runs before
  // the shell fallback.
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
      setDestination('profile');
      return true;
    });
  }, [avatarSheet, destination, guest, onDismissRemove, onExitGuestSettings, pendingRemoval]);

  const actions: AccountFrameActions = {
    toProfile: guest ? () => onExitGuestSettings?.() : () => setDestination('profile'),
    toSettings: () => setDestination('settings'),
    toMyOffers: () => setDestination('my-offers'),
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
    offers,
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

  // The identity lines read as labelled rows with their icon chip, like the
  // offer detail's sections (ACCOUNT.PROFILE.001-R14). Loading and failure keep
  // the designed plain copy from the bindings (R17).
  const profileName = props.loadFailed
    ? t('account.offersLoadFailed')
    : props.loading
      ? t('account.loading')
      : props.displayName;
  const profileEmail = props.loading || props.loadFailed ? '' : props.email;
  // The designed identity lines and account actions are replaced by the
  // section cards and the action stack drawn below them.
  frame.bindings['ac_profile:i3_0'] = { hidden: true };
  frame.bindings['ac_profile:i4_0'] = { hidden: true };
  frame.bindings['ac_profile:i5_0'] = { hidden: true };
  frame.bindings['ac_profile:i6_0'] = { hidden: true };

  /** One property as the detail's section card: icon chip, what it is, and its value. */
  const propertyCard = (
    icon: 'mail' | 'person',
    label: string,
    value: string,
    tint: string,
    chipColor: string,
    chipInk: string
  ) => (
    <Surface
      color={tint}
      contentColor={palette.ink}
      shape={Shape.RoundedCorner({
        cornerRadii: { topStart: 20, topEnd: 20, bottomStart: 20, bottomEnd: 20 },
      })}
      modifiers={[fillMaxSize()]}
    >
      <Column modifiers={[fillMaxSize(), padding(12, 10, 12, 10)]} verticalArrangement={{ spacedBy: 2 }}>
        <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
          <Surface
            color={chipColor}
            contentColor={chipInk}
            shape={Shape.Circle({ radius: 1 })}
            modifiers={[size(30, 30)]}
          >
            <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
              <Icon source={m3eAndroidIconSource(icon)} modifiers={[size(16, 16)]} />
            </Box>
          </Surface>
          <M3eText bold size={14}>
            {label}
          </M3eText>
        </Row>
        <M3eText maxLines={1} size={14}>
          {value}
        </M3eText>
      </Column>
    </Surface>
  );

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

  // My offers lists every owned offer as the standard offer card of the Map
  // presentation (photo, indicator, tags, status, trailing actions), scrolling
  // in the content area; the designed two rows and inline add button are
  // replaced by that band and the floating add action (ACCOUNT.PROFILE.001-R7
  // /R14, APP.M3E.001-R11).
  const ownedOffersList = frame.frameId === 'ac_my_offers' && offers.length > 0;
  if (ownedOffersList) {
    frame.bindings['ac_my_offers:i2_0'] = { hidden: true };
    frame.bindings['ac_my_offers:i2_1'] = { hidden: true };
    frame.bindings['ac_my_offers:i3_0'] = { hidden: true };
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
          // The avatar sits in a rounded section card like the offer detail's
          // sections, with an explicit change affordance under it
          // (ACCOUNT.PROFILE.001, ACCOUNT.PROFILE.AVATAR.001).
          ...(frame.frameId === 'ac_profile'
            ? [
                {
                  id: 'ac_profile:avatar-card',
                  x: 16,
                  y: 84,
                  width: 380,
                  height: 142,
                  // Behind the designed avatar and its change affordance.
                  zIndex: -1,
                  render: () => (
                    <Surface
                      color={palette.panelAlt}
                      shape={Shape.RoundedCorner({
                        cornerRadii: { topStart: 24, topEnd: 24, bottomStart: 24, bottomEnd: 24 },
                      })}
                      modifiers={[fillMaxSize()]}
                    />
                  ),
                },
                ...(!props.loading && !props.loadFailed
                  ? [
                      {
                        id: 'ac_profile:change-avatar',
                        x: 126,
                        y: 194,
                        width: 160,
                        height: 28,
                        render: () => (
                          <Surface
                            color={palette.accent}
                            contentColor={palette.onAccent}
                            shape={Shape.Pill({})}
                            modifiers={[
                              fillMaxSize(),
                              testIdModifier('account-change-avatar'),
                              clickable(() => actions.openAvatarPicker()),
                            ]}
                          >
                            <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
                              <Row verticalAlignment="center" horizontalArrangement={{ spacedBy: 4 }}>
                                <Icon source={m3eAndroidIconSource('photo_camera')} modifiers={[size(14, 14)]} />
                                <M3eText bold color={palette.onAccent} size={11}>
                                  {t('account.changeAvatar')}
                                </M3eText>
                              </Row>
                            </Box>
                          </Surface>
                        ),
                      },
                    ]
                  : []),
                // The wordmark stands centered in the top bar, on the same line
                // as the settings action (APP.BRAND.001).
                {
                  id: 'ac_profile:brand',
                  x: 106,
                  y: 36,
                  width: 200,
                  height: 28,
                  render: () => (
                    <RNHostView modifiers={[fillMaxSize()]}>
                      <RNImage
                        accessibilityLabel={t('app.title')}
                        resizeMode="contain"
                        source={
                          palette.mode === 'dark'
                            ? require('../../assets/brand/descuentosi-wordmark-inverse.png')
                            : require('../../assets/brand/descuentosi-wordmark.png')
                        }
                        style={{ width: '100%', height: '100%' }}
                      />
                    </RNHostView>
                  ),
                },
                // Name and email as the detail's section cards, spaced below the
                // avatar, then the account actions.
                {
                  id: 'ac_profile:name-card',
                  x: 16,
                  y: 252,
                  width: 380,
                  height: 76,
                  render: () =>
                    propertyCard('person', t('account.name'), profileName, palette.accentMuted, palette.accent, palette.onAccent),
                },
                {
                  id: 'ac_profile:email-card',
                  x: 16,
                  y: 340,
                  width: 380,
                  height: 76,
                  render: () =>
                    propertyCard('mail', t('account.email'), profileEmail, palette.panelAlt, palette.accent, palette.onAccent),
                },
                {
                  id: 'ac_profile:offers',
                  x: 16,
                  y: 432,
                  width: 380,
                  height: 48,
                  render: () =>
                    props.loadFailed ? (
                      <M3eButton
                        label={t('account.refresh')}
                        onClick={props.onRetryLoad}
                        testID="m3e-ac_profile:i5_0"
                      />
                    ) : (
                      <M3eButton
                        icon="list"
                        label={t('account.offers')}
                        onClick={() => actions.toMyOffers()}
                        testID="m3e-ac_profile:i5_0"
                      />
                    ),
                },
                {
                  id: 'ac_profile:logout',
                  x: 16,
                  y: 492,
                  width: 380,
                  height: 48,
                  render: () => (
                    <M3eButton
                      icon="logout"
                      label={t('account.logout')}
                      onClick={() => actions.logout()}
                      testID="m3e-ac_profile:i6_0"
                      variant="text"
                    />
                  ),
                },
              ]
            : []),
          // The empty frame draws no status surface of its own; the outcome of
          // removing the last owned offer still stands as a snackbar in its band.
          ...(frame.frameId === 'ac_my_offers_empty' && status
            ? [
                {
                  id: 'ac_my_offers_empty:notice',
                  x: 34,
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
                      testID="m3e-ac-my-offers-notice"
                    />
                  ),
                },
              ]
            : []),
          // The owned offers as the standard Map-presentation cards, in a band
          // that scrolls down to the floating footer (ACCOUNT.PROFILE.001-R14).
          ...(ownedOffersList
            ? [
                {
                  id: 'ac_my_offers:list',
                  x: 16,
                  y: 100,
                  width: 380,
                  height: 690,
                  render: () => (
                    <Box modifiers={[fillMaxSize()]}>
                      <Column modifiers={[verticalScroll(), padding(0, 0, 0, 110)]}>
                        {offers.map((offer, index) => (
                          <Box key={offer.offerId} modifiers={[padding(0, 0, 0, M3E_SPACE.sm)]}>
                            <OfferMapCard
                              index={index}
                              metaLabel={offer.isActive ? t('account.offerActive') : t('account.offerReviewing')}
                              metaTone={offer.isActive ? 'success' : 'warning'}
                              offer={offer}
                              onPress={() => onEditOffer(offer.offerId)}
                              onSecondaryTrailing={() => onRemoveOffer(offer.offerId)}
                              onTrailing={() => onEditOffer(offer.offerId)}
                              palette={palette}
                              secondaryTrailingIcon="delete"
                              secondaryTrailingLabel={t('account.removeOffer')}
                              t={t}
                              testIDPrefix="m3e-ac_my_offers-row"
                              trailingIcon="edit"
                              trailingLabel={t('account.editOffer')}
                            />
                          </Box>
                        ))}
                      </Column>
                    </Box>
                  ),
                },
                {
                  id: 'ac_my_offers:add',
                  x: 180,
                  y: 700,
                  width: 216,
                  height: 56,
                  zIndex: 1,
                  render: () => (
                    <CreateAction
                      label={t('add.title')}
                      onCreate={onAddOffer}
                      testID="m3e-ac_my_offers:i3_0"
                    />
                  ),
                },
              ]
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
          {/* Every face avatar in wrapped rows, centered; the emoji is the avatar id.
              While the chosen one is saved the table makes room for the waiting
              indicator, so the save is visible inside the sheet. */}
          {avatarSaving ? (
            <Box modifiers={[fillMaxWidth()]} contentAlignment="center">
              <M3eLoading testID="avatar-saving" />
            </Box>
          ) : (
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
                          if (avatarSaving) {
                            return;
                          }
                          setAvatarSaving(true);
                          try {
                            const saved = await onSelectAvatar(option.avatarId);
                            if (saved) {
                              setAvatarSheet(false);
                            }
                          } finally {
                            setAvatarSaving(false);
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
          )}
        </M3eSheet>
      </M3eFrame>
    </Animated.View>
  );
}
