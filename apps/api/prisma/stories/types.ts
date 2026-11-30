/** A passage that changes with the character class of the reader. */
export type ClassScene = Record<'mage' | 'knight' | 'necromancer' | 'slime', string>;

/** One part of a story, as written by its author. Plain data: the lab reads these files too. */
export type StoryPart = {
  title: string;
  /** A paragraph is text, or a passage that changes with the character class of the reader. */
  paragraphs: readonly (string | ClassScene)[];
};
