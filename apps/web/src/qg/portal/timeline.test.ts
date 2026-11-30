import { describe, expect, it } from 'vitest';

import { CROSSING_SECONDS, entryPose, OPEN_AT, portalFrame } from './timeline';

describe('portal crossing', () => {
  it('starts with the arch hidden', () => {
    expect(portalFrame(0)).toEqual({ rise: 0, open: 0, enter: 0, flash: 0 });
  });

  it('is open before the character moves', () => {
    expect(portalFrame(OPEN_AT)).toEqual({ rise: 1, open: 1, enter: 0, flash: 0 });
  });

  it('ends with the character inside and the screen covered', () => {
    expect(portalFrame(CROSSING_SECONDS)).toEqual({ rise: 1, open: 1, enter: 1, flash: 1 });
  });

  it('the character walks to the middle of the arch and disappears', () => {
    expect(entryPose(0, 296, 346)).toEqual({ x: 296, lift: 0, scale: 1, alpha: 1 });
    expect(entryPose(1, 296, 346)).toEqual({ x: 346, lift: 6, scale: 0.65, alpha: 0 });
  });
});
