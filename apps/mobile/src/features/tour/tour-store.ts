import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type TourState = {
  /** Account that already did the tour on this device; another account sees it once too. */
  doneFor: string | null;
  /** The person asked to see it again (Settings). */
  replaying: boolean;
  complete: (userId: string) => void;
  replay: () => void;
};

/** The guided tour that follows the intro: shown once per account, and again on request. */
export const useTourStore = create<TourState>()(
  persist(
    (set) => ({
      doneFor: null,
      replaying: false,
      complete: (userId) => {
        set({ doneFor: userId, replaying: false });
      },
      replay: () => {
        set({ replaying: true });
      },
    }),
    {
      name: 'nextjourney.tour.v1',
      storage: createJSONStorage(() => AsyncStorage),
      // Only what has to outlive the app: a pending replay does not
      partialize: (state) => ({ doneFor: state.doneFor }),
    },
  ),
);

/** Whether the tour should be on screen for this account. */
export const shouldShowTour = (state: TourState, userId: string): boolean =>
  state.replaying || state.doneFor !== userId;
