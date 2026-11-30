import { IconPlus } from '@tabler/icons-react-native';
import { Pressable, StyleSheet } from 'react-native';

import type { Measurable } from '@/features/tour/tour-targets';
import { colors, softGlow, space } from '@/theme';

const FAB_SIZE = 52;

/** Floating create-item button (52 pt, bottom right). */
type Props = {
  label: string;
  onPress: () => void;
  /** Lets the guided tour find the button on screen. */
  targetRef?: (node: Measurable | null) => void;
};

export function Fab({ label, onPress, targetRef }: Props) {
  return (
    <Pressable
      {...(targetRef ? { ref: targetRef } : {})}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        softGlow(colors.brand.primary, { pressed }),
        pressed && styles.pressed,
      ]}
    >
      <IconPlus size={24} color={colors.text.onPrimary} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: space.screenMargin,
    bottom: space[16],
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.96 }] },
});
