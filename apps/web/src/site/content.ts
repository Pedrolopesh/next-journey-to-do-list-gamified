import { type InsigniaName, INSIGNIAS } from '@nextjourney/insignias';

import { PIXEL_ART, type PixelArtName } from '../../../mobile/src/components/pixel-art-data';
import ptBR from '../../../mobile/src/i18n/pt-BR.json';

/**
 * Texts and lists of the presentation page. What the app already says comes from the app's own
 * translation file, so both keep telling the same thing.
 */
export type Story = { slug: keyof typeof ptBR.story.tagline; name: string; color: string };

/** One story per journey scenery, with the colors of the app. */
export const STORIES: Story[] = [
  { slug: 'beach', name: 'Praia', color: '#0ea5e9' },
  { slug: 'rooftop', name: 'Cidade', color: '#6366f1' },
  { slug: 'zombie', name: 'Apocalipse zumbi', color: '#84cc16' },
  { slug: 'castle', name: 'Castelo', color: '#dc2626' },
  { slug: 'paradise', name: 'Floresta', color: '#16a34a' },
  { slug: 'hell', name: 'Inferno', color: '#f97316' },
];

export const taglineOf = (story: Story): string => ptBR.story.tagline[story.slug];

type Card = { art: PixelArtName; title: string; text: string };

const types = ptBR.tutorial.slide1.types;

export const ITEM_TYPES: Card[] = [
  { art: 'dailies', title: types.daily.name, text: types.daily.text },
  { art: 'tasks', title: types.todo.name, text: types.todo.text },
  { art: 'streak', title: types.habit.name, text: types.habit.text },
];

export const REWARDS: Card[] = [
  {
    art: 'check',
    title: 'EXP',
    text: 'Cada item que você marca rende EXP, conforme a dificuldade. O EXP conquistado nunca volta.',
  },
  {
    art: 'coin',
    title: 'Moedas',
    text: 'Concluir rende moedas, e subir de nível dá um bônus. Desmarcar custa algumas.',
  },
  {
    art: 'story',
    title: 'Capítulos',
    text: 'Cada história tem a própria barra. Quando ela enche, o cenário muda e o próximo capítulo abre.',
  },
  {
    art: 'trophy',
    title: 'Conquistas',
    text: 'Sequências, marcas e algumas surpresas escondidas viram insígnias na sua coleção.',
  },
];

/** A few badges to show next to the achievements. */
export const BADGES: InsigniaName[] = (Object.keys(INSIGNIAS) as InsigniaName[]).slice(0, 8);

/** Pixel icons that float over the footer. */
export const LOOT: PixelArtName[] = ['chest', 'coin', 'trophy', 'bolt', 'sprout', 'calendar'];

export const art = (name: PixelArtName): readonly string[] => PIXEL_ART[name];
