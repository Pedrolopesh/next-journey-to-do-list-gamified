import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSessionStore } from '@/auth/session-store';
import { useEntrySplit, useWide } from '@/features/desktop/use-desktop';
import { colors, columnWidth } from '@/theme';

/** Drawn for the whole window where the entry split fits (desktop and large tablets). */
export const FIRST_PATHS = [
  // entry
  '/welcome',
  '/email',
  '/code',
  // first steps
  '/tutorial',
  '/character',
  '/customize',
  '/name',
  '/story',
  '/goal',
  '/reminders',
  '/age',
  '/gender',
];
/** The app's pages, wide on desktop and on tablet. */
const PAGE_PATHS = [
  '/',
  '/profile',
  '/achievements',
  '/history',
  '/story/timeline',
  '/story/change',
  '/settings',
  '/settings/character',
  '/settings/categories',
  '/settings/sessions',
  '/settings/tokens',
  '/settings/credits',
  '/settings/delete-account',
];

/**
 * Keeps the app in a centered column on wide screens (tablet, browser): the screens are drawn for a
 * phone and would stretch otherwise. On a phone it takes the whole width.
 */
export function AppFrame({ children }: { children: ReactNode }) {
  const entrySplit = useEntrySplit();
  const pages = useWide();
  const path = usePathname();
  const signedIn = useSessionStore((state) => state.status === 'signedIn');
  // The legal texts take the window only inside the app; from the sign-in they keep the column
  const wide =
    (entrySplit && FIRST_PATHS.includes(path)) ||
    (pages && (PAGE_PATHS.includes(path) || (signedIn && path.startsWith('/legal/'))));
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
