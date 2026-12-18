import {
  type CreateItemRequest,
  createItemRequestSchema,
  type Item,
  type ItemType,
  type UpdateItemRequest,
} from '@nextjourney/contracts';
import { IconX } from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useCategories } from '@/api/queries';
import { Button } from '@/components/button';
import { DifficultySelector } from '@/components/difficulty-selector';
import { Pills } from '@/components/pills';
import { TextField } from '@/components/text-field';
import { toast } from '@/features/feedback/toast-store';
import { dueDateFor, type DuePreset, endOfDayIso } from '@/features/items/due-presets';
import type { ItemDraft } from '@/features/items/item-draft-store';
import { deviceToday } from '@/features/items/local-date';
import { colors, fontSize, ledge, pixelText, radius, size, space } from '@/theme';

/** Weekdays (0 = Sunday) in the order shown: Monday to Friday, then Saturday and Sunday below. */
/** The limit the API accepts for notes. */
const MAX_NOTES_LENGTH = 2000;

const WEEK_ROWS = [
  [1, 2, 3, 4, 5],
  [6, 0],
] as const;
/** A new daily starts on the working days only. */
const DEFAULT_DAYS = [1, 2, 3, 4, 5];

type Props = {
  /** Existing item (edit) or null (create). */
  item: Item | null;
  initialType: ItemType;
  submitting: boolean;
  error: string | null;
  onSubmitCreate: (body: CreateItemRequest) => void;
  onSubmitUpdate: (body: UpdateItemRequest) => void;
  onDelete?: () => void;
  /** New item only: what was left half-written, restored into the fields. */
  draft?: ItemDraft | null;
  /** New item only: called with the fields as the person types, to keep the draft. */
  onDraftChange?: (draft: ItemDraft) => void;
  /** Closes the modal (X button in the corner). */
  onClose?: () => void;
  /** Desktop side panel: title and actions stay put, only the fields scroll. */
  docked?: boolean;
};

/** Create and edit item form. Validated with the same schema the API uses. */
export function ItemForm({
  item,
  initialType,
  submitting,
  error,
  onSubmitCreate,
  onSubmitUpdate,
  onDelete,
  draft = null,
  onDraftChange,
  onClose,
  docked = false,
}: Props) {
  const { t } = useTranslation();
  const categories = useCategories();
  const editing = item !== null;

  // Only the first render reads the draft: later changes come from the fields themselves
  const [restored] = useState(() => (editing ? null : draft));

  const [type, setType] = useState<ItemType>(item?.type ?? restored?.type ?? initialType);
  const [title, setTitle] = useState(item?.title ?? restored?.title ?? '');
  const [notes, setNotes] = useState(item?.notes ?? restored?.notes ?? '');
  const [difficulty, setDifficulty] = useState(
    item?.difficulty ?? restored?.difficulty ?? 'medium',
  );
  const [categoryId, setCategoryId] = useState<string | null>(
    item?.categoryId ?? restored?.categoryId ?? null,
  );
  const [days, setDays] = useState<number[]>(item?.scheduleDays ?? restored?.days ?? DEFAULT_DAYS);
  const [due, setDue] = useState<DuePreset>(item?.dueAt ? 'today' : (restored?.due ?? 'none'));
  const [dueTouched, setDueTouched] = useState(restored?.dueTouched ?? false);
  const [formError, setFormError] = useState<string | null>(null);
  // Failed validation also notifies by toast, so the button never "does nothing"
  useEffect(() => {
    if (formError) toast.error(formError);
  }, [formError]);

  useEffect(() => {
    if (!onDraftChange) return;
    onDraftChange({ type, title, notes, difficulty, categoryId, days, due, dueTouched });
  }, [onDraftChange, type, title, notes, difficulty, categoryId, days, due, dueTouched]);

  // A restored draft may point to a category that was deleted since
  const known = categoryId && categories.data?.some((category) => category.id === categoryId);
  const effectiveCategory =
    (categories.data ? (known ? categoryId : null) : categoryId) ??
    categories.data?.[0]?.id ??
    null;

  const submit = (): void => {
    setFormError(null);
    if (!effectiveCategory) {
      setFormError(t('itemForm.noCategory'));
      return;
    }
    const dueAt =
      type === 'todo' && (dueTouched || !editing)
        ? (() => {
            const date = dueDateFor(due, deviceToday());
            return date ? endOfDayIso(date, new Date().getTimezoneOffset()) : undefined;
          })()
        : undefined;

    if (editing) {
      onSubmitUpdate({
        title: title.trim(),
        notes: notes.trim() === '' ? null : notes.trim(),
        difficulty,
        categoryId: effectiveCategory,
        ...(item.type === 'daily' ? { scheduleDays: days } : {}),
        ...(item.type === 'todo' && dueTouched ? { dueAt: dueAt ?? null } : {}),
      });
      return;
    }

    const base = {
      title: title.trim(),
      categoryId: effectiveCategory,
      difficulty,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };
    const candidate =
      type === 'daily'
        ? { ...base, type, scheduleDays: days }
        : type === 'todo'
          ? { ...base, type, ...(dueAt ? { dueAt } : {}) }
          : { ...base, type };
    const parsed = createItemRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      setFormError(t(title.trim() === '' ? 'itemForm.titleRequired' : 'itemForm.invalid'));
      return;
    }
    onSubmitCreate(parsed.data);
  };

  const closeButton = onClose ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.close')}
      onPress={onClose}
      disabled={submitting}
      accessibilityState={{ disabled: submitting }}
      hitSlop={8}
      style={({ pressed }) => [styles.close, ledge(colors.brand.primary, pressed)]}
    >
      <IconX size={22} color={colors.text.primary} strokeWidth={2} />
    </Pressable>
  ) : null;

  const save = (
    <Button
      label={t(editing ? 'itemForm.save' : 'itemForm.create')}
      onPress={submit}
      loading={submitting}
    />
  );
  const erase =
    editing && onDelete ? (
      <Button label={t('itemForm.delete')} variant="secondary" onPress={onDelete} />
    ) : null;

  const fields = (
    <>
      {!editing ? (
        <View style={styles.group}>
          <Text style={styles.label}>{t('itemForm.type')}</Text>
          <Pills
            label={t('itemForm.type')}
            value={type}
            onChange={setType}
            options={[
              { value: 'daily', label: t('dailies.title') },
              { value: 'todo', label: t('todos.title') },
              { value: 'habit', label: t('habits.title') },
            ]}
          />
        </View>
      ) : null}

      <TextField
        label={t('itemForm.title')}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
        error={formError === t('itemForm.titleRequired') ? formError : undefined}
      />

      <View style={styles.group}>
        <Text style={styles.label}>{t('itemForm.category')}</Text>
        <Pills
          scroll
          label={t('itemForm.category')}
          value={effectiveCategory}
          onChange={setCategoryId}
          options={(categories.data ?? []).map((category) => ({
            value: category.id,
            label: category.name,
            color: category.color,
          }))}
        />
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>{t('itemForm.difficulty')}</Text>
        <DifficultySelector value={difficulty} onChange={setDifficulty} />
      </View>

      {type === 'daily' ? (
        <View style={styles.group}>
          <Text style={styles.label}>{t('itemForm.days')}</Text>
          {WEEK_ROWS.map((row, index) => (
            <View key={index} style={styles.days}>
              {row.map((day) => {
                const selected = days.includes(day);
                return (
                  <View key={day} style={styles.day}>
                    <Button
                      tight={docked}
                      label={t(`itemForm.weekday.${day}`)}
                      variant={selected ? 'primary' : 'secondary'}
                      onPress={() => {
                        // always at least one day
                        setDays((current) =>
                          selected
                            ? current.length > 1
                              ? current.filter((d) => d !== day)
                              : current
                            : [...current, day].sort(),
                        );
                      }}
                    />
                  </View>
                );
              })}
              {/* Keeps the second row's buttons as wide as the first row's */}
              {Array.from({ length: WEEK_ROWS[0].length - row.length }, (_, spacer) => (
                <View key={`spacer-${spacer}`} style={styles.day} />
              ))}
            </View>
          ))}
        </View>
      ) : null}

      {type === 'todo' ? (
        <View style={styles.group}>
          <Text style={styles.label}>{t('itemForm.due')}</Text>
          <Pills
            label={t('itemForm.due')}
            value={due}
            onChange={(value) => {
              setDue(value);
              setDueTouched(true);
            }}
            options={[
              { value: 'none', label: t('itemForm.dueNone') },
              { value: 'today', label: t('itemForm.dueToday') },
              { value: 'tomorrow', label: t('itemForm.dueTomorrow') },
              { value: 'week', label: t('itemForm.dueWeek') },
            ]}
          />
        </View>
      ) : null}

      <TextField
        label={t('itemForm.notes')}
        value={notes}
        onChangeText={setNotes}
        multiline
        expandable
        maxLength={MAX_NOTES_LENGTH}
      />

      {formError && formError !== t('itemForm.titleRequired') ? (
        <Text style={styles.error}>{formError}</Text>
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </>
  );

  if (docked) {
    return (
      <View style={styles.docked}>
        <View style={styles.dockedHeader}>
          <Text style={styles.dockedTitle} accessibilityRole="header">
            {pixelText(t(editing ? 'itemForm.editTitle' : 'items.newItem'))}
          </Text>
          {closeButton}
        </View>
        <ScrollView
          style={styles.dockedScroll}
          contentContainerStyle={styles.dockedFields}
          keyboardShouldPersistTaps="handled"
        >
          {fields}
        </ScrollView>
        <View style={styles.dockedFooter}>
          <View style={styles.footerAction}>{save}</View>
          {erase ? <View style={styles.footerAction}>{erase}</View> : null}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
    >
      {closeButton ? <View style={styles.header}>{closeButton}</View> : null}
      {fields}
      {save}
      {erase}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: space.screenMargin, gap: space[16], paddingBottom: space[40] },
  header: { alignItems: 'flex-end' },
  docked: { flex: 1, minHeight: 0 },
  dockedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[16],
    paddingVertical: space[8],
  },
  dockedTitle: { color: colors.text.primary, fontSize: 15, fontFamily: 'PixelifySans_700Bold' },
  dockedScroll: { flex: 1 },
  dockedFields: { paddingHorizontal: space[16], paddingBottom: space[16], gap: space[12] },
  dockedFooter: {
    flexDirection: 'row',
    gap: space[8],
    padding: space[16],
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  footerAction: { flex: 1 },
  close: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.surface,
  },
  group: { gap: space[8] },
  label: { color: colors.text.secondary, fontSize: fontSize[13], fontWeight: '500' },
  days: { flexDirection: 'row', gap: space[4] },
  day: { flex: 1 },
  error: { color: colors.status.danger, fontSize: fontSize[13] },
});
