import { describe, expect, it } from 'vitest';

import { characterNameSchema } from './character';

describe('characterNameSchema', () => {
  it('accepts a nickname with letters, digits, accents, symbols and emoji', () => {
    for (const name of [
      'Aria',
      'Pedro_77',
      'Zé do Pão',
      'xX_Dragão_Xx',
      'Ana-Lu!',
      '龍',
      'Léo 🐉',
    ]) {
      expect(characterNameSchema.safeParse(name).success, name).toBe(true);
    }
  });

  it('rejects empty, only spaces and a name over 40 characters', () => {
    expect(characterNameSchema.safeParse('').success).toBe(false);
    expect(characterNameSchema.safeParse('   ').success).toBe(false);
    expect(characterNameSchema.safeParse('a'.repeat(41)).success).toBe(false);
  });

  it('rejects markup and script, control and invisible characters', () => {
    for (const name of [
      '<script>alert(1)</script>',
      'a<b',
      'x>y',
      'linha\nquebrada',
      'tab\tulado',
      'nome‮invertido',
      'inv​isível',
    ]) {
      expect(characterNameSchema.safeParse(name).success, name).toBe(false);
    }
  });

  it('trims the spaces at the ends', () => {
    expect(characterNameSchema.parse('  Aria  ')).toBe('Aria');
  });
});
