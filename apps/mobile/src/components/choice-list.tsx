import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, ledge, pixelText, radius, size, space } from '@/theme';

import { PixelArt, type PixelArtName } from './pixel-art';

type Option<T extends string> = { value: T; label: string; art?: PixelArtName };

type Props<T extends string> = {
  options: readonly Option<T>[];
  /** The chosen value, or the chosen values when `multiple` is set. */
  value: T | readonly T[] | null;
  onChange: (value: T) => void;
  label: string;
  /** Rows work as checkboxes: `onChange` toggles the tapped value. */
  multiple?: boolean;
  /** Two per row, for short answers on the desktop layout. */
  grid?: boolean;
};

/** List of full-width rows with one choice, or several with `multiple` (onboarding questions). */
export function ChoiceList<T extends string>({
  options,
  value,
  onChange,
  label,
  multiple = false,
  grid = false,
}: Props<T>) {
  const isSelected = (candidate: T): boolean =>
    Array.isArray(value) ? (value as readonly T[]).includes(candidate) : candidate === value;
  return (
    <View
      style={[styles.list, grid && styles.grid]}
      accessibilityRole={multiple ? 'list' : 'radiogroup'}
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const selected = isSelected(option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={multiple ? { checked: selected } : { selected }}
            accessibilityLabel={option.label}
            onPress={() => {
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.row,
              grid && styles.cell,
              ledge(selected ? colors.brand.primaryLight : colors.brand.primary, pressed),
              selected && styles.selected,
            ]}
          >
            {option.art ? <PixelArt name={option.art} size={28} /> : null}
            <Text style={[styles.label, selected && styles.labelSelected]}>
              {pixelText(option.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[8] },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '48%', flexGrow: 1 },
  row: {
    minHeight: size.touchTarget + space[8],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingHorizontal: space[16],
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  selected: { borderColor: colors.brand.primaryLight, backgroundColor: colors.bg.selected },
  label: {
    color: colors.text.secondary,
    fontSize: fontSize[16],
    fontFamily: 'PixelifySans_500Medium',
  },
  labelSelected: { color: colors.text.primary },
});
