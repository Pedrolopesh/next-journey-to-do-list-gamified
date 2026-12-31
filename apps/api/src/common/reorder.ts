/**
 * Final order of a list after a reorder request.
 *
 * The requested ids come first, in the order the client sent. Rows the client did not list (created on
 * another device while it was dragging, for example) keep their current relative order after them, so a
 * reorder never loses or duplicates a row.
 */
export function mergeOrder(current: readonly string[], requested: readonly string[]): string[] {
  const known = new Set(current);
  const first = requested.filter((id) => known.has(id));
  const placed = new Set(first);
  return [...first, ...current.filter((id) => !placed.has(id))];
}
