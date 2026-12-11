import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Keyboard } from 'react-native';

import { OnboardingScreen } from '@/components/onboarding-screen';
import { useEmailStep } from '@/features/auth/email-step';

/** Email step as its own page (desktop and links); on the phone it lives inside the welcome screen. */
export default function EmailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { field, action } = useEmailStep({
    onSent: () => {
      // Android reports no new keyboard event when it stays open across screens: close it so the
      // code screen opens its own and lifts the buttons above it
      Keyboard.dismiss();
      router.push('/code');
    },
  });
  return (
    <OnboardingScreen
      scenery
      title={t('entry.email.title')}
      subtitle={t('entry.email.intro')}
      footer={action}
    >
      {field}
    </OnboardingScreen>
  );
}
