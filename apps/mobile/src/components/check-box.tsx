import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { colors, mix, size } from '@/theme';

type Props = {
  checked: boolean;
  disabled?: boolean;
  /** Shows a spinner while the action that the tap started is running. */
  loading?: boolean;
  label: string;
  onPress: () => void;
};

/** Size of one block of the pixel check mark. */
const UNIT = 3;

/** The check mark drawn with blocks, like the pixel art icons of the app. */
const PIXEL_CHECK: [number, number][] = [
  [0, 3],
  [1, 4],
  [2, 5],
  [3, 4],
  [4, 3],
  [5, 2],
  [6, 1],
  [7, 0],
];

/** Pixel check of the item rows (lists and history): a blocky square, green with a block check mark when done. */
export function CheckBox({ checked, disabled = false, loading = false, label, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: disabled || loading, busy: loading }}
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.box,
        checked && styles.boxDone,
        { transform: [{ translateY: pressed ? 2 : 0 }] },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={checked ? colors.text.onPrimary : colors.brand.primaryLight} />
      ) : checked ? (
        <View style={styles.mark}>
          {PIXEL_CHECK.map(([x, y]) => (
            <View key={`${x}-${y}`} style={[styles.block, { left: x * UNIT, top: y * UNIT }]} />
          ))}
        </View>
      ) : null}
      <View pointerEvents="none" style={[styles.corner, styles.cornerTop]} />
      <View pointerEvents="none" style={[styles.corner, styles.cornerBottom]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: 2,
    borderWidth: 3,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.sunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: {
    backgroundColor: colors.status.success,
    borderColor: mix(colors.status.success, '#ffffff', 0.35),
  },
  mark: { width: 8 * UNIT, height: 6 * UNIT },
  block: {
    position: 'absolute',
    width: UNIT,
    height: UNIT * 2,
    backgroundColor: colors.text.onPrimary,
  },
  corner: {
    position: 'absolute',
    width: UNIT,
    height: UNIT,
    backgroundColor: colors.bg.base,
  },
  cornerTop: { top: -UNIT, left: -UNIT },
  cornerBottom: { bottom: -UNIT, right: -UNIT },
});
