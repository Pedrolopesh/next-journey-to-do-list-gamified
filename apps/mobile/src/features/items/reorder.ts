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

/** One row of a list that mixes section headers and items. */
export type Row<T> =
  | { kind: 'header'; key: string; section: string; title: string }
  | { kind: 'item'; key: string; section: string; item: T };

/**
 * Where an item dropped at `to` really lands: inside its own section. Dragging past a header or into
 * another category leaves it at the edge of the section it came from.
 */
export function clampToSection<T>(rows: readonly Row<T>[], from: number, to: number): number {
  const section = rows[from]?.section;
  const own = rows
    .map((row, index) => (row.kind === 'item' && row.section === section ? index : -1))
    .filter((index) => index >= 0);
  const first = own[0];
  const last = own[own.length - 1];
  if (first === undefined || last === undefined) return from;
  return Math.min(Math.max(to, first), last);
}
