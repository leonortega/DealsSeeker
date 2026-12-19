import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, type View } from 'react-native';
import { ApiRequestError } from '../api/client';
import { isGoogleSignInConfigured, requestGoogleIdToken } from '../auth/googleSignIn';
import { HelpSheet } from '../components/HelpSheet';
import type { PasswordRecoveryView } from '../components/PasswordRecoverySheet';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import { keyboardAvoidanceBehavior } from '../utils/layout';
import { spacing } from '../theme';
import { LoginView } from './loginView';

const emailMaxLength = 254;
const passwordMaxLength = 200;
const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function looksLikeEmail(value: string): boolean {
  return emailPattern.test(value.trim());
}

export function LoginScreen() {
  const { api, enterGuestMode, palette, sessionNotice, setSession, showRegister, t } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryVisible, setRecoveryVisible] = useState(false);
  const [recoverySending, setRecoverySending] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const helpRef = useRef<View | null>(null);
  const { status, reportStatus: setStatus } = useStatusNotice();
  const sessionMessage = sessionNotice ? t(sessionNotice) : null;

  function reportFailure(message: string) {
    setRejected(true);
    setStatus(message);
    announceStatus(message);
  }

  function changeEmail(value: string) {
    setRejected(false);
    setEmail(value.slice(0, emailMaxLength));
  }

  function changePassword(value: string) {
    setRejected(false);
    setPassword(value.slice(0, passwordMaxLength));
  }

  async function submit() {
    setStatus(null);
    setRejected(false);

    try {
      const session = await api.login({
        email: email.trim(),
        password,
      });

      if (!session) {
        reportFailure(t('auth.invalidCredentials'));
        return;
      }

      await setSession(session);
    } catch (error) {
      reportFailure(loginFailureMessage(error));
    }
  }

  /** ACCOUNT.AUTH.LOGIN.001-R17: the attempt warning and the block, in place. */
  function loginFailureMessage(error: unknown): string {
    if (error instanceof ApiRequestError) {
      let code: string | null = null;
      try {
        const parsed = JSON.parse(error.responseText) as { code?: unknown };
        code = typeof parsed.code === 'string' ? parsed.code : null;
      } catch {
        code = null;
      }

      if (code === 'ACCOUNT_BLOCKED') {
        const minutes = Math.max(1, Math.ceil((error.retryAfterSeconds ?? 900) / 60));
        return t('auth.loginBlocked').replace('{count}', String(minutes));
      }

      if (code === 'LOGIN_ATTEMPT_WARNING') {
        return t('auth.loginWarning');
      }
    }

    return t('auth.loginFailed');
  }

  /** ACCOUNT.AUTH.GOOGLE.001-R6: a cancelled flow stays silent; a failure is announced once. */
  async function signInWithGoogle() {
    setStatus(null);
    setRejected(false);

    // R1: the action is always presented; while its client identifiers are absent, selecting it
    // reports the same failure without running a provider flow.
    if (!isGoogleSignInConfigured()) {
      reportFailure(t('auth.googleFailed'));
      return;
    }

    const outcome = await requestGoogleIdToken();
    if (outcome.kind === 'cancelled') {
      return;
    }

    if (outcome.kind === 'failed') {
      reportFailure(t('auth.googleFailed'));
      return;
    }

    try {
      const session = await api.loginWithGoogle({ idToken: outcome.idToken });
      if (!session) {
        reportFailure(t('auth.googleFailed'));
        return;
      }

      await setSession(session);
    } catch {
      reportFailure(t('auth.googleFailed'));
    }
  }

  /** R2: the recovery request opens with the typed address when it is a valid email. */
  function openRecovery() {
    if (looksLikeEmail(email)) {
      setRecoveryEmail(email.trim());
    }
    setRecoverySent(false);
    setRecoveryError(null);
    setRecoveryVisible(true);
  }

  function closeRecovery() {
    setRecoveryVisible(false);
    setRecoverySending(false);
    setRecoverySent(false);
    setRecoveryError(null);
  }

  /** ACCOUNT.AUTH.PASSWORD.001-R3/R4/R7: validate in place, then one neutral outcome. */
  async function submitRecovery() {
    const target = recoveryEmail.trim();
    if (!looksLikeEmail(target)) {
      setRecoveryError(t('auth.recoveryEmailRequired'));
      return;
    }

    setRecoverySending(true);
    setRecoveryError(null);

    const result = await api.requestPasswordReset({ email: target });
    setRecoverySending(false);

    if (!result.success) {
      setRecoveryError(t('auth.forgotPasswordFailed'));
      announceStatus(t('auth.forgotPasswordFailed'));
      return;
    }

    setRecoverySent(true);
    announceStatus(t('auth.forgotPasswordSent'));
  }

  const recovery: PasswordRecoveryView = {
    visible: recoveryVisible,
    email: recoveryEmail,
    sending: recoverySending,
    sent: recoverySent,
    error: recoveryError,
    onChangeEmail: (value: string) => {
      setRecoveryError(null);
      setRecoveryEmail(value.slice(0, emailMaxLength));
    },
    onSubmit: () => void submitRecovery(),
    onClose: closeRecovery,
  };

  return (
    <KeyboardAvoidingView behavior={keyboardAvoidanceBehavior(Platform.OS)} style={styles.root}>
      <LoginView
        email={email}
        onChangeEmail={changeEmail}
        onChangePassword={changePassword}
        onGoogle={() => void signInWithGoogle()}
        onGuest={enterGuestMode}
        onOpenHelp={() => setHelpVisible(true)}
        onOpenRecovery={openRecovery}
        onSubmit={() => void submit()}
        onShowRegister={showRegister}
        onTogglePassword={() => setShowPassword((shown) => !shown)}
        palette={palette}
        password={password}
        recovery={recovery}
        rejected={rejected}
        sessionMessage={sessionMessage}
        showPassword={showPassword}
        status={status}
        t={t}
      />
      <HelpSheet
        onClose={() => setHelpVisible(false)}
        returnFocusRef={helpRef}
        topic="help.account"
        visible={helpVisible}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
});
