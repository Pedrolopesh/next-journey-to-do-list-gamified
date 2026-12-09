import { Stack } from 'expo-router';

import { SplitFrame } from '@/components/desktop/split-frame';
import { EntryColumn } from '@/features/desktop/entry-column';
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
  return desktop ? (
    <SplitFrame>
      <EntryColumn.Provider value>{stack}</EntryColumn.Provider>
    </SplitFrame>
  ) : (
    stack
  );
}
