import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { HoldDrag, SortProvider } from '@/components/hold-drag';
import { moveEntry } from '@/features/items/reorder';
import { colors, fontSize, ledge, radius, size, softGlow, space, textOnCategory } from '@/theme';

type Option<T extends string> = { value: T; label: string; color?: string; disabled?: boolean };

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** List that scrolls horizontally (filters) instead of wrapping. */
  scroll?: boolean;
  label?: string;
  /** Unselected options already show their own color (outline and text), as a preview. */
  tinted?: boolean;
  /**
   * Makes the options draggable: holding one picks it up, and the new order of the values comes back
   * here when it is dropped. The first option (the "all" of a filter) stays where it is. Needs `scroll`.
   */
  onReorder?: (values: T[]) => void;
  /** What a screen reader says about an option that can be dragged. */
  reorderHint?: string;
  /** Tells the screen a pill is being held, so it can stop its own scrolling meanwhile. */
  onDragChange?: (dragging: boolean) => void;
};

/** Single-option selector (categories, difficulty, kind). 44 pt touch target. */
export function Pills<T extends string>({
  options,
  value,
  onChange,
  scroll = false,
  label,
  tinted = false,
  onReorder,
  reorderHint,
  onDragChange,
}: Props<T>) {
  // While a pill is held the list must not scroll under the finger
  const [dragging, setDragging] = useState(false);
  const draggable = scroll && onReorder !== undefined && options.length > 2;
  const movable = options.slice(1);

  const wrap = (option: Option<T>, pill: ReactNode, index: number): ReactNode => {
    if (!draggable || index === 0) return pill;
    const at = index - 1;
    return (
      <HoldDrag
        key={option.value}
        axis="x"
        group="pills"
        index={at}
        count={movable.length}
        gap={space[8]}
        dragId={`pill-${option.value}`}
        onActiveChange={(active) => {
          setDragging(active);
          onDragChange?.(active);
        }}
        onMove={(to) => {
          onReorder?.(moveEntry(movable, at, to).map((entry) => entry.value));
        }}
      >
        {pill}
      </HoldDrag>
    );
  };

  const content = options.map((option, index) => {
    const selected = option.value === value;
    const pill = (
      <Pressable
        key={option.value}
        {...(draggable && index > 0 && reorderHint ? { accessibilityHint: reorderHint } : {})}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled: option.disabled ?? false }}
        accessibilityLabel={label ? `${label}: ${option.label}` : option.label}
        disabled={option.disabled}
        onPress={() => {
          onChange(option.value);
        }}
        style={({ pressed }) => [
          styles.pill,
          ledge(option.color ?? colors.brand.primary, selected || pressed),
          selected && {
            backgroundColor: option.color ?? colors.brand.primary,
            borderColor: option.color ?? colors.brand.primary,
            ...softGlow(option.color ?? colors.brand.primary, { strength: 0.6 }),
          },
          !selected && tinted && option.color && { borderColor: option.color },
          option.disabled && styles.disabled,
        ]}
      >
        <Text
          style={[
            styles.text,
            selected && styles.textSelected,
            selected && option.color && { color: textOnCategory(option.color) },
            !selected && tinted && option.color && { color: option.color },
          ]}
        >
          {option.label}
        </Text>
      </Pressable>
    );
    return wrap(option, pill, index);
  });

  if (scroll) {
    return (
      <SortProvider>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEnabled={!dragging}
          style={styles.scroller}
          contentContainerStyle={[styles.row, styles.scrollRow]}
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      </SortProvider>
    );
  }
  return (
    <ScrollView
      horizontal={false}
      scrollEnabled={false}
      contentContainerStyle={[styles.row, styles.wrap]}
      showsVerticalScrollIndicator={false}
      showsHorizontalScrollIndicator={false}
    >
      {content}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[8], alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  // fixed height (pill + glow room): the list does not shrink or jump when the filter changes
  scroller: { flexGrow: 0, flexShrink: 0, height: size.touchTarget + 16 },
  // room so the selected chip's glow is not clipped by the list
  scrollRow: { paddingVertical: 8, paddingHorizontal: 4 },
  pill: {
    minHeight: size.touchTarget,
    paddingHorizontal: space[16],
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
  text: {
    color: colors.text.secondary,
    fontSize: fontSize[15],
    fontFamily: 'PixelifySans_500Medium',
  },
  textSelected: { color: colors.text.onPrimary },
});
