import type { ReactNode } from 'react';
import { useReorderableDrag } from 'react-native-reorderable-list';

type Props = {
  /** Gets the function that starts the drag; call it when the finger has held the row long enough. */
  children: (startDrag: () => void) => ReactNode;
};

/** Gives a row of a draggable list the function that picks it up (the hook only works inside a row). */
export function DragSource({ children }: Props) {
  const startDrag = useReorderableDrag();
  return <>{children(startDrag)}</>;
}
