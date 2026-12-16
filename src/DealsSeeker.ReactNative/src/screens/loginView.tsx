/**
 * ACCOUNT.AUTH.LOGIN.001-R14/R15/R16: the pre-session sign-in surface (APP.M3E.001 `ac_login`),
 * the first approved reference view of the desired M3E UI/UX (APP.M3E.001-R11) and its true
 * design (APP.THEME.001-R21, APP.BRAND.001-R11).
 *
 * The view draws no footer navigation (R10) and never swaps to a separate validation view: over
 * the authored reference backdrop it composes, in one fixed order (R14), the leading help control
 * (R11), the reference lockup, the guest button immediately after it (R6) and the account line
 * under it, the filled sign-in fields, Forgot password (R12), the primary action, the
 * or-continue-with divider, the Google
 * entry and the create-account link last. A failed sign-in is shown in place (R16): the fields
 * carry the error styling and the failure message stands beside the password field until a field
 * is corrected.
 */
import {
  Image as ComposeImage,
  OutlinedButton,
  Text,
} from '@expo/ui/jetpack-compose';
import { Image as RNImage, View } from 'react-native';
import { PasswordRecoverySheet } from '../components/PasswordRecoverySheet';
import { M3eFrame, type M3eFrameBinding } from '../m3e/frame.android';
import {
  Box,
  M3eText,
  M3eTextField,
  Row,
  background,
  fillMaxSize,
  fillMaxWidth,
  height,
  padding,
  size,
  testIdModifier,
  weight,
  width,
} from '../m3e/kit.android';
import {
  referenceBackdropStyle,
  referenceBackdropUriFor,
  referenceColorsForMode,
  referenceFieldColorsForMode,
  referenceFieldShape,
  referenceHeroUri,
  referenceLeadingChipForMode,
  referencePalette,
} from '../m3e/referenceDesign';
import type { LoginViewProps } from './loginViewProps';

const googleMarkUri =
  RNImage.resolveAssetSource(require('../../assets/auth/google-g.png'))?.uri ?? 'google-g';

export function LoginView({
  palette,
  t,
  email,
  password,
  showPassword,
  status,
  sessionMessage,
  rejected = false,
  onChangeEmail,
  onChangePassword,
  onTogglePassword,
  onSubmit,
  onOpenHelp,
  onOpenRecovery,
  onShowRegister,
  onGuest,
  onGoogle,
  recovery,
}: LoginViewProps) {
  const surfacePalette = referencePalette(palette);
  const refColors = referenceColorsForMode(palette.mode);

  const emailField = () => (
    <M3eTextField
      colors={referenceFieldColorsForMode(palette.mode)}
      icon="mail"
      leadingChip={referenceLeadingChipForMode(palette.mode)}
      keyboardType="email"
      imeAction="next"
      isError={rejected}
      label={t('auth.email')}
      onValueChange={onChangeEmail}
      shape={referenceFieldShape}
      supporting={t('auth.emailSupporting')}
      testID="login-email"
      value={email}
      variant="filled"
    />
  );

  const passwordField = () => (
    <M3eTextField
      colors={referenceFieldColorsForMode(palette.mode)}
      icon="lock"
      leadingChip={referenceLeadingChipForMode(palette.mode)}
      imeAction="done"
      isError={rejected}
      label={t('auth.password')}
      onImeAction={onSubmit}
      onTrailingClick={onTogglePassword}
      onValueChange={onChangePassword}
      secure={!showPassword}
      shape={referenceFieldShape}
      supporting={rejected && status ? status : sessionMessage ?? t('auth.passwordSupporting')}
      testID="login-password"
      trailingIcon={showPassword ? 'visibility_off' : 'visibility'}
      trailingLabel={t(showPassword ? 'auth.hidePassword' : 'auth.showPassword')}
      value={password}
      variant="filled"
    />
  );

  const divider = () => (
    <Row
      modifiers={[fillMaxWidth(), height(28), padding(2, 6, 2, 6)]}
      verticalAlignment="center"
      horizontalArrangement={{ spacedBy: 14 }}
    >
      <Box modifiers={[weight(1), height(1), background(refColors.line)]} />
      <M3eText size={12} color={refColors.dividerText}>
        {t('auth.orContinueWith')}
      </M3eText>
      <Box modifiers={[weight(1), height(1), background(refColors.line)]} />
    </Row>
  );

  const googleButton = () => (
    <OutlinedButton onClick={onGoogle} modifiers={[fillMaxSize(), testIdModifier('login-google')]}>
      <ComposeImage source={{ uri: googleMarkUri }} contentScale="fit" modifiers={[size(24, 24)]} />
      <Box modifiers={[width(10)]} />
      <Text>{t('auth.googleButton')}</Text>
    </OutlinedButton>
  );

  // R6/R14: the guest entry is a button and the first element after the DS lockup,
  // in the clear band between the lockup artwork and the email field.
  const guestExtra = {
    id: 'ac_login:guest',
    x: 16,
    y: 240,
    width: 380,
    height: 48,
    render: () => (
      <OutlinedButton onClick={onGuest} modifiers={[fillMaxSize(), testIdModifier('login-guest')]}>
        <Text>{t('auth.browseGuest')}</Text>
      </OutlinedButton>
    ),
  };

  // R14: the account line introduces the sign-in form directly under the guest button,
  // in the band between the button and the email field, in the same divider style as
  // the "or continue with" line below the primary action.
  const guestHintExtra = {
    id: 'ac_login:guest-hint',
    x: 16,
    y: 289,
    width: 380,
    height: 22,
    render: () => (
      <Row
        modifiers={[fillMaxSize(), padding(2, 6, 2, 6)]}
        verticalAlignment="center"
        horizontalArrangement={{ spacedBy: 14 }}
      >
        <Box modifiers={[weight(1), height(1), background(refColors.line)]} />
        <M3eText size={12} color={refColors.dividerText}>
          {t('auth.haveAccount')}
        </M3eText>
        <Box modifiers={[weight(1), height(1), background(refColors.line)]} />
      </Row>
    ),
  };

  const recoverySheet = <PasswordRecoverySheet {...recovery} t={t} mode={palette.mode} />;

  const bindings: Record<string, M3eFrameBinding> = {
    // R11: the top app bar's trailing control explains why an account is needed,
    // in the same action slot the help control holds on every other view.
    'ac_login:i0_0': { label: '', actionLabel: t('auth.whyAccount'), onActionPress: onOpenHelp },
    'ac_login:i1_0': {
      imageUri: referenceHeroUri,
      label: t('app.title'),
      testID: 'brand-mark',
    },
    'ac_login:i2_0': { render: emailField },
    'ac_login:i3_0': { render: passwordField },
    // R14: recovery sits above the primary action.
    'ac_login:i4_0': { label: t('auth.forgotPassword'), onPress: onOpenRecovery },
    'ac_login:i5_0': { label: t('auth.loginButton'), onPress: onSubmit },
    'ac_login:i6_0': { render: divider },
    // R13: the Google entry is always presented (ACCOUNT.AUTH.GOOGLE.001-R1).
    'ac_login:i7_0': { render: googleButton },
    'ac_login:i8_0': {
      label: t('auth.createAccountLink'),
      onPress: onShowRegister,
    },
  };

  return (
    <View style={{ flex: 1 }} accessibilityLabel="C1 · Login" testID="m3e-screen-ac_login">
      <RNImage
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        source={{ uri: referenceBackdropUriFor(palette.mode) }}
        resizeMode="stretch"
        style={referenceBackdropStyle}
      />
      <M3eFrame
        canvasBackground="transparent"
        frameId="ac_login"
        palette={surfacePalette}
        bindings={bindings}
        extras={[guestExtra, guestHintExtra]}
      >
        {recoverySheet}
      </M3eFrame>
    </View>
  );
}
