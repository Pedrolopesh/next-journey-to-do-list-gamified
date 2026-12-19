/** Pure helpers of the drag-to-reorder lists (items and categories). */

/** How long the finger holds a row or a pill before it can be dragged. */
export const DRAG_HOLD_MS = 350;

/** Moves one entry from an index to another; the rest keep their order. */
export function moveEntry<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [entry] = next.splice(from, 1);
  if (entry === undefined) return next;
  next.splice(to, 0, entry);
  return next;
}

/** Sorts a list by an id order; ids it does not list go last, in their current order. */
export function sortByIds<T extends { id: string }>(
  list: readonly T[],
  ids: readonly string[],
): T[] {
  const rank = new Map(ids.map((id, index) => [id, index]));
  const end = ids.length;
  return [...list].sort((a, b) => (rank.get(a.id) ?? end) - (rank.get(b.id) ?? end));
}

/**
 * Order of a whole list after one part of it (a category) was reordered.
 *
 * The part's members keep the places they already held in the whole list; only the order among
 * them changes. Items of other categories, or hidden by a filter, do not move.
 */
export function applyPartOrder(all: readonly string[], partOrder: readonly string[]): string[] {
  const members = new Set(partOrder);
  const queue = [...partOrder];
  return all.map((id) => (members.has(id) ? (queue.shift() ?? id) : id));
}

/**
 * Place a dragged entry lands on, from the sizes of the entries along the drag axis.
 *
 * `translation` is how far the finger moved from where the entry started. The entry lands on the
 * one under its center, and never outside the list: dragging far past an end puts it at that end.
 */
export function dropIndex(sizes: readonly number[], from: number, translation: number): number {
  'worklet';
  const size = sizes[from];
  if (size === undefined || sizes.length === 0) return from;
  let start = 0;
  for (let i = 0; i < from; i++) start += sizes[i] ?? 0;
  const center = start + size / 2 + translation;
  let edge = 0;
  for (let i = 0; i < sizes.length; i++) {
    edge += sizes[i] ?? 0;
    if (center < edge) return i;
  }
  return sizes.length - 1;
}
