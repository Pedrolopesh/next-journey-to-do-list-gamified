import { describe, expect, it } from 'vitest';

import { mergeOrder } from './reorder.js';

describe('mergeOrder', () => {
  it('follows the requested order when it lists every row', () => {
    expect(mergeOrder(['a', 'b', 'c'], ['c', 'a', 'b'])).toEqual(['c', 'a', 'b']);
  });

  it('keeps the rows the request did not list after the listed ones, in their current order', () => {
    expect(mergeOrder(['a', 'b', 'c', 'd'], ['c', 'a'])).toEqual(['c', 'a', 'b', 'd']);
  });

  it('ignores ids that are not in the current list', () => {
    expect(mergeOrder(['a', 'b'], ['x', 'b', 'a'])).toEqual(['b', 'a']);
  });

  it('never repeats a row', () => {
    const result = mergeOrder(['a', 'b', 'c'], ['b', 'c']);
    expect(new Set(result).size).toBe(result.length);
    expect(result).toEqual(['b', 'c', 'a']);
  });

  it('returns the current order for an empty request', () => {
    expect(mergeOrder(['a', 'b'], [])).toEqual(['a', 'b']);
  });
});
