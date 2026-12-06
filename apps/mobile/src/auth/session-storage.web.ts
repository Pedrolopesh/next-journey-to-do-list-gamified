/**
 * Browser version: the refresh token stays in localStorage, so the person remains signed in. The
 * token rotates on every renewal and the API ends the session if an old one comes back, so tabs
 * renew one at a time and always with the stored value.
 */
const REFRESH_KEY = 'nj.refreshToken';

export const sessionStorage = {
  read: (): Promise<string | null> => Promise.resolve(window.localStorage.getItem(REFRESH_KEY)),
  write: (value: string): Promise<void> => {
    window.localStorage.setItem(REFRESH_KEY, value);
    return Promise.resolve();
  },
  remove: (): Promise<void> => {
    window.localStorage.removeItem(REFRESH_KEY);
    return Promise.resolve();
  },
  /** Another tab may have rotated the token; nothing stored means another tab signed out. */
  latest: (inMemory: string | null): string | null =>
    inMemory === null ? null : window.localStorage.getItem(REFRESH_KEY),
  exclusive: <T>(task: () => Promise<T>): Promise<T> =>
    'locks' in navigator ? (navigator.locks.request('nj.refresh', task) as Promise<T>) : task(),
};
