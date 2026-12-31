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
// Reanimated needs its native runtime: tests only need the view and the style hook to return a plain style
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    useAnimatedStyle: (factory: () => object) => factory(),
  };
});
// The swipe runs on the native animation thread, which tests do not have: the mock shows both action panels around the row
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  // Tests read the last props to call what the gesture would call, like onSwipeableOpen
  const mock = { props: {} as Record<string, unknown>, close: jest.fn() };
  const Swipeable = react.forwardRef(function Swipeable(
    props: {
      children?: unknown;
      renderLeftActions?: () => unknown;
      renderRightActions?: () => unknown;
    },
    ref: unknown,
  ) {
    mock.props = props as Record<string, unknown>;
    react.useImperativeHandle(ref as never, () => ({ close: mock.close }));
    return react.createElement(
      View,
      null,
      props.renderLeftActions?.() as never,
      props.children as never,
      props.renderRightActions?.() as never,
    );
  });
  return { __esModule: true, default: Swipeable, swipeMock: mock };
});

// The hold-and-drag runs on the native gesture thread: the mock only renders the content and keeps the
// props of each draggable entry, so a test can drop it on another place as a finger would
jest.mock('@/components/hold-drag', () => {
  const mock = { byId: {} as Record<string, unknown> };
  return {
    __esModule: true,
    HoldDrag: (props: { dragId?: string; children?: unknown }) => {
      if (props.dragId) mock.byId[props.dragId] = props;
      return props.children as never;
    },
    SortProvider: (props: { children?: unknown }) => props.children as never,
    holdDragMock: mock,
  };
});
