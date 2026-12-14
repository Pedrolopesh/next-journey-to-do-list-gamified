import type { ExpoConfig } from 'expo/config';

// APP_VARIANT=production comes from the EAS `preview` and `production` profiles (eas.json). Any other value is dev.
const IS_PROD = process.env.APP_VARIANT === 'production';

// Bundle id and package set on 2026-10-02. Immutable from the first published iOS build.
const APP_ID = 'br.com.wetechhub.app';
const appId = IS_PROD ? APP_ID : `${APP_ID}.dev`;

// bg/base do design system (tema escuro nativo)
const BG_BASE = '#1A1A2E';

const config: ExpoConfig = {
  name: IS_PROD ? 'Next Journey' : 'Next Journey (dev)',
  slug: 'next-journey',
  scheme: 'nextjourney',
  version: '0.0.3',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: appId,
    icon: './assets/expo.icon',
    supportsTablet: true,
    // Portrait only: without full screen the iPad would demand every orientation for multitasking
    requireFullScreen: true,
    // Sign in with Apple (App Store requirement when there is social login)
    usesAppleSignIn: true,
    // The app only uses HTTPS (exempt encryption): skips the export compliance question on every upload
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // Development builds only: lets the app reach the API running on the computer (plain http on the local network)
      ...(IS_PROD ? {} : { NSAppTransportSecurity: { NSAllowsLocalNetworking: true } }),
    },
  },
  android: {
    package: appId,
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-apple-authentication',
    'expo-notifications',
    // Startup, navigation and error metrics from the store builds (Expo Observe)
    'expo-observe',
    // Playback only. The library carries recording code, so iOS still asks for the purpose text
    [
      'expo-audio',
      {
        microphonePermission: 'O Next Journey não grava áudio e não usa o microfone.',
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
      },
    ],
    './plugins/without-precompiled-modules',
    [
      'expo-splash-screen',
      {
        backgroundColor: BG_BASE,
        image: './assets/images/splash-icon.png',
        imageWidth: 128,
      },
    ],
  ],
  // (the Google plugin comes in below, only if the iOS client id is configured)
  // The browser version is a single page served under /app of the site
  web: { bundler: 'metro', output: 'single', favicon: './assets/images/icon.png' },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
    // Only the web export reads it
    baseUrl: '/app',
  },
  // Public values only. EXPO_PUBLIC_* is bundled into the app: never put a secret here.
  extra: {
    appVariant: IS_PROD ? 'production' : 'development',
    eas: { projectId: '600bfe4d-0d3d-481d-a936-179b0970846b' },
  },
  owner: 'we-tech-hub',
};

// The Google Sign-In plugin needs the URL scheme of the iOS client id (public, not a secret).
const googleIosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;
if (googleIosUrlScheme) {
  config.plugins = [
    ...(config.plugins ?? []),
    ['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }],
  ];
}

export default config;
