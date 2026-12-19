import { describe, expect, it } from 'vitest';

import { textOnCategory } from './on-color';

describe('textOnCategory', () => {
  it('uses dark text on amber and white on the other palette colors', () => {
    expect(textOnCategory('#F59E0B')).toBe('#1a1a2e');
    expect(textOnCategory('#f59e0b')).toBe('#1a1a2e');
    for (const color of ['#7c3aed', '#a78bfa', '#10b981', '#3b82f6', '#ef4444']) {
      expect(textOnCategory(color)).toBe('#ffffff');
    }
  });
});
