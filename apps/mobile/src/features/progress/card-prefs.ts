import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type CardPrefs = {
  /** The progress card of the lists shows only its compact row. */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
};

/**
 * Whether the progress card of the Dailies, Todos and Habits lists is minimized. It stays on this
 * device only: it is a display preference and does not change progression.
 */
export const useProgressCardPrefs = create<CardPrefs>()(
  persist(
    (set) => ({
      collapsed: false,
      setCollapsed: (collapsed) => {
        set({ collapsed });
      },
    }),
    {
      name: 'nextjourney.progress-card.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ collapsed: state.collapsed }),
      merge: (persisted, current) => ({
        ...current,
        collapsed: (persisted as Partial<CardPrefs> | undefined)?.collapsed === true,
      }),
    },
  ),
);
