import { render, screen } from '@testing-library/react-native';

import RootLayout from '../_layout';

jest.mock('expo-router', () => ({
  Stack: Object.assign(() => null, { Screen: () => null, Protected: () => null }),
  usePathname: () => '/',
}));
jest.mock('@expo-google-fonts/pixelify-sans', () => ({
  PixelifySans_500Medium: 'a',
  PixelifySans_700Bold: 'b',
  useFonts: () => [true],
}));
jest.mock('@/api/client', () => ({ configError: undefined, restoreSession: jest.fn() }));
jest.mock('@/api/queries', () => ({ useMe: () => ({ data: undefined, isPending: true }) }));
jest.mock('@/components/app-frame', () => ({
  AppFrame: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/components/pixel-confetti', () => ({
  ConfettiHost: () => null,
  useReduceMotion: () => false,
}));
jest.mock('@/components/toast-host', () => ({ ToastHost: () => null }));
jest.mock('@/components/progression-modal-host', () => ({ ProgressionModalHost: () => null }));
jest.mock('@/features/audio/background-music', () => ({ BackgroundMusic: () => null }));
jest.mock('@/features/offline/use-check-sync', () => ({ useCheckSync: () => undefined }));
jest.mock('@/features/settings/reminder', () => ({ syncDailyReminder: jest.fn() }));

jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    GestureHandlerRootView: ({ children }: { children: React.ReactNode }) => (
      <View testID="gesture-root">{children}</View>
    ),
  };
});

describe('RootLayout', () => {
  it('wraps the app in the gesture root view that the swipe rows need', async () => {
    await render(<RootLayout />);
    expect(screen.getByTestId('gesture-root')).toBeTruthy();
  });
});
