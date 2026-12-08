/**
 * APP.M3E.001 `ac_login` (C1) / `ac_auth_validation` (C3) for the Login view.
 *
 * The frames come straight from design.json; this screen only binds the real
 * authentication state and actions to the designed items. A rejected sign-in
 * swaps C1 for the C3 validation frame (field-level errors, blocked primary
 * action and one status surface, APP.VALIDATION.001), and the same controls
 * stay reachable in both. Required controls a frame does not draw (guest
 * browsing, the create-account link, contextual help) are frame-space extras.
 */
import { Text, TextButton } from '@expo/ui/jetpack-compose';
import { Image as RNImage, View } from 'react-native';
import { MAIN_TAB_DESTINATIONS } from '../navigation/tabs';
import { M3eFrame, type M3eFrameBinding } from '../m3e/frame.android';
import { M3eTextField, fillMaxSize, testIdModifier, type M3eAndroidIconName } from '../m3e/kit.android';
import type { LoginViewProps } from './loginViewProps';

const NAV_ICONS: M3eAndroidIconName[] = ['explore', 'favorite', 'search', 'chat', 'person'];
const NAV_LABEL_KEYS = ['nav.offers', 'nav.favorites.short', 'nav.search', 'nav.suggestions.short', 'nav.account.short'];

const brandMarkUri = RNImage.resolveAssetSource(require('../../assets/brand/logo-icon.png'))?.uri ?? 'brand-logo';

export function LoginView({
  palette,
  t,
  email,
  password,
  showPassword,
  status,
  rejected = false,
  onChangeEmail,
  onChangePassword,
  onTogglePassword,
  onSubmit,
  onDismissRejection,
  onOpenHelp,
  onShowRegister,
  onGuest,
  onNavigate,
}: LoginViewProps) {
  const frameId = rejected ? 'ac_auth_validation' : 'ac_login';

  const navigation = (): M3eFrameBinding => ({
    selected: 4,
    tabs: MAIN_TAB_DESTINATIONS.map((_, index) => ({
      icon: NAV_ICONS[index],
      label: t(NAV_LABEL_KEYS[index]),
    })),
    onSelect: (index) => onNavigate(MAIN_TAB_DESTINATIONS[index]?.name ?? 'account'),
  });

  const emailField = () => (
    <M3eTextField
      icon="mail"
      keyboardType="email"
      imeAction="next"
      isError={rejected}
      label={t('auth.email')}
      onValueChange={onChangeEmail}
      supporting={t('auth.emailSupporting')}
      testID="login-email"
      value={email}
    />
  );

  const passwordField = () => (
    <M3eTextField
      icon="lock"
      imeAction="done"
      isError={rejected}
      label={t('auth.password')}
      onImeAction={onSubmit}
      onTrailingClick={onTogglePassword}
      onValueChange={onChangePassword}
      secure={!showPassword}
      supporting={t('auth.passwordSupporting')}
      testID="login-password"
      trailingIcon={showPassword ? 'visibility_off' : 'visibility'}
      trailingLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
      value={password}
    />
  );

  const signIn = (): M3eFrameBinding => ({ label: t('auth.loginButton'), onPress: onSubmit });

  const guestExtra = {
    id: `${frameId}:guest`,
    x: 16,
    y: rejected ? 392 : 526,
    width: 380,
    height: 48,
    render: () => (
      <TextButton onClick={onGuest} modifiers={[fillMaxSize(), testIdModifier('login-guest')]}>
        <Text>{t('auth.browseGuest')}</Text>
      </TextButton>
    ),
  };

  const helpExtra = {
    id: `${frameId}:help`,
    x: 292,
    y: 8,
    width: 112,
    height: 48,
    render: () => (
      <TextButton onClick={onOpenHelp} modifiers={[testIdModifier('login-help')]}>
        <Text>{t('common.why')}</Text>
      </TextButton>
    ),
  };

  const createAccountExtra = {
    id: 'ac_auth_validation:create-account',
    x: 16,
    y: 336,
    width: 380,
    height: 48,
    render: () => (
      <TextButton onClick={onShowRegister} modifiers={[fillMaxSize(), testIdModifier('login-create')]}>
        <Text>{t('auth.createAccountLink')}</Text>
      </TextButton>
    ),
  };

  if (rejected) {
    // C3 · Login validation: both fields keep their labels and carry the error
    // styling, the primary action stays visible, and the one status surface
    // restates what happened (APP.VALIDATION.001, APP.FEEDBACK.001).
    const bindings: Record<string, M3eFrameBinding> = {
      'ac_auth_validation:i0_0': navigation(),
      'ac_auth_validation:i1_0': {
        label: t('common.back'),
        onPress: () => onDismissRejection?.(),
      },
      'ac_auth_validation:i2_0': { render: emailField },
      'ac_auth_validation:i3_0': { render: passwordField },
      'ac_auth_validation:i4_0': signIn(),
      'ac_auth_validation:i5_0': status ? { label: status } : { hidden: true },
    };

    return (
      <View style={{ flex: 1 }} accessibilityLabel="C3 · Login validation" testID="m3e-screen-ac_auth_validation">
        <M3eFrame
          frameId="ac_auth_validation"
          palette={palette}
          bindings={bindings}
          extras={[guestExtra, createAccountExtra, helpExtra]}
        />
      </View>
    );
  }

  const bindings: Record<string, M3eFrameBinding> = {
    'ac_login:i0_0': navigation(),
    'ac_login:i2_0': {
      imageUri: brandMarkUri,
      label: t('app.title'),
      testID: 'brand-mark',
    },
    'ac_login:i3_0': { render: emailField },
    'ac_login:i4_0': { render: passwordField },
    'ac_login:i5_0': signIn(),
    'ac_login:i6_0': {
      label: t('auth.createAccountLink'),
      onPress: onShowRegister,
    },
  };

  return (
    <View style={{ flex: 1 }} accessibilityLabel="C1 · Login" testID="m3e-screen-ac_login">
      <M3eFrame frameId="ac_login" palette={palette} bindings={bindings} extras={[guestExtra, helpExtra]} />
    </View>
  );
}
