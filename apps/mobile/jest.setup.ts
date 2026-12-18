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
// RNGH's gesture builder needs its native module: the drag gesture is only a handle for the list
jest.mock('@/features/items/drag-gesture', () => ({ createDragGesture: () => ({}) }));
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
// Reanimated needs its native runtime: tests only need the view and the style hook to return a plain style
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (component: unknown) => component },
    useAnimatedStyle: (factory: () => object) => factory(),
  };
});
// Scroll tracking runs on the UI thread: in tests the list simply has no scroll handler
jest.mock('@/features/items/use-scroll-past', () => ({
  useScrollPast: () => ({ onScroll: undefined, setLimit: () => undefined, reset: () => undefined }),
}));
// The draggable list is native (gestures and the UI thread): the mock lays the rows out like a plain list
// and keeps the last props, so tests call what a drop would call (onReorder) and see what is draggable
jest.mock('react-native-reorderable-list', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  // `rows` is the vertical list (the items), `pills` the horizontal one (the categories)
  const mock = {
    rows: undefined as Record<string, unknown> | undefined,
    pills: undefined as Record<string, unknown> | undefined,
    startDrag: jest.fn(),
  };
  const element = (value: unknown) =>
    typeof value === 'function' ? react.createElement(value as never) : (value as never);
  function ReorderableList(props: {
    data: unknown[];
    renderItem: (info: { item: unknown; index: number }) => unknown;
    keyExtractor: (item: unknown, index: number) => string;
    ListHeaderComponent?: unknown;
    ListEmptyComponent?: unknown;
    ListFooterComponent?: unknown;
    horizontal?: boolean;
    refreshControl?: unknown;
  }) {
    if (props.horizontal) mock.pills = props;
    else mock.rows = props;
    return react.createElement(
      View,
      { refreshControl: props.refreshControl } as never,
      element(props.ListHeaderComponent),
      props.data.length === 0 ? element(props.ListEmptyComponent) : null,
      props.data.map((item, index) =>
        react.createElement(
          react.Fragment,
          { key: props.keyExtractor(item, index) },
          props.renderItem({ item, index }) as never,
        ),
      ),
      element(props.ListFooterComponent),
    );
  }
  return {
    __esModule: true,
    default: ReorderableList,
    useReorderableDrag: () => mock.startDrag,
    reorderMock: mock,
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
