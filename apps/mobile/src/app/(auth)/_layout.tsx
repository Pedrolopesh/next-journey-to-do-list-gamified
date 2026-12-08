import { Stack } from 'expo-router';

import { EntryFrame } from '@/components/desktop/entry-frame';
import { useDesktop } from '@/features/desktop/use-desktop';
import { colors } from '@/theme';

// Expo Router 58: the group's initial route comes from here (instead of the `initialRouteName` prop).
export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  const desktop = useDesktop();
  const stack = (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.base } }}
    />
  );
  return desktop ? <EntryFrame>{stack}</EntryFrame> : stack;
}
