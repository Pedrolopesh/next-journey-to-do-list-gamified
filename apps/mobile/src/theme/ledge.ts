import { mix } from './glow';

/** Thickness of the "ledge" under a quest button, and what is left of it when pressed or selected. */
const LEDGE = 4;
const SUNK = 2;

/**
 * The ledge of the quest buttons: a darker edge under the face that the button sinks into. The total
 * height stays the same while it sinks.
 */
export function ledge(color: string, sunk: boolean) {
  return {
    borderWidth: 2,
    borderBottomWidth: sunk ? SUNK : LEDGE,
    borderBottomColor: mix(color, '#000000', 0.45),
    marginTop: sunk ? LEDGE - SUNK : 0,
  };
}
