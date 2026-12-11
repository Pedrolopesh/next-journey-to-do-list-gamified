/** Number for a bundled file, string for a downloaded one. */
type Source = number | string | null;

/**
 * Before sign-in the entry video plays its own sound (the steps in the jungle) and no music may
 * play over it; once it ends, the app music fades in. Signed in, the scenery track as usual.
 */
export function pickSource(input: {
  signedOut: boolean;
  introEnded: boolean;
  sceneSource: Source;
}): Source {
  if (input.signedOut && !input.introEnded) return null;
  return input.sceneSource;
}
