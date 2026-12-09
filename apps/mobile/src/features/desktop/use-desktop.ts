import { Platform, useWindowDimensions } from 'react-native';

/** Narrowest browser window that fits the three columns and the side panel. */
export const DESKTOP_MIN_WIDTH = 1100;
/** Narrowest screen that takes the tablet layout; no phone held upright reaches it. */
export const TABLET_MIN_WIDTH = 700;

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
