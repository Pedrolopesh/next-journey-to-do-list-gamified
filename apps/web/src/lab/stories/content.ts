import { BEACH_PARTS } from '../../../../api/prisma/stories/beach';
import { CASTLE_PARTS } from '../../../../api/prisma/stories/castle';
import { HELL_PARTS } from '../../../../api/prisma/stories/hell';
import { PARADISE_PARTS } from '../../../../api/prisma/stories/paradise';
import { ROOFTOP_PARTS } from '../../../../api/prisma/stories/rooftop';
import type { StoryPart as SourcePart } from '../../../../api/prisma/stories/types';
import { ZOMBIE_PARTS } from '../../../../api/prisma/stories/zombie';

/**
 * Stories shown in the lab, one per journey scenery, read from the same files as the API seed: part N
 * happens on level N of the scenery.
 */
export type StoryPart = {
  /** Visible in the app while the part is still locked: it must tease without giving anything away. */
  title: string;
  text: string;
};

export type StoryScript = {
  /** Same id as the scenery. */
  slug: string;
  name: string;
  parts: StoryPart[];
};

const CLASS_NAMES: Record<string, string> = {
  mage: 'Mago',
  knight: 'Cavaleiro',
  necromancer: 'Necromante',
  slime: 'Slime',
};

/** The app shows one version of a class scene; the lab shows all of them, each one named. */
function readable(paragraph: SourcePart['paragraphs'][number]): string[] {
  if (typeof paragraph === 'string') return [paragraph];
  return Object.entries(paragraph).map(([key, text]) => `[${CLASS_NAMES[key] ?? key}] ${text}`);
}

function script(slug: string, name: string, parts: readonly SourcePart[]): StoryScript {
  return {
    slug,
    name,
    parts: parts.map((part) => ({
      title: part.title,
      text: part.paragraphs.flatMap(readable).join('\n\n'),
    })),
  };
}

export const STORY_SCRIPTS: StoryScript[] = [
  script('beach', 'Praia', BEACH_PARTS),
  script('rooftop', 'Cidade', ROOFTOP_PARTS),
  script('zombie', 'Apocalipse zumbi', ZOMBIE_PARTS),
  script('castle', 'Castelo', CASTLE_PARTS),
  script('paradise', 'Floresta', PARADISE_PARTS),
  script('hell', 'Inferno', HELL_PARTS),
];
