import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { socialLogin } from '@/api/endpoints';
import { isNetworkError, toApiError } from '@/api/errors';
import { useSessionStore } from '@/auth/session-store';
import { AppleLogo } from '@/components/apple-logo';
import { Button } from '@/components/button';
import { GoogleButton } from '@/components/google-button';
import { playSfx } from '@/features/audio/sfx';
import {
  configureGoogle,
  getAppleIdToken,
  getGoogleIdToken,
  googleEnabled,
  isAppleAvailable,
  isExpoGo,
} from '@/features/auth/social-id-token';
import { TERMS_VERSION } from '@/features/auth/terms';
import { toast } from '@/features/feedback/toast-store';
import { colors, fontSize, space } from '@/theme';

/**
 * Sign in with Google and with Apple. The device gets the ID token and only that goes to the API, which
 * validates it on the server. The buttons only show when the feature is configured/available.
 */
export function SocialButtons({ showDivider = true }: { showDivider?: boolean }) {
  const { t } = useTranslation();
  const [appleAvailable, setAppleAvailable] = useState(false);
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    configureGoogle();
    // Expo Go cannot ask the device for Apple sign-in; its buttons are only for the look
    if (!isExpoGo) void isAppleAvailable().then(setAppleAvailable);
  }, []);

  const finish = async (provider: 'google' | 'apple', idToken: string): Promise<void> => {
    try {
      const response = await socialLogin(provider, {
        idToken,
        timezone,
        termsVersion: TERMS_VERSION,
      });
      await useSessionStore.getState().setSession(response);
      playSfx('login');
      toast.success(t('auth.loginSuccess'));
    } catch (cause) {
      const message = isNetworkError(cause)
        ? t('auth.networkError')
        : toApiError(cause)?.code === 'EMAIL_NOT_VERIFIED_BY_PROVIDER'
          ? t('auth.providerEmailNotVerified')
          : t('auth.genericError');
      setError(message);
      toast.error(message);
    }
  };

  const google = async (): Promise<void> => {
    if (isExpoGo) {
      toast.info(t('auth.previewOnly'));
      return;
    }
    setError(null);
    setBusy('google');
    try {
      const idToken = await getGoogleIdToken();
      if (idToken) await finish('google', idToken);
    } catch {
      setError(t('auth.genericError'));
      toast.error(t('auth.genericError'));
    } finally {
      setBusy(null);
    }
  };

  const apple = async (): Promise<void> => {
    if (isExpoGo) {
      toast.info(t('auth.previewOnly'));
      return;
    }
    setError(null);
    setBusy('apple');
    try {
      const idToken = await getAppleIdToken();
      if (idToken) await finish('apple', idToken);
    } catch {
      toast.error(t('auth.genericError'));
    } finally {
      setBusy(null);
    }
  };

  // Expo Go: both buttons show for the look only (see isExpoGo)
  const showGoogle = googleEnabled || isExpoGo;
  // Apple sign-in exists on iPhone only, in the preview as in the store app
  const showApple = appleAvailable || (isExpoGo && Platform.OS === 'ios');
  if (!showGoogle && !showApple) return null;
  return (
    <View style={styles.container}>
      {showDivider ? <Text style={styles.or}>{t('auth.or')}</Text> : null}
      {showGoogle ? (
        <GoogleButton
          loading={busy === 'google'}
          onPress={() => void google()}
          onIdToken={(idToken) => {
            setError(null);
            void finish('google', idToken);
          }}
        />
      ) : null}
      {showApple ? (
        <Button
          label={t('auth.continueApple')}
          variant="apple"
          icon={<AppleLogo />}
          loading={busy === 'apple'}
          onPress={() => void apple()}
        />
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space[8] },
  or: { color: colors.text.muted, fontSize: fontSize[12], textAlign: 'center' },
  error: { color: colors.status.danger, fontSize: fontSize[13] },
});
