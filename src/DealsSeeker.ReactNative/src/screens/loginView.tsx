/**
 * APP.M3E.001 `ac_login` / C1 · Login.
 *
 * The frame comes straight from design.json; this screen only binds the real
 * authentication state and actions to the designed items. Required controls the
 * frame does not draw (guest browsing, contextual help) are placed as
 * frame-space extras.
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
  onChangeEmail,
  onChangePassword,
  onTogglePassword,
  onSubmit,
  onOpenHelp,
  onShowRegister,
  onGuest,
  onNavigate,
}: LoginViewProps) {
  const emailSupporting = status ?? t('auth.emailSupporting');

  const bindings: Record<string, M3eFrameBinding> = {
    'ac_login:i0_0': {
      selected: 4,
      tabs: MAIN_TAB_DESTINATIONS.map((_, index) => ({
        icon: NAV_ICONS[index],
        label: t(NAV_LABEL_KEYS[index]),
      })),
      onSelect: (index) => onNavigate(MAIN_TAB_DESTINATIONS[index]?.name ?? 'account'),
    },
    'ac_login:i2_0': {
      imageUri: brandMarkUri,
      label: t('app.title'),
      testID: 'brand-mark',
    },
    'ac_login:i3_0': {
      render: () => (
        <M3eTextField
          icon="mail"
          keyboardType="email"
          imeAction="next"
          isError={Boolean(status)}
          label={t('auth.email')}
          onValueChange={onChangeEmail}
          supporting={emailSupporting}
          testID="login-email"
          value={email}
        />
      ),
    },
    'ac_login:i4_0': {
      render: () => (
        <M3eTextField
          icon="lock"
          imeAction="done"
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
      ),
    },
    'ac_login:i5_0': {
      label: t('auth.loginButton'),
      onPress: onSubmit,
    },
    'ac_login:i6_0': {
      label: t('auth.createAccountLink'),
      onPress: onShowRegister,
    },
  };

  return (
    <View style={{ flex: 1 }} accessibilityLabel="C1 · Login" testID="m3e-screen-ac_login">
      <M3eFrame
        frameId="ac_login"
        palette={palette}
        bindings={bindings}
        extras={[
          {
            id: 'ac_login:guest',
            x: 16,
            y: 526,
            width: 380,
            height: 48,
            render: () => (
              <TextButton onClick={onGuest} modifiers={[fillMaxSize(), testIdModifier('login-guest')]}>
                <Text>{t('auth.browseGuest')}</Text>
              </TextButton>
            ),
          },
          {
            id: 'ac_login:help',
            x: 292,
            y: 8,
            width: 112,
            height: 48,
            render: () => (
              <TextButton onClick={onOpenHelp} modifiers={[testIdModifier('login-help')]}>
                <Text>{t('common.why')}</Text>
              </TextButton>
            ),
          },
        ]}
      />
    </View>
  );
}
