/**
 * ACCOUNT.AUTH.PASSWORD.001: the password recovery request surface.
 *
 * It rides inside the Login frame's Compose host as a compact native sheet, so the sign-in view
 * stays mounted underneath and the typed credentials survive dismissal (R6). The confirmation is
 * deliberately neutral: it never states whether the address belongs to an account (R3/R5).
 */
import { M3eButton, M3eSheet, M3eText, M3eTextField } from '../m3e/kit.android';
import {
  referenceFieldColorsForMode,
  referenceFieldShape,
  referenceLeadingChipForMode,
  type ReferenceMode,
} from '../m3e/referenceDesign';

export interface PasswordRecoveryView {
  visible: boolean;
  email: string;
  sending: boolean;
  sent: boolean;
  error: string | null;
  onChangeEmail: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export interface PasswordRecoverySheetProps extends PasswordRecoveryView {
  t: (key: string) => string;
  /** Appearance of the host view, so the filled field resolves its dark counterpart. */
  mode?: ReferenceMode;
}

export function PasswordRecoverySheet({
  visible,
  email,
  sending,
  sent,
  error,
  onChangeEmail,
  onSubmit,
  onClose,
  t,
  mode = 'light',
}: PasswordRecoverySheetProps) {
  return (
    <M3eSheet visible={visible} onDismiss={onClose}>
      <M3eText size={20} bold testID="password-recovery-title">
        {t('auth.forgotPasswordTitle')}
      </M3eText>
      {/* Once sent, the confirmation replaces the preamble: both repeat the
          account-existence sentence (ACCOUNT.AUTH.PASSWORD.001-R3). */}
      {sent ? null : <M3eText size={14}>{t('auth.forgotPasswordBody')}</M3eText>}
      {sent ? (
        <M3eText size={14} testID="password-recovery-sent">
          {t('auth.forgotPasswordSent')}
        </M3eText>
      ) : (
        <M3eTextField
          colors={referenceFieldColorsForMode(mode)}
          icon="mail"
          leadingChip={referenceLeadingChipForMode(mode)}
          imeAction="send"
          isError={error !== null}
          keyboardType="email"
          label={t('auth.email')}
          onImeAction={onSubmit}
          onValueChange={onChangeEmail}
          shape={referenceFieldShape}
          supporting={error ?? t('auth.emailSupporting')}
          testID="password-recovery-email"
          value={email}
          variant="filled"
        />
      )}
      {sent ? null : (
        <M3eButton
          disabled={sending}
          label={t('auth.forgotPasswordSend')}
          onClick={onSubmit}
          testID="password-recovery-submit"
        />
      )}
      <M3eButton
        label={sent ? t('common.close') : t('common.cancel')}
        onClick={onClose}
        testID="password-recovery-close"
        variant="text"
      />
    </M3eSheet>
  );
}
