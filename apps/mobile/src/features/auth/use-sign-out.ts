import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { logout } from '@/api/endpoints';
import { useSessionStore } from '@/auth/session-store';
import { useFeedbackStore } from '@/features/feedback/feedback-store';
import { useAction } from '@/features/feedback/use-action';

/** "Sair": used by the profile and by the desktop menus. */
export function useSignOut(): { signOut: () => Promise<boolean>; signingOut: boolean } {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { run, loading } = useAction({
    name: 'auth.logout',
    success: t('auth.logoutSuccess'),
    error: () => t('auth.genericError'),
  });

  const signOut = (): Promise<boolean> =>
    run(async () => {
      const { refreshToken, clear } = useSessionStore.getState();
      // Revokes the session on the server (best effort) and clears the device either way
      if (refreshToken) await logout(refreshToken).catch(() => undefined);
      queryClient.clear();
      useFeedbackStore.getState().clear();
      await clear();
    });

  return { signOut, signingOut: loading };
}
