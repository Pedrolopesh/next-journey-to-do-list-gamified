import type { IntroPhase } from '@/features/entry/intro-store';

/** Number for a bundled file, string for a downloaded one. */
type Source = number | string | null;

/**
 * Before sign-in the entry video's footsteps play with it; in its last moments the app music takes
 * over (a crossfade), and nothing plays before the video starts. Signed in, the scenery track.
 */
export function pickSource(input: {
  signedOut: boolean;
  intro: IntroPhase;
  sceneSource: Source;
  steps: Source;
}): Source {
  if (!input.signedOut) return input.sceneSource;
  if (input.intro === 'waiting') return null;
  if (input.intro === 'playing') return input.steps;
  return input.sceneSource;
}
