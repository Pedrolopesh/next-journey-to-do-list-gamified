import * as SecureStore from 'expo-secure-store';

/** Only the refresh token is persisted (SecureStore: Keychain/Keystore). */
const REFRESH_KEY = 'nj.refreshToken';

export const sessionStorage = {
  read: (): Promise<string | null> => SecureStore.getItemAsync(REFRESH_KEY),
  write: (value: string): Promise<void> => SecureStore.setItemAsync(REFRESH_KEY, value),
  remove: (): Promise<void> => SecureStore.deleteItemAsync(REFRESH_KEY),
  /** The newest refresh token. Only one app instance runs, so the one in memory is it. */
  latest: (inMemory: string | null): string | null => inMemory,
  /** Runs a token renewal; on the phone there is nothing else to wait for. */
  exclusive: <T>(task: () => Promise<T>): Promise<T> => task(),
};
