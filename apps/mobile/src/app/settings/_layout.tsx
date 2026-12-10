import { Stack } from 'expo-router';

import { useWide } from '@/features/desktop/use-desktop';
import { colors } from '@/theme';

export default function SettingsLayout() {
  const wide = useWide();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg.base },
        animation: wide ? 'none' : 'default',
      }}
    />
  );
}
