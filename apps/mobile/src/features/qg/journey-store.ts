import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type JourneyState = {
  /** Chapter on display, per user and story (`journeyKey`). This device only; not sensitive data. */
  shownChapter: Record<string, number>;
  /** First use or a chapter behind the one on display: aligns to it. Never goes up by itself. */
  reconcile: (key: string, chapter: number) => void;
  /** The banner crossed the portal: starts showing the new chapter. */
  settle: (key: string, chapter: number) => void;
};

/** Each story has its own chapter, so each one remembers what it is showing. */
export function journeyKey(userId: string, storySlug: string): string {
  return `${userId}:${storySlug}`;
}

/**
 * Keeps which chapter the journey is showing. When a chapter is completed, the story gets ahead of this
 * value until the banner crosses the portal; closing the app before that keeps the crossing for later.
 */
export const useJourneyStore = create<JourneyState>()(
  persist(
    (set, get) => ({
      shownChapter: {},
      reconcile: (key, chapter) => {
        const current = get().shownChapter[key];
        if (current === undefined || current > chapter) {
          set((state) => ({ shownChapter: { ...state.shownChapter, [key]: chapter } }));
        }
      },
      settle: (key, chapter) => {
        set((state) => ({ shownChapter: { ...state.shownChapter, [key]: chapter } }));
      },
    }),
    {
      name: 'nextjourney.journey.v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ shownChapter: state.shownChapter }),
    },
  ),
);
