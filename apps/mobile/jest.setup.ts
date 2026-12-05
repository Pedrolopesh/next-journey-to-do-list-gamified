import '@/i18n';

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
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
