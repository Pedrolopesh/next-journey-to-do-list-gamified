// In the browser Google draws its own button (see google-button.web) and Apple is not offered yet.
export const googleClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
export const googleEnabled = googleClientId !== '';

export const isExpoGo = false;

export function configureGoogle(): void {}

export const isAppleAvailable = (): Promise<boolean> => Promise.resolve(false);
export const getGoogleIdToken = (): Promise<string | null> => Promise.resolve(null);
export const getAppleIdToken = (): Promise<string | null> => Promise.resolve(null);
