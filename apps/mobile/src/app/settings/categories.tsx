import { type Category, MAX_CATEGORIES } from '@nextjourney/contracts';
import { IconGripVertical, IconPencil, IconPlus } from '@tabler/icons-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useCategories, useReorderCategories } from '@/api/queries';
import { Button } from '@/components/button';
import { CategoryChip } from '@/components/category-chip';
import { CategorySheet, type CategoryTarget } from '@/components/category-sheet';
import { HoldDrag, SortProvider } from '@/components/hold-drag';
import { ScreenFrame } from '@/components/screen-frame';
import { toast } from '@/features/feedback/toast-store';
import { moveEntry } from '@/features/items/reorder';
import { colors, fontSize, radius, size, space } from '@/theme';

/**
 * Categories (RF-23): one compact row per category (hold to reorder, tap to edit) and a single
 * main action to add one. Rename, recolor and delete live in a sheet, so the list stays readable.
 */
export default function CategoriesScreen() {
  const { t } = useTranslation();
  const categories = useCategories();
  const reorder = useReorderCategories();
  const [target, setTarget] = useState<CategoryTarget | null>(null);
  const [dragging, setDragging] = useState(false);

  const list = categories.data ?? [];
  const full = list.length >= MAX_CATEGORIES;

  return (
    <ScreenFrame title={t('categories.title')} scrollEnabled={!dragging}>
      <Text style={styles.counter}>
        {t('categories.counter', { count: list.length, max: MAX_CATEGORIES })}
      </Text>
      <SortProvider>
        {list.map((category: Category, index) => (
          <HoldDrag
            key={category.id}
            axis="y"
            group="categories"
            index={index}
            count={list.length}
            gap={space[12]}
            enabled={target === null && list.length > 1}
            dragId={`category-${category.id}`}
            onActiveChange={setDragging}
            onMove={(to) => {
              reorder.mutate(
                moveEntry(list, index, to).map((entry) => entry.id),
                {
                  onError: () => {
                    toast.error(t('categories.reorderFailed'));
                  },
                },
              );
            }}
          >
            <Pressable
              style={(state) => [
                styles.row,
                (state.pressed || (state as { hovered?: boolean }).hovered) && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('categories.editNamed', { name: category.name })}
              onPress={() => {
                setTarget({ kind: 'edit', category });
              }}
            >
              {list.length > 1 ? (
                <IconGripVertical
                  size={22}
                  color={colors.text.muted}
                  strokeWidth={2}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              ) : null}
              <View style={styles.chip}>
                <CategoryChip name={category.name} color={category.color} />
              </View>
              <IconPencil size={20} color={colors.text.muted} strokeWidth={2} />
            </Pressable>
          </HoldDrag>
        ))}
      </SortProvider>
      {list.length > 1 ? <Text style={styles.hint}>{t('categories.reorderHint')}</Text> : null}

      {full ? (
        <Text style={styles.hint}>{t('categories.limit', { max: MAX_CATEGORIES })}</Text>
      ) : (
        <Button
          label={t('categories.newTitle')}
          icon={<IconPlus size={18} color={colors.text.onPrimary} strokeWidth={3} />}
          onPress={() => {
            setTarget({ kind: 'create' });
          }}
        />
      )}

      <CategorySheet
        target={target}
        categories={list}
        onClose={() => {
          setTarget(null);
        }}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  counter: { color: colors.text.muted, fontSize: fontSize[13] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    minHeight: size.touchTarget + space[16],
    backgroundColor: colors.bg.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: space[12],
    paddingVertical: space[8],
  },
  pressed: { backgroundColor: colors.bg.selected },
  chip: { flex: 1, alignItems: 'flex-start' },
  hint: { color: colors.text.muted, fontSize: fontSize[12] },
});
