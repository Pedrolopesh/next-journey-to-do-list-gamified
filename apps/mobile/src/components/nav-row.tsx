import { IconChevronRight } from '@tabler/icons-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, radius, size, space } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  /** Swaps the chevron for a spinner and blocks a second tap while the action runs. */
  loading?: boolean;
};

/** A row of a menu list: the label on the left and a chevron on the right (the settings). */
export function NavRow({ label, onPress, loading = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
      {loading ? (
        <ActivityIndicator color={colors.brand.primaryLight} />
      ) : (
        <IconChevronRight size={18} color={colors.text.secondary} strokeWidth={1.75} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: size.touchTarget + 4,
    backgroundColor: colors.bg.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: space[16],
  },
  pressed: { opacity: 0.7 },
  label: { color: colors.text.primary, fontSize: fontSize[15] },
});
