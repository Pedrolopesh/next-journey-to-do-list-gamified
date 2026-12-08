import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

/** Where the person is in a short sequence of steps. */
export function StepDashes({ current, total }: { current: number; total: number }) {
  return (
    <View style={styles.row} accessibilityElementsHidden>
      {Array.from({ length: total }, (_, step) => (
        <View key={step} style={[styles.dash, step < current && styles.done]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  dash: { width: 32, height: 4, borderRadius: 2, backgroundColor: colors.border.strong },
  done: { backgroundColor: colors.brand.primary },
});
