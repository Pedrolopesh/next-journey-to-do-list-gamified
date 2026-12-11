/** Number for a bundled file, string for a downloaded one. */
type Source = number | string | null;

/**
 * Before sign-in the entry video plays its own sound and nothing else may play over it; once it
 * ends, its jungle ambience loops. Signed in (or still restoring), the scenery track wins.
 */
export function pickSource(input: {
  signedOut: boolean;
  introEnded: boolean;
  sceneSource: Source;
  entry: Source;
}): Source {
  if (!input.signedOut) return input.sceneSource;
  return input.introEnded ? input.entry : null;
}
