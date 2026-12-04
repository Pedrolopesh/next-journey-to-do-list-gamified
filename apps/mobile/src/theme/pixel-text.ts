/**
 * Text shown in Pixelify Sans: its "fi" ligature is drawn wrong ("Configurações" reads as another
 * word) and React Native cannot turn ligatures off, so a zero-width non-joiner keeps "f" and "i"
 * apart. Only for what is drawn: accessibility labels keep the original string.
 */
export function pixelText(text: string): string {
  return text.replace(/f(?=[il])/g, 'f‌');
}
