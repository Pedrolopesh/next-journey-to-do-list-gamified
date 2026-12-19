import type { Category, Item, ItemType } from '@nextjourney/contracts';
import { type Icon, IconPencil } from '@tabler/icons-react-native';
import { useRouter } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
  type ViewProps,
} from 'react-native';

import {
  useCategories,
  useDeleteItem,
  useItems,
  useReorderCategories,
  useReorderItems,
} from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { ExpToast } from '@/components/exp-toast';
import { Fab } from '@/components/fab';
import { HoldDrag, SortProvider } from '@/components/hold-drag';
import { ItemRow } from '@/components/item-row';
import { LeavingRow } from '@/components/leaving-row';
import { Pills } from '@/components/pills';
import { ProgressMiniBar } from '@/components/progress-mini-bar';
import { EmptyState, ErrorState, SkeletonList } from '@/components/states';
import { StoryProgressCard } from '@/components/story-progress-card';
import { SwipeRow } from '@/components/swipe-row';
import { TabScreen } from '@/components/tab-screen';
import { useCheckFlow } from '@/features/check/use-check-flow';
import { useLeavingList } from '@/features/check/use-leaving-list';
import { lastUndoableCheck, useFeedbackStore } from '@/features/feedback/feedback-store';
import { toast } from '@/features/feedback/toast-store';
import { usePullToRefresh } from '@/features/feedback/use-pull-to-refresh';
import { applyPartOrder, moveEntry } from '@/features/items/reorder';
import { useOfflineStore } from '@/features/offline/offline-store';
import { useTourTarget } from '@/features/tour/tour-targets';
import { colors, fontSize, ledge, radius, size, space } from '@/theme';

/** Id of the row being dragged: its cell has to be drawn above the ones around it. */
const DraggingContext = createContext<string | null>(null);

/** Cell of the list. The one holding the dragged row rises, or the rows below would hide it. */
function DragCell({ item, style, children, ...rest }: ViewProps & { item?: { id?: string } }) {
  const dragging = useContext(DraggingContext);
  return (
    <View {...rest} style={[style, dragging !== null && item?.id === dragging && styles.lifted]}>
      {children}
    </View>
  );
}

type Props = {
  type: ItemType;
  title: string;
  emptyTitle: string;
  emptyHint: string;
  /** Empty state icon (page without items). */
  emptyIcon?: Icon;
  /** Groups by category and shows a pill filter (tasks). */
  groupByCategory?: boolean;
  /** Shows today and week counters (habits). */
  counters?: boolean;
  /** Footer notice (tasks): where the completed ones went. Tapping opens the history. */
  historyNotice?: string;
};

/** Overdue on top, then pending and, last, those done today (RF-19, RF-20, RF-21). */
function sortItems(items: Item[]): Item[] {
  const rank = (item: Item): number => (item.doneToday ? 2 : item.overdue ? 0 : 1);
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** List of items of one kind (dailies, tasks or habits) with check, undo, states and create. */
export function ItemListScreen({
  type,
  title,
  emptyTitle,
  emptyHint,
  emptyIcon,
  groupByCategory = false,
  counters = false,
  historyNotice,
}: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const banner = useRef<BannerViewHandle>(null);
  const flow = useCheckFlow({ type, bannerRef: banner });
  const items = useItems(type);
  const categories = useCategories();
  const remove = useDeleteItem();
  const reorderItems = useReorderItems(type);
  const reorderCategories = useReorderCategories();
  // Row being dragged: its cell has to be drawn above the ones around it
  const [dragging, setDragging] = useState<string | null>(null);
  // A category pill is held: the page must not scroll under the finger either
  const [pillDrag, setPillDrag] = useState(false);
  const checks = useFeedbackStore((state) => state.checks);
  const [filter, setFilter] = useState<string | null>(null);
  // The chapter card scrolls with the items; when it goes away, the pinned summary shows up
  const [showMini, setShowMini] = useState(false);
  const cardBottom = useRef(Infinity);
  const onCardLayout = useCallback((event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    cardBottom.current = y + height;
  }, []);
  // Loading or error: the list goes away and the card goes back to the top, so the pinned summary leaves too
  // (state adjustment during render, the recommended pattern instead of an effect)
  const [wasLoaded, setWasLoaded] = useState(items.isSuccess);
  if (wasLoaded !== items.isSuccess) {
    setWasLoaded(items.isSuccess);
    setShowMini(false);
  }
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setShowMini(event.nativeEvent.contentOffset.y > cardBottom.current);
  }, []);

  const queue = useOfflineStore((state) => state.queue);
  const live = useMemo(
    () =>
      sortItems(items.data ?? []).filter(
        (item) =>
          (!filter || item.categoryId === filter) &&
          // A done to-do is out of the list (RF-20); one still waiting for the network stays
          !(type === 'todo' && item.doneToday && !queue.some((q) => q.itemId === item.id)),
      ),
    [items.data, filter, type, queue],
  );
  // Checked rows leave from where they are, and only then the list takes its new order
  const list = useLeavingList(live);
  const visible = list.items;
  const pull = usePullToRefresh(items.refetch);

  const check = (item: Item): void => {
    list.leave(item.id);
    flow.handleCheck(item, () => {
      list.stay(item);
    });
  };

  const sections = useMemo(() => {
    // No section at all when empty, or the SectionList never shows the empty state
    if (!groupByCategory)
      return visible.length > 0 ? [{ key: 'all', title: '', data: visible }] : [];
    const byCategory = new Map<string, Item[]>();
    for (const item of visible)
      byCategory.set(item.categoryId, [...(byCategory.get(item.categoryId) ?? []), item]);
    const known = categories.data ?? [];
    // Sections follow the category order (the same as the pills): checking an item never swaps them
    const position = (id: string): number => {
      const index = known.findIndex((category: Category) => category.id === id);
      return index < 0 ? known.length : index;
    };
    return [...byCategory.entries()]
      .sort(([a], [b]) => position(a) - position(b))
      .map(([id, data]) => ({
        key: id,
        title: known[position(id)]?.name ?? t('todos.noCategory'),
        data,
      }));
  }, [visible, groupByCategory, categories.data, t]);

  /** A row was dropped on another place of its category: the whole list follows it. */
  const moveItem = (ids: string[], from: number, to: number): void => {
    reorderItems.mutate(
      applyPartOrder(
        (items.data ?? []).map((other) => other.id),
        moveEntry(ids, from, to),
      ),
      {
        onError: () => {
          toast.error(t('items.reorderFailed'));
        },
      },
    );
  };

  /** A category pill was dropped in a new place: the pills and the sections follow it. */
  const onReorderCategories = (ids: string[]): void => {
    reorderCategories.mutate(ids, {
      onError: () => {
        toast.error(t('items.reorderFailed'));
      },
    });
  };

  // The guided tour lights up the create button
  const fabTarget = useTourTarget(`fab-${type}`);

  const openItem = (item: Item): void => {
    router.push({ pathname: '/item/[id]', params: { id: item.id } });
  };

  /** What swiping a row to the right does: undo, complete, or nothing when it is locked for the day. */
  const swipeComplete = (item: Item, undoId: string | null | undefined) => {
    if (item.doneToday && undoId)
      return {
        complete: {
          label: t('items.swipeUndo'),
          onTrigger: () => {
            flow.handleUndo(item, undoId);
          },
        },
      };
    if (item.doneToday && item.type !== 'habit') return {};
    return {
      complete: {
        label: t('items.swipeComplete'),
        onTrigger: () => {
          check(item);
        },
      },
    };
  };

  const header = (
    <View style={[styles.header, !groupByCategory && styles.headerFlat]}>
      <View onLayout={onCardLayout}>
        <StoryProgressCard showCoins collapsible />
      </View>
      <View style={styles.headingRow}>
        <Text style={styles.heading} accessibilityRole="header">
          {title}
        </Text>
        {groupByCategory ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('todos.editCategories')}
            onPress={() => {
              router.push('/settings/categories');
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.editCategories, ledge(colors.brand.primary, pressed)]}
          >
            <IconPencil size={18} color={colors.text.secondary} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {groupByCategory && (categories.data?.length ?? 0) > 0 ? (
        <Pills
          scroll
          onReorder={onReorderCategories}
          onDragChange={setPillDrag}
          reorderHint={t('todos.reorderHint')}
          label={t('todos.filter')}
          value={filter ?? 'all'}
          onChange={(value) => {
            list.release();
            setFilter(value === 'all' ? null : value);
          }}
          options={[
            { value: 'all', label: t('todos.all') },
            ...(categories.data ?? []).map((category) => ({
              value: category.id,
              label: category.name,
              color: category.color,
            })),
          ]}
        />
      ) : null}

      {flow.error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {flow.error}
        </Text>
      ) : null}
    </View>
  );

  return (
    <TabScreen title={title} bannerRef={banner} debug={false}>
      {items.isPending ? (
        <>
          {header}
          <SkeletonList />
        </>
      ) : items.isError ? (
        <>
          {header}
          <ErrorState
            message={t('items.load')}
            retryLabel={t('items.retry')}
            retrying={items.isFetching}
            onRetry={() => {
              void items.refetch();
            }}
          />
        </>
      ) : (
        <SortProvider>
          <DraggingContext.Provider value={dragging}>
            <SectionList
              ListHeaderComponent={header}
              onScroll={onScroll}
              scrollEventThrottle={16}
              sections={sections}
              keyExtractor={(item) => item.id}
              renderSectionHeader={({ section }) =>
                section.title ? <Text style={styles.section}>{section.title}</Text> : null
              }
              renderItem={({ item, index, section }) => {
                // This session's check is the most recent (and covers the offline queue); the server's applies when the app reopens
                const undoId = lastUndoableCheck(checks, item.id) ?? item.lastCheckId;
                return (
                  <LeavingRow
                    leaving={list.isLeaving(item.id)}
                    onGone={() => {
                      list.gone(item.id);
                    }}
                  >
                    <HoldDrag
                      axis="y"
                      group={section.key}
                      index={index}
                      count={section.data.length}
                      gap={space[8]}
                      dragId={`item-${item.id}`}
                      onActiveChange={(active) => {
                        setDragging(active ? item.id : null);
                      }}
                      onMove={(to) => {
                        moveItem(
                          section.data.map((other) => other.id),
                          index,
                          to,
                        );
                      }}
                    >
                      <SwipeRow
                        {...swipeComplete(item, undoId)}
                        onEdit={() => {
                          openItem(item);
                        }}
                        onDelete={() => {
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
                        <ItemRow
                          item={item}
                          counters={counters}
                          onCheck={check}
                          onOpen={openItem}
                          {...(undoId
                            ? {
                                onUndo: (target: Item) => {
                                  flow.handleUndo(target, undoId);
                                },
                              }
                            : {})}
                        />
                      </SwipeRow>
                    </HoldDrag>
                  </LeavingRow>
                );
              }}
              ListEmptyComponent={
                <EmptyState
                  title={emptyTitle}
                  hint={emptyHint}
                  {...(emptyIcon ? { icon: emptyIcon } : {})}
                />
              }
              ListFooterComponent={
                historyNotice ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={historyNotice}
                    onPress={() => {
                      router.push('/history');
                    }}
                    style={styles.notice}
                  >
                    <Text style={styles.noticeText}>{historyNotice}</Text>
                  </Pressable>
                ) : undefined
              }
              refreshControl={
                <RefreshControl
                  refreshing={pull.refreshing}
                  onRefresh={pull.onRefresh}
                  tintColor={colors.brand.primaryLight}
                />
              }
              contentContainerStyle={styles.list}
              stickySectionHeadersEnabled={false}
              CellRendererComponent={DragCell}
              scrollEnabled={dragging === null && !pillDrag}
              showsVerticalScrollIndicator={false}
            />
          </DraggingContext.Provider>
        </SortProvider>
      )}

      {showMini ? (
        <View style={styles.mini} pointerEvents="none">
          <ProgressMiniBar />
        </View>
      ) : null}

      <ExpToast
        message={flow.toast}
        onHidden={() => {
          flow.setToast(null);
        }}
      />
      <Fab
        targetRef={fabTarget}
        label={t('items.newItem')}
        onPress={() => {
          router.push({ pathname: '/item/new', params: { type } });
        }}
      />
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  lifted: { zIndex: 30 },
  header: { gap: space[8], paddingBottom: space[8] },
  // lists without the category filter: same room under the heading as the filtered one
  headerFlat: { paddingBottom: space[12] },
  // flush with the banner: the screen has a 16 margin around it, the summary takes the full width
  mini: { position: 'absolute', top: 0, left: 0, right: 0 },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space[8],
  },
  heading: { color: colors.text.primary, fontSize: fontSize[20], fontWeight: '600' },
  editCategories: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { color: colors.status.danger, fontSize: fontSize[13] },
  section: {
    color: colors.text.secondary,
    fontSize: fontSize[13],
    fontWeight: '600',
    marginTop: space[4],
    marginBottom: space[8],
  },
  list: { paddingVertical: space[12], paddingBottom: 96, flexGrow: 1 },
  notice: { paddingVertical: space[16], paddingHorizontal: space[8] },
  noticeText: { color: colors.text.muted, fontSize: fontSize[12], textAlign: 'center' },
});
