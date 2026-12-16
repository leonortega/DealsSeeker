/**
 * APP.M3E.001 `ac_register` (C2 · Create User), presenting the same approved reference design
 * as Login (APP.THEME.001-R21, ACCOUNT.AUTH.REGISTER.001-R7) and no footer navigation.
 *
 * The frame comes straight from design.json; this screen binds the live registration state and
 * actions to the designed items. The frame's back arrow is the way back to the sign-in view,
 * and field errors sit on the supporting line of the field they belong to.
 */
import { Text, TextButton } from '@expo/ui/jetpack-compose';
import { Image as RNImage, View } from 'react-native';
import { M3eFrame, type M3eFrameBinding } from '../m3e/frame.android';
import {
  M3eText,
  M3eTextField,
  fillMaxSize,
  testIdModifier,
} from '../m3e/kit.android';
import {
  referenceBackdropStyle,
  referenceBackdropUriFor,
  referenceFieldColorsForMode,
  referenceFieldShape,
  referenceLeadingChipForMode,
  referencePalette,
} from '../m3e/referenceDesign';
import type { RegisterViewProps } from './registerViewProps';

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
}: RegisterViewProps) {
  const surfacePalette = referencePalette(palette);
  const nameError = status === t('auth.nameRequired');
  const emailError = status === t('auth.emailRequired');
  const passwordError = status === t('auth.passwordRequired');
  const formError = status && !nameError && !emailError && !passwordError ? status : null;

  const bindings: Record<string, M3eFrameBinding> = {
    'ac_register:i0_0': {
      label: '',
      actionLabel: t('common.back'),
      onPress: onShowLogin,
    },
    'ac_register:i1_0': {
      render: () => (
        <M3eTextField
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="person"
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          imeAction="next"
          isError={nameError}
          label={t('auth.displayName')}
          onValueChange={onChangeDisplayName}
          shape={referenceFieldShape}
          supporting={nameError ? status ?? '' : t('auth.displayNameSupporting')}
          testID="register-name"
          value={displayName}
          variant="filled"
        />
      ),
    },
    'ac_register:i2_0': {
      render: () => (
        <M3eTextField
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="mail"
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          keyboardType="email"
          imeAction="next"
          isError={emailError}
          label={t('auth.email')}
          onValueChange={onChangeEmail}
          shape={referenceFieldShape}
          supporting={emailError ? status ?? '' : t('auth.emailSupporting')}
          testID="register-email"
          value={email}
          variant="filled"
        />
      ),
    },
    'ac_register:i3_0': {
      render: () => (
        <M3eTextField
          colors={referenceFieldColorsForMode(palette.mode)}
          icon="lock"
          leadingChip={referenceLeadingChipForMode(palette.mode)}
          imeAction="done"
          isError={passwordError}
          label={t('auth.password')}
          onImeAction={onSubmit}
          onTrailingClick={onTogglePassword}
          onValueChange={onChangePassword}
          secure={!showPassword}
          shape={referenceFieldShape}
          supporting={passwordError ? status ?? '' : t('auth.passwordSupporting')}
          testID="register-password"
          trailingIcon={showPassword ? 'visibility_off' : 'visibility'}
          trailingLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
          value={password}
          variant="filled"
        />
      ),
    },
    'ac_register:i4_0': {
      label: t('auth.registerButton'),
      onPress: onSubmit,
    },
  };

  return (
    <View style={{ flex: 1 }} accessibilityLabel="C2 · Register" testID="m3e-screen-ac_register">
      <RNImage
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        source={{ uri: referenceBackdropUriFor(palette.mode) }}
        resizeMode="stretch"
        style={referenceBackdropStyle}
      />
      <M3eFrame
        canvasBackground="transparent"
        frameId="ac_register"
        palette={surfacePalette}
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
                <M3eText color={surfacePalette.danger} size={14} testID="register-status">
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
