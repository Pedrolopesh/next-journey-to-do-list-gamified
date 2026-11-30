import { describe, expect, it } from 'vitest';

import { barProgress, journeyView } from './journey-progress';

const player = (chapter: number, expInLevel: number, completed = false) => ({
  expInLevel,
  expForNextLevel: 50,
  story: { chapter, completed },
});

describe('barProgress', () => {
  it('follows the EXP within the chapter', () => {
    expect(barProgress(player(1, 0))).toBe(0);
    expect(barProgress(player(1, 25))).toBe(0.5);
  });

  it('clamps between 0 and 1', () => {
    expect(barProgress(player(1, 80))).toBe(1);
    expect(barProgress({ ...player(1, 5), expForNextLevel: 0 })).toBe(0);
  });
});

describe('journeyView', () => {
  it('without a displayed chapter, or equal to the current one, uses the EXP', () => {
    expect(journeyView(player(2, 10), undefined)).toEqual({ progress: 0.2, portalPending: false });
    expect(journeyView(player(2, 10), 2)).toEqual({ progress: 0.2, portalPending: false });
  });

  it('chapter completed and not crossed yet: heads to the portal', () => {
    expect(journeyView(player(3, 5), 2)).toEqual({ progress: 1, portalPending: true });
  });

  it('displayed chapter ahead of the current one does not trap at the portal', () => {
    expect(journeyView(player(2, 10), 3)).toEqual({ progress: 0.2, portalPending: false });
  });

  it('completed story: stays at the end of the scenery, with no portal', () => {
    expect(journeyView(player(5, 0, true), 4)).toEqual({ progress: 1, portalPending: false });
  });
});
