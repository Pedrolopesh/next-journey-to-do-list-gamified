import { describe, expect, it } from 'vitest';

import { applyPartOrder, clampToSection, moveEntry, type Row, sortByIds } from './reorder';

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

describe('clampToSection', () => {
  const rows: Row<string>[] = [
    { kind: 'header', key: 'h1', section: 's1', title: 'Um' },
    { kind: 'item', key: 'a', section: 's1', item: 'a' },
    { kind: 'item', key: 'b', section: 's1', item: 'b' },
    { kind: 'header', key: 'h2', section: 's2', title: 'Dois' },
    { kind: 'item', key: 'c', section: 's2', item: 'c' },
  ];
  it('keeps a drop inside the section', () => {
    expect(clampToSection(rows, 1, 2)).toBe(2);
  });
  it('stops at the section edge when dragged over a header or another section', () => {
    expect(clampToSection(rows, 2, 0)).toBe(1);
    expect(clampToSection(rows, 1, 4)).toBe(2);
    expect(clampToSection(rows, 4, 0)).toBe(4);
  });
});
