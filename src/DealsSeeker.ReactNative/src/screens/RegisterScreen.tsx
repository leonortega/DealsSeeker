import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useApp } from '../hooks/useApp';
import { useStatusNotice } from '../hooks/useStatusNotice';
import { announceStatus } from '../utils/announce';
import { validateEmail, validateStrongPassword } from '../utils/format';
import { keyboardAvoidanceBehavior } from '../utils/layout';
import { RegisterView } from './registerView';

const displayNameMaxLength = 80;
const emailMaxLength = 254;
const passwordMaxLength = 200;

export function RegisterScreen() {
  const { api, openTab, palette, setSession, showLogin, t } = useApp();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { status, reportStatus: reportNotice } = useStatusNotice();

  function reportStatus(message: string | null) {
    reportNotice(message);
    announceStatus(message);
  }

  async function submit() {
    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      reportStatus(t('auth.nameRequired'));
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      reportStatus(t('auth.emailRequired'));
      return;
    }

    if (!validateStrongPassword(password)) {
      reportStatus(t('auth.passwordRequired'));
      return;
    }

    reportStatus(null);

    try {
      const registerResult = await api.registerUser({
        displayName: trimmedName,
        email: trimmedEmail,
        password,
      });

      if (!registerResult.success) {
        reportStatus(t('auth.registerFailed'));
        return;
      }

      const session = await api.login({
        email: trimmedEmail,
        password,
      });

      if (!session) {
        reportStatus(t('auth.registerFailed'));
        return;
      }

      await setSession(session);
    } catch {
      reportStatus(t('auth.registerFailed'));
    }
  }

  // APP.M3E.001 C2: the Create User destination is the designed frame.
  return (
    <KeyboardAvoidingView behavior={keyboardAvoidanceBehavior(Platform.OS)} style={styles.root}>
      <RegisterView
        displayName={displayName}
        email={email}
        onChangeDisplayName={(value) => setDisplayName(value.slice(0, displayNameMaxLength))}
        onChangeEmail={(value) => setEmail(value.slice(0, emailMaxLength))}
        onChangePassword={(value) => setPassword(value.slice(0, passwordMaxLength))}
        onNavigate={openTab}
        onSubmit={() => void submit()}
        onShowLogin={showLogin}
        onTogglePassword={() => setShowPassword((shown) => !shown)}
        palette={palette}
        password={password}
        showPassword={showPassword}
        status={status}
        t={t}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
