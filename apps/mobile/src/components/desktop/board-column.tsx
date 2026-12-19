import type { Item, ItemType } from '@nextjourney/contracts';
import { IconCheck, IconPencil, IconPlus, IconTrash } from '@tabler/icons-react-native';
import { type RefObject, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useCategories, useCreateItem, useDeleteItem, useItems } from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { CheckBox } from '@/components/check-box';
import { CategoryChip } from '@/components/desktop/category-chip';
import { DifficultyIcon } from '@/components/difficulty-icon';
import { EmptyState, ErrorState, SkeletonList } from '@/components/states';
import { SwipeRow } from '@/components/swipe-row';
import { useCheckFlow } from '@/features/check/use-check-flow';
import { useTablet } from '@/features/desktop/use-desktop';
import { lastUndoableCheck, useFeedbackStore } from '@/features/feedback/feedback-store';
import { toast } from '@/features/feedback/toast-store';
import { useOfflineStore } from '@/features/offline/offline-store';
import { colors, radius } from '@/theme';

import { QuestButton } from './quest-button';
import { QuestInput } from './quest-input';
import { UndoToast } from './undo-toast';

/** A new daily starts on the working days only, as in the item form. */
const WEEKDAYS = [1, 2, 3, 4, 5];
/** Filters in sight before the rest goes under "Mais". */
const FILTERS_IN_SIGHT = 3;

type Props = {
  type: ItemType;
  title: string;
  addLabel: string;
  emptyTitle: string;
  bannerRef: RefObject<BannerViewHandle | null>;
  search: string;
  selectedId: string | null;
  onSelect: (item: Item) => void;
};

/** One column of the desktop board: quick add, filters and the items of one kind. */
export function BoardColumn({
  type,
  title,
  addLabel,
  emptyTitle,
  bannerRef,
  search,
  selectedId,
  onSelect,
}: Props) {
  const { t } = useTranslation();
  const items = useItems(type);
  const tablet = useTablet();
  const categories = useCategories();
  const create = useCreateItem();
  const flow = useCheckFlow({ type, bannerRef });
  const checks = useFeedbackStore((state) => state.checks);
  const queue = useOfflineStore((state) => state.queue);
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const remove = useDeleteItem();
  // Row under the mouse, tracked by hand: the buttons inside it would otherwise end its hover
  const [pointed, setPointed] = useState<string | null>(null);
  // Deleting from the row takes a second click on the same button
  const [removing, setRemoving] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Item | null>(null);
  const lastUndo = lastChecked ? lastUndoableCheck(checks, lastChecked.id) : null;

  const markDone = (item: Item): void => {
    setLastChecked(item);
    flow.handleCheck(item, () => undefined);
  };

  const categoryFilters = (categories.data ?? []).map((category) => ({
    value: category.id,
    label: category.name,
    color: category.color,
  }));
  const filters: { value: string; label: string; color?: string }[] =
    type === 'daily'
      ? [
          { value: 'all', label: t('desktop.everyDaily') },
          { value: 'pending', label: t('desktop.pending') },
          { value: 'done', label: t('desktop.done') },
          ...categoryFilters,
        ]
      : [{ value: 'all', label: t('todos.all') }, ...categoryFilters];

  // The chosen filter stays in sight even when it belongs to the hidden ones
  const inSight = expanded
    ? filters
    : filters.filter((option, i) => i < FILTERS_IN_SIGHT || option.value === filter);

  const needle = search.trim().toLocaleLowerCase();
  const rank = (item: Item): number => (item.doneToday ? 2 : item.overdue ? 0 : 1);
  const visible = [...(items.data ?? [])]
    .sort((a, b) => rank(a) - rank(b))
    .filter((item) => {
      // A done to-do is out of the list; one still waiting for the network stays
      if (type === 'todo' && item.doneToday && !queue.some((q) => q.itemId === item.id))
        return false;
      if (needle && !item.title.toLocaleLowerCase().includes(needle)) return false;
      if (filter === 'all') return true;
      if (filter === 'pending') return !item.doneToday;
      if (filter === 'done') return item.doneToday;
      return item.categoryId === filter;
    });

  const add = (): void => {
    const name = draft.trim();
    if (!name || create.isPending) return;
    const categoryId =
      categories.data?.find((category) => category.id === filter)?.id ?? categories.data?.[0]?.id;
    if (!categoryId) {
      toast.error(t('itemForm.noCategory'));
      return;
    }
    const base = { title: name, categoryId, difficulty: 'medium' as const };
    create.mutate(
      type === 'daily' ? { ...base, type, scheduleDays: WEEKDAYS } : { ...base, type },
      {
        onSuccess: () => {
          setDraft('');
          toast.success(t('itemForm.created'));
        },
        onError: () => {
          toast.error(t('itemForm.saveFailed'));
        },
      },
    );
  };

  return (
    <View style={styles.column}>
      <View style={styles.heading}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.count}>{visible.length}</Text>
      </View>
      <QuestInput
        box={styles.add}
        icon={<IconPlus size={16} color={colors.brand.primaryLight} strokeWidth={2.5} />}
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        submitBehavior="submit"
        maxLength={120}
        placeholder={addLabel}
        accessibilityLabel={addLabel}
      />
      <View style={styles.filters}>
        {inSight.map((option) => (
          <QuestButton
            key={option.value}
            small
            label={option.label}
            selected={filter === option.value}
            {...(option.color ? { tint: option.color } : {})}
            onPress={() => {
              setFilter(option.value);
            }}
          />
        ))}
        {filters.length > FILTERS_IN_SIGHT ? (
          <QuestButton
            small
            label={expanded ? t('desktop.less') : t('desktop.more')}
            onPress={() => {
              setExpanded((value) => !value);
            }}
          />
        ) : null}
      </View>

      <ScrollView style={styles.list}>
        {items.isPending ? (
          <SkeletonList />
        ) : items.isError ? (
          <ErrorState
            message={t('items.load')}
            retryLabel={t('items.retry')}
            retrying={items.isFetching}
            onRetry={() => {
              void items.refetch();
            }}
          />
        ) : visible.length === 0 ? (
          <EmptyState title={emptyTitle} hint="" />
        ) : (
          visible.map((item) => {
            const undoId = lastUndoableCheck(checks, item.id) ?? item.lastCheckId;
            const canUndo = item.doneToday && Boolean(undoId);
            const locked = item.doneToday && !canUndo && item.type !== 'habit';
            return (
              <View
                key={item.id}
                onPointerEnter={() => {
                  if (!tablet) setPointed(item.id);
                }}
                onPointerLeave={() => {
                  setPointed(null);
                  setRemoving(null);
                }}
              >
                <SwipeRow
                  corner={radius.sm}
                  {...(locked
                    ? {}
                    : {
                        complete:
                          canUndo && undoId
                            ? {
                                label: t('items.swipeUndo'),
                                onTrigger: () => {
                                  flow.handleUndo(item, undoId);
                                },
                              }
                            : {
                                label: t('items.swipeComplete'),
                                onTrigger: () => {
                                  markDone(item);
                                },
                              },
                      })}
                  onEdit={() => {
                    onSelect(item);
                  }}
                  onDelete={() => {
                    setRemoving(null);
                    remove.mutate(item.id, {
                      onSuccess: () => {
                        toast.success(t('itemForm.deleted'));
                      },
                      onError: () => {
                        toast.error(t('itemForm.saveFailed'));
                      },
                    });
                  }}
                >
                  <Pressable
                    accessibilityLabel={t('items.openLabel', { title: item.title })}
                    onPress={() => {
                      onSelect(item);
                    }}
                    style={[
                      styles.row,
                      pointed === item.id && styles.rowHover,
                      selectedId === item.id && styles.rowSelected,
                    ]}
                  >
                    <CheckBox
                      checked={item.doneToday}
                      disabled={locked}
                      label={
                        canUndo
                          ? t('items.uncheckLabel', { title: item.title })
                          : t('items.checkLabel', { title: item.title })
                      }
                      onPress={() => {
                        if (canUndo && undoId) flow.handleUndo(item, undoId);
                        else markDone(item);
                      }}
                    />
                    <View style={styles.body}>
                      <Text style={[styles.name, locked && styles.nameDone]} numberOfLines={2}>
                        {item.title}
                      </Text>
                      {(() => {
                        const category = categories.data?.find((c) => c.id === item.categoryId);
                        const late = item.overdue && !item.doneToday;
                        const note = late
                          ? t('items.overdue')
                          : type === 'habit'
                            ? t('items.counters', {
                                today: item.checksToday,
                                week: item.checksThisWeek,
                              })
                            : '';
                        if (!category && !note) return null;
                        return (
                          <View style={styles.metaRow}>
                            {category ? (
                              <CategoryChip name={category.name} color={category.color} />
                            ) : null}
                            {note ? (
                              <Text style={[styles.meta, late && styles.late]}>{note}</Text>
                            ) : null}
                          </View>
                        );
                      })()}
                    </View>
                    {pointed === item.id ? (
                      <View style={styles.actions}>
                        {item.doneToday && type !== 'habit' ? null : (
                          <QuestButton
                            small
                            accessibilityLabel={t('items.checkLabel', { title: item.title })}
                            icon={<IconCheck size={16} color={colors.text.primary} />}
                            onPress={() => {
                              markDone(item);
                            }}
                          />
                        )}
                        <QuestButton
                          small
                          accessibilityLabel={t('items.openLabel', { title: item.title })}
                          icon={<IconPencil size={16} color={colors.text.primary} />}
                          onPress={() => {
                            onSelect(item);
                          }}
                        />
                        <QuestButton
                          small
                          {...(removing === item.id ? { label: t('desktop.confirmDelete') } : {})}
                          accessibilityLabel={t('desktop.deleteItem', { title: item.title })}
                          icon={<IconTrash size={16} color={colors.status.danger} />}
                          onPress={() => {
                            if (removing !== item.id) {
                              setRemoving(item.id);
                              return;
                            }
                            remove.mutate(item.id, {
                              onSuccess: () => {
                                toast.success(t('itemForm.deleted'));
                              },
                              onError: () => {
                                toast.error(t('itemForm.saveFailed'));
                              },
                            });
                          }}
                        />
                      </View>
                    ) : (
                      <DifficultyIcon difficulty={item.difficulty} />
                    )}
                  </Pressable>
                </SwipeRow>
              </View>
            );
          })
        )}
      </ScrollView>
      <UndoToast
        message={flow.toast}
        onUndo={
          lastChecked && lastUndo
            ? () => {
                flow.setToast(null);
                flow.handleUndo(lastChecked, lastUndo);
              }
            : null
        }
        onHidden={() => {
          flow.setToast(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bg.surface,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  title: { color: colors.text.primary, fontSize: 17, fontFamily: 'PixelifySans_700Bold' },
  count: { color: colors.text.secondary, fontSize: 12, fontWeight: '700' },
  add: { marginHorizontal: 14, marginTop: 16, marginBottom: 18 },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 18,
  },
  list: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    minHeight: 52,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    // Opaque, so the swipe buttons behind the row do not show through
    backgroundColor: colors.bg.surface,
  },
  rowHover: { backgroundColor: colors.bg.base },
  rowSelected: { backgroundColor: colors.bg.raised },
  body: { flex: 1, gap: 2 },
  actions: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  name: { color: colors.text.primary, fontSize: 14 },
  nameDone: { color: colors.text.secondary, textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  meta: { color: colors.text.muted, fontSize: 12 },
  late: { color: '#F87171', fontWeight: '600' },
});
