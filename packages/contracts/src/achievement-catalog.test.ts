import { describe, expect, it } from 'vitest';

import { ACHIEVEMENT_CATALOG, ACHIEVEMENT_TRAILS } from './achievement-catalog';
import { achievementSchema, appEventSchema } from './achievements';

describe('achievement catalog', () => {
  it('has 70 achievements with unique slugs', () => {
    const slugs = ACHIEVEMENT_CATALOG.map((a) => a.slug);
    expect(slugs).toHaveLength(70);
    expect(new Set(slugs).size).toBe(70);
  });

  it('every achievement points to an existing track and has text', () => {
    const trails = new Set(ACHIEVEMENT_TRAILS.map((t) => t.id));
    for (const a of ACHIEVEMENT_CATALOG) {
      expect(trails.has(a.trail), a.slug).toBe(true);
      expect(a.name.length, a.slug).toBeGreaterThan(0);
      expect(a.description.length, a.slug).toBeGreaterThan(0);
    }
  });

  it('the Maratonista is Gold on the consistency track', () => {
    const marathon = ACHIEVEMENT_CATALOG.find((a) => a.slug === 'maratonista');
    expect(marathon?.tier).toBe(3);
    expect(marathon?.trail).toBe('constancia');
  });

  it('the surprise achievements exist and the list has no item reward', () => {
    expect(ACHIEVEMENT_CATALOG.some((a) => 'secret' in a)).toBe(true);
    expect(Object.keys(ACHIEVEMENT_CATALOG[0] ?? {})).not.toContain('rewardKey');
  });
});

describe('achievements contract', () => {
  const base = {
    slug: 'a',
    name: 'A',
    description: null,
    trail: 'inicio',
    tier: 2,
    glyph: 'pegada',
    secret: true,
    unlocked: false,
    unlockedAt: null,
    pending: false,
    progress: null,
  };

  it('accepts a locked surprise with no description', () => {
    expect(achievementSchema.safeParse(base).success).toBe(true);
  });

  it('rejects a class outside 1 to 4', () => {
    expect(achievementSchema.safeParse({ ...base, tier: 5 }).success).toBe(false);
  });

  it('the app event only accepts types from the list', () => {
    expect(appEventSchema.safeParse({ type: 'reminder_enabled' }).success).toBe(true);
    expect(appEventSchema.safeParse({ type: 'unlock_everything' }).success).toBe(false);
  });
});
