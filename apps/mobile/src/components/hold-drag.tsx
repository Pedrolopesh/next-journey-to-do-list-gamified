import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { DRAG_HOLD_MS, dropIndex } from '@/features/items/reorder';

/** What every entry of the lists on a screen shares while one of them is being dragged. */
type SortState = {
  /** Group of the entry being dragged ('' when none). */
  group: SharedValue<string>;
  from: SharedValue<number>;
  /** Place the dragged entry is over right now. */
  to: SharedValue<number>;
  /** Size of each entry along the axis, with the gap after it, by "group:index". */
  sizes: SharedValue<Record<string, number>>;
};

const SortContext = createContext<SortState | null>(null);

/** Lets the entries of the lists below tell each other who is being dragged and where it is. */
export function SortProvider({ children }: { children: ReactNode }) {
  const group = useSharedValue('');
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const sizes = useSharedValue<Record<string, number>>({});
  const value = useMemo(() => ({ group, from, to, sizes }), [group, from, to, sizes]);
  return <SortContext.Provider value={value}>{children}</SortContext.Provider>;
}

const SETTLE_MS = 140;
// The data may not change after a drop (the list sorts by other rules too): let go of the entries then
const GIVE_UP_MS = 500;

type Props = {
  children: ReactNode;
  /** Entries of one group swap places with each other (a category's rows, the filters, ...). */
  group: string;
  /** Place of this entry in its group, and how many the group has. */
  index: number;
  count: number;
  /** Direction the entries move: rows go along y, pills along x. */
  axis: 'x' | 'y';
  /** Space the list leaves after each entry, which a neighbour also moves by. */
  gap?: number;
  /** The entry was dropped on another place of its group. */
  onMove: (to: number) => void;
  /** The entry was picked up (true) or put down (false). */
  onActiveChange?: (active: boolean) => void;
  enabled?: boolean;
  /** Identifies the entry in tests. */
  dragId?: string;
};

/**
 * Lets an entry of a list be picked up by holding it and dragged along one axis. It follows the
 * finger, the others make room as it passes them, and it settles on the place it is dropped.
 *
 * The pan starts only after the finger has stayed still for a moment, so scrolling the list and
 * swiping a row (which move straight away) keep working.
 */
export function HoldDrag({
  children,
  group,
  index,
  count,
  axis,
  gap = 0,
  onMove,
  onActiveChange,
  enabled = true,
}: Props) {
  const sort = useContext(SortContext);
  const offset = useSharedValue(0);
  const shift = useSharedValue(0);
  const active = useSharedValue(false);
  const settling = useSharedValue(false);
  const pending = useRef(false);
  const giveUp = useRef<ReturnType<typeof setTimeout> | null>(null);
  const along = useRef(0);

  const handlers = useRef({ onMove, onActiveChange });
  useEffect(() => {
    handlers.current = { onMove, onActiveChange };
  });

  /** How far a neighbour has to move for the dragged entry to fit where it is now. */
  const target = useDerivedValue(() => {
    if (!sort || active.get() || sort.group.get() !== group) return 0;
    const from = sort.from.get();
    const to = sort.to.get();
    if (from < 0 || index === from) return 0;
    const moved = sort.sizes.get()[`${group}:${from}`] ?? 0;
    if (from < to && index > from && index <= to) return -moved;
    if (from > to && index >= to && index < from) return moved;
    return 0;
  });
  useAnimatedReaction(
    () => target.get(),
    (current, previous) => {
      if (current !== previous) shift.set(withTiming(current, { duration: SETTLE_MS }));
    },
  );

  const finishRef = useRef<() => void>(() => undefined);
  const finish = useCallback(() => {
    pending.current = false;
    if (giveUp.current) clearTimeout(giveUp.current);
    giveUp.current = null;
    if (!sort) return;
    offset.set(0);
    active.set(false);
    settling.set(false);
    sort.group.set('');
    sort.from.set(-1);
    sort.to.set(-1);
    handlers.current.onActiveChange?.(false);
  }, [sort, offset, active, settling]);

  useEffect(() => {
    finishRef.current = finish;
  });

  // The list was rebuilt in the new order: every entry is already in its place, so it stops
  // being offset at once (sliding it back would show it moving twice)
  useLayoutEffect(() => {
    cancelAnimation(shift);
    shift.set(0);
    if (pending.current) {
      cancelAnimation(offset);
      offset.set(0);
      active.set(false);
    }
  }, [index, shift, offset, active]);
  useEffect(() => {
    if (pending.current) finish();
  }, [index, finish]);

  // Gone while held or dropped (a refetch removed it, the screen closed): free the shared state
  useEffect(
    () => () => {
      if (giveUp.current) clearTimeout(giveUp.current);
      if (pending.current || active.get()) finishRef.current();
    },
    [active],
  );

  const picked = useCallback(() => {
    handlers.current.onActiveChange?.(true);
  }, []);
  const dropped = useCallback(
    (to: number) => {
      if (to === index) {
        finish();
        return;
      }
      pending.current = true;
      handlers.current.onMove(to);
      giveUp.current = setTimeout(() => {
        if (pending.current) finish();
      }, GIVE_UP_MS);
    },
    [index, finish],
  );

  const gesture = usePanGesture({
    enabled,
    activateAfterLongPress: DRAG_HOLD_MS,
    onActivate: () => {
      'worklet';
      if (!sort) return;
      offset.set(0);
      active.set(true);
      sort.group.set(group);
      sort.from.set(index);
      sort.to.set(index);
      scheduleOnRN(picked);
    },
    onUpdate: (event) => {
      'worklet';
      if (!sort || !active.get()) return;
      const translation = axis === 'x' ? event.translationX : event.translationY;
      offset.set(translation);
      const all = sort.sizes.get();
      const sizes: number[] = [];
      for (let i = 0; i < count; i++) sizes.push(all[`${group}:${i}`] ?? 0);
      sort.to.set(dropIndex(sizes, index, translation));
    },
    onDeactivate: () => {
      'worklet';
      if (!sort || !active.get()) return;
      const to = sort.to.get();
      const all = sort.sizes.get();
      // Where the entry ends up: past the entries it jumped over
      let end = 0;
      if (to > index) for (let i = index + 1; i <= to; i++) end += all[`${group}:${i}`] ?? 0;
      else for (let i = to; i < index; i++) end -= all[`${group}:${i}`] ?? 0;
      settling.set(true);
      offset.set(
        withTiming(end, { duration: SETTLE_MS }, () => {
          scheduleOnRN(dropped, to);
        }),
      );
    },
    onFinalize: () => {
      'worklet';
      // The gesture was cancelled while holding (not released): put everything back
      if (!sort || !active.get() || settling.get()) return;
      scheduleOnRN(finish);
    },
  });

  const style = useAnimatedStyle(() => {
    const move = active.get() ? offset.get() : shift.get();
    return {
      transform: [axis === 'x' ? { translateX: move } : { translateY: move }],
      zIndex: active.get() ? 20 : 0,
      opacity: active.get() ? 0.92 : 1,
    };
  });

  const report = useCallback(() => {
    if (!sort) return;
    const key = `${group}:${index}`;
    const value = along.current;
    sort.sizes.modify((all) => {
      'worklet';
      all[key] = value;
      return all;
    });
  }, [sort, group, index]);
  // The size belongs to a place, and the places change when the order does
  useEffect(report, [report]);
  const measured = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    along.current = (axis === 'x' ? width : height) + gap;
    report();
  };

  return (
    <GestureDetector gesture={gesture} touchAction={axis === 'x' ? 'pan-x' : 'pan-y'}>
      <Animated.View style={style} onLayout={measured}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
