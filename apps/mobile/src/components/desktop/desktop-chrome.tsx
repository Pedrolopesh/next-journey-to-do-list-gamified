import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { TopBar } from './top-bar';

/**
 * Wraps the screens of the app. On the wide layout the top bar lives here, above the navigator, so
 * it stays still while the pages change under it. The tree keeps the same shape on a phone, so the
 * navigator is not rebuilt when the window crosses a breakpoint.
 */
export function DesktopChrome({ bar, children }: { bar: boolean; children: ReactNode }) {
  return (
    <View style={styles.root}>
      {bar ? <TopBar /> : null}
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.base },
  content: { flex: 1 },
});
