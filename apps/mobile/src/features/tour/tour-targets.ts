import { useCallback, useEffect } from 'react';

/** Anything on screen that can tell where it is (a View ref). */
export type Measurable = {
  measureInWindow: (
    callback: (x: number, y: number, width: number, height: number) => void,
  ) => void;
};

// The screens say where their elements are, and the tour overlay (above the tabs) looks them up
const targets = new Map<string, Measurable>();
const reveals = new Map<string, () => void>();

export const getTourTarget = (id: string): Measurable | undefined => targets.get(id);

/** Brings the target into view (scrolls its screen), when the screen knows how. */
export const revealTourTarget = (id: string): void => {
  reveals.get(id)?.();
};

export function setTourTarget(id: string, node: Measurable | null): void {
  if (node) targets.set(id, node);
  else targets.delete(id);
}

/** Ref to put on the element the tour lights up as `id`. */
export function useTourTarget(id: string): (node: Measurable | null) => void {
  return useCallback(
    (node: Measurable | null) => {
      setTourTarget(id, node);
    },
    [id],
  );
}

/** How a screen scrolls to a target that may be out of view. `reveal` must be stable. */
export function useTourReveal(id: string, reveal: () => void): void {
  useEffect(() => {
    reveals.set(id, reveal);
    return () => {
      reveals.delete(id);
    };
  }, [id, reveal]);
}
