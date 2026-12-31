import { describe, expect, it } from 'vitest';

import { applyPartOrder, dropIndex, moveEntry, sortByIds } from './reorder';

describe('moveEntry', () => {
  it('moves down and up', () => {
    expect(moveEntry(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveEntry(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });
  it('does not change the original list or lose entries for a bad index', () => {
    const list = ['a', 'b'];
    moveEntry(list, 0, 1);
    expect(list).toEqual(['a', 'b']);
    expect(moveEntry(list, 5, 0)).toEqual(['a', 'b']);
  });
});

describe('sortByIds', () => {
  it('follows the ids and leaves the unknown ones last', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    expect(sortByIds(list, ['c', 'a']).map((x) => x.id)).toEqual(['c', 'a', 'b', 'd']);
  });
});

describe('applyPartOrder', () => {
  it('reorders the members of a category inside the places they already held', () => {
    expect(applyPartOrder(['a', 'b', 'c', 'd', 'e'], ['e', 'a', 'c'])).toEqual([
      'e',
      'b',
      'a',
      'd',
      'c',
    ]);
  });
  it('keeps everything when the order did not change', () => {
    expect(applyPartOrder(['a', 'b', 'c'], ['a', 'c'])).toEqual(['a', 'b', 'c']);
  });
});

describe('dropIndex', () => {
  // three entries of 100, 50 and 100 along the axis
  const sizes = [100, 50, 100];
  it('stays where it was for a small move', () => {
    expect(dropIndex(sizes, 0, 20)).toBe(0);
    expect(dropIndex(sizes, 1, -10)).toBe(1);
  });
  it('lands on the entry under its center', () => {
    // first entry center is at 50: moving 120 puts the center at 170, inside the third (150-250)
    expect(dropIndex(sizes, 0, 120)).toBe(2);
    // moving 80 puts the center at 130, inside the second (100-150)
    expect(dropIndex(sizes, 0, 80)).toBe(1);
    expect(dropIndex(sizes, 2, -140)).toBe(0);
  });
  it('stops at the ends of the list', () => {
    expect(dropIndex(sizes, 0, 9999)).toBe(2);
    expect(dropIndex(sizes, 2, -9999)).toBe(0);
  });
  it('returns the same index for an empty or unknown entry', () => {
    expect(dropIndex([], 0, 50)).toBe(0);
    expect(dropIndex(sizes, 7, 50)).toBe(7);
  });
});
