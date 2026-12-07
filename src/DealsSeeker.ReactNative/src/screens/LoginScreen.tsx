import { type ElementRef, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import { HelpSheet } from '../components/HelpSheet';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import { keyboardAvoidanceBehavior } from '../utils/layout';
import { spacing } from '../theme';
import { LoginView } from './loginView';

const emailMaxLength = 254;
const passwordMaxLength = 200;

export function LoginScreen() {
  const { api, enterGuestMode, openTab, palette, sessionNotice, setSession, showRegister, t } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const helpRef = useRef<ElementRef<typeof TouchableRipple> | null>(null);
  const { status, reportStatus: setStatus } = useStatusNotice();
  const sessionMessage = sessionNotice ? t(sessionNotice) : null;

  function reportFailure(message: string) {
    setStatus(message);
    announceStatus(message);
  }

  function changeEmail(value: string) {
    setEmail(value.slice(0, emailMaxLength));
  }

  function changePassword(value: string) {
    setPassword(value.slice(0, passwordMaxLength));
  }

  async function submit() {
    setStatus(null);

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
    } catch {
      reportFailure(t('auth.loginFailed'));
    }
  }

  return (
    <KeyboardAvoidingView behavior={keyboardAvoidanceBehavior(Platform.OS)} style={styles.root}>
      <LoginView
        email={email}
        helpRef={helpRef}
        onChangeEmail={changeEmail}
        onChangePassword={changePassword}
        onGuest={enterGuestMode}
        onNavigate={openTab}
        onOpenHelp={() => setHelpVisible(true)}
        onSubmit={() => void submit()}
        onShowRegister={showRegister}
        onTogglePassword={() => setShowPassword((shown) => !shown)}
        palette={palette}
        password={password}
        sessionMessage={sessionMessage}
        showPassword={showPassword}
        status={status}
        t={t}
      />
      <HelpSheet
        onClose={() => setHelpVisible(false)}
        returnFocusRef={helpRef}
        topic="help.contribute"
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
