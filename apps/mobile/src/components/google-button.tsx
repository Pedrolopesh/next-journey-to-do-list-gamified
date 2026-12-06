import { useTranslation } from 'react-i18next';

import { Button } from '@/components/button';

export type GoogleButtonProps = {
  loading: boolean;
  /** Phone: opens the native Google login. */
  onPress: () => void;
  /** Browser: Google's own button hands over the ID token. */
  onIdToken: (idToken: string) => void;
};

export function GoogleButton({ loading, onPress }: GoogleButtonProps) {
  const { t } = useTranslation();
  return (
    <Button
      label={t('auth.continueGoogle')}
      variant="secondary"
      loading={loading}
      onPress={onPress}
    />
  );
}
