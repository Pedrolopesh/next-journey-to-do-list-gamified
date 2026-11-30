import type { Item } from '@nextjourney/contracts';

/** The item as it shows right after a check, before the API answers. */
export function markChecked(item: Item): Item {
  return {
    ...item,
    doneToday: true,
    checksToday: item.checksToday + 1,
    checksThisWeek: item.checksThisWeek + 1,
  };
}
