type PlayerJourneyState = {
  /** EXP inside the bar shown to the person: the chapter of the active story. */
  expInLevel: number;
  expForNextLevel: number;
  /** Chapter of the active story. Completed: the character stays at the end of the scenery, with no portal. */
  story: { chapter: number; completed: boolean };
};

/** How much of the current chapter was covered (0 to 1), by EXP. The server decides the EXP; here it is only read. */
export function barProgress(player: PlayerJourneyState): number {
  if (player.story.completed) return 1;
  if (player.expForNextLevel <= 0) return 0;
  return Math.min(1, Math.max(0, player.expInLevel / player.expForNextLevel));
}

/**
 * What the journey shows. `shownChapter` is the chapter on display for the active story: if the story already
 * moved on and the banner has not crossed the portal yet, the character heads to the portal (progress 1).
 * With the story complete there is no portal.
 */
export function journeyView(
  player: PlayerJourneyState,
  shownChapter: number | undefined,
): { progress: number; portalPending: boolean } {
  const { chapter, completed } = player.story;
  if (!completed && shownChapter !== undefined && chapter > shownChapter) {
    return { progress: 1, portalPending: true };
  }
  return { progress: barProgress(player), portalPending: false };
}
