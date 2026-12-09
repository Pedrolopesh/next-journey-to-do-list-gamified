import { Platform, useWindowDimensions } from 'react-native';

/** Narrowest browser window that fits the three columns and the side panel. */
export const DESKTOP_MIN_WIDTH = 1100;

/** True on a browser wide enough for the desktop layout. Phones and tablets keep the app layout. */
export function useDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
}
