import { create } from 'zustand';

export type ConfettiBurst = { id: number; x: number; y: number };

type ConfettiState = {
  bursts: ConfettiBurst[];
  /** Mounted hosts; without one (Storybook, tests) each check draws its own confetti. */
  hosts: number;
  burstAt: (x: number, y: number) => void;
  done: (id: number) => void;
  attach: () => () => void;
};

let nextId = 1;

/**
 * Confetti bursts drawn above every screen, at a point of the window. A check that leaves its list
 * right after the press would take its own confetti with it, so the bursts live here instead.
 */
export const useConfettiStore = create<ConfettiState>((set) => ({
  bursts: [],
  hosts: 0,
  burstAt: (x, y) => {
    set((state) => ({ bursts: [...state.bursts, { id: nextId++, x, y }].slice(-6) }));
  },
  done: (id) => {
    set((state) => ({ bursts: state.bursts.filter((burst) => burst.id !== id) }));
  },
  attach: () => {
    set((state) => ({ hosts: state.hosts + 1 }));
    return () => {
      set((state) => ({ hosts: state.hosts - 1 }));
    };
  },
}));
