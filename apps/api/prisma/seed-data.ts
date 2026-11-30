import { ACHIEVEMENT_CATALOG } from '@nextjourney/contracts';

import { classParagraphs } from '../src/modules/stories/class-scene.js';
import { BEACH_PARTS } from './stories/beach.js';
import { CASTLE_PARTS } from './stories/castle.js';
import { HELL_PARTS } from './stories/hell.js';
import { PARADISE_PARTS } from './stories/paradise.js';
import { ROOFTOP_PARTS } from './stories/rooftop.js';
import type { StoryPart } from './stories/types.js';
import { ZOMBIE_PARTS } from './stories/zombie.js';

/** Closes the last released chapter: every story goes on after it. */
export const TO_BE_CONTINUED = 'Continua...';

/** The released parts of a story, as the chapters of the app. */
function releasedChapters(parts: readonly StoryPart[]) {
  return parts.map((part, index) => {
    const paragraphs = part.paragraphs.flatMap((paragraph) =>
      typeof paragraph === 'string' ? [paragraph] : classParagraphs(paragraph),
    );
    if (index === parts.length - 1) paragraphs.push(TO_BE_CONTINUED);
    return [part.title, paragraphs.join('\n\n')] as const;
  });
}

/**
 * Versioned story content: one per banner scene (slug = scene id), 5 chapters each. A full EXP bar
 * completes a chapter of the active story. The texts are in `stories/<slug>.ts`, imported from the
 * author's documents; only the released parts are in the repository. No content typed straight into
 * the production database.
 */
export const STORIES = [
  {
    slug: 'beach',
    name: 'Praia',
    themeColor: '#0ea5e9',
    description: 'Quatro amigos, um fim de semana na praia e um sábado que insiste em se repetir.',
    chapters: releasedChapters(BEACH_PARTS),
  },
  {
    slug: 'rooftop',
    name: 'Cidade',
    themeColor: '#6366f1',
    description:
      'São Paulo, 2140: uma entrega no prazo, um herdeiro que vira pedra e uma guerra por um fio.',
    chapters: releasedChapters(ROOFTOP_PARTS),
  },
  {
    slug: 'zombie',
    name: 'Apocalipse zumbi',
    themeColor: '#84cc16',
    description: 'Uma bióloga, um menino mordido que não virou e uma base cercada no sertão.',
    chapters: releasedChapters(ZOMBIE_PARTS),
  },
  {
    slug: 'castle',
    name: 'Castelo',
    themeColor: '#dc2626',
    description:
      'Cem anos depois de morrer, você acorda num baú. E a história diz que você traiu o reino.',
    chapters: releasedChapters(CASTLE_PARTS),
  },
  {
    slug: 'paradise',
    name: 'Floresta',
    themeColor: '#16a34a',
    description: 'Uma borboleta que não molha, espíritos na mata e trinta dias para salvar o vale.',
    chapters: releasedChapters(PARADISE_PARTS),
  },
  {
    slug: 'hell',
    name: 'Inferno',
    themeColor: '#f97316',
    description: 'Um ex-exorcista acorda no fundo do inferno e tem três noites para subir.',
    chapters: releasedChapters(HELL_PARTS),
  },
] as const;

export const ACHIEVEMENTS = ACHIEVEMENT_CATALOG.map((achievement, position) => ({
  slug: achievement.slug,
  name: achievement.name,
  description: achievement.description,
  trail: achievement.trail,
  tier: achievement.tier,
  glyph: achievement.glyph,
  secret: 'secret' in achievement,
  position,
}));
