import { create } from 'zustand';

type IntroState = {
  /** True once the entry video ended, failed or was skipped: the still and the buttons take over. */
  ended: boolean;
  finish: () => void;
};

/**
 * Shared by the art (full screen on the phone, left side on the desktop) and the entry column, so
 * the buttons wait for the video wherever it plays. It plays once per launch of the app.
 */
export const useIntroStore = create<IntroState>((set) => ({
  ended: false,
  finish: () => {
    set({ ended: true });
  },
}));
