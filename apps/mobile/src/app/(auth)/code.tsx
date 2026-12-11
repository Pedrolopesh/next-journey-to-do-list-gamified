import { Redirect, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useEmailFlow } from '@/auth/email-flow-store';
import { OnboardingScreen } from '@/components/onboarding-screen';
import { useCodeStep } from '@/features/auth/code-step';

/** Code step as its own page (desktop and links); on the phone it lives inside the welcome screen. */
export default function CodeScreen() {
  const email = useEmailFlow((state) => state.email);
  // App reopened midway: the email only lives in memory, so start over
  if (!email) return <Redirect href="/email" />;
  return <CodePage email={email} />;
}

function CodePage({ email }: { email: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { field, actions } = useCodeStep({
    email,
    onOtherEmail: () => {
      router.replace('/email');
    },
  });
  return (
    <OnboardingScreen
      scenery
      title={t('entry.code.title')}
      subtitle={t('entry.code.intro', { email })}
      footer={actions}
    >
      {field}
    </OnboardingScreen>
  );
}
