import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import { type LayoutChangeEvent, StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { DRAG_HOLD_MS } from '@/features/items/reorder';

type Props = {
  children: ReactNode;
  /** Direction the entry moves: rows go along y, pills along x. */
  axis: 'x' | 'y';
  /** The finger let go after dragging: how far the entry moved along the axis. */
  onDrop: (translation: number) => void;
  /** The entry was picked up (true) or put down (false). */
  onActiveChange?: (active: boolean) => void;
  /** Size of the entry along the axis, so the list can tell where it lands. */
  onSize?: (size: number) => void;
  /** Identifies the entry in tests. */
  dragId?: string;
};

/**
 * Lets an entry of a list be picked up by holding it and dragged along one axis. It follows the
 * finger and rises above its neighbours; where it lands is up to the list (`onDrop`).
 *
 * The pan starts only after the finger has stayed still for a moment, so scrolling the list and
 * swiping a row (which move straight away) keep working.
 */
export function HoldDrag({ children, axis, onDrop, onActiveChange, onSize }: Props) {
  const offset = useSharedValue(0);
  const active = useSharedValue(false);

  // The latest callbacks, without rebuilding the gesture on every render
  const handlers = useRef({ onDrop, onActiveChange });
  useEffect(() => {
    handlers.current = { onDrop, onActiveChange };
  });
  const drop = useCallback((translation: number) => {
    handlers.current.onDrop(translation);
  }, []);
  const change = useCallback((value: boolean) => {
    handlers.current.onActiveChange?.(value);
  }, []);

  const gesture = usePanGesture({
    activateAfterLongPress: DRAG_HOLD_MS,
    onActivate: () => {
      'worklet';
      active.set(true);
      scheduleOnRN(change, true);
    },
    onUpdate: (event) => {
      'worklet';
      offset.set(axis === 'x' ? event.translationX : event.translationY);
    },
    onDeactivate: (event) => {
      'worklet';
      scheduleOnRN(drop, axis === 'x' ? event.translationX : event.translationY);
    },
    onFinalize: () => {
      'worklet';
      if (!active.get()) return;
      active.set(false);
      // The list has already put the entry in its new place: it appears there, not sliding back
      offset.set(withTiming(0, { duration: 0 }));
      scheduleOnRN(change, false);
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [axis === 'x' ? { translateX: offset.get() } : { translateY: offset.get() }],
    zIndex: active.get() ? 20 : 0,
    opacity: active.get() ? 0.9 : 1,
  }));

  return (
    <GestureDetector gesture={gesture} touchAction={axis === 'x' ? 'pan-x' : 'pan-y'}>
      <Animated.View
        style={[styles.entry, style]}
        onLayout={(event: LayoutChangeEvent) => {
          const { width, height } = event.nativeEvent.layout;
          onSize?.(axis === 'x' ? width : height);
        }}
      >
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // Above its neighbours while it moves; the shadow tells it is lifted
  entry: { elevation: 0 },
});
