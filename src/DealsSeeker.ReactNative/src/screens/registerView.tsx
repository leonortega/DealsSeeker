/**
 * APP.M3E.001 `ac_register` (C2 · Register).
 *
 * The frame comes straight from design.json; this screen binds the live
 * registration state and actions to the designed items. The frame's back arrow
 * is the way back to the sign-in view, and field errors sit on the supporting
 * line of the field they belong to.
 */
import { Text, TextButton } from '@expo/ui/jetpack-compose';
import { View } from 'react-native';
import { MAIN_TAB_DESTINATIONS } from '../navigation/tabs';
import { M3eFrame, type M3eFrameBinding } from '../m3e/frame.android';
import {
  M3eText,
  M3eTextField,
  fillMaxSize,
  testIdModifier,
  type M3eAndroidIconName,
} from '../m3e/kit.android';
import type { RegisterViewProps } from './registerViewProps';

const NAV_ICONS: M3eAndroidIconName[] = ['explore', 'favorite', 'search', 'chat', 'person'];
const NAV_LABEL_KEYS = ['nav.offers', 'nav.favorites.short', 'nav.search', 'nav.suggestions.short', 'nav.account.short'];

export function RegisterView({
  palette,
  t,
  displayName,
  email,
  password,
  showPassword,
  status,
  onChangeDisplayName,
  onChangeEmail,
  onChangePassword,
  onTogglePassword,
  onSubmit,
  onShowLogin,
  onNavigate,
}: RegisterViewProps) {
  const nameError = status === t('auth.nameRequired');
  const emailError = status === t('auth.emailRequired');
  const passwordError = status === t('auth.passwordRequired');
  const formError = status && !nameError && !emailError && !passwordError ? status : null;

  const bindings: Record<string, M3eFrameBinding> = {
    'ac_register:i0_0': {
      selected: 4,
      tabs: MAIN_TAB_DESTINATIONS.map((_, index) => ({
        icon: NAV_ICONS[index],
        label: t(NAV_LABEL_KEYS[index]),
      })),
      onSelect: (index) => onNavigate(MAIN_TAB_DESTINATIONS[index]?.name ?? 'account'),
    },
    'ac_register:i1_0': {
      label: '',
      actionLabel: t('common.back'),
      onPress: onShowLogin,
    },
    'ac_register:i2_0': {
      render: () => (
        <M3eTextField
          icon="person"
          imeAction="next"
          isError={nameError}
          label={t('auth.displayName')}
          onValueChange={onChangeDisplayName}
          supporting={nameError ? status ?? '' : t('auth.displayNameSupporting')}
          testID="register-name"
          value={displayName}
        />
      ),
    },
    'ac_register:i3_0': {
      render: () => (
        <M3eTextField
          icon="mail"
          keyboardType="email"
          imeAction="next"
          isError={emailError}
          label={t('auth.email')}
          onValueChange={onChangeEmail}
          supporting={emailError ? status ?? '' : t('auth.emailSupporting')}
          testID="register-email"
          value={email}
        />
      ),
    },
    'ac_register:i4_0': {
      render: () => (
        <M3eTextField
          icon="lock"
          imeAction="done"
          isError={passwordError}
          label={t('auth.password')}
          onImeAction={onSubmit}
          onTrailingClick={onTogglePassword}
          onValueChange={onChangePassword}
          secure={!showPassword}
          supporting={passwordError ? status ?? '' : t('auth.passwordSupporting')}
          testID="register-password"
          trailingIcon={showPassword ? 'visibility_off' : 'visibility'}
          trailingLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
          value={password}
        />
      ),
    },
    'ac_register:i5_0': {
      label: t('auth.registerButton'),
      onPress: onSubmit,
    },
  };

  return (
    <View style={{ flex: 1 }} accessibilityLabel="C2 · Register" testID="m3e-screen-ac_register">
      <M3eFrame
        frameId="ac_register"
        palette={palette}
        bindings={bindings}
        extras={[
          {
            id: 'ac_register:status',
            x: 16,
            y: 420,
            width: 380,
            height: 40,
            render: () =>
              formError ? (
                <M3eText color={palette.danger} size={14} testID="register-status">
                  {formError}
                </M3eText>
              ) : (
                <Text />
              ),
          },
          {
            id: 'ac_register:login',
            x: 16,
            y: 470,
            width: 380,
            height: 48,
            render: () => (
              <TextButton onClick={onShowLogin} modifiers={[fillMaxSize(), testIdModifier('register-login')]}>
                <Text>{t('auth.loginLink')}</Text>
              </TextButton>
            ),
          },
        ]}
      />
    </View>
  );
}
