import { create } from 'zustand';

/**
 * waiting: the video has not started yet; playing: it is on screen with its footsteps; outro: its
 * last moments, while the app music fades in; ended: it ended, failed or was skipped.
 */
export type IntroPhase = 'waiting' | 'playing' | 'outro' | 'ended';

type IntroState = {
  phase: IntroPhase;
  /** True once the still and the buttons take over. */
  ended: boolean;
  start: () => void;
  beginOutro: () => void;
  finish: () => void;
};

/**
 * Shared by the art (full screen on the phone, left side on the desktop), the entry column and the
 * music, so the buttons and the sound follow the video wherever it plays. It plays once per launch.
 */
export const useIntroStore = create<IntroState>((set, get) => ({
  phase: 'waiting',
  ended: false,
  start: () => {
    if (get().phase === 'waiting') set({ phase: 'playing' });
  },
  beginOutro: () => {
    if (get().phase === 'playing') set({ phase: 'outro' });
  },
  finish: () => {
    set({ phase: 'ended', ended: true });
  },
}));
