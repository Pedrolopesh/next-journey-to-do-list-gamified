import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ReorderableList from 'react-native-reorderable-list';

import { DragSource } from '@/components/drag-source';
import { createDragGesture } from '@/features/items/drag-gesture';
import { DRAG_HOLD_MS, moveEntry } from '@/features/items/reorder';
import { colors, fontSize, ledge, radius, size, softGlow, space } from '@/theme';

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
}: Props<T>) {
  const renderPill = (option: Option<T>, startDrag?: () => void) => {
    const selected = option.value === value;
    return (
      <Pressable
        key={option.value}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled: option.disabled ?? false }}
        accessibilityLabel={label ? `${label}: ${option.label}` : option.label}
        {...(startDrag && reorderHint ? { accessibilityHint: reorderHint } : {})}
        disabled={option.disabled}
        onPress={() => {
          onChange(option.value);
        }}
        {...(startDrag ? { onLongPress: startDrag, delayLongPress: DRAG_HOLD_MS } : {})}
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
            !selected && tinted && option.color && { color: option.color },
          ]}
        >
          {option.label}
        </Text>
      </Pressable>
    );
  };
  const content = options.map((option) => renderPill(option));

  // Same gesture as the item rows: the pan only starts after the hold, so the list still scrolls
  const dragGesture = useMemo(() => createDragGesture(), []);

  if (scroll && onReorder && options.length > 1) {
    const [first, ...rest] = options;
    return (
      <View style={[styles.scroller, styles.row, styles.scrollRow]}>
        {first ? renderPill(first) : null}
        <ReorderableList
          horizontal
          data={rest}
          keyExtractor={(option) => option.value}
          panGesture={dragGesture}
          onReorder={({ from, to }) => {
            onReorder(moveEntry(rest, from, to).map((option) => option.value));
          }}
          renderItem={({ item }) => (
            <DragSource>{(startDrag) => renderPill(item, startDrag)}</DragSource>
          )}
          ItemSeparatorComponent={Gap}
          showsHorizontalScrollIndicator={false}
          style={styles.reorderList}
          contentContainerStyle={styles.reorderContent}
        />
      </View>
    );
  }

  if (scroll) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroller}
        contentContainerStyle={[styles.row, styles.scrollRow]}
        showsVerticalScrollIndicator={false}
      >
        {content}
      </ScrollView>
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

/** Space between two pills of the draggable list. */
function Gap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  gap: { width: space[8] },
  reorderList: { flex: 1 },
  reorderContent: { alignItems: 'center', paddingRight: 4 },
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
