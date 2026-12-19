import { type Category, CATEGORY_COLORS, MAX_CATEGORIES } from '@nextjourney/contracts';
import { IconTrash } from '@tabler/icons-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { toApiError } from '@/api/errors';
import { useCategoryMutations } from '@/api/queries';
import { BottomSheet } from '@/components/bottom-sheet';
import { Button } from '@/components/button';
import { Pills } from '@/components/pills';
import { TextField } from '@/components/text-field';
import { toast } from '@/features/feedback/toast-store';
import { colors, fontSize, space } from '@/theme';

type CategoryColor = (typeof CATEGORY_COLORS)[number];

/** What the sheet is for: a new category, or the changes of an existing one. */
export type CategoryTarget = { kind: 'create' } | { kind: 'edit'; category: Category };

type Props = {
  target: CategoryTarget | null;
  categories: Category[];
  onClose: () => void;
};

/** Create, rename, recolor or delete a category, in one sheet over the list. */
export function CategorySheet({ target, categories, onClose }: Props) {
  // The last target stays drawn while the sheet slides away, instead of an empty panel
  const [shown, setShown] = useState<CategoryTarget | null>(target);
  if (target && target !== shown) setShown(target);
  return (
    <BottomSheet visible={target !== null} onClose={onClose}>
      {shown ? (
        <SheetBody
          key={shown.kind === 'edit' ? shown.category.id : 'new'}
          target={shown}
          categories={categories}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}

function SheetBody({ target, categories, onClose }: Props & { target: CategoryTarget }) {
  const { t } = useTranslation();
  const { create, update, remove } = useCategoryMutations();
  const editing = target.kind === 'edit' ? target.category : null;
  const [name, setName] = useState(editing?.name ?? '');
  const [color, setColor] = useState<string>(editing?.color ?? CATEGORY_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [destination, setDestination] = useState<string | null>(null);

  const fail = (cause: unknown): void => {
    const code = toApiError(cause)?.code;
    const message =
      code === 'CATEGORY_LIMIT'
        ? t('categories.limit', { max: MAX_CATEGORIES })
        : code === 'LAST_CATEGORY'
          ? t('categories.last')
          : t('categories.failed');
    setError(message);
  };

  const save = (): void => {
    setError(null);
    const trimmed = name.trim();
    if (trimmed === '') {
      setError(t('categories.nameRequired'));
      return;
    }
    const done = (message: string) => () => {
      toast.success(message);
      onClose();
    };
    if (editing) {
      update.mutate(
        { id: editing.id, body: { name: trimmed, color: color as CategoryColor } },
        { onSuccess: done(t('categories.updated')), onError: fail },
      );
    } else {
      create.mutate(
        { name: trimmed, color: color as CategoryColor },
        { onSuccess: done(t('categories.added')), onError: fail },
      );
    }
  };

  if (editing && deleting) {
    const others = categories.filter((other) => other.id !== editing.id);
    return (
      <View style={styles.body}>
        <Text style={styles.title}>{t('categories.deleteTitle', { name: editing.name })}</Text>
        <Text style={styles.hint}>{t('categories.moveTo')}</Text>
        <Pills
          scroll
          tinted
          label={t('categories.moveTo')}
          value={destination}
          onChange={setDestination}
          options={others.map((other) => ({
            value: other.id,
            label: other.name,
            color: other.color,
          }))}
        />
        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button
          label={t('categories.deleteConfirm')}
          variant="danger"
          backdrop={colors.bg.surface}
          icon={<IconTrash size={18} color={colors.text.primary} strokeWidth={2.5} />}
          disabled={destination === null}
          loading={remove.isPending}
          onPress={() => {
            setError(null);
            remove.mutate(
              { id: editing.id, moveTo: destination ?? undefined },
              {
                onSuccess: () => {
                  toast.success(t('categories.removed'));
                  onClose();
                },
                onError: fail,
              },
            );
          }}
        />
        <Button
          label={t('common.cancel')}
          variant="ghost"
          onPress={() => {
            setDeleting(false);
            setDestination(null);
            setError(null);
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.body}>
      <Text style={styles.title}>
        {editing ? t('categories.editTitle') : t('categories.newTitle')}
      </Text>
      <TextField
        label={t('categories.name')}
        value={name}
        onChangeText={setName}
        maxLength={30}
        autoFocus={!editing}
      />
      <Text style={styles.hint}>{t('categories.previewHint')}</Text>
      {/* Each option is the category as it will look in the filters, in its own color */}
      <Pills
        scroll
        tinted
        label={t('categories.color')}
        value={color}
        onChange={setColor}
        options={CATEGORY_COLORS.map((value) => ({
          value,
          label: name.trim() === '' ? t('categories.previewName') : name.trim(),
          color: value,
        }))}
      />
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Button
        label={t('common.save')}
        backdrop={colors.bg.surface}
        loading={create.isPending || update.isPending}
        onPress={save}
      />
      {editing && categories.length > 1 ? (
        <Button
          label={t('categories.delete')}
          variant="danger"
          backdrop={colors.bg.surface}
          icon={<IconTrash size={18} color={colors.text.primary} strokeWidth={2.5} />}
          onPress={() => {
            setError(null);
            setDeleting(true);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[12] },
  title: {
    color: colors.text.primary,
    fontSize: fontSize[20],
    fontFamily: 'PixelifySans_500Medium',
  },
  hint: { color: colors.text.muted, fontSize: fontSize[12] },
  error: { color: colors.status.danger, fontSize: fontSize[13] },
});
