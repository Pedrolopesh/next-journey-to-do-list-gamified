import { Gesture } from 'react-native-gesture-handler';
import type { ReorderableListProps } from 'react-native-reorderable-list';

import { DRAG_HOLD_MS } from './reorder';

/**
 * Pan that only starts after the finger has held the row, so scrolling and swiping keep working.
 * The list types the prop with the new gesture API, but it runs the builder one, which is what
 * `Gesture.Pan()` makes; the cast only bridges the two type names.
 */
export function createDragGesture(): NonNullable<ReorderableListProps<unknown>['panGesture']> {
  return Gesture.Pan().activateAfterLongPress(DRAG_HOLD_MS) as unknown as NonNullable<
    ReorderableListProps<unknown>['panGesture']
  >;
}
