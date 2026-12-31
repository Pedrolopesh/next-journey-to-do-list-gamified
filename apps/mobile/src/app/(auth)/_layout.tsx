import { Stack } from 'expo-router';

import { SplitFrame } from '@/components/desktop/split-frame';
import { EntryColumn } from '@/features/desktop/entry-column';
import { useEntrySplit } from '@/features/desktop/use-desktop';
import { IntroArt } from '@/features/entry/intro-art';
import { colors } from '@/theme';

// Expo Router 58: the group's initial route comes from here (instead of the `initialRouteName` prop).
export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  const desktop = useEntrySplit();
  const stack = (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg.base } }}
    />
  );
  return desktop ? (
    // The entry video on the art side; its last frame stays there for the email and code steps
    <SplitFrame art={<IntroArt fit="contain" />} caption={false}>
      <EntryColumn.Provider value>{stack}</EntryColumn.Provider>
    </SplitFrame>
  ) : (
    stack
  );
}
