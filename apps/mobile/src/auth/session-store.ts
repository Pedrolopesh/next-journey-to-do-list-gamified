import type { AuthResponse, UserSummary } from '@nextjourney/contracts';
import { create } from 'zustand';

import { log } from '@/logging';

import { sessionStorage } from './session-storage';

/** Only the refresh token is persisted (see session-storage). The access token lives in memory. */

type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

type SessionState = {
  status: SessionStatus;
  user: UserSummary | null;
  accessToken: string | null;
  refreshToken: string | null;
  /** Sets the session from a login, sign-up or refresh response. */
  setSession: (response: AuthResponse) => Promise<void>;
  /** Ends the local session (logout or expired refresh). */
  clear: () => Promise<void>;
  /** Reads the saved refresh token; the renewal itself is done by `restoreSession`. */
  loadStoredRefreshToken: () => Promise<string | null>;
  markSignedOut: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  status: 'loading',
  user: null,
  accessToken: null,
  refreshToken: null,

  async setSession(response) {
    log.info('session.signedIn', { userId: response.user.id });
    // Memory first: the next calls already use the new token (the refresh token is rotating)
    set({
      status: 'signedIn',
      user: response.user,
      accessToken: response.tokens.accessToken,
      refreshToken: response.tokens.refreshToken,
    });
    try {
      await sessionStorage.write(response.tokens.refreshToken);
    } catch (error) {
      // Without saving the refresh token the session does not survive closing the app: do not pretend it signed in
      set({ status: 'signedOut', user: null, accessToken: null, refreshToken: null });
      throw error;
    }
  },

  async clear() {
    log.info('session.cleared');
    await sessionStorage.remove().catch(() => undefined);
    set({ status: 'signedOut', user: null, accessToken: null, refreshToken: null });
  },

  async loadStoredRefreshToken() {
    try {
      return await sessionStorage.read();
    } catch {
      return null;
    }
  },

  markSignedOut() {
    set({ status: 'signedOut', user: null, accessToken: null, refreshToken: null });
  },
}));
