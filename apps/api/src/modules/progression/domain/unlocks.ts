/** What an unlock is (clothes, accessories, patches, modifiers, stories). */
export type UnlockKind = 'outfit' | 'accessory' | 'patch' | 'modifier' | 'story';

/** What can give an item. A purchase with coins comes later, with the market. */
export type UnlockTrigger =
  { type: 'achievement'; slug: string } | { type: 'story_completed'; story: string };

export type UnlockItem = { key: string; kind: UnlockKind };
export type UnlockRule = { trigger: UnlockTrigger; item: UnlockItem };

/**
 * Items given by an achievement or by finishing a story (a rare item after a hard achievement, a
 * modifier after the first story). Empty for now: there are no visual unlocks yet.
 */
export const UNLOCK_RULES: UnlockRule[] = [];

/** The items a trigger gives. */
export function unlocksFor(trigger: UnlockTrigger): UnlockItem[] {
  return UNLOCK_RULES.filter(
    (rule) =>
      rule.trigger.type === trigger.type &&
      ('slug' in rule.trigger && 'slug' in trigger
        ? rule.trigger.slug === trigger.slug
        : 'story' in rule.trigger && 'story' in trigger && rule.trigger.story === trigger.story),
  ).map((rule) => rule.item);
}
