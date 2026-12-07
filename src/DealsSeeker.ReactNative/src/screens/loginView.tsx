import {
  Button,
  HelperText,
  Snackbar,
  Surface,
  Text,
  TextInput,
  TouchableRipple,
} from 'react-native-paper';
import { Image, StyleSheet } from 'react-native';
import { platformTouchFloor } from '../utils/layout';
import { spacing } from '../theme';
import type { LoginViewProps } from './loginViewProps';

const emailMaxLength = 254;
const passwordMaxLength = 200;

/** Non-Android login composition; Android renders the M3E `ac_login` frame. */
export function LoginView({
  palette,
  t,
  email,
  password,
  showPassword,
  status,
  sessionMessage,
  onChangeEmail,
  onChangePassword,
  onTogglePassword,
  onSubmit,
  onOpenHelp,
  onShowRegister,
  onGuest,
  helpRef,
}: LoginViewProps) {
  const passwordLabel = t(showPassword ? 'auth.hidePassword' : 'auth.showPassword');

  return (
    <>
      <Surface elevation={0} style={[styles.brandCard, { backgroundColor: palette.panelAlt }]}>
        <Image source={require('../../assets/brand/logo-icon.png')} style={styles.brandMark} testID="brand-mark" />
        <Text variant="headlineSmall">{t('app.title')}</Text>
        <Text variant="bodyMedium">{t('app.subtitle')}</Text>
      </Surface>

      <Surface elevation={1} style={[styles.formCard, { backgroundColor: palette.card }]} testID="login-form-card">
        <Text variant="titleLarge">{t('auth.loginTitle')}</Text>
        <Button
          accessibilityLabel={t('common.why')}
          contentStyle={styles.buttonContent}
          mode="text"
          onPress={onOpenHelp}
          style={styles.inlineAffordance}
          textColor={palette.accent}
          touchableRef={helpRef as never}
        >
          {t('common.why')}
        </Button>
        <TextInput
          accessibilityLabel={t('auth.email')}
          autoCapitalize="none"
          autoComplete="username"
          keyboardType="email-address"
          label={t('auth.email')}
          maxLength={emailMaxLength}
          mode="outlined"
          onChangeText={(value) => onChangeEmail(value.slice(0, emailMaxLength))}
          placeholder={t('auth.email')}
          textContentType="username"
          value={email}
        />
        <TextInput
          accessibilityLabel={t('auth.password')}
          autoComplete="current-password"
          error={Boolean(status)}
          label={t('auth.password')}
          maxLength={passwordMaxLength}
          mode="outlined"
          onChangeText={(value) => onChangePassword(value.slice(0, passwordMaxLength))}
          placeholder={t('auth.password')}
          secureTextEntry={!showPassword}
          textContentType="password"
          value={password}
        />
        {status ? (
          <HelperText accessibilityLiveRegion="polite" type="error" visible>
            {status}
          </HelperText>
        ) : null}
        <TouchableRipple
          accessibilityLabel={passwordLabel}
          accessibilityRole="button"
          accessibilityState={{ expanded: showPassword }}
          onPress={onTogglePassword}
          style={styles.inlineAffordance}
        >
          <Text variant="labelLarge" style={{ color: palette.accent }}>
            {passwordLabel}
          </Text>
        </TouchableRipple>
        <Button
          accessibilityLabel={t('auth.loginButton')}
          contentStyle={styles.buttonContent}
          mode="contained"
          onPress={onSubmit}
        >
          {t('auth.loginButton')}
        </Button>
        <Button accessibilityLabel={t('auth.createAccountLink')} accessibilityRole="link" mode="text" onPress={onShowRegister}>
          {t('auth.createAccountLink')}
        </Button>
        <Button accessibilityLabel={t('auth.browseGuest')} mode="text" onPress={onGuest}>
          {t('auth.browseGuest')}
        </Button>
        <Snackbar duration={Number.POSITIVE_INFINITY} onDismiss={() => undefined} visible={Boolean(sessionMessage)}>
          <Text variant="labelLarge" style={{ color: palette.danger }}>
            {sessionMessage}
          </Text>
        </Snackbar>
      </Surface>
    </>
  );
}

const styles = StyleSheet.create({
  brandCard: {
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    padding: spacing.xl,
  },
  brandMark: {
    height: 64,
    resizeMode: 'contain',
    width: 64,
  },
  formCard: {
    gap: spacing.md,
    padding: spacing.xl,
  },
  buttonContent: {
    minHeight: platformTouchFloor,
  },
  inlineAffordance: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: platformTouchFloor,
  },
});
