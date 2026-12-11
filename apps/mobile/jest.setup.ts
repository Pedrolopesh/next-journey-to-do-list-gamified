import '@/i18n';

import { Dimensions } from 'react-native';

// Audio is native: tests only need it to exist
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: () => ({
    seekTo: () => Promise.resolve(),
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    addListener: () => ({ remove: jest.fn() }),
  }),
  useAudioPlayer: () => ({ play: jest.fn(), pause: jest.fn(), replace: jest.fn() }),
}));
// Video is native too: a player that never ends on its own, so the tests decide when it does
jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({
    play: jest.fn(),
    pause: jest.fn(),
    addListener: () => ({ remove: jest.fn() }),
  }),
  VideoView: () => null,
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// The banner runs inside a native web view, which only exists in the app
jest.mock('react-native-webview', () => ({ WebView: () => null }));
// The screens under test are the phone ones; the default test window is as wide as a tablet
const phone = { width: 390, height: 844, scale: 3, fontScale: 1 };
Dimensions.set({ window: phone, screen: phone });
// Expo Observe is native too: tests only need the wrapper and the hook to exist
jest.mock('expo-observe', () => ({
  Observe: { configure: jest.fn() },
  ObserveRoot: ({ children }: { children: unknown }) => children,
  useObserve: () => ({ markInteractive: jest.fn() }),
}));
