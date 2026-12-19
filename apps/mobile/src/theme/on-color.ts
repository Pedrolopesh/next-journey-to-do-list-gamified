import { colors } from './colors';

/** Dark ink for the one palette color where white text is too faint (amber: about 2:1 against white). */
const DARK_INK = '#1a1a2e';
const NEEDS_DARK_TEXT = new Set(['#f59e0b']);

/** Text color that stays readable on a filled category color: white, except on amber. */
export function textOnCategory(color: string): string {
  return NEEDS_DARK_TEXT.has(color.toLowerCase()) ? DARK_INK : colors.text.onPrimary;
}
