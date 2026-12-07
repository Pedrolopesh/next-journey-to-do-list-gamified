import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDesktop } from '@/features/desktop/use-desktop';
import { colors, columnWidth } from '@/theme';

/**
 * Keeps the app in a centered column on wide screens (tablet, browser): the screens are drawn for a
 * phone and would stretch otherwise. On a phone it takes the whole width.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const desktop = useDesktop();
  // The desktop board is drawn for the whole window
  const wide = usePathname() === '/' && desktop;
  return (
    <View style={styles.outer}>
      <View style={[styles.column, wide && styles.wide]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center', backgroundColor: colors.bg.sunken },
  column: { flex: 1, width: '100%', maxWidth: columnWidth },
  wide: { maxWidth: '100%' },
});
