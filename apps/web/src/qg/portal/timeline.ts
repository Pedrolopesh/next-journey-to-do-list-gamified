/** Duration of each part of the crossing, in seconds, from the moment the character reaches the end. */
export const TIMING = { rise: 0.45, open: 0.65, wait: 0.25, enter: 0.9, flash: 0.55 };
/** The flash starts before the character is completely gone. */
const FLASH_OVERLAP = 0.15;

const ENTER_AT = TIMING.rise + TIMING.open + TIMING.wait;
const FLASH_AT = ENTER_AT + TIMING.enter - FLASH_OVERLAP;
/** Moment the new chapter takes the place of the old one, behind the flash. */
export const CROSSING_SECONDS = FLASH_AT + TIMING.flash;
/** Where "see the arch open" stops the clock: open, before the character moves. */
export const OPEN_AT = ENTER_AT;

export type PortalFrame = {
  /** 0 to 1: the arch comes out of the ground. */
  rise: number;
  /** 0 to 1: the light fills the arch. */
  open: number;
  /** 0 to 1: the character walks into the light. */
  enter: number;
  /** 0 to 1: the flash covers the screen. */
  flash: number;
};

const part = (since: number, start: number, duration: number): number =>
  Math.min(1, Math.max(0, (since - start) / duration));

export function portalFrame(since: number): PortalFrame {
  return {
    rise: part(since, 0, TIMING.rise),
    open: part(since, TIMING.rise, TIMING.open),
    enter: part(since, ENTER_AT, TIMING.enter),
    flash: part(since, FLASH_AT, TIMING.flash),
  };
}

/** Pose of the character while walking in: closer to the middle, further away and fading. */
export function entryPose(
  enter: number,
  fromX: number,
  toX: number,
): { x: number; lift: number; scale: number; alpha: number } {
  const eased = enter * enter * (3 - 2 * enter);
  return {
    x: fromX + (toX - fromX) * eased,
    lift: 6 * eased,
    scale: 1 - 0.35 * eased,
    alpha: 1 - part(enter, 0.45, 0.55),
  };
}
