import { emailStartRequestSchema } from '@nextjourney/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { emailStart } from '@/api/endpoints';
import { useEmailFlow } from '@/auth/email-flow-store';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { TERMS_VERSION } from '@/features/auth/terms';
import { describeError } from '@/features/feedback/error-message';
import { toast } from '@/features/feedback/toast-store';
import { useAction } from '@/features/feedback/use-action';

type Options = {
  /** Called once the code is on its way; the address is already in the email flow store. */
  onSent: () => void;
  autoFocus?: boolean;
};

/**
 * Passwordless entry, step 1: the email that receives the 6-digit code. Returns the field and the
 * button apart, so each screen places them (a footer on the desktop, one panel on the phone).
 */
export function useEmailStep({ onSent, autoFocus = false }: Options) {
  const { t } = useTranslation();
  const [email, setEmail] = useState(() => useEmailFlow.getState().email ?? '');
  const [error, setError] = useState<string | null>(null);
  const { run, loading } = useAction({
    name: 'auth.emailStart',
    success: t('entry.email.sent'),
    error: (cause) => describeError(cause, t),
  });

  const submit = async (): Promise<void> => {
    setError(null);
    const parsed = emailStartRequestSchema.safeParse({
      email: email.trim(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      termsVersion: TERMS_VERSION,
    });
    if (!parsed.success) {
      setError(t('entry.email.invalid'));
      toast.error(t('entry.email.invalid'));
      return;
    }
    const ok = await run(() => emailStart(parsed.data));
    if (ok) {
      useEmailFlow.getState().set(parsed.data.email);
      onSent();
    }
  };

  const action = (
    <Button label={t('entry.email.send')} loading={loading} onPress={() => void submit()} />
  );
  const field = (
    <TextField
      label={t('entry.email.label')}
      value={email}
      onChangeText={setEmail}
      placeholder={t('entry.email.placeholder')}
      autoCapitalize="none"
      autoComplete="email"
      keyboardType="email-address"
      returnKeyType="send"
      onSubmitEditing={() => void submit()}
      autoFocus={autoFocus}
      maxLength={254}
      error={error ?? undefined}
    />
  );
  return { field, action };
}
