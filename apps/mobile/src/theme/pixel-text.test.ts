import { describe, expect, it } from 'vitest';

import { pixelText } from './pixel-text';

describe('pixelText', () => {
  it('keeps f apart from i and l', () => {
    expect(pixelText('Configurações')).toBe('Conf‌igurações');
    expect(pixelText('floresta')).toBe('f‌loresta');
  });

  it('leaves other text as it is', () => {
    expect(pixelText('Minha história')).toBe('Minha história');
    expect(pixelText('café')).toBe('café');
  });
});
