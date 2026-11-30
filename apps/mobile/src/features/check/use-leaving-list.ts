import type { Item } from '@nextjourney/contracts';
import { useCallback, useEffect, useState } from 'react';

import { markChecked } from './mark-checked';

/** Releases the list anyway if a row never reports the end of its exit (scrolled out of sight). */
export const HOLD_LIMIT_MS = 2000;

type Held = { items: Item[]; leaving: string[] };

const settle = (held: Held, id: string, items: Item[]): Held | null => {
  const leaving = held.leaving.filter((other) => other !== id);
  return leaving.length > 0 ? { items, leaving } : null;
};

/**
 * Keeps the list still while checked rows leave it: until the last exit ends, what is on screen does
 * not follow the new order (or the refetch), so no row jumps from its place.
 */
export function useLeavingList(live: Item[]) {
  const [held, setHeld] = useState<Held | null>(null);

  /** The row shows as done where it is and starts to leave. */
  const leave = useCallback(
    (id: string) => {
      setHeld((current) => ({
        items: (current?.items ?? live).map((item) => (item.id === id ? markChecked(item) : item)),
        leaving: [...(current?.leaving ?? []), id],
      }));
    },
    [live],
  );

  /** The exit ended: the row is out, and with the last one the list follows the data again. */
  const gone = useCallback((id: string) => {
    setHeld(
      (current) =>
        current &&
        settle(
          current,
          id,
          current.items.filter((item) => item.id !== id),
        ),
    );
  }, []);

  /** The check was refused: the row stays, as it was before. */
  const stay = useCallback((original: Item) => {
    setHeld(
      (current) =>
        current &&
        settle(
          current,
          original.id,
          current.items.map((item) => (item.id === original.id ? original : item)),
        ),
    );
  }, []);

  const release = useCallback(() => {
    setHeld(null);
  }, []);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(release, HOLD_LIMIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [held, release]);

  return {
    items: held?.items ?? live,
    isLeaving: (id: string): boolean => held?.leaving.includes(id) ?? false,
    leave,
    gone,
    stay,
    release,
  };
}
