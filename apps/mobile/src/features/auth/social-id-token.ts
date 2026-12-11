import * as AppleAuthentication from 'expo-apple-authentication';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

// Client ids are public (not secrets). Without them the Google button does not show.
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';

export const googleEnabled = GOOGLE_WEB_CLIENT_ID !== '';

/**
 * Expo Go has neither the Google module nor our Apple/Google setup, so the sign-in cannot work there.
 * The buttons still show, with the store look, so the screen can be checked as it ships; pressing one
 * explains that it only works in the installed app.
 */
// A development build also reports the store client environment, so Expo Go is told apart by its own config.
export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient &&
  Constants.expoGoConfig !== null;

// The Google module is native: loading it only when used keeps Expo Go (which does not have it) from
// crashing the whole app at startup. In a real build it is always there.
const loadGoogle = () => import('@react-native-google-signin/google-signin');

/** Prepares Google (once per screen that uses it). Does nothing without a configured client id. */
export function configureGoogle(): void {
  // Expo Go has no Google module: the import would fail
  if (!googleEnabled || isExpoGo) return;
  void loadGoogle().then(({ GoogleSignin }) => {
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      ...(GOOGLE_IOS_CLIENT_ID ? { iosClientId: GOOGLE_IOS_CLIENT_ID } : {}),
    });
  });
}

/** Apple only exists on iOS and when the device supports it. */
export async function isAppleAvailable(): Promise<boolean> {
  return Platform.OS === 'ios' && (await AppleAuthentication.isAvailableAsync());
}

/** Opens the Google login and returns the ID token, or `null` if the person cancelled. */
export async function getGoogleIdToken(): Promise<string | null> {
  const { GoogleSignin, isSuccessResponse } = await loadGoogle();
  await GoogleSignin.hasPlayServices();
  const result = await GoogleSignin.signIn();
  return isSuccessResponse(result) ? (result.data.idToken ?? null) : null;
}

/** Opens the Apple login and returns the ID token, or `null` if the person cancelled. */
export async function getAppleIdToken(): Promise<string | null> {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      ],
    });
    return credential.identityToken ?? null;
  } catch (cause) {
    // Cancelling the Apple flow is not an error; any other failure bubbles up
    if ((cause as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw cause;
  }
}
