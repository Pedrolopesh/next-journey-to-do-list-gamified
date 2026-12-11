import { Platform, useWindowDimensions } from 'react-native';

/** Narrowest browser window that fits the three columns and the side panel. */
export const DESKTOP_MIN_WIDTH = 1100;
/** Narrowest screen that takes the tablet layout; no phone held upright reaches it. */
export const TABLET_MIN_WIDTH = 700;

/** Narrowest tablet window that fits the entry split (art on the left, the step on the right). */
export const ENTRY_SPLIT_MIN_WIDTH = 900;

/** True on a browser wide enough for the desktop layout. */
export function useDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
}

/** True on a tablet, in the app or in a browser window of that size. */
export function useTablet(): boolean {
  const { width } = useWindowDimensions();
  const desktop = useDesktop();
  return !desktop && width >= TABLET_MIN_WIDTH;
}

/** Desktop or tablet: top navigation and pages instead of the phone's tabs. */
export function useWide(): boolean {
  const desktop = useDesktop();
  const tablet = useTablet();
  return desktop || tablet;
}

/**
 * True where the entry and first steps use the split layout (art beside the step): the desktop
 * browser and a large tablet. Narrower tablets keep the phone column, which fits them.
 */
export function useEntrySplit(): boolean {
  const { width, height } = useWindowDimensions();
  const desktop = useDesktop();
  // The shorter side keeps a big phone held sideways out: it is wide, but only about 430 tall
  const tablet = Math.min(width, height) >= TABLET_MIN_WIDTH;
  return desktop || (Platform.OS !== 'web' && tablet && width >= ENTRY_SPLIT_MIN_WIDTH);
}
